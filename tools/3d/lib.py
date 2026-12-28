"""3D プレビュー用モデル生成の共通部品 (Blender 同梱の Python で動かす。使うのは numpy と mathutils だけ)。

規約: 単位 m・Z up で組み、書き出し時に glTF の Y up へ変換する。
UV は型紙上の実寸で「1.0 = 1m」。アプリ側はタイル実寸から repeat を決めるだけで柄が実寸になる。
頂点色 = 焼き込み AO。マテリアル名 (camo / webbing / buckle / plastic / thread / lining / metal / hardware / knit / ribknit / glove / leather / nylon / sole / mannequin / loop / rubber / lens / paint / polymer / hypalon / pmag / window / brass / follower / spring / shroud / cord / body / enamel / tire / glass / headlamp / amber / redlamp) をアプリ側で着色する。
"""
import gzip
import json
import struct

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt


def resample(pts, n):
    """折れ線を弧長等間隔の n+1 点に"""
    p = np.asarray(pts, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.linspace(0, d[-1], n + 1)
    return np.stack([np.interp(t, d, p[:, k]) for k in range(p.shape[1])], 1)


def bezier(a, b, c, d, n=40):
    t = np.linspace(0, 1, n)[:, None]
    a, b, c, d = (np.asarray(v, float) for v in (a, b, c, d))
    return (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t**3 * d


def length(p):
    return float(np.linalg.norm(np.diff(np.asarray(p, float), axis=0), axis=1).sum())


def triangulate(edges, step):
    """閉じた輪郭 (辺のリスト。各辺は点列で、終点 = 次の始点) を三角形分割する。
    戻り値: 頂点 (N,2)、三角形 (M,3)、辺ごとの頂点番号列"""
    loop, ids = [], []
    for e in edges:
        ids.append((len(loop), len(e)))
        loop.extend(e[:-1])
    nb = len(loop)
    loop = np.asarray(loop)
    idx = [[(s + k) % nb for k in range(m)] for s, m in ids]
    # 内部は正三角格子 (しわの方向が格子に引きずられにくい)
    lo, hi = loop.min(0), loop.max(0)
    pts, r = [], 0
    y = lo[1] + step * 0.5
    while y < hi[1]:
        for x in np.arange(lo[0] + (step / 2 if r % 2 else 0), hi[0], step):
            pts.append((x, y))
        y += step * 0.866
        r += 1
    pts = np.asarray(pts)
    pts = pts[inside(pts, loop)]
    dist = np.min(np.linalg.norm(pts[:, None] - loop[None], axis=2), axis=1)
    pts = pts[dist > step * 0.6]
    allp = np.vstack([loop, pts])
    v, _, f, ov, _, _ = delaunay_2d_cdt(
        [Vector(p) for p in allp], [], [list(range(nb))], 1, 1e-7
    )
    assert len(v) == len(allp), "輪郭が自己交差している"
    remap = [o[0] for o in ov]
    out = np.empty_like(allp)
    for i, o in enumerate(remap):
        out[o] = v[i]
    return out, np.array([[remap[i] for i in t] for t in f]), idx


def inside(p, poly):
    a, b = poly, np.roll(poly, -1, 0)
    c = np.zeros(len(p), bool)
    for (x1, y1), (x2, y2) in zip(a, b):
        hit = (y1 > p[:, 1]) != (y2 > p[:, 1])
        with np.errstate(divide="ignore", invalid="ignore"):
            c ^= hit & (p[:, 0] < (x2 - x1) * (p[:, 1] - y1) / (y2 - y1) + x1)
    return c


def vertex_normals(v, f):
    n = np.zeros_like(v)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(n, f[:, k], fn)
    l = np.linalg.norm(n, axis=1, keepdims=True)
    return np.where(l > 1e-14, n / np.maximum(l, 1e-14), [0.0, 0.0, 1.0])  # つぶれた面だけの頂点は上向き扱い


def vertex_normals_grid(G):
    nu, nv = G.shape[:2]
    I = np.arange(nu * nv).reshape(nu, nv)
    a, b, c, d = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel()
    f = np.vstack([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    return vertex_normals(G.reshape(-1, 3), f).reshape(nu, nv, 3)


def laplacian_smooth(v, f, it, lam=0.5, keep=None):
    e = np.unique(np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1), axis=0)
    deg = np.bincount(e.ravel(), minlength=len(v))[:, None]
    v = v.copy()
    for _ in range(it):
        s = np.zeros_like(v)
        np.add.at(s, e[:, 0], v[e[:, 1]])
        np.add.at(s, e[:, 1], v[e[:, 0]])
        d = (s / np.maximum(deg, 1) - v) * lam
        if keep is not None:
            d[keep] = 0
        v += d
    return v


class Panel:
    """型紙 1 枚。2D 座標 → 立体の位置・法線を引けるので、ポケットや縫い目を型紙上で指定できる"""

    def __init__(self, uv, f, pos, nrm):
        self.uv, self.f, self.pos, self.nrm = uv, f, pos, nrm
        self.a = uv[f[:, 0]]
        e1, e2 = uv[f[:, 1]] - self.a, uv[f[:, 2]] - self.a
        det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
        det = np.where(np.abs(det) < 1e-14, 1e-14, det)
        self.m = np.stack([np.stack([e2[:, 1], -e2[:, 0]], 1), np.stack([-e1[:, 1], e1[:, 0]], 1)], 1) / det[:, None, None]

    def at(self, q):
        P, N = [], []
        for p in np.asarray(q, float):
            b = np.einsum("nij,nj->ni", self.m, p - self.a)
            w = np.stack([1 - b.sum(1), b[:, 0], b[:, 1]], 1)
            i = int(np.argmax(w.min(1)))
            wi = np.clip(w[i], 0, 1)
            wi /= wi.sum()
            P.append(wi @ self.pos[self.f[i]])
            n = wi @ self.nrm[self.f[i]]
            N.append(n / np.linalg.norm(n))
        return np.array(P), np.array(N)


class Build:
    """マテリアル別に三角形を溜め、AO を焼いて GLB に書く"""

    def __init__(self, coarse=False):
        """coarse: 縫い目の 1 針を平らな板にする (縫い目の多い全身モデルの容量対策)"""
        self.parts, self.coarse = {}, coarse

    def add(self, mat, v, f, uv=None, n=None, occlude=True):
        v, f = np.asarray(v, float), np.asarray(f, int)
        if len(f) == 0:
            return
        self.parts.setdefault(mat, []).append(
            (v, f, np.zeros((len(v), 2)) if uv is None else np.asarray(uv, float), vertex_normals(v, f) if n is None else n, occlude)
        )

    def grid(self, mat, P, uv=None, close_u=False, flip=False, like=None):
        """P: (nu, nv, 3) の格子面。like (同形の法線) を渡すと表をその向きにそろえる"""
        if like is not None:
            flip = (vertex_normals_grid(P) * like).sum() < 0
        nu, nv = P.shape[:2]
        I = np.arange(nu * nv).reshape(nu, nv)
        if close_u:
            I = np.vstack([I, I[:1]])
        a, b, c, d = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel()
        f = np.vstack([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
        if flip:
            f = f[:, ::-1]
        self.add(mat, P.reshape(-1, 3), f, None if uv is None else np.asarray(uv).reshape(-1, 2))

    def stitches(self, P, N, pitch=0.0042, dash=0.0028, width=0.0008, lift=0.0003):
        """縫い目。点線の 1 目を、中央に稜線のある細長い板で置く (菱形にすると寄ったとき糸に見えない)"""
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        k = int(d[-1] / pitch)
        if k < 1:
            return
        at = lambda t, A: np.stack([np.interp(t, d, A[:, j]) for j in range(3)], 1)
        t0 = (np.arange(k) + 0.2) * pitch
        a, b = at(t0, P), at(t0 + dash, P)
        n = at(t0, N)
        n /= np.linalg.norm(n, axis=1, keepdims=True)
        s = np.cross(b - a, n)
        s *= width / 2 / np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9)
        if self.coarse:
            v = np.stack([a - s, a + s, b + s, b - s], 1) + n[:, None] * lift
            f = (np.array([[0, 1, 2], [0, 2, 3]])[None] + np.arange(k)[:, None, None] * 4).reshape(-1, 3)
            self.add("thread", v.reshape(-1, 3), f, None, np.repeat(n, 4, 0), occlude=False)
            return
        e = (b - a) * 0.2
        v = np.stack([a - s, a + s, b + s, b - s, a + e + n * lift * 1.6, b - e + n * lift * 1.6], 1).reshape(-1, 3)
        o = np.arange(k)[:, None, None] * 6
        f = (np.array([[0, 1, 4], [1, 2, 5], [1, 5, 4], [2, 3, 5], [3, 0, 4], [3, 4, 5]])[None] + o).reshape(-1, 3)
        nn = np.repeat(n, 6, 0)
        self.add("thread", v, f, None, nn, occlude=False)

    def bake_ao(self, rays=96, dist=0.16, strength=0.85, floor=None):
        V, F, off = [], [], 0
        for ps in self.parts.values():
            for v, f, _, _, occ in ps:
                if occ:
                    V.append(v)
                    F.append(f + off)
                    off += len(v)
        V, F = np.vstack(V), np.vstack(F)
        tree = BVHTree.FromPolygons(V.tolist(), F.tolist())
        # 決定的な半球方向 (Fibonacci、cos 重み)
        i = np.arange(rays) + 0.5
        r, ph = np.sqrt(i / rays), i * 2.399963
        D = np.stack([r * np.cos(ph), r * np.sin(ph), np.sqrt(1 - r * r)], 1)
        self.ao = {}
        for m, ps in self.parts.items():
            out = []
            for v, f, _, n, _ in ps:
                a = np.empty(len(v))
                for j, (p, q) in enumerate(zip(v, n)):
                    t = np.cross(q, [0, 0, 1] if abs(q[2]) < 0.9 else [1, 0, 0])
                    t /= np.linalg.norm(t)
                    W = D @ np.stack([t, np.cross(q, t), q])
                    o = Vector(p + q * 0.0015)
                    hit = 0.0
                    for w in W:
                        h = tree.ray_cast(o, Vector(w), dist)[3]
                        if h is not None:
                            hit += 1 - h / dist * 0.7
                    a[j] = 1 - strength * hit / rays
                e = np.unique(np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]]]), axis=1), axis=0)
                for _ in range(2):  # 頂点単位のざらつきをならす
                    s, c = a.copy(), np.ones(len(a))
                    np.add.at(s, e[:, 0], a[e[:, 1]])
                    np.add.at(s, e[:, 1], a[e[:, 0]])
                    np.add.at(c, e.ravel(), 1)
                    a = s / c
                out.append(np.clip(a, 0, 1))
            self.ao[m] = out

    def chunks(self):
        """マテリアルごとの部品を、頂点番号が 16bit に収まる大きさに分ける (32bit だと索引の容量が倍になる)"""
        for m, ps in self.parts.items():
            a = k = 0
            for i, p in enumerate(ps):
                if k and k + len(p[0]) > 65535:
                    yield m, ps[a:i], self.ao[m][a:i]
                    a, k = i, 0
                k += len(p[0])
            yield m, ps[a:], self.ao[m][a:]

    def write(self, path):
        """KHR_mesh_quantization の GLB。位置 int16 / 法線 int8 / UV float32 / AO uint8"""
        allv = np.vstack([p[0] for ps in self.parts.values() for p in ps])
        R = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
        lo, hi = R(allv).min(0), R(allv).max(0)
        center, scale = (lo + hi) / 2, float((hi - lo).max() / 2)
        blob, views, accs, prims, mats = b"", [], [], [], []

        def acc(arr, ctype, typ, target, norm=False, mm=False):
            nonlocal blob
            stride = arr.strides[0] if arr.ndim > 1 else None
            views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": arr.nbytes, "target": target})
            if stride:
                views[-1]["byteStride"] = stride
            blob += arr.tobytes() + b"\0" * (-arr.nbytes % 4)
            a = {"bufferView": len(views) - 1, "componentType": ctype, "count": len(arr), "type": typ}
            if norm:
                a["normalized"] = True
            if mm:
                a["min"], a["max"] = [int(x) for x in arr[:, :3].min(0)], [int(x) for x in arr[:, :3].max(0)]
            accs.append(a)
            return len(accs) - 1

        pad = lambda a: np.ascontiguousarray(np.hstack([a, np.zeros((len(a), 1), a.dtype)]))
        tris = 0
        for m, ps, aos in self.chunks():
            o = np.r_[0, np.cumsum([len(p[0]) for p in ps])]
            v, n = R(np.vstack([p[0] for p in ps])), R(np.vstack([p[3] for p in ps]))
            f = np.vstack([p[1] + k for p, k in zip(ps, o)])
            uv = np.vstack([p[2] for p in ps]).astype("<f4")
            ao = np.round(np.concatenate(aos) * 255).astype("u1")
            tris += len(f)
            at = {
                "POSITION": acc(pad(np.round((v - center) / scale * 32767).astype("<i2")), 5122, "VEC3", 34962, True, True),
                "NORMAL": acc(pad(np.round(n * 127).astype("i1")), 5120, "VEC3", 34962, True),
                "COLOR_0": acc(np.ascontiguousarray(np.stack([ao] * 3 + [np.full_like(ao, 255)], 1)), 5121, "VEC4", 34962, True),
            }
            if m in ("camo", "webbing", "lining", "knit", "ribknit", "paint", "loop", "body"):
                at["TEXCOORD_0"] = acc(uv, 5126, "VEC2", 34962)
            big = len(v) > 65535
            ix = acc(f.ravel().astype("<u4" if big else "<u2"), 5125 if big else 5123, "SCALAR", 34963)
            mats.append({"name": m})
            prims.append({"attributes": at, "indices": ix, "material": len(mats) - 1})
        doc = {
            "asset": {"version": "2.0", "generator": "camo-generator tools/3d"},
            "extensionsUsed": ["KHR_mesh_quantization"],
            "extensionsRequired": ["KHR_mesh_quantization"],
            "scene": 0,
            "scenes": [{"nodes": [0]}],
            "nodes": [{"mesh": 0, "scale": [scale] * 3, "translation": [float(c) for c in center]}],
            "meshes": [{"primitives": prims}],
            "materials": mats,
            "accessors": accs,
            "bufferViews": views,
            "buffers": [{"byteLength": len(blob)}],
        }
        j = json.dumps(doc, separators=(",", ":")).encode()
        j += b" " * (-len(j) % 4)
        glb = struct.pack("<4sIIII", b"glTF", 2, 28 + len(j) + len(blob), len(j), 0x4E4F534A) + j
        glb += struct.pack("<II", len(blob), 0x004E4942) + blob
        # .glbz: gzip した GLB。GLB は配信時に圧縮されないので、大きいモデルは先に縮めて読む側で展開する
        with open(path, "wb") as fp:
            fp.write(gzip.compress(glb, 9, mtime=0) if str(path).endswith(".glbz") else glb)
        print(f"{path}: {len(allv)} 頂点 / {tris} 三角形 / {(28 + len(j) + len(blob)) / 1024:.0f} KB")


# ---- 布シミュレーション (XPBD) ----
# Blender の Cloth は縫い合わせで破綻しやすく、頂点結合後の型紙寸法も持てないので自前で解く。
# 縫い目の頂点を最初から共有し、各辺の自然長だけを型紙から取る → 縫い目が必ず閉じ、しわは型紙の余りから出る。


def weld(n, pairs):
    """縫い合わせる頂点の組 → 共有番号"""
    p = np.arange(n)

    def root(i):
        while p[i] != i:
            p[i] = p[p[i]]
            i = p[i]
        return i

    for a, b in pairs:
        p[root(a)] = root(b)
    return np.unique([root(i) for i in range(n)], return_inverse=True)[1]


def constraints(rest, f, w):
    """辺 (伸縮) と、辺を挟んで向かい合う 2 頂点 (曲げ)。自然長は型紙上の距離"""
    e = {}
    for t in f:
        for k in range(3):
            a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
            e.setdefault((min(a, b), max(a, b)), []).append(c)
    st = np.array(list(e))
    bd = np.array([c for c in e.values() if len(c) == 2])
    # 縫い目をまたぐ曲げ: 共有後の辺が 2 枚の型紙に属する箇所。平らに続くとみなす
    s2 = {}
    for (a, b), c in e.items():
        if len(c) == 1:
            s2.setdefault((min(w[a], w[b]), max(w[a], w[b])), []).append((a, b, c[0]))
    sb, sl = [], []
    height = lambda a, b, c: abs(np.cross(rest[b] - rest[a], rest[c] - rest[a])[2]) / np.linalg.norm(rest[b] - rest[a])
    for v in s2.values():
        if len(v) == 2:
            sb.append((v[0][2], v[1][2]))
            sl.append((height(*v[0]) + height(*v[1])) * 0.97)
    d = lambda i: np.linalg.norm(rest[i[:, 0]] - rest[i[:, 1]], axis=1)
    B, BL = bd, d(bd)
    if sb:
        B, BL = np.vstack([bd, sb]), np.r_[BL, sl]
    return w[st], d(st), w[B], BL


def color(e, n):
    """頂点を共有しない組に分ける (組ごとにまとめて Gauss-Seidel できる)"""
    used = [0] * n
    out = []
    for i, (a, b) in enumerate(e.tolist()):
        m, c = used[a] | used[b], 0
        while m >> c & 1:
            c += 1
        used[a] |= 1 << c
        used[b] |= 1 << c
        while len(out) <= c:
            out.append([])
        out[c].append(i)
    return [np.array(c) for c in out]


class Field:
    """符号付き距離関数を格子に焼いて高速に引く (衝突相手)"""

    def __init__(self, fn, lo, hi, h=0.008):
        self.lo, self.h = np.array(lo, float), h
        self.n = np.ceil((np.array(hi) - lo) / h).astype(int) + 1
        ax = [self.lo[k] + np.arange(self.n[k]) * h for k in range(3)]
        g = np.stack(np.meshgrid(*ax, indexing="ij"), -1).reshape(-1, 3)
        self.d = fn(g).reshape(self.n)
        self.g = np.stack(np.gradient(self.d, h), -1)

    def __call__(self, p):
        q = np.clip((p - self.lo) / self.h, 0, self.n - 1.001)
        i = q.astype(int)
        t = q - i
        d, g = 0.0, 0.0
        for c in range(8):
            o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1])
            w = np.prod(np.where(o, t, 1 - t), axis=1)
            j = i + o
            d = d + w * self.d[j[:, 0], j[:, 1], j[:, 2]]
            g = g + w[:, None] * self.g[j[:, 0], j[:, 1], j[:, 2]]
        return d, g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def smin(ds, k):
    d = ds[0]
    for b in ds[1:]:
        h = np.clip(0.5 + 0.5 * (b - d) / k, 0, 1)
        d = b * (1 - h) + d * h - k * h * (1 - h)
    return d


def sd_capsule(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1) - (ra + (rb - ra) * t)


def sd_ellipsoid(p, c, r):
    q = (p - np.array(c)) / r
    k0, k1 = np.linalg.norm(q, axis=1), np.linalg.norm(q / r, axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def simulate(x, cons, schedule, *, field=None, pins=None, bend=2e-6, squash=0.35, gap=0.004, friction=0.35, iters=12, dt=1 / 90, extra=None, self_gap=None):
    """schedule: [(ステップ数, 重力 m/s2, 減衰)]。squash: 縮む側の剛性 (小さいほど座屈してしわになる)"""
    st, sl, bd, bl = cons
    x = x.copy()
    v = np.zeros_like(x)
    im = np.ones(len(x))
    if pins is not None:
        im[pins] = 0
    cs = [(st[c], sl[c], None) for c in color(st, len(x))]
    cb = [(bd[c], bl[c], bend / dt**2) for c in color(bd, len(x))]
    for steps, grav, damp in schedule:
        for _ in range(steps):
            v[:, 2] -= grav * dt * im
            v *= damp
            sp = np.linalg.norm(v, axis=1, keepdims=True)
            v *= np.minimum(1, 2.0 / np.maximum(sp, 1e-9))
            x0 = x
            x = x + v * dt * im[:, None]
            for it in range(iters):
                for e, L, al in (cb if it % 3 == 0 else []) + cs:
                    a, b = e[:, 0], e[:, 1]
                    d = x[a] - x[b]
                    l = np.maximum(np.linalg.norm(d, axis=1), 1e-9)
                    w = im[a] + im[b]
                    c = l - L
                    if al is None:
                        s = np.where(c > 0, 1.0, squash) * c / np.maximum(w, 1e-9)
                    else:
                        s = np.minimum(c, 0) / (w + al)  # 曲げは折れる側だけ抵抗
                    d *= (s / l)[:, None]
                    x[a] -= d * im[a][:, None]
                    x[b] += d * im[b][:, None]
                if extra:
                    extra(x)
                if field and it % 3 == 2:
                    d, n = field(x)
                    pen = np.maximum(gap - d, 0) * (im > 0)
                    x += n * pen[:, None]
                    m = pen > 0
                    mv = x[m] - x0[m]
                    mv -= n[m] * (mv * n[m]).sum(1, keepdims=True)
                    x[m] -= mv * friction
            if self_gap:
                separate(x, im, self_gap, st)
            v = (x - x0) / dt
    e = np.linalg.norm(x[st[:, 0]] - x[st[:, 1]], axis=1) / sl
    print(f"辺の伸び: 中央 {np.median(e):.3f} 99% {np.percentile(e, 99):.3f} 最大 {e.max():.3f}")
    return x


def separate(x, im, gap, st):
    """自己衝突: 近すぎる頂点どうしを離す (格子ハッシュ)。隣接頂点は辺の長さで保たれているので除外"""
    c = np.floor(x / gap).astype(np.int64) + 4096
    key = c[:, 0] << 26 | c[:, 1] << 13 | c[:, 2]
    o = np.argsort(key, kind="stable")
    ks = key[o]
    near = st[:, 0] * len(x) + st[:, 1]
    near = np.concatenate([near, st[:, 1] * len(x) + st[:, 0]])
    for dx in range(-1, 2):
        for dy in range(-1, 2):
            for dz in range(-1, 2):
                k2 = key + (dx << 26) + (dy << 13) + dz
                a, b = np.searchsorted(ks, k2), np.searchsorted(ks, k2, "right")
                for r in range(int((b - a).max(initial=0))):
                    i = np.nonzero(a + r < b)[0]
                    j = o[a[i] + r]
                    m = i < j
                    i, j = i[m], j[m]
                    d = x[i] - x[j]
                    l = np.linalg.norm(d, axis=1)
                    m = l < gap
                    i, j, d, l = i[m], j[m], d[m], np.maximum(l[m], 1e-9)
                    m = ~np.isin(i * len(x) + j, near)
                    i, j, d, l = i[m], j[m], d[m], l[m]
                    p = d * ((gap - l) / l * 0.4)[:, None]
                    np.add.at(x, i, p * im[i][:, None])
                    np.add.at(x, j, -p * im[j][:, None])

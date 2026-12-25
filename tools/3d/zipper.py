"""バッグの樹脂・金属の副資材: コイルファスナー、差し込みバックル、送りカン。寸法はこのファイルが正本。

ファスナーは 10 番のコイル。実物の特徴: 左右のコイルが半ピッチずれて噛み合う、テープの両脇で表地が折り返されて
コイルより高い土手になる、スライダーは前が広く後ろが狭い、背の橋 (柱) に引手の穴が掛かって自由に振れる、
引手の先に細いひもの輪と樹脂の握りが付く。
"""
import math

import numpy as np
from lib import *
from mathutils import Vector
from props import ribbon, tube

unit = lambda d: d / np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-9)


def frame(o, x, z):
    """原点 o・x 軸・上向き z の局所座標 → 立体"""
    z = np.asarray(z, float)
    x = unit(np.asarray(x, float) - unit(z) * (np.asarray(x) @ unit(z)))
    R = np.stack([x, np.cross(unit(z), x), unit(z)], 1)
    return lambda p: np.asarray(o) + np.asarray(p, float) @ R.T


def solid(B, mat, G):
    """閉じた立体 (u 方向に一周する格子)。体積の符号で面を外へ向ける"""
    H = np.concatenate([G, G[:1]])
    a, b, c, d = H[:-1, :-1], H[1:, :-1], H[1:, 1:], H[:-1, 1:]
    o = G.reshape(-1, 3).mean(0)
    vol = sum((np.cross(q - o, r - o) * (p - o)).sum() for p, q, r in ((a, b, c), (a, c, d)))
    B.grid(mat, G, close_u=True, flip=vol < 0)


def rounded(pts, r, k=4):
    """角を丸めた多角形"""
    p, out = np.asarray(pts, float), []
    for i in range(len(p)):
        a, b, c = p[i - 1], p[i], p[(i + 1) % len(p)]
        q = min(r, np.linalg.norm(a - b) * 0.45, np.linalg.norm(c - b) * 0.45)
        s, e = b + unit(a - b) * q, b + unit(c - b) * q
        out += [(1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e for t in np.linspace(0, 1, k)]
    return np.array(out)


def mirror(half):
    """(x, y>0) の折れ線を y で折り返して閉じた輪郭にする"""
    h = np.asarray(half, float)
    return np.vstack([h, h[::-1] * [1, -1]])


def plate(B, mat, F, line, prof):
    """輪郭を積んだ板。prof: (内側へ寄せる量, 高さ) を下から上へ"""
    t = np.roll(line, -1, 0) - np.roll(line, 1, 0)
    n = unit(np.stack([t[:, 1], -t[:, 0]], 1))
    c = line.mean(0)
    n *= np.sign((n * (line - c)).sum())
    at = lambda q, h: np.c_[q, np.full(len(q), h)]
    reach = np.linalg.norm(line - c, axis=1).mean()

    def inset(i):
        """角の丸みより深く法線方向へ寄せると輪郭が自己交差するので、そこから先は中心へ縮める"""
        q = line - n * min(i, 0.0006)
        return q + (c - q) * max(i - 0.0006, 0) / reach

    mid = np.repeat(c[None], len(line), 0)
    solid(B, mat, F(np.stack([at(mid, prof[0][1])] + [at(inset(i), h) for i, h in prof] + [at(mid, prof[-1][1])], 1)))


def cast(line, c, m):
    """c から等角度に放った線が凸の輪郭に当たる点"""
    a = np.linspace(0, 2 * np.pi, m + 1)[:-1]
    d = np.stack([np.cos(a), np.sin(a)], 1)
    p, e = line - c, np.roll(line, -1, 0) - line
    x = lambda u, v: u[..., 0] * v[..., 1] - u[..., 1] * v[..., 0]
    with np.errstate(divide="ignore", invalid="ignore"):
        k = x(p[None], e[None]) / x(d[:, None], e[None])
        s = x(p[None], d[:, None]) / x(d[:, None], e[None])
    k = np.where((k > 0) & (s > -1e-6) & (s < 1 + 1e-6), k, np.inf)
    return c + d * k.min(1)[:, None], d


def holed(B, mat, F, outer, inner, h0, h1, bev=0.0004, m=36):
    """穴の開いた板"""
    c = np.asarray(inner).mean(0)
    (o, d), (i, _) = cast(np.asarray(outer), c, m), cast(np.asarray(inner), c, m)
    at = lambda q, h: np.c_[q, np.full(m, h)]
    r = [(o, h0 + bev), (o, h1 - bev), (o - d * bev, h1), (i + d * bev, h1), (i, h1 - bev), (i, h0 + bev), (i + d * bev, h0), (o - d * bev, h0), (o, h0 + bev)]
    solid(B, mat, F(np.stack([at(q, h) for q, h in r], 1)))


def rod(B, mat, P, N, w, t, seg=12, sharp=3.2):
    """角丸の断面 (幅 w × 厚み t。配列なら場所ごとに変わる) を中心線に沿わせる"""
    P = np.asarray(P, float)
    T = unit(np.gradient(P, axis=0))
    N = unit(N - T * (N * T).sum(1, keepdims=True))
    S = np.cross(T, N)
    a = np.linspace(0, 2 * np.pi, seg + 1)[:-1] + np.pi / seg
    f = lambda v: np.sign(v) * np.abs(v) ** (2 / sharp)
    w, t = (np.broadcast_to(np.asarray(v, float), len(P))[:, None] / 2 for v in (w, t))
    G = np.stack([P + S * w * f(math.cos(x)) + N * t * f(math.sin(x)) for x in a])
    cap = lambda i: np.repeat(P[i][None, None], seg, 0)
    solid(B, mat, np.concatenate([cap(0), G, cap(-1)], 1))


def bartack(B, a, b, n, width=0.0022, pitch=0.0011):
    """かんぬき止め。a → b を細かいジグザグで往復する"""
    a, b, n = (np.asarray(v, float) for v in (a, b, n))
    k = max(2, round(np.linalg.norm(b - a) / pitch))
    s = unit(np.cross(n, b - a)) * width / 2
    p = a + (b - a) * np.linspace(0, 1, k + 1)[:, None] + s * np.where(np.arange(k + 1) % 2, 1, -1)[:, None]
    for q, r in zip(p, p[1:]):
        l = np.linalg.norm(r - q)  # stitches は 0.2 ピッチ目から縫い始めるので、その分手前から渡す
        B.stitches(np.array([q - (r - q) * 0.2, r]), np.array([n, n]), pitch=l, dash=l * 0.98, width=0.0007)


def box_x(B, F, l, w, h):
    """テープの端を留める四角 + × の縫い目"""
    c = np.array([(-l, -w, h), (l, -w, h), (l, w, h), (-l, w, h)]) / [2, 2, 1]
    n = F([0, 0, 1]) - F([0, 0, 0])
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0), (0, 2), (1, 3)):
        B.stitches(F(resample([c[a], c[b]], 6)), np.repeat(n[None], 7, 0), pitch=0.0032, dash=0.0024)


class Zipper:
    """布 S の表面の道筋に沿うファスナー。flatten → S.emit → build の順に使う"""

    LIP = 0.0185  # 折り返した表地の外端

    def __init__(self, S, P, N):
        """P: 布の表面の点列"""
        self.S = S
        self.P = resample(P, round(length(P) / 0.0042))
        d = np.linspace(0, 1, len(N))
        q = np.linspace(0, 1, len(self.P))
        self.N = unit(np.stack([np.interp(q, d, N[:, k]) for k in range(3)], 1))
        self.T = unit(np.gradient(self.P, axis=0))
        self.Y = np.cross(self.N, self.T)
        self.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(self.P, axis=0), axis=1))]
        self.len = self.s[-1]

    def flatten(self):
        """コイルの下でしわが突き抜けないよう、布を道筋の面より沈める"""
        X = self.S.X
        for i, x in enumerate(X):
            d = x - self.P
            j = int(np.argmin((d * d).sum(1)))
            y, h = abs(d[j] @ self.Y[j]), d[j] @ self.N[j]
            if y < 0.016 and abs(h) < 0.015 and abs(d[j] @ self.T[j]) < 0.004:
                X[i] = x + self.N[j] * (min(h, -0.001) - h) * min(1, (0.016 - y) / 0.004)
        self.S.N = vertex_normals(X, self.S.WF)
        self.tree = BVHTree.FromPolygons(X.tolist(), self.S.WF.tolist())

    def at(self, s, y=0.0, h=0.0):
        """道筋の座標 (長さ, 横, 高さ) → 立体"""
        g = lambda A: np.stack([np.interp(s, self.s, A[:, k]) for k in range(3)], -1)
        return g(self.P) + g(self.Y) * np.asarray(y)[..., None] + g(self.N) * np.asarray(h)[..., None]

    def drop(self, p):
        c, n, i, _ = self.tree.find_nearest(Vector(p))
        return np.array(c), np.array(n), i

    def cloth_uv(self, p):
        """最寄りの布の UV。土手の柄を周りの生地と続ける"""
        c, _, i = self.drop(p)
        a, b, d = self.S.X[self.S.WF[i]]
        w = np.linalg.lstsq(np.stack([b - a, d - a], 1), c - a, rcond=None)[0]
        t = self.S.uv[self.S.f[i]]
        return t[0] + w[0] * (t[1] - t[0]) + w[1] * (t[2] - t[0])

    def build(self, B):
        s, N = self.s, self.N
        ribbon(B, self.P - N * 0.0002, N, 0.0205, 0.0008, shift=(0.3, 0.9))
        # 表地の土手: 外端は布に埋め、コイル側で丸く折り返す
        prof = np.array([(self.LIP, -0.0005), (0.0165, 0.0008), (0.0130, 0.0021), (0.0100, 0.0028), (0.0086, 0.0025), (0.0080, 0.0015), (0.0088, 0.0003)])
        arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]
        for sg in (1, -1):
            G, U = [], []
            for (y, h), a in zip(prof, arc):
                q = self.at(s, np.full(len(s), sg * y))
                k = np.clip((y - 0.010) / 0.0065, 0, 1)
                G.append(q * (1 - k) + np.array([self.drop(p)[0] for p in q]) * k + N * h)
                U.append([self.cloth_uv(p) for p in self.at(s, np.full(len(s), sg * (self.LIP - a)))])
            G, U = np.stack(G, 1), np.stack(U, 1)
            like = np.repeat(N[:, None], len(prof), 1)
            B.grid("camo", G, U, like=like)
            B.stitches(G[:, 3] * 0.55 + G[:, 2] * 0.45 + N * 0.0003, N)
        self.coil(B)
        # 端はテープを渡してかんぬきで留める
        for c in (0.004, self.len - 0.004):
            y = np.linspace(-0.0175, 0.0175, 12)
            q = self.at(np.full(12, c), y, 0.0036 - 0.0022 * (np.abs(y) / 0.0175) ** 4)
            n = np.repeat(self.at(np.array([c]), 0, 1.0) - self.at(np.array([c])), 12, 0)
            ribbon(B, q, n, 0.016, 0.0013)
            for o in (-0.0058, 0.0058):
                e = self.at(np.full(2, c + o), np.array([-0.0145, 0.0145]), 0.0052)
                B.stitches(resample(e, 8), n[:9])

    def coil(self, B, pitch=0.0024):
        """左右のコイル。1 巻きを、噛み合う頭が細い山形の橋で表す"""
        sec = np.array([(-0.0011, 0.0010, 0.40), (-0.0006, 0.0023, 0.55), (0.0012, 0.0028, 0.80), (0.0040, 0.0026, 0.85), (0.0053, 0.0008, 0.75)])
        for sg in (1, -1):
            c = np.arange(pitch, self.len - pitch, pitch) + (pitch / 2 if sg > 0 else 0)
            v = []
            for y, h, w in sec:
                for o, k in ((-w, 0.45), (0, 1), (w, 0.45)):
                    v.append(self.at(c + o * 0.001, np.full(len(c), sg * y), np.full(len(c), 0.0004 + (h - 0.0004) * k)))
            v = np.stack(v, 1)
            i = np.arange(15).reshape(5, 3)
            a, b, d, e = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
            f = np.vstack([np.stack([a, b, d], 1), np.stack([a, d, e], 1)])
            t = v[0][f]
            if (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) @ self.N[0]).sum() < 0:
                f = f[:, ::-1]
            B.add("buckle", v.reshape(-1, 3), (f[None] + np.arange(len(c))[:, None, None] * 15).reshape(-1, 3), occlude=False)

    def slider(self, B, s0, sg, pull, sag, cord=0.024):
        """スライダーと引手。sg: 狭い側の向き (道筋の ±)、pull: 引手の倒れる向き、sag: ひもの垂れる向き"""
        o = self.at(np.array([s0]))[0]
        up = self.at(np.array([s0]), 0, 1.0)[0] - o
        F = frame(o, self.at(np.array([s0 + sg * 0.004]))[0] - o, up)
        body = rounded(mirror([(-0.0088, 0.0030), (-0.0072, 0.0068), (-0.0010, 0.0070), (0.0050, 0.0058), (0.0088, 0.0052)]), 0.0016)
        plate(B, "hardware", F, body, [(0.0004, 0.0008), (0, 0.0012), (0, 0.0041), (0.0005, 0.0048), (0.0014, 0.0052), (0.0032, 0.0053)])
        # 背の橋。引手はここに掛かる
        arch = np.array([(-0.0064, 0.0046), (-0.0062, 0.0074), (-0.0046, 0.0092), (0, 0.0097), (0.0040, 0.0094), (0.0058, 0.0078), (0.0062, 0.0046)])
        arch = resample(arch, 18)
        rod(B, "hardware", F(np.c_[arch[:, 0], np.zeros(19), arch[:, 1]]), F(np.c_[arch[:, 0] * 3, np.zeros(19), arch[:, 1] + 0.006]) - F(np.c_[arch[:, 0], np.zeros(19), arch[:, 1]]), 0.0036, 0.0014)
        # 引手: 橋の足に掛けた穴から先へ。先端は布の上に寝る
        root = F([0.0054, 0, 0.0074])
        d = unit(np.asarray(pull, float) - unit(up) * (np.asarray(pull) @ unit(up)))
        c, n, _ = self.drop(root + d * 0.022)
        T = frame(root, c + n * 0.0048 - root, up)
        half = lambda x0, x1, w0, w1, r: rounded(mirror([(x0, w0), (x1, w1)]), r, 5)
        w = lambda x: 0.0046 - 0.010 * (x + 0.0038) / 0.28
        holed(B, "hardware", T, half(-0.0040, 0.0125, w(-0.004), w(0.0125), 0.0022), half(-0.0021, 0.0026, 0.0027, 0.0027, 0.0010), -0.0008, 0.0008)
        holed(B, "hardware", T, half(0.0095, 0.0248, w(0.0095), w(0.0248), 0.0030), half(0.0182, 0.0222, 0.0020, 0.0020, 0.0019), -0.0008, 0.0008)
        plate(B, "hardware", T, half(0.0050, 0.0160, 0.0029, 0.0026, 0.0012), [(0, -0.0012), (0, 0.0009), (0.0004, 0.0012)])
        # 布の上を伝って垂れるひも
        p, n, _ = self.drop(T([0.0245, 0, 0]))
        v, way = T([1.0, 0, 0]) - T([0, 0, 0]), []
        steps = 26
        for _ in range(steps):
            v = unit(v + np.asarray(sag, float) * 0.16)
            v = unit(v - n * (v @ n))
            p, m, _ = self.drop(p + v * (cord + 0.032) / steps)
            n = unit(n * 0.7 + m * 0.3)
            way.append((p, n, np.cross(n, v)))
        W, M, S = (np.array(a) for a in zip(*way))
        M = unit(smooth_line(M, 8))
        k = round(cord / (cord + 0.032) * steps)
        rise = lambda j: np.linspace(0.0040, 0.0030, k)[j]
        side = 0.0016
        a = np.array([W[j] + M[j] * rise(j) + S[j] * side for j in range(1, k)])
        b = np.array([W[j] + M[j] * rise(j) - S[j] * side for j in range(1, k)])
        loop = np.vstack([a[::-1], T([[0.0262, 0.0010, 0.0018], [0.0232, 0.0004, 0.0026], [0.0202, 0, 0.0012], [0.0202, 0, -0.0012], [0.0232, -0.0004, -0.0024], [0.0262, -0.0010, -0.0014]]), b])
        tube(B, "webbing", smooth_line(resample(loop, 60), 3), 0.00135, 8)
        # 樹脂の握り。指掛かりの溝がある
        x = np.linspace(0, 1, 33)
        q0, q1, n = W[k - 1] + M[k - 1] * 0.0030, W[-1] + M[-1] * 0.0032, unit(M[k:].mean(0))
        # 垂れた先の丸みで布に潜らないよう、中ほどの高さにも合わせる
        for q in W[k:-1]:
            l = np.clip((q - q0) @ (q1 - q0) / ((q1 - q0) @ (q1 - q0)), 0, 1)
            gap = 0.0029 - (q0 + (q1 - q0) * l - q) @ n
            if gap > 0:
                q0, q1 = q0 + n * gap, q1 + n * gap
        rib = np.where((x > 0.3) & (x < 0.86), np.cos((x - 0.3) / 0.56 * 5 * 2 * np.pi) * 0.5 - 0.5, 0)
        end = np.sqrt(np.clip(1 - (np.abs(2 * x - 1)) ** 9, 0, 1)) * 0.75 + 0.25
        rod(B, "plastic", q0 + (q1 - q0) * x[:, None], np.repeat(n[None], 33, 0), (0.0066 + 0.0026 * np.clip(x / 0.3, 0, 1) + rib * 0.0010) * end, (0.0052 + rib * 0.0012) * end, 14)


def smooth_line(P, it):
    P = np.array(P, float)
    for _ in range(it):
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    return P


def buckle(B, c, along, n, w=0.025):
    """差し込みバックル。along: ストラップの向き (受け側 → 差し込み側)。
    受け側の胴の両脇が切り欠かれ、そこから差し込み側のばね腕が覗く"""
    F0 = frame(c, along, n)
    F = lambda p: F0(np.asarray(p) + [0, 0, 0.0002])
    h = w / 2 + 0.0042
    dome = lambda t: [(0.0006, 0.0), (0, 0.0008), (0, t - 0.0022), (0.0007, t - 0.0009), (0.0022, t - 0.0002), (0.0045, t)]
    # 受け側
    body = mirror([(-0.0265, h - 0.0012), (-0.0170, h), (-0.0145, h - 0.0052), (-0.0050, h - 0.0056), (-0.0030, h - 0.0004), (0.0030, h - 0.0010)])
    plate(B, "buckle", F, rounded(body, 0.0022), dome(0.0090))
    plate(B, "buckle", F, rounded(mirror([(-0.0195, h - 0.0088), (-0.0015, h - 0.0088)]), 0.0025), [(0, 0.004), (0, 0.0091), (0.0005, 0.0097), (0.0014, 0.0097), (0.0019, 0.0092)])
    # ばね腕
    for sg in (1, -1):
        x = np.linspace(-0.0158, -0.0036, 25)
        bow = h - 0.0030 + 0.0020 * np.sin(np.pi * (x + 0.0158) / 0.0122)
        P = F(np.c_[x, sg * bow, np.full(25, 0.0043)])
        rod(B, "buckle", P, np.repeat((F([0, 0, 1]) - F([0, 0, 0]))[None], 25, 0), 0.0050, 0.0062, 12, 5)
    # 差し込み側: 根元の板と、テープを通す枠
    plate(B, "buckle", F, rounded(mirror([(0.0036, h - 0.0008), (0.0120, h)]), 0.0014), dome(0.0084))
    holed(B, "buckle", F, rounded(mirror([(0.0100, h), (0.0268, h - 0.0010)]), 0.0026), rounded(mirror([(0.0150, h - 0.0036), (0.0222, h - 0.0036)]), 0.0010), 0.0006, 0.0072, 0.0009)
    rod(B, "webbing", F([[0.0125, 0, 0.0040], [0.0165, 0, 0.0056], [0.0205, 0, 0.0056], [0.0245, 0, 0.0040]]), np.repeat((F([0, 0, 1]) - F([0, 0, 0]))[None], 4, 0), w - 0.0012, 0.0018)


def ladder(B, c, along, n, w=0.0254, l=0.026):
    """送りカン。枠に通したテープを中央の桟で折り返す"""
    F = frame(c, along, n)
    h = w / 2 + 0.0040
    up = np.repeat((F([0, 0, 1]) - F([0, 0, 0]))[None], 9, 0)
    holed(B, "buckle", F, rounded(mirror([(-l / 2, h - 0.0008), (l / 2, h)]), 0.0030), rounded(mirror([(-l / 2 + 0.0038, h - 0.0036), (l / 2 - 0.0042, h - 0.0036)]), 0.0012), -0.0022, 0.0024, 0.0008)
    y = np.linspace(-h + 0.002, h - 0.002, 9)
    for x, t in ((-0.0012, 0.0040), (l / 2 - 0.0020, 0.0058)):
        rod(B, "buckle", F(np.c_[np.full(9, x), y, np.full(9, 0.0004 + t * 0.12)]), up, 0.0036, t, 10)
    x = np.linspace(-l / 2 + 0.002, l / 2 - 0.004, 9)
    rod(B, "webbing", F(np.c_[x, np.zeros(9), 0.0002 + 0.0032 * np.exp(-((x + 0.0012) / 0.0040) ** 2)]), up, w - 0.0014, 0.0016)

"""曲面に部品を載せる道具。体や衣服の上に、実寸の座標 (横 s, 縦 t、単位 m) で装備を配置する。"""
import numpy as np
from lib import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def smooth_grid(P, it, keep_u=True):
    """格子をならす。u 方向の両端は動かさない"""
    P = P.copy()
    for _ in range(it):
        Q = np.pad(P, ((1, 1), (1, 1), (0, 0)), mode="edge")
        M = (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:] + 4 * P) / 8
        if keep_u:
            M[0], M[-1] = P[0], P[-1]
        P = M
    return P


class Surf:
    """格子 (nu, nv, 3) の曲面。at(q) は実寸の (s, t) → 位置・外向き法線。原点は格子の中央"""

    def __init__(self, P, out):
        self.P = np.asarray(P, float)
        n = vertex_normals_grid(self.P)
        self.N = n * np.sign((n * out).sum())
        d = lambda ax: np.linalg.norm(np.diff(self.P, axis=ax), axis=2).mean(1 - ax)
        self.s, self.t = (np.r_[0, np.cumsum(d(k))] for k in (0, 1))
        self.s -= self.s[-1] / 2
        self.t -= self.t[-1] / 2
        self.w, self.h = self.s[-1] * 2, self.t[-1] * 2

    def at(self, q):
        q = np.asarray(q, float)
        out = []
        # 端の外は接線方向へ延長する
        k = []
        for x, g in ((q[..., 0], self.s), (q[..., 1], self.t)):
            i = np.clip(np.searchsorted(g, x) - 1, 0, len(g) - 2)
            k.append((i, (x - g[i]) / (g[i + 1] - g[i])))
        (i, a), (j, b) = k
        a, b = a[..., None], b[..., None]
        for A in (self.P, self.N):
            out.append((A[i, j] * (1 - b) + A[i, j + 1] * b) * (1 - a) + (A[i + 1, j] * (1 - b) + A[i + 1, j + 1] * b) * a)
        return out[0], unit(out[1])

    def lift(self, h):
        S = object.__new__(Surf)
        S.__dict__.update(self.__dict__)
        S.P = self.P + self.N * h
        return S


def upright(S, c, size, radius=0.25, tilt=0.35):
    """S の c に立てた、ゆるく湾曲した面。中身の詰まったポーチは体の丸みになじみきらない。
    tilt: 面の上下の傾きに従う割合"""
    P, N = S.at(np.asarray(c, float))
    N = unit(N * [1, 1, tilt])
    s = unit(np.cross([0, 0, 1.0], N))
    x, y = np.meshgrid(np.linspace(-0.6, 0.6, 13) * size[0], np.linspace(-0.6, 0.6, 7) * size[1], indexing="ij")
    return Surf(P + x[..., None] * s + y[..., None] * np.cross(N, s) - (x * x / (2 * radius))[..., None] * N, N)


def around(tree, center, a0, a1, z0, z1, step=0.008, smooth=6, hull=False, ends=None):
    """縦軸 center(z) のまわりを角度 a0→a1 (前 = −90°、右 = 0°) で包む面。
    hull: 横断面の凹みを渡す (張ったベルトはしわや腰のくぼみに沿わない)。ends: 横断面の両端に足す点 (x, y)"""
    nz = max(4, round(abs(z1 - z0) / step))
    na = max(6, round(abs(a1 - a0) * 0.17 / step))
    rows = []
    for z in np.linspace(z0, z1, nz + 1):
        c = np.array([*center(z), z])
        r = []
        for a in np.linspace(a0, a1, na + 1):
            d = np.array([np.cos(a), np.sin(a), 0])
            h = tree.ray_cast(Vector(c + d * 0.5), Vector(-d))[0]
            r.append(np.array(h) if h is not None else r[-1])
        r = np.array(r)
        if hull:
            r = np.c_[taut_ring(np.vstack([ends[:1], r[:, :2], ends[1:]]) if ends is not None else r[:, :2], na), np.full(na + 1, z)]
        rows.append(r)
    P = smooth_grid(np.stack(rows, 1), smooth)
    S = Surf(P, unit((P - np.array([*center((z0 + z1) / 2), 0])) * [1, 1, 0]))
    S.s -= S.s[na // 2]  # 横の原点は角度の中央 (左右で丸みが違っても正面がずれない)
    return S


def taut_ring(p, n, turn=1):
    """端から端まで張ったひもの道筋 (外側の凸包)。turn: 点の並びが反時計回りなら 1、時計回りなら −1"""
    out = []
    for q in p:
        while len(out) > 1 and turn * np.cross(np.r_[out[-1] - out[-2], 0], np.r_[q - out[-1], 0])[2] <= 0:
            out.pop()
        out.append(q)
    return resample(np.array(out), n)


def outline(w, h, r, cut=(0, 0), cutb=(0, 0, 0), flare=0.0):
    """角丸の四辺形の左右の辺 x(t)。cut: 上の両角を斜めに落とす (幅, 高さ)、cutb: 下の角 (左の幅, 右の幅, 高さ)、
    flare: 下辺を上辺より広げる量 (片側)"""

    def side(sg):
        def f(t):
            t = np.asarray(t, float)
            x = w / 2 - flare * np.clip((t + h / 2) / h, 0, 1)
            if cut[1]:
                x = x - cut[0] * np.clip((t - (h / 2 - cut[1])) / cut[1], 0, 1)
            if cutb[2]:
                x = x - cutb[sg > 0] * np.clip((cutb[2] - h / 2 - t) / cutb[2], 0, 1)
            e = np.clip(np.abs(t) - (h / 2 - r), 0, r)
            return sg * (x - (r - np.sqrt(np.maximum(r * r - e * e, 0))))

        return f

    return side(-1), side(1)


def lay(B, S, c, size, base, puff=0.0, mat="camo", r=0.008, edge=0.003, cut=(0, 0), cutb=(0, 0, 0), flare=0.0, shift=(0, 0),
        step=0.0085, stitch=(), wrinkle=0.0, floor=-0.0015, top=None, rot=0.0, back=False, sink=0.0, open_top=False, relief=None):
    """曲面 S の c を中心に、幅×高さ size の部品を厚み base で載せる。puff: 中央の膨らみ、floor: 側面を下ろす深さ。
    top: 上端で厚みに掛ける倍率、sink: 縫い目の沈み込み、open_top: 上辺を縫わない (ポケットの口)、
    relief: 型の凹凸 (部品の座標 → 高さ)。
    戻り値: 表面に乗る面 (この上にさらに載せられる)。g に型紙上の原点を持ち、同じ生地が続く部品の柄をつなげられる"""
    w, h = size
    xl, xr = outline(w, h, r, cut, cutb, flare)
    nv = max(3, round((h - 2 * r) / step))
    nu = max(4, round(w / step))
    # 角の丸みと、斜めに落とす角の折れ目に点を寄せる
    arc = r * (1 - np.cos(np.linspace(0, np.pi / 2, 5)))
    knots = [k for k, on in ((h / 2 - cut[1], cut[1]), (cutb[2] - h / 2, cutb[2])) if on]
    t = np.unique(np.r_[-h / 2 + arc, np.linspace(-h / 2 + r, h / 2 - r, nv + 1), h / 2 - arc, knots].round(6))
    nv = len(t)
    nu += 1
    u = np.linspace(0, 1, nu)
    if stitch and sink:  # 縫い目のくぼみを表せるよう、縁の近くを細かくする
        e_ = np.array([0.4, 1.0, 1.7]) * max(stitch) / w
        u = np.unique(np.r_[0, e_, np.linspace(2.6 * max(stitch) / w, 1 - 2.6 * max(stitch) / w, max(4, nu - 5)), 1 - e_, 1])
        nu = len(u)
    cs, sn = np.cos(rot), np.sin(rot)
    place = lambda q: q @ np.array([[cs, sn], [-sn, cs]]) + c
    XL, XR = xl(t), xr(t)
    q = np.stack([XL + (XR - XL) * u[:, None], np.repeat(t[None], nu, 0)], -1)

    def inside(q):
        """縁までの距離 (およそ)"""
        a, b = xl(np.clip(q[..., 1], -h / 2, h / 2)), xr(np.clip(q[..., 1], -h / 2, h / 2))
        return np.minimum(np.minimum(q[..., 0] - a, b - q[..., 0]), np.minimum(q[..., 1] + h / 2, 1.0 if open_top else h / 2 - q[..., 1]))

    def height(q):
        x, y = q[..., 0] / (w / 2), q[..., 1] / (h / 2)
        f = (np.clip(1 - x**2, 0, 1) * np.clip(1 - y**2, 0, 1)) ** 0.8
        if open_top:
            f = np.where(y > 0, np.clip(1 - x**2, 0, 1) ** 0.8, f)
        k = 1 if top is None else 1 + (top - 1) * (y + 1) / 2
        out = base * k + puff * f
        if wrinkle:
            a, b = q[..., 0] + c[0] * 3, q[..., 1] + c[1] * 5
            n = np.sin(a * 95 + b * 60) * np.sin(b * 130 - a * 45) + 0.6 * np.sin(a * 210 - b * 170 + 1.3)
            out = out + wrinkle * n * np.clip(f * 1.5, 0, 1) ** 1.5
        if sink and stitch:
            # 糸で締まった所が沈み、そこから細かい引きつれが内側へ延びる
            d = inside(q)
            m = max(stitch)
            out = out - sink * np.exp(-(((d - m) / (m * 0.6)) ** 2))
            pull = np.sin((q[..., 0] + q[..., 1] * 0.8) * 390 + np.sin(q[..., 1] * 90) * 1.5) + 0.5 * np.sin((q[..., 0] - q[..., 1]) * 230 + 2)
            out = out + sink * 0.55 * pull * np.clip((d - m) / 0.004, 0, 1) * np.exp(-np.clip(d - m, 0, None) / 0.013)
        return out if relief is None else out + relief(q)

    H = height(q)
    g = place(q)
    P, N = S.at(g)
    e = min(edge, base * 0.5)
    # 縁: 表 → 丸み → 側面。UV も同じ長さだけ外へ延ばす。
    # 外向きは輪郭の傾きから求める (角の近くは点の間隔が詰まり、隣との差分では横へ倒れて縁が波打つ)
    o2 = np.zeros_like(q)
    o2[0] = unit(np.stack([-np.ones(nv), np.gradient(XL, t)], 1))
    o2[-1] = unit(np.stack([np.ones(nv), -np.gradient(XR, t)], 1))
    o2[1:-1, 0], o2[1:-1, -1] = (0, -1), (0, 1)
    o2 = o2 @ np.array([[cs, sn], [-sn, cs]])
    o3 = unit(S.at(g + o2 * 1e-4)[0] - P)
    rings = [(0.0, 0.0, 0.0)] + [(np.sin(a) * e, (np.cos(a) - 1) * e, a * e) for a in (0.5, 1.05, np.pi / 2)]
    walls = 1 if base < 0.012 else 3
    m = 3 + walls
    T, U = np.zeros((nu + 2 * m, nv + 2 * m, 3)), np.zeros((nu + 2 * m, nv + 2 * m, 2))
    R = np.zeros_like(T)
    for k in range(m, -1, -1):
        if k <= 3:
            o, dh, l = rings[k]
            hh = H + dh
        else:
            f = (k - 3) / walls
            o, hh = e, (H - e) * (1 - f) + floor * f
            l = np.pi / 2 * e + (H - e - hh)
        iu, iv = (np.clip(np.arange(-k, n_ + k), 0, n_ - 1) for n_ in (nu, nv))
        w_ = (slice(m - k, m + nu + k), slice(m - k, m + nv + k))
        T[w_] = (P + o3 * o + N * hh[..., None])[np.ix_(iu, iv)]
        U[w_] = (g + o2 * np.broadcast_to(np.asarray(l)[..., None] if np.ndim(l) else l, o2.shape) + shift)[np.ix_(iu, iv)]
        R[w_] = (N * (1 if k < 3 else 0.3) + o3 * (k > 1))[np.ix_(iu, iv)]
    B.grid(mat, T, U, like=R)
    if back:
        B.grid("lining" if mat == "camo" else mat, P + N * floor, g, like=-N)
    for ins in stitch:
        tt = np.linspace(-h / 2 + ins, h / 2 - ins, max(8, round(h / 0.006)))
        a, b = np.minimum(xl(tt) + ins, -0.001), np.maximum(xr(tt) - ins, 0.001)
        path = np.vstack([np.stack([b, tt], 1)[::-1], np.stack([a, tt], 1)])
        path = path if open_top else np.vstack([path, path[:1]])
        path = resample(path, round(length(path) / 0.004))
        Q, M = S.at(place(path))
        B.stitches(Q + M * (height(path) + 0.0003)[:, None], M, pitch=0.0042, dash=0.0029, width=0.0009)
    out = object.__new__(Surf)
    out.__dict__.update(S.__dict__)
    out.at = lambda q_: (lambda a, b, hh: (a + b * hh[..., None], b))(*S.at(place(np.asarray(q_, float))), height(np.asarray(q_, float)))
    out.g = np.asarray(shift, float) + c
    return out


def velcro(B, S, c, size, rot=0.0, r=0.0022, pile=0.0017, floor=-0.0015):
    """面ファスナーのループ面。織りの耳を残した台布を縁で縫い付け、内側に起毛が立つ"""
    w, h = size
    b = lay(B, S, c, size, 0.0009, mat="webbing", r=r, edge=0.0005, rot=rot, stitch=(0.0021,), step=0.012, floor=floor)
    return lay(B, b, (0, 0), (w - 0.0064, h - 0.0064), pile - 0.0009, 0.0002, mat="loop", r=r, edge=0.0008, step=0.01, shift=(c[0] * 1.7, c[1] * 1.3))


def tree_of(X, F):
    return BVHTree.FromPolygons(np.asarray(X).tolist(), np.asarray(F).tolist())

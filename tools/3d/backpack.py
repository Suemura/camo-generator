"""米軍 MOLLE II アサルトパック (3 デイパック)。寸法はこのファイルが正本。

実物の特徴: 上が丸い縦長の本体、前面に箱形のポケット、それを上から覆うフード状のフタ、
フタから底へ下る 2 本のストラップとバックル、本体とポケットを引き寄せる側面の圧縮ストラップ、
25mm 幅を 25mm 間隔で並べ 38mm ごとに縫い留めた PALS テープ。
座標は x 右 / −y 前 / z 上。背中側の面が y = 0。
"""
import math

import numpy as np
from lib import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from props import box, ribbon, ribbon2, tube

W, H = 0.325, 0.475
DEPTH_LO, DEPTH_HI = 0.165, 0.125  # 本体の厚み (底 / 頂部)
PW, PZ0, PZ1, PD = 0.298, 0.014, 0.305, 0.082  # 前ポケットの幅・下端・上端・厚み
STEP = 0.0085


def outline(w, z0, z1, rb, rt, n=None):
    """下辺中央から反時計回り (前から見て右 → 上 → 左) の角丸の輪郭"""
    a = w / 2
    arc = lambda cx, cz, r, t0: [(cx + r * math.cos(t), cz + r * math.sin(t)) for t in np.linspace(t0, t0 + np.pi / 2, 24)]
    p = [(0, z0)] + arc(a - rb, z0 + rb, rb, -np.pi / 2) + arc(a - rt, z1 - rt, rt, 0)
    p += arc(-a + rt, z1 - rt, rt, np.pi / 2) + arc(-a + rb, z0 + rb, rb, np.pi) + [(0, z0)]
    p = np.array(p)
    return resample(p, n or round(length(p) / STEP))


def edge_dist(q, line):
    """輪郭からの距離と、最も近い点への向き (外向き)"""
    a, b = line[:-1], line[1:]
    e = b - a
    t = np.clip(((q[:, None] - a) * e).sum(-1) / np.maximum((e * e).sum(-1), 1e-12), 0, 1)
    c = a + t[..., None] * e
    d = np.linalg.norm(q[:, None] - c, axis=-1)
    k = np.argmin(d, 1)
    i = np.arange(len(q))
    o = c[i, k] - q
    return d[i, k], o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-9)


def puff(d, B, R):
    """縫い目から立ち上がる丸み。戻り値: 高さと、丸みで増える型紙の長さ"""
    t = np.linspace(0, 1, 200)
    h = np.sqrt(1 - (1 - t) ** 2) ** 0.85
    arc = np.r_[0, np.cumsum(np.hypot(np.diff(t) * R, np.diff(h) * B))]
    u = np.clip(d / R, 0, 1)
    return B * np.interp(u, t, h), (arc[-1] - np.interp(u, t, arc)) - R * (1 - u)


front_y = lambda z: -(DEPTH_LO + (DEPTH_HI - DEPTH_LO) * np.clip(z / H, 0, 1))
BODY = outline(W, 0.0, H, 0.045, 0.105)


def body_front(x, z):
    q = np.stack([np.ravel(x), np.ravel(z)], 1)
    d, _ = edge_dist(q, BODY)
    return (front_y(q[:, 1]) - puff(d, 0.024, 0.075)[0]).reshape(np.shape(x))


def grid_faces(nu, nv):
    I = np.arange(nu * nv).reshape(nu, nv)
    a, b, c, d = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel()
    alt = (np.add.outer(np.arange(nu - 1), np.arange(nv - 1)).ravel() % 2)[:, None] > 0
    f1 = np.where(alt, np.stack([a, b, c], 1), np.stack([a, b, d], 1))
    f2 = np.where(alt, np.stack([a, c, d], 1), np.stack([b, c, d], 1))
    return np.vstack([f1, f2]), I


class Sewn:
    """型紙を縫い合わせ、中身の詰まった形の周りで余り布にしわを寄せる"""

    def __init__(self):
        self.V, self.UV, self.F, self.pairs, self.pins, self.n = [], [], [], [], [], 0

    def add(self, v, uv, f, out):
        """out: 表の向きの目安 (この向きに面をそろえる)"""
        v = np.asarray(v, float)
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        ref = out(v)[f[:, 0]] if callable(out) else np.asarray(out, float)
        if (fn * ref).sum() < 0:
            f = f[:, ::-1]
        o = self.n
        self.V.append(v)
        self.UV.append(np.asarray(uv, float))
        self.F.append(f + o)
        self.n += len(v)
        return o

    def solve(self, slack, lo, hi, steps=170, seams=()):
        V, UV, F = np.vstack(self.V), np.vstack(self.UV), np.vstack(self.F)
        w = weld(len(V), self.pairs)
        c = np.bincount(w)
        X0 = np.stack([np.bincount(w, V[:, k]) / c for k in range(3)], 1)
        WF = w[F]
        N0 = vertex_normals(X0, WF)
        con = constraints(V * slack, F, w)
        r = lambda a, b: np.sin(X0 @ np.array(a) + b)
        X = X0 + N0 * (0.003 * r((71, 93, 57), 0) * r((-47, 38, 101), 1) + 0.0006 * r((210, -160, 190), 2))[:, None]

        def push(x):
            h = ((x - X0) * N0).sum(1)
            x += N0 * (np.clip(h, lo, hi) - h)[:, None]

        pins = np.unique(w[np.array(self.pins, int)]) if self.pins else None
        if pins is not None:
            X[pins] = X0[pins]
        X = simulate(X, con, [(steps, 2.5, 0.92)], pins=pins, extra=push, dt=1 / 200, iters=8, bend=2.5e-6, squash=0.85)
        X = laplacian_smooth(X, WF, 2, 0.5, keep=pins)
        s = np.unique(w[np.array([a for a, _ in self.pairs], int)])
        X[s] -= vertex_normals(X, WF)[s] * 0.0016  # 縫い目は沈む
        self.X, self.WF, self.w, self.N = X, WF, w, vertex_normals(X, WF)
        self.uv, self.f = UV, F
        return self

    def emit(self, B):
        B.add("camo", self.X[self.w], self.f, self.uv, self.N[self.w])

    def seam(self, B, idx, toward, off=0.005):
        """縫い目に沿ったステッチ。toward: 縫い代のある側の点"""
        i = self.w[np.asarray(idx)]
        p, q = self.X[i], self.N[i]
        t = np.gradient(p, axis=0)
        s = np.cross(q, t)
        s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9)
        s *= np.sign((s * (np.asarray(toward) - p)).sum(1, keepdims=True))
        tree = BVHTree.FromPolygons(self.X.tolist(), self.WF.tolist())
        P, M = [], []
        for a in p + s * off:
            c, n, _, _ = tree.find_nearest(Vector(a))
            P.append(c)
            M.append(n)
        B.stitches(np.array(P) + np.array(M) * 0.0002, np.array(M), pitch=0.0044, dash=0.003)


def main_body():
    S = Sewn()
    n = len(BODY) - 1
    offs = []
    for side in ("front", "back"):
        q, f, ix = triangulate([BODY], STEP)
        d, o = edge_dist(q, BODY)
        b, ex = puff(d, *((0.024, 0.075) if side == "front" else (0.008, 0.05)))
        uv = q + o * ex[:, None]
        if side == "front":
            v, nrm = np.stack([q[:, 0], front_y(q[:, 1]) - b, q[:, 1]], 1), (0, -1, 0)
        else:
            v, nrm = np.stack([q[:, 0], b, q[:, 1]], 1), (0, 1, 0)
            uv = uv * [-1, 1] + [0.9, 0.1]
        offs.append((S.add(v, uv, f, nrm), ix[0]))
    # まち: 底の中央で突き合わせた 1 本の帯
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(BODY, axis=0), axis=1))]
    t = np.gradient(BODY, axis=0)
    t[0] = t[-1] = (1, 0)
    nn = np.stack([t[:, 1], -t[:, 0]], 1) / np.linalg.norm(t, axis=1, keepdims=True)
    m = round(DEPTH_LO / STEP)
    k = np.linspace(0, 1, m + 1)
    y0 = front_y(BODY[:, 1])
    lift = np.where(nn[:, 1] < -0.5, 0.003, 0.012)[:, None] * (4 * k * (1 - k)) ** 0.7
    P = np.stack([BODY[:, :1] + nn[:, :1] * lift, y0[:, None] * (1 - k), BODY[:, 1:] + nn[:, 1:] * lift], -1)
    f, I = grid_faces(n + 1, m + 1)
    uv = np.stack([-y0[:, None] * k + 0.4, np.repeat(s[:, None], m + 1, 1)], -1)
    flat = np.repeat(np.c_[nn[:, 0], np.zeros(n + 1), nn[:, 1]][:, None], m + 1, 1).reshape(-1, 3)
    g = S.add(P.reshape(-1, 3), uv.reshape(-1, 2), f, lambda _: flat)
    for (o, ix), j in zip(offs, (0, m)):
        S.pairs += [(o + ix[i % n], g + I[i, j]) for i in range(n + 1)]
    S.pairs += [(g + I[0, j], g + I[n, j]) for j in range(m + 1)]
    S.solve(1.04, -0.004, 0.0085)
    S.X[:, 2] = np.maximum(S.X[:, 2], 0.0006)
    S.N = vertex_normals(S.X, S.WF)
    S.loop = [[g + I[i, j] for i in range(n + 1)] for j in (0, m)]
    return S


def pocket():
    """前ポケット。本体側は開いたまま本体の前面へ縫い付ける"""
    S = Sewn()
    L = outline(PW, PZ0, PZ1, 0.045, 0.03)
    n = len(L) - 1
    q, f, ix = triangulate([L], STEP)
    d, o = edge_dist(q, L)
    b, ex = puff(d, 0.021, 0.06)
    py = lambda z: front_y(z) - 0.012 - PD
    a = S.add(np.stack([q[:, 0], py(q[:, 1]) - b, q[:, 1]], 1), q + o * ex[:, None] + [0.17, 0.41], f, (0, -1, 0))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
    t = np.gradient(L, axis=0)
    t[0] = t[-1] = (1, 0)
    nn = np.stack([t[:, 1], -t[:, 0]], 1) / np.linalg.norm(t, axis=1, keepdims=True)
    m = round((PD + 0.01) / STEP)
    k = np.linspace(0, 1, m + 1)
    y0, y1 = py(L[:, 1]), body_front(L[:, 0], L[:, 1]) + 0.004
    lift = np.where(nn[:, 1] < -0.5, 0.002, 0.009)[:, None] * (4 * k * (1 - k)) ** 0.7
    P = np.stack([L[:, :1] + nn[:, :1] * lift, y0[:, None] * (1 - k) + y1[:, None] * k, L[:, 1:] + nn[:, 1:] * lift], -1)
    f, I = grid_faces(n + 1, m + 1)
    flat = np.repeat(np.c_[nn[:, 0], np.zeros(n + 1), nn[:, 1]][:, None], m + 1, 1).reshape(-1, 3)
    uv = np.stack([(y1 - y0)[:, None] * k + 0.1, np.repeat(s[:, None], m + 1, 1) + 0.3], -1)
    g = S.add(P.reshape(-1, 3), uv.reshape(-1, 2), f, lambda _: flat)
    S.pairs = [(a + ix[0][i % n], g + I[i, 0]) for i in range(n + 1)] + [(g + I[0, j], g + I[n, j]) for j in range(m + 1)]
    S.pins = [g + I[i, m] for i in range(n + 1)]
    S.solve(1.04, -0.004, 0.008)
    S.X[:, 2] = np.maximum(S.X[:, 2], 0.0006)
    S.N = vertex_normals(S.X, S.WF)
    S.loop = [g + I[i, 0] for i in range(n + 1)]
    return S


FLAP_Z = 0.226


def flap():
    """ポケットを覆うフード。天面と前垂れは 1 枚続きで、左右の頬当てを縫い足す"""
    S = Sewn()
    a, r = PW / 2 + 0.0135, 0.032
    yb = front_y(0.3) - 0.004
    yf = front_y(0.26) - 0.012 - PD - 0.0235
    path = [(-a, yb)] + [(-a + r - r * math.cos(t), yf + r - r * math.sin(t)) for t in np.linspace(0, np.pi / 2, 14)]
    path += [(a - r + r * math.sin(t), yf + r - r * math.cos(t)) for t in np.linspace(0, np.pi / 2, 14)] + [(a, yb)]
    path = resample(path, round(length(path) / STEP))
    n = len(path) - 1
    top = lambda y: 0.352 - 0.052 * np.clip((yb - y) / (yb - yf), 0, 1) ** 1.3
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    s -= s[-1] / 2
    t = np.gradient(path, axis=0)
    nn = np.stack([t[:, 1], -t[:, 0]], 1) / np.linalg.norm(t, axis=1, keepdims=True)
    m = 11
    k = np.linspace(0, 1, m + 1)
    z1 = top(path[:, 1])
    Z = FLAP_Z + (z1 - FLAP_Z)[:, None] * k
    lift = 0.009 * np.sqrt(np.clip(1 - k**2, 0, 1)) * (0.75 + 0.25 * k) - 0.004 * (1 - k) ** 2
    P = np.stack([path[:, :1] + nn[:, :1] * lift, path[:, 1:] + nn[:, 1:] * lift, Z], -1)
    f, I = grid_faces(n + 1, m + 1)
    flat = np.repeat(np.c_[nn, np.zeros(n + 1)][:, None], m + 1, 1).reshape(-1, 3)
    uv = np.stack([np.repeat(s[:, None], m + 1, 1) + 0.6, Z + 0.35], -1)
    g = S.add(P.reshape(-1, 3), uv.reshape(-1, 2), f, lambda _: flat)
    back = resample([(a, yb), (-a, yb)], round(2 * a / STEP))
    q, f, ix = triangulate([path, back], STEP)
    d, o = edge_dist(q, path)
    b, ex = puff(d, 0.013, 0.05)
    zq = top(q[:, 1]) + b * np.clip((yb - q[:, 1]) / 0.03, 0, 1)
    v = np.stack([q[:, 0], q[:, 1], zq], 1)
    # 本体前面の丸みに沿わせて後端を縫い付ける
    e = np.clip(1 - (yb - q[:, 1]) / 0.05, 0, 1)
    v[:, 1] += (body_front(q[:, 0] * 0.96, zq) + 0.003 - yb) * e
    # 前垂れと柄が続くように、天面の v を前縁の高さから測る
    uvl = np.stack([q[:, 0] + 0.6, top(yf) + 0.35 + (q[:, 1] - yf)], 1) + o * ex[:, None]
    c = S.add(v, uvl, f, (0, 0, 1))
    S.pairs = [(c + ix[0][i], g + I[i, m]) for i in range(n + 1)]
    S.pins = [c + i for i in ix[1]] + [g + I[i, j] for i in (0, n) for j in range(m + 1)]
    S.solve(1.045, -0.003, 0.0075)
    S.edge = [g + I[i, 0] for i in range(n + 1)]
    S.ridge = [g + I[i, m] for i in range(n + 1)]
    return S


def buckle(B, c, along, n, w=0.025):
    """差し込みバックル。along: ストラップの向き (受け側 → 差し込み側)"""
    along, n = np.array(along, float), np.array(n, float)
    along /= np.linalg.norm(along)
    n -= along * (n @ along)
    n /= np.linalg.norm(n)
    R = np.stack([np.cross(n, along), n, along], 1)
    at = lambda x, y, z: np.asarray(c) + R @ np.array([x, y, z])
    h = w / 2 + 0.0042
    box(B, "buckle", at(0, 0.0045, -0.0135), (h, 0.0048, 0.0125), 0.003, R, k=3)
    box(B, "buckle", at(0, 0.0045, 0.0175), (h, 0.0042, 0.009), 0.0026, R, k=3)
    for sg in (1, -1):
        box(B, "buckle", at(sg * (h - 0.0025), 0.0045, 0.0045), (0.0032, 0.0038, 0.0085), 0.002, R, k=3)
    box(B, "buckle", at(0, 0.0045, 0.0045), (0.0036, 0.003, 0.0085), 0.0015, R, k=3)


def smooth(P, it):
    P = P.copy()
    for _ in range(it):
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    return P


def taut(s, h):
    """張ったテープは凹みに沿わず、上側の凸包になる"""
    hull = []
    for p in zip(s, h):
        while len(hull) > 1 and (hull[-1][0] - hull[-2][0]) * (p[1] - hull[-2][1]) >= (hull[-1][1] - hull[-2][1]) * (p[0] - hull[-2][0]):
            hull.pop()
        hull.append(p)
    hull = np.array(hull)
    return np.interp(s, hull[:, 0], hull[:, 1])


def pad(B, P, N, width, thick):
    """中綿入りの肩ひも。表は迷彩、縁はテープでくるむ"""
    t = np.gradient(P, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    N = N - t * (N * t).sum(1, keepdims=True)
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    s = np.cross(t, N)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    x = np.linspace(-1, 1, 13)
    prof = thick / 2 * (1 - np.abs(x) ** 5) ** 0.5
    wv = 1 + 0.1 * np.sin(d * 95)[:, None]
    for sg in (1, -1):
        G = P[:, None] + s[:, None] * (x * width / 2 * 0.985)[None, :, None] + sg * N[:, None] * (prof[None] * wv + 0.001)[..., None]
        uv = np.stack(np.meshgrid(d + 0.2, x * width / 2 + 0.5, indexing="ij"), -1)[..., ::-1]
        B.grid("camo", G, uv, like=np.repeat(sg * N[:, None], 13, 1))
    for sg in (1, -1):
        e = P + s * sg * width / 2
        q = [(-0.0045, 0.5), (-0.002, 0.42), (0.0006, 0.22), (0.0012, 0), (0.0006, -0.22), (-0.002, -0.42), (-0.0045, -0.5)]
        G = np.stack([e + s * sg * a + N * b * (thick * 0.9 + 0.001) for a, b in q], 1)
        out = np.stack([s * sg * (1 - abs(b)) + N * b for _, b in q], 1)
        B.grid("webbing", G, np.stack(np.meshgrid(d, np.linspace(0, 0.016, 7), indexing="ij"), -1), like=out)


def backpack(out):
    body, pock, hood = main_body(), pocket(), flap()
    B = Build()
    for S in (body, pock, hood):
        S.emit(B)
    trees = [BVHTree.FromPolygons(S.X.tolist(), S.WF.tolist()) for S in (body, pock, hood)]

    def hit(o, d, which=(0, 1, 2)):
        best = None
        for k in which:
            c, n, _, l = trees[k].ray_cast(Vector(o), Vector(d))
            if c is not None and (best is None or l < best[2]):
                best = (np.array(c), np.array(n), l)
        if best and best[1] @ np.array(d) > 0:
            best = (best[0], -best[1], best[2])
        return best

    # 縫い目
    mid = np.array([0, 0, H * 0.5])
    for lp, y in zip(body.loop, (-0.4, 0.3)):
        body.seam(B, lp, (0, y, H / 2))
        body.seam(B, lp, (0, -0.08, H / 2) * np.array([1, 1, 1]) + (np.array(body.X[body.w[lp]]) - mid) * [1.2, 0, 1.2])
    pock.seam(B, pock.loop, (0, -0.6, 0.15))
    hood.seam(B, hood.ridge, (0, front_y(0.3) - 0.05, 0.5))

    # フタの裾: くるみ縁と裏地
    i = hood.w[hood.edge]
    e, en = smooth(hood.X[i], 1), smooth(hood.N[i], 4)
    en[:, 2] = 0
    en /= np.linalg.norm(en, axis=1, keepdims=True)
    up = np.array([0, 0, 1.0])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]
    G = np.stack([e + up * a + en * b for a, b in [(0.0165, 0.0036), (0.016, 0.0056), (0.008, 0.0052), (0, 0.0034), (-0.0016, 0.0004), (0, -0.0024), (0.016, -0.003)]], 1)
    B.grid("webbing", G, np.stack(np.meshgrid(d, np.linspace(0, 0.03, 7), indexing="ij"), -1), like=np.stack([en, en, en, en, -np.repeat(up[None], len(e), 0), -en, -en], 1))
    B.stitches(e + up * 0.0125 + en * 0.0056, en)
    rows = [hood.w[np.array(hood.edge) + j] for j in range(9)]
    L = np.stack([hood.X[r] - hood.N[r] * 0.0028 for r in rows], 1)
    B.grid("lining", L, like=-np.stack([hood.N[r] for r in rows], 1))

    # PALS テープ。38mm ごとに縫い留め、間はわずかに浮く
    def pals(points, dirs, which, tack=0.0381, first=None):
        h = [hit(o, dirs, which) for o in points]
        if any(x is None for x in h):
            raise ValueError("PALS テープが布から外れている")
        P, N = np.array([x[0] for x in h]), np.array([x[1] for x in h])
        P, N = smooth(P, 6), smooth(N, 25)
        N /= np.linalg.norm(N, axis=1, keepdims=True)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        first = 0.006 if first is None else first
        ph = np.abs(np.sin((s - first) / tack * np.pi)) ** 0.8
        ph *= (s > first) & (s < s[-1] - 0.006)
        P = P + N * (0.0012 + 0.0022 * ph)[:, None]
        ribbon(B, P, N, 0.0254, 0.0014, shift=(0, float(P[0, 2])))
        ts = list(np.arange(first, s[-1] - 0.004, tack)) + [s[-1] - 0.006]
        t = np.gradient(P, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        for c in ts:
            j = int(np.argmin(np.abs(s - c)))
            w = np.cross(N[j], t[j])
            for o in (-0.0012, 0.0012):
                a = P[j] + t[j] * o + N[j] * 0.0015
                B.stitches(np.array([a - w * 0.0115, a + w * 0.0115]), np.repeat(N[j][None], 2, 0), pitch=0.0026, dash=0.0022)

    # 前から見て左→右、テープの上下がそろう向きに点を並べる
    pals([(x, -0.7, 0.418 + 0.004 * math.cos(x * 9)) for x in np.linspace(0.118, -0.118, 60)], (0, 1, 0), (0,), first=0.0048)
    for sg in (1, -1):
        for z in (0.082, 0.133, 0.184):
            ys = np.linspace(-0.014, front_y(z) + 0.024, 32)
            pals([(sg * 0.6, y, z) for y in (ys if sg < 0 else ys[::-1])], (-sg, 0, 0), (0,))
            ys = np.linspace(front_y(z) - 0.03, front_y(z) - PD - 0.002, 20)
            pals([(sg * 0.6, y, z) for y in (ys if sg < 0 else ys[::-1])], (-sg, 0, 0), (1,))

    # 側面の圧縮ストラップ (上下 2 本)。本体の背側からポケットの縁へ張る
    for sg in (1, -1):
        for z, y1, yb in ((0.318, front_y(0.318) - 0.035, -0.098), (0.04, front_y(0.04) - 0.05, -0.145)):
            ys = np.linspace(-0.02, y1, 60)
            h = [hit((sg * 0.6, y, z), (-sg, 0, 0)) for y in ys]
            x = taut(-ys, np.array([sg * q[0][0] for q in h]))
            P = np.stack([sg * (x + 0.0045), ys, np.full(60, z)], 1)
            P = smooth(P, 10)
            N = np.repeat(np.array([[sg, 0, 0.0]]), 60, 0)
            N[:, 1] = np.gradient(P[:, 0] * sg, ys) * -1
            N /= np.linalg.norm(N, axis=1, keepdims=True)
            keep = (ys > yb + 0.024) | (ys < yb - 0.024)
            for part in (ys > yb + 0.02, ys < yb - 0.02):
                p, q = P[part], N[part]
                if sg > 0:
                    p, q = p[::-1], q[::-1]
                ribbon(B, p, q, 0.0254, 0.0016, shift=(0.1, z))
            j = int(np.argmin(np.abs(ys - yb)))
            buckle(B, P[j], P[j - 1] - P[j + 1], N[j])
            assert keep.any()
            # 余ったテープの折り返し
            j0 = int(np.argmin(np.abs(ys - (yb + 0.03))))
            c = P[j0]
            tail = bezier(c + N[j0] * 0.004, c + N[j0] * 0.022 + [0, 0.012, -0.004], c + N[j0] * 0.018 + [0, 0.045, -0.02], c + N[j0] * 0.007 + [0, 0.05, -0.05], 18)
            ribbon2(B, tail, np.repeat(N[j0][None], 18, 0) + [0, 0.35, 0.3], 0.0254, 0.0016)

    # 前面の 2 本: フタ → バックル → 底
    front = np.array([0, -1.0, 0])
    for sx in (-0.096, 0.096):
        zs = np.linspace(0.268, FLAP_Z - 0.01, 24)
        h = [hit((sx, -0.7, max(z, FLAP_Z + 0.004)), (0, 1, 0), (2,)) for z in zs]
        P = np.array([[sx, q[0][1] - 0.0045 * min(1, (0.268 - z) / 0.02 + 0.3), z] for q, z in zip(h, zs)])
        ribbon(B, smooth(P, 4), np.repeat(front[None], 24, 0), 0.0254, 0.0016, shift=(0.5, sx))
        for z in (0.262, 0.243):
            y = np.interp(-z, -zs, P[:, 1]) - 0.0018
            B.stitches(np.array([[sx - 0.0115, y, z], [sx + 0.0115, y, z]]), np.repeat(front[None], 2, 0), pitch=0.0026, dash=0.0022)
        zc = FLAP_Z - 0.034
        zs = np.linspace(zc - 0.018, 0.022, 50)
        Q = np.array([hit((sx, -0.7, z), (0, 1, 0), (1,))[0] for z in zs])
        Q[:, 1] = -taut(zs[::-1], -Q[::-1, 1])[::-1] - 0.002
        Q = smooth(Q, 6)
        yc = (P[-1, 1] + Q[0, 1]) / 2 - 0.001
        Q[:, 1] += (yc - Q[0, 1]) * np.linspace(1, 0, 50) ** 3
        under = bezier(Q[-1], Q[-1] + [0, 0.001, -0.014], Q[-1] + [0, 0.012, 0.0015 - Q[-1, 2]], [sx, Q[-1, 1] + 0.05, 0.0012], 14)
        Q = np.vstack([Q, under[1:]])
        t = np.gradient(Q, axis=0)
        N = np.stack([np.zeros(len(Q)), t[:, 2], -t[:, 1]], 1)
        N = N / np.linalg.norm(N, axis=1, keepdims=True)
        ribbon(B, Q, N, 0.0254, 0.0016, shift=(0.7, sx))
        buckle(B, [sx, yc + 0.001, zc], [0, 0.0, -1], front, 0.0262)
        # 余りを留める輪
        j = 34
        box(B, "webbing", Q[j] + N[j] * 0.0016, (0.0148, 0.0024, 0.0095), 0.0015, k=3)

    # ポケットのファスナーの引き手 (フタの下から覗くひも)
    for sg in (1, -1):
        q = hit((sg * 0.022, -0.7, FLAP_Z - 0.02), (0, 1, 0), (1,))[0]
        for o in (-0.0028, 0.0028):
            tube(B, "webbing", bezier([sg * 0.02 + o, q[1] - 0.004, FLAP_Z + 0.004], [sg * 0.026 + o, q[1] - 0.009, FLAP_Z - 0.012], [sg * 0.034 + o, q[1] - 0.009, FLAP_Z - 0.026], [sg * 0.043 + o, q[1] - 0.004, FLAP_Z - 0.044], 14), 0.0019, 8)
    # ポケット上部のファスナー覆い
    pz = FLAP_Z - 0.036
    h = [hit((x, -0.7, pz), (0, 1, 0), (1,)) for x in np.linspace(0.128, -0.128, 70)]
    P = smooth(np.array([q[0] + q[1] * 0.0008 for q in h]), 6)
    ribbon(B, P, smooth(np.array([q[1] for q in h]), 20), 0.016, 0.0011, shift=(0.2, 0.2))

    # 本体のファスナー: まちの中央を越える歯と、2 本の引き手
    zy = lambda z: front_y(z) * 0.5
    ang = np.linspace(-0.62, np.pi + 0.62, 150)
    P, N = [], []
    for a in ang:
        dx, dz = math.cos(a), math.sin(a)
        o = np.array([dx * 0.5, zy(H * 0.8), 0.33 + dz * 0.5])
        c, n, _ = hit(o, (-dx, 0, -dz), (0,))
        P.append(c)
        N.append(n)
    P, N = smooth(np.array(P), 8), smooth(np.array(N), 20)
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    ribbon(B, P[::-1] + N[::-1] * 0.0006, N[::-1], 0.03, 0.001, shift=(0.3, 0.9))
    ribbon_teeth(B, P, N)
    top = P[len(P) // 2] + [0, 0, 0.003]
    for sg in (1, -1):
        box(B, "metal", top + [sg * 0.012, 0, 0.0025], (0.007, 0.0045, 0.003), 0.0015, k=3)
        tube(B, "webbing", bezier(top + [sg * 0.012, -0.004, 0.004], top + [sg * 0.02, -0.02, 0.018], top + [sg * 0.03, -0.045, 0.012], top + [sg * 0.034, -0.058, 0.004], 16), 0.0022, 8)

    # 背面: 持ち手・肩ひも・胸ひも
    hx = 0.05
    ztop = lambda x: hit((x, -0.03, 0.8), (0, 0, -1), (0,))[0]
    a, b = ztop(-hx), ztop(hx)
    q = bezier(a - [0, 0, 0.002], a + [0.004, 0.012, 0.042], b + [-0.004, 0.012, 0.042], b - [0, 0, 0.002], 40)
    t = np.gradient(q, axis=0)
    ribbon2(B, q, np.stack([-t[:, 2], np.zeros(40), t[:, 0]], 1), 0.0254, 0.003)
    back = lambda x, z: hit((x, 0.6, z), (0, -1, 0), (0,))[0][1]
    ribbon(B, np.stack([np.linspace(-0.12, 0.12, 40), [back(x, 0.408) + 0.001 for x in np.linspace(-0.12, 0.12, 40)], np.full(40, 0.408)], 1), np.repeat(np.array([[0, 1.0, 0]]), 40, 0), 0.0254, 0.0015)
    for sg in (1, -1):
        c = np.vstack([
            bezier([sg * 0.062, 0.006, 0.425], [sg * 0.064, 0.05, 0.44], [sg * 0.07, 0.062, 0.36], [sg * 0.076, 0.052, 0.30], 40),
            bezier([sg * 0.076, 0.052, 0.30], [sg * 0.084, 0.04, 0.22], [sg * 0.108, 0.034, 0.17], [sg * 0.132, 0.03, 0.115], 36)[1:],
        ])
        c = resample(c, 84)
        t = np.gradient(c, axis=0)
        n = np.cross(t, [sg * 1.0, 0, 0.12]) * sg
        n *= np.sign(n[40, 1])
        n /= np.linalg.norm(n, axis=1, keepdims=True)
        pad(B, c, n, 0.076, 0.012)
        # 縦のテープと、それを横切る PALS
        ribbon(B, (c + n * 0.0078)[4:] if sg < 0 else (c + n * 0.0078)[4:], n[4:], 0.0254, 0.0014)
        for j in (18, 28, 38):
            side = np.cross(n[j], t[j] / np.linalg.norm(t[j]))
            x = np.linspace(-1, 1, 24)[:, None]
            arch = 0.0074 + 0.0028 * np.clip(1 - np.abs(x) * 1.6, 0, 1) ** 0.5
            ribbon(B, c[j] + side * x * 0.036 + n[j] * arch, np.repeat(n[j][None], 24, 0), 0.0254, 0.0014)
        # 肩ひもの先: 調整バックル → テープ → 底の角
        e = c[-1] + n[-1] * 0.004
        along = t[-1] / np.linalg.norm(t[-1])
        fr = np.stack([np.cross(n[-1], along), n[-1], along], 1)
        box(B, "buckle", e + along * 0.008, (0.0165, 0.004, 0.013), 0.0025, fr, k=3)
        foot = np.array([sg * (W / 2 - 0.006), -0.012, 0.03])
        q = bezier(e + along * 0.014, e + along * 0.075, foot + [sg * 0.03, 0.06, -0.012], foot, 40)
        q[:, 2] = np.maximum(q[:, 2], 0.0145)
        s = np.linspace(0, 1, 40)[:, None]
        ribbon2(B, q, n[-1] * (1 - s) + np.array([sg * 0.5, 0.75, 0.25]) * s, 0.0254, 0.0018)
        q = bezier(e + along * 0.018 + n[-1] * 0.003, e + along * 0.05 + n[-1] * 0.03, e + along * 0.07 + n[-1] * 0.055 + [sg * 0.02, 0, 0], e + along * 0.105 + n[-1] * 0.03 + [sg * 0.03, 0, 0], 26)
        q[:, 2] = np.maximum(q[:, 2], 0.004)
        ribbon2(B, q, np.repeat(n[-1][None], 26, 0) + [0, 0, 0.3], 0.0254, 0.0016)
        # 肩の引き寄せテープ (本体の頂部 → 肩ひも)
        a = hit((sg * 0.075, 0.3, 0.452), (0, -1, 0), (0,))[0]
        q = bezier(a + [0, -0.001, 0.004], a + [0, 0.02, 0.028], c[9] + n[9] * 0.02 + [0, 0, 0.03], c[11] + n[11] * 0.008, 26)
        ribbon2(B, q, np.repeat(np.array([[0, 0.5, 1.0]]), 26, 0), 0.0254, 0.0018)
        buckle(B, q[11] + [0, 0, 0.0005], q[12] - q[10], [0, 0.4, 1.0])
        if sg > 0:
            jc = 52
            right = c[jc] + n[jc] * 0.0095
    left = right * [-1, 1, 1]
    q = bezier(left, left + [0.05, 0.012, -0.022], right + [-0.05, 0.012, -0.022], right, 50)
    ribbon2(B, q, np.repeat(np.array([[0, 1.0, 0.1]]), 50, 0), 0.0254, 0.0018)
    buckle(B, q[25] + [0, 0.0012, 0], [1, 0, 0], [0, 1, 0.1])
    for p, sg in ((left, -1), (right, 1)):
        box(B, "buckle", p + [0, 0.0015, 0], (0.019, 0.0035, 0.0165), 0.0025, k=3)
    B.bake_ao(rays=80, dist=0.09)
    B.write(out)
    return B


def ribbon_teeth(B, P, N):
    """コイルではなく粒の見える樹脂ファスナー"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    m = int(s[-1] / 0.0036)
    at = np.linspace(0, s[-1], m)
    p = np.stack([np.interp(at, s, P[:, k]) for k in range(3)], 1)
    n = np.stack([np.interp(at, s, N[:, k]) for k in range(3)], 1)
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    y = np.cross(n, t)
    c = np.array([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0), (-0.7, -0.7, 1), (0.7, -0.7, 1), (0.7, 0.7, 1), (-0.7, 0.7, 1)])
    v = p[:, None] + t[:, None] * (c[:, :1] * 0.0011)[None] + y[:, None] * (c[:, 1:2] * 0.0032)[None] + n[:, None] * (0.0014 + c[:, 2:] * 0.0016)[None]
    f = np.array([(4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7)])
    fa = (f[None] + np.arange(m)[:, None, None] * 8).reshape(-1, 3)
    vv = v.reshape(-1, 3)
    fn = np.cross(vv[fa[0, 1]] - vv[fa[0, 0]], vv[fa[0, 2]] - vv[fa[0, 0]])
    if fn @ n[0] < 0:
        fa = fa[:, ::-1]
    B.add("plastic", vv, fa, occlude=False)

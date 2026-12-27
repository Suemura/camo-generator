"""ハイカットの防弾ヘルメット。手本は Ops-Core FAST SF (製品名・ロゴは入れない)。

実物の特徴: 布カバーのない塗装した硬い殻。縁は額からこめかみへ下がり、耳の上で切り上がって、後頭部だけ深い。
耳の上から後頭部へ「く」の字に折れるレールは、縦の長穴が並ぶ溝を、角穴の並ぶ 2 本の土手が挟む。
額の台座は三点留めの樹脂の土台に、窓の開いた金属枠を重ねる。面ファスナーは殻の丸みに合わせて切った多角形。

部品の輪郭は、横・上・前・後ろから見た図の座標 (mm、原点は殻の中心) で書き、その方向から殻へ投影する。
"""
import math

import numpy as np
from figure import grad, head, push_out
from lib import *
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from props import ribbon2, tube
from surface import tree_of, unit
from zipper import buckle, frame, ladder, plate, rounded, smooth_line

HELMET_O = np.array([0, 0.012, 1.684])
RX, RY, RZ = 0.111, 0.135, 0.14
Q90 = RZ * 1.45


# ---- 殻 ----
def rim(a):
    """縁の高さ。横から見た前後位置 (−1 = 前、1 = 後ろ) で決まる"""
    y = np.sin(a)
    k = np.array([-1.0, -0.8, -0.6, -0.46, -0.36, -0.26, -0.15, 0.12, 0.24, 0.31, 0.37, 0.43, 0.5, 0.58, 0.68, 1.0])
    z = np.array([20.0, 16.0, 10.0, 8.0, 11.0, 15.0, 17.0, 17.0, 14.0, 5.0, -12.0, -31.0, -43.0, -49.0, -52.0, -53.0]) / 1000
    g = np.linspace(-1, 1, 401)
    f = np.convolve(np.pad(np.interp(g, k, z), 8, mode="edge"), np.hanning(19)[1:-1] / np.hanning(19).sum(), "valid")
    return np.interp(y, g, f)


def dome_len(z):
    """頂点から高さ z までの子午線の長さ"""
    return np.where(z > 0, np.arccos(np.clip(z / RZ, -1, 1)) / (np.pi / 2) * Q90, Q90 - z)


def shell(q, off=0.0):
    """単位円板 → 殻の表面。r は頂点からの子午線距離、1 が縁"""
    r, a = np.linalg.norm(q, axis=1), np.arctan2(q[:, 1], q[:, 0])
    l = np.clip(r, 0, 1.05) * dome_len(rim(a))
    t = np.clip(l / Q90, 0, 1) * np.pi / 2
    z = np.where(l < Q90, RZ * np.cos(t), Q90 - l)
    k = np.sin(t) ** 0.94
    return np.stack([(RX + off) * k * np.cos(a), (RY + off) * k * np.sin(a), z + off * np.cos(t)], 1)


def skull(B):
    """塗装した殻。縁の手前に細い段があり、縁は丸めて内側へ回り込む"""
    a = np.linspace(0, 2 * np.pi, 289)[:-1]
    c = np.stack([np.cos(a), np.sin(a)], 1)
    L = dome_len(rim(a))
    band = 1 - 0.0085 / L  # 縁の帯の始まり
    rows, lay_ = [], []
    for k in np.r_[np.linspace(0.004, 0.97, 62)]:
        rows.append((k * band, 0.0, k * band * L))
    for d, off in ((0.9915, 0.0), (1.0, 0.0), (1.008, 0.0007)):
        rows.append((d * band, off, d * band * L))
    rows += [(np.full(len(a), 0.985), 0.0007, 0.985 * L), (np.ones(len(a)), 0.0002, L)]
    P = [shell(c * np.reshape(np.broadcast_to(r, len(a)), (-1, 1)), off) for r, off, _ in rows]
    U = [np.broadcast_to(l, len(a)) for _, _, l in rows]
    up = np.array([0, 0, 1.0])
    o, i0 = shell(c, 0.0), shell(c, -0.0085)
    for p, l in ((o * 0.75 + i0 * 0.25 - up * 0.0014, 0.0025), (o * 0.25 + i0 * 0.75 - up * 0.0014, 0.0065), (i0, 0.009), (i0 + up * 0.012, 0.02)):
        P.append(p)
        U.append(L + l)
    P, U = np.stack(P, 1), np.stack(U, 1)
    # 柄は頂点から放射状に貼る。縁へ向かうほど周方向に縮むので、全体をわずかに縮めて差をならす
    uv = np.stack([np.cos(a)[:, None] * U, np.sin(a)[:, None] * U], -1) * 0.88 + [0.55, 0.45]
    out = unit(P)
    out[:, -3:] *= -1
    B.grid("paint", np.concatenate([P, P[:1]]), np.concatenate([uv, uv[:1]]), like=np.concatenate([out, out[:1]]))
    inner = np.stack([shell(c * r, -0.0087) for r in np.linspace(1, 0.01, 20)], 1)
    B.grid("lining", inner, close_u=True, like=-inner)
    # 内張りのパッド
    for an, r in [(-90, 0.66), (-35, 0.66), (35, 0.6), (90, 0.66), (145, 0.6), (215, 0.66)]:
        g = np.stack(np.meshgrid(np.linspace(-0.24, 0.24, 11), np.linspace(-0.24, 0.24, 11), indexing="ij"), -1).reshape(-1, 2)
        t = math.radians(an)
        q = (g + [r, 0]) @ np.array([[math.cos(t), math.sin(t)], [-math.sin(t), math.cos(t)]])
        m = np.clip(1 - np.max(np.abs(g) / 0.24, axis=1) ** 6, 0, 1)
        s0, s1 = shell(q, -0.010), shell(q, -0.026)
        B.grid("lining", (s0 + (s1 - s0) * np.sqrt(m)[:, None]).reshape(11, 11, 3), g.reshape(11, 11, 2), like=-s0.reshape(11, 11, 3))


# ---- 投影 ----
def shell_tree():
    a = np.linspace(0, 2 * np.pi, 241)
    G = np.stack([shell(np.stack([np.cos(a), np.sin(a)], 1) * r) for r in np.linspace(0.002, 1.05, 90)], 1)
    I = np.arange(241 * 90).reshape(241, 90)
    p, q, r, s = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel()
    n = vertex_normals_grid(G)
    n[0] = n[-1] = unit(n[0] + n[-1])
    n *= np.sign((n * G).sum())
    return G.reshape(-1, 3), np.vstack([np.stack([p, q, r], 1), np.stack([p, r, s], 1)]), n.reshape(-1, 3)


class Onto:
    """図の座標 → 殻の表面の位置と法線。ax: 図の横軸・縦軸・見る向き (奥へ)"""

    def __init__(self, x, y, d):
        self.V, self.F, self.N = shell_tree()
        self.tree = tree_of(self.V, self.F)
        self.x, self.y, self.d = (np.asarray(v, float) for v in (x, y, d))

    def __call__(self, q):
        P, N = [], []
        for u, v in np.atleast_2d(q):
            o = self.x * u + self.y * v - self.d * 0.5
            h, _, i, _ = self.tree.ray_cast(Vector(o), Vector(self.d))
            if h is None:  # 殻の外に出た点は最も近い面へ
                h, _, i, _ = self.tree.find_nearest(Vector(o + self.d * 0.5))
            h = np.array(h)
            A = self.V[self.F[i]]
            w = np.linalg.lstsq(np.vstack([A.T, np.ones(3)]), np.r_[h, 1], rcond=None)[0]
            P.append(h)
            N.append(np.clip(w, 0, 1) @ self.N[self.F[i]])
        return np.array(P), unit(np.array(N))


def dense(line, step):
    """閉じた輪郭の長い辺に点を足す"""
    out = []
    for a, b in zip(line, np.roll(line, -1, 0)):
        n = max(1, math.ceil(np.linalg.norm(b - a) / step))
        out += [a + (b - a) * k / n for k in range(n)]
    return np.array(out)


def inset(line, d):
    """輪郭を内側へ寄せる (d < 0 で外へ)"""
    t = unit(np.roll(line, -1, 0) - np.roll(line, 1, 0))
    n = np.stack([-t[:, 1], t[:, 0]], 1)
    area = (line[:, 0] * np.roll(line[:, 1], -1) - np.roll(line[:, 0], -1) * line[:, 1]).sum()
    return line + n * d * np.sign(area)


def mesh2(loops, step):
    """外周と穴に囲まれた範囲を三角形分割する"""
    lo, hi = loops[0].min(0), loops[0].max(0)
    g = np.stack(np.meshgrid(np.arange(lo[0], hi[0], step), np.arange(lo[1], hi[1], step), indexing="ij"), -1)
    g[1::2, :, 1] += step / 2
    g = g.reshape(-1, 2)
    keep = inside(g, loops[0])
    for h in loops[1:]:
        keep &= ~inside(g, h)
    g = g[keep]
    al = np.vstack(loops)
    g = g[np.linalg.norm(g[:, None] - al[None], axis=2).min(1) > step * 0.45]
    v = np.vstack([al, g])
    e, k = [], 0
    for l in loops:
        i = np.arange(len(l)) + k
        e += list(zip(i.tolist(), np.roll(i, -1).tolist()))
        k += len(l)
    V, _, F, *_ = delaunay_2d_cdt([Vector(p) for p in v], e, [], 0, 1e-7)
    V, F = np.array([tuple(p) for p in V]), np.array(F)
    c = V[F].mean(1)
    ok = inside(c, loops[0])
    for h in loops[1:]:
        ok &= ~inside(c, h)
    return V, F[ok]


def slab(B, mat, outer, top, bot, holes=(), step=0.0045, bev=0.0008, rough=1.0):
    """輪郭で切り抜いた厚みのある板。top / bot: 図の座標 → 表面 / 裏面の位置と法線。縁は丸め、穴は底まで抜く"""
    loops = [dense(np.asarray(l, float), step * rough) for l in (outer, *holes)]
    ins = [inset(l, bev if k == 0 else -bev) for k, l in enumerate(loops)]
    V, F = mesh2(ins, step)
    P, N = top(V)
    f = P[F]
    if (np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0]) * N[F[:, 0]]).sum() < 0:
        F = F[:, ::-1]
    B.add(mat, P, F, V, N)
    for k, (l, i) in enumerate(zip(loops, ins)):
        (a, na), (m, nm), (b, _) = top(i), top(l), bot(l)
        side = unit(m - a) * (1 if bev else 0)
        rows = [a, m - side * bev * 0.3 - nm * bev * 0.3, m - nm * bev, b]
        G = np.stack(rows, 1)
        like = np.stack([na, unit(na + side), side, side], 1)
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([m, m[:1]]), axis=0), axis=1))]
        uv = np.stack([np.repeat(d[:, None], 4, 1), np.repeat(np.array([[0, bev, bev * 2, bev * 2 + 0.005]]), len(d), 0)], -1)
        B.grid(mat, np.concatenate([G, G[:1]]), uv, like=np.concatenate([like, like[:1]]))


def lifted(on, h):
    """殻から h だけ浮かせた面。h は値か、図の座標の関数"""

    def f(q):
        P, N = on(q)
        k = h(np.asarray(q)) if callable(h) else np.full(len(q), h)
        return P + N * k[:, None], N

    return f


mm = lambda *p: np.array(p, float) / 1000
both = lambda half: np.vstack([mm(*half), (mm(*half) * [-1, 1])[::-1]])


def oblong(c, w, h, rot=0.0, r=0.0006):
    """角丸の四角 (角穴・長穴)"""
    c, w, h = np.asarray(c, float) / 1000, w / 2000, h / 2000
    k, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    return rounded(np.array([(-w, -h), (w, -h), (w, h), (-w, h)]) @ np.array([[k, s], [-s, k]]) + c, r, 3)


def dome(B, mat, P, N, r, h, slot=True, along=(0, 0, 1.0)):
    """頭の丸いボルト。溝は暗い細板で表す"""
    F = frame(P, along, N)
    a = np.linspace(0, 2 * np.pi, 25)[:-1]
    c = np.stack([np.cos(a), np.sin(a)], 1)
    G = np.stack([F(np.c_[c * r * k, np.full(24, z)]) for k, z in ((1.0, -0.002), (1.0, h * 0.25), (0.93, h * 0.55), (0.75, h * 0.8), (0.45, h * 0.95), (0.001, h))], 1)
    B.grid(mat, G, close_u=True, like=np.stack([F(np.c_[c * k, np.full(24, z)]) - F([0, 0, 0]) for k, z in ((1, 0), (1, 0.2), (0.8, 0.5), (0.5, 0.8), (0.3, 1), (0, 1))], 1))
    if slot:
        plate(B, "sole", F, rounded([(-r * 0.62, -r * 0.09), (r * 0.62, -r * 0.09), (r * 0.62, r * 0.09), (-r * 0.62, r * 0.09)], 0.0002), [(0, h * 0.6), (0, h * 1.03)])


# ---- レール ----
# 横から見た図。横軸は前後 (前がマイナス)、縦軸は高さ
RAIL = [(-97, 14), (-95, 34), (-85, 46), (-65, 65), (-34, 69), (36, 70), (47, 65), (74, 53), (113, 1), (116, -8), (103, -41), (99, -50), (83, -52), (68, -41), (60, -16), (52, 5), (36, 19), (12, 21), (-34, 20), (-62, 11), (-74, 10), (-94, 12)]
UP_LIP = [(-69, 59), (-59, 64.5), (34, 69), (44, 64.5), (36, 57.5), (-62, 52.5)]
LOW_LIP = [(-67, 24), (-60, 30), (28, 33.5), (36, 31), (33, 23.5), (-60, 18.5)]
REAR_IN = [(52, 13), (60, 14.5), (84, -33), (82, -41), (75, -38)]
REAR_OUT = [(83, 31), (90, 29), (107, -1), (103, -8), (97, -6)]
CORNER = [(39, 33), (48, 57), (73, 44), (75, 29), (62, 24), (54, 29)]


def rail(B, sx):
    """耳の上から後頭部へ折れるレール"""
    on = Onto((0, 1.0, 0), (0, 0, 1.0), (-sx, 0, 0))
    H = 0.0072
    # 縦の長穴は溝の底、角穴は土手に開く。穴からは奥の黒い当て板が覗く
    slots = [oblong((-62 + 21 * k, 39.5 + 1.1 * k), 4.2, 13) for k in range(5)]
    slots += [oblong((71 + 7.8 * k, 19 - 16.4 * k), 10, 4.2, 25) for k in range(4)]
    teeth = [[oblong((-54 + 11.3 * k, 58.7 + 0.5 * k), 5.6, 5.2) for k in range(7)], [oblong((-52 + 10.8 * k, 24.6 + 0.65 * k), 5.6, 5.2) for k in range(7)]]
    teeth += [[oblong((64.0 + 3.75 * k, 1 - 8.2 * k), 5.2, 5.0, 25) for k in range(5)], [oblong((91.5 + 3.4 * k, 20 - 8.4 * k), 6, 5.0, 25) for k in range(3)]]
    line = rounded(mm(*RAIL), 0.005, 4)
    slab(B, "sole", inset(dense(line, 0.004), 0.002), lifted(on, 0.0016), lifted(on, -0.001), step=0.009, bev=0.0003)
    slab(B, "polymer", line, lifted(on, H), lifted(on, 0.0003), slots + [h for t in teeth for h in t] + [oblong((-83, 40), 4.2, 4.6, 35)], bev=0.0012)
    for lip, t in zip((UP_LIP, LOW_LIP, REAR_IN, REAR_OUT), teeth):
        slab(B, "polymer", rounded(mm(*lip), 0.0022, 3), lifted(on, H + 0.0042), lifted(on, H - 0.001), t, bev=0.0013)
    slab(B, "polymer", rounded(mm(*CORNER), 0.002, 3), lifted(on, H + 0.0016), lifted(on, H - 0.001), bev=0.0008)
    for c, r in (((-85.5, 24), 0.0069), ((109, -11.5), 0.006)):
        P, N = on(mm(c))
        slab(B, "polymer", mm(c)[0] + np.stack([np.cos(t := np.linspace(0, 2 * np.pi, 29)[:-1]), np.sin(t)], 1) * (r + 0.0024), lifted(on, H + 0.0011), lifted(on, H - 0.001), bev=0.0008)
        dome(B, "hardware", P[0] + N[0] * (H + 0.0011), N[0], r, 0.0042)


# ---- 額の台座 ----
# 前から見た図の右半分
BASE = [(0, 121), (6, 120), (10, 114), (12, 108), (24, 101), (29, 84), (45, 78), (60, 78), (66, 72), (63, 65), (47, 64), (43, 58), (35, 38), (31, 36), (0, 36)]
METAL = [(0, 102), (21, 102), (23, 97), (31.5, 67), (30.5, 45), (0, 44)]
WINDOW = [(0, 80), (4, 82), (8.5, 85.5), (20, 85), (24.5, 63), (18.5, 60.5), (18, 51), (0, 51)]
SLOT = [(0, 96.5), (18.5, 96.5), (18.5, 91.5), (7, 91.5), (5, 90), (0, 90)]


def shroud(B):
    """暗視装置を掛ける台座"""
    on = Onto((1.0, 0, 0), (0, 0, 1.0), (0, 1.0, 0))
    face = lambda z: np.interp(z, [0.03, 0.045, 0.102, 0.13], [-0.1435, -0.1415, -0.1195, -0.105])  # 金属枠を載せる平らな面
    n0 = unit(np.array([0, -1.0, 0.386]))

    def raised(d):
        def f(q):
            P, N = on(q)
            q = np.asarray(q)
            k = np.clip((np.abs(q[:, 0]) - 0.030) / 0.015, 0, 1)
            k = np.maximum(k, np.clip((q[:, 1] - 0.103) / 0.012, 0, 1))
            k = (k * k * (3 - 2 * k))[:, None]
            flat = np.stack([q[:, 0], face(q[:, 1]) - d, q[:, 1]], 1)
            return flat * (1 - k) + (P + N * (0.0055 + d)) * k, unit(n0 * (1 - k) + N * k)

        return f

    window, slot = both(WINDOW), both(SLOT)
    slab(B, "polymer", rounded(both(BASE), 0.003, 3), raised(0.0), lifted(on, 0.0002), [rounded(inset(window, -0.0012), 0.001, 3)], step=0.004, bev=0.0012)
    flat = lambda d: lambda q: (np.stack([np.asarray(q)[:, 0], face(np.asarray(q)[:, 1]) - d, np.asarray(q)[:, 1]], 1), np.repeat(n0[None], len(q), 0))
    slab(B, "shroud", rounded(both(METAL), 0.0016, 3), flat(0.0034), flat(-0.0002), [rounded(window, 0.001, 3), rounded(slot, 0.0008, 3)], step=0.006, bev=0.0006)
    # 上下の爪掛かり
    for bar in ([(0, 102), (21, 102), (22.5, 97), (0, 97)], [(0, 50), (28, 50), (30.5, 48), (30.5, 44.2), (0, 44.2)]):
        slab(B, "shroud", rounded(both(bar), 0.0008, 3), flat(0.0066), flat(0.003), step=0.006, bev=0.0012)
    for sx in (1, -1):
        dome(B, "sole", flat(0.0034)(mm((sx * 23.6, 55.5)))[0][0], n0, 0.0029, 0.0008, slot=False)
        # 横の留めボルト
        P, N = on(mm((sx * 58, 71.5)))
        dome(B, "polymer", P[0] + N[0] * 0.0055, N[0], 0.0058, 0.0024, slot=False)
        # 暗視装置を引くゴムひも。台座の肩から脇を通って下で折り返し、先に黒い金具が付く
        pts, _ = raised(0.0024)(mm((sx * 22, 103), (sx * 29, 97), (sx * 34, 86), (sx * 38, 72), (sx * 42, 63), (sx * 47, 60), (sx * 50, 65), (sx * 49.5, 73)))
        cord = smooth_line(resample(pts + [[0, -0.0022, 0]], 40), 4)
        tube(B, "cord", cord, 0.0017, 8)
        tube(B, "sole", cord[-9:-2], 0.0027, 10)
        F = frame(cord[-1] + [0, -0.001, 0.001], [sx * -0.25, 0, 1.0], [sx * 0.35, -1.0, 0.25])
        t = np.linspace(0, 2 * np.pi, 33)
        loop_ = np.c_[0.0105 + 0.0105 * np.cos(t), 0.0042 * np.sin(t) * (1 + 0.25 * np.cos(t)), 0 * t]
        tube(B, "sole", F(loop_), 0.0011, 8)
        tube(B, "sole", F(np.c_[np.linspace(0.001, 0.0155, 6), np.linspace(-0.0015, -0.0035, 6), np.full(6, 0.0008)]), 0.0009, 6)
    P, N = on(mm((0, 114.5)))
    dome(B, "polymer", P[0] + N[0] * 0.0055, N[0], 0.0066, 0.0026, slot=False)


# ---- 面ファスナー ----
SIDE = [
    [(-97, 85), (-80, 90), (-78, 63), (-85, 52), (-83, 45), (-98, 25), (-106, 37), (-96, 63)],
    [(-66, 107), (-37, 111), (-28, 96), (-18, 92), (-8, 76), (-28, 73.5), (-53, 69), (-66, 66)],
    [(8, 115), (22, 114), (53, 91), (77, 92), (97, 69), (95, 53), (56, 72.5), (32, 74.5)],
]
TOP = [  # 上から見た図。横軸は左右、縦軸は前後
    [(26, -88), (34, -81), (55, -46), (58, -22), (50, -21), (30, -30), (21, -50), (8, -53), (8, -68), (15, -88)],
]
TOP_MID = [(0, -42), (13, -42), (24, -18), (33, -10), (55, -4), (42, 45), (33, 45), (14, 27), (0, 26)]
TOP_REAR = [(0, 45), (10, 45), (34, 64), (25, 86), (20, 104), (0, 108)]
REAR = [(0, 66), (19, 66), (31, 15), (45, 15), (63, 50), (77, 40), (68, 2), (56, -40), (30, -40), (27, -30), (0, -30)]


def loops(B):
    """殻に貼った面ファスナー"""
    pad = lambda on, line: slab(B, "loop", rounded(line, 0.003, 4), lifted(on, 0.0019), lifted(on, -0.0005), step=0.006, bev=0.0008)
    top, rear = Onto((1.0, 0, 0), (0, 1.0, 0), (0, 0, -1.0)), Onto((1.0, 0, 0), (0, 0, 1.0), (0, -1.0, 0))
    for sx in (1, -1):
        on = Onto((0, 1.0, 0), (0, 0, 1.0), (-sx, 0, 0))
        for p in SIDE:
            pad(on, mm(*p))
        for p in TOP:
            pad(top, mm(*p) * [sx, 1])
    for p in (TOP_MID, TOP_REAR):
        pad(top, both(p))
    pad(rear, both(REAR))


# ---- 後頭部の締め具とあごひも ----
def skin_at(x, z):
    """後ろから見た (x, z) の頭の表面"""
    lo, hi = np.full(len(x), 0.0), np.full(len(x), 0.16)
    for _ in range(26):
        m = (lo + hi) / 2
        d = head(np.stack([x, m, z], 1) + HELMET_O) < 0
        lo, hi = np.where(d, m, lo), np.where(d, hi, m)
    return np.stack([x, lo, z], 1)


def fit_dial(B):
    """縁の下から覗く、頭囲を締める帯とダイヤル"""
    ref = lambda q: (np.asarray(q)[:, 0], np.maximum(np.asarray(q)[:, 1], -0.068))
    n = lambda P: unit(P * [1, 1, 0] + [0, 0.02, 0])

    def at(h):
        def f(q):
            P = skin_at(*ref(q))
            P[:, 2] = np.asarray(q)[:, 1]
            return P + n(P) * h, n(P)

        return f

    slab(B, "polymer", rounded(both([(0, -44), (54, -42), (54, -60), (38, -76), (22, -81), (0, -82)]), 0.004, 4), at(0.0115), at(0.004), bev=0.0014)
    P = at(0.0115)(mm((0, -71)))[0][0]
    F = frame(P, [0, 0, 1.0], [0, 1.0, 0])
    t = np.linspace(0, 2 * np.pi, 97)[:-1]
    gear_ = lambda r, d: np.stack([np.cos(t), np.sin(t)], 1) * (r - d * np.clip(np.cos(t * 12) * 3 - 1.6, 0, 1))[:, None]
    G = np.stack([F(np.c_[gear_(r, d), np.full(96, h)]) for r, d, h in ((0.0175, 0, -0.001), (0.0175, 0.0012, 0.003), (0.0172, 0.002, 0.0085), (0.0158, 0.002, 0.0102), (0.009, 0.0, 0.0108), (0.0005, 0, 0.011))], 1)
    B.grid("polymer", G, close_u=True, like=np.stack([F(np.c_[gear_(1, 0) * k, np.full(96, z)]) - F([0, 0, 0]) for k, z in ((1, 0), (1, 0), (1, 0.3), (0.5, 1), (0, 1), (0, 1))], 1))


def chin_strap(B):
    """レールの前後から下りる 2 本が、ほおの下で前のひもに合わさる。あごには、上と下の 2 本に分かれて掛かる"""
    skin = lambda p: head(p + HELMET_O)
    W = 0.0175

    def strap(q, gap=0.0045):
        for _ in range(4):
            q = smooth_line(push_out(q, skin, gap), 2)
        # ひもの面を肌に沿わせる。真横へ向けたままだと、幅の片側が首に埋まる
        n = grad(skin, q)
        for _ in range(6):
            n[1:-1] = unit(n[:-2] + 2 * n[1:-1] + n[2:])
        ribbon2(B, q, n, W, 0.0018)
        return q, n

    def loc(q, n, k):
        """送りカン"""
        ladder(B, q[k] + n[k] * 0.0012, q[k + 1] - q[k - 1], n[k], W, 0.021)

    for sx in (1, -1):
        at = lambda deg: shell(np.array([[math.cos(math.radians(deg)) * sx, math.sin(math.radians(deg))]]), -0.011)[0] + [0, 0, 0.014]
        j = np.array([sx * 0.0735, -0.042, 1.598]) - HELMET_O
        q, n = strap(bezier(at(-30), at(-30) * 0.67 + j * 0.33, at(-30) * 0.33 + j * 0.67, j, 28))
        loc(q, n, 13)
        # 後ろのひもは、うなじへ垂らさず耳の下まで張って渡す (襟の上端に当てない)
        r = at(47)
        q, n = strap(bezier(r, r * 0.67 + j * 0.33 - [0, 0, 0.003], r * 0.33 + j * 0.67 - [0, 0, 0.005], j, 32))
        loc(q, n, 13)
        # あごの上を通るひもと、下をくぐるひも
        over, under = np.array([0, -0.1, 1.586]) - HELMET_O, np.array([0, -0.072, 1.562]) - HELMET_O
        q, n = strap(bezier(j, j + [-sx * 0.012, -0.024, -0.008], over + [sx * 0.03, 0.006, 0], over, 28), 0.0042)
        if sx > 0:  # 外せるのは片側だけ。反対側はひもを縫い合わせる
            buckle(B, q[3] + n[3] * 0.0014, q[3] - q[0], n[3], W * 0.92)
        strap(bezier(q[8], q[8] + [-sx * 0.006, -0.008, -0.012], under + [sx * 0.03, -0.006, 0], under, 24), 0.0034)


def fast_helmet(B0):
    B = Build(B0.coarse)
    skull(B)
    for sx in (1, -1):
        rail(B, sx)
    shroud(B)
    loops(B)
    fit_dial(B)
    chin_strap(B)
    for m, ps in B.parts.items():
        B0.parts.setdefault(m, []).extend((v + HELMET_O, f, uv, n, oc) for v, f, uv, n, oc in ps)

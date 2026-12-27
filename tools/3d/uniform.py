"""コンバットシャツとコンバットパンツ。型紙を裁つ → マネキンの上で縫い合わせる → 布シミュレーションでしわを出す。

手本は Crye Precision の G3。シャツは防弾ベストに隠れて蒸れる胴が無地のニットで、首元から始まるラグラン袖と
高い立ち襟だけが迷彩。パンツは腿の前・脇・すねに箱ひだのポケットがあり、膝に当て物を差し込む。
"""
import math

import numpy as np
from figure import ANKLE, ELBOW, KNEE, SHOULDER, WRIST, hand, norm, wearer
from jacket import hem, inward, stitch_edge
from lib import *
from surface import tree_of

STEP = 0.0112
seam_n = lambda l: max(2, round(l / STEP))


class Garment:
    """型紙を縫い合わせてシミュレーションし、型紙ごとに素材を変えて出力する"""

    def __init__(self):
        self.V0, self.V2, self.F, self.rng, self.E, self.pairs, self.n = [], [], [], {}, {}, [], 0

    def cut(self, name, edges, place, mat, shift):
        uv, f, ix = triangulate(edges, STEP)
        p, out = place(uv)
        n = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
        if (n * out[f[:, 0]]).sum() < 0:
            f = f[:, ::-1]
        self.V0.append(p)
        self.V2.append(np.c_[uv, np.zeros(len(uv))] + [len(self.V2) * 3, 0, 0])
        self.F.append(f + self.n)
        self.rng[name] = (self.n, self.n + len(uv), uv, f, mat, np.array(shift))
        self.E[name] = [np.array(i) + self.n for i in ix]
        self.n += len(uv)

    def sew(self, a, b):
        assert len(a) == len(b), "縫い合わせる辺の分割数が違う"
        self.pairs += [(int(i), int(j)) for i, j in zip(a, b)]

    def solve(self, field, schedule, pin=None, **k):
        V0, V2, F = np.vstack(self.V0), np.vstack(self.V2), np.vstack(self.F)
        self.w = w = weld(len(V0), self.pairs)
        c = np.bincount(w)
        X = np.stack([np.bincount(w, V0[:, j]) / c for j in range(3)], 1)
        con = constraints(V2, F, w)
        pins = None
        X = simulate(X, con, [(90, 0.0, 0.8)], field=field)
        if pin is not None:
            pins = np.unique(w[pin[0]])
            X[pins] = pin[1](X[pins])
        X = simulate(X, con, schedule, field=field, pins=pins, dt=1 / 300, iters=9, **k)
        self.WF = w[F]
        X = laplacian_smooth(X, self.WF, 2, 0.4)
        n = vertex_normals(X, self.WF)
        s = np.unique(w[np.array([a for a, _ in self.pairs])])
        X[s] -= n[s] * 0.0014
        self.X, self.N = X, vertex_normals(X, self.WF)
        self.pan = {m: Panel(r[2], r[3], X[w[r[0]:r[1]]], self.N[w[r[0]:r[1]]]) for m, r in self.rng.items()}

    def emit(self, B):
        for o, e, uv, f, mat, shift in self.rng.values():
            B.add(mat, self.X[self.w[o:e]], f, uv + shift, self.N[self.w[o:e]])

    def line(self, name, i):
        o, _, uv = self.rng[name][:3]
        return uv[self.E[name][i] - o]

    def seam(self, B, name, i, ins=(0.0035, 0.0095)):
        for k in ins:
            stitch_edge(B, self.pan[name], self.line(name, i), k)

    def tree(self, names=None):
        return tree_of(self.X, np.vstack([self.w[r[3] + r[0]] for m, r in self.rng.items() if names is None or m in names]))


mirror = lambda edges: [np.asarray(e)[::-1] * [-1, 1] for e in reversed(edges)]

# ---- シャツ ----
HW, HEM, PIT = 0.284, 0.965, 1.262  # 身頃の半幅 (胸囲 1.14m)、裾、袖ぐりの底
NECK_F, NECK_B = np.array([0.07, 1.51]), np.array([0.066, 1.522])
CUFF, BICEP, SLEEVE_L = 0.1, 0.212, 0.408  # 袖口と上腕の半幅、袖下丈


def sleeve_frame(t):
    """袖の中心線。t = 0 が肩先、正が手首側、負が首側。戻り値: 位置・外向き・前向き"""
    t = np.asarray(t, float)
    neck = np.array([0.075, 0.02, 1.518])
    dn, d1, d2 = norm(neck - SHOULDER), norm(ELBOW - SHOULDER), norm(WRIST - ELBOW)
    up, fo = np.linalg.norm(ELBOW - SHOULDER), np.linalg.norm(WRIST - ELBOW)
    P = SHOULDER + np.outer(np.maximum(-t, 0), dn) + np.outer(np.clip(t, 0, up), d1) + np.outer(np.maximum(t - up, 0), d2)
    k = np.clip((t - up) / 0.06 + 0.5, 0, 1)[:, None]
    k = k * k * (3 - 2 * k)
    d = norm(d1 * (1 - k) + d2 * k)
    # 上腕の枠を肘の曲がりに合わせて回す
    ax = np.cross(d1, d2)
    ax /= np.linalg.norm(ax)

    def turn(v):
        inp, perp = v @ ax, np.cross(ax, d1)
        return inp * ax + (v @ perp) * np.cross(ax, d) + (v @ d1) * d

    out = norm(np.array([1.0, 0, 0]) - d1 * d1[0])
    fr = np.cross(out, d1)
    fr *= -np.sign(fr[1])
    # 首側では外向き = 真上
    m = np.clip(-t / 0.09, 0, 1)[:, None]
    o = norm(turn(out) * (1 - m) + np.array([0.15, 0, 1.0]) * m)
    return P, o, turn(fr)


def shirt():
    G = Garment()
    ap = np.array([HW, PIT])
    side = resample([(HW - 0.03, HEM), (HW - 0.035, 1.07), ap], seam_n(PIT - HEM))
    # 袖ぐりは脇から首元へ一気に上がる (ラグラン)
    rag = {"F": bezier(ap, (HW - 0.085, PIT + 0.03), (0.135, 1.42), NECK_F), "B": bezier(ap, (HW - 0.07, PIT + 0.03), (0.125, 1.45), NECK_B)}
    nk = {"F": bezier(NECK_F, (0.066, 1.488), (0.035, 1.476), (0, 1.475)), "B": bezier(NECK_B, (0.05, 1.512), (0.025, 1.507), (0, 1.507))}
    nr = {b: seam_n(length(rag[b])) for b in "FB"}

    def place(sg):
        def f(uv):
            x, y = uv.T
            a = x / HW * (math.pi / 2)
            top = np.clip((y - PIT) / (1.55 - PIT), 0, 1)
            ry = 0.175 - 0.085 * top
            p = np.stack([0.215 * np.sin(a) * (1 - top) + x * top, -sg * ry * np.cos(a) + 0.005, y + 0.015 * top], 1)
            return p, p - np.stack([x * 0, x * 0, y], 1)

        return f

    M = lambda e: np.asarray(e)[::-1] * [-1, 1]
    for b, sg in (("F", 1), ("B", -1)):
        r, n = resample(rag[b], nr[b]), resample(nk[b], seam_n(length(nk[b])))
        G.cut(b, [resample([side[0] * [-1, 1], side[0]], 2 * seam_n(HW)), side, r, np.vstack([n, M(n)[1:]]), M(r), M(side)], place(sg), "knit", (0.2, 0.1) if sg > 0 else (0.9, 0.3))
    for i in (1, 5):
        G.sew(G.E["F"][i], G.E["B"][i])

    # 袖: 上端は首に付く細い辺。前後の縫い線の長さが身頃と合うよう、上端の高さを別々に解く
    L, TOP = SLEEVE_L, 0.034
    cap = lambda h, s: bezier((s * BICEP, L), (s * (BICEP - 0.07), L + 0.02), (s * (TOP + 0.05), L + h * 0.62), (s * TOP, L + h))
    hs = {}
    for b, s in (("F", 1), ("B", -1)):
        lo, hi = 0.05, 0.5
        for _ in range(40):
            h = (lo + hi) / 2
            lo, hi = (h, hi) if length(cap(h, s)) < length(rag[b]) * 1.01 else (lo, h)
        hs[b] = h
    hw = lambda y: np.interp(y, [0, 0.05, L * 0.5, L], [CUFF, CUFF + 0.008, 0.172, BICEP])
    yy = np.linspace(0, L, seam_n(L) + 1)
    e = [
        resample([(-CUFF, 0), (CUFF, 0)], seam_n(2 * CUFF)), np.stack([hw(yy), yy], 1), resample(cap(hs["F"], 1), nr["F"]),
        resample([(TOP, L + hs["F"]), (-TOP, L + hs["B"])], 7), resample(cap(hs["B"], -1)[::-1], nr["B"]), np.stack([-hw(yy[::-1]), yy[::-1]], 1),
    ]
    arm = np.linalg.norm(ELBOW - SHOULDER) + np.linalg.norm(WRIST - ELBOW)
    for s, name in ((1, "SR"), (-1, "SL")):
        def sleeve(uv, s=s):
            x, y = uv.T
            c, o, f = sleeve_frame(arm - 0.092 - y * (arm - 0.016) / (L + 0.17))
            w = hw(np.clip(y, 0, L))
            a = np.clip(x / w, -1, 1) * math.pi * 0.96
            r = w / math.pi * 1.12
            n = o * np.cos(a)[:, None] + f * np.sin(a)[:, None]
            return (c + n * r[:, None]) * [s, 1, 1], n * [s, 1, 1]

        G.cut(name, e, sleeve, "camo", (0.25, 0.05) if s > 0 else (0.95, 0.4))
        k = G.E[name]
        G.sew(k[1], k[5][::-1])
        for b, c in (("F", k[2]), ("B", k[4][::-1])):
            r = G.E[b][2 if s > 0 else 4]
            G.sew(c, r if s > 0 else r[::-1])
    # 裾はパンツの中に入れる
    hems = np.concatenate([G.E["F"][0], G.E["B"][0]])

    def tuck(x):
        a = np.arctan2(x[:, 1] / 0.116, x[:, 0] / 0.16)
        return np.stack([0.161 * np.cos(a), 0.118 * np.sin(a), np.full(len(x), 1.0)], 1)

    fld = Field(lambda p: np.minimum(wearer(p), hand(p)), (-0.62, -0.32, 0.7), (0.62, 0.3, 1.75))
    G.solve(fld, [(460, 5.0, 0.99), (110, 5.0, 0.93)], pin=(hems, tuck), bend=4e-7, squash=0.6)
    return G


def shirt_details(B, G):
    # 袖の縫い代は平らに割って 2 本針で押さえる
    for n in ("SR", "SL"):
        for i in (2, 4):
            G.seam(B, n, i, (0.002, 0.0075))
        G.seam(B, n, 1, (0.0025, 0.008))
        G.seam(B, n, 0, (0.003, 0.046, 0.049))
        hem(B, G.pan[n], G.line(n, 0), G.rng[n][5])
    for n in ("F", "B"):
        for i in (1, 2, 4):
            G.seam(B, n, i, (0.0025,))
    collar(B, G)


def collar(B, G):
    """前をファスナーで開ける高い立ち襟。首に沿って内側へ倒れる"""
    w = G.w
    f, b = w[G.E["F"][3]], w[G.E["B"][3]]
    r, l = w[G.E["SR"][3]], w[G.E["SL"][3]]
    # 前中心 → 左 (−x) → 後ろ → 右 → 前中心
    m = len(f) // 2
    ids = np.concatenate([f[m:], l[1:], b[::-1][1:], r[::-1][1:], f[: m + 1][1:]])
    ids = ids[np.r_[True, ids[1:] != ids[:-1]]]
    R = resample(G.X[ids], 110)
    R = np.vstack([R[:-1]])
    for _ in range(10):
        R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4
    c = R.mean(0)
    o = norm((R - c) * [1, 1, 0])
    th = np.linspace(0, 2 * np.pi, len(R) + 1)[:-1]
    # 首は上へ行くほど前へ傾くので、襟の後ろも前へ倒して首に沿わせる (まっすぐ立てると後ろへ反り、首の後ろが盛り上がって見える)
    neck = np.array([0, -0.0015])
    prof = [(0.0, -0.05), (0.0035, 0.0), (0.0045, 0.12), (0.0045, 0.35), (0.004, 0.6), (0.003, 0.85), (0.002, 0.985), (0.0, 1.0), (-0.0016, 0.985), (-0.002, 0.8), (-0.002, 0.4), (-0.002, 0.05)]
    ell = np.stack([0.0725 * o[:, 0], 0.0715 * o[:, 1]], 1) + neck
    # 上端は前から後ろへまっすぐ上がる一つの平面で切る。襟ぐりから同じ高さで立てると、首の横で上端が S 字に持ち上がる
    H = 1.576 + 0.2 * ell[:, 1] - R[:, 2]
    rows = []
    for d, k in prof:
        q = R.copy()
        s = np.clip(k, 0, 1) ** 0.8
        q[:, :2] = R[:, :2] * (1 - s) + ell * s
        q[:, 2] = R[:, 2] + H * k
        q += o * (d + 0.0016 * np.sin(th * 7 + 1)[:, None] * math.sin(math.pi * np.clip(k, 0, 1)))
        rows.append(q)
    P = np.stack(rows, 1)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([R, R[:1]]), axis=0), axis=1))]
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[0], axis=0), axis=1))]
    P2, o2 = np.vstack([P, P[:1]]), np.vstack([o, o[:1]])
    B.grid("camo", P2, np.stack(np.meshgrid(s + 0.45, t + 0.3, indexing="ij"), -1), like=np.stack([o2 * (1 if j < 8 else -1) for j in range(len(prof))], 1))
    for j, z in ((1, 0.003), (6, -0.004)):
        B.stitches(P2[:, j] + o2 * 0.0006 + [0, 0, z], o2)
    zip_front(B, G, P[0, 1:7])


def zip_front(B, G, neck_line):
    """襟から胸の中ほどまでのファスナー。両脇にテープを縫い付け、襟の上端でスライダーが止まる"""
    from props import ribbon
    from zipper import frame, plate, rounded

    q = np.stack([np.zeros(24), np.linspace(1.372, 1.476, 24)], 1)
    P, N = G.pan["F"].at(q)
    line = np.vstack([P, neck_line[1:] + [0, -0.0003, 0]])
    nn = np.vstack([N, np.repeat([[0, -1.0, 0.1]], len(neck_line) - 1, 0)])
    n = round(length(line) / 0.004)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    g = np.linspace(0, d[-1], n)
    line, nn = (np.stack([np.interp(g, d, A[:, k]) for k in range(3)], 1) for A in (line, nn))
    nn = norm(nn)
    for sg in (1, -1):
        off = np.array([sg * 0.0078, 0, 0])
        ribbon(B, line + off, nn, 0.0095, 0.0014)
        B.stitches(line + off * 1.35 + nn * 0.0017, nn)
        # 務歯は左右交互
        for p, m in list(zip(line, nn))[(sg > 0) :: 1]:
            c = p + [sg * 0.0011, 0, 0.001 * sg]
            F = frame(c + m * 0.0002, [1, 0, 0], m)
            v = F(np.array([(-0.0021, -0.0009, 0), (0.0021, -0.0009, 0), (0.0021, 0.0009, 0), (-0.0021, 0.0009, 0), (-0.0017, -0.0006, 0.0014), (0.0017, -0.0006, 0.0014), (0.0017, 0.0006, 0.0014), (-0.0017, 0.0006, 0.0014)]))
            f = np.array([[4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]])
            if np.cross(v[5] - v[4], v[6] - v[4]) @ m < 0:
                f = f[:, ::-1]
            B.add("plastic", v[f].reshape(-1, 3), np.arange(30).reshape(-1, 3), occlude=False)
    p, m = line[-3], nn[-3]
    F = frame(p + m * 0.0012, [0, 0, 1], m)
    plate(B, "hardware", F, rounded([(-0.006, -0.0042), (0.006, -0.005), (0.006, 0.005), (-0.006, 0.0042)], 0.002), [(0, 0), (0, 0.0028), (0.0008, 0.0036)])
    plate(B, "hardware", frame(p + m * 0.0052 - [0, 0, 0.016], [0, 0, 1], m), rounded([(-0.014, -0.0028), (0.012, -0.0022), (0.012, 0.0022), (-0.014, 0.0028)], 0.0018), [(0, -0.0006), (0, 0.0008), (0.0005, 0.0013)])


# ---- パンツ ----
WAIST, CROTCH, KNEE_Y, HEM_P = 1.03, 0.815, 0.49, -0.015


def leg_axis(z, s=1):
    """脚の中心線"""
    at = lambda k: np.interp(z, [ANKLE[2], KNEE[2], 0.9], [ANKLE[k], KNEE[k], (0.105, 0.0)[k]])
    return np.stack([s * at(0), at(1)], -1)


def pants():
    G = Garment()
    ys = np.array([HEM_P, 0.2, KNEE_Y, 0.66, CROTCH, 0.93, WAIST])
    out_x = np.array([0.108, 0.124, 0.146, 0.164, 0.174, 0.16, 0.124])
    grid_y = np.linspace(HEM_P, WAIST, seam_n(WAIST - HEM_P) + 1)
    soft = lambda x: np.convolve(np.pad(x, 6, mode="reflect", reflect_type="odd"), np.ones(13) / 13, "valid")
    outseam = np.stack([soft(np.interp(grid_y, ys, out_x)), grid_y], 1)
    iy = np.linspace(HEM_P, CROTCH, seam_n(CROTCH - HEM_P) + 1)
    n_rise = seam_n(0.28)
    parts = {}
    for b, tip, w0 in (("F", 0.176, 0.112), ("B", 0.222, 0.126)):
        ins = np.stack([-soft(np.interp(iy, [HEM_P, 0.2, KNEE_Y, 0.7, CROTCH], [0.108, 0.124, 0.146, tip * 0.92, tip])), iy], 1)
        ins[-1] = (-tip, CROTCH)
        rise = resample(bezier(ins[-1], (-tip + 0.06, CROTCH + 0.004), (-w0 - 0.014, 0.89), (-w0, WAIST)), n_rise)
        waist = resample([(-w0, WAIST), outseam[-1]], seam_n(0.24))
        parts[b] = ([resample([ins[0], outseam[0]], seam_n(0.208)), outseam, waist[::-1], rise[::-1], ins[::-1]], ins, rise)

    def place(b, s):
        ins, rise = parts[b][1:]
        inner_y, inner_x = np.r_[ins[:, 1], rise[1:, 1]], np.r_[ins[:, 0], rise[1:, 0]]
        fb = -1 if b == "F" else 1

        def f(uv):
            u, y = uv.T
            u = u * s
            i, o = np.interp(y, inner_y, inner_x), np.interp(y, outseam[:, 1], outseam[:, 0])
            k = np.clip((u - i) / (o - i), 0, 1)
            # 脚: 内股 (−90°) → 前後 → 脇 (+90°) の筒
            # 股下は脚より長く裁ち、余りを膝裏と足首のたるみにする
            z = np.where(y < CROTCH, CROTCH - (CROTCH - y) * (CROTCH - 0.035) / (CROTCH - HEM_P), y)
            c = leg_axis(z)
            r = (o - i) / math.pi * 1.06
            a = (k * 2 - 1) * math.pi / 2
            leg = np.stack([c[:, 0] + np.sin(a) * np.where(a > 0, r, np.minimum(r, c[:, 0] - 0.002)), c[:, 1] + fb * np.cos(a) * r], 1)
            # 腰: 前中心 (0°) → 脇 (90°)
            a2 = k * math.pi / 2
            pel = np.stack([np.sin(a2) * 0.21, fb * np.cos(a2) * 0.165], 1)
            m = np.clip((y - CROTCH + 0.02) / 0.1, 0, 1)
            m = (m * m * (3 - 2 * m))[:, None]
            xy = leg * (1 - m) + pel * m
            p = np.c_[xy[:, 0] * s, xy[:, 1], z + 0.012]
            return p, np.c_[(xy[:, 0] - c[:, 0] * (1 - m[:, 0])) * s, xy[:, 1], 0 * y]

        return f

    for s, t in ((1, "R"), (-1, "L")):
        for b in "FB":
            e = parts[b][0]
            G.cut(b + t, e if s > 0 else mirror(e), place(b, s), "camo", {"FR": (0.3, 0), "BR": (0.8, 0.13), "FL": (1.4, 0.37), "BL": (1.95, 0.61)}[b + t])
    # 鏡像の辺の並び: [内股, 股上, 腰, 脇, 裾]
    for a, b in (("FR", "BR"), ("FL", "BL")):
        for j in (1, 4) if a == "FR" else (3, 0):
            G.sew(G.E[a][j], G.E[b][j])
    for b in "FB":
        G.sew(G.E[b + "R"][3], G.E[b + "L"][1][::-1])
    waist = np.concatenate([G.E[n][2] for n in ("FR", "BR", "FL", "BL")])

    def cinch(x):
        """腰はベルトの高さで留める"""
        a = np.arctan2(x[:, 1] / 0.124, x[:, 0] / 0.168)
        return np.stack([0.171 * np.cos(a), 0.129 * np.sin(a), np.full(len(x), WAIST + 0.012)], 1)

    fld = Field(wearer, (-0.42, -0.34, 0.0), (0.42, 0.27, 1.15))
    G.solve(fld, [(600, 6.0, 0.99), (120, 6.0, 0.93)], pin=(waist, cinch), bend=4e-7, squash=0.6, gap=0.006, friction=0.45)
    return G


def pants_details(B, G):
    def sew(n, q, ins=(0.0, 0.0065)):
        """型紙上の線に沿う 2 本針のステッチ"""
        q = resample(q, max(6, round(length(q) / 0.006)))
        t = np.gradient(q, axis=0)
        m = norm(np.stack([-t[:, 1], t[:, 0]], 1))
        for k in ins:
            P, N = G.pan[n].at(q + m * k)
            B.stitches(P + N * 0.0004, N)

    for n in ("FR", "FL", "BR", "BL"):
        sew(n, [(-0.105, 0.972), (0.128, 0.972)] if n[1] == "R" else [(-0.128, 0.972), (0.105, 0.972)])
        r, front = n[1] == "R", n[0] == "F"
        sg = 1 if r else -1
        G.seam(B, n, 1 if r else 3, (0.003, 0.009) if front else (0.003,))
        G.seam(B, n, 4 if r else 0, (0.003,))
        G.seam(B, n, 3 if r else 1, (0.0035, 0.01))
        i = 0 if r else 4
        G.seam(B, n, i, (0.016,))
        hem(B, G.pan[n], G.line(n, i), G.rng[n][5])
        if front:
            # 前立ての縫い目と、斜めに切った手入れポケットの口
            if not r:
                sew(n, bezier((0.079, WAIST - 0.01), (0.078, 0.93), (0.082, 0.885), (0.126, 0.868)))
            sew(n, [(sg * 0.05, WAIST - 0.035), (sg * 0.142, WAIST - 0.15)])
            # 膝の当て物を入れる袋の輪郭と、上下の切り替え
            for y, w in ((0.635, 0.12), (0.335, 0.104)):
                sew(n, bezier((-w, y - 0.012), (-w * 0.4, y + 0.012), (w * 0.4, y + 0.012), (w, y - 0.012)))
        else:
            # 腰の伸縮布との境目、ファスナー付きの尻ポケット、補強布
            sew(n, [(-sg * 0.128, 0.945), (sg * 0.152, 0.975)])
            sew(n, [(-sg * 0.085, 0.928), (sg * 0.075, 0.946)], (0.0, 0.009))
            sew(n, bezier((-sg * 0.14, 0.905), (sg * 0.06, 0.9), (sg * 0.09, 0.8), (-sg * 0.17, 0.735)))
            sew(n, [(-sg * 0.105, 0.42), (sg * 0.105, 0.42)])

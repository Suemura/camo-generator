"""防弾ベスト。手本は Crye Precision JPC 2.0 (製品名・ロゴは入れない)。寸法はこのファイルが正本。

実物の特徴: 上の角を落とした板の袋は、表だけが迷彩で、側面は板の厚みに合わせて伸びる無地の布。
斜めの角から、穴を抜いた合成ゴムの板が肩へ延び、迷彩の肩当てを被せた帯につながる。
胴ベルトは 3 本のテープだけの骨組みで、背中でゴムひもの編み上げに留まる。背面の両脇には、背負い袋を付けるファスナーがある。
前には、弾倉を 3 本差す取り外し式の前垂れを付けた姿。テープ類にも迷彩が織り込まれている。
"""
import math

import numpy as np
from fast import lifted, slab
from figure import torso
from gear import PALS, molle
from lib import *
from mag import magazine
from mathutils import Vector
from props import ribbon, ribbon2, tube
from surface import Surf, lay, smooth_grid, taut_ring, unit, upright
from zipper import bartack, rounded, smooth_line

PLATE_W, PLATE_H, PLATE_T, PLATE_Z = 0.268, 0.325, 0.03, 1.274
CUT = (0.058, 0.076)  # 肩ひもが付く斜めの角 (幅, 高さ)
CURVE = 0.42  # 防弾板の横方向の曲率半径
CZ = 1.187  # 胴ベルトの中央の高さ
ROWS = (0.0508, 0.0, -0.0508)


def plate_surf(tree, sg):
    """胸 (sg = -1) / 背 (+1) の服に当たる位置へ置いた、横に湾曲した板の裏面"""
    pts = []
    for x in np.linspace(-0.12, 0.12, 17):
        for z in np.linspace(PLATE_Z - 0.15, PLATE_Z + 0.13, 17):
            h = tree.ray_cast(Vector((x, sg * 0.6, z)), Vector((0, -sg, 0)))[0]
            if h:
                pts.append((z - PLATE_Z, sg * h[1] + x * x / (2 * CURVE)))
    z, y = np.array(pts).T
    tilt = np.clip(np.polyfit(z, y, 1)[0], -0.18, 0.05)
    y0 = np.percentile(y - tilt * z, 98) + 0.003
    X, Z = np.meshgrid(np.linspace(-0.16, 0.16, 33) * -sg, np.linspace(-0.19, 0.19, 37), indexing="ij")
    return Surf(np.stack([X, sg * (y0 + tilt * Z - X * X / (2 * CURVE)), Z + PLATE_Z], -1), np.array([0, sg, 0.0]))


def bands(tree):
    """左右の胴ベルトが通る面。体の太さに高さごとに合わせ (胸へ向かって広がる)、くぼみは張って渡す"""
    plates = {sg: plate_surf(tree, sg) for sg in (-1, 1)}
    r = np.linspace(0.08, 0.26, 721)
    out = {}
    for sx in (1, -1):
        e = {sg: (plates[sg].at(np.array([-sg * sx * 0.128, -0.06]))[0] + [0, sg * PLATE_T * (0.75 if sg > 0 else 0.55), 0])[:2] for sg in (-1, 1)}
        ends = np.array([e[-1], e[1]] if sx > 0 else [e[1], e[-1]])
        a = np.radians(np.linspace(-41, 41, 43) + (0 if sx > 0 else 180))
        d = np.stack([np.cos(a), np.sin(a), 0 * a], 1)
        rows = []
        for z in np.linspace(CZ - 0.075, CZ + 0.075, 20):
            q = d[:, None] * r[:, None]
            q[..., 2] = z
            k = (torso(q.reshape(-1, 3)).reshape(len(a), -1) < 0).sum(1)
            rows.append(np.c_[taut_ring(np.vstack([ends[:1], d[:, :2] * (r[k - 1] + 0.0065)[:, None], ends[1:]]), 42), np.full(43, z)])
        P = smooth_grid(np.stack(rows, 1), 4)
        S = Surf(P, unit(P * [1, 1, 0]))
        S.s -= S.s[len(a) // 2]
        out[sx] = S
    return out


def tighten(shirt):
    """胴ベルトで締めた分だけ、脇で余った生地を体の側へ押さえる。ベルトの上へは生地がふくらんで出る"""
    X, w = shirt.X, shirt.w
    v = np.unique(np.concatenate([w[shirt.rng[n][0] : shirt.rng[n][1]] for n in "FB"]))
    for S in bands(shirt.tree(("F", "B", "FY", "BY"))).values():
        ang = lambda p: np.arctan2(p[..., 1], np.abs(p[..., 0]))
        A, R = ang(S.P), np.linalg.norm(S.P[..., :2], axis=2)
        z = S.P[0, :, 2]
        side = v[(X[v, 0] * S.P[len(A) // 2, 0, 0] > 0) & (np.abs(X[v, 2] - CZ) < 0.12)]
        for _ in range(3):
            p = X[side]
            zi = np.clip(p[:, 2], z[0], z[-1])
            j = np.clip(np.searchsorted(z, zi) - 1, 0, len(z) - 2)
            f = (zi - z[j]) / (z[j + 1] - z[j])
            lim = np.zeros(len(p))
            for i, (t, jj, ff) in enumerate(zip(ang(p), j, f)):
                g = [np.interp(t, A[o, c], R[o, c], left=1, right=1) for c in (jj, jj + 1) for o in (np.argsort(A[:, c]),)]
                lim[i] = g[0] * (1 - ff) + g[1] * ff
            over = np.maximum(np.abs(p[:, 2] - CZ) - (ROWS[0] + 0.015), 0)
            lim = lim - 0.0042 + over * 1.3
            rad = np.linalg.norm(p[:, :2], axis=1)
            X[side, :2] *= np.minimum(1, lim / rad)[:, None]
            Y = laplacian_smooth(X, shirt.WF, 1, 0.3)
            X[side] = Y[side]
        rad = np.linalg.norm(X[side, :2], axis=1)
        X[side, :2] *= np.minimum(1, (lim + 0.0006) / rad)[:, None]
    shirt.N = vertex_normals(X, shirt.WF)
    for n, g in shirt.rng.items():
        k = w[g[0] : g[1]]
        shirt.pan[n].pos, shirt.pan[n].nrm = X[k], shirt.N[k]


def loop_row(B, S, t, w, h=PALS, x=0.0, cells=True, up=0.0024):
    """面ファスナーを織り込んだ横のテープ。38mm ごとに縫い留める"""
    L = lay(B, S, (x, t), (w, h), up, 0.0002, mat="loop", r=0.0015, edge=0.0008, step=0.01, shift=(0.3, t))
    if cells:
        n = max(1, round(w / 0.0381))
        for c in np.linspace(-w / 2, w / 2, n + 1):
            c = float(np.clip(c, -w / 2 + 0.002, w / 2 - 0.002))
            a, m = L.at(np.array([[c, -h / 2 + 0.002], [c, h / 2 - 0.002]]))
            bartack(B, a[0] + m[0] * 0.0001, a[1] + m[1] * 0.0001, m[0], width=0.0016, pitch=0.0014)


def carrier(B, shirt):
    tree = shirt.tree(("F", "B", "FY", "BY"))
    bags = {}
    for sg, shift in ((-1, (0.4, 0.5)), (1, (1.2, 0.75))):
        S = plate_surf(tree, sg)
        side = lay(B, S, (0, 0), (PLATE_W - 0.012, PLATE_H - 0.012), PLATE_T - 0.004, 0.0, mat="knit", r=0.012, edge=0.006, cut=CUT, back=True)
        F = lay(B, side, (0, 0), (PLATE_W - 0.003, PLATE_H - 0.003), 0.004, 0.004, r=0.013, edge=0.003, floor=-0.007, cut=CUT, shift=shift, stitch=(0.004,), wrinkle=0.0012, sink=0.0012)
        bags[sg] = (S, F, side)
    front(B, bags[-1][1], bags[-1][0])
    back(B, bags[1][1])
    shoulders(B, shirt.tree(), bags)
    return cummerbund(B, tree)


def front(B, F, S):
    """前面: 上に面ファスナーを織り込んだテープ、下に弾倉を差す前垂れ"""
    for t, w in ((0.118, 0.172), (0.0672, 0.246)):
        molle(B, F, t, -w / 2, w / 2, mat="camo")
    for t in (0.118, 0.0926, 0.0672):
        loop_row(B, F, t, 0.158, cells=t != 0.0926, up=0.0026 if t == 0.0926 else 0.0056)

    # 3 本の弾倉の丸みが前垂れの表に浮く
    pitch = 0.0815
    bulge = lambda q: 0.0022 * np.abs(np.cos(np.pi * q[..., 0] / pitch)) ** 0.6 - 0.0016
    H, c = 0.117, -0.1065
    tab = F.at(np.array([[0, c - H / 2 + 0.012], [0, c - H / 2 - 0.006], [0, c - H / 2 - 0.02]]))
    ribbon2(B, resample(tab[0] + tab[1] * [[0.012], [0.012], [0.009]], 12), np.repeat(tab[1][:1], 13, 0), PALS, 0.0026)
    for k, x in enumerate((-pitch, 0, pitch)):
        # 弾倉は硬いので、袋の布ではなく防弾板の面を基準に立てる
        q, n = S.at(np.array([x + (0.0, 0.0008, -0.0006)[k], c + H / 2 - 0.002]))
        magazine(B, q + n * (PLATE_T + 0.0015), n, S.at(np.array([x, c + H / 2 + 0.03]))[0] - q, (0.0955, 0.0925, 0.0945)[k], (0.012, -0.008, 0.006)[k])
    p = lay(B, F, (0, c), (0.258, H), 0.0295, 0.001, r=0.006, edge=0.005, shift=(0.3, 1.3), stitch=(0.0035,), wrinkle=0.0009, sink=0.0009, step=0.006, relief=bulge)
    for t in (0.0355, -0.001, -0.0375):
        molle(B, p, t, -0.1235, 0.1235, mat="camo")
    # 口の縁を包むテープ
    q = np.linspace(-0.126, 0.126, 60)
    P, n = p.at(np.stack([q, np.full(60, H / 2 - 0.007)], 1))
    ribbon(B, P + n * 0.0002, n, 0.0095, 0.0012, shift=(0.2, 0.3), nw=3, mat="camo")
    for x in (-pitch / 2, pitch / 2):
        a, m = p.at(np.array([[x, H / 2 - 0.012], [x, -H / 2 + 0.006]]))
        s = resample(a + m * 0.0004, 40)
        B.stitches(s, np.repeat(m[:1], 41, 0))


def back(B, K):
    """背面: 上に面ファスナーのテープ 3 段、下に胴ベルトを留める編み上げ、両脇にファスナー"""
    molle(B, K, 0.0946, -0.108, 0.108, mat="camo")
    for t, w in ((0.12, 0.184), (0.0692, 0.23), (0.0184, 0.23)):
        loop_row(B, K, t, w)
    # 引きずり用の持ち手
    a, b = K.at(np.array([[-0.05, 0.136], [0.05, 0.136]]))[0]
    q = bezier(a, a + [0.004, 0.018, 0.045], b + [-0.004, 0.018, 0.045], b, 34)
    ribbon2(B, q, np.repeat([[0, 1.0, 0.35]], 34, 0), PALS, 0.0036, mat="camo")
    for x in (-0.05, 0.05):
        p, n = K.at(np.array([[x, 0.139], [x, 0.108]]))
        ribbon(B, resample(p + n * 0.0026, 10), np.repeat(n[:1], 11, 0), PALS, 0.0016, nw=3, mat="camo")
    rows = [CZ - PLATE_Z + r for r in ROWS]
    for sx in (1, -1):
        for t in rows:
            s = np.linspace(sx * 0.133, sx * 0.007, 26)
            P, N = K.at(np.stack([s, np.full(26, t)], 1))
            ribbon2(B, smooth_line(P, 4) + N * 0.0034, N, PALS, 0.003, shift=(0.7, t), mat="camo")
            for x in (0.02, 0.058, 0.096):
                g, m = K.at(np.array([[sx * x, t - 0.0112], [sx * x, t + 0.0112]]))
                bartack(B, g[0] + m[0] * 0.0052, g[1] + m[1] * 0.0052, m[0], width=0.002, pitch=0.0014)
        # 3 本を束ねる縦のテープ
        P, N = K.at(np.stack([np.full(24, sx * 0.108), np.linspace(rows[0] + 0.02, rows[2] - 0.018, 24)], 1))
        ribbon(B, P + N * 0.0052, N, 0.022, 0.0016, nw=3, shift=(0.9, 0.4), mat="camo")
    # 編み上げのゴムひも
    P = lambda x, t, h: (lambda v: v[0][0] + v[1][0] * h)(K.at(np.array([[x, t]])))
    for sx in (1, -1):
        pts, side = [P(0.0, rows[0] + 0.021, 0.004), P(sx * 0.017, rows[0] + 0.02, 0.004), P(sx * 0.02, rows[0], 0.0026)], sx
        for i in range(2):
            m = (rows[i] + rows[i + 1]) / 2
            pts += [P(side * 0.018, m + 0.011, 0.004), P(0.0, m, 0.0045 + 0.0018 * (side > 0)), P(-side * 0.018, m - 0.011, 0.004), P(-side * 0.02, rows[i + 1], 0.0026)]
            side = -side
        pts += [P(side * 0.021, rows[2] - 0.018, 0.0045), P(side * 0.022, -0.152, 0.005)]
        e = P(side * 0.022, -0.158, 0.005)
        q = smooth_line(resample(np.vstack(pts), 120), 2)
        tube(B, "cord", q, 0.0019, 8)
        # 下で玉結びにし、端が 2 本垂れる
        tube(B, "cord", resample(np.array([e + [0, 0, 0.006], e, e - [0, 0, 0.008]]), 7), 0.0046, 10)
        for d in (-0.004, 0.005):
            tube(B, "cord", bezier(e - [0, 0, 0.006], e + [d * 0.6, 0.002, -0.016], e + [d, 0.003, -0.022], e + [d * 1.4, 0.003, -0.03], 9), 0.0018, 7)
    # 両脇のファスナー。ゴム引きのテープの縁に務歯が並ぶ
    for sx in (1, -1):
        t = np.linspace(-0.15, 0.072, 60)
        P, N = K.at(np.stack([np.full(60, sx * 0.1335), t], 1))
        P = smooth_line(P, 6)
        ox = np.sign(P[0, 0])  # 背面の横軸は x と逆向き
        out = unit(np.array([ox, 0.25, 0]))
        c = P + out * 0.0115 - N * 0.007
        n = unit(N + [ox * 0.2, 0, 0])
        ribbon2(B, c, n, 0.021, 0.0018, mat="hypalon")
        k = round(length(c) / 0.0046)
        e = resample(c + out * 0.0118, k)
        box = np.array([(x, y, z) for x in (-0.0024, 0.0024) for y in (-0.0017, 0.0017) for z in (-0.0013, 0.0013)])
        m = np.stack([out, unit(np.cross([0, 0, 1.0], out)), [0, 0, 1.0]])
        f = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])
        for p in e:
            v = (p + box @ m)[f]
            fl = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])
            v[(fl * (v.mean(1) - p)).sum(1) < 0] = v[(fl * (v.mean(1) - p)).sum(1) < 0][:, ::-1]
            B.add("polymer", v.reshape(-1, 3), np.arange(36).reshape(-1, 3), occlude=False)


def shoulders(B, tree, bags):
    """斜めの角から延びる合成ゴムの板と、その上に重ねる肩当て"""
    low = PLATE_H / 2 - CUT[1]  # 袋の表地の下から始まり、斜めの縁で表へ出る
    for sx in (1, -1):
        rows = []
        for w in np.linspace(-0.032, 0.032, 9):
            # 角の中ほどから、襟の外を通って肩先へ
            x = lambda k: sx * (0.102 + 0.03 * math.sin(math.pi * k) + w)
            edge = low
            pts = [bags[-1][0].at(np.array([x(0), edge]))[0] + [0, -0.0245, 0]]
            for k in np.linspace(0, 1, 50):
                a = math.radians(208 - 236 * k)  # 前の斜め下 → 真上 → 後ろ
                d = np.array([0, math.cos(a), math.sin(a)])
                h = tree.ray_cast(Vector(np.array([x(k), 0.0, 1.4]) + d * 0.4), Vector(-d))[0]
                if h and h[2] > PLATE_Z + edge:
                    pts.append(np.array(h) + d * 0.003)
            pts.append(bags[1][0].at(np.array([-x(1), edge]))[0] + [0, 0.0245, 0])
            pts = np.array(pts)
            q = taut_ring(pts[:, 1:], 60, -1)
            rows.append(np.c_[[x(k) for k in np.linspace(0, 1, 61)][: len(q)], q])
        S = Surf(smooth_grid(np.stack(rows, 1), 8), np.array([0, 0, 1.0]))
        L = S.w / 2
        for e in (-1, 1):  # 前、後ろ
            at = lambda s, t: (e * (L - s), t)
            outer = [at(0.0, -0.031), at(0.0, 0.032), at(0.03, 0.032), at(0.075, 0.0285), at(0.105, 0.0245), at(0.135, 0.024), at(0.135, -0.024), at(0.105, -0.0245), at(0.08, -0.0285)]
            hole = [at(0.066, -0.013), at(0.036, 0.015), at(0.042, 0.021), at(0.078, 0.0155), at(0.098, 0.006), at(0.097, -0.006)]
            on = S.at
            slab(B, "hypalon", rounded(np.array(outer), 0.004, 4), lifted(on, 0.0032), lifted(on, 0.0012), [rounded(np.array(hole), 0.0035, 5)], step=0.006, bev=0.0005)
            # 肩当ての端から覗く、長さを決める面ファスナー
            lay(B, S, at(0.123, 0.0), (0.036, 0.0475), 0.0052, mat="loop", r=0.002, edge=0.001, floor=0.001, shift=(0.2, 0.6))
        pad = 2 * L - 2 * 0.129
        T = lay(B, S, (0, 0), (pad, 0.062), 0.0115, 0.0025, r=0.004, edge=0.0045, shift=(0.3, 0.8 + 0.3 * sx), stitch=(0.0035,), wrinkle=0.0007, sink=0.0009, back=True)
        for t in (-0.0145, 0.0, 0.0145):
            s = np.linspace(-pad / 2 + 0.005, pad / 2 - 0.005, 60)
            P, N = T.at(np.stack([s, np.full(60, t)], 1))
            B.stitches(P + N * 0.0003, N)
        # 前: 緊急時に引いて肩を外す、迷彩の短い棒。後ろ: 背負い袋を吊るテープの輪
        P, N = S.at(np.array([[-L + 0.099, -0.012], [-L + 0.0945, 0.012]]))
        tube(B, "webbing", resample(P + N * 0.0068, 8), 0.0042, 10)
        P, N = S.at(np.stack([np.linspace(L - 0.114, L - 0.088, 12), np.zeros(12)], 1))
        up = 0.0045 + 0.005 * np.sin(np.linspace(0, np.pi, 12))
        ribbon2(B, P + N * up[:, None], N, PALS, 0.002, mat="camo")


def cummerbund(B, tree):
    """3 本のテープだけの胴ベルトと、左後ろに下げた無線機。戻り値: 無線機のケーブルの差し込み口"""
    out, belts = {}, bands(tree)
    for sx in (1, -1):
        S = belts[sx]
        for t in ROWS:
            s = np.linspace(-S.w / 2 - 0.004, S.w / 2 + 0.004, 70)
            P, N = S.at(np.stack([s, np.full(70, t)], 1))
            ribbon2(B, P + N * 0.0008, N, PALS, 0.0028, shift=(0.4 + sx, t * 3), mat="camo")
            molle(B, S.lift(0.002), t, -S.w / 2 + 0.006, S.w / 2 - 0.006, mat="camo")
        # 3 本をつなぐ縦のテープ (裏側)
        for s in (-0.045, 0.045):
            P, N = S.at(np.stack([np.full(24, s), np.linspace(ROWS[0] + 0.0127, ROWS[2] - 0.0127, 24)], 1))
            ribbon2(B, P - N * 0.0016, N, PALS, 0.0018, shift=(0.2, s), mat="camo")
        out[sx] = S
    # 左後ろ: 無線機
    S = out[-1]
    T = upright(S.lift(0.0105), (-S.w / 2 + 0.058, 0.0), (0.074, 0.15), radius=0.16, tilt=1.1)
    lay(B, T, (0, 0.03), (0.055, 0.15), 0.029, mat="plastic", r=0.006, edge=0.005, step=0.02)
    p = lay(B, T, (0, 0), (0.074, 0.125), 0.034, 0.003, floor=-0.005, r=0.01, edge=0.008, shift=(0.9, 0.2), stitch=(0.005,), wrinkle=0.0012, sink=0.0011, back=True)
    for t in (-0.03, 0.021):
        molle(B, p, t, -0.032, 0.032, tack=0.032, mat="camo")
    P, N = T.at(np.array([-0.012, 0.1]))
    P = P + N * 0.017
    tube(B, "plastic", [P, P + [0, 0, 0.028]], 0.0075, 12)
    k = np.linspace(0, 1, 20)[:, None]
    tube(B, "plastic", P + [0, 0, 0.026] + k * [0.0, 0, 0.21] + k**2 * [0.03, 0.03, 0], 0.0033, 8)
    P2 = T.at(np.array([0.014, 0.1]))[0] + N * 0.017
    tube(B, "plastic", [P2, P2 + [0, 0, 0.018]], 0.0085, 14)
    return P2 + [0, 0, 0.018]

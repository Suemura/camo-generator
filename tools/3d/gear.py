"""プレートキャリア、ベルト、ハイカットヘルメット。寸法はこのファイルが正本。

実物の特徴: 上の角を落とした防弾板の袋を前後に置き、幅広の胴ベルトと肩ひもでつなぐ。前面の下半分は 3 連の弾倉入れ、
上半分は徽章を貼る面ファスナー。装備は 25mm 幅を 25mm 間隔で並べた PALS テープに付ける。
ヘルメットは通信用ヘッドセットを避けて耳の上で切り上がり、縁に沿うレール、額の暗視装置の台座、面ファスナーを持つ。
"""
import math

import numpy as np
from figure import head, push_out
from lib import *
from mathutils import Vector
from props import cover, ribbon, ribbon2, tube
from surface import Surf, around, lay, smooth_grid, taut_ring, unit, upright, velcro
from zipper import bartack, buckle, frame, ladder, plate, rod, rounded as round_poly, smooth_line

PALS = 0.0254


def path_on(S, q, h=0.0):
    P, N = S.at(np.asarray(q, float))
    return P + N * h, N


def molle(B, S, t, s0, s1, tack=0.0381, seam=True):
    """曲面に沿う横向きの PALS テープ。38mm ごとに縫い留め、間はわずかに浮く"""
    n = max(8, round(abs(s1 - s0) / 0.0055))
    s = np.linspace(s0, s1, n)
    P, N = path_on(S, np.stack([s, np.full(n, t)], 1))
    P, N = smooth_line(P, 4), unit(smooth_line(N, 10))
    k = max(1, round(abs(s1 - s0) / tack))
    ph = np.abs(np.sin(np.linspace(0, np.pi * k, n))) ** 0.8
    # ribbon は進行方向の右を幅の + とするので、上下は対称のまま使える
    ribbon(B, P + N * (0.0008 + 0.0022 * ph)[:, None], N, PALS, 0.0014, shift=(0.1, t), nw=3)
    if not seam:
        return
    up = np.array([0, 1.0])
    for c in np.linspace(s0, s1, k + 1):
        c = np.clip(c, min(s0, s1) + 0.003, max(s0, s1) - 0.003)
        a, m = path_on(S, np.array([c, t]) + np.outer([-0.0112, 0.0112], up), 0.0026)
        bartack(B, a[0], a[1], m[0], width=0.0024, pitch=0.0014)


def strap_tab(B, S, a, b, width=PALS, h=0.0, mat_shift=(0.4, 0.1)):
    """曲面に貼り付くまっすぐなテープ"""
    P, N = path_on(S, resample([a, b], 24), h)
    ribbon(B, P, N, width, 0.0016, shift=mat_shift, nw=3)
    return P, N


# ---- プレートキャリア ----
PLATE_W, PLATE_H, PLATE_T, PLATE_Z = 0.268, 0.325, 0.03, 1.274
CURVE = 0.42  # 防弾板の横方向の曲率半径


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


def magazine(B, S, c):
    """弾倉入れの口から覗く樹脂製の弾倉"""
    m = lay(B, S, c, (0.061, 0.13), 0.0225, mat="plastic", r=0.004, edge=0.0035, step=0.02)
    for x in (-0.02, 0, 0.02):
        lay(B, m, (x, 0.043), (0.0035, 0.03), 0.001, mat="plastic", r=0.0015, edge=0.0005, step=0.02)
    lay(B, m, (0, 0.061), (0.064, 0.009), 0.0014, mat="plastic", r=0.003, edge=0.0008, step=0.02)


def carrier(B, shirt):
    tree = shirt.tree(("F", "B", "FY", "BY"))
    bags = {}
    for sg, shift in ((-1, (0.4, 0.5)), (1, (1.2, 0.75))):
        S = plate_surf(tree, sg)
        F = lay(B, S, (0, 0), (PLATE_W, PLATE_H), PLATE_T, 0.004, r=0.022, edge=0.011, cut=(0.048, 0.08), shift=shift, stitch=(0.006, 0.0125), wrinkle=0.0009, sink=0.0011, back=True)
        bags[sg] = (S, F)
    F = bags[-1][1]
    # 前面: 上に面ファスナーと名札、下に PALS と 3 連の弾倉入れ
    v = velcro(B, F, (0, 0.094), (0.168, 0.074))
    patch = lay(B, v, (0, 0.006), (0.088, 0.05), 0.0014, mat="webbing", r=0.004, edge=0.0007)
    lay(B, patch, (0, 0), (0.081, 0.043), 0.0007, mat="camo", r=0.003, edge=0.0004, shift=(0.2, 0.9))
    molle(B, F, 0.034, -0.122, 0.122)
    base = lay(B, F, (0, -0.082), (0.252, 0.132), 0.004, r=0.006, edge=0.002, shift=(0.75, 0.1), stitch=(0.003, 0.0085), sink=0.0007)
    for k, x in enumerate((-0.0815, 0, 0.0815)):
        magazine(B, base, (x, 0.027))
        p = lay(B, base, (x, -0.008), (0.0775, 0.108), 0.0275, 0.0025, r=0.008, edge=0.006, shift=(0.3 + 0.31 * k, 1.3), stitch=(0.0045,), wrinkle=0.0011, sink=0.001, step=0.007)
        for t in (-0.026, 0.024):
            molle(B, p, t, -0.033, 0.033, tack=0.033)
        # 口を締めるゴムひもと引き手
        a, n = p.at(np.array([0.0, 0.044]))
        b = base.at(np.array([x, 0.094]))[0] + n * 0.0245
        c = base.at(np.array([x, 0.0955]))[0] + n * 0.002
        q = np.vstack([bezier(a, a + n * 0.006 + [0, 0, 0.02], b + n * 0.004 - [0, 0, 0.016], b, 14), bezier(b, b + [0, 0, 0.004], c + [0, 0, 0.004], c, 8)[1:]])
        ribbon2(B, q, np.vstack([np.repeat(n[None], 14, 0), np.linspace(n, [0, 0, 1.0], 7)]), 0.013, 0.0022)
        lay(B, p, (0, 0.045), (0.017, 0.012), 0.0032, mat="buckle", r=0.003, edge=0.001, step=0.01)
    # 背面: PALS を全面に。上端に引きずり用の持ち手
    K = bags[1][1]
    for t in (-0.128, -0.0772, -0.0264, 0.0244):
        molle(B, K, t, -0.122, 0.122)
    velcro(B, K, (0, 0.084), (0.172, 0.064))
    a, b = K.at(np.array([[-0.05, 0.132], [0.05, 0.132]]))[0]
    q = bezier(a, a + [-0.006, 0.024, 0.03], b + [0.006, 0.024, 0.03], b, 30)
    ribbon2(B, q, np.repeat([[0, 1.0, 0.35]], 30, 0), PALS, 0.004)

    shoulder_straps(B, shirt.tree(), bags)
    return cummerbund(B, tree, bags)


def shoulder_straps(B, tree, bags):
    """板の袋の上端から肩を越える肩ひも。中綿入りで、服の肩に張って沿う"""
    zt = 0.13
    for sx in (1, -1):
        rows = []
        for w in np.linspace(-0.031, 0.031, 6):
            x = lambda k: sx * (0.084 + 0.026 * math.sin(math.pi * k)) + w
            pts = [bags[-1][0].at(np.array([x(0), zt]))[0] + [0, -PLATE_T * 0.3, 0]]
            for k in np.linspace(0, 1, 50):
                a = math.radians(208 - 236 * k)  # 前の斜め下 → 真上 → 後ろ
                d = np.array([0, math.cos(a), math.sin(a)])
                h = tree.ray_cast(Vector(np.array([x(k), 0.0, 1.4]) + d * 0.4), Vector(-d))[0]
                if h:
                    pts.append(np.array(h) + d * 0.002)
            pts.append(bags[1][0].at(np.array([-x(1), zt]))[0] + [0, PLATE_T * 0.3, 0])
            pts = np.array(pts)
            q = taut_ring(pts[:, 1:], 44, -1)
            rows.append(np.c_[[x(k) for k in np.linspace(0, 1, 45)], q])
        S = Surf(smooth_grid(np.stack(rows, 1), 10), np.array([0, 0, 1.0]))
        T = lay(B, S, (0, 0), (S.w, 0.058), 0.009, 0.003, r=0.006, edge=0.0045, shift=(0.3, 0.8 + 0.3 * sx), stitch=(0.0045,), wrinkle=0.0006, sink=0.0008, back=True)
        strap_tab(B, T, (-S.w / 2 + 0.03, 0), (S.w / 2 - 0.03, 0), h=0.0006)
        for s in (-0.09, -0.05, 0.05, 0.09):
            # 幅方向のテープ (無線のケーブルなどを通す)
            strap_tab(B, T, (s, -0.027), (s, 0.027), h=0.002)
        # 前の留め具
        P, N = T.at(np.array([-S.w / 2 + 0.032, 0.0]))
        P2 = T.at(np.array([-S.w / 2 + 0.052, 0.0]))[0]
        buckle(B, P + N * 0.0012, P2 - P, N, 0.032)


CZ0, CZ1 = 1.112, 1.262


def cummerbund(B, tree, bags):
    """脇を巻く幅広の胴ベルトと、それに付ける無線機・小物入れ。戻り値: 無線機のケーブルの差し込み口"""
    out = {}
    for sx in (1, -1):
        e = {sg: (bags[sg][0].at(np.array([-sg * sx * 0.122, -0.05]))[0] + [0, sg * PLATE_T * 0.6, 0])[:2] for sg in (-1, 1)}
        ends = np.array([e[-1], e[1]] if sx > 0 else [e[1], e[-1]])
        a = (-38, 38) if sx > 0 else (142, 218)
        S = around(tree, lambda z: (0, 0.0), *map(math.radians, a), CZ0, CZ1, hull=True, ends=ends, smooth=12).lift(0.003)
        T = lay(B, S, (0, 0), (S.w, CZ1 - CZ0 - 0.004), 0.006, 0.0, r=0.004, edge=0.0025, shift=(0.5 + 0.6 * sx, 1.6), stitch=(0.004, 0.0095), wrinkle=0.0006, sink=0.0008, back=True)
        for t in (-0.0508, 0, 0.0508):
            molle(B, T, t, -S.w / 2 + 0.012, S.w / 2 - 0.012)
        out[sx] = (S, T)
    # 左後ろ: 無線機
    S, T = out[-1]
    T = upright(T, (-S.w / 2 + 0.062, 0.0), (0.074, 0.15))
    c = (0.0, 0.0)
    lay(B, T, (0, 0.03), (0.055, 0.15), 0.031, mat="plastic", r=0.006, edge=0.005, step=0.02)
    p = lay(B, T, c, (0.074, 0.125), 0.037, 0.003, floor=-0.016, r=0.01, edge=0.008, shift=(0.9, 0.2), stitch=(0.005,), wrinkle=0.0012, sink=0.0011)
    for t in (-0.03, 0.021):
        molle(B, p, t, -0.032, 0.032, tack=0.032)
    P, N = T.at(np.array([c[0] - 0.012, 0.1]))
    P = P + N * 0.017
    tube(B, "plastic", [P, P + [0, 0, 0.028]], 0.0075, 12)
    k = np.linspace(0, 1, 20)[:, None]
    tube(B, "plastic", P + [0, 0, 0.026] + k * [0.0, 0, 0.21] + k**2 * [0.03, 0.03, 0], 0.0033, 8)
    P2 = T.at(np.array([c[0] + 0.014, 0.1]))[0] + N * 0.017
    tube(B, "plastic", [P2, P2 + [0, 0, 0.018]], 0.0085, 14)
    # 右後ろ: 小物入れ (ファスナーの代わりに上から被せるフタ)
    S, T = out[1]
    pouch(B, T, (S.w / 2 - 0.066, -0.004), (0.094, 0.122), 0.036, (0.35, 0.4))
    return P2 + [0, 0, 0.018]


def pouch(B, S, c, size, depth, shift):
    """フタ付きの箱形ポーチ"""
    w, h = size
    p = lay(B, upright(S, c, size), (0, 0), size, depth, 0.005, floor=-0.016, r=0.011, edge=0.009, shift=shift, stitch=(0.005,), wrinkle=0.0014, sink=0.0012)
    for t in (-h * 0.3,):
        molle(B, p, t, -w / 2 + 0.007, w / 2 - 0.007, tack=w / 2 - 0.008)
    f = lay(B, p, (0, h * 0.24), (w + 0.004, h * 0.52), 0.003, 0.0012, r=0.004, edge=0.0014, cutb=(0.014, 0.014, 0.014), shift=(shift[0] + 0.33, shift[1] + 0.4), stitch=(0.003, 0.0085), sink=0.0008, wrinkle=0.0008)
    strap_tab(B, f, (0, h * 0.2), (0, -h * 0.33), 0.02)
    return p


# ---- ベルト ----
BELT_Z = 1.022


def belt(B, tree):
    """硬いベルトを芯に入れた、PALS 付きの装備ベルト"""
    S = around(tree, lambda z: (0, 0.004), math.radians(-269.5), math.radians(89.5), BELT_Z - 0.03, BELT_Z + 0.03, hull=True, smooth=8).lift(0.003)
    T = lay(B, S, (0, 0), (S.w + 0.004, 0.056), 0.0065, r=0.003, edge=0.003, shift=(0.2, 1.9), stitch=(0.0035,), wrinkle=0.0005, sink=0.0006, back=True)
    for a, b in ((-S.w / 2 + 0.03, -0.075), (0.075, S.w / 2 - 0.03)):
        molle(B, T, 0, a, b)
    strap_tab(B, T, (-0.085, 0), (0.085, 0), 0.044, h=0.0004)
    # 前中心の金属バックル
    P, N = T.at(np.array([0.0, 0.0]))
    F = frame(P + N * 0.0015, [1, 0, 0], N)
    for x, w in ((-0.017, 0.03), (0.018, 0.028)):
        plate(B, "hardware", F, round_poly([(x - w / 2, -0.025), (x + w / 2, -0.025), (x + w / 2, 0.025), (x - w / 2, 0.025)], 0.004), [(0.0006, 0), (0, 0.001), (0, 0.0075), (0.0008, 0.0088), (0.0024, 0.0095)])
    for y in (-0.0185, 0.0185):
        plate(B, "hardware", F, round_poly([(-0.008, y - 0.005), (0.011, y - 0.005), (0.011, y + 0.005), (-0.008, y + 0.005)], 0.002), [(0, 0.004), (0, 0.0102), (0.0012, 0.0112)])
    # 後ろに救急用品、左右に小物
    half = S.w / 2
    for s in (-half + 0.165, half - 0.165):
        pouch(B, T, (s, -0.022), (0.1, 0.112), 0.038, (0.6 + s, 0.7))
    # ベルトの継ぎ目 (背中心) は横長のポーチで隠す
    R = around(tree, lambda z: (0, 0.004), math.radians(60), math.radians(120), BELT_Z - 0.05, BELT_Z + 0.03, hull=True, smooth=8).lift(0.0095)
    pouch(B, R, (0, 0.002), (0.118, 0.092), 0.03, (1.6, 0.3))


# ---- ヘルメット ----
HELMET_O = np.array([0, 0.012, 1.684])
RX, RY, RZ = 0.111, 0.134, 0.133


def rim(a):
    """縁の高さ。額は眉の上、耳の上は切り上がり、後頭部だけ深い"""
    c = -np.sin(a)
    e = np.clip((-c - 0.42) / 0.42, 0, 1)
    return 0.024 + 0.006 * np.clip(1 - np.abs(c) * 1.4, 0, 1) - 0.064 * (e * e * (3 - 2 * e))


Q90 = RZ * 1.45


def shell(q, off=0.0):
    """単位円板 → 殻の表面。r は頂点からの子午線距離、1 が縁"""
    r, a = np.linalg.norm(q, axis=1), np.arctan2(q[:, 1], q[:, 0])
    l = np.clip(r, 0, 1.05) * dome_len(rim(a))
    t = np.clip(l / Q90, 0, 1) * np.pi / 2
    z = np.where(l < Q90, RZ * np.cos(t), Q90 - l)
    k = np.sin(t) ** 0.94
    return np.stack([(RX + off) * k * np.cos(a), (RY + off) * k * np.sin(a), z + off * np.cos(t)], 1)


def dome_len(z):
    """頂点から高さ z までの子午線の長さ"""
    return np.where(z > 0, np.arccos(np.clip(z / RZ, -1, 1)) / (np.pi / 2) * Q90, Q90 - z)


def shell_surf(a0, a1, z0, z1, off, from_rim=False, na=40, nz=12):
    a = np.radians(np.linspace(a0, a1, na))
    G = []
    for k in np.linspace(z0, z1, nz):
        r = dome_len(k + (rim(a) if from_rim else 0)) / dome_len(rim(a))
        G.append(shell(np.stack([r * np.cos(a), r * np.sin(a)], 1), off))
    P = np.stack(G, 1)
    return Surf(P, unit(P))


def fast_helmet(B0, radio):
    B = Build(B0.coarse)
    cover(B, shell, 0.0062, lambda x: 0.0025 + 0.004 * np.clip(x[:, 2] / 0.05, 0, 1))
    # 縁の折り返しと内側
    a = np.linspace(0, 2 * np.pi, 181)[:-1]
    c = np.stack([np.cos(a), np.sin(a)], 1)
    o, i0 = shell(c, 0.0042), shell(c, -0.0095)
    up = np.array([0, 0, 1.0])
    ring = np.stack([o + up * 0.004, o - up * 0.002, (o + i0) / 2 - up * 0.005, i0 - up * 0.002, i0 + up * 0.012], 1)
    B.grid("plastic", ring, close_u=True, like=np.stack([c @ np.eye(2, 3) * k + np.array([0, 0, -1.0]) * j for k, j in ((1, 0), (1, 0.4), (0, 1), (-1, 0.4), (-1, 0))], 1))
    inner = np.stack([shell(c * r, -0.0095) for r in np.linspace(1, 0.01, 20)], 1)
    B.grid("lining", inner, close_u=True, like=-inner)
    for an, r in [(-90, 0.62), (-30, 0.66), (30, 0.66), (90, 0.66), (150, 0.66), (210, 0.66)]:
        g = np.stack(np.meshgrid(np.linspace(-0.24, 0.24, 11), np.linspace(-0.24, 0.24, 11), indexing="ij"), -1).reshape(-1, 2)
        t = math.radians(an)
        q = (g + [r, 0]) @ np.array([[math.cos(t), math.sin(t)], [-math.sin(t), math.cos(t)]])
        m = np.clip(1 - np.max(np.abs(g) / 0.24, axis=1) ** 6, 0, 1)
        s0, s1 = shell(q, -0.010), shell(q, -0.026)
        P = (s0 + (s1 - s0) * np.sqrt(m)[:, None]).reshape(11, 11, 3)
        B.grid("lining", P, g.reshape(11, 11, 2), like=-P)

    # レール: 縁に沿う樹脂の溝付き板
    for a0, a1 in ((-52, 34), (146, 232)):
        S = shell_surf(a0, a1, 0.006, 0.042, 0.0045, from_rim=True)
        R = lay(B, S, (0, 0), (S.w, 0.031), 0.0055, floor=-0.005, mat="plastic", r=0.008, edge=0.002, step=0.006)
        for t in (-0.0105, 0.0105):
            lay(B, R, (0, t), (S.w - 0.012, 0.0075), 0.0032, mat="plastic", r=0.0025, edge=0.0012, step=0.006)
        for s in np.linspace(-S.w / 2 + 0.018, S.w / 2 - 0.018, 7):
            lay(B, R, (s, 0), (0.003, 0.0135), 0.0022, mat="plastic", r=0.001, edge=0.0008, step=0.01)
        for s in (-S.w / 2 + 0.009, S.w / 2 - 0.009):
            lay(B, R, (s, 0), (0.0075, 0.0075), 0.0016, mat="hardware", r=0.0036, edge=0.0006, step=0.01)
    # 暗視装置の台座
    S = shell_surf(-108, -72, 0.03, 0.095, 0.0045)
    R = lay(B, S, (0, 0.0), (0.046, 0.05), 0.0055, floor=-0.005, mat="plastic", r=0.007, edge=0.002, step=0.005)
    for x in (-0.015, 0.015):
        lay(B, R, (x, -0.001), (0.008, 0.04), 0.0032, mat="hardware", r=0.002, edge=0.001, step=0.008)
    lay(B, R, (0, 0.019), (0.022, 0.006), 0.0028, mat="hardware", r=0.002, edge=0.001, step=0.008)
    lay(B, R, (0, -0.004), (0.016, 0.022), 0.0008, mat="lining", r=0.003, edge=0.0004, step=0.008)
    # 面ファスナー
    for a0, a1 in ((-40, 34), (146, 220)):
        S = shell_surf(a0, a1, 0.068, 0.108, 0.0052)
        velcro(B, S, (0, 0), (S.w * 0.88, 0.03), r=0.006, floor=-0.005)
    y = np.linspace(-0.6, 0.45, 26)
    for sx in (1, -1):
        G = np.stack([shell(np.stack([np.full(26, x), y], 1), 0.0052) for x in sx * np.linspace(0.05, 0.3, 9)], 1)
        S = Surf(G, up)
        velcro(B, S, (0, 0), (S.w * 0.9, S.h * 0.8), r=0.007, floor=-0.005)
    # 後頭部の電池入れ (暗視装置の重りを兼ねる)
    S = shell_surf(62, 118, 0.0, 0.085, 0.004)
    p = lay(B, S, (0, 0.002), (0.09, 0.056), 0.02, 0.003, floor=-0.005, r=0.01, edge=0.007, shift=(0.5, 0.5), stitch=(0.004,), wrinkle=0.0008, sink=0.0008)
    lay(B, p, (0, 0.016), (0.094, 0.028), 0.0022, mat="camo", r=0.007, edge=0.001, shift=(0.8, 0.8), stitch=(0.003,))
    chin_strap(B)
    for m, ps in B.parts.items():
        B0.parts.setdefault(m, []).extend((v + HELMET_O, f, uv, n, oc) for v, f, uv, n, oc in ps)
    headset(B0, radio)
    glasses(B0)


def chin_strap(B):
    skin = lambda p: head(p + HELMET_O)
    for sx in (1, -1):
        at = lambda deg: shell(np.array([[math.cos(math.radians(deg)) * sx, math.sin(math.radians(deg))]]), -0.013)[0] + [0, 0, 0.012]
        j = np.array([sx * 0.0745, -0.035, 1.603]) - HELMET_O
        chin = np.array([sx * 0.024, -0.1, 1.583]) - HELMET_O
        for q in (bezier(at(-46), at(-46) - [0, 0, 0.04], j + [0, -0.012, 0.03], j, 26), bezier(at(52), at(52) + [sx * 0.004, 0.0, -0.05], j + [sx * 0.002, 0.045, 0.004], j, 30), bezier(j, j + [-sx * 0.01, -0.02, -0.012], chin + [sx * 0.022, 0.012, 0.0], chin, 24)):
            q = smooth_line(push_out(q, skin, 0.0025), 6)
            n = unit(q * [1, 1, 0] + [0, 0.02, 0])
            ribbon2(B, q, n, 0.0165, 0.0022)
        ladder(B, j + [sx * 0.003, 0, 0], [0, -0.3, -1.0], [sx * 1.0, -0.35, 0], 0.0165, 0.018)
    a = np.linspace(-0.032, 0.032, 24)
    q = push_out(np.stack([a, -0.104 + 12 * a * a, np.full(24, 1.58)], 1) - HELMET_O, skin, 0.003)
    ribbon2(B, smooth_line(q, 8), unit(np.stack([a * 22, np.full(24, -0.8), np.full(24, -0.4)], 1)), 0.026, 0.005)


def headset(B, radio):
    """耳を覆う通信用ヘッドセット。レールから腕で吊る"""
    for sx in (1, -1):
        c = np.array([sx * 0.0985, 0.016, 1.664])
        F = frame(c, [0, 0, 1], [sx * 1.0, -0.06, -0.06])
        oval = lambda w, h, r: round_poly([(-h / 2, -w / 2), (h / 2, -w / 2), (h / 2, w / 2), (-h / 2, w / 2)], r, 8)
        plate(B, "plastic", F, oval(0.064, 0.084, 0.03), [(0.004, -0.024), (0.0, -0.02), (0.0, -0.012), (0.003, -0.008)])
        plate(B, "buckle", F, oval(0.056, 0.076, 0.026), [(0.0, -0.01), (0.0, 0.004), (0.002, 0.01), (0.007, 0.0145), (0.016, 0.017)])
        plate(B, "buckle", F, oval(0.026, 0.042, 0.01), [(0.0, 0.012), (0.0, 0.019), (0.0015, 0.0205)])
        tip = F([[0.004, 0.026, 0.002], [0.03, 0.03, 0.008], [0.05, 0.024, 0.012]])
        tube(B, "hardware", resample(tip, 8), 0.0026, 8)
        if sx < 0:
            m = c + [0.0, -0.03, -0.03]
            q = bezier(m, m + [-0.004, -0.04, -0.012], [-0.05, -0.105, 1.618], [-0.022, -0.116, 1.624], 26)
            tube(B, "plastic", push_out(q, head, 0.008), 0.0021, 8)
            e = push_out(q[-4:], head, 0.0095)
            tube(B, "plastic", e, 0.0058, 12)
            # 無線機へ下るケーブル
            k = np.array([-0.128, 0.142, 1.44])  # 肩ひもの後ろを通す
            w = np.vstack([bezier(c + [0, 0.02, -0.04], c + [-0.01, 0.05, -0.09], k + [0.02, 0, 0.07], k, 22), bezier(k, k - [0.02, 0, 0.07], radio + [0, 0, 0.07], radio, 18)[1:]])
            tube(B, "plastic", push_out(w, head, 0.006), 0.0022, 8)


def glasses(B):
    """保護眼鏡。透ける 1 枚レンズに、太い上枠と細い下枠、鼻当て、つるが付く"""
    deg = np.linspace(-63, 63, 65)
    a = np.radians(deg - 90)
    top = 1.7065 - 0.004 * (deg / 63) ** 2
    nose = np.exp(-(np.abs(deg / 12) ** 2.6))
    low = 1.6595 + 0.021 * nose + 0.02 * np.abs(deg / 63) ** 3.2
    rows = []
    for k in np.linspace(0, 1, 9):
        z = low + (top - low) * k
        bow = 0.004 * (2 * k - 1) ** 2  # 上下も丸い
        rows.append(np.stack([(0.0835 - bow) * np.cos(a), -0.01 + (0.103 - bow) * np.sin(a), z], 1))
    P = np.stack(rows, 1)
    out = unit(np.stack([np.cos(a), np.sin(a), 0 * a], 1))
    B.grid("lens", P, like=np.repeat(out[:, None], 9, 1))
    edge = lambda k, h: P[:, k] + out * h
    rod(B, "plastic", edge(-1, 0.0006), out, 0.0052, 0.0044)
    for i in (0, -1):
        rod(B, "plastic", P[i] + out[i] * 0.0004, np.repeat(out[i][None], 9, 0), 0.0034, 0.003, 8)
    rod(B, "plastic", edge(0, 0.0002), out, 0.0028, 0.0028, 8)
    m = np.abs(deg) < 12  # 鼻当て
    rod(B, "plastic", push_out(edge(0, -0.003)[m], head, 0.0022), out[m], 0.006, 0.0042, 10)
    for sx, i in ((1, -1), (-1, 0)):
        p = P[i, 6]
        q = push_out(bezier(p, p + [sx * 0.001, 0.02, 0.001], p + [0, 0.045, 0.002], p + [-sx * 0.002, 0.075, 0.0], 16), head, 0.0024)
        rod(B, "plastic", q, np.repeat([[sx * 1.0, 0, 0]], 16, 0), np.linspace(0.011, 0.005, 16), 0.0034)

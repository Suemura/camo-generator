"""ポーチ、ベルト、保護眼鏡。寸法はこのファイルが正本。

装備は 25mm 幅を 25mm 間隔で並べた PALS テープに付ける。
"""
import math

import numpy as np
from figure import head, push_out
from lib import *
from props import ribbon
from surface import around, lay, unit, upright
from zipper import bartack, frame, plate, rod, rounded as round_poly, smooth_line

PALS = 0.0254


def path_on(S, q, h=0.0):
    P, N = S.at(np.asarray(q, float))
    return P + N * h, N


def molle(B, S, t, s0, s1, tack=0.0381, seam=True, mat="webbing"):
    """曲面に沿う横向きの PALS テープ。38mm ごとに縫い留め、間はわずかに浮く"""
    n = max(8, round(abs(s1 - s0) / 0.0055))
    s = np.linspace(s0, s1, n)
    P, N = path_on(S, np.stack([s, np.full(n, t)], 1))
    P, N = smooth_line(P, 4), unit(smooth_line(N, 10))
    k = max(1, round(abs(s1 - s0) / tack))
    ph = np.abs(np.sin(np.linspace(0, np.pi * k, n))) ** 0.8
    # ribbon は進行方向の右を幅の + とするので、上下は対称のまま使える
    ribbon(B, P + N * (0.0008 + 0.0022 * ph)[:, None], N, PALS, 0.0014, shift=(0.1, t), nw=3, mat=mat)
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


# ---- 保護眼鏡 ----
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

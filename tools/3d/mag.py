"""弾倉。手本は Magpul PMAG 30 GEN M3 Window (製品名・ロゴは入れない)。

実物の特徴: 底板の側の半分だけが緩く反り、両脇には段の付いた帯と滑り止めの刻みがある。広い面は浮き出た枠で仕切られ、
片側に寄った縦長の窓から、積み重なった薬莢と、底の側に縮んだバネと押し上げ板が見える。底板の手前には、番号を描くための点の格子がある。

部品の座標は (a, k, h)。a: 幅 (弾頭の側がマイナス)、k: 底からの長さ (反りに沿う)、h: 厚み (体の側が 0)。
硬い樹脂なので、付ける相手の布のしわには沿わせない。
"""
import math

import numpy as np
from fast import slab
from lib import *
from props import tube
from surface import unit
from zipper import rounded

HALF, THICK = 0.0312, 0.0232  # 幅の半分、厚み
BEND = (0.108, math.radians(10.5))  # 反っている長さと、その間に変わる角度
BASE_K = 0.0095  # 底板の高さ
WINDOW = (0.0141, 0.0036, 0.0275, 0.0985)  # 窓の中心、幅の半分、下端、上端
PANELS = [(0.031, 0.0508), (0.0566, 0.0764), (0.0822, 0.102)]  # 窓枠の段


def magazine(B, P, N, up, show, rot=0.0):
    """P: 差し口の位置 (体の側の面)、N: 外向き、up: 上向き。底を上にして show の長さだけ覗く"""
    N = unit(np.asarray(N, float))
    up = unit(up - N * (up @ N))
    side = np.cross(up, N)
    up, side = up * math.cos(rot) - side * math.sin(rot), side * math.cos(rot) + up * math.sin(rot)
    # 反り: 底で最も傾き、長さ BEND[0] で真っすぐになる
    ks = np.linspace(-0.004, 0.16, 660)
    phi = BEND[1] * np.clip(1 - ks / BEND[0], 0, 1.04)
    c = np.stack([np.cumsum(np.sin(phi)), np.cumsum(np.cos(phi))], 1) * (ks[1] - ks[0])
    ref = np.array([np.interp(show, ks, c[:, i]) for i in (0, 1)])
    f0 = np.interp(show, ks, phi)
    turn = np.array([[math.cos(f0), math.sin(f0)], [-math.sin(f0), math.cos(f0)]])  # 差し口で真っすぐ立つ

    def at(a, k, h):
        """部品の座標 → 立体"""
        a, k, h = np.broadcast_arrays(*(np.asarray(v, float) for v in (a, k, h)))
        f = np.interp(k, ks, phi)
        q = np.stack([np.interp(k, ks, c[:, i]) for i in (0, 1)], -1) + np.stack([np.cos(f), -np.sin(f)], -1) * a[..., None] - ref
        q = q @ turn
        return P - side * q[..., :1] - up * q[..., 1:] + N * h[..., None]

    def box_(a, k, a0, a1, k0, k1, r=0.0024):
        """角丸の枠までの距離 (内側が負)"""
        x, y = np.abs(a - (a0 + a1) / 2) - (a1 - a0) / 2 + r, np.abs(k - (k0 + k1) / 2) - (k1 - k0) / 2 + r
        return np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - r

    smooth = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    wc, ww, w0, w1 = WINDOW
    pill = lambda a, k: np.hypot(a - wc, k - np.clip(k, w0 + ww, w1 - ww)) - ww  # 窓までの距離

    def face(a, k):
        """広い面の高さ"""
        d = box_(a, k, -0.0195, 0.0265, 0.0118, 0.0258)
        for k0, k1 in PANELS:
            for a0, a1 in ((-0.05, -0.0245), (-0.0195, 0.0072), (0.0208, 0.05)):
                d = np.minimum(d, box_(a, k, a0, a1, k0, k1))
        lip = np.exp(-(((d - 0.0006) / 0.0006) ** 2)) * 0.00025  # 枠の縁がわずかに立つ
        return THICK - 0.0011 * smooth(-d / 0.0008 + 0.4) + lip

    def grow(k):
        """帯の所だけ幅が張り出す"""
        w = np.zeros_like(k)
        for k0, k1 in ((0.0512, 0.0562), (0.0768, 0.0818), (0.1024, 0.2), (-0.1, 0.0305)):
            w = np.maximum(w, smooth((k - k0) / 0.0009 + 0.5) * smooth((k1 - k) / 0.0009 + 0.5))
        return w * 0.0008

    # 胴: 広い面 → 丸い角 → 側面 を 1 枚の格子で作る
    K = np.arange(BASE_K - 0.0015, show + 0.024, 0.00095)
    A = np.linspace(-HALF + 0.0035, HALF - 0.0035, 62)
    ang = np.linspace(0, np.pi / 2, 6)[1:]
    low = np.linspace(THICK - 0.0035, 0.0, 9)[1:]
    half = [(HALF - 0.0035 + 0.0035 * math.sin(t), 0.0035 * (1 - math.cos(t)), 0) for t in ang] + [(HALF, THICK - h, 1) for h in low]
    sec = [(-x, d, s) for x, d, s in half[::-1]] + [(a, 0.0, 0) for a in A] + half
    a, d, s = np.array(sec).T
    AA, KK = np.meshgrid(a, K, indexing="ij")
    DD, SS = np.broadcast_to(d[:, None], AA.shape), np.broadcast_to(s[:, None], AA.shape)
    groove = 0.00055 * (np.sin(KK * 2 * np.pi / 0.0031) > 0.2) * (SS > 0) * smooth((DD - 0.005) / 0.001) * smooth((0.0205 - DD) / 0.001)
    groove = groove * (grow(KK) < 0.0002)
    X = AA + np.sign(AA) * (np.abs(AA) > HALF - 0.004) * (grow(KK) - groove)
    H = np.where(DD == 0, face(AA, KK), np.where(SS > 0, THICK - DD, face(np.sign(AA) * (HALF - 0.0036), KK) - DD))
    G = at(X, KK, H)
    n = vertex_normals_grid(G)
    n *= np.sign((n[len(a) // 2] @ N).sum())
    I = np.arange(G.shape[0] * G.shape[1]).reshape(G.shape[:2])
    m = [v.ravel() for v in (I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:])]
    mid = lambda M: ((M[:-1, :-1] + M[1:, 1:]) / 2).ravel()
    keep = (pill(mid(AA), mid(KK)) > 0.0001) | (mid(DD) > 0)  # 窓を抜く
    F = np.vstack([np.stack([m[0], m[1], m[2]], 1)[keep], np.stack([m[0], m[2], m[3]], 1)[keep]])
    V = G.reshape(-1, 3)
    if (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * n.reshape(-1, 3)[F[:, 0]]).sum() < 0:
        F = F[:, ::-1]
    B.add("pmag", V, F, None, n.reshape(-1, 3))

    on = lambda h: lambda q: (at(np.asarray(q)[:, 0], np.asarray(q)[:, 1], h), np.repeat(N[None], len(q), 0))
    # 窓: 縁取りの内側に透明な板。奥に薬莢が並ぶ
    t = np.linspace(0, np.pi, 13)
    cap = lambda r: np.vstack([np.stack([wc + r * np.cos(t), w1 - ww + r * np.sin(t)], 1), np.stack([wc - r * np.cos(t), w0 + ww - r * np.sin(t)], 1)])
    slab(B, "pmag", cap(ww + 0.0011), on(THICK + 0.0003), on(THICK - 0.0045), [cap(ww - 0.0003)], step=0.004, bev=0.0003)
    slab(B, "window", cap(ww), on(THICK - 0.0009), on(THICK - 0.0014), step=0.004, bev=0)
    slab(B, "sole", cap(ww + 0.0065), on(THICK - 0.0085), on(THICK - 0.009), step=0.006, bev=0)
    R, pitch = 0.0047, 0.0098
    side_ = ww + 0.0055  # 斜めから覗いても端が見えない幅
    x = np.linspace(wc - side_, wc + side_, 5)
    t = np.linspace(-0.2, np.pi + 0.2, 17)
    # 満装填では、窓の底の側 2 割ほどに、縮んで重なったバネと灰色の押し上げ板が見える
    coil, lift = w0 + 0.0084, w0 + 0.0138
    for j in range(7):
        k = coil - 0.0009 - j * 0.0019
        for h, tilt in ((THICK - 0.0034, 0.05), (THICK - 0.0058, -0.16)):  # 手前の線と、逆へ傾く奥の線
            tube(B, "spring", at(x, k - (0.0007 if tilt < 0 else 0) + (x - wc) * tilt, h), 0.0006, 8)
    foot = wc - side_, wc + side_
    slab(B, "follower", rounded(np.array([(foot[0], coil), (foot[1], coil), (foot[1], lift), (foot[0], lift)]), 0.0005, 3), on(THICK - 0.0028), on(THICK - 0.0075), step=0.004, bev=0.0005)
    for j in range(int((min(w1, show + 0.012) - lift) / pitch) + 1):
        k = lift + R + 0.0001 + j * pitch
        C = np.stack([at(x, k + R * math.cos(b), THICK - 0.0022 - R + R * math.sin(b)) for b in t], 1)
        B.grid("brass", C, like=np.stack([np.repeat((N * math.sin(b) + up * -math.cos(b))[None], 5, 0) for b in t], 1))

    # 底板: 胴より一回り大きく、底の縁を斜めに落とす。弾頭の側は留め具の分だけ丈が高い
    h0, h1 = -0.0006, THICK + 0.0014
    w = HALF + 0.0019
    line = rounded(np.array([(-w + 0.004, h0), (w - 0.002, h0), (w, h0 + 0.003), (w, h1 - 0.004), (w - 0.003, h1), (-w + 0.006, h1), (-w, h1 - 0.006), (-w, h0 + 0.005)]), 0.002, 4)
    mid_ = np.array([0, (h0 + h1) / 2])

    def ring(inset_, k):
        q = line - mid_
        q = q * (1 - inset_ / np.maximum(np.abs(q).max(0), 1e-6)) + mid_
        return at(q[:, 0], k, q[:, 1])

    prof = [(0.0022, BASE_K + 0.0006), (0.0008, BASE_K + 0.0004), (0.0, BASE_K - 0.0006), (0.0, 0.0026), (0.0006, 0.0014), (0.0024, 0.0001), (0.0031, 0.0)]
    G = np.stack([ring(*p) for p in prof] + [np.repeat(at(0.0, 0.0, mid_[1])[None], len(line), 0)], 1)
    o = unit(G - at(0.0, 0.005, mid_[1]))
    B.grid("pmag", G, close_u=True, like=o)
    slab(B, "pmag", rounded(np.array([(-w + 0.0045, 0.004), (-0.0205, 0.004), (-0.0222, 0.0128), (-w + 0.0045, 0.0128)]), 0.0008, 3), on(THICK + 0.0017), on(THICK - 0.004), step=0.004, bev=0.0005)
    # 底の面: 浮き出た枠と、留め具の長穴
    down = -unit(at(0, 0.01, 0) - at(0, 0, 0))
    floor = lambda k: lambda q: (at(np.asarray(q)[:, 0], -k, np.asarray(q)[:, 1]), np.repeat(down[None], len(q), 0))
    rect = lambda a0, a1, h0_, h1_, r: rounded(np.array([(a0, h0_), (a1, h0_), (a1, h1_), (a0, h1_)]), r, 4)
    ch = mid_[1]
    slab(B, "pmag", rect(-0.0125, 0.0085, ch - 0.0042, ch + 0.0042, 0.004), floor(0.0007), floor(-0.0005), [rect(-0.0108, 0.0068, ch - 0.0025, ch + 0.0025, 0.0024)], bev=0.0003)
    slab(B, "hardware", rect(-0.0108, 0.0068, ch - 0.0025, ch + 0.0025, 0.0024), floor(0.0002), floor(-0.0005), bev=0.0)
    for a0, a1 in ((-0.025, -0.0155), (0.0115, 0.0255)):
        for s_ in (-1, 1):
            e = sorted((ch + s_ * 0.002, ch + s_ * 0.0078))
            slab(B, "pmag", rect(a0, a1, *e, 0.0014), floor(0.0007), floor(-0.0005), bev=0.0003)
    # 点の格子 (4 列 × 6 段が 4 組)
    e = 0.00066
    for g in range(4):
        for i in range(4):
            for j in range(6):
                a0, k0 = -0.0155 + g * 0.0096 + i * 0.0021, 0.0136 + j * 0.002
                q = at([a0 - e, a0 + e, a0 + e, a0 - e], [k0 - e, k0 - e, k0 + e, k0 + e], THICK - 0.0011 + 0.00035)
                f = np.array([[0, 1, 2], [0, 2, 3]])
                B.add("sole", q, f if np.cross(q[1] - q[0], q[2] - q[0]) @ N > 0 else f[:, ::-1], occlude=False)

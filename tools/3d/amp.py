"""ヘルメットのレールに付ける通信用ヘッドセット。手本は Ops-Core AMP (製品名・ロゴは入れない)。

実物の特徴: 上がすぼまったカップを帯が抱え、その中心の軸から後ろへ延びる腕が、レールの後ろ側の溝に留まる。
マイクは着用者の左だけ。左右をつなぐケーブルは、後頭部の下で面ファスナーの細い帯 2 本に押さえられる。
着用者は −y を向くので、着用者の左は +x。
"""

import numpy as np
from fast import HELMET_O, Onto, dense, dome, lifted, mm, oblong, slab
from figure import head, push_out
from lib import *
from props import tube
from surface import unit
from zipper import frame, rod, rounded, smooth_line

# 横から見た図 (mm)。横軸は前後 (前がマイナス)、縦軸は高さ。原点はヘルメットの殻の中心
at_ = lambda pts: np.stack([6 + (np.array(pts, float)[:, 0] - 685) * 0.21, -35 - (np.array(pts, float)[:, 1] - 525) * 0.195], 1) / 1000
CUP = at_([(505, 520), (510, 440), (528, 365), (572, 312), (640, 290), (725, 290), (785, 312), (832, 366), (852, 440), (862, 540), (862, 640), (838, 704), (780, 752), (680, 762), (602, 735), (556, 670), (518, 590)])
BAND = at_([(500, 500), (640, 484), (735, 500), (868, 450), (870, 505), (740, 560), (640, 566), (560, 548), (506, 576)])
ARM = at_([(735, 500), (752, 455), (850, 430), (878, 368), (965, 322), (1003, 336), (1003, 498), (975, 522), (835, 560), (748, 556)])
NECK = at_([(690, 515), (750, 492), (752, 552), (700, 576)])
BASE_X = 0.098  # カップの樹脂の内側の端


def edge_distance(line):
    a, b = line, np.roll(line, -1, 0)

    def f(q):
        d = b - a
        t = np.clip(((q[:, None] - a) * d).sum(2) / (d * d).sum(1), 0, 1)
        return np.linalg.norm(q[:, None] - a - d * t[..., None], axis=2).min(1)

    return f


def cup(B, sx):
    out = np.array([sx, 0, 0.0])
    line = dense(rounded(CUP, 0.012, 5), 0.003)
    dist = edge_distance(line)

    def height(q):
        """外へのふくらみ。縁は丸く落ち、帯より下は電装の分だけ厚く、上半分は一段細い筋で縁取られる"""
        d = dist(q)
        h = 0.007 + 0.02 * np.sqrt(np.clip(1 - np.clip(1 - d / 0.017, 0, 1) ** 2.3, 0, 1))
        low = np.clip((-0.038 - q[:, 1]) / 0.006, 0, 1) * np.clip(d / 0.007, 0, 1)
        up = np.clip((q[:, 1] + 0.026) / 0.004, 0, 1)
        return h + 0.0034 * low * low * (3 - 2 * low) - 0.0007 * up * np.exp(-(((d - 0.0078) / 0.0009) ** 2))

    def on(q):
        q = np.asarray(q, float)
        g = np.stack([height(q + e) - height(q - e) for e in np.eye(2) * 4e-4], 1) / 8e-4
        P = np.stack([sx * (BASE_X + height(q)), q[:, 0], q[:, 1]], 1)
        return P, unit(np.stack([np.full(len(q), sx * 1.0), -g[:, 0], -g[:, 1]], 1))

    flat = lambda x: lambda q: (np.stack([np.full(len(q), sx * x), np.asarray(q)[:, 0], np.asarray(q)[:, 1]], 1), np.repeat(out[None], len(q), 0))
    slab(B, "polymer", line, on, flat(BASE_X), step=0.0032, bev=0.0006)
    # 耳当て。黒い樹脂の板とふくらんだ輪
    c = line.mean(0)
    rows = [flat(x)(c + (line - c) * k)[0] for k, x in ((0.4, 0.0775), (0.62, 0.0775), (0.76, 0.079), (0.86, 0.082), (0.92, 0.086), (0.91, 0.0905), (0.86, 0.0925), (0.97, 0.0935), (0.99, 0.0955), (0.99, 0.0985))]
    G = np.stack(rows, 1)
    B.grid("plastic", G, close_u=True, like=np.repeat((G[:, 4] - G[:, 4].mean(0))[:, None], len(rows), 1))
    # カップを抱える帯と軸
    slab(B, "polymer", rounded(BAND, 0.003, 4), lifted(on, 0.0019), lifted(on, -0.002), step=0.004, bev=0.0009)
    hub = at_([(685, 542)])[0]
    ring = lambda r: hub + np.stack([np.cos(t := np.linspace(0, 2 * np.pi, 33)[:-1]), np.sin(t)], 1) * r
    slab(B, "polymer", ring(0.0105), flat(0.1385), flat(0.122), [ring(0.0078)], bev=0.001)
    slab(B, "cord", ring(0.0079), flat(0.1362), flat(0.13), bev=0.0004)
    dome(B, "sole", flat(0.1362)(hub[None])[0][0], out, 0.0036, 0.0022, slot=False)
    slab(B, "polymer", rounded(NECK, 0.002, 3), flat(0.1372), flat(0.129), bev=0.001)

    def arm(d):
        def f(q):
            q = np.asarray(q, float)
            x = lambda y: np.interp(y, [0.012, 0.03, 0.045, 0.058, 0.075], [0.1405, 0.1432, 0.1428, 0.1395, 0.1325])
            s = (x(q[:, 0] + 0.002) - x(q[:, 0] - 0.002)) / 0.004
            return np.stack([sx * (x(q[:, 0]) - d), q[:, 0], q[:, 1]], 1), unit(np.stack([np.full(len(q), sx * 1.0), -s, 0 * s], 1))

        return f

    slab(B, "polymer", rounded(ARM, 0.0025, 4), arm(0.0), arm(0.0095), step=0.004, bev=0.0018)
    slab(B, "polymer", rounded(at_([(772, 478), (930, 418), (958, 470), (800, 528)]), 0.002, 3), arm(-0.0006), arm(0.001), step=0.005, bev=0.0005)
    for p in ((762, 468), (806, 546), (893, 380), (962, 508)):
        dome(B, "sole", arm(0.0)(at_([p]))[0][0], out, 0.0025, 0.0011, slot=False)
    # 腕の付け根。2 枚の板がばねを挟み、レールの後ろの溝に掛かる台へつながる
    rail_ = Onto((0, 1.0, 0), (0, 0, 1.0), (-sx, 0, 0))
    slab(B, "polymer", rounded(mm((71, 9), (84, 9), (99, -17), (98, -29), (85, -31), (72, -9)), 0.002, 3), lifted(rail_, 0.0178), lifted(rail_, 0.006), step=0.005, bev=0.0016)
    m, n = rail_(mm((85, -10)))
    dome(B, "sole", m[0] + n[0] * 0.0178, n[0], 0.0048, 0.0018, slot=False)
    ends = []
    for y0, z0, y1, z1 in ((62, 1, 80, 3), (66, -28, 91, -24)):
        a = arm(0.006)(mm((y0, z0)))[0][0]
        b, nb = (v[0] for v in lifted(rail_, 0.0172)(mm((y1, z1))))
        q = bezier(a, a + [-sx * 0.002, 0.008, 0], b + nb * 0.006, b, 10)
        rod(B, "polymer", q, np.repeat([[0, 0, 1.0]], 10, 0), 0.007, 0.0052, 10)
        ends.append((a, b))
    for k in (0.36, 0.66):
        a, b = (ends[0][i] * (1 - k) + ends[1][i] * k for i in (0, 1))
        t = np.linspace(0, 1, 90)
        u, v = unit(np.cross(b - a, [0, 0, 1.0])), np.array([0, 0, 1.0])
        tube(B, "sole", a + (b - a) * t[:, None] + (u * np.cos(t * 50)[:, None] + v * np.sin(t * 50)[:, None]) * 0.0027, 0.0007, 5)
    # 風防付きの集音口、押しボタン、電池のふた
    slab(B, "sole", oblong(at_([(606, 640)])[0] * 1000, 6.6, 10.5, 12, 0.002), lifted(on, 0.0004), lifted(on, -0.002), step=0.003, bev=0.0006)
    slab(B, "polymer", rounded(at_([(648, 604), (752, 600), (736, 672), (676, 678)]), 0.002, 4), lifted(on, 0.0011), lifted(on, -0.001), bev=0.0006)
    b = at_([(700, 636)])[0]
    slab(B, "polymer", b + (ring(1.0) - hub) * 0.0046, lifted(on, 0.0024), lifted(on, 0.0), bev=0.0007)
    p = np.array([sx * 0.112, *at_([(842, 578)])[0]])
    F = frame(p, [0, 0, 1.0], [sx * 0.2, 1.0, 0])
    t = np.linspace(0, 2 * np.pi, 73)[:-1]
    c2 = np.stack([np.cos(t), np.sin(t)], 1)
    knob = [(0.0082, 0, 0), (0.0082, 0, 0.004), (0.0082, 0.0007, 0.0045), (0.0082, 0.0007, 0.0125), (0.0072, 0, 0.0138), (0.0044, 0, 0.0138), (0.0042, 0, 0.0152), (0.0002, 0, 0.0152)]
    G = np.stack([F(np.c_[c2 * (r - d * (np.cos(t * 18) > 0))[:, None], np.full(72, h)]) for r, d, h in knob], 1)
    B.grid("polymer", G, close_u=True, like=np.stack([F(np.c_[c2 * k, np.full(72, 1 - k)]) - F([0, 0, 0]) for k in (1, 1, 1, 1, 0.5, 0, 0, 0)], 1))
    return on


def boom(B, on):
    """着用者の左のカップから口元へ延びるマイク"""
    P, N = on(at_([(628, 722)]))
    a = P[0] + N[0] * 0.001
    skin = lambda p: head(p + HELMET_O)
    end = np.array([0.026, -0.112, 1.622]) - HELMET_O
    tube(B, "sole", [a + [0.0005, 0.005, 0.001], a + [0, 0, 0], a + [-0.0005, -0.009, -0.002]], 0.0044, 12)
    q = bezier(a + [0, -0.004, -0.001], a + [-0.002, -0.05, -0.014], end + [0.046, 0.012, -0.006], end, 46)
    q = push_out(q, skin, 0.0085)
    tube(B, "sole", q, 0.0021, 8)
    # 丸い風防
    c, d = q[-1], unit(q[-1] - q[-5])
    F = frame(c, d, [0, -1.0, 0.1])
    s, t = np.linspace(0, np.pi, 13), np.linspace(0, 2 * np.pi, 25)[:-1]
    G = np.stack([F(np.stack([np.full(24, -np.cos(x) * 0.0125), np.cos(t) * np.sin(x) ** 0.8 * 0.0088, np.sin(t) * np.sin(x) ** 0.8 * 0.0088], 1)) for x in np.clip(s, 0.01, np.pi - 0.01)], 1)
    G = push_out(G.reshape(-1, 3), skin, 0.0015).reshape(G.shape)
    B.grid("sole", G, close_u=True, like=G - c)


def link(B):
    """左右のカップをつなぐケーブルと、それを後頭部で押さえる細い面ファスナー"""
    rear = Onto((1.0, 0, 0), (0, 0, 1.0), (0, -1.0, 0))
    x = np.linspace(-0.074, 0.074, 40)
    P, N = lifted(rear, 0.0046)(np.stack([x, -0.034 + 0.018 * (np.abs(x) / 0.074) ** 2.5], 1))
    half = []
    for sx in (1, -1):
        side = Onto((0, 1.0, 0), (0, 0, 1.0), (-sx, 0, 0))
        clip, up = (lifted(side, h)(mm(p))[0][0] for h, p in ((0.0225, (92, -14)), (0.018, (100, 2))))
        start = np.array([sx * 0.112, 0.043, -0.07])
        half.append(np.vstack([bezier(start, start + [sx * 0.002, 0.022, -0.004], clip + [sx * 0.006, 0.0, -0.03], clip, 14), up[None]]))
    path = np.vstack([half[1], P[2:-2], half[0][::-1]])
    path = smooth_line(resample(path, 190), 8)
    tube(B, "polymer", path, 0.0024, 8)
    for sx in (1, -1):
        slab(B, "loop", rounded(mm(*[(sx * a, b) for a, b in ((27, -49), (41, -51), (47, -6), (33, -3))]), 0.006, 6), lifted(rear, lambda q: 0.0036 + 0.0046 * np.exp(-(((q[:, 1] + 0.032) / 0.008) ** 2))), lifted(rear, 0.0012), step=0.004, bev=0.0008)


def headset(B0, radio):
    B = Build(B0.coarse)
    left = cup(B, 1)
    cup(B, -1)
    boom(B, left)
    link(B)
    # 無線機へ下るケーブル (着用者の右)
    c, k, r = np.array([-0.11, 0.03, -0.079]), np.array([-0.136, 0.142, 1.44]) - HELMET_O, radio - HELMET_O
    tube(B, "plastic", [c + [0, -0.004, 0.006], c + [0, 0.004, -0.004]], 0.0036, 10)
    w = np.vstack([bezier(c, c + [-0.006, 0.02, -0.03], k + [0.012, -0.01, 0.07], k, 22), bezier(k, k - [0.012, -0.01, 0.07], r + [0, 0, 0.07], r, 18)[1:]])
    tube(B, "plastic", w, 0.0022, 8)
    for m, ps in B.parts.items():
        B0.parts.setdefault(m, []).extend((v + HELMET_O, f, uv, n, oc) for v, f, uv, n, oc in ps)

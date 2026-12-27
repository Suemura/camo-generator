"""装備を着せるマネキン。体・頭・手袋・ブーツの形は符号付き距離関数で定義し、衣服の衝突相手にもそのまま使う。

座標は x 右 / −y 前 / z 上、足の裏が z = 0、身長 1.79m。左右対称なので右 (x > 0) だけを定義する。
"""
import math

import numpy as np
from lib import *

SHOULDER = np.array([0.208, 0.012, 1.462])
HIP, KNEE, ANKLE = np.array([0.1, 0.0, 0.91]), np.array([0.163, -0.02, 0.5]), np.array([0.205, 0.022, 0.1])
# 両手をベルトの前に掛けて足を開いた立ち姿。肩と手首の位置から肘を解く (肘は外のやや後ろへ張る)
WRIST = np.array([0.205, -0.142, 1.078])
UPPER, FORE = 0.288, 0.25
TOE_OUT = math.radians(20)


def norm(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def solve_elbow():
    d = WRIST - SHOULDER
    c = np.linalg.norm(d)
    x = (UPPER**2 - FORE**2 + c * c) / (2 * c)
    out = np.array([0.86, 0.5, 0.0])
    out = norm(out - d * (out @ d) / (c * c))
    return SHOULDER + d / c * x + out * math.sqrt(UPPER**2 - x * x), out


ELBOW, ELBOW_OUT = solve_elbow()
HAND = norm(np.array([-0.52, -0.02, -0.85]))  # 指の向き
PALM = norm(np.array([-0.5, 0.86, 0.0]) - HAND * (np.array([-0.5, 0.86, 0.0]) @ HAND))  # 手のひらの向き (腹側)


def half(p):
    q = np.array(p, float)
    q[:, 0] = np.abs(q[:, 0])
    return q


def torso(p):
    """胸と背中の厚い、腰の締まった体格"""
    q = half(p)
    return smin([
        sd_ellipsoid(p, (0, 0.006, 0.945), (0.176, 0.13, 0.15)),
        sd_ellipsoid(p, (0, 0.0, 1.07), (0.155, 0.112, 0.26)),
        sd_ellipsoid(p, (0, 0.004, 1.31), (0.192, 0.13, 0.185)),
        sd_ellipsoid(q, (0.078, -0.068, 1.345), (0.088, 0.066, 0.07)),
        sd_ellipsoid(q, (0.105, 0.035, 1.29), (0.098, 0.088, 0.155)),
        sd_capsule(q, (0.03, 0.03, 1.565), (0.165, 0.014, 1.49), 0.05, 0.05),
        sd_capsule(p, (0, 0.022, 1.42), (0, 0.006, 1.6), 0.069, 0.063),
    ], 0.035)


def arm(p):
    q = half(p)
    d, e = norm(ELBOW - SHOULDER), norm(WRIST - ELBOW)
    return smin([
        sd_capsule(q, SHOULDER + [-0.03, 0, 0.004], SHOULDER + d * 0.03, 0.066, 0.066),
        sd_capsule(q, SHOULDER, ELBOW, 0.058, 0.046),
        sd_capsule(q, SHOULDER + d * 0.1, SHOULDER + d * 0.2, 0.061, 0.059),
        sd_capsule(q, ELBOW, WRIST, 0.048, 0.031),
        sd_capsule(q, ELBOW + e * 0.05, ELBOW + e * 0.11, 0.052, 0.047),
    ], 0.025)


def leg(p):
    q = half(p)
    return smin([
        sd_capsule(q, HIP, KNEE, 0.101, 0.064),
        sd_ellipsoid(q, HIP * 0.55 + KNEE * 0.45 + [0.006, -0.02, 0], (0.086, 0.09, 0.17)),
        sd_capsule(q, KNEE, ANKLE, 0.06, 0.044),
        sd_ellipsoid(q, KNEE * 0.65 + ANKLE * 0.35 + [0, 0.02, 0], (0.061, 0.066, 0.13)),
    ], 0.025)


def boot(p):
    """つま先を外へ開いた編み上げ靴 (靴底は別の部品)"""
    q = foot_local(half(p))
    d = smin([
        sd_capsule(q, (0, 0.0, 0.075), (0, 0.004, 0.225), 0.053, 0.058),
        sd_ellipsoid(q, (0, 0.032, 0.055), (0.043, 0.05, 0.05)),
        sd_capsule(q, (0, -0.02, 0.09), (0.002, -0.12, 0.055), 0.045, 0.039),
        sd_ellipsoid(q, (0.004, -0.158, 0.05), (0.05, 0.068, 0.038)),
        sd_ellipsoid(q, (0.002, -0.09, 0.042), (0.048, 0.09, 0.035)),
    ], 0.022)
    return np.maximum(d, 0.026 - q[:, 2])


def foot_local(q):
    c, s = math.cos(TOE_OUT), math.sin(TOE_OUT)
    x, y = q[:, 0] - ANKLE[0], q[:, 1] - ANKLE[1]
    return np.stack([x * c + y * s, -x * s + y * c, q[:, 2]], 1)


def foot_world(p, sg=1):
    c, s = math.cos(TOE_OUT), math.sin(TOE_OUT)
    p = np.asarray(p, float)
    return np.stack([sg * (p[..., 0] * c - p[..., 1] * s + ANKLE[0]), p[..., 0] * s + p[..., 1] * c + ANKLE[1], p[..., 2]], -1)


def head(p):
    """顔立ちを省いた展示用マネキンの頭"""
    q = half(p)
    return smin([
        sd_ellipsoid(p, (0, 0.014, 1.697), (0.077, 0.099, 0.093)),
        sd_ellipsoid(p, (0, -0.032, 1.652), (0.06, 0.066, 0.076)),
        sd_ellipsoid(p, (0, -0.062, 1.592), (0.03, 0.03, 0.024)),
        sd_capsule(q, (0.02, -0.055, 1.592), (0.058, 0.0, 1.624), 0.021, 0.023),
        sd_capsule(p, (0, -0.088, 1.684), (0, -0.099, 1.65), 0.007, 0.01),
        sd_capsule(p, (0, 0.022, 1.42), (0, 0.006, 1.62), 0.068, 0.06),
    ], 0.02)


def hand_at(d, f, i):
    """手の座標 (指先方向 d、親指側 f、手のひら側 i) → 立体"""
    F = np.cross(PALM, HAND)
    F = F * -np.sign(F[0])  # 親指側 = 体の中心
    d, f, i = (np.asarray(v, float)[..., None] for v in (d, f, i))
    return WRIST + HAND * d + F * f + PALM * i


KNUCKLES = ((0.032, 0.086), (0.011, 0.093), (-0.011, 0.09), (-0.031, 0.082))


def hand(p):
    """ベルトの上から前へ指を垂らし、親指をベルトの裏に差し込んだ手。手袋の厚みを含む"""
    q = half(p)
    pt = hand_at
    palm = [sd_capsule(q, pt(0.008, f * 0.62, 0), pt(k, f, -0.002), 0.0195, 0.0152) for f, k in KNUCKLES]
    fingers = []
    for (f, k), l, c in zip(KNUCKLES, (0.074, 0.083, 0.077, 0.061), (0.8, 0.85, 0.95, 1.05)):
        a = np.array([k, f, -0.002])
        ang, r = 0.28 * c, 0.0135
        for m in (0.46, 0.31, 0.23):
            b = a + np.array([math.cos(ang), 0, math.sin(ang)]) * l * m * 1.12
            fingers.append(sd_capsule(q, pt(*a), pt(*b), r, r - 0.0009))
            a, r, ang = b, r - 0.0009, ang + 0.42 * c
    thumb = [
        sd_capsule(q, pt(0.015, 0.02, 0.004), pt(0.048, 0.052, 0.018), 0.019, 0.016),
        sd_capsule(q, pt(0.048, 0.052, 0.018), pt(0.074, 0.062, 0.042), 0.0152, 0.0135),
        sd_capsule(q, pt(0.074, 0.062, 0.042), pt(0.098, 0.058, 0.056), 0.0135, 0.0118),
    ]
    e = norm(WRIST - ELBOW)
    cuff = sd_capsule(q, WRIST - e * 0.045, WRIST + e * 0.004, 0.033, 0.0315)
    return smin([smin(palm, 0.016), np.min(fingers, 0), smin(thumb, 0.008), cuff], 0.008)


def wearer(p):
    """衣服の下の体。ブーツは裾が乗るので含める"""
    return smin([torso(p), arm(p), leg(p), boot(p)], 0.02)


def nets(fn, lo, hi, h):
    """距離関数の等値面を格子から取り出す (surface nets)。頂点は面へ寄せ、法線は勾配から取る"""
    lo = np.array(lo, float)
    n = np.ceil((np.array(hi) - lo) / h).astype(int) + 1
    ax = [lo[k] + np.arange(n[k]) * h for k in range(3)]
    d = fn(np.stack(np.meshgrid(*ax, indexing="ij"), -1).reshape(-1, 3)).reshape(n)
    s = d < 0
    acc, cnt = np.zeros(tuple(n - 1) + (3,)), np.zeros(n - 1)
    faces = []
    cid = lambda i: np.ravel_multi_index(i.T, n - 1)
    for k in range(3):
        u, v = (k + 1) % 3, (k + 2) % 3
        lo_, hi_ = [slice(None)] * 3, [slice(None)] * 3
        lo_[k], hi_[k] = slice(None, -1), slice(1, None)
        e = np.argwhere(s[tuple(lo_)] != s[tuple(hi_)])
        o = np.eye(3, dtype=int)
        a, b = d[tuple(e.T)], d[tuple((e + o[k]).T)]
        p = e + (a / (a - b))[:, None] * o[k]
        assert (e[:, [u, v]] > 0).all(), "等値面が格子の外へ出ている"
        cells = [e - i * o[u] - j * o[v] for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))]
        for c in cells:
            np.add.at(acc, tuple(c.T), p)
            np.add.at(cnt, tuple(c.T), 1)
        q = np.stack([cid(c) for c in cells], 1)
        q = np.where((a < 0)[:, None], q, q[:, ::-1])
        faces += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    f = np.vstack(faces)
    used, f = np.unique(f, return_inverse=True)
    v = lo + (acc.reshape(-1, 3)[used] / cnt.ravel()[used, None]) * h
    f = f.reshape(-1, 3)
    g = lambda p: np.stack([fn(p + e) - fn(p - e) for e in np.eye(3) * 5e-4], 1)
    for _ in range(3):
        v = v - norm(g(v)) * fn(v)[:, None] * 0.8
    return v, f, norm(g(v))


def add_nets(B, mat, fn, lo, hi, h, mirror=False):
    v, f, n = nets(fn, lo, hi, h)
    B.add(mat, v, f, n=n)
    if mirror:
        B.add(mat, v * [-1, 1, 1], f[:, ::-1], n=n * [-1, 1, 1])


def push_out(P, fn, gap):
    """点列を距離関数の外側 gap まで押し出す"""
    P = np.array(P, float)
    for _ in range(6):
        d = fn(P)
        g = norm(np.stack([fn(P + e) - fn(P - e) for e in np.eye(3) * 5e-4], 1))
        P += g * np.maximum(gap - d, 0)[:, None]
    return P


def head_part(B):
    add_nets(B, "mannequin", head_cut, (-0.1, -0.14, 1.465), (0.1, 0.13, 1.81), 0.0055)


def head_cut(p):
    return np.maximum(head(p), 1.48 - p[:, 2])


def hands_part(B):
    """手袋。甲に衝撃よけの当て物、手首に締めひもが付く"""
    from props import ribbon

    tip = hand_at(0.21, 0.0, 0.05)
    lo, hi = np.minimum(WRIST, tip) - 0.085, np.maximum(WRIST, tip) + 0.085
    add_nets(B, "leather", hand, lo, hi, 0.004, mirror=True)
    # 指の付け根の当て物。手の甲の面に沿って薄く盛る
    pads = [hand_at(k - 0.004, f, -0.0155) for f, k in KNUCKLES]
    guard = lambda p: np.maximum(smin([sd_capsule(half(p), c, d, 0.0115, 0.0115) for c, d in zip(pads, pads[1:])], 0.004), hand(p) - 0.0042)
    add_nets(B, "plastic", lambda p: np.maximum(guard(p), -hand(p) - 0.003), lo, hi, 0.0028, mirror=True)
    # 甲の切り替え: 指の間から手首へ寄る 3 本の縫い目と、親指の付け根の縫い目
    k = np.linspace(0, 1, 24)
    lines = [(0.022 + 0.05 * k, f * (0.55 + 0.45 * k)) for f in (0.0225, 0.0, -0.0215)]
    lines += [(0.012 + 0.046 * k, 0.012 + 0.024 * k**0.7)]
    for d, f in lines:
        for w in (-0.0011, 0.0011):
            P = push_out(hand_at(d, f + w, np.full(24, -0.012)), hand, 0.0003)
            N = norm(np.stack([hand(P + v) - hand(P - v) for v in np.eye(3) * 5e-4], 1))
            for sg in (1, -1):
                B.stitches(P * [sg, 1, 1], N * [sg, 1, 1], pitch=0.0036, dash=0.0024)
    e = norm(WRIST - ELBOW)
    u = norm(np.cross(e, [0, 0, 1.0]))
    a = np.linspace(0, 2 * np.pi, 49)
    c = WRIST - e * 0.006
    ring = push_out(c + 0.02 * (np.outer(np.cos(a), u) + np.outer(np.sin(a), np.cross(e, u))), hand, 0.0006)
    for sg in (1, -1):
        r = (ring if sg > 0 else ring[::-1]) * [sg, 1, 1]
        ribbon(B, r, norm(r - c * [sg, 1, 1]), 0.021, 0.0022)


def boots_part(B):
    from props import tube

    add_nets(B, "leather", boot, (0.08, -0.27, 0.0), (0.38, 0.14, 0.31), 0.006, mirror=True)
    boot_panels(B)
    t = np.linspace(0, 2 * np.pi, 73)[:-1]
    # 靴底の輪郭。土踏まずをくびれさせる
    y = np.cos(t)
    w = 0.0465 + 0.008 * np.clip(y, 0, 1) - 0.009 * np.exp(-(((y + 0.15) / 0.3) ** 2))
    L = np.stack([np.sign(np.sin(t)) * np.abs(np.sin(t)) ** 0.75 * w + 0.002, -0.07 - y * 0.15], 1)
    for sg in (1, -1):
        rings = [(0.0, 0.0), (0.93, 0.0), (0.985, 0.002), (1.0, 0.007), (0.985, 0.012), (1.0, 0.017), (1.015, 0.024), (1.0, 0.032), (0.9, 0.034)]
        c = np.array([0.002, -0.07])
        G = np.stack([np.c_[c + (L - c) * k, np.full(len(L), z)] for k, z in rings], 1)
        # つま先と踵の反り
        G[..., 2] += 0.012 * np.clip((-G[..., 1] - 0.15) / 0.07, 0, 1) ** 2
        B.grid("plastic", foot_world(G, sg), close_u=True, like=np.stack([np.c_[(L - c) * 10 * sg * [sg, 1], np.zeros(len(L))]] * len(rings), 1))
        # 靴ひも。甲を横切って左右に渡す
        for k, yy in enumerate(np.linspace(-0.128, -0.062, 5)):
            x = np.linspace(-0.023, 0.023, 9)
            for tilt in (0.006, -0.006):
                P = foot_world(np.stack([x, yy + x / 0.023 * tilt, np.full(9, 0.16)], 1))
                for _ in range(30):  # 甲の上へ真下に降ろす
                    P[:, 2] -= np.clip(boot(P) - 0.0012, -0.004, 0.02) * 0.9
                tube(B, "webbing", P * [sg, 1, 1], 0.0017, 6)


def boot_panels(B):
    """甲の羽根・つま先と踵の補強。1 枚の丸い塊に見えないよう、革を重ねて縫う"""
    from surface import Surf, lay
    from zipper import frame, plate

    one = lambda q: boot(foot_world(q))  # 片足の座標で測る

    def surf(y, a0, a1, zc, back=False):
        """足の長さ方向 y と、それを囲む角度 (0 = 真上) で張った面"""
        ang = np.radians(np.linspace(a0, a1, 33))
        G = np.empty((33, len(y), 3))
        for j, v in enumerate(y):
            c = np.array([0.0, v, zc])
            d = np.stack([np.sin(ang), np.zeros(33), np.cos(ang)], 1)
            if back:  # 踵は縦軸のまわりに回す
                c = np.array([0.0, 0.0, v])
                d = np.stack([np.sin(ang), np.cos(ang), np.zeros(33)], 1)
            p = c + d * 0.14
            for _ in range(40):
                p = p - d * (one(p) * 0.9)[:, None]
            G[:, j] = p
        out = G - (np.array([0, 0, 0.07]) if back else np.stack([np.zeros(len(y)), y, np.full(len(y), 0.04)], 1))
        return G, out

    toe = surf(np.linspace(-0.215, -0.13, 14), -84, 84, 0.044)
    vamp = surf(np.linspace(-0.15, -0.045, 18), -80, 80, 0.05)
    heel = surf(np.linspace(0.036, 0.13, 14), -82, 82, 0, back=True)
    for sg in (1, -1):
        S = [Surf(foot_world(G, sg), foot_world(G + norm(o) * 0.01, sg) - foot_world(G, sg)) for G, o in (toe, vamp, heel)]
        kw = dict(mat="leather", edge=0.0008, floor=-0.002, sink=0.0004)
        lay(B, S[0], (0, -0.004), (S[0].w * 0.98, S[0].h * 0.86), 0.0017, r=0.02, stitch=(0.003, 0.006), **kw)
        for x in (-0.036, 0.036):
            lay(B, S[1], (x, 0.008), (0.03, S[1].h * 0.96), 0.002, r=0.008, stitch=(0.003,), **kw)
            for t in np.linspace(-0.03, 0.04, 5):
                p, n = S[1].at(np.array([x * 0.74, t + 0.004]))
                ring = 0.0036 * np.stack([np.cos(np.linspace(0, 2 * np.pi, 13)[:-1]), np.sin(np.linspace(0, 2 * np.pi, 13)[:-1])], 1)
                plate(B, "hardware", frame(p + n * 0.0018, [0, 1, 0], n), ring, [(0, 0), (0, 0.0014), (0.0009, 0.002)])
        lay(B, S[2], (0, -0.004), (S[2].w * 0.94, S[2].h * 0.9), 0.0018, r=0.022, stitch=(0.003, 0.006), **kw)


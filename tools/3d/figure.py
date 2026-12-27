"""装備を着せるマネキン。体・頭・手袋・ブーツの形は符号付き距離関数で定義し、衣服の衝突相手にもそのまま使う。

座標は x 右 / −y 前 / z 上、足の裏が z = 0、身長 1.79m。左右対称なので右 (x > 0) だけを定義する。
"""
import math

import numpy as np
from lib import *

SHOULDER = np.array([0.182, 0.012, 1.456])
HIP, KNEE, ANKLE = np.array([0.1, 0.0, 0.91]), np.array([0.14, -0.018, 0.5]), np.array([0.165, 0.022, 0.1])
# 腕を自然に下ろした立ち姿。脇の装備に当たらない分だけ腕が開く。肩と手首の位置から肘を解く (肘は後ろへ軽く曲がる)
WRIST = np.array([0.292, -0.066, 0.952])
UPPER, FORE = 0.288, 0.25
TOE_OUT = math.radians(15)


def norm(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def solve_elbow():
    d = WRIST - SHOULDER
    c = np.linalg.norm(d)
    x = (UPPER**2 - FORE**2 + c * c) / (2 * c)
    out = np.array([0.32, 0.95, 0.0])
    out = norm(out - d * (out @ d) / (c * c))
    return SHOULDER + d / c * x + out * math.sqrt(UPPER**2 - x * x), out


ELBOW, ELBOW_OUT = solve_elbow()
HAND = norm(np.array([-0.05, -0.17, -0.98]))  # 指の向き
PALM = norm(np.array([-0.9, 0.43, 0.0]) - HAND * (np.array([-0.9, 0.43, 0.0]) @ HAND))  # 手のひらの向き (腿の側)
THUMB_SIDE = np.cross(PALM, HAND) * -np.sign(np.cross(PALM, HAND)[1])  # 親指側 = 前


def half(p):
    q = np.array(p, float)
    q[:, 0] = np.abs(q[:, 0])
    return q


def torso(p):
    """鍛えた成人男性。三角筋の張り出しまで含む肩幅 0.54m、胸囲 1.06m、胴囲 0.84m、上腕 37cm、前腕 32cm"""
    q = half(p)
    return smin([
        sd_ellipsoid(p, (0, 0.006, 0.945), (0.176, 0.13, 0.15)),
        sd_ellipsoid(p, (0, 0.0, 1.07), (0.155, 0.112, 0.26)),
        sd_ellipsoid(p, (0, 0.004, 1.31), (0.178, 0.13, 0.185)),
        sd_ellipsoid(q, (0.078, -0.068, 1.345), (0.088, 0.066, 0.07)),
        sd_ellipsoid(q, (0.094, 0.035, 1.295), (0.088, 0.088, 0.15)),
        sd_capsule(q, (0.025, 0.026, 1.493), (0.148, 0.014, 1.471), 0.046, 0.05),
        sd_capsule(p, (0, 0.032, 1.42), (0, -0.002, 1.6), 0.069, 0.063),
    ], 0.035)


def arm(p):
    """三角筋・力こぶと上腕の裏・前腕のふくらみを別々に盛り、肘と手首を締める"""
    q = half(p)
    d, e = norm(ELBOW - SHOULDER), norm(WRIST - ELBOW)
    front = norm(np.array([0, -1.0, 0]) + d * d[1])
    out = norm(np.array([1.0, 0, 0]) - d * d[0])
    at = lambda t, o=0.0, f=0.0: SHOULDER + d * t + out * o + front * f
    fo = lambda t, o=0.0: ELBOW + e * t + out * o
    return smin([
        sd_capsule(q, SHOULDER + [-0.03, 0, 0.004], at(0.01), 0.058, 0.058),
        sd_ellipsoid(q, at(0.045, 0.006), (0.06, 0.066, 0.092)),
        sd_capsule(q, SHOULDER, ELBOW, 0.053, 0.045),
        sd_capsule(q, at(0.125, 0.0, 0.013), at(0.205, 0.0, 0.011), 0.05, 0.046),
        sd_capsule(q, at(0.095, 0.004, -0.015), at(0.185, 0.002, -0.012), 0.051, 0.046),
        sd_capsule(q, ELBOW, WRIST, 0.045, 0.031),
        sd_capsule(q, fo(0.04, 0.005), fo(0.105, 0.003), 0.052, 0.046),
    ], 0.022)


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
        sd_ellipsoid(q, (0.004, -0.158, 0.049), (0.046, 0.07, 0.034)),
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
        sd_capsule(p, (0, 0.032, 1.42), (0, -0.004, 1.62), 0.068, 0.06),
    ], 0.02)


def hand_at(d, f, i):
    """手の座標 (指先方向 d、親指側 f、手のひら側 i) → 立体"""
    d, f, i = (np.asarray(v, float)[..., None] for v in (d, f, i))
    return WRIST + HAND * d + THUMB_SIDE * f + PALM * i


# 指ごとの付け根 (親指側の位置, 手首からの長さ)、指の長さ、太さ、曲げ
FINGERS = ((0.0335, 0.084, 0.074, 0.0113, 0.8), (0.0112, 0.092, 0.083, 0.0116, 0.85), (-0.0112, 0.089, 0.077, 0.0112, 0.95), (-0.0325, 0.08, 0.061, 0.0101, 1.05))
THUMB = np.array([(0.014, 0.018, 0.004), (0.048, 0.043, 0.017), (0.076, 0.051, 0.028), (0.102, 0.05, 0.036)])


def hand_local(p):
    """立体 → 手の座標 (指先方向, 親指側, 手のひら側)。右手で測る"""
    return (half(p) - WRIST) @ np.stack([HAND, THUMB_SIDE, PALM], 1)


def finger_joints():
    """指ごとの関節の位置 (手の座標) と太さ。付け根から指先へ軽く曲げ、少し開く"""
    out = []
    for f, k, l, r, c in FINGERS:
        a, ang, J = np.array([k, f, -0.0045]), 0.24 * c, []
        J.append(a)
        for m in (0.5, 0.34, 0.23):
            a = a + np.array([math.cos(ang), f * 1.5, math.sin(ang)]) * l * m * 1.08
            J.append(a)
            ang += 0.36 * c
        out.append((np.array(J), r))
    return out


JOINTS = finger_joints()


def bones():
    """手を作る棒: (始点, 終点, 太さ 2 つ, 手のひらの向き)"""
    out = [[(np.array([0.006, f * 0.6, 0.0]), J[0] + [0, 0, 0.0025], 0.0185, 0.0148, np.array([0, 0, 1.0])) for (f, *_), (J, _) in zip(FINGERS, JOINTS)]]
    for J, r in JOINTS:
        seg = []
        for i, (a, b) in enumerate(zip(J, J[1:])):
            d = norm(b - a)
            seg.append((a, b, r - 0.0007 * i, r - 0.0007 * (i + 1), norm(np.array([-d[2], 0, d[0]]))))
        out.append(seg)
    out.append([(a, b, ra, rb, norm(np.array([0, -0.6, 0.8]))) for a, b, ra, rb in zip(THUMB, THUMB[1:], (0.0185, 0.0148, 0.0131), (0.0152, 0.0133, 0.0114))])
    return out


BONES = bones()


def hand(p):
    """力を抜いて下ろした手。手袋の厚みを含む。
    指は 1 本ずつ離し、関節で節を立てる (太い筒を並べるとミトンに見える)"""
    q = hand_local(p)
    d = []
    for g, seg in enumerate(BONES):
        parts = [sd_capsule(q, a, b, ra, rb) for a, b, ra, rb, _ in seg]
        if 0 < g < 5:
            parts += [np.linalg.norm(q - b - [0, 0, -0.0012], axis=1) - rb - 0.0004 for _, b, _, rb, _ in seg[:2]]
        d.append(smin(parts, 0.015 if g == 0 else 0.007 if g == 5 else 0.004))
    fingers = smin(d[1:5], 0.0014)
    e = norm(WRIST - ELBOW)
    cuff = sd_capsule(half(p), WRIST - e * 0.045, WRIST + e * 0.004, 0.0325, 0.031)
    return smin([smin([d[0], fingers], 0.007), d[5], cuff], 0.009)


def on_bone(p):
    """いちばん近い骨での位置。戻り値: 手の座標、指の番号 (0 = 掌、1〜4 = 人差し指〜小指、5 = 親指)、
    付け根からの長さ、親指側への寄り、手のひら側への寄り"""
    q = hand_local(p)
    best = np.full(len(q), 9.0)
    g_, s_, w_, h_ = (np.zeros(len(q)) for _ in range(4))
    for g, seg in enumerate(BONES):
        l = 0.0
        for a, b, ra, rb, n in seg:
            u = norm(b - a)
            k = np.linalg.norm(b - a)
            t = np.clip((q - a) @ u, 0, k)
            v = q - a - t[:, None] * u
            d = np.linalg.norm(v, axis=1) - (ra + (rb - ra) * t / k)
            side = np.cross(u, n)
            side = side * np.sign(side[1])
            m = d < best
            best = np.where(m, d, best)
            for o, x in ((g_, np.full(len(q), g)), (s_, l + (q - a) @ u), (w_, v @ side), (h_, v @ n)):
                o[m] = x[m]
            l += k if g else 0
    return q, g_, s_, w_, h_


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


def grad(fn, P):
    return norm(np.stack([fn(P + v) - fn(P - v) for v in np.eye(3) * 5e-4], 1))


def cap_of(B, mat, body, region, thick, lo, hi, h, soft=0.0012, sunk=0.003):
    """body の表面のうち region < 0 の範囲だけ、厚み thick の別の生地を重ねる。縁は丸める。
    sunk: 裏面を沈める深さ (格子より薄い板は裏が表へ突き抜ける)"""
    fn = lambda p: np.maximum(-smin([thick - body(p), -region(p)], soft), -body(p) - sunk)
    v, f, n = nets(fn, lo, hi, h)
    f = f[(body(v) > -0.002)[f].any(1)]  # 沈めた裏面は見えないので捨てる
    used, f = np.unique(f, return_inverse=True)
    v, f, n = v[used], f.reshape(-1, 3), n[used]
    B.add(mat, v, f, n=n)
    B.add(mat, v * [-1, 1, 1], f[:, ::-1], n=n * [-1, 1, 1])


def under(body, region, depth=0.003):
    """重ねる生地の下になる範囲を沈めた面。格子の粗さの分だけ下地が突き抜けるのを防ぐ"""
    return lambda p: body(p) + np.clip(-region(p) - 0.0015, 0, depth)


KNUCKLE_LINE = 0.059  # 甲のスエードの手首側の縁


def yoke_edge(f):
    """こぶしを覆うスエードの指側の縁。中指と薬指の付け根だけ指へ張り出し、指の股で下がる"""
    tab = lambda c: np.clip((0.0088 - np.abs(f - c)) / 0.0022, 0, 1)
    k = np.clip(tab(0.0118) + tab(-0.0118), 0, 1)
    return 0.0835 - 22 * np.clip(np.abs(f) - 0.02, 0, 1) ** 2 + 0.0195 * k * k * (3 - 2 * k)


def glove_suede(p):
    """スエードを使う範囲 (内側が負): 手のひら、こぶし、指先、人差し指と小指の外側、親指の腹側"""
    q, g, s, w, h = on_bone(p)
    tip = np.array([0, *[np.linalg.norm(np.diff(J, axis=0), axis=1)[:2].sum() - 0.003 for J, _ in JOINTS], 0.058])[g.astype(int)]
    out = np.minimum(0.0015 - h, np.where(g > 0, tip - s, 1))
    out = np.minimum(out, np.maximum(KNUCKLE_LINE - q[:, 0], q[:, 0] - yoke_edge(q[:, 1])))
    out = np.where(g == 1, np.minimum(out, 0.0042 - w), out)
    out = np.where(g == 4, np.minimum(out, 0.0042 + w), out)
    return np.where(g == 5, np.minimum(out, 0.004 + w), out)


def hands_part(B):
    """戦術手袋。手本は Outdoor Research の Ironsight II。甲は縦うねの伸びる編み地、こぶし・指先・手のひらはスエード。
    甲の中ほどに台形の当て、その手首側と中指・薬指に細い六角の樹脂バーが並び、手首をスエードの帯で締める"""
    from surface import Surf, lay
    from zipper import frame, plate

    tip = hand_at(0.21, 0.0, 0.05)
    lo, hi = np.minimum(WRIST, tip) - 0.085, np.maximum(WRIST, tip) + 0.085
    v, f, n = nets(under(hand, glove_suede), lo, hi, 0.003)
    # うねは指に沿って走る。横は骨のまわりの弧の長さで測る
    q, g, s, w, h = on_bone(v)
    uv = np.stack([q[:, 0], np.where(g > 0, np.arctan2(w, -h) * 0.0115 + 0.03 * g, q[:, 1])], 1)
    B.add("ribknit", v, f, uv, n)
    B.add("ribknit", v * [-1, 1, 1], f[:, ::-1], uv, n * [-1, 1, 1])
    cap_of(B, "glove", hand, glove_suede, 0.0011, lo, hi, 0.0026, 0.0006, sunk=0.006)

    def drop(d, f, gap=0.0004):
        """甲の上から手へ降ろした点と法線"""
        P = hand_at(d, f, np.full(len(d), -0.045))
        for _ in range(40):
            P = P + PALM * (np.clip(hand(P) - gap, -0.004, 0.03) * 0.85)[:, None]
        return P, grad(hand, P)

    def sew(P, N):
        for sg in (1, -1):
            B.stitches(P * [sg, 1, 1], N * [sg, 1, 1], pitch=0.0029, dash=0.002, width=0.0006)

    f = np.linspace(-0.037, 0.037, 90)
    for k in (0.0018, 0.004):
        sew(*drop(np.full(90, KNUCKLE_LINE + k), f, 0.0014))
        sew(*drop(yoke_edge(f) - k - 0.0004, f, 0.0014))
    # 甲の面 (横 = 親指側、縦 = 指先側)
    X, Y = np.meshgrid(np.linspace(-0.036, 0.036, 31), np.linspace(-0.004, 0.06, 27), indexing="ij")
    P, _ = drop(Y.ravel(), X.ravel())
    G = P.reshape(31, 27, 3)

    def bar(o, x, nrm, l, w, sg):
        """両端の尖った樹脂のバー。中央に稜線が通る"""
        F = frame(o * [sg, 1, 1], np.asarray(x) * [sg, 1, 1], np.asarray(nrm) * [sg, 1, 1])
        line = np.array([(-l / 2, 0), (-l / 2 + w * 0.8, -w / 2), (l / 2 - w * 0.8, -w / 2), (l / 2, 0), (l / 2 - w * 0.8, w / 2), (-l / 2 + w * 0.8, w / 2)])
        rings = [np.c_[line * k, np.full(6, z)] for k, z in (((1, 1), -0.0012), ((1, 1), 0.0012), ((0.93, 0.5), 0.0027), ((0.88, 0.05), 0.003))]
        # 面ごとに頂点を分け、角を立てる
        for a, b in zip(rings, rings[1:]):
            for i in range(6):
                j = (i + 1) % 6
                t = F(np.array([a[i], a[j], b[j], b[i]]))
                m = np.cross(t[1] - t[0], t[2] - t[0])
                c = F([[0, 0, -0.002]])[0]
                f_ = np.array([[0, 1, 2], [0, 2, 3]])
                B.add("buckle", t, f_ if m @ (t.mean(0) - c) > 0 else f_[:, ::-1])

    for sg in (1, -1):
        S = Surf(G * [sg, 1, 1], np.repeat((-PALM * [sg, 1, 1])[None], 31 * 27, 0).reshape(31, 27, 3))
        # 面の座標は指先側が +t。中央は d = 0.028
        lay(B, S, (0, 0.0165), (0.056, 0.022), 0.0022, 0.0014, mat="glove", r=0.003, edge=0.0008, cutb=(0.01, 0.01, 0.01), flare=-0.004, stitch=(0.0019, 0.0042), sink=0.0004, step=0.004, floor=-0.002)
        for x, l, w in ((-0.0285, 0.026, 0.0046), (-0.0098, 0.0205, 0.0036), (0.0098, 0.0205, 0.0036), (0.0285, 0.026, 0.0046)):
            c, n = S.at(np.array([x, -0.0115]))
            e = S.at(np.array([x, 0.0]))[0]
            bar(c * [sg, 1, 1], (e - c) * [sg, 1, 1], n * [sg, 1, 1], l, w, sg)
        for J, r in JOINTS[1:3]:
            u = norm(J[2] - J[1])
            n = np.array([u[2], 0, -u[0]])
            n = norm(n if n[2] < 0 else -n)
            R = np.stack([HAND, THUMB_SIDE, PALM])
            o = J[1] + (J[2] - J[1]) * 0.2 + n * (r - 0.0001)
            bar(hand_at(*o), u @ R, n @ R, 0.021, 0.004, sg)
        u = norm(THUMB[1] - THUMB[0])
        n = norm(np.array([0.0, 0.75, -0.66]) - u * (np.array([0.0, 0.75, -0.66]) @ u))
        o = push_out(hand_at(*(THUMB[0] * 0.1 + THUMB[1] * 0.9))[None] + (n @ np.stack([HAND, THUMB_SIDE, PALM])) * 0.012, hand, 0)[0]
        bar(o, u @ np.stack([HAND, THUMB_SIDE, PALM]), n @ np.stack([HAND, THUMB_SIDE, PALM]), 0.018, 0.0045, sg)
    # 手のひらの滑り止め: T 字に並ぶ短い線
    row = lambda d, w: [(d, f_) for f_ in np.arange(-w, w + 1e-6, 0.0036)]
    c = np.array([q for d in np.arange(0.06, 0.077, 0.0042) for q in row(d, 0.0288)] + [q for d in np.arange(0.022, 0.058, 0.0042) for q in row(d, 0.0072)])
    dash = np.array([(-0.0013, -0.0004), (0.0013, -0.0004), (0.0013, 0.0004), (-0.0013, 0.0004)])
    q = (c[:, None] + dash).reshape(-1, 2)
    P = hand_at(q[:, 0], q[:, 1], np.full(len(q), 0.05))
    for _ in range(40):
        P = P - PALM * (np.clip(hand(P) - 0.0015, -0.004, 0.03) * 0.85)[:, None]
    n = grad(hand, P)
    t = (np.array([[0, 1, 2], [0, 2, 3]])[None] + np.arange(len(c))[:, None, None] * 4).reshape(-1, 3)
    m = np.cross(P[1] - P[0], P[2] - P[0]) @ n[0] > 0
    B.add("sole", P, t if m else t[:, ::-1], n=n, occlude=False)
    B.add("sole", P * [-1, 1, 1], t[:, ::-1] if m else t, n=n * [-1, 1, 1], occlude=False)
    # 指先の切り替えの縫い目
    for J, r in JOINTS:
        a = np.radians(np.linspace(-80, 80, 14))
        u = norm(J[3] - J[2])
        n = norm(np.array([u[2], 0, -u[0]]))
        n = n if n[2] < 0 else -n
        side = np.cross(u, n)
        for k in (0.0005, 0.0024):
            c = J[2] + u * k
            q = c + (np.outer(np.cos(a), n) + np.outer(np.sin(a), side)) * (r + 0.002)
            P = push_out(hand_at(q[:, 0], q[:, 1], q[:, 2]), hand, 0.0014)
            sew(P, grad(hand, P))
    # 手首の帯
    e = norm(WRIST - ELBOW)
    back, side = norm(-PALM - e * (-PALM @ e)), norm(THUMB_SIDE - e * (THUMB_SIDE @ e))
    a = np.radians(np.linspace(-172, 172, 57))
    G = np.empty((57, 7, 3))
    out = np.outer(np.cos(a), back) + np.outer(np.sin(a), side)
    for j, t in enumerate(np.linspace(-0.018, 0.012, 7)):
        G[:, j] = push_out(WRIST + e * t + out * 0.022, hand, 0.0004)
    for sg in (1, -1):
        S = Surf(G * [sg, 1, 1], np.repeat(out[:, None], 7, 1) * [sg, 1, 1])
        lay(B, S, (0, -0.001), (S.w * 0.97, 0.03), 0.0018, mat="ribknit", r=0.003, edge=0.0008, step=0.006)
        lay(B, S.lift(0.0017), (0.004, 0), (0.096, 0.0235), 0.0024, 0.0003, mat="glove", r=0.005, edge=0.0009, stitch=(0.002, 0.0042), sink=0.0004, step=0.005)


# ---- 編み上げ靴 ----
SOLE_C = np.array([0.002, -0.07])


def toe_cap(q):
    """つま先の補強の後ろの縁 (足の座標、内側が負)"""
    return q[:, 1] + 0.142 + 5.0 * (q[:, 0] - 0.002) ** 2


def heel_cap(q):
    return 0.03 - q[:, 1] + np.clip(q[:, 2] - 0.05, 0, 1) * 0.32


def rand(q):
    """靴底のすぐ上を一周する泥よけ"""
    return q[:, 2] - 0.05


def boots_part(B):
    from props import tube

    lo, hi = (0.05, -0.27, 0.0), (0.36, 0.14, 0.31)
    # スエードの補強はつま先・踵・泥よけが 1 枚に続く
    region = lambda p: (lambda q: np.min([toe_cap(q), heel_cap(q), rand(q)], 0))(foot_local(half(p)))
    add_nets(B, "nylon", under(boot, region), lo, hi, 0.006, mirror=True)
    cap_of(B, "leather", boot, region, 0.0019, lo, hi, 0.0036, 0.0012, sunk=0.009)
    boot_panels(B)
    boot_sole(B)
    for sg in (1, -1):
        # 靴ひも。甲を横切って左右に渡す
        for k, yy in enumerate(np.linspace(-0.112, -0.052, 5)):
            x = np.linspace(-0.023, 0.023, 9)
            for tilt in (0.006, -0.006):
                P = foot_world(np.stack([x, yy + x / 0.023 * tilt, np.full(9, 0.16)], 1))
                for _ in range(30):  # 甲の上へ真下に降ろす
                    P[:, 2] -= np.clip(boot(P) - 0.0022, -0.004, 0.02) * 0.9
                tube(B, "webbing", P * [sg, 1, 1], 0.0019, 6)


def boot_sole(B):
    """靴底。胴の輪郭に沿う中底と、側面まで溝の回り込んだ外底の 2 層"""
    n = 420
    a = np.linspace(0, 2 * np.pi, n + 1)[:-1]
    d = np.stack([np.sin(a), -np.cos(a)], 1)
    r = np.full(n, 0.2)
    for _ in range(60):
        r -= boot(foot_world(np.c_[SOLE_C + d * r[:, None], np.full(n, 0.038)])) * 0.7
    for _ in range(12):
        r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4
    L = SOLE_C + d * r[:, None]
    o = norm(np.roll(L, -1, 0) - np.roll(L, 1, 0))
    o = np.stack([o[:, 1], -o[:, 0]], 1)
    o *= np.sign((o * d).sum())
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([L, L[:1]]), axis=0), axis=1))]
    lugs = round(s[-1] / 0.0155)
    lug = np.clip(np.sin(s[:-1] / s[-1] * lugs * 2 * np.pi) * 3 + 1.4, 0, 1)
    # つま先と踵の反り。踵とその前は一段離れる
    y = L[:, 1]
    spring = 0.013 * np.clip((-y - 0.15) / 0.08, 0, 1) ** 2 + 0.003 * np.clip((y - 0.06) / 0.03, 0, 1)
    arch = 0.006 * np.exp(-(((y + 0.02) / 0.022) ** 2))
    up = lambda q, z, i: np.c_[q - o * np.reshape(i, (-1, 1)), np.full(n, z) + spring]
    mid = [(0.036, 0.004), (0.0358, -0.0012), (0.034, -0.0026), (0.027, -0.0032), (0.0255, -0.0018), (0.024, -0.0032), (0.0165, -0.0038), (0.0145, -0.002)]
    out = [(0.0158, 0.002), (0.0156, -0.0045), (0.0145, -0.0056)]
    M = np.stack([up(L, z, i) for z, i in mid], 1)
    bite = (1 - lug) * 0.0028
    O = [up(L, z, i) for z, i in out] + [up(L, 0.0122, -0.0056 + bite * k) for k in (0, 1)]
    for z, i in ((0.0012, -0.0048), (0.0, -0.0036), (0.0, 0.02)):
        P = up(L, z, i + bite)
        P[:, 2] += arch + (1 - lug) * 0.0035 * (z < 0.001)
        O.append(P)
    O = np.stack(O, 1)
    for sg in (1, -1):
        w = foot_world(np.c_[o, np.zeros(n)] * 1.0, sg) - foot_world(np.zeros((1, 3)), sg)
        for mat, G in (("rubber", M), ("sole", O)):
            B.grid(mat, foot_world(G, sg), close_u=True, like=np.repeat(w[:, None], G.shape[1], 1))


def boot_panels(B):
    """ひも穴の付いた甲の羽根と、補強の縁の縫い目"""
    from surface import Surf, lay
    from zipper import frame, plate

    one = lambda q: boot(foot_world(q))  # 片足の座標で測る
    y = np.linspace(-0.138, -0.03, 18)
    ang = np.radians(np.linspace(-80, 80, 33))
    G = np.empty((33, len(y), 3))
    for j, v in enumerate(y):
        d = np.stack([np.sin(ang), np.zeros(33), np.cos(ang)], 1)
        p = np.array([0.0, v, 0.05]) + d * 0.14
        for _ in range(40):
            p = p - d * (one(p) * 0.9)[:, None]
        G[:, j] = p
    c = G - np.stack([np.zeros(len(y)), y, np.full(len(y), 0.04)], 1)
    for sg in (1, -1):
        S = Surf(foot_world(G, sg), foot_world(G + norm(c) * 0.01, sg) - foot_world(G, sg))
        kw = dict(mat="leather", edge=0.0008, floor=-0.002, sink=0.0004)
        for x in (-0.036, 0.036):
            lay(B, S, (x, 0.004), (0.03, S.h * 0.94), 0.0024, r=0.008, stitch=(0.003, 0.0055), **kw)
            for t in np.linspace(-0.03, 0.04, 5):
                p, n = S.at(np.array([x * 0.74, t + 0.004]))
                ring = 0.0036 * np.stack([np.cos(np.linspace(0, 2 * np.pi, 13)[:-1]), np.sin(np.linspace(0, 2 * np.pi, 13)[:-1])], 1)
                plate(B, "hardware", frame(p + n * 0.002, [0, 1, 0], n), ring, [(0, 0), (0, 0.0014), (0.0009, 0.002)])
        # 補強の縁。つま先は上から、踵と泥よけは横から当てる
        skin = lambda P: push_out(P, boot, 0.0022)
        x = np.linspace(-0.05, 0.05, 60)
        toe = lambda k: np.c_[x, -0.142 - k - 5.0 * (x - 0.002) ** 2, np.full(60, 0.13)]
        yy = np.linspace(-0.14, 0.05, 70)
        for k in (0.003, 0.006):
            P = foot_world(toe(k))
            for _ in range(40):
                P[:, 2] -= np.clip(boot(P) - 0.002, -0.004, 0.02) * 0.8
            q = foot_local(P)
            m = q[:, 2] > 0.05
            lines = [P[m]]
            for s_ in (1, -1):
                P = foot_world(np.c_[np.full(70, 0.09 * s_), yy, np.full(70, 0.05 - k)])
                dx = foot_world(np.array([[-1.0 * s_, 0, 0]])) - foot_world(np.zeros((1, 3)))
                for _ in range(50):
                    P = P + dx * (np.clip(boot(P) - 0.002, -0.004, 0.03) * 0.8)[:, None]
                q = foot_local(P)
                lines.append(P[(toe_cap(q) > 0) & (heel_cap(q) > 0)])
            for P in lines:
                if len(P) > 6:
                    N = grad(boot, P)
                    B.stitches(P * [sg, 1, 1], N * [sg, 1, 1], pitch=0.0036, dash=0.0025)

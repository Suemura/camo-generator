"""コンバットシャツとパンツに縫い付くもの: ポケット、面ファスナー、肘と膝の当て物。

手本は Crye Precision の G3。腕のポケットは前下がりの斜め付けで、面ファスナーは縦 2 本に分かれてフタをまたぐ。
フタは引っ掛かりを避けて角を斜めに落とす。膝当ては半硬質の樹脂で、上の小窓・3 本の溝・下の大きな四角が目印。
"""
import math

import numpy as np
from figure import ELBOW, ELBOW_OUT, KNEE, SHOULDER
from lib import *
from surface import Surf, around, lay, smooth_grid, velcro
from uniform import SLEEVE_L, leg_axis, sleeve_frame


def flap_pocket(B, S, c, size, flap, cut, puff, shift, rot=0.0, pleat=None, base=0.0035, floor=-0.006):
    """箱ひだのポケットとフタ。cut: フタの下の角を落とす (左, 右, 高さ)、pleat: 中央の折り山の幅"""
    w, h = size
    sh = np.asarray(shift, float)
    p = lay(B, S, c, size, base, puff, r=0.007, edge=0.0024, shift=sh, rot=rot, stitch=(0.0028, 0.0085), sink=0.0009, wrinkle=0.0016, floor=floor, step=0.0075, open_top=True)
    if pleat:
        # 折り山は同じ生地の続きなので柄もつなげる
        p2 = lay(B, p, (0, -h * 0.06), (pleat, h * 0.86), 0.0016, 0.0012, r=0.001, edge=0.0008, shift=sh + c, wrinkle=0.0006, step=0.0085)
        for x in (-pleat / 2 + 0.0022, pleat / 2 - 0.0022):
            P, N = p2.at(np.stack([np.full(12, x), np.linspace(-h * 0.42, -h * 0.3, 12)], 1))
            B.stitches(P + N * 0.0003, N)
    fw, fh = flap
    f = lay(B, p, (0, h / 2 - fh / 2 + 0.006), flap, 0.0032, 0.0012, r=0.0035, edge=0.0014, cutb=cut, shift=sh + [0.37, 0.61], stitch=(0.0025, 0.0085), sink=0.0008, wrinkle=0.0008, floor=-0.003, step=0.0075)
    # 上辺の押さえ縫い (フタはここだけで身頃に付く)
    return p, f


def trousers(B, pants):
    rad = math.radians
    for sx in (1, -1):
        tree = pants.tree(("FR", "BR") if sx > 0 else ("FL", "BL"))  # 反対の脚に当てない
        axis = lambda z: leg_axis(z, sx)
        side = 0 if sx > 0 else 180
        back = sx  # 脇の面では、後ろ向きが +s (右脚) / −s (左脚)
        corner = lambda k, h: (k, 0.006, h) if back < 0 else (0.006, k, h)
        S = around(tree, axis, rad(side - 78), rad(side + 78), 0.56, 0.9, smooth=16)
        # 脇の大きなポケット。後ろ側の縁はまちが入って厚い
        c = np.array([back * 0.022, -0.012])
        lay(B, S, c + [back * 0.006, -0.002], (0.188, 0.212), 0.005, 0.004, r=0.008, edge=0.003, shift=(0.2, 0.9), floor=-0.007)
        flap_pocket(B, S.lift(0.004), c, (0.184, 0.21), (0.192, 0.07), corner(0.034, 0.03), 0.013, (0.6 + sx * 0.4, 0.5), pleat=0.07, base=0.004)
        # 前腿のポケット
        S = around(tree, axis, rad(-90 - 74), rad(-90 + 74), 0.6, 0.88, smooth=16)
        out = lambda k, h: (0.005, k, h) if sx > 0 else (k, 0.005, h)
        flap_pocket(B, S, (sx * 0.004, 0.012), (0.132, 0.15), (0.14, 0.056), out(0.024, 0.026), 0.008, (1.3 + sx * 0.3, 0.2), rot=-sx * 0.1, pleat=0.05)
        knee(B, tree, axis, sx)
        # すねの外側のポケットと、裾を絞る留め帯
        S = around(tree, axis, rad(side - 70), rad(side + 70), 0.19, 0.43, smooth=20)
        flap_pocket(B, S, (back * 0.008, 0.012), (0.118, 0.14), (0.125, 0.05), corner(0.022, 0.022), 0.007, (0.4 + sx * 0.2, 1.4), rot=-back * 0.05, pleat=0.04)
        S = around(tree, axis, rad(side - 80), rad(side + 80), 0.07, 0.15, smooth=24).lift(0.002)
        velcro(B, S, (-back * 0.028, 0.004), (0.095, 0.034), floor=-0.006)
        lay(B, S.lift(0.0022), (back * 0.018, 0.004), (0.082, 0.04), 0.0028, 0.0005, r=0.004, edge=0.0012, cutb=(0.004, 0.004, 0.004), shift=(0.9, 0.7), stitch=(0.0026,), sink=0.0006, floor=-0.007)


def knee(B, tree, axis, sx):
    rad = math.radians
    S = around(tree, axis, rad(-90 - 78), rad(-90 + 78), KNEE[2] - 0.15, KNEE[2] + 0.15, smooth=26)
    # 当て物を入れる袋。膝の曲がりに沿って立体に縫われている
    lay(B, S, (0, -0.008), (0.172, 0.238), 0.0026, 0.007, r=0.022, edge=0.0014, flare=0.008, shift=(0.2 + sx * 0.5, 1.5), stitch=(0.003, 0.0095), sink=0.0009, wrinkle=0.0009, floor=-0.008, step=0.0075)
    H = 0.17

    def rib(q):
        """樹脂の型の凹凸"""
        x, y = q[..., 0], q[..., 1]

        def frame_(cy, w, h, fl, r):
            """角丸の台形までの距離 (内側が負)"""
            hw = w / 2 - fl * np.clip((y - cy + h / 2) / h, 0, 1)
            a, b = np.abs(x) - hw + r, np.abs(y - cy) - h / 2 + r
            return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r

        out = np.zeros(np.shape(x))
        for d, up in ((frame_(-0.0365, 0.088, 0.07, 0.005, 0.01), 0.0016), (frame_(0.0585, 0.055, 0.024, 0.006, 0.006), 0.0012)):
            out += up * np.clip(-d / 0.002, 0, 1) - 0.0026 * np.exp(-((d / 0.0017) ** 2))
        for y0 in (0.0095, 0.0205, 0.0315):  # 膝を曲げたときに折れる溝
            out -= 0.0026 * np.exp(-(((y - y0) / 0.002) ** 2)) * np.clip((0.062 - np.abs(x)) / 0.01, 0, 1)
        return out

    # 布のしわを拾わないよう、袋ではなく膝の面に直接載せる
    lay(B, S.lift(0.007), (0, 0.004), (0.13, H), 0.0085, 0.011, mat="rubber", r=0.026, edge=0.005, flare=0.019, floor=-0.008, step=0.0026, relief=rib)
    # 脇で締める留め帯
    lay(B, S.lift(0.002), (sx * 0.108, -0.012), (0.05, 0.036), 0.0028, r=0.004, edge=0.0012, shift=(0.5, 0.3), stitch=(0.0026,), sink=0.0005, floor=-0.007)


def sleeves(B, shirt):
    arm = np.linalg.norm(ELBOW - SHOULDER) + 0.25
    at_t = lambda t: (arm - 0.092 - t) * (SLEEVE_L + 0.17) / (arm - 0.016)  # 肩先からの距離 → 型紙の高さ
    _, o, f = sleeve_frame([0.2])
    turn = math.atan2(ELBOW_OUT @ f[0], ELBOW_OUT @ o[0]) / (math.pi * 0.96)  # 肘の向き (型紙の半幅に対する割合)
    for sx, n in ((1, "SR"), (-1, "SL")):
        pan = shirt.pan[n]

        def surf(cx, cy, w, h, it=10):
            a, b = 25, 29
            X, Y = np.meshgrid(np.linspace(-w / 2, w / 2, a) + cx, np.linspace(-h / 2, h / 2, b) + cy, indexing="ij")
            P, N = pan.at(np.stack([X, Y], -1).reshape(-1, 2))
            return Surf(smooth_grid(P.reshape(a, b, 3), it, keep_u=False), N.reshape(a, b, 3))

        # 上腕のポケット (型紙の +x が前)。二重の袋で、フタは下の前角を大きく落とす
        S = surf(0.004, at_t(0.142), 0.2, 0.235, 16)
        tilt = -0.2
        lay(B, S, (-0.004, -0.004), (0.148, 0.176), 0.0035, 0.004, r=0.004, edge=0.0016, shift=(0.1, 0.8), rot=tilt, stitch=(0.0028,), sink=0.0006, floor=-0.006)
        p, fl = flap_pocket(B, S.lift(0.003), (0, 0), (0.142, 0.172), (0.15, 0.062), (0.006, 0.026, 0.026), 0.006, (0.5 + 0.3 * sx, 0.35), rot=tilt, floor=-0.004)
        for x in (-0.031, 0.026):
            velcro(B, fl, (x, 0.0), (0.038, 0.046))
            velcro(B, p, (x, -0.036), (0.038, 0.078))
        # ペン差し
        lay(B, S.lift(0.002), (0.0835, -0.03), (0.021, 0.115), 0.0028, 0.003, r=0.003, edge=0.0014, shift=(0.4, 0.2), rot=tilt, stitch=(0.0022,), sink=0.0004, floor=-0.006)
        # 肘: 当て物の入る袋。前腕の中ほどまで続く
        y = at_t(0.31)
        S = surf(turn * 0.18, y, 0.17, 0.27, 12)
        lay(B, S, (0, 0), (0.134, 0.225), 0.0028, 0.007, r=0.034, edge=0.0014, flare=-0.006, shift=(0.9 - 0.4 * sx, 0.6), stitch=(0.003, 0.0095), sink=0.0008, wrinkle=0.0008, floor=-0.005)
        # 袖口: 面ファスナーで絞る留め帯
        S = surf(0.012, 0.026, 0.15, 0.052, 6)
        velcro(B, S, (-0.026, 0), (0.07, 0.032), floor=-0.004)
        lay(B, S.lift(0.002), (0.024, 0), (0.07, 0.036), 0.0026, 0.0004, r=0.004, edge=0.0012, cutb=(0.005, 0.005, 0.005), shift=(0.3, 0.9), stitch=(0.0026,), sink=0.0005, floor=-0.005)

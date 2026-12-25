"""BDU 型ジャケット。型紙を裁つ → 仮想ボディの上で縫い合わせる → 布シミュレーションでしわを出す。

ポケット・前立て・縫い目はシミュレーション後に型紙座標で指定して載せる。
"""
import math

import numpy as np
from lib import *

STEP = 0.0105  # 型紙のメッシュ間隔。細かくするとしわは増えるが配信容量も増える
L, HW = 0.72, 0.295  # 着丈、前後身頃の半幅 (胸囲 1.18m)
NECK, SH = 0.082, (0.232, 0.685)  # 襟ぐり半幅、肩先
ARMPIT = 0.455
SLEEVE_L, CUFF = 0.47, 0.145  # 袖下丈、袖口の半幅
ARM_DEG = 33  # 腕の開き (鉛直から)
SHOULDER = np.array([0.185, 0.01, 0.615])


def body(p):
    """衣服の下の仮想ボディ (配信しない)。胴は楕円体、腕と首はカプセルを滑らかにつなぐ"""
    ds = [
        sd_ellipsoid(p, (0, 0.0, -0.05), (0.175, 0.125, 0.2)),
        sd_ellipsoid(p, (0, 0.0, 0.2), (0.155, 0.112, 0.28)),
        sd_ellipsoid(p, (0, 0.004, 0.44), (0.178, 0.122, 0.2)),
    ]
    q = p * [1, 1, 1]
    q[:, 0] = np.abs(q[:, 0])
    d, d2 = arm_dirs(1)
    elbow = SHOULDER + d * 0.29
    ds += [
        sd_capsule(q, (0.045, 0.015, 0.665), SHOULDER + [-0.02, 0, 0.002], 0.052, 0.05),
        sd_capsule(q, SHOULDER, elbow, 0.05, 0.043),
        sd_capsule(q, elbow, elbow + d2 * 0.34, 0.043, 0.031),
        sd_capsule(p, (0, 0.012, 0.6), (0, 0.0, 0.8), 0.062, 0.056),
    ]
    return smin(ds, 0.035)


def arm_dirs(s):
    r = math.radians(ARM_DEG)
    d = np.array([s * math.sin(r), 0, -math.cos(r)])
    d2 = d + [0, -0.32, 0]  # 肘を軽く曲げて袖に自然なしわを作る
    return d, d2 / np.linalg.norm(d2)


def seam_n(l):
    return max(2, round(l / STEP))


def patterns():
    """型紙。辺の向きは反時計回り。縫う相手とは同じ分割数にそろえる"""
    hem_n = seam_n(HW)
    nk, sh, ap = np.array([NECK, 0.725]), np.array(SH), np.array([HW, ARMPIT])
    side = resample([(HW + 0.005, 0), (HW, ARMPIT)], seam_n(ARMPIT))
    arm_f = bezier(ap, (HW - 0.075, ARMPIT + 0.012), (0.205, 0.55), sh)
    arm_b = bezier(ap, (HW - 0.055, ARMPIT + 0.012), (0.222, 0.55), sh)
    n_arm = seam_n(length(arm_f))
    n_sh = seam_n(np.linalg.norm(nk - sh))
    neck_f = bezier(nk, (NECK - 0.004, 0.66), (0.05, 0.635), (0, 0.633))
    neck_b = bezier(nk, (NECK - 0.02, 0.708), (0.04, 0.703), (0, 0.702))
    n_nf, n_nb = seam_n(length(neck_f)), seam_n(length(neck_b))
    n_cf = seam_n(0.633)
    R = [  # 右半身 (x>0) の前身頃
        resample([(0, 0), (HW + 0.005, 0)], hem_n), side, resample(arm_f, n_arm),
        resample([sh, nk], n_sh), resample(neck_f, n_nf), resample([(0, 0.633), (0, 0)], n_cf),
    ]
    M = lambda e: [np.asarray(x)[::-1] * [-1, 1] for x in reversed(e)]
    bk = [
        resample([(0, 0), (HW + 0.005, 0)], hem_n), side, resample(arm_b, n_arm), resample([sh, nk], n_sh), resample(neck_b, n_nb),
    ]
    bl = M(bk)  # 左: neck, shoulder, arm, side, hem
    back = bk + bl[:4] + [bl[4]]
    # 袖山は袖ぐりの長さに合うよう高さを解く
    bi, target = 0.235, length(arm_f) + length(arm_b)
    lo, hi = 0.02, 0.25
    cap = lambda h: np.vstack([
        bezier((bi, SLEEVE_L), (bi - 0.09, SLEEVE_L + 0.01), (0.085, SLEEVE_L + h), (0, SLEEVE_L + h)),
        bezier((0, SLEEVE_L + h), (-0.085, SLEEVE_L + h), (-bi + 0.09, SLEEVE_L + 0.01), (-bi, SLEEVE_L))[1:],
    ])
    for _ in range(40):
        h = (lo + hi) / 2
        lo, hi = (h, hi) if length(cap(h)) < target * 1.02 else (lo, h)
    c = cap(h)
    n_un, n_cu = seam_n(SLEEVE_L), seam_n(CUFF * 2)
    sl = [
        resample([(-CUFF, 0), (CUFF, 0)], n_cu), resample([(CUFF, 0), (bi, SLEEVE_L)], n_un),
        resample(c, 2 * n_arm), resample([(-bi, SLEEVE_L), (-CUFF, 0)], n_un),
    ]
    print(f"袖山 {h * 1000:.0f}mm 袖ぐり {target * 1000:.0f}mm")
    return {"FR": R, "FL": M(R), "B": back, "SR": sl, "SL": sl}, h


def jacket(out):
    pats, cap_h = patterns()
    V0, V2, F, off, rng, E = [], [], [], 0, {}, {}
    for k, edges in pats.items():
        uv, f, ix = triangulate(edges, STEP)
        x, y = uv[:, 0], uv[:, 1]
        z = y - 0.06
        if k[0] in "FB":
            # 胴を楕円に巻く
            a = x / HW * (math.pi / 2)
            top = np.clip((y - ARMPIT) / (L - ARMPIT), 0, 1)
            rx, ry = 0.225, 0.185 - 0.115 * top
            px, py = rx * np.sin(a), -ry * np.cos(a)
            # 肩より上は型紙の x をそのまま使い、肩の高さで前後を寄せる
            px = px * (1 - top) + x * 1.0 * top
            if k == "B":
                py = -py
            p = np.stack([px, py + 0.005, z + 0.09 * top], 1)
            if k == "B":
                f = f[:, ::-1]
        else:
            s = 1 if k == "SR" else -1
            d = np.array([s * math.sin(math.radians(ARM_DEG)), 0, -math.cos(math.radians(ARM_DEG))])
            side = np.array([-d[2] * s, 0, d[0] * s])  # 腕の外側
            t = (SLEEVE_L + cap_h - y)
            half = CUFF + (0.235 - CUFF) * np.clip(y / SLEEVE_L, 0, 1)
            a = np.clip(x / half, -1, 1) * math.pi * 0.96
            r = half / math.pi * 1.12
            cen = SHOULDER * [s, 1, 1] + d * 0.02 + np.outer(t, d)
            cen[:, 1] -= 0.32 * np.clip(t - 0.29, 0, None)
            p = cen + np.outer(np.cos(a) * r, side) + np.outer(-np.sin(a) * r, [0, 1, 0])
            if s > 0:
                f = f[:, ::-1]
        V0.append(p)
        V2.append(np.c_[uv, np.zeros(len(uv))] + [len(V2) * 2, 0, 0])
        F.append(f + off)
        rng[k] = (off, off + len(uv), uv, f)
        E[k] = [np.array(i) + off for i in ix]
        off += len(uv)
    V0, V2, F = np.vstack(V0), np.vstack(V2), np.vstack(F)
    # 縫い合わせ: (辺A, 辺B の逆順)
    fr, fl, bk = E["FR"], E["FL"], E["B"]
    # FL = 鏡像なので辺の並びは [前中心, 襟ぐり, 肩, 袖ぐり, 脇, 裾]
    n_arm = len(fr[2]) - 1
    seams = {
        "cf": (fr[5], fl[0][::-1]), "sideR": (fr[1], bk[1]), "shR": (fr[3], bk[3]),
        "sideL": (fl[4], bk[8]), "shL": (fl[2], bk[6]),
    }
    for s, side_e, cap_e, un in (("R", "SR", None, None), ("L", "SL", None, None)):
        e = E[side_e]
        cap = e[2]  # +x (前側/後側) → 頂点 → -x
        seams["un" + s] = (e[1], e[3][::-1])
        front = fr[2] if s == "R" else fl[3][::-1]  # 脇 → 肩
        backa = bk[2] if s == "R" else bk[7][::-1]
        # sin(a) の向きから +x 側が体の前 (y<0)
        seams["armF" + s] = (cap[: n_arm + 1], front)
        seams["armB" + s] = (cap[n_arm:][::-1], backa)
    sew = {tuple(sorted((int(a), int(c)))) for A, C in seams.values() for a, c in zip(A, C)}
    for n, (A, C) in seams.items():
        assert len(A) == len(C), n
        print(n, len(A), "初期間隔 mm", round(float(np.linalg.norm(V0[A] - V0[C], axis=1).mean() * 1000)))
    w = weld(len(V0), sew)
    cons = constraints(V2, F, w)
    cnt = np.bincount(w)
    X = np.stack([np.bincount(w, V0[:, k]) / cnt for k in range(3)], 1)
    fld = Field(body, (-0.6, -0.3, -0.2), (0.6, 0.3, 0.85))
    X = simulate(X, cons, [(80, 0.0, 0.8)], field=fld)  # 無重力で縫い目を落ち着かせる
    X = simulate(X, cons, [(500, 5.0, 0.99), (100, 5.0, 0.93)], field=fld, dt=1 / 320, iters=9, bend=4e-7, squash=0.6)
    finish(out, X, w, V2, F, rng, E, seams)


def finish(out, X, w, V2, F, rng, E, seams):
    WF = w[F]
    X = laplacian_smooth(X, WF, 2, 0.4)
    n = vertex_normals(X, WF)
    # 縫い目はわずかに沈む
    for k, (A, _) in seams.items():
        if k != "cf":
            X[np.unique(w[A])] -= n[np.unique(w[A])] * 0.0016
    n = vertex_normals(X, WF)
    P, N = X[w], n[w]
    B = Build()
    for k, (o, e, _, _) in rng.items():  # 面の向きの検査: 体から外を向いているか
        out_dir = body(P[o:e] + N[o:e] * 0.01) - body(P[o:e])
        assert (out_dir > 0).mean() > 0.95, f"{k} の面が裏返っている"
    pan = {}
    for i, (k, (o, e, uv, f)) in enumerate(rng.items()):
        pan[k] = Panel(uv, f, P[o:e], N[o:e])
        B.add("camo", P[o:e], f, uv + SHIFT[i], N[o:e])

    def front(q):
        q = np.asarray(q, float)
        r = q[:, 0] >= 0
        Q, M = np.zeros((len(q), 3)), np.zeros((len(q), 3))
        for m, k in ((r, "FR"), (~r, "FL")):
            if m.any():
                Q[m], M[m] = pan[k].at(q[m])
        return Q, M

    def patch(at, corners, shift, nu=14, nv=14, base=0.002, puff=0.0, stitch=(0.0025, 0.0075), smooth=0, open_top=False, over=None):
        """型紙上の四辺形 (左下, 右下, 右上, 左上) に当て布を載せる。
        over: 下にあるポケットの高さ (型紙座標 → 高さ)。フタは上辺だけ身頃に縫い付き、残りはポケットの膨らみに乗る。
        戻り値: この当て布の高さを引く関数"""
        c = np.array(corners, float)
        u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing="ij")
        W = lambda u, v: ((1 - u) * (1 - v))[..., None] * c[0] + (u * (1 - v))[..., None] * c[1] + (u * v)[..., None] * c[2] + ((1 - u) * v)[..., None] * c[3]
        q = W(u, v)
        S, M = (a.reshape(nu, nv, 3) for a in at(q.reshape(-1, 2)))
        for _ in range(smooth):  # 当て布は張りがあるので下の細かいしわを拾いすぎない
            for A in (S, M):
                A[1:-1, 1:-1] = A[1:-1, 1:-1] * 0.4 + 0.15 * (A[2:, 1:-1] + A[:-2, 1:-1] + A[1:-1, 2:] + A[1:-1, :-2])

        def height(u, v, q):
            h = base + puff * (np.sin(np.pi * u) * np.sin(np.pi * v)) ** 0.6 * (1.15 - 0.45 * v)
            return h if over is None else h + over(q.reshape(-1, 2)).reshape(np.shape(u)) * np.clip((1 - v) / 0.3, 0, 1) ** 0.7

        h = height(u, v, q)
        # 縁の厚み: 表 → 角の丸み → 下の布。UV も縁の外へ同じ長さだけ延ばす (縁の値のままだと柄が筋状に伸びる)
        under = np.zeros((nu, nv)) if over is None else np.maximum(h - base - 0.001, 0)
        e3, e2 = np.zeros((nu, nv, 3)), np.zeros((nu, nv, 2))
        for A, E_ in ((S, e3), (q, e2)):
            unit = lambda d: d / np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-9)
            E_[0] += unit(A[0] - A[1])
            E_[-1] += unit(A[-1] - A[-2])
            E_[:, 0] += unit(A[:, 0] - A[:, 1])
            E_[:, -1] += unit(A[:, -1] - A[:, -2])
        r = np.minimum(0.0008, (h - under) * 0.4)
        ring = [
            (S + M * h[..., None], np.zeros((nu, nv))),
            (S + e3 * (r * 0.7)[..., None] + M * (h - r * 0.3)[..., None], r * 0.8),
            (S + e3 * r[..., None] + M * (h - r)[..., None], r * 1.6),
            (S + e3 * r[..., None] + M * (under - 0.0015)[..., None], r * 0.6 + h - under + 0.0015),
        ]
        m = len(ring) - 1
        T, U = np.zeros((nu + 2 * m, nv + 2 * m, 3)), np.zeros((nu + 2 * m, nv + 2 * m, 2))
        for k in range(m, -1, -1):
            iu, iv = (np.clip(np.arange(-k, n_ + k), 0, n_ - 1) for n_ in (nu, nv))
            w_ = slice(m - k, m + nu + k), slice(m - k, m + nv + k)
            T[w_], U[w_] = ring[k][0][np.ix_(iu, iv)], (q + e2 * ring[k][1][..., None] + shift)[np.ix_(iu, iv)]
        B.grid("camo", T, U, like=np.pad(M, ((m, m), (m, m), (0, 0)), mode="edge"))
        size = [np.linalg.norm(c[1] - c[0]), np.linalg.norm(c[3] - c[0])]
        for ins in stitch:
            a, b = ins / size[0], ins / size[1]
            path = [(a, 1 - b), (a, b), (1 - a, b), (1 - a, 1 - b)]
            path = path if open_top else path + [path[0]]
            uv = np.vstack([np.linspace(p, r, 24) for p, r in zip(path, path[1:])])
            # 縫い目は当て布と同じ (しわをならした) 面に載せる
            hh = height(uv[:, 0], uv[:, 1], W(uv[:, 0], uv[:, 1]))
            Q, M2 = (bilinear(A, uv) for A in (S, M))
            B.stitches(Q + M2 * (hh + 0.0002)[:, None], M2)

        def lookup(p):
            """型紙座標 → 四辺形の (u, v) → 高さ。外側は縁の高さ"""
            w = np.full((len(p), 2), 0.5)
            for _ in range(8):
                x, y = w[:, :1], w[:, 1:]
                du = (1 - y) * (c[1] - c[0]) + y * (c[2] - c[3])
                dv = (1 - x) * (c[3] - c[0]) + x * (c[2] - c[1])
                w += np.linalg.solve(np.stack([du, dv], -1), (p - W(w[:, 0], w[:, 1]))[..., None])[..., 0]
            w = np.clip(w, 0, 1)
            return height(w[:, 0], w[:, 1], p)

        return lookup

    # 前立て (隠しボタン)
    patch(front, [(-0.02, 0.004), (0.02, 0.004), (0.02, 0.63), (-0.02, 0.63)], (0.3, 0.1), 7, 70, 0.0026, 0, stitch=(0.003,), smooth=2)
    # ポケット 4 つ。BDU の胸ポケットは外側へ下がる斜め付け
    for s in (1, -1):
        m = lambda pts: [(x * s, y) for x, y in pts]
        # 胸: 幅 135 × 丈 150
        bag = patch(front, m([(0.062, 0.375), (0.19, 0.352), (0.203, 0.478), (0.075, 0.5)]), (0.55 * s, 0.21), 16, 16, 0.003, 0.008, smooth=3, open_top=True)
        patch(front, m([(0.069, 0.444), (0.202, 0.42), (0.208, 0.482), (0.075, 0.506)]), (0.47 * s, 0.4), 18, 12, 0.003, 0.0015, smooth=3, over=bag)
        # 腰: 幅 175 × 丈 195
        bag = patch(front, m([(0.05, 0.045), (0.225, 0.045), (0.222, 0.225), (0.053, 0.225)]), (0.9 * s, 0.33), 18, 18, 0.003, 0.011, smooth=3, open_top=True)
        patch(front, m([(0.047, 0.163), (0.228, 0.163), (0.226, 0.232), (0.049, 0.232)]), (1.3 * s, 0.6), 20, 12, 0.003, 0.0015, smooth=3, over=bag)
        # 肘当て (後ろ側 = 型紙の -x) と袖口
        k = "SR" if s > 0 else "SL"
        at = pan[k].at
        patch(at, [(-0.125, 0.12), (-0.018, 0.12), (-0.022, 0.31), (-0.14, 0.31)], (0.7 * s, 0.9), 12, 16, 0.0016, 0, stitch=(0.003,))
        patch(at, [(-CUFF + 0.002, 0.0), (CUFF - 0.002, 0.0), (CUFF + 0.01, 0.055), (-CUFF - 0.01, 0.055)], (1.7 * s, 0.2), 40, 7, 0.0024, 0, stitch=(0.003,))
        patch(at, [(-0.095, 0.014), (-0.03, 0.014), (-0.03, 0.044), (-0.095, 0.044)], (0.2 * s, 0.77), 9, 6, 0.005, 0, stitch=(0.003,))
        button(B, *(a[0] for a in at([(-0.082, 0.029)])), 0.0055)

    collar(B, X, w, E, pan)
    # 縫い代を割ったダブルステッチ
    c = lambda k, i: rng[k][2][np.array(E[k][i]) - rng[k][0]]
    lines = [("FR", 1), ("FR", 2), ("FR", 3), ("FL", 4), ("FL", 3), ("FL", 2), ("SR", 1), ("SL", 1)]
    for k, i in lines:
        for ins in (0.0035, 0.0095):
            stitch_edge(B, pan[k], c(k, i), ins)
    for k, i in [("FR", 0), ("FL", 5), ("B", 0), ("B", 9)]:
        stitch_edge(B, pan[k], c(k, i), 0.018)
        hem(B, pan[k], c(k, i), SHIFT[list(pan).index(k)])
    for k in ("SR", "SL"):
        hem(B, pan[k], c(k, 0), SHIFT[list(pan).index(k)])
    B.bake_ao()
    B.write(out)
    return B


# 型紙ごとに生地の別の場所から裁つ (縫い目で柄がずれるのが実物どおり)
SHIFT = [(0.0, 0.0), (0.63, 0.17), (1.31, 0.42), (0.27, 0.95), (0.98, 1.21)]


def bilinear(A, uv):
    """格子 A (nu, nv, k) を (u, v) ∈ [0, 1] で引く"""
    q = uv * [A.shape[0] - 1, A.shape[1] - 1]
    i = np.minimum(q.astype(int), [A.shape[0] - 2, A.shape[1] - 2])
    (x, y), (a, b) = (q - i).T[..., None], i.T
    return (A[a, b] * (1 - y) + A[a, b + 1] * y) * (1 - x) + (A[a + 1, b] * (1 - y) + A[a + 1, b + 1] * y) * x


def inward(line, ins):
    t = np.gradient(line, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    return line + np.stack([-t[:, 1], t[:, 0]], 1) * ins


def stitch_edge(B, panel, line, ins):
    Q, N = panel.at(inward(resample(line, 60), ins)[1:-1])
    B.stitches(Q + N * 0.0003, N)


def hem(B, panel, line, shift):
    """裾・袖口の折り返し (生地の厚みと内側の見返し)"""
    ln = resample(line, len(line) - 1)
    Q, N = panel.at(inward(ln, 0.0005))
    I, NI = panel.at(inward(ln, 0.02))
    G = np.stack([Q, Q - N * 0.0012 , Q - N * 0.003, I - NI * 0.003], 1)
    # 端のラインを少し下げて丸める
    G[:, 1] += (Q - I) / 0.02 * 0.0012
    # 布は端で折り返して続いているので、UV は型紙の外へ延ばす
    uv = np.stack([inward(ln, -d) + shift for d in (0, 0.0017, 0.0035, 0.0235)], 1)
    B.grid("camo", G, uv, like=np.repeat(-N[:, None], 4, 1))


def button(B, p, n, r):
    t = np.cross(n, [0, 0, 1.0])
    t /= np.linalg.norm(t)
    b = np.cross(n, t)
    a = np.linspace(0, 2 * np.pi, 21)[:-1]
    rings = [(1.0, 0.0), (1.0, 0.0018), (0.85, 0.0025), (0.7, 0.0018), (0.02, 0.0016)]
    G = np.stack([[p + n * (0.005 + h) + r * k * (t * math.cos(x) + b * math.sin(x)) for k, h in rings] for x in a])
    B.grid("plastic", G, close_u=True)


def collar(B, X, w, E, pan):
    """襟。襟ぐりから台襟を立て、折り返して肩に沿わせる"""
    loop = np.concatenate([
        w[E["FR"][4]][::-1], w[E["B"][4]][1:], w[E["B"][5]][1:], w[E["FL"][1]][::-1][1:],
    ])
    L0 = resample(X[loop], 72)
    for _ in range(4):
        L0[1:-1] = (L0[:-2] + 2 * L0[1:-1] + L0[2:]) / 4
    t = np.gradient(L0, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    c = L0.mean(0)
    o = np.cross(t, [0, 0, 1.0])
    o /= np.linalg.norm(o, axis=1, keepdims=True)
    o *= np.sign(((L0 - c) * o).sum(1, keepdims=True))
    s = np.linspace(0, 1, len(L0))
    f = np.abs(2 * s - 1)[:, None]  # 1 = 前端, 0 = 後ろ中心
    stand = 0.034 - 0.012 * f**3
    fall = 0.052 + 0.026 * f**2
    up = np.array([0, 0, 1.0]) + o * 0.15
    prof = []
    for v in np.linspace(0, 1, 5):
        prof.append(L0 + up * stand * v - o * 0.004 * v)
    top = prof[-1]
    out = o * (0.75 + 0.1 * f) - np.array([0, 0, 1.0]) * (0.9)
    # 前端の襟先は外側へ流す
    side = np.sign(s - 0.5)[:, None] * -t
    out = out + side * 0.55 * np.clip((f - 0.75) / 0.25, 0, 1)
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    for a in (60, 0):
        r = math.radians(a)
        prof.append(top + o * 0.0035 * (1 - math.sin(r)) + np.array([0, 0, 0.0035]) * math.sin(r) )
    base = prof[-1]
    for v in np.linspace(0.12, 1, 9):
        prof.append(base + out * fall * v)
    G = np.stack(prof, 1)
    # 身頃と体にめり込まないよう押し出す
    tree = BVHTree.FromPolygons(X.tolist(), np.vstack([w[p] for p in [np.vstack([f0 + r0 for r0, f0 in B_faces(E, pan)])]]).tolist())
    for j in range(7, G.shape[1]):
        for i in range(len(G)):
            h = tree.find_nearest(Vector(G[i, j]))
            q, n = np.array(h[0]), np.array(h[1])
            d = (G[i, j] - q) @ n
            if d < 0.0055:
                G[i, j] += n * (0.0055 - d)
    for _ in range(3):
        G[1:-1, 7:] = (G[:-2, 7:] + 2 * G[1:-1, 7:] + G[2:, 7:]) / 4
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L0, axis=0), axis=1))]
    e = np.cumsum(np.r_[0, np.linalg.norm(np.diff(G[len(G) // 2], axis=0), axis=1)])
    uv = np.stack(np.meshgrid(d + 0.4, e + 1.4, indexing="ij"), -1)
    B.grid("camo", G, uv, flip=False)
    # 裏側の 1 枚 (厚み)。端は表と閉じる
    gn = vertex_normals_grid(G)
    K = G - gn * 0.0022
    K[0], K[-1], K[:, -1] = G[0], G[-1], G[:, -1]
    B.grid("camo", K, uv + 0.3, flip=True)
    Q, N = G[:, 7:], gn[:, 7:]
    for ins in (2,):
        path = [(1, k) for k in range(0, Q.shape[1] - 1)] + [(i, Q.shape[1] - 2) for i in range(2, len(Q) - 2)] + [(len(Q) - 2, k) for k in range(Q.shape[1] - 2, -1, -1)]
        pp = np.array([Q[i, k] for i, k in path])
        nn = np.array([N[i, k] for i, k in path])
        B.stitches(pp + nn * 0.0004, nn)


def B_faces(E, pan):
    o = 0
    for k in pan:
        yield o, pan[k].f
        o += len(pan[k].uv)

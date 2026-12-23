"""布・ポーチ・ヘルメットカバー。寸法は preview3d-math.ts の MODEL_SIZE_MM と対応させる"""
import math

import numpy as np
from lib import *


def cloth(out):
    """クリップで吊るした 600×600mm の生地見本。留め幅を狭めて余りを作り、重力でひだを出す"""
    W, st = 0.6, 0.0078
    n = round(W / st)
    e = [resample(s, n) for s in ([(0, 0), (W, 0)], [(W, 0), (W, W)], [(W, W), (0, W)], [(0, W), (0, 0)])]
    uv, f, ix = triangulate(e, st)
    clips = 4
    top = np.array(ix[2])[::-1]
    rest = np.c_[uv, np.zeros(len(uv))]
    # 初期形状: 上端の留め間隔に合わせた波。左右非対称の位相で機械的な反復を避ける
    s = uv[:, 0] / W
    sq = 0.86
    x = (s - 0.5) * W * sq
    y = 0.03 * np.cos(s * (clips - 1) * 2 * np.pi) + 0.006 * np.sin(s * 23 + uv[:, 1] * 9)
    X = np.stack([x, y - 0.03, uv[:, 1]], 1)
    pins = []
    for k in range(clips):
        c = k / (clips - 1) * n
        pins += [int(top[i]) for i in range(max(0, round(c) - 1), min(n, round(c) + 1) + 1)]
    X = simulate(X, constraints(rest, f, np.arange(len(uv))), [(700, 6.0, 0.992), (150, 6.0, 0.95)], pins=pins, dt=1 / 300, iters=9, bend=3e-7, squash=0.6)
    X = laplacian_smooth(X, f, 2, 0.4)
    N = vertex_normals(X, f)
    B = Build()
    B.add("camo", X, f, uv, N)
    P = Panel(uv, f, X, N)
    # 三つ折りの縁
    m, h = 0.0015, 0.012
    ring = [(m, m), (W - m, m), (W - m, W - m), (m, W - m), (m, m)]
    q = np.vstack([resample([a, b], 70) for a, b in zip(ring, ring[1:])])
    ri = [(h, h), (W - h, h), (W - h, W - h), (h, W - h), (h, h)]
    r = np.vstack([resample([a, b], 70) for a, b in zip(ri, ri[1:])])
    A, NA = P.at(q)
    C, NC = P.at(r)
    for sg in (1, -1):
        G = np.stack([A, A + sg * NA * 0.0012, (A + C) / 2 + sg * (NA + NC) / 2 * 0.0014, C + sg * NC * 0.0012, C - sg * NC * 0.0002], 1)
        B.grid("camo", G, np.stack([q, q, (q + r) / 2, r, r], 1), flip=sg < 0)
        B.stitches(C * 0.85 + A * 0.15 + sg * (NC * 0.0015), sg * NC)
    # クリップと吊り棒
    zt = X[top][:, 2].max()
    for k in range(clips):
        c = X[int(top[round(k / (clips - 1) * n)])]
        box(B, "plastic", c + [0, 0, -0.004], (0.0085, 0.0055, 0.013), 0.0025)
        tube(B, "metal", [c + [0, 0, 0.008], c + [0, 0, 0.02], [c[0], 0.0, zt + 0.034]], 0.0012)
    tube(B, "metal", [(-W * sq / 2 - 0.05, 0, zt + 0.038), (W * sq / 2 + 0.05, 0, zt + 0.038)], 0.0045, 20)
    B.bake_ao()
    B.write(out)
    return B


def tube(B, mat, path, r, seg=10):
    p = np.asarray(path, float)
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    a = np.linspace(0, 2 * np.pi, seg + 1)[:-1]
    n = np.cross(t, [0.13, 0.97, 0.2])
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    b = np.cross(t, n)
    G = np.stack([p + r * (n * math.cos(x) + b * math.sin(x)) for x in a])
    cap = lambda i: np.repeat(p[i][None, None], seg, 0)
    B.grid(mat, np.concatenate([cap(0), G[:, :1], G, G[:, -1:], cap(-1)], 1), close_u=True)


def box(B, mat, c, half, r, rot=None):
    """角丸の箱"""
    h = np.array(half)
    k = 5
    for ax in range(3):
        for sg in (1, -1):
            u, v = (ax + 1) % 3, (ax + 2) % 3
            lin = lambda H: np.r_[np.linspace(-H, -H + r, k), np.linspace(H - r, H, k)]
            U, V = np.meshgrid(lin(h[u]), lin(h[v]), indexing="ij")
            P = np.zeros(U.shape + (3,))
            P[..., u], P[..., v], P[..., ax] = U, V, sg * h[ax]
            q = np.clip(P, -(h - r), h - r)
            d = P - q
            P = q + d / np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-9) * r
            if rot is not None:
                P = P @ np.asarray(rot).T
            B.grid(mat, P + c, flip=sg < 0)


def ribbon(B, P, N, width, thick, shift=(0, 0), nw=5):
    """中心線 P・法線 N に沿うテープ (MOLLE・ストラップ)。UV は実寸"""
    t = np.gradient(P, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    N = N / np.linalg.norm(N, axis=1, keepdims=True)
    s = np.cross(N, t)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    w = np.r_[-1, -1, np.linspace(-0.94, 0.94, nw), 1, 1] * width / 2
    h = np.r_[0, 0.7, np.ones(nw), 0.7, 0] * thick
    G = P[:, None] + s[:, None] * w[None, :, None] + N[:, None] * h[None, :, None]
    G = np.concatenate([G[:1] - N[0] * h[None, :, None], G, G[-1:] - N[-1] * h[None, :, None]])
    uv = np.stack(np.meshgrid(np.r_[d[0], d, d[-1]] + shift[0], w + shift[1], indexing="ij"), -1)
    B.grid("webbing", G, uv, flip=False)


def ribbon2(B, P, N, width, thick, **k):
    """両面が見える垂れたテープ"""
    ribbon(B, P, N, width, thick / 2, **k)
    ribbon(B, P[::-1], -N[::-1], width, thick / 2, **k)


def pouch(out):
    """200×150×80mm のユーティリティポーチ。前面と側面は 1 枚の帯で巻くので柄が角をまたいで続く"""
    w, h, d, r = 0.2, 0.15, 0.08, 0.017
    B = Build()
    # 横断面 (角丸長方形) を弧長で並べる。背面中央から 1 周
    hw, hd = w / 2 - r, d / 2 - r
    arc = lambda cx, cy, a0: [(cx + r * math.cos(a), cy + r * math.sin(a)) for a in np.linspace(a0, a0 + np.pi / 2, 12)]
    sec = [(0, d / 2)] + arc(-hw, hd, np.pi / 2) + arc(-hw, -hd, np.pi) + arc(hw, -hd, 1.5 * np.pi) + arc(hw, hd, 0) + [(0, d / 2)]
    nu, nv = 150, 40
    S = resample(sec, nu)
    per = length(sec)
    s = np.linspace(0, per, nu + 1)
    t = np.gradient(S, axis=0)
    t[0] = t[-1] = (-1, 0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    n2 = np.stack([t[:, 1], -t[:, 0]], 1) * -1
    n2 *= np.sign((n2 * S).sum(1, keepdims=True))
    z = np.linspace(0, h, nv + 1)

    def wall(i, zz, lift=0.0):
        """中身の入ったふくらみ + 縫い目近くの細かい引きつれ"""
        v = zz / h
        fx = np.clip(1 - (S[i, 0] / (w / 2)) ** 2, 0, 1)
        fy = np.clip(1 - (S[i, 1] / (d / 2)) ** 2, 0, 1)
        flat = np.maximum(fx * (np.abs(n2[i, 1]) > 0.7), fy * (np.abs(n2[i, 0]) > 0.7))
        b = 0.0065 * np.sin(np.pi * np.clip(v, 0, 1)) ** 0.7 * flat ** 0.8
        pk = 0.0007 * np.exp(-v * h / 0.014) * (np.sin(s[i] * 410) + 0.6 * np.sin(s[i] * 263 + 1)) + 0.0009 * np.sin(s[i] * 61 + v * 7) * np.sin(v * 9 + s[i] * 30) * np.sin(np.pi * v)
        rd = -0.009 * (1 - np.sqrt(np.clip(1 - np.clip(1 - v * h / 0.009, 0, 1) ** 2, 0, 1)))  # 底の丸み
        o = b + pk + rd + lift
        return np.stack([S[i, 0] + n2[i, 0] * o, S[i, 1] + n2[i, 1] * o, zz], -1)

    I, Z = np.meshgrid(np.arange(nu + 1), z, indexing="ij")
    G = wall(I, Z)
    U = np.stack([s[I], Z], -1)
    B.grid("camo", G, U, flip=False)
    # 底: 前面の柄をそのまま折り返す
    k = np.linspace(1, 0.02, 8)
    bot = np.stack([G[:, 0] * [q, q, 1] - [0, 0, 0.002 * (1 - q)] for q in k], 1)
    mid = per / 2
    B.grid("camo", bot, np.stack([bot[..., 0] + mid, bot[..., 1] + d / 2], -1), flip=True)
    # 底の縫い目とバイアステープ
    sn = np.c_[n2, np.zeros(len(n2))]
    q = wall(np.arange(nu + 1), np.full(nu + 1, 0.0115))
    B.stitches(q + sn * 0.0004, sn)

    # フタ: 背面上端 → 天面 → 前面 95mm。1 枚なので柄が続く
    drop, top_z = 0.098, h + 0.004
    prof = [(d / 2 + 0.002, h - 0.013), (d / 2 + 0.002, top_z - 0.012)]
    prof += [(d / 2 + 0.002 - 0.012 + 0.012 * math.cos(a), top_z - 0.012 + 0.012 * math.sin(a)) for a in np.linspace(0, np.pi / 2, 8)[1:]]
    fy = -d / 2 - 0.0085
    prof += [(fy + 0.015 - 0.015 * math.sin(a), top_z - 0.015 + 0.015 * math.cos(a)) for a in np.linspace(0, np.pi / 2, 10)]
    prof += [(fy, top_z - drop)]
    pr = resample(prof, 70)
    pl = np.linspace(0, length(prof), 71)
    fw = w + 0.006
    x = np.linspace(-fw / 2, fw / 2, 50)
    xx, jj = np.meshgrid(x, np.arange(71), indexing="ij")
    py, pz = pr[jj, 0].copy(), pr[jj, 1].copy()
    cu = np.clip(1 - (2 * xx / fw) ** 2, 0, 1)
    onfront = (py < fy + 0.001).astype(float)
    ontop = np.clip(1 - np.abs(py) / (d / 2), 0, 1)
    depth = np.clip((top_z - pz) / drop, 0, 1)
    py = py - 0.0062 * onfront * cu**0.7 * np.sin(np.pi * np.clip(depth * 0.9 + 0.08, 0, 1)) ** 0.8
    pz = pz + 0.0035 * ontop * cu**0.6
    # 前面下端の角を丸める
    rc = 0.022
    ex = np.clip(np.abs(xx) - (fw / 2 - rc), 0, rc)
    lim = top_z - drop + rc - np.sqrt(np.clip(rc**2 - ex**2, 0, None))
    bottom = top_z - drop
    pz = np.where(onfront > 0, np.where(pz < lim, lim, pz), pz)
    F = np.stack([xx, py, pz], -1)
    fu = np.stack([mid + xx, (h - drop + 0.004) + pl[-1] - pl[jj]], -1)
    B.grid("camo", F, fu, flip=True)
    fn = -vertex_normals_grid(F)
    B.grid("lining", F - fn * 0.0025, fu, flip=False)
    # 縁取りテープ (左端 → 下端 → 右端)
    e = [F[0, j] for j in range(4, 71)] + [F[i, 70] for i in range(1, 50)] + [F[49, j] for j in range(69, 3, -1)]
    en = [fn[0, j] for j in range(4, 71)] + [fn[i, 70] for i in range(1, 50)] + [fn[49, j] for j in range(69, 3, -1)]
    # 角の丸めで重なった点を弧長で並べ直す。重なった点は法線も不定なので前面の向きに固定する
    e, en = np.array(e), np.array(en)
    en[(e[:, 1] < fy + 0.001) & (e[:, 2] < bottom + rc + 0.004)] = (0, -1, 0)
    d0 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]
    d1 = np.linspace(0, d0[-1], 170)
    e, en = (np.stack([np.interp(d1, d0, q[:, k]) for k in range(3)], 1) for q in (e, en))
    for _ in range(3):
        e[1:-1] = (e[:-2] + 2 * e[1:-1] + e[2:]) / 4
    for _ in range(12):
        en[1:-1] = (en[:-2] + 2 * en[1:-1] + en[2:]) / 4
    en /= np.linalg.norm(en, axis=1, keepdims=True)
    t = np.gradient(e, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    side = np.cross(t, en)
    side *= np.sign(side[5, 0])  # 左端では内向き = +x。経路に沿って同じ側に保つ
    bind = np.stack([e + side * a + en * b for a, b in [(0.009, 0.0002), (0.0088, 0.0011), (0.001, 0.0013), (-0.0008, 0.0002), (-0.0008, -0.0022), (0.001, -0.0036), (0.009, -0.0034)]], 1)
    bd = np.r_[0, np.cumsum(np.linalg.norm(np.diff(e, axis=0), axis=1))]
    flipb = np.dot(np.cross(bind[20, 0] - bind[21, 0], bind[20, 2] - bind[20, 0]), en[20]) > 0
    B.grid("webbing", bind, np.stack(np.meshgrid(bd, np.linspace(0, 0.022, 7), indexing="ij"), -1), flip=bool(flipb))
    B.stitches(e + side * 0.0068 + en * 0.0011, en)

    # フタ前面の MOLLE 2 段。38mm ごとに門止めし、間がわずかに浮く
    def on_flap(x0, zc):
        i = int(np.argmin(np.abs(x - x0)))
        col = F[i, 34:]
        return np.array([x0, np.interp(-zc, -col[:, 2], col[:, 1]), zc])

    fr = np.array([0, -1.0, 0])
    for zc in (h - 0.024, h - 0.062):
        xs = np.linspace(-0.084, 0.084, 90)
        P = np.array([on_flap(a, zc) for a in xs])
        ph = (xs + 0.0) / 0.038 * np.pi
        P[:, 1] -= 0.0004 + 0.0022 * np.abs(np.cos(ph)) ** 0.8 * np.clip((0.084 - np.abs(xs)) / 0.012, 0, 1)
        ribbon(B, P, np.repeat(fr[None], 90, 0), 0.025, 0.0014, shift=(0, zc))
        for c in np.arange(-2, 2) * 0.038 + 0.019:
            for o in (-0.0012, 0.0, 0.0012):
                a = on_flap(c + o, zc)[1] - 0.0021
                B.stitches(np.array([[c + o, a, zc - 0.0115], [c + o, a, zc + 0.0115]]), np.repeat(fr[None], 2, 0), pitch=0.0024, dash=0.0021)
    # フタの付け根を背面で押さえるテープ
    xs = np.linspace(-fw / 2, fw / 2, 30)
    ribbon(B, np.stack([-xs, np.full(30, d / 2 + 0.0026), np.full(30, h - 0.015)], 1), np.repeat(np.array([[0, 1.0, 0]]), 30, 0), 0.02, 0.0014)
    # 中央のストラップとバックル
    zs = np.linspace(h - 0.013, bottom - 0.004, 40)
    P = np.array([on_flap(0, max(a, bottom + 0.001)) for a in zs])
    P[:, 2] = zs
    P[:, 1] -= 0.0052
    ribbon(B, P, np.repeat(fr[None], 40, 0), 0.025, 0.0015, shift=(0.3, 0))
    yb = P[-1, 1] - 0.0035
    box(B, "plastic", np.array([0, yb, bottom - 0.008]), (0.0165, 0.0045, 0.0125), 0.003)
    box(B, "plastic", np.array([0, yb, bottom - 0.031]), (0.0165, 0.0045, 0.0085), 0.003)
    for sg in (1, -1):
        box(B, "plastic", np.array([sg * 0.0155, yb, bottom - 0.0195]), (0.003, 0.004, 0.009), 0.002)
    box(B, "plastic", np.array([0, yb, bottom - 0.0195]), (0.0035, 0.003, 0.01), 0.002)
    ic = int(np.argmin(np.linalg.norm(S - [0, -d / 2], axis=1)))
    zs = np.linspace(bottom - 0.034, 0.006, 16)
    P = np.array([wall(np.array([ic]), np.array([a]))[0] for a in zs])
    P[:, 1] -= 0.001 + 0.004 * np.linspace(1, 0, 16) ** 2
    ribbon(B, P, np.repeat(fr[None], 16, 0), 0.025, 0.0015, shift=(0.6, 0))
    B.bake_ao(dist=0.06)
    B.write(out)
    return B


def helmet(out):
    """ACH 型ヘルメット + 布カバー。中央の帯と左右 2 枚の 3 枚はぎを実際に展開してから被せる"""
    rx, ry, rz = 0.122, 0.142, 0.148
    st = 0.0062

    def rim(a):
        """縁の高さ。前 (−y) は眉の上、耳は深く、後ろはその中間"""
        c = -np.sin(a)
        return -0.052 + 0.05 * np.clip(c, 0, 1) ** 1.6 + 0.012 * np.clip(-c, 0, 1) ** 2

    def shell(q, off=0.0):
        """単位円板 → 殻の表面。r は頂点からの子午線距離"""
        r, a = np.linalg.norm(q, axis=1), np.arctan2(q[:, 1], q[:, 0])
        zr = rim(a)
        q90 = rz * 1.45
        tot = q90 - zr
        l = np.clip(r, 0, 1.05) * tot
        t = np.clip(l / q90, 0, 1) * np.pi / 2
        z = np.where(l < q90, rz * np.cos(t), q90 - l)
        k = np.sin(t) ** 0.94
        ear = np.exp(-((np.abs(np.cos(a)) - 1) / 0.12) ** 2) * np.clip((0.03 - z) / 0.08, 0, 1)
        fl = 0.007 * np.clip((r - 0.86) / 0.14, 0, 1) ** 2
        R = np.stack([(rx + 0.008 * ear + fl + off) * k * np.cos(a), (ry + fl + off) * k * np.sin(a), z + off * np.cos(t)], 1)
        return R

    # 円板を左右 2 本の縫い目で 3 枚に分ける
    a0 = math.radians(52)
    A = lambda s, e, n: np.stack([np.cos(np.linspace(s, e, n + 1)), np.sin(np.linspace(s, e, n + 1))], 1)
    ds = st / 0.26
    nc = round(2 * math.sin(a0) / ds)
    y = np.linspace(-math.sin(a0), math.sin(a0), nc + 1)
    seam = np.stack([0.36 + (math.cos(a0) - 0.36) * np.abs(y / math.sin(a0)) ** 2.2, y], 1)
    nb = round((np.pi - 2 * a0) / ds)
    ns = round(2 * a0 / ds)
    right = [seam[::-1], A(-a0, a0, ns)]
    left = [(seam * [-1, 1]), A(np.pi - a0, np.pi + a0, ns)]
    mid = [seam, A(a0, np.pi - a0, nb), (seam * [-1, 1])[::-1], A(np.pi + a0, 2 * np.pi - a0, nb)]
    V, UV, F, off, E = [], [], [], 0, []

    for k, ed in enumerate((mid, right, left)):
        q, f, ix = triangulate(ed, ds)
        p = shell(q)
        # 展開: 3D の辺長を保つ平面配置をばねで解く
        if k == 0:
            i2 = np.c_[p[:, 0] * 1.05, q[:, 1] * 0.24, np.zeros(len(q))]
        else:
            sg = 1 if k == 1 else -1
            i2 = np.c_[p[:, 1] * sg, (np.linalg.norm(q, axis=1) - 0.72) * -0.24, np.zeros(len(q))]
        con = constraints(p, f, np.arange(len(q)))

        def plane(x):
            x[:, 2] = 0

        flat = simulate(i2, con, [(220, 0, 0.9)], extra=plane, squash=1.0, bend=1e9, iters=6)
        a = flat[f]
        if np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])[:, 2].mean() < 0:
            flat[:, 0] *= -1
        V.append(p)
        UV.append(flat[:, :2] + [[0.2, 0.2], [0.62, 0.15], [0.25, 0.7]][k])
        F.append(f + off)
        E.append([np.array(i) + off for i in ix])
        off += len(q)
    V, UV, F = np.vstack(V), np.vstack(UV), np.vstack(F)
    pairs = [(int(a), int(b)) for a, b in zip(E[0][0], E[1][0][::-1])] + [(int(a), int(b)) for a, b in zip(E[0][2][::-1], E[2][0])]
    print("はぎ合わせ誤差 mm", max(np.linalg.norm(V[a] - V[b]) for a, b in pairs) * 1000)
    w = weld(len(V), pairs)
    cnt = np.bincount(w)
    X = np.stack([np.bincount(w, V[:, k]) / cnt for k in range(3)], 1)
    WF = w[F]
    # カバーは殻より 3.5% 大きく裁ち、縁をゴムで絞る。余りが縁のしわになる
    con = constraints(np.c_[UV, np.zeros(len(UV))] * 1.035, F, w)
    n0 = vertex_normals(X, WF)
    rimv = np.unique(w[np.concatenate([E[0][1], E[0][3], E[1][1], E[2][1]])])
    X = X + n0 * 0.004
    X0, N0 = X - n0 * 0.004, n0

    # しわの高さの上限。バンドの下では押さえられている
    lim = 0.0035 + 0.0075 * np.clip(np.abs(X0[:, 2] - 0.012) / 0.03 - 0.3, 0, 1)

    def push(x):
        """殻の内側へ入らない (対応点の法線方向だけ見る)"""
        h = ((x - X0) * N0).sum(1)
        x += N0 * np.maximum(0.0012 - h, 0)[:, None]
        hi = np.maximum(h - lim, 0)
        x -= N0 * hi[:, None]

    X = simulate(X, con, [(260, 1.5, 0.9)], pins=rimv, extra=push, dt=1 / 200, iters=8, bend=1.2e-6, squash=0.8)
    X = laplacian_smooth(X, WF, 3, 0.5)
    n = vertex_normals(X, WF)
    sm = np.unique(w[[a for a, _ in pairs]])
    X[sm] -= n[sm] * 0.0012
    n = vertex_normals(X, WF)
    B = Build()
    P, N = X[w], n[w]
    B.add("camo", P, F, UV, N)
    # 縫い目の両側にステッチ
    for k, ed in ((0, 0), (0, 2), (1, 0), (2, 0)):
        idx = E[k][ed]
        p, q = P[idx], N[idx]
        t = np.gradient(p, axis=0)
        s = np.cross(q, t)
        s /= np.linalg.norm(s, axis=1, keepdims=True)
        tgt = np.array([0, 0, 0.16]) if k == 0 else np.array([(1 if k == 1 else -1) * 0.13, 0, 0.0])
        s *= np.sign((s * (tgt - p)).sum(1, keepdims=True))
        B.stitches(p + s * 0.0045 - q * 0.0002, q)
    # 縁の折り返しと内側の殻
    a = np.linspace(0, 2 * np.pi, 181)[:-1]
    c = np.stack([np.cos(a), np.sin(a)], 1)
    o, i0 = shell(c, 0.0046), shell(c, -0.0095)
    lo = np.array([0, 0, 1.0])
    ring = np.stack([o + lo * 0.004, o - lo * 0.003, (o + i0) / 2 - lo * 0.0065, i0 - lo * 0.003, i0 + lo * 0.012], 1)
    uvr = np.stack([np.stack([a * 0.135, np.full(180, 0.9 - 0.007 * j)], 1) for j in range(5)], 1)
    B.grid("camo", ring, uvr, close_u=True, flip=True)
    inner = np.stack([shell(c * r, -0.0095) for r in np.linspace(1, 0.01, 26)], 1)
    B.grid("plastic", inner, close_u=True, flip=False)
    # 内側のクッションパッド
    for an, r in [(0, 0.62), (60, 0.68), (120, 0.68), (180, 0.62), (240, 0.68), (300, 0.68), (0, 0.0)]:
        t = math.radians(an + 30)
        g = np.stack(np.meshgrid(np.linspace(-0.16, 0.16, 9), np.linspace(-0.13, 0.13, 9), indexing="ij"), -1).reshape(-1, 2)
        rot = np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])
        q = (g + [r, 0]) @ rot.T
        m = 1 - np.max(np.abs(g) / [0.16, 0.13], axis=1) ** 6
        s0, s1 = shell(q, -0.010), shell(q, -0.028)
        B.grid("lining", (s0 + (s1 - s0) * np.sqrt(np.clip(m, 0, 1))[:, None]).reshape(9, 9, 3), g.reshape(9, 9, 2), flip=True)
    # ヘルメットバンド
    tree = BVHTree.FromPolygons(X.tolist(), WF.tolist())
    ba = np.linspace(0, 2 * np.pi, 241) + np.pi / 2  # 継ぎ目は後ろ
    bp, bn = [], []
    for t in ba:
        z = 0.008 + 0.012 * max(0.0, -math.sin(t))
        d = Vector((math.cos(t), math.sin(t), 0))
        # テープ幅の中でいちばん張り出した所に合わせる (しわが突き抜けない)
        far = max(tree.ray_cast(Vector((0, 0, z + o)), d)[3] for o in np.linspace(-0.012, 0.012, 7))
        bp.append(np.array([0, 0, z]) + far * np.array(d))
        bn.append(np.array(d))
    bp, bn = np.array(bp), np.array(bn)
    for _ in range(6):
        k = (np.roll(bp[:-1], 1, 0) + 2 * bp[:-1] + np.roll(bp[:-1], -1, 0)) / 4
        bp = np.vstack([k, k[:1]])
    ribbon(B, bp[::-1] + bn[::-1] * 0.0016, bn[::-1], 0.024, 0.0013)
    # あごひも (左右 V 字 + あご当て)
    for sg in (1, -1):
        j = lambda ang: shell(np.array([[math.cos(ang) * sg, math.sin(ang)]]), -0.012)[0]
        chin = np.array([sg * 0.03, -0.075, -0.155])
        for ang in (-0.62, 0.75):
            p0 = j(ang) + [0, 0, 0.01]
            buckle = np.array([sg * 0.092, -0.028, -0.098])
            q = bezier(p0, p0 + [0, 0, -0.03], buckle + [sg * 0.004, 0.012 * np.sign(ang), 0.025], buckle, 24)
            nn = np.repeat(np.array([[sg * 1.0, -0.15, 0.1]]), 24, 0)
            ribbon2(B, q, nn, 0.016, 0.0024)
        q = bezier(buckle, buckle + [-sg * 0.006, -0.012, -0.03], chin + [sg * 0.03, 0.012, 0.004], chin, 24)
        u = np.linspace(0, 1, 24)[:, None]
        ribbon2(B, q, np.array([sg * 1.0, -0.15, 0.1]) * (1 - u) + np.array([sg * 0.2, -0.75, -0.6]) * u, 0.016, 0.0024)
        box(B, "plastic", buckle, (0.0035, 0.011, 0.013), 0.002)
    q = bezier((0.034, -0.0735, -0.154), (0.015, -0.083, -0.158), (-0.015, -0.083, -0.158), (-0.034, -0.0735, -0.154), 24)
    ribbon2(B, q, np.repeat(np.array([[0, -0.75, -0.6]]), 24, 0), 0.03, 0.005)
    B.bake_ao(dist=0.12)
    B.write(out)
    return B

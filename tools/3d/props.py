"""布とヘルメットカバー、小物の部品。寸法はこのファイルが正本"""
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


def box(B, mat, c, half, r, rot=None, k=5):
    """角丸の箱。k: 角の分割数"""
    h = np.array(half)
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


def ribbon(B, P, N, width, thick, shift=(0, 0), nw=5, mat="webbing"):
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
    B.grid(mat, G, uv, flip=False)


def ribbon2(B, P, N, width, thick, **k):
    """両面が見える垂れたテープ"""
    ribbon(B, P, N, width, thick / 2, **k)
    ribbon(B, P[::-1], -N[::-1], width, thick / 2, **k)


def cover(B, shell, st, limit):
    """殻に被せる布カバー。中央の帯と左右 2 枚の 3 枚はぎを展開し、しわを寄せて出力する。戻り値: 頂点と三角形"""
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

    # しわの高さの上限
    lim = limit(X0)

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
    return X, WF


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

    B = Build()
    # バンドの下のしわは押さえられている
    X, WF = cover(B, shell, st, lambda x: 0.0035 + 0.0075 * np.clip(np.abs(x[:, 2] - 0.012) / 0.03 - 0.3, 0, 1))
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

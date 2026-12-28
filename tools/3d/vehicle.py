"""四輪駆動の軍用車 (4 ドア・傾斜した荷室・屋根に銃座の輪)。形は M1025 HMMWV の写真を手本にする (銃とロゴは付けない)。

平らな板を曲げて溶接・リベット留めした車体なので、押し出しと切り欠きで組み、角だけを丸める。
車の前が +x、左が +y、地面が z = 0、前輪の車軸が x = 0。書き出す直前に前を -x へ向ける (スタジオの主光源が当たる側)。
"""
import math

import bmesh
import bpy
import numpy as np
from lib import Build, bezier
from mathutils import Matrix, Vector

BASE = -3.30  # 後輪の車軸 (ホイールベース 130in)
TRACK = 0.91
TIRE_R, TIRE_W = 0.465, 0.31  # 37 x 12.5
HALF = 1.075  # 車体の半幅
BELT = 1.335  # 窓の下端を通る折れ線の高さ
FLOOR = 0.50
ROOF = 1.86
CAB = (-0.93, -2.66)  # 屋根の前端と後端
TAIL = -3.97
CELL = 0.085  # 頂点 AO を拾うための分割の大きさ


# ---- 立体の部品 ----


def new_obj(bm):
    me = bpy.data.meshes.new("m")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("m", me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def prism(poly, lo, hi, axis="y"):
    """平面の多角形を axis 方向に lo〜hi まで押し出した閉じた立体。poly は残り 2 軸 (x, y, z の順) の座標"""
    bm = bmesh.new()
    k = "xyz".index(axis)

    def at(p, t):
        q = list(p)
        q.insert(k, t)
        return bm.verts.new(q)

    a, b = [at(p, lo) for p in poly], [at(p, hi) for p in poly]
    n = len(poly)
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(n):
        bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def box(x, y, z):
    return prism([(x[0], z[0]), (x[1], z[0]), (x[1], z[1]), (x[0], z[1])], *y)


def loft(rings):
    """同じ点数の輪をつないだ閉じた立体"""
    bm = bmesh.new()
    R = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(rings[0])
    for a, b in zip(R, R[1:]):
        for i in range(n):
            bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bm.faces.new(R[0])
    bm.faces.new(R[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def ordered(bm):
    """点と面を座標順に並べ直す。Blender の切り欠きや面取りは結果の並びが実行のたびに変わるので、
    次の処理へ渡す前にそろえ、何度作っても同じファイルにする"""
    old = bm.faces.layers.float_vector.get("way")
    key = {v: tuple(round(c, 6) + 0.0 for c in v.co) for v in bm.verts}
    at = {p: i for i, p in enumerate(sorted(set(key.values())))}
    faces = {}
    for t in bm.faces:
        q = [at[key[v]] for v in t.verts]
        q = [a for a, b in zip(q, q[-1:] + q[:-1]) if a != b]
        if len(q) < 3 or len(set(q)) < len(q):
            continue
        k = q.index(min(q))
        faces[tuple(q[k:] + q[:k])] = tuple(round(c, 4) + 0.0 for c in t[old]) if old else (0, 0, 0)
    out = bmesh.new()
    way = out.faces.layers.float_vector.new("way")
    vs = [out.verts.new(p) for p in at]
    for q, w in sorted(faces.items()):
        out.faces.new([vs[i] for i in q])[way] = w
    bm.free()
    return out


def cut(bm, *tools):
    """tools をくり抜く"""
    ob = new_obj(bm)
    cs = [new_obj(t) for t in tools]
    for c in cs:
        m = ob.modifiers.new("b", "BOOLEAN")
        m.object, m.operation, m.solver = c, "DIFFERENCE", "EXACT"
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    out = bmesh.new()
    out.from_mesh(ev.data)
    for o in [ob, *cs]:
        bpy.data.meshes.remove(o.data)
    out = ordered(out)
    bmesh.ops.remove_doubles(out, verts=out.verts, dist=1e-5)
    bmesh.ops.dissolve_limit(out, angle_limit=0.002, verts=out.verts, edges=out.edges)
    return ordered(out)


def mirror(poly):
    return poly + [(-y, z) for y, z in reversed(poly) if abs(y) > 1e-9]


def rounded(poly, r, n=3):
    """多角形の角を丸める。r は 1 つの値か角ごとの値"""
    out, m = [], len(poly)
    for i, p in enumerate(poly):
        k = r[i] if hasattr(r, "__len__") else r
        p, a, b = (np.array(q, float) for q in (p, poly[i - 1], poly[(i + 1) % m]))
        if k <= 0:
            out.append(tuple(p))
            continue
        u, v = (a - p) / np.linalg.norm(a - p), (b - p) / np.linalg.norm(b - p)
        k = min(k, np.linalg.norm(a - p) * 0.45, np.linalg.norm(b - p) * 0.45)
        for t in np.linspace(0, 1, n + 1):
            q = (1 - t) ** 2 * (p + u * k) + 2 * t * (1 - t) * p + t * t * (p + v * k)
            out.append(tuple(q))
    return out


def rect(x0, x1, y0, y1, r=0.0, n=3):
    return rounded([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], r, n)


def mesh(bm, bevel=0.0, seg=2, cell=CELL):
    """角を丸め、cell ごとに区切って三角形にし、(頂点, 面, 面ごとの元の向き) を返す。
    向きは丸める前からある広い面だけに入れる (柄の貼り方を、その面の中で 1 つにそろえるため)"""
    if bevel:
        es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.42]
        bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=seg, profile=0.5, affect="EDGES", clamp_overlap=True)
    bm = ordered(bm)
    way = bm.faces.layers.float_vector["way"]
    for t in bm.faces:
        t.normal_update()
        t[way] = t.normal if t.calc_area() > 4e-3 else (0, 0, 0)
    size = sum(t.calc_area() for t in bm.faces)
    # 穴や切り欠きのある面は、そのまま区切ると穴をまたいで面が張られるので、先に凸な面へ分ける
    bmesh.ops.connect_verts_concave(bm, faces=bm.faces)
    bm = ordered(bm)
    way = bm.faces.layers.float_vector["way"]
    P = np.array([x.co[:] for x in bm.verts])
    for k in range(3):
        lo, hi = P[:, k].min(), P[:, k].max()
        for c in np.arange(math.ceil(lo / cell + 0.2), hi / cell - 0.2) * cell:
            no = Vector([float(i == k) for i in range(3)])
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=no * c, plane_no=no, dist=1e-5)
    bm = ordered(bm)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm = ordered(bm)
    way = bm.faces.layers.float_vector["way"]
    done = sum(t.calc_area() for t in bm.faces)
    assert abs(done - size) < 1e-3, f"面が重なったか欠けた: {done - size:+.5f} m2"
    bm.verts.index_update()
    v = np.array([x.co[:] for x in bm.verts])
    f = np.array([[x.index for x in t.verts] for t in bm.faces])
    w = np.array([t[way][:] for t in bm.faces])
    bm.free()
    return v, f, w


# ---- 出力 ----


class Car:
    def __init__(self):
        self.B = Build(coarse=True)

    def add(self, mat, vf, warp=None, smooth=50, copies=None):
        """面の向きが smooth 度以内でつながる所だけ陰影をなめらかにして出力する"""
        v, f = vf[0].copy(), vf[1]
        way = vf[2] if len(vf) > 2 else np.zeros((len(f), 3))
        if warp:
            v = warp(v)
        c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        area = np.linalg.norm(c, axis=1)
        ok = area > 1e-10
        f, c, area, way = f[ok], c[ok], area[ok], way[ok]
        fn = c / area[:, None]
        # 角ごとの法線: 同じ頂点に集まる面のうち向きの近いものを面積で重みづけする (広い面は平らなまま残る)
        corner = f.ravel()
        order = np.argsort(corner, kind="stable")
        start = np.searchsorted(corner[order], np.arange(len(v) + 1))
        N = np.zeros((len(corner), 3))
        lim = math.cos(math.radians(smooth))
        for i in range(len(v)):
            cs = order[start[i] : start[i + 1]]
            if len(cs) == 0:
                continue
            t = cs // 3
            w = (fn[t] @ fn[t].T > lim) * area[t]
            N[cs] = w @ fn[t]
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
        for M in copies or [Matrix.Identity(4)]:
            A = np.array(M)
            Q, n = v @ A[:3, :3].T + A[:3, 3], N @ A[:3, :3].T
            # 柄は置いた先の位置で決める (左右の部品で柄が鏡写しにならない)
            uv = self.unwrap(Q, f, fn @ A[:3, :3].T, way @ A[:3, :3].T) if mat == "body" else np.zeros((len(corner), 2))
            # 同じ頂点・法線・UV の角をまとめる
            key = np.hstack([corner[:, None], np.round(N * 500), np.round(uv * 20000)]).astype(np.int64)
            _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
            F = inv.reshape(-1, 3)
            F = F if np.linalg.det(A[:3, :3]) > 0 else F[:, ::-1]
            # 前を -x へ向ける
            self.B.add(mat, Q[corner[first]] * [-1, -1, 1], F, uv[first], n[first] * [-1, -1, 1])

    @staticmethod
    def unwrap(v, f, n, way):
        """塗装の柄を車体に巻く。面の向きで左右・上・前後に分け、傾いた広い面は斜面に沿って測る。
        左の側面と上面は屋根の縁でつながり、右の側面は柄の天地を保つため縁で切る"""
        big = np.linalg.norm(way, axis=1) > 0.5
        n = np.where(big[:, None], way, n)
        a = np.abs(n)
        k = np.argmax(a * [1, 1, 0.95], 1)
        # 丸めた角は細く、伸びより隣の面との柄のずれのほうが目立つので補正しない
        s = np.where(big, 1 / np.maximum(a.max(1), 0.5), 1)[:, None]
        x, y, z = (v[f][..., i] for i in range(3))
        up = BELT + (z - BELT) * s
        # 上面は、前後と左右のうち傾いているほうだけを伸ばす
        along = np.where(a[:, :1] > a[:, 1:2], s, 1)
        across = np.where(a[:, :1] > a[:, 1:2], 1, s)
        U = np.stack([
            np.stack([y * np.where(n[:, :1] > 0, 1, -1), up], -1),
            np.stack([x * np.where(n[:, 1:2] > 0, -1, 1), up], -1),
            np.stack([-x * along, ROOF + (HALF - y) * across], -1),
        ])
        return U[k, np.arange(len(f))].reshape(-1, 2)

    def tube(self, mat, pts, r, n=8, copies=None):
        """折れ線に沿った丸棒"""
        p = np.asarray(pts, float)
        t = np.gradient(p, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        u = np.cross(t[0], [0, 0, 1] if abs(t[0][2]) < 0.9 else [1, 0, 0])
        rings = []
        for q, d in zip(p, t):
            u = u - d * (u @ d)
            u /= np.linalg.norm(u)
            w = np.cross(d, u)
            a = np.arange(n) / n * 2 * np.pi
            rings.append(q + r * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
        self.add(mat, mesh(loft(rings), cell=0.3), smooth=70, copies=copies)


SIDES = [Matrix.Identity(4), Matrix.Scale(-1, 4, Vector((0, 1, 0)))]


def move(x=0.0, y=0.0, z=0.0):
    return Matrix.Translation((x, y, z))


def lathe(profile, n=72):
    """(半径, y) の輪郭を車軸 (y) のまわりに回した閉じた輪"""
    a = np.arange(n) / n * 2 * np.pi
    p = np.asarray(profile, float)
    v = np.stack([p[:, 0] * np.cos(a)[:, None], np.broadcast_to(p[:, 1], (n, len(p))), p[:, 0] * np.sin(a)[:, None]], -1)
    m = len(p)
    i, j = np.meshgrid(np.arange(n), np.arange(m), indexing="ij")
    q = lambda di, dj: ((i + di) % n) * m + (j + dj) % m
    A, B_, C, D = q(0, 0), q(1, 0), q(1, 1), q(0, 1)
    f = np.vstack([np.stack([A, B_, C], -1).reshape(-1, 3), np.stack([A, C, D], -1).reshape(-1, 3)])
    v = v.reshape(-1, 3)
    vol = np.einsum("ij,ij->i", v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum()
    return v, f if vol > 0 else f[:, ::-1]


def disc(r, h, n=16, axis="y"):
    a = np.arange(n) / n * 2 * np.pi
    return prism([(r * math.cos(t), r * math.sin(t)) for t in a], 0, h, axis)


# ---- 車輪 ----


def wheels(C):
    at = [move(x, y * TRACK, TIRE_R) @ (Matrix.Identity(4) if y > 0 else Matrix.Rotation(math.pi, 4, "Z")) for x in (0, BASE) for y in (1, -1)]
    w = TIRE_W / 2
    R = TIRE_R - 0.018
    tire = [(0.222, -w * 0.86), (0.24, -w * 0.93), (0.30, -w * 1.02), (0.36, -w * 1.03), (0.41, -w * 0.97), (R - 0.010, -w * 0.88), (R, -w * 0.72), (R + 0.004, 0)]
    tire = tire + [(r, -y) for r, y in reversed(tire[:-1])] + [(0.215, w * 0.6), (0.215, -w * 0.6)]
    C.add("tire", lathe(tire), copies=at)
    # 側面の文字帯を示す細い段
    for r in (0.275, 0.385):
        C.add("tire", lathe([(r, w * 0.9), (r + 0.004, w * 1.055), (r + 0.010, w * 1.055), (r + 0.014, w * 0.9)]), copies=at)
    # 悪路用の踏面: 斜めの太いブロックを左右で半ピッチずらし、肩まで回り込ませる
    n = 21
    lugs = []
    for k in range(n):
        for s in (1, -1):
            a = (k + (0.5 if s < 0 else 0)) / n * 2 * math.pi
            lugs.append(Matrix.Rotation(a, 4, "Y") @ (Matrix.Identity(4) if s > 0 else Matrix.Rotation(math.pi, 4, "X") @ Matrix.Rotation(math.pi, 4, "Y") @ Matrix.Rotation(math.pi, 4, "Z") @ Matrix.Scale(-1, 4, Vector((0, 1, 0)))))
    out = prism([(-0.034, w * 0.42), (0.026, w * 0.36), (0.040, w * 0.99), (-0.020, w * 0.99)], R - 0.01, TIRE_R, "z")
    for q in out.verts:  # 肩の丸みに沿わせる
        if q.co.y > w * 0.9:
            q.co.z -= 0.022 if q.co.z > R else 0.03
    mid = prism([(-0.052, w * 0.03), (0.008, -w * 0.02), (0.030, w * 0.36), (-0.030, w * 0.42)], R - 0.008, TIRE_R, "z")
    shoulder = prism([(-0.018, R - 0.075), (0.032, R - 0.075), (0.040, R - 0.012), (-0.020, R - 0.012)], w * 0.86, w * 1.05)
    for m in (out, mid, shoulder):
        C.add("tire", mesh(m, 0.004, 1), copies=[a @ b for a in at for b in lugs])

    # 2 分割のホイール: 外周のボルトの輪、皿、変速機のハブ
    o = w * 0.86
    rim = [(0.228, o), (0.228, o + 0.012), (0.212, o + 0.014), (0.200, o - 0.004), (0.192, o - 0.050), (0.150, o - 0.066), (0.118, o - 0.040), (0.085, o - 0.040), (0.085, -0.05), (0.21, -0.05), (0.215, 0)]
    C.add("enamel", lathe(rim), copies=at)
    hub = [(0.0005, o + 0.022), (0.040, o + 0.022), (0.048, o + 0.012), (0.050, o - 0.030), (0.078, o - 0.034), (0.080, -0.04), (0.0005, -0.04)]
    C.add("enamel", lathe(hub, 32), copies=at)
    bolt = mesh(disc(0.0095, 0.014, 6), cell=1)
    ring = lambda k, r, y: [a @ Matrix.Rotation(i / k * 2 * math.pi, 4, "Y") @ move(r, y, 0) for a in at for i in range(k)]
    C.add("enamel", bolt, copies=ring(12, 0.171, o - 0.060))
    C.add("hardware", bolt, copies=ring(8, 0.101, o - 0.041))
    # 皿の外周の補強の山
    rib = mesh(prism([(0.176, o - 0.055), (0.200, o - 0.055), (0.205, o + 0.004), (0.196, o + 0.004)], -0.011, 0.011, "z"), 0.003, 1, 1)
    C.add("enamel", rib, copies=ring(12, 0, 0))


# ---- 車体 ----


def arch(front, rear, top, tail=0.0, bottom=0.2):
    """角ばった車輪の開口 (x, z)。tail: 後ろの辺が下へ向けて後ろへ逃げる量"""
    return rounded([(front, bottom), (front, top - 0.11), (front - 0.10, top), (rear + 0.10, top), (rear, top - 0.13), (rear - tail, bottom)], [0, 0.05, 0.05, 0.05, 0.05, 0])


FRONT_ARCH = (0.315, -0.43, 1.075, 0.44)
REAR_ARCH = (-2.79, -3.71, 1.115)


# ボンネット: 中央が平らで、外側の泥よけに向けて一段下がる。前へ行くほど低い
def hood_ring(x, top, drop, edge, low):
    return [(x, y, z) for y, z in mirror([(0, top + 0.012), (0.56, top), (0.66, top - drop), (1.00, top - drop - edge * 0.3), (HALF, top - drop - edge), (HALF, low), (0, low)])]


def hood(C):
    secs = [(0.475, 1.085, 0.012, 0.09, 0.850), (0.41, 1.150, 0.020, 0.10, 0.850), (0.10, 1.212, 0.030, 0.09, 0.88), (-0.45, 1.292, 0.030, 0.055, 0.88), (-0.90, 1.345, 0.020, 0.025, 0.88)]
    bm = loft([hood_ring(*q) for q in secs])

    def sweep(v):
        """泥よけの前の角を後ろへ逃がす"""
        k = np.clip((np.abs(v[:, 1]) - 0.62) / (HALF - 0.62), 0, 1) ** 1.4
        v[:, 0] -= 0.085 * k * np.clip((v[:, 0] - 0.33) / 0.14, 0, 1)
        return v

    wells = [prism(arch(*FRONT_ARCH), s * 0.60, s * 1.3) for s in (1, -1)]
    shut = [prism([(-0.40, 0.5), (-0.40, 1.00), (-0.47, 1.03), (-0.95, 1.225), (-0.95, 0.5)], s * 1.0, s * 1.3) for s in (1, -1)]
    lights = [prism([(y + 0.098 * math.cos(t), z + 0.098 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)], 0.375, 0.6, "x") for y, z in ((0.47, 0.968), (-0.47, 0.968))]
    slots = [prism(rounded(rect(y - 0.026, y + 0.026, 0.920, 1.045), 0.02), 0.36, 0.6, "x") for y in np.linspace(-0.29, 0.29, 8)]
    vent = prism(rect(-0.36, 0.14, -0.36, 0.36, 0.02), 1.13, 1.5, "z")
    for q in vent.verts:
        if q.co.z < 1.2:
            q.co.z = 1.182 - q.co.x * 0.158
    C.add("body", mesh(cut(bm, *wells, *shut, *lights, *slots, vent), 0.010), warp=sweep)
    # 吸気口の黒い羽根
    zt = lambda x: 1.232 - 0.150 * x
    for x in np.linspace(-0.345, 0.125, 17):
        C.add("plastic", mesh(prism([(x - 0.004, zt(x) - 0.035), (x + 0.010, zt(x) - 0.004), (x + 0.005, zt(x)), (x - 0.011, zt(x) - 0.030)], -0.355, 0.355)))
    for y in np.linspace(-0.27, 0.27, 7):
        C.add("plastic", mesh(prism([(-0.355, zt(-0.355) - 0.002), (0.135, zt(0.135) - 0.002), (0.135, zt(0.135) + 0.004), (-0.355, zt(-0.355) + 0.004)], y - 0.004, y + 0.004)))
    # 前照灯
    for y in (0.47, -0.47):
        M = move(0.0, y, 0.968)
        a = np.linspace(0, math.pi / 2, 7)
        lens = [(max(0.086 * math.sin(t), 0.0005), 0.412 + 0.014 * math.cos(t)) for t in a] + [(0.086, 0.385), (0.0005, 0.385)]
        v, f = lathe(lens, 36)
        C.add("headlamp", (v[:, [1, 0, 2]] , f[:, ::-1]), copies=[M])
        v, f = lathe([(0.084, 0.38), (0.084, 0.424), (0.088, 0.430), (0.094, 0.426), (0.097, 0.38)], 36)
        C.add("hardware", (v[:, [1, 0, 2]], f[:, ::-1]), copies=[M])
    # 方向指示器と車幅灯
    for s in SIDES:
        blinker(C, s @ move(0.440, 0.80, 1.025) @ Matrix.Rotation(0.16, 4, "Z"), 0.052, "amber")
        blinker(C, s @ move(0.32, 1.078, 1.06) @ Matrix.Rotation(math.pi / 2, 4, "Z"), 0.032, "amber")
    # ボンネットの引き手と、側面の留め具
    grip = np.vstack([bezier((-0.60, 0.40, 1.30), (-0.60, 0.40, 1.40), (-0.60, 0.42, 1.392), (-0.60, 0.46, 1.392), 8), bezier((-0.60, 0.50, 1.392), (-0.60, 0.54, 1.392), (-0.60, 0.56, 1.40), (-0.60, 0.56, 1.30), 8)])
    C.tube("enamel", grip, 0.009, copies=SIDES)
    latch = prism(rounded([(-0.66, 1.03), (-0.61, 1.01), (-0.54, 1.20), (-0.59, 1.215)], 0.012), HALF + 0.001, HALF + 0.026)
    C.add("plastic", mesh(latch, 0.006), copies=SIDES)


def blinker(C, M, r, mat):
    """丸い灯火。+x を向く"""
    v, f = lathe([(0.0005, 0.036), (r * 0.6, 0.034), (r * 0.9, 0.024), (r, 0.010), (r, 0.0), (0.0005, 0.0)], 24)
    C.add(mat, (v[:, [1, 0, 2]], f[:, ::-1]), copies=[M])
    v, f = lathe([(r, -0.012), (r, 0.010), (r + 0.010, 0.010), (r + 0.014, -0.012)], 24)
    C.add("enamel", (v[:, [1, 0, 2]], f[:, ::-1]), copies=[M])


def tub(C):
    """床から折れ線までの下半分。前後の車輪の間が箱、後輪の上から後ろが荷台"""
    side = [(-0.475, 1.018), (-0.71, FLOOR), (-2.47, FLOOR), (-2.70, 0.64), (-2.70, 0.90), (TAIL, 0.90), (TAIL, 1.35), (-0.93, 1.35), (-0.925, 1.203)]
    wells = [prism(arch(*REAR_ARCH), s * 0.58, s * 1.3) for s in (1, -1)]
    # 室内 (窓から床まで見える)
    room = box((-1.02, -2.60), (-1.0, 1.0), (0.78, 1.6))
    bm = cut(prism(side, -HALF, HALF), *wells, room)
    outside(C, mesh(bm, 0.010), lambda p: (p[:, 0] > -2.605) & (p[:, 0] < -1.015) & (np.abs(p[:, 1]) < 1.005) & (p[:, 2] > 0.775))
    # 敷居: ドアの下に一段張り出す板とリベット
    sill = prism([(-0.79, 0.515), (-2.44, 0.515), (-2.56, 0.585), (-2.56, 0.655), (-0.79, 0.655)], HALF - 0.01, HALF + 0.012)
    C.add("body", mesh(sill, 0.004), copies=SIDES)
    rivets(C, [(x, HALF + 0.011, z) for x in np.linspace(-0.84, -2.46, 14) for z in (0.532, 0.638)])
    # 前の側板の斜めの通気口
    for k in range(3):
        x = -0.70 - k * 0.055
        C.add("plastic", mesh(prism(rounded([(x, 0.84), (x + 0.028, 0.84), (x - 0.03, 1.0), (x - 0.058, 1.0)], 0.01), HALF - 0.005, HALF + 0.003), 0.001, 1))
    rivets(C, [(x, HALF, z) for x, z in [(-0.53, 0.98), (-0.90, 1.14), (-0.90, 0.95), (-0.90, 0.75), (-0.76, 0.56), (-0.66, 0.68)]])
    rivets(C, [(x, HALF, 1.31) for x in np.linspace(-2.80, -3.90, 9)] + [(x, HALF, 0.925) for x in (-3.915, -3.955)])
    # 車輪の開口を縁取る薄い折り返し
    for f, b, top, *tail in (FRONT_ARCH, REAR_ARCH):
        o, i = arch(f + 0.016, b - 0.016, top + 0.016, *tail), arch(f, b, top, *tail)
        o, i = ([p for p in q if p[1] > 0.6] for q in (o, i))
        lip = prism([*o, *reversed([*i])], HALF - 0.03, HALF + 0.006)
        C.add("body", mesh(lip, 0.002, 1), copies=SIDES)


def outside(C, m, room, warp=None):
    """車体のうち室内側の面は塗り分けず 1 色にする"""
    v, f, w = m
    t = room(v[f].mean(1))
    C.add("body", (v, f[~t], w[~t]), warp=warp)
    C.add("enamel", (v, f[t], w[t]), warp=warp)


def rivets(C, pts, r=0.0075, mat="body"):
    dome = lathe([(0.0005, 0.0045), (r * 0.7, 0.003), (r, -0.001)], 7)
    C.add(mat, dome, copies=[s @ move(*p) for p in pts for s in SIDES])


# 上半分の断面 (半幅, 高さ)。側面は折れ線から上で内へ倒れ、屋根の縁は丸い
CROWN = [(HALF, 1.31), (HALF, BELT), (0.985, 1.755), (0.968, 1.800), (0.930, 1.832), (0.880, 1.845), (0.0, ROOF)]
LEAN = (HALF - 0.985) / (1.755 - BELT)


def lean(v):
    """側面の板を、折れ線から上だけ内側へ倒す"""
    v[:, 1] -= np.sign(v[:, 1]) * np.maximum(v[:, 2] - BELT, 0) * LEAN
    return v


def rake(v):
    """前窓のある面を後ろへ寝かせる"""
    t = np.clip((v[:, 0] + 1.25) / 0.32, 0, 1)
    v[:, 0] -= t * np.maximum(v[:, 2] - BELT, 0) * 0.17
    return v


DOORS = [
    # 外形, 窓 (どちらも x, z)
    ([(-0.985, 0.675), (-0.985, 1.750), (-1.765, 1.750), (-1.765, 0.675)], rect(-1.565, -1.135, 1.385, 1.675, 0.035)),
    ([(-1.790, 0.675), (-1.790, 1.750), (-2.600, 1.750), (-2.690, 1.300), (-2.450, 0.675)], rect(-2.385, -1.950, 1.385, 1.675, 0.035)),
]


def cabin(C):
    shell = prism(mirror(CROWN), CAB[0], CAB[1], "x")
    inner = prism(mirror([(HALF - 0.05, 1.2), (HALF - 0.05, BELT), (0.935, 1.755), (0.86, 1.805), (0, 1.815)]), CAB[0] - 0.05, CAB[1] + 0.03, "x")
    holes = [prism(w, -1.3, 1.3) for _, w in DOORS]
    wind = [prism(rounded(sorted_rect(s * 0.045, s * 0.885, 1.405, 1.735), 0.045), -1.2, -0.8, "x") for s in (1, -1)]
    room = lambda p: (p[:, 0] > CAB[1] + 0.025) & (p[:, 0] < CAB[0] - 0.045) & (np.abs(p[:, 1]) < HALF - 0.045 - np.maximum(p[:, 2] - BELT, 0) * LEAN) & (p[:, 2] < 1.817)
    outside(C, mesh(cut(shell, inner, *holes, *wind), 0.012), room, rake)
    # 前窓: ゴムの縁、ガラス、上から下がるワイパー
    for s in (1, -1):
        o, i = (rounded(sorted_rect(s * (0.045 - d), s * (0.885 + d), 1.405 - d, 1.735 + d), 0.045) for d in (0.014, -0.010))
        C.add("plastic", mesh(cut(prism(o, -0.955, -0.921, "x"), prism(i, -1.1, -0.8, "x")), 0.003, 1), warp=rake)
        C.add("glass", mesh(prism(o, -0.950, -0.944, "x")), warp=rake)
        a, b = np.array([-0.978, s * 0.40, 1.775]), np.array([-0.925, s * 0.70, 1.50])
        C.tube("plastic", [a, a + [0.028, 0, 0], a * 0.5 + b * 0.5 + [0.012, 0, 0], b], 0.0055)
        C.tube("plastic", [b + [-0.004, -s * 0.10, 0.13], b + [-0.004, s * 0.06, -0.075]], 0.007)
        C.add("plastic", mesh(prism(sorted_rect(s * 0.37, s * 0.43, 1.755, 1.80), -0.995, -0.965, "x"), 0.006))
    # 雨どい
    C.add("body", mesh(prism([(HALF - 0.09, 1.762), (HALF - 0.066, 1.762), (HALF - 0.066, 1.774), (HALF - 0.09, 1.790)], CAB[1] + 0.01, CAB[0] - 0.10, "x"), 0.002, 1), copies=SIDES)
    # 前窓の下の継ぎ目を覆う帯
    C.add("body", mesh(prism([(-0.905, 1.335), (-0.905, 1.362), (-0.945, 1.375), (-0.945, 1.335)], -HALF + 0.01, HALF - 0.01), 0.004))


def sorted_rect(a, b, z0, z1):
    return rect(min(a, b), max(a, b), z0, z1)


def doors(C):
    for k, (outline, win) in enumerate(DOORS):
        face = HALF + 0.020
        out = rounded(outline, 0.045 if k == 0 else [0.045, 0.045, 0.045, 0.12, 0.06], 4)
        plate = cut(prism(out, HALF - 0.012, face), prism(win, 0.8, 1.3))
        C.add("body", mesh(plate, 0.006), warp=lean, copies=SIDES)
        # 窓: 四角い枠・ゴム・ガラス
        cx, cz = np.mean([p[0] for p in win]), np.mean([p[1] for p in win])
        grow = lambda d: rounded([(cx + a * (0.215 + d), cz + b * (0.145 + d)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 0.04)
        C.add("body", mesh(cut(prism(grow(0.045), face - 0.002, face + 0.009), prism(grow(0.012), 0.8, 1.3)), 0.003), warp=lean, copies=SIDES)
        C.add("plastic", mesh(cut(prism(grow(0.014), face - 0.020, face + 0.006), prism(grow(-0.012), 0.8, 1.3)), 0.003, 1), warp=lean, copies=SIDES)
        C.add("glass", mesh(prism(grow(0.004), face - 0.016, face - 0.010)), warp=lean, copies=SIDES)
        # 薄い板のたわみを止める X 字のプレス
        x0, x1 = (-1.075, -1.665) if k == 0 else (-1.885, -2.400)
        z0, z1 = 0.755, 1.255
        for a, b in (((x0, z0), (x1, z1)), ((x0, z1), (x1, z0))):
            a, b = np.array(a), np.array(b)
            d = (b - a) / np.linalg.norm(b - a)
            n = np.array([-d[1], d[0]]) * 0.017
            C.add("body", mesh(prism([tuple(a - n), tuple(a + d * -0.012), tuple(a + n), tuple(b + n), tuple(b + d * 0.012), tuple(b - n)], face - 0.006, face + 0.007), 0.0062), copies=SIDES)
        # 折れ線の補強、取っ手の凹み、蝶番
        hx = outline[2][0] + 0.115
        C.add("plastic", mesh(prism(rect(hx - 0.045, hx + 0.045, 1.065, 1.165, 0.014), face - 0.004, face + 0.002), 0.001, 1), copies=SIDES)
        C.add("enamel", mesh(prism(rect(hx - 0.033, hx + 0.033, 1.098, 1.126, 0.008), face, face + 0.017), 0.005), copies=SIDES)
        fx = outline[0][0]
        for z in (0.80, 1.215):
            C.add("body", mesh(prism(rect(fx - 0.075, fx + 0.045, z - 0.032, z + 0.032, 0.010), face - 0.022, face + 0.008), 0.004), copies=SIDES)
            C.add("enamel", mesh(disc(0.011, 0.082, 10, "z"), 0.002, 1), copies=[s @ move(fx + 0.012, face + 0.010, z - 0.041) for s in SIDES])
            rivets(C, [(fx + d, face + 0.008, z + e) for d in (-0.055, -0.028) for e in (0.016, -0.016)], 0.006)


def slope(v):
    """屋根の後端から車尾へ下がる荷室。上の縁も下がるにつれて寝る"""
    x, z = v[:, 0], v[:, 2]
    t = np.clip((CAB[1] - 0.02 - x) / (CAB[1] - 0.02 - (TAIL + 0.10)), 0, 1)
    end = np.clip((TAIL + 0.10 - x) / 0.10, 0, 1)
    k = 1 - 0.56 * t - 0.16 * end * end
    v[:, 2] = np.where(z > BELT, BELT + (z - BELT) * k, z)
    return v


def cargo(C):
    a, b = CAB[1] - 0.012, TAIL
    bm = prism(mirror(CROWN), a, b, "x")
    for x in (TAIL + 0.10, TAIL + 0.05, TAIL + 0.02):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0), dist=1e-6)
    C.add("body", mesh(bm, 0.012), warp=slope)
    # 中央の跳ね上げ扉。前は広く後ろは狭い
    lid = prism([(a - 0.05, 0.64), (a - 0.05, -0.64), (b + 0.12, -0.56), (b + 0.12, 0.56)], ROOF - 0.03, ROOF + 0.014, "z")
    C.add("body", mesh(lid, 0.010), warp=slope)
    for y in (0.36, 0.0, -0.36):
        rib = prism([(a - 0.14, y + 0.03), (a - 0.14, y - 0.03), (b + 0.34, y * 0.88 - 0.03), (b + 0.34, y * 0.88 + 0.03)], ROOF, ROOF + 0.030, "z")
        C.add("body", mesh(rib, 0.012), warp=slope)
    for y in (0.5, -0.5):
        C.add("body", mesh(box((a - 0.10, a - 0.02), (y - 0.05, y + 0.05), (ROOF, ROOF + 0.034)), 0.006), warp=slope)
    C.add("plastic", mesh(box((b + 0.19, b + 0.27), (-0.08, 0.08), (ROOF - 0.01, ROOF + 0.05)), 0.010), warp=slope)
    # 屋根と荷室の継ぎ目を覆う帯
    seam = prism(mirror([(y + 0.007 * (y > 0), z + 0.007) for y, z in CROWN]), CAB[1] - 0.034, CAB[1] + 0.022, "x")
    C.add("body", mesh(seam, 0.004))
    rivets(C, [(x, HALF - 0.001, 1.33) for x in np.linspace(-2.78, -3.86, 8)])


def ring(C):
    """屋根の旋回する輪と、閉じた 2 枚の蓋"""
    c = (-1.72, 0.0)
    top = ROOF - 0.012
    a = np.linspace(0, 2 * math.pi, 64, endpoint=False)
    circle = lambda r: [(c[0] + r * math.cos(t), c[1] + r * math.sin(t)) for t in a]
    C.add("body", mesh(cut(prism(circle(0.485), top - 0.03, top + 0.045, "z"), prism(circle(0.40), top - 0.1, top + 0.2, "z")), 0.006))
    C.add("enamel", mesh(cut(prism(circle(0.455), top + 0.045, top + 0.075, "z"), prism(circle(0.39), top - 0.1, top + 0.2, "z")), 0.006))
    half = [(c[0] + 0.385 * math.cos(t), 0.385 * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, 30)]
    lid = prism([(max(x, c[0] + 0.006), y) for x, y in half], top + 0.012, top + 0.066, "z")
    flip = move(c[0], 0, 0) @ Matrix.Rotation(math.pi, 4, "Z") @ move(-c[0], 0, 0)
    C.add("body", mesh(lid, 0.012), copies=[Matrix.Identity(4), flip])
    C.tube("enamel", [(c[0] + 0.16, -0.07, top + 0.06), (c[0] + 0.16, -0.06, top + 0.098), (c[0] + 0.16, 0.06, top + 0.098), (c[0] + 0.16, 0.07, top + 0.06)], 0.007, copies=[Matrix.Identity(4), flip])
    bolt = mesh(disc(0.011, 0.012, 6, "z"), cell=1)
    C.add("enamel", bolt, copies=[move(c[0] + 0.470 * math.cos(t), 0.470 * math.sin(t), top + 0.044) for t in a[::4] + 0.05])
    # 銃を載せる台座 (銃は付けない)
    C.add("enamel", mesh(box((c[0] + 0.39, c[0] + 0.50), (-0.075, 0.075), (top + 0.05, top + 0.105)), 0.010))
    C.add("enamel", mesh(disc(0.030, 0.055, 16, "z"), 0.004), copies=[move(c[0] + 0.445, 0, top + 0.10)])


def rear(C):
    """車尾: 中央の下開きの扉と、両脇の灯火"""
    x = TAIL
    gate = cut(prism(rect(-0.655, 0.655, 0.86, 1.345, 0.02), x - 0.030, x + 0.01, "x"), prism(rect(-0.565, 0.565, 0.955, 1.265, 0.03), x - 0.06, x - 0.016, "x"))
    C.add("body", mesh(gate, 0.006))
    for y in (-0.28, 0, 0.28):
        C.add("body", mesh(prism(rect(y - 0.02, y + 0.02, 0.955, 1.265), x - 0.026, x - 0.01, "x"), 0.006))
    back = Matrix.Rotation(math.pi, 4, "Z")
    for s in SIDES:
        C.add("body", mesh(prism(rect(0.735, 0.985, 1.000, 1.285, 0.05), x - 0.010, x + 0.005, "x"), 0.004), copies=[s])
        blinker(C, s @ move(x - 0.022, 0.86, 1.205) @ back, 0.052, "redlamp")
        blinker(C, s @ move(x - 0.022, 0.86, 1.075) @ back, 0.052, "redlamp")
        blinker(C, s @ move(x + 0.13, HALF + 0.004, 1.12) @ Matrix.Rotation(math.pi / 2, 4, "Z"), 0.032, "redlamp")
        C.tube("enamel", [(x - 0.02, 0.60, 1.30), (x - 0.055, 0.60, 1.29), (x - 0.055, 0.60, 1.20), (x - 0.02, 0.60, 1.19)], 0.008, copies=[s])
        shackle(C, s @ move(x - 0.075, 0.42, 0.74))
    # バンパーと牽引のかぎ
    C.add("enamel", mesh(box((x - 0.045, x + 0.05), (-0.60, 0.60), (0.665, 0.80)), 0.012))
    C.add("enamel", mesh(box((x - 0.075, x), (-0.10, 0.10), (0.655, 0.81)), 0.010))
    a = np.linspace(-2.2, 2.0, 16)
    C.tube("hardware", [(x - 0.135 + 0.045 * -math.cos(t), 0, 0.735 + 0.045 * math.sin(t)) for t in a], 0.017, 10)


def shackle(C, M):
    """吊り上げ用の U 字の金具"""
    a = np.linspace(0, math.pi, 12)
    p = [(0.05, 0.036, 0)] + [(-0.035 * math.sin(t) - 0.01, 0.036 * math.cos(t), 0) for t in a] + [(0.05, -0.036, 0)]
    C.tube("enamel", p, 0.012, copies=[M])
    C.add("enamel", mesh(disc(0.015, 0.11, 12), 0.003, 1), copies=[M @ move(0.04, -0.055, 0)])


def under(C):
    """足回り。車体の下と車輪の間から見える分だけ"""
    for s in SIDES:
        C.add("enamel", mesh(box((0.36, TAIL + 0.05), (0.36, 0.44), (0.56, 0.70)), 0.006, cell=0.2), copies=[s])
        for x in (0, BASE):
            # 上下の腕と、間に立つばね、駆動軸
            for z, dz in ((0.36, 0.045), (0.62, 0.03)):
                for d in (0.17, -0.17):
                    arm = prism([(x + d * 1.15, 0.40), (x + d * 0.75, 0.40), (x, 0.80), (x + d * 0.35, 0.80)], z - 0.02, z + dz - 0.02, "z")
                    C.add("plastic", mesh(arm, 0.006, 1, 0.2), copies=[s])
            t = np.linspace(0, 6.5 * 2 * math.pi, 110)
            C.tube("plastic", np.stack([x + 0.062 * np.cos(t), 0.60 + 0.062 * np.sin(t), 0.40 + t / t[-1] * 0.42], 1), 0.010, 6, copies=[s])
            C.tube("plastic", [(x, 0.60, 0.36), (x, 0.60, 0.86)], 0.026, 12, copies=[s])
            C.tube("plastic", [(x, 0.10, 0.54), (x, 0.82, 0.50)], 0.024, 10, copies=[s])
    # 荷台の床下。車輪の開口から反対側が透けないようにふさぐ
    C.add("plastic", mesh(box((TAIL + 0.08, -2.72), (-0.57, 0.57), (0.74, 0.905)), 0.02, 2, 0.2))
    for x in (0, BASE):
        C.add("plastic", mesh(box((x - 0.17, x + 0.17), (-0.20, 0.20), (0.45, 0.72)), 0.05, 3, 0.2))
    # 機関と変速機の塊、放熱器
    C.add("plastic", mesh(box((0.33, -0.85), (-0.34, 0.34), (0.56, 0.92)), 0.03, 2, 0.2))
    C.add("plastic", mesh(box((-0.8, -2.9), (-0.22, 0.22), (0.44, 0.60)), 0.04, 2, 0.2))
    C.add("plastic", mesh(box((0.30, 0.355), (-0.42, 0.42), (0.78, 1.08)), 0.0))
    # 前のバンパー: 前面が平らな箱と、骨組みへ渡る支え
    C.add("body", mesh(box((0.435, 0.545), (-0.64, 0.64), (0.665, 0.815)), 0.012))
    C.add("enamel", mesh(box((0.30, 0.46), (-0.47, 0.47), (0.60, 0.70)), 0.01))
    C.add("body", mesh(prism([(0.545, 0.70), (0.552, 0.70), (0.552, 0.78), (0.545, 0.78)], -0.22, 0.22), 0.002, 1))
    # 前面の下の板
    C.add("body", mesh(prism([(0.40, 0.80), (0.440, 0.80), (0.462, 0.915), (0.40, 0.915)], -0.60, 0.60), 0.004))
    for s in SIDES:
        shackle(C, s @ move(0.60, 0.42, 0.74) @ Matrix.Rotation(math.pi, 4, "Z"))
    # 排気管は右の後輪の前から出る
    p = np.vstack([bezier((-2.2, -0.55, 0.56), (-2.5, -0.55, 0.56), (-2.62, -0.7, 0.60), (-2.66, -1.02, 0.60), 14)])
    C.tube("hardware", p, 0.036, 14)


def mirrors(C):
    for s in SIDES:
        arm = np.vstack([[(-0.965, 1.03, 1.42)], bezier((-0.95, 1.10, 1.42), (-0.93, 1.27, 1.40), (-0.93, 1.27, 1.44), (-0.93, 1.27, 1.50), 9), bezier((-0.93, 1.27, 1.66), (-0.93, 1.27, 1.75), (-0.95, 1.22, 1.75), (-0.99, 1.00, 1.70), 9)])
        C.tube("enamel", arm, 0.011, copies=[s])
        turn = s @ move(-0.955, 1.205, 1.565) @ Matrix.Rotation(0.12, 4, "Z")
        C.add("body", mesh(prism(rect(-0.092, 0.092, -0.135, 0.135, 0.03), -0.022, 0.030, "x"), 0.012), copies=[turn])
        C.add("headlamp", mesh(prism(rect(-0.080, 0.080, -0.122, 0.122, 0.025), -0.026, -0.02, "x")), copies=[turn])


def interior(C):
    """窓越しに見える座席とハンドル"""
    for x in (-1.62, -2.42):
        for s in SIDES:
            C.add("plastic", mesh(box((x, x + 0.44), (0.40, 0.88), (0.80, 1.02)), 0.04, 2, 0.2), copies=[s])
            C.add("plastic", mesh(prism([(x, 1.0), (x + 0.10, 1.0), (x + 0.02, 1.52), (x - 0.07, 1.52)], 0.42, 0.86), 0.03, 2, 0.2), copies=[s])
    C.add("plastic", mesh(box((-1.05, -2.58), (-0.33, 0.33), (0.78, 1.12)), 0.04, 2, 0.2))
    C.add("plastic", mesh(box((-1.00, -1.14), (-1.0, 1.0), (1.05, 1.36)), 0.02, 2, 0.2))
    a = np.linspace(0, 2 * math.pi, 28)
    C.tube("plastic", [(-1.27 - 0.10 * math.sin(t), 0.62 + 0.19 * math.cos(t), 1.34 + 0.16 * math.sin(t)) for t in a], 0.013)
    C.tube("plastic", [(-1.10, 0.62, 1.22), (-1.27, 0.62, 1.34)], 0.02)


def vehicle(out):
    C = Car()
    for part in (wheels, hood, tub, cabin, doors, cargo, ring, rear, under, mirrors, interior):
        part(C)
    C.B.bake_ao(rays=64, dist=0.45, strength=0.8)
    C.B.write(out)
    return C.B

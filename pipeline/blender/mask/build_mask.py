"""Hero gold burial mask (area 8), in work.  Blender 4.5 + MPFB v2.0.18 (CC0 base mesh), build time only.

Run:  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/mask/build_mask.py

What it follows: the approved pictures T-F (Anchor Mask) and S11.  They show a serene gold face with lapis brows
and kohl lines, ears, a tall round hood covered by a net of lapis squares in gold cells (a small gold star in
each, some cells empty), a gold brow band with one raised five-point star, a row of coloured bars at the hood's
lower edge, strands of gold tubes and lapis beads under the ears, and a broad collar of teardrop inlays.
No striped headcloth, no cobra, no vulture, no beard (kit/06-ASSETS.md: no copy of a real mask).

The face, ears and neck start from MPFB's CC0 human.  Nothing from Blender Studio's Human Base Meshes is used.
Everything else is made here by code.  The three maps are painted in texel space with numpy from the same
measurements that place the geometry, so every inlay edge is exact and nothing is baked from a heavy scene.

Writes public/assets/burial/mask/{mask.glb, mask_albedo.png, mask_normal.png, mask_orm.png, manifest.json}.
One mesh, one material (one draw call), no emissive.  The model is exported lying face-up (+y), crown to -z,
collar to +z, origin at the bounds' centre, life size in metres.
"""
import hashlib
import json
import math
import os
import struct
import sys
import zlib

import bmesh
import bpy
import numpy as np
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "burial", "mask")
RES = 2048
SEED = 8
BODY_HEIGHT_M = 1.75

# ---- atlas rectangles (u0, v0, u1, v1), Blender UV space (v up) ----
R_FACE = (0.000, 0.600, 0.620, 1.000)
R_COLLAR = (0.625, 0.605, 0.995, 0.995)
R_HOOD = (0.000, 0.000, 1.000, 0.420)
R_BAND = (0.010, 0.440, 0.560, 0.500)
R_STRAND = (0.020, 0.520, 0.160, 0.590)
R_STAR = (0.200, 0.520, 0.270, 0.590)
R_EYE = (0.300, 0.510, 0.390, 0.600)
R_SWATCH = (0.600, 0.440, 0.980, 0.580)

FACE_RHO = 0.09          # metres per radian of the face chart
FACE_THETA_MAX = 2.1     # the chart holds +-120 degrees; what lies behind is under the hood


def rect_uv(rect, a, b):
    return (rect[0] + (rect[2] - rect[0]) * a, rect[1] + (rect[3] - rect[1]) * b)


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


# =====================================================================================================
# 1. MPFB human -> head, ears, neck
# =====================================================================================================
def make_human():
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties as HOP
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    bm = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=False, scale=0.1)
    # A young king, lean and even in the face: the pictures show a smooth, calm, slightly long face.
    for k, v in (("gender", 0.85), ("age", 0.42), ("muscle", 0.5), ("weight", 0.42), ("proportions", 0.6), ("height", 0.5),
                 ("african", 0.34), ("caucasian", 0.33), ("asian", 0.33)):
        HOP.set_value(k, v, entity_reference=bm)
    TargetService.reapply_macro_details(bm)
    td = LocationService.get_mpfb_data("targets")
    targets = [
        ("head/head-oval.target.gz", 0.6),
        ("cheek/l-cheek-bones-incr.target.gz", 0.45), ("cheek/r-cheek-bones-incr.target.gz", 0.45),
        ("chin/chin-bones-incr.target.gz", 0.3), ("chin/chin-prominent-incr.target.gz", 0.2),
        ("eyes/l-eye-scale-incr.target.gz", 0.45), ("eyes/r-eye-scale-incr.target.gz", 0.45),
        ("eyes/l-eye-height2-incr.target.gz", 0.25), ("eyes/r-eye-height2-incr.target.gz", 0.25),
        ("nose/nose-scale-horiz-incr.target.gz", 0.25), ("nose/nose-width2-incr.target.gz", 0.3),
        ("mouth/mouth-lowerlip-volume-incr.target.gz", 0.5), ("mouth/mouth-upperlip-volume-incr.target.gz", 0.35),
        ("mouth/mouth-scale-horiz-incr.target.gz", 0.15),
        ("neck/neck-scale-horiz-incr.target.gz", 0.2), ("neck/neck-scale-depth-incr.target.gz", 0.2),
    ]
    n = 0
    for rel, w in targets:
        p = os.path.join(td, rel)
        if os.path.exists(p):
            TargetService.load_target(bm, p, weight=w)
            n += 1
    print(f"[mask] applied {n}/{len(targets)} targets")
    return bm


def read_human(ob):
    """Body faces (helpers masked out) and the eye helpers' centres, in metres, feet at z = 0."""
    mw = ob.matrix_world.copy()
    mods = [m for m in ob.modifiers if m.type == "MASK"]
    # eye helpers: read with the masks off
    for m in mods:
        m.show_viewport = False
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    eyes = []
    for gn in ("helper-l-eye", "helper-r-eye"):
        g = ob.vertex_groups.get(gn)
        pts = [mw @ v.co for v in me.vertices if any(q.group == g.index and q.weight > 0.5 for q in v.groups)]
        c = sum(pts, Vector()) / len(pts)
        eyes.append((np.array(c), float(np.mean([(q - c).length for q in pts]))))
    ev.to_mesh_clear()
    for m in mods:
        m.show_viewport = True
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    V = np.array([np.array(mw @ v.co) for v in me.vertices])
    F = [tuple(p.vertices) for p in me.polygons]
    ev.to_mesh_clear()
    z0 = V[:, 2].min()
    k = BODY_HEIGHT_M / (V[:, 2].max() - z0)
    V = (V - np.array([0, 0, z0])) * k
    eyes = [((c - np.array([0, 0, z0])) * k, r * k) for c, r in eyes]
    print(f"[mask] human scale factor {k:.4f}, body verts {len(V)}, faces {len(F)}")
    return V, F, eyes


# =====================================================================================================
# 2. Geometry
# =====================================================================================================
class Parts:
    def __init__(self):
        self.v, self.f, self.uv, self.flat = [], [], [], []

    def add_face(self, pts, uvs, flat=False):
        base = len(self.v)
        self.v.extend([tuple(map(float, p)) for p in pts])
        self.f.append(tuple(range(base, base + len(pts))))
        self.uv.append([tuple(map(float, q)) for q in uvs])
        self.flat.append(flat)

    def add_grid(self, P, UV):
        """P[j][i]: i runs to the viewer's right, j runs up, seen from outside."""
        for j in range(len(P) - 1):
            for i in range(len(P[0]) - 1):
                self.add_face([P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]],
                              [UV[j][i], UV[j][i + 1], UV[j + 1][i + 1], UV[j + 1][i]])


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    human = make_human()
    V, F, eyes = read_human(human)
    L = {}   # every measure the painter needs

    # ---- landmarks, measured from the mesh ----
    eye_c = [e[0] for e in eyes]
    eye_r = float(np.mean([e[1] for e in eyes]))
    z_eye = float(np.mean([c[2] for c in eye_c]))
    z_top = float(V[:, 2].max())
    head = V[V[:, 2] > z_eye - 0.02]
    skull = V[V[:, 2] > z_eye + 0.05]
    hw = float(np.abs(skull[:, 0]).max())
    y_front, y_back = float(skull[:, 1].min()), float(head[:, 1].max())
    cyf = 0.5 * (y_front + y_back)
    mid = V[(np.abs(V[:, 0]) < 0.015) & (V[:, 2] > z_eye - 0.17) & (V[:, 2] < z_eye - 0.08)]
    chin_tip = mid[np.argmin(mid[:, 1])]
    z_chin = float(chin_tip[2]) - 0.018
    z_n = z_chin - 0.045                      # the collar's inner rim, on the neck
    ring = V[(np.abs(V[:, 2] - z_n) < 0.012) & (np.hypot(V[:, 0], V[:, 1] - cyf) < 0.11)]
    cyn = 0.5 * (float(ring[:, 1].min()) + float(ring[:, 1].max()))
    rn_x, rn_y = float(np.abs(ring[:, 0]).max()), 0.5 * (float(ring[:, 1].max()) - float(ring[:, 1].min()))
    earband = V[(V[:, 2] > z_eye - 0.04) & (V[:, 2] < z_eye + 0.035)]
    ear_out = earband[np.argmax(np.abs(earband[:, 0]))]
    phi_ear = math.atan2(abs(ear_out[0]), -(ear_out[1] - cyf))
    print(f"[mask] z_eye {z_eye:.3f} z_top {z_top:.3f} hw {hw:.3f} y_front {y_front:.3f} y_back {y_back:.3f} chin {z_chin:.3f} "
          f"neck r {rn_x:.3f}/{rn_y:.3f} ear x {abs(ear_out[0]):.3f} phi_ear {math.degrees(phi_ear):.1f} eye r {eye_r:.4f}")

    # ---- hood (tall round, down the back and sides to the collar) ----
    z_b = z_eye + 0.047                       # lower edge of the brow band
    z_eq = z_eye + 0.050                      # widest level
    z_low = z_n - 0.020
    hx = max(hw + 0.017, abs(float(ear_out[0])) + 0.005)
    hy_front, hy_back = (cyf - y_front) + 0.005, (y_back - cyf) + 0.038
    hcy = cyf + 0.5 * (hy_back - hy_front)
    hy = 0.5 * (hy_front + hy_back)
    Hd = (z_top + 0.082) - z_eq
    Rarc = 0.5 * (Hd + 0.5 * (hx + hy))
    m_eq = z_eq - z_low
    M = m_eq + 0.5 * math.pi * Rarc
    phi_a = max(math.radians(94.0), phi_ear + math.radians(4.0))
    phi_b = phi_a + math.radians(15.0)

    def hood_p(phi, m, off=0.0, shrink=1.0):
        if m <= m_eq:
            k, z = 1.0, z_low + m
        else:
            a = min((m - m_eq) / Rarc, 0.5 * math.pi)
            k, z = math.cos(a) ** 0.72, z_eq + Hd * math.sin(a)
        return ((hx * k + off) * shrink * math.sin(phi), hcy - (hy * k + off) * shrink * math.cos(phi), z)

    def m_edge(phi):
        t = float(sstep(phi_a, phi_b, abs(phi)))
        return (z_b - z_low) * (1.0 - t)

    BW = 0.030
    NPHI, NJ = 72, 18
    phis = [-math.pi + 2 * math.pi * i / NPHI for i in range(NPHI + 1)]
    P = Parts()
    hood_uv = lambda phi, m: rect_uv(R_HOOD, (phi + math.pi) / (2 * math.pi), m / M)
    rows, uvs = [], []
    for j in range(NJ + 1):
        t = j / NJ
        rows.append([hood_p(ph, m_edge(ph) + BW + (M - m_edge(ph) - BW) * t) for ph in phis])
        uvs.append([hood_uv(ph, m_edge(ph) + BW + (M - m_edge(ph) - BW) * t) for ph in phis])
    P.add_grid(rows, uvs)
    # the band along the opening's edge, raised 3 mm, and a lip turned in toward the head
    OFF = 0.003
    fr = lambda ph: (ph + math.pi) / (2 * math.pi)
    b_rows = [[hood_p(ph, m_edge(ph), OFF) for ph in phis],
              [hood_p(ph, m_edge(ph) + BW * 0.86, OFF) for ph in phis],
              [hood_p(ph, m_edge(ph) + BW, 0.0) for ph in phis]]
    b_uvs = [[rect_uv(R_BAND, fr(ph), v) for ph in phis] for v in (0.0, 0.86, 1.0)]
    P.add_grid(b_rows, b_uvs)
    lip_rows = [[hood_p(ph, m_edge(ph), OFF, 0.42) for ph in phis], [hood_p(ph, m_edge(ph), OFF) for ph in phis]]
    lip_uvs = [[rect_uv(R_SWATCH, fr(ph), v) for ph in phis] for v in (0.1, 0.9)]
    P.add_grid(lip_rows, lip_uvs)

    # ---- the raised five-point star at the band's middle ----
    c0 = np.array(hood_p(0.0, m_edge(0.0) + BW * 0.5, OFF))
    up = np.array(hood_p(0.0, m_edge(0.0) + BW, OFF)) - np.array(hood_p(0.0, m_edge(0.0), OFF))
    up /= np.linalg.norm(up)
    xr = np.array([1.0, 0.0, 0.0])
    nrm = np.cross(xr, up)                     # points out of the face side (-y)
    SR, SI = 0.0195, 0.0080
    tip = c0 + nrm * 0.0075
    ring_pts, ring_uv = [], []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = SR if i % 2 == 0 else SI
        ring_pts.append(c0 + xr * r * math.cos(a) + up * r * math.sin(a) + nrm * 0.0015)
        ring_uv.append(rect_uv(R_STAR, 0.5 + 0.46 * r / SR * math.cos(a), 0.5 + 0.46 * r / SR * math.sin(a)))
    for i in range(10):
        j = (i + 1) % 10
        P.add_face([tip, ring_pts[i], ring_pts[j]], [rect_uv(R_STAR, 0.5, 0.5), ring_uv[i], ring_uv[j]], flat=True)
        P.add_face([ring_pts[i], ring_pts[i] - nrm * 0.006, ring_pts[j] - nrm * 0.006, ring_pts[j]],
                   [ring_uv[i], ring_uv[i], ring_uv[j], ring_uv[j]], flat=True)

    # ---- collar: a broad shallow dish on the chest and shoulders ----
    C_RX, C_RF, C_RB = 0.176, 0.150, 0.118
    def collar_r(phi, s):
        cf = math.cos(phi)
        ro_y = C_RF if cf > 0 else C_RB
        ro = 1.0 / math.sqrt((math.sin(phi) / C_RX) ** 2 + (cf / ro_y) ** 2)
        ri = 0.97 / math.sqrt((math.sin(phi) / rn_x) ** 2 + (cf / rn_y) ** 2)
        return ri + (ro - ri) * s, ri, ro

    def collar_drop(phi):
        cf = math.cos(phi)
        return 0.050 + (0.034 if cf > 0 else 0.030) * cf

    def collar_p(phi, s, dz=0.0, dr=0.0):
        r, _, _ = collar_r(phi, s)
        r += dr
        return (r * math.sin(phi), cyn - r * math.cos(phi), z_n - collar_drop(phi) * (max(s, 0.0) ** 1.25) + dz)

    def collar_z_at(x, y):
        phi = math.atan2(x, -(y - cyn))
        r = math.hypot(x, y - cyn)
        _, ri, ro = collar_r(phi, 0.0)
        s = min(max((r - ri) / (ro - ri), 0.0), 1.0)
        return z_n - collar_drop(phi) * (s ** 1.25)

    def collar_uv(phi, s):
        rho = 0.5 * (0.22 + 0.78 * s) * 0.98
        return rect_uv(R_COLLAR, 0.5 + rho * math.sin(phi), 0.5 - rho * math.cos(phi))

    NC, NS = 72, 9
    cph = [-math.pi + 2 * math.pi * i / NC for i in range(NC + 1)]
    c_rows = [[collar_p(ph, 0.93, dz=-0.012) for ph in cph], [collar_p(ph, 1.0, dz=-0.007, dr=0.001) for ph in cph]]
    c_uvs = [[rect_uv(R_SWATCH, fr(ph), 0.94) for ph in cph], [rect_uv(R_SWATCH, fr(ph), 0.98) for ph in cph]]
    P.add_grid(c_rows, c_uvs)
    c_rows = [[collar_p(ph, 1.0, dz=-0.007, dr=0.001) for ph in cph], [collar_p(ph, 1.0) for ph in cph]]
    c_uvs = [[collar_uv(ph, 1.0) for ph in cph], [collar_uv(ph, 1.0) for ph in cph]]
    P.add_grid(c_rows, c_uvs)
    c_rows = [[collar_p(ph, 1.0 - j / NS) for ph in cph] for j in range(NS + 1)]
    c_uvs = [[collar_uv(ph, 1.0 - j / NS) for ph in cph] for j in range(NS + 1)]
    P.add_grid(c_rows, c_uvs)
    # a short upturned inner rim that hugs the neck
    c_rows = [[collar_p(ph, 0.0) for ph in cph], [collar_p(ph, 0.0, dz=0.006, dr=-0.004) for ph in cph]]
    c_uvs = [[collar_uv(ph, 0.0) for ph in cph], [collar_uv(ph, -0.04) for ph in cph]]
    P.add_grid(c_rows, c_uvs)

    # ---- strands under each ear: gold tubes with lapis beads ----
    NSIDE, UNITS = 6, 5
    RT, RB_ = 0.0034, 0.0050
    prof = [(0.00, RB_ * 0.55), (0.07, RB_), (0.19, RB_), (0.26, RB_ * 0.55), (0.26, RT * 1.3), (0.32, RT * 1.3), (0.32, RT), (1.00, RT)]
    z_s_top = z_eye - 0.030
    for side in (-1, 1):
        for k in range(5):
            ph = side * math.radians(66.0 + 7.5 * k)
            rr = abs(float(ear_out[0])) - 0.004 + 0.002 * k
            sx, sy = rr * math.sin(ph), cyf - rr * 1.02 * math.cos(ph)
            z_bot = collar_z_at(sx, sy) - 0.004
            top = z_s_top - 0.004 * abs(k - 2)
            ul = (top - z_bot) / UNITS
            for u in range(UNITS):
                g_rows, g_uvs = [], []
                for (pp, r) in prof:
                    z = z_bot + (u + pp) * ul
                    g_rows.append([(sx + r * math.sin(al), sy - r * math.cos(al), z) for al in [2 * math.pi * i / NSIDE for i in range(NSIDE + 1)]])
                    g_uvs.append([rect_uv(R_STRAND, pp, 1.0 - i / NSIDE) for i in range(NSIDE + 1)])
                P.add_grid(g_rows, g_uvs)

    # ---- eyeballs ----
    for c in eye_c:
        NA, NB = 7, 12
        e_rows, e_uvs = [], []
        for j in range(NB + 1):
            b = 2 * math.pi * j / NB
            row, ruv = [], []
            for i in range(NA + 1):
                a = math.pi * 0.62 * i / NA
                row.append((c[0] + eye_r * math.sin(a) * math.cos(b), c[1] - eye_r * math.cos(a), c[2] + eye_r * math.sin(a) * math.sin(b)))
                ruv.append(rect_uv(R_EYE, 0.5 + 0.48 * math.sin(a) * math.cos(b), 0.5 + 0.48 * math.sin(a) * math.sin(b)))
            e_rows.append(row)
            e_uvs.append(ruv)
        P.add_grid(e_rows, e_uvs)

    # ---- head, ears, neck from the MPFB mesh ----
    z_cut = z_n - 0.030
    face_h = (R_FACE[3] - R_FACE[1]) / (R_FACE[2] - R_FACE[0]) * (2 * FACE_THETA_MAX * FACE_RHO)   # equal texel scale both ways
    z_face0 = z_b + 0.036 - face_h
    def face_uv(p):
        th = math.atan2(p[0], -(p[1] - cyf))
        return th, rect_uv(R_FACE, 0.5 + th / (2 * FACE_THETA_MAX), (p[2] - z_face0) / face_h)
    gold_pt = rect_uv(R_SWATCH, 0.5, 0.96)
    kept = 0
    edge_count = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]):
            e = (min(a, b), max(a, b))
            edge_count[e] = edge_count.get(e, 0) + 1
    for f in F:
        pts = V[list(f)]
        if pts[:, 2].min() < z_cut or pts[:, 2].min() > z_b + 0.030:
            continue
        if np.hypot(pts[:, 0], pts[:, 1] - cyn).max() > 0.125 and pts[:, 2].max() < z_n + 0.005:
            continue
        ths = [face_uv(p) for p in pts]
        if min(abs(t[0]) for t in ths) > phi_b + math.radians(8.0):
            continue
        if max(abs(t[0]) for t in ths) > FACE_THETA_MAX or pts[:, 2].min() < z_face0:
            P.add_face(pts, [gold_pt] * len(f))
        else:
            P.add_face(pts, [t[1] for t in ths])
        kept += 1
    print(f"[mask] MPFB faces kept {kept}")

    # eye openings: the body mesh's open edges near each eye, as loops in face-chart coordinates
    bverts = set()
    for (a, b), n in edge_count.items():
        if n == 1:
            bverts.add(a)
            bverts.add(b)
    eye_loops = []
    for c in eye_c:
        idx = [i for i in bverts if np.linalg.norm(V[i] - c) < 0.028]
        nxt = {}
        for (a, b), n in edge_count.items():
            if n == 1 and a in idx and b in idx:
                nxt.setdefault(a, []).append(b)
                nxt.setdefault(b, []).append(a)
        loop = []
        if nxt:
            start = next(iter(nxt))
            prev, cur = None, start
            while True:
                loop.append(cur)
                cand = [q for q in nxt[cur] if q != prev]
                if not cand:
                    break
                prev, cur = cur, cand[0]
                if cur == start or len(loop) > 400:
                    break
        eye_loops.append([[float(face_uv(V[i])[1][0]), float(face_uv(V[i])[1][1])] for i in loop])
        print(f"[mask] eye opening loop: {len(loop)} points")

    # ---- one mesh ----
    me = bpy.data.meshes.new("burial_mask")
    me.from_pydata(P.v, [], P.f)
    uvl = me.uv_layers.new(name="UVMap")
    li = 0
    for fi, poly in enumerate(me.polygons):
        poly.use_smooth = not P.flat[fi]
        for q in P.uv[fi]:
            uvl.data[li].uv = q
            li += 1
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    # upright (face -Y, crown +Z) -> lying so the exporter's y-up turn gives face +y, crown -z
    lo = np.array([min(v.co[i] for v in bm.verts) for i in range(3)])
    hi = np.array([max(v.co[i] for v in bm.verts) for i in range(3)])
    ctr = 0.5 * (lo + hi)
    for v in bm.verts:
        x, y, z = v.co.x - ctr[0], v.co.y - ctr[1], v.co.z - ctr[2]
        v.co = (x, z, -y)
    bm.to_mesh(me)
    tris = len(bm.faces)
    bm.free()
    ob = bpy.data.objects.new("burial_mask", me)
    bpy.context.scene.collection.objects.link(ob)
    mat = bpy.data.materials.new("burial_mask_mat")
    me.materials.append(mat)
    size = hi - lo
    print(f"[mask] tris {tris}, upright size x {size[0]:.3f} y {size[1]:.3f} z {size[2]:.3f}")

    L.update(dict(M=M, m_eq=m_eq, Rarc=Rarc, hx=hx, hy=hy, BW=BW, z_low=z_low, z_n=z_n, eye_loops=eye_loops,
                  face_px_per_m=(R_FACE[2] - R_FACE[0]) * RES / (2 * FACE_THETA_MAX * FACE_RHO),
                  eye_uv=[[float(face_uv(c)[1][0]), float(face_uv(c)[1][1])] for c in eye_c], eye_r=eye_r))
    return ob, tris, size, L


# =====================================================================================================
# 3. Maps, painted in texel space
# =====================================================================================================
GOLD = np.array([0.960, 0.780, 0.420])
LAPIS = np.array([0.110, 0.150, 0.500])
LAPIS_D = np.array([0.075, 0.100, 0.380])
TURQ = np.array([0.200, 0.640, 0.640])
CARN = np.array([0.690, 0.150, 0.095])
DARK = np.array([0.050, 0.048, 0.060])
WHITE = np.array([0.900, 0.870, 0.790])
IRIS = np.array([0.110, 0.065, 0.040])


def hashf(ix, iy, seed=0):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF).astype(np.float32) / 65535.0


def worley(X, Y, cell, seed):
    gx, gy = np.floor(X / cell), np.floor(Y / cell)
    best = np.full(X.shape, 9.0, dtype=np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx, cy = gx + dx, gy + dy
            px = (cx + 0.15 + 0.7 * hashf(cx, cy, seed)) * cell
            py = (cy + 0.15 + 0.7 * hashf(cx, cy, seed + 7)) * cell
            best = np.minimum(best, np.hypot(X - px, Y - py) / cell)
    return best


def vnoise(X, Y, cell, seed):
    gx, gy = np.floor(X / cell), np.floor(Y / cell)
    fx, fy = X / cell - gx, Y / cell - gy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = hashf(gx, gy, seed), hashf(gx + 1, gy, seed)
    c, d = hashf(gx, gy + 1, seed), hashf(gx + 1, gy + 1, seed)
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy


def star_mask(dx, dy, R, k=0.42):
    """Five-point star, tip up; dx right, dy up; returns signed margin in the units of dx (positive inside)."""
    a = math.pi / 5
    th = np.arctan2(dy, dx) - math.pi / 2
    t = np.mod(th, 2 * a)
    psi = np.minimum(t, 2 * a - t)
    edge = R * k * math.sin(a) / (k * math.sin(a) * np.cos(psi) + (1 - k * math.cos(a)) * np.sin(psi))
    return edge - np.hypot(dx, dy)


def seg_margin(px, py, pts, widths):
    """Largest (half-width - distance) over a polyline with a half-width at each point."""
    best = np.full(px.shape, -1e9, dtype=np.float32)
    for (ax, ay), (bx, by), wa, wb in zip(pts[:-1], pts[1:], widths[:-1], widths[1:]):
        vx, vy = bx - ax, by - ay
        t = np.clip(((px - ax) * vx + (py - ay) * vy) / max(vx * vx + vy * vy, 1e-9), 0, 1)
        d = np.hypot(px - (ax + t * vx), py - (ay + t * vy))
        best = np.maximum(best, wa + (wb - wa) * t - d)
    return best


def inside_poly(px, py, poly):
    ins = np.zeros(px.shape, dtype=bool)
    n = len(poly)
    for i in range(n):
        ax, ay = poly[i]
        bx, by = poly[(i + 1) % n]
        if ay == by:
            continue
        cond = ((ay > py) != (by > py)) & (px < (bx - ax) * (py - ay) / (by - ay) + ax)
        ins ^= cond
    return ins


def paint(L):
    yy, xx = np.mgrid[0:RES, 0:RES].astype(np.float32)
    U = (xx + 0.5) / RES
    Vb = 1.0 - (yy + 0.5) / RES               # Blender v: up
    alb = np.empty((RES, RES, 3), dtype=np.float32)
    alb[:] = GOLD
    rough = np.full((RES, RES), 0.36, dtype=np.float32)
    metal = np.full((RES, RES), 0.88, dtype=np.float32)
    ao = np.ones((RES, RES), dtype=np.float32)
    inlay = np.zeros((RES, RES), dtype=np.float32)   # 1 where stone, 0 where gold
    hgt = np.zeros((RES, RES), dtype=np.float32)     # relief of the inlay work, in mm-like units

    def put(mask, colour, rgh, mtl=0.0, depth=-0.6):
        m = np.clip(mask, 0.0, 1.0)[..., None]
        alb[:] = alb * (1 - m) + colour * m
        mm = m[..., 0]
        rough[:] = rough * (1 - mm) + rgh * mm
        metal[:] = metal * (1 - mm) + mtl * mm
        inlay[:] = np.maximum(inlay * (1 - mm), mm) if mtl == 0.0 else inlay * (1 - mm)
        hgt[:] = hgt * (1 - mm) + depth * mm

    def local(rect):
        a = (U - rect[0]) / (rect[2] - rect[0])
        b = (Vb - rect[1]) / (rect[3] - rect[1])
        return a, b, (a >= 0) & (a <= 1) & (b >= 0) & (b <= 1)

    # ---------------- hood: the net of lapis squares, each with a small gold star ----------------
    a, b, ins = local(R_HOOD)
    M, hx, hy = L["M"], L["hx"], L["hy"]
    circ = 2 * math.pi * 0.5 * (hx + hy)
    NCELL = 30
    cell_m = circ / NCELL
    m = b * M
    px_m_u = (R_HOOD[2] - R_HOOD[0]) * RES / circ
    px_m_v = (R_HOOD[3] - R_HOOD[1]) * RES / M
    cu = a * NCELL
    cv = (m - 0.046) / cell_m
    iu, iv = np.floor(cu), np.floor(cv)
    fu, fv = cu - iu - 0.5, cv - iv - 0.5              # -0.5..0.5 in the cell
    WALL = 0.105
    edge_px = (0.5 - WALL - np.maximum(np.abs(fu) * 1.0, np.abs(fv))) * cell_m * min(px_m_u, px_m_v)
    sq = np.clip(edge_px + 0.5, 0, 1)
    rnd = hashf(iu, iv, SEED)
    empty = rnd < 0.11
    pale = rnd > 0.80
    net = ins & (m > 0.046) & (m < M - 0.030)
    col = np.where(empty[..., None], DARK, np.where(pale[..., None], LAPIS * 1.12, np.where((rnd > 0.45)[..., None], LAPIS, LAPIS_D)))
    put(sq * net, col, 0.42, 0.0, -0.55)
    rough[net & empty & (sq > 0.5)] = 0.75
    hgt[net & empty & (sq > 0.5)] = -1.3
    ao[net & empty & (sq > 0.5)] = 0.55
    st = star_mask(fu * cell_m, fv * cell_m, cell_m * 0.23) * min(px_m_u, px_m_v)
    put(np.clip(st + 0.5, 0, 1) * net * (~empty), GOLD, 0.30, 0.88, 0.25)
    # the row of coloured bars at the lower edge
    NBAR = 84
    bu = a * NBAR
    bi = np.floor(bu)
    bf = np.abs(bu - bi - 0.5)
    bar_edge = np.minimum((0.36 - bf) * circ / NBAR * px_m_u, np.minimum((m - 0.012), (0.038 - m)) * px_m_v)
    bcol = np.where((np.mod(bi, 3) == 0)[..., None], TURQ, np.where((np.mod(bi, 3) == 1)[..., None], LAPIS, CARN))
    put(np.clip(bar_edge + 0.5, 0, 1) * ins, bcol, 0.40, 0.0, -0.5)
    # gold lines that bound the bars, and a plain gold crown disc at the very top
    line = ins & (((m > 0.004) & (m < 0.009)) | ((m > 0.041) & (m < 0.045)))
    hgt[line] = 0.5

    # ---------------- band: plain gold with two raised rims ----------------
    a, b, ins = local(R_BAND)
    rim = ins & (((b > 0.06) & (b < 0.16)) | ((b > 0.72) & (b < 0.82)))
    hgt[rim] = 0.6

    # ---------------- strands: lapis bead, gold ring, gold tube ----------------
    a, b, ins = local(R_STRAND)
    put(ins & (a < 0.262), LAPIS, 0.38, 0.0, 0.0)
    hgt[ins & (a > 0.27) & (a < 0.315)] = 0.3

    # ---------------- the lip turned in under the hood's edge: it lies in the hood's own shade ----------------
    a, b, ins = local(R_SWATCH)
    shade = np.where(ins & (b < 0.92), np.clip(0.30 + 0.70 * sstep(0.35, 0.90, b), 0, 1), 1.0).astype(np.float32)
    alb *= shade[..., None]
    ao *= shade
    # ---------------- star: plain gold, the facets are geometry ----------------
    # ---------------- eye: ivory white, dark iris ----------------
    a, b, ins = local(R_EYE)
    r = np.hypot(a - 0.5, b - 0.5) / 0.48
    px_e = (R_EYE[2] - R_EYE[0]) * RES * 0.48
    put(ins, WHITE, 0.22, 0.0, 0.0)
    put(np.clip((0.50 - r) * px_e + 0.5, 0, 1) * ins, IRIS, 0.12, 0.0, 0.0)
    put(np.clip((0.22 - r) * px_e + 0.5, 0, 1) * ins, np.array([0.012, 0.010, 0.010]), 0.10, 0.0, 0.0)

    # ---------------- collar: rows of teardrops ----------------
    a, b, ins = local(R_COLLAR)
    dx, dy = a - 0.5, b - 0.5
    rho = np.hypot(dx, dy) / (0.5 * 0.98)
    s = (rho - 0.22) / 0.78
    phi = np.arctan2(dx, -dy)
    px_s = (R_COLLAR[2] - R_COLLAR[0]) * RES * 0.5 * 0.98 * 0.78      # px per unit of s
    ring_c = ins & (s >= -0.03) & (s <= 1.0)

    def drops(s0, s1, count, colours, width, tip_in=True):
        t = (s - s0) / (s1 - s0)
        cu_ = (phi + math.pi) / (2 * math.pi) * count
        ci = np.floor(cu_)
        ca = (cu_ - ci - 0.5) * 2.0                                   # -1..1 across the drop
        tt = np.clip(t if tip_in else 1 - t, 0.0, 1.0)
        w = width * (tt ** 0.55) * np.sqrt(np.clip(1.0 - tt ** 6, 0.0, 1.0))
        arc_px = (0.22 + 0.78 * s) * (0.5 * 0.98) * (R_COLLAR[2] - R_COLLAR[0]) * RES * 2 * math.pi / count / 2.0
        mrg = np.minimum((w - np.abs(ca)) * arc_px, np.minimum(t, 1 - t) * (s1 - s0) * px_s)
        colr = np.zeros(alb.shape, dtype=np.float32)
        for k, c in enumerate(colours):
            colr[np.mod(ci, len(colours)) == k] = c
        put(np.clip(mrg + 0.5, 0, 1) * ring_c * (t > 0) * (t < 1), colr, 0.40, 0.0, -0.5)

    drops(0.075, 0.300, 46, [TURQ], 0.80)
    lap = ring_c & (s > 0.335) & (s < 0.385)
    put(lap, LAPIS, 0.40, 0.0, -0.4)
    drops(0.450, 0.900, 32, [CARN, LAPIS, TURQ, LAPIS], 0.84)
    for s0, s1 in ((0.0, 0.05), (0.31, 0.325), (0.395, 0.41), (0.925, 1.0)):
        hgt[ring_c & (s > s0) & (s < s1)] = 0.5

    # ---------------- face: lapis brows and kohl lines, measured from the eye openings ----------------
    ppm = L["face_px_per_m"]
    for k, loop in enumerate(L["eye_loops"]):
        cu0, cv0 = L["eye_uv"][k]
        if len(loop) >= 8:
            poly = [((q[0]) * RES, (1.0 - q[1]) * RES) for q in loop]
        else:
            ex, ey = cu0 * RES, (1.0 - cv0) * RES
            poly = [(ex + 0.0155 * ppm * math.cos(t), ey + 0.0062 * ppm * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 24, endpoint=False)]
        xs, ys = [p[0] for p in poly], [p[1] for p in poly]
        sgn = 1.0 if cu0 > 0.5 * (R_FACE[0] + R_FACE[2]) else -1.0     # +1: the eye on the picture's right
        x_out = max(xs) if sgn > 0 else min(xs)
        x_in = min(xs) if sgn > 0 else max(xs)
        y_out = ys[xs.index(x_out)]
        y_top, y_bot = min(ys), max(ys)
        x0, x1 = int(min(xs) - 0.05 * ppm), int(max(xs) + 0.05 * ppm)
        y0, y1 = int(y_top - 0.04 * ppm), int(y_bot + 0.02 * ppm)
        wx, wy = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]
        closed = poly + [poly[0]]
        ring_m = seg_margin(wx, wy, closed, [0.0030 * ppm] * len(closed))
        ins_p = inside_poly(wx, wy, poly)
        mk = np.where(ins_p, 0.0, np.clip(ring_m + 0.5, 0, 1))
        # the line that runs on from the outer corner toward the temple
        tail = [(x_out - sgn * 0.002 * ppm, y_out), (x_out + sgn * 0.012 * ppm, y_out - 0.0010 * ppm), (x_out + sgn * 0.027 * ppm, y_out - 0.0005 * ppm)]
        mk = np.maximum(mk, np.clip(seg_margin(wx, wy, tail, [0.0030 * ppm, 0.0026 * ppm, 0.0016 * ppm]) + 0.5, 0, 1))
        # the brow: a long even arc above the eye, running on toward the temple
        span = abs(x_out - x_in)
        brow, bw_ = [], []
        for t in np.linspace(0.0, 1.0, 20):
            bx = x_in - sgn * 0.004 * ppm + sgn * t * (span + 0.030 * ppm)
            by = y_top - (0.0085 + 0.0065 * math.sin(math.pi * min(t * 1.25, 1.0)) - 0.004 * max(t - 0.7, 0) / 0.3) * ppm
            brow.append((bx, by))
            bw_.append((0.0034 - 0.0018 * max(t - 0.6, 0) / 0.4) * ppm)
        mk = np.maximum(mk, np.clip(seg_margin(wx, wy, brow, bw_) + 0.5, 0, 1))
        full = np.zeros((RES, RES), dtype=np.float32)
        full[y0:y1, x0:x1] = mk
        put(full, LAPIS, 0.40, 0.0, -0.35)

    # ---------------- hammered gold: shallow facets, large and even, never foil ----------------
    w1 = worley(xx, yy, 22.0, SEED)
    w2 = worley(xx, yy, 9.0, SEED + 3)
    lowf = vnoise(xx, yy, 96.0, SEED + 5)
    hammer = sstep(0.0, 0.85, w1) * 0.8 + sstep(0.0, 0.9, w2) * 0.14 + (lowf - 0.5) * 1.1
    gold_w = 1.0 - inlay
    H = hgt * 2.2 + hammer * (0.25 + 0.75 * gold_w)
    hx_ = (np.roll(H, -1, axis=1) - np.roll(H, 1, axis=1)) * 0.5
    hy_ = (np.roll(H, -1, axis=0) - np.roll(H, 1, axis=0)) * 0.5      # along rows, i.e. toward -v
    K = 0.34
    nx, ny = -K * hx_, K * hy_
    ln = np.sqrt(nx * nx + ny * ny + 1.0)
    nrm = np.stack([nx / ln, ny / ln, 1.0 / ln], axis=2)
    # gold: tone and satin move slowly with the hammer facets
    tone = 1.0 + (lowf - 0.5) * 0.06 - (np.clip(w1 * 1.25, 0, 1) ** 2 - 0.4) * 0.035
    alb *= (1.0 + (tone - 1.0) * gold_w)[..., None]
    rough += gold_w * ((lowf - 0.5) * 0.10 + (np.clip(w1 * 1.25, 0, 1) ** 2 - 0.4) * 0.05)
    # stone: slight cloud in the colour
    cloud = vnoise(xx, yy, 14.0, SEED + 9)
    alb *= (1.0 + inlay * (cloud - 0.5) * 0.22)[..., None]
    # occlusion: a soft dark seam where stone meets gold
    seam = np.clip(np.abs(np.roll(inlay, 2, axis=0) - np.roll(inlay, -2, axis=0)) + np.abs(np.roll(inlay, 2, axis=1) - np.roll(inlay, -2, axis=1)), 0, 1)
    ao *= 1.0 - 0.22 * seam
    return np.clip(alb, 0, 1), nrm * 0.5 + 0.5, np.stack([ao, np.clip(rough, 0.06, 1.0), np.clip(metal, 0, 1)], axis=2)


def write_png(path, rgb, step=1):
    a = np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)
    if step > 1:
        a = (np.clip(np.round(a.astype(np.float32) / step) * step, 0, 255)).astype(np.uint8)
    h, w, _ = a.shape
    best = None
    for ftype in (0, 1, 2):
        if ftype == 0:
            d = a
        elif ftype == 1:
            d = a.copy()
            d[:, 1:, :] = a[:, 1:, :] - a[:, :-1, :]
        else:
            d = a.copy()
            d[1:, :, :] = a[1:, :, :] - a[:-1, :, :]
        raw = np.concatenate([np.full((h, 1), ftype, dtype=np.uint8), d.reshape(h, w * 3)], axis=1).tobytes()
        comp = zlib.compress(raw, 9)
        if best is None or len(comp) < len(best):
            best = comp

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    with open(path, "wb") as fh:
        fh.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", best) + chunk(b"IEND", b""))
    return os.path.getsize(path)


def sha256(path):
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def main():
    os.makedirs(OUT, exist_ok=True)
    ob, tris, size, L = build()
    alb, nrm, orm = paint(L)
    files = {}
    for name, arr, step in (("mask_albedo.png", alb, 1), ("mask_normal.png", nrm, 1), ("mask_orm.png", orm, 2)):
        write_png(os.path.join(OUT, name), arr, step)
    glb = os.path.join(OUT, "mask.glb")
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
                              export_texcoords=True, export_normals=True, export_tangents=True, export_materials="PLACEHOLDER",
                              export_cameras=False, export_lights=False, export_animations=False)
    total = 0
    for name in ("mask.glb", "mask_albedo.png", "mask_normal.png", "mask_orm.png"):
        p = os.path.join(OUT, name)
        files[name] = {"bytes": os.path.getsize(p), "sha256": sha256(p)}
        total += files[name]["bytes"]
    manifest = {
        "id": "burial_mask",
        "state": "in work",
        "source": "MPFB v2.0.18 CC0 base mesh (face, ears, neck); all else made by pipeline/blender/mask/build_mask.py",
        "follows": ["T-F", "S11"],
        "triangles": tris,
        "drawCalls": 1,
        "materials": 1,
        "mapSize": RES,
        "emissive": False,
        "orientation": "lies face-up (+y), crown toward -z, collar toward +z, origin at the bounds' centre, metres",
        "boundsSize": [round(float(size[0]), 4), round(float(size[1]), 4), round(float(size[2]), 4)],
        "boundsSizeNote": "x across, y deep (face to back), z tall, as built upright; lying in the world these are x, height, length",
        "totalBytes": total,
        "files": files,
    }
    with open(os.path.join(OUT, "manifest.json"), "w") as fh:
        json.dump(manifest, fh, indent=2)
        fh.write("\n")
    print("[mask] MANIFEST " + json.dumps(manifest))


if __name__ == "__main__":
    main()

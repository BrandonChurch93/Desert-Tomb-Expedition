"""Build the Hero Giant Scorpion canonical parts (Round 6 Clay Pass 2 — S09/T-G proportions & silhouette).

Usage:
    blender --background --python pipeline/blender/scorpion/build_scorpion.py [-- --clay-only --hi-res --take r6_c4]
"""

import json
import math
import os
import sys

import bpy
import bmesh
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector, Euler

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "creatures", "scorpion")
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "scorpion_r7")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
CLAY_ONLY = "--clay-only" in argv
MEASURE_ONLY = "--measure-only" in argv
CLAY_HI_RES = "--hi-res" in argv
TAKE_TAG = "r7_c1"
if "--take" in argv:
    idx = argv.index("--take")
    if idx + 1 < len(argv):
        TAKE_TAG = argv[idx + 1]

# Synchronized rig dimensions (MUST match src/creatures/scorpion.ts — Round 6 S09/T-G proportions)
HIP_HEIGHT_M = 0.64
BODY_PITCH_RAD = 0.08
FEMUR_LENGTH_M = 1.98
TIBIA_LENGTH_M = 2.26
TAIL_LENGTHS = [0.64, 0.74, 0.84, 0.92, 0.98, 0.62]
TAIL_RADII = [0.39, 0.37, 0.35, 0.33, 0.31, 0.28]
CLAW_UPPER_LEN = 0.58
CLAW_FOREARM_LEN = 0.60

# Exact world/layout.json Area 7 flanking plinths relative to SCORPION_FIGHT_POS [0, -3.5, -98.8]:
PLINTHS_LOCAL = [
    ("Plinth, left 7",  (-3.45, 0.35,  2.40), (1.60, 0.70, 1.20)),
    ("Plinth, right 7", ( 3.45, 0.35,  2.40), (1.60, 0.70, 1.20)),
    ("Plinth, left 8",  (-3.45, 0.35, -1.10), (1.60, 0.70, 1.20)),
    ("Plinth, right 8", ( 3.45, 0.35, -1.10), (1.60, 0.70, 1.20)),
]


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name, parent=None):
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def three_to_blender(v):
    """Map Three.js (x, y, z) -> Blender Z-up (x, -z, y) so glTF export_yup=True restores (x, y, z)."""
    return Vector((v[0], -v[2], v[1]))


def blender_to_three(v):
    """Inverse map Blender Z-up (x, y, z) -> Three.js Y-up (x, z, -y)."""
    return Vector((v[0], v[2], -v[1]))


def make_mesh_object(name, bm, collection, material=None, split_marked_sharp=False):
    """Finalize bmesh with smooth organic shading; never flat-facet limbs, claws, or tail."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if material is not None:
        obj.data.materials.append(material)

    if split_marked_sharp:
        mod = obj.modifiers.new("PlateRims", "EDGE_SPLIT")
        mod.use_edge_angle = False
        mod.use_edge_sharp = True
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def add_lofted_tube(
    bm,
    centers,
    radii,
    radial_segs=22,
    cap_start=True,
    cap_end=True,
    keel_amp=0.0,
    keel_count=4.0,
    keel_full_ring=False,
    keel_power=1.8,
    flatten_bottom=0.0,
    top_arch=0.0,
    axis_hint=None,
    phase=0.0,
    dorsal_ridge_amp=0.0,
):
    """Build a smoothly shaded organic armoured lofted tube with rounded longitudinal keels."""
    n = len(centers)
    pts = [Vector(c) for c in centers]
    rings = []

    for i in range(n):
        if i == 0:
            tang = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            tang = (pts[-1] - pts[-2]).normalized()
        else:
            tang = (pts[i + 1] - pts[i - 1]).normalized()

        up_ref = Vector(axis_hint) if axis_hint is not None else Vector((0.0, 1.0, 0.0))
        if abs(tang.dot(up_ref)) > 0.94:
            up_ref = Vector((0.0, 0.0, 1.0))

        right = tang.cross(up_ref).normalized()
        up = right.cross(tang).normalized()

        rx, ry = radii[i]
        ring = []
        for s in range(radial_segs):
            a = (s / radial_segs) * math.tau + phase
            ca = math.cos(a)
            sa = math.sin(a)
            ridge = 1.0
            if keel_amp > 0.0:
                if keel_full_ring:
                    k = max(0.0, math.cos(a * keel_count)) ** keel_power
                    ridge += keel_amp * k
                elif sa > -0.25:
                    k = max(0.0, math.cos(a * keel_count)) ** keel_power
                    ridge += keel_amp * k * max(0.0, sa + 0.25)

            r_x = rx * ca * ridge
            r_y = ry * sa * ridge
            if sa < 0.0 and flatten_bottom > 0.0:
                r_y *= (1.0 - flatten_bottom)
            if sa > 0.0 and top_arch > 0.0:
                r_y += top_arch * (sa ** 2)
            if dorsal_ridge_amp > 0.0 and sa > 0.0:
                d_crest = math.exp(-((ca) * 3.8) ** 2) * (sa ** 1.4)
                r_y += dorsal_ridge_amp * d_crest
            p_three = pts[i] + right * r_x + up * r_y
            ring.append(bm.verts.new(three_to_blender(p_three)))
        rings.append(ring)

    for i in range(n - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            try:
                bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            except ValueError:
                pass

    if cap_start:
        c0 = bm.verts.new(three_to_blender(pts[0]))
        r0 = rings[0]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            try:
                bm.faces.new((c0, r0[sn], r0[s]))
            except ValueError:
                pass

    if cap_end:
        c1 = bm.verts.new(three_to_blender(pts[-1]))
        r1 = rings[-1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            try:
                bm.faces.new((c1, r1[s], r1[sn]))
            except ValueError:
                pass


def add_ellipsoid(bm, center_three, radii_three, u_segs=14, v_segs=10, rot_euler=(0.0, 0.0, 0.0)):
    cx, cy, cz = center_three
    rx, ry, rz = radii_three
    rot = Euler(rot_euler, "XYZ").to_matrix()
    rings = []
    top_v = bm.verts.new(three_to_blender(Vector((cx, cy, cz)) + rot @ Vector((0.0, ry, 0.0))))
    bot_v = bm.verts.new(three_to_blender(Vector((cx, cy, cz)) + rot @ Vector((0.0, -ry, 0.0))))
    for iv in range(1, v_segs):
        phi = (iv / v_segs) * math.pi
        sp = math.sin(phi)
        cp = math.cos(phi)
        ring = []
        for iu in range(u_segs):
            th = (iu / u_segs) * math.tau
            p_loc = Vector((rx * sp * math.cos(th), ry * cp, rz * sp * math.sin(th)))
            p_three = Vector((cx, cy, cz)) + rot @ p_loc
            ring.append(bm.verts.new(three_to_blender(p_three)))
        rings.append(ring)

    for iu in range(u_segs):
        iun = (iu + 1) % u_segs
        bm.faces.new((top_v, rings[0][iun], rings[0][iu]))
        bm.faces.new((bot_v, rings[-1][iu], rings[-1][iun]))
    for ir in range(len(rings) - 1):
        for iu in range(u_segs):
            iun = (iu + 1) % u_segs
            bm.faces.new((rings[ir][iu], rings[ir][iun], rings[ir + 1][iun], rings[ir + 1][iu]))


def add_claw_tip(bm, base_three, tip_three, base_r=0.028, segs=8):
    b = Vector(base_three)
    t = Vector(tip_three)
    axis = t - b
    if axis.length < 1e-5:
        return
    tang = axis.normalized()
    up_ref = Vector((0.0, 1.0, 0.0)) if abs(tang.y) < 0.9 else Vector((1.0, 0.0, 0.0))
    r1 = tang.cross(up_ref).normalized()
    r2 = tang.cross(r1).normalized()
    ring = []
    for s in range(segs):
        a = (s / segs) * math.tau
        p = b + (r1 * math.cos(a) + r2 * math.sin(a)) * base_r
        ring.append(bm.verts.new(three_to_blender(p)))
    tip_v = bm.verts.new(three_to_blender(t))
    base_v = bm.verts.new(three_to_blender(b))
    for s in range(segs):
        sn = (s + 1) % segs
        try:
            bm.faces.new((ring[s], ring[sn], tip_v))
            bm.faces.new((base_v, ring[sn], ring[s]))
        except ValueError:
            pass


def add_overlapping_plate(bm, z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift, thickness=0.088, arc_segs=28):
    """Hard overlapping tergite plate with crisp raised bevelled hind rim, median keel & lateral ridges (S09 & T-G)."""
    # Extra rim-lip station right before z_back so every plate has a real 3D raised rim catching a line of light
    z_lip = z_front * 0.14 + z_back * 0.86
    hw_lip = hw_front * 0.14 + hw_back * 0.86
    stations = [
        (z_front,                     hw_front * 0.96, y_front - 0.042, 0.000, 0.00),
        (z_front - 0.04,              hw_front * 1.00, y_front + 0.018, 0.024, 0.65),
        (z_front * 0.36 + z_back * 0.64, hw_front * 0.36 + hw_back * 0.64, y_back + rim_lift * 0.82, 0.038, 0.95),
        (z_lip,                       hw_lip * 1.02,   y_back + rim_lift * 1.32, 0.056, 1.15),
        (z_back,                      hw_back * 1.02,  y_back + rim_lift * 0.92, 0.044, 0.85),
    ]
    top_rows = []
    bot_rows = []
    for st_idx, (zp, rx, yt, flare, ridge_w) in enumerate(stations):
        t_row = []
        b_row = []
        for k in range(arc_segs + 1):
            u = (k / arc_segs) * 2.0 - 1.0
            ang = u * (math.pi * 0.52)
            # Pronounced median keel + paired lateral ridges + raised rim lip (T-G & S09)
            median_ridge = 0.048 * ridge_w * math.exp(-(u * 5.0) ** 2)
            lat_ridge = 0.034 * ridge_w * math.exp(-((abs(u) - 0.44) * 5.8) ** 2)
            x = (rx + flare) * math.sin(ang)
            y_base = -0.02
            y_top = y_base + (yt - y_base) * (math.cos(ang * 0.88) ** 0.85) + median_ridge + lat_ridge
            t_row.append(bm.verts.new(three_to_blender((x, y_top, zp))))
            b_row.append(bm.verts.new(three_to_blender((x * 0.94, y_top - thickness, zp))))
        top_rows.append(t_row)
        bot_rows.append(b_row)

    for ir in range(len(top_rows) - 1):
        for k in range(arc_segs):
            bm.faces.new((top_rows[ir][k], top_rows[ir][k + 1], top_rows[ir + 1][k + 1], top_rows[ir + 1][k]))
    for k in range(arc_segs):
        bm.faces.new((top_rows[-1][k], top_rows[-1][k + 1], bot_rows[-1][k + 1], bot_rows[-1][k]))
        bm.faces.new((bot_rows[0][k], bot_rows[0][k + 1], top_rows[0][k + 1], top_rows[0][k]))
        # Crisp crease on the raised hind rim crest AND trailing edge so hard plate rims catch a line of light
        for rim_row in (top_rows[-2], top_rows[-1]):
            e_rim = bm.edges.get((rim_row[k], rim_row[k + 1]))
            if e_rim is not None:
                e_rim.smooth = False
    for ir in range(len(top_rows) - 1):
        bm.faces.new((bot_rows[ir][0], top_rows[ir][0], top_rows[ir + 1][0], bot_rows[ir + 1][0]))
        bm.faces.new((top_rows[ir][-1], bot_rows[ir][-1], bot_rows[ir + 1][-1], top_rows[ir + 1][-1]))


def build_carapace(col, mat):
    """Broad domed armoured scorpion body (S09 & T-G): ridged head shield + massive domed 7-plate mesosoma."""
    bm = bmesh.new()

    # 1. Broad domed inner body core (~2.95 m long, max width ~2.08 m — mass of the picture's middle!)
    z_stations = [
        (-1.44, 0.44,  0.54,  0.04),
        (-1.12, 0.72,  0.68, -0.10),
        (-0.74, 0.94,  0.78, -0.18),
        (-0.30, 1.04,  0.80, -0.22),
        ( 0.14, 1.02,  0.72, -0.22),
        ( 0.54, 0.86,  0.48, -0.20),
        ( 0.94, 0.70,  0.24, -0.16),
        ( 1.24, 0.56,  0.14, -0.12),
        ( 1.42, 0.42,  0.05, -0.07),
    ]
    radial_segs = 28
    rings = []
    for z, hw, y_top, y_bot in z_stations:
        ymid = 0.5 * (y_top + y_bot)
        ry_top = y_top - ymid
        ry_bot = ymid - y_bot
        ring = []
        for s in range(radial_segs):
            a = (s / radial_segs) * math.tau
            ca = math.cos(a)
            sa = math.sin(a)
            if sa >= 0.0:
                x = hw * (abs(ca) ** 0.88) * (1.0 if ca >= 0 else -1.0)
                y = ymid + ry_top * (sa ** 0.78)
            else:
                x = hw * 0.88 * ca
                y = ymid - ry_bot * (abs(sa) ** 0.90)
            ring.append(bm.verts.new(three_to_blender((x, y, z))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    c_back = bm.verts.new(three_to_blender((0.0, 0.18, -1.42)))
    c_front = bm.verts.new(three_to_blender((0.0, -0.02, 1.44)))
    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((c_back, rings[0][sn], rings[0][s]))
        bm.faces.new((c_front, rings[-1][s], rings[-1][sn]))

    # 2. Broad, ridged prosoma HEAD SHIELD with bold overhanging frontal brow & eyes' bump (S09 & T-G)
    head_stations = [
        (0.44, 0.78, 0.36,  0.00),
        (0.62, 0.78, 0.34, -0.01),
        (0.82, 0.76, 0.31, -0.02),
        (1.00, 0.74, 0.28, -0.03),
        (1.18, 0.68, 0.24, -0.03),
        (1.32, 0.62, 0.20, -0.03),
        (1.44, 0.54, 0.16, -0.02),
    ]
    h_arc = 28
    ht_rows = []
    hb_rows = []
    for z, hw, yc, ye in head_stations:
        tr = []
        br = []
        for k in range(h_arc + 1):
            u = (k / h_arc) * 2.0 - 1.0
            ang = u * (math.pi * 0.52)
            x = hw * math.sin(ang)
            dome = math.cos(ang * 0.90) ** 0.76
            y = ye + (yc - ye) * dome
            # Raised hind rim of the head shield
            if z < 0.54:
                y += 0.058 * (1.0 - (z - 0.44) / 0.10) * (0.4 + 0.6 * dome)
            # Paired dorsal ridges + prominent ocular bump (eyes' tubercle) on top of the head plate (T-G)
            y += 0.038 * math.exp(-((abs(u) - 0.38) * 5.0) ** 2)
            occ = math.exp(-((z - 0.84) / 0.13) ** 2) * math.exp(-(u * 5.2) ** 2)
            y += 0.155 * occ
            # Broad overhanging bilobed frontal brow over the large mouth claws (S09)
            if z > 0.88:
                t_fwd = min(1.0, (z - 0.88) / 0.56)
                y += 0.088 * t_fwd * math.exp(-((abs(u) - 0.34) * 4.4) ** 2)
                y -= 0.048 * t_fwd * math.exp(-(u * 5.2) ** 2)
                y += 0.046 * t_fwd * math.exp(-((abs(u) - 0.74) * 6.8) ** 2)
            z_mod = z - 0.06 * math.exp(-(u * 5.0) ** 2) * max(0.0, (z - 1.18) / 0.26)
            tr.append(bm.verts.new(three_to_blender((x, y, z_mod))))
            br.append(bm.verts.new(three_to_blender((x * 0.94, y - 0.075, z_mod))))
        ht_rows.append(tr)
        hb_rows.append(br)

    for ir in range(len(ht_rows) - 1):
        for k in range(h_arc):
            bm.faces.new((ht_rows[ir][k], ht_rows[ir][k + 1], ht_rows[ir + 1][k + 1], ht_rows[ir + 1][k]))
    for k in range(h_arc):
        bm.faces.new((ht_rows[-1][k], ht_rows[-1][k + 1], hb_rows[-1][k + 1], hb_rows[-1][k]))
        bm.faces.new((hb_rows[0][k], hb_rows[0][k + 1], ht_rows[0][k + 1], ht_rows[0][k]))
        for e_row in (ht_rows[0], ht_rows[-1]):
            e_rim = bm.edges.get((e_row[k], e_row[k + 1]))
            if e_rim is not None:
                e_rim.smooth = False
    for ir in range(len(ht_rows) - 1):
        bm.faces.new((hb_rows[ir][0], ht_rows[ir][0], ht_rows[ir + 1][0], hb_rows[ir + 1][0]))
        bm.faces.new((ht_rows[ir][-1], hb_rows[ir][-1], hb_rows[ir + 1][-1], ht_rows[ir + 1][-1]))

    # 3. Seven broad, domed, deeply stepped mesosoma back plates with raised rims (S09 & T-G)
    tergites = [
        # (z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift)
        ( 0.48,  0.22, 0.82, 0.96, 0.46, 0.58, 0.110),
        ( 0.21, -0.05, 0.96, 1.06, 0.62, 0.74, 0.120),
        (-0.06, -0.32, 1.06, 1.08, 0.76, 0.86, 0.126),
        (-0.33, -0.60, 1.06, 1.00, 0.86, 0.88, 0.126),
        (-0.61, -0.88, 0.98, 0.88, 0.86, 0.84, 0.118),
        (-0.89, -1.14, 0.84, 0.70, 0.80, 0.74, 0.106),
        (-1.15, -1.42, 0.66, 0.48, 0.70, 0.60, 0.094),
    ]
    for zf, zb, hwf, hwb, yf, yb, lift in tergites:
        add_overlapping_plate(bm, zf, zb, hwf, hwb, yf, yb, lift, thickness=0.096, arc_segs=28)

    return make_mesh_object("scorpion_carapace", bm, col, mat, split_marked_sharp=True)


def build_eyes(col, mat):
    """Median eye pair perched on the head-shield ocular bump + lateral ocelli (T-G)."""
    bm = bmesh.new()
    for sx in (-1.0, 1.0):
        add_ellipsoid(bm, (sx * 0.090, 0.468, 0.84), (0.044, 0.036, 0.046), u_segs=10, v_segs=7)
        for j in range(3):
            add_ellipsoid(
                bm,
                (sx * (0.48 + j * 0.036), 0.195 - j * 0.016, 1.24 + j * 0.036),
                (0.022, 0.020, 0.024),
                u_segs=8,
                v_segs=6,
            )
    return make_mesh_object("scorpion_eyes", bm, col, mat)


def build_chelicera(col, mat, side, side_sign):
    """Broad, heavy toothed mouth claws tucked under the overhanging frontal brow (S09 & T-G)."""
    bm = bmesh.new()
    s = side_sign
    # Heavy bulbous basal hand of the mouth claw
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.02, -0.06),
            (s * 0.07, 0.02, 0.11),
            (s * 0.10, -0.01, 0.30),
            (s * 0.04, -0.04, 0.46),
        ],
        radii=[(0.21, 0.17), (0.25, 0.20), (0.22, 0.17), (0.10, 0.08)],
        radial_segs=16,
        keel_amp=0.09,
        keel_count=4.0,
        keel_full_ring=True,
        axis_hint=(0.0, 1.0, 0.0),
    )
    # Upper serrated mouth pincer
    add_lofted_tube(
        bm,
        centers=[
            (s * 0.08, 0.04, 0.24),
            (s * 0.10, 0.02, 0.42),
            (-s * 0.02, -0.03, 0.56),
            (-s * 0.15, -0.06, 0.62),
        ],
        radii=[(0.115, 0.095), (0.092, 0.076), (0.056, 0.048), (0.020, 0.018)],
        radial_segs=12,
        axis_hint=(0.0, 1.0, 0.0),
    )
    # Lower serrated mouth pincer
    add_lofted_tube(
        bm,
        centers=[
            (s * 0.07, -0.08, 0.22),
            (s * 0.11, -0.12, 0.40),
            (s * 0.01, -0.13, 0.55),
            (-s * 0.12, -0.10, 0.60),
        ],
        radii=[(0.105, 0.088), (0.082, 0.066), (0.050, 0.042), (0.018, 0.016)],
        radial_segs=12,
        axis_hint=(0.0, 1.0, 0.0),
    )
    # Bold inner teeth on the mouth pincers
    for tz in (0.36, 0.46):
        add_claw_tip(bm, (s * 0.05, -0.01, tz), (-s * 0.04, -0.04, tz + 0.03), base_r=0.032, segs=6)
    return make_mesh_object(f"scorpion_chelicera_jaw_{side}", bm, col, mat)


def build_tail_segment(col, mat, idx, length, radius):
    """Smoothly rounded keeled tail segment with raised distal rim collar and zero flat facets (S09 & T-G)."""
    bm = bmesh.new()
    rx = radius * 1.04
    rz = radius * 1.08
    centers = [
        (0.0, -0.02, 0.0),
        (0.0, length * 0.08, 0.004),
        (0.0, length * 0.18, 0.010),
        (0.0, length * 0.34, 0.014),
        (0.0, length * 0.52, 0.016),
        (0.0, length * 0.70, 0.014),
        (0.0, length * 0.82, 0.011),
        (0.0, length * 0.88, 0.009),
        (0.0, length * 0.94, 0.005),
        (0.0, length + 0.02, 0.0),
    ]
    # Smooth barrel with crisp raised distal plate rim (at 0.82..0.88) and pinched joints
    radii = [
        (rx * 0.50, rz * 0.50),
        (rx * 0.76, rz * 0.78),
        (rx * 0.96, rz * 0.98),
        (rx * 1.02, rz * 1.05),
        (rx * 1.04, rz * 1.08),
        (rx * 1.05, rz * 1.09),
        (rx * 1.13, rz * 1.17),
        (rx * 1.11, rz * 1.15),
        (rx * 0.72, rz * 0.74),
        (rx * 0.50, rz * 0.50),
    ]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=28,
        keel_amp=0.14,
        keel_count=6.0,
        keel_full_ring=True,
        keel_power=2.0,
        phase=math.pi / 6.0,
        axis_hint=(0.0, 0.0, 1.0),
    )
    return make_mesh_object(f"scorpion_tail_mesh_{idx}", bm, col, mat, split_marked_sharp=False)


def build_telson(col, mat, length, radius):
    """Smooth teardrop venom bulb tapering into a sharp curved barb (red-brown toward tip in texture, S09 & T-G)."""
    bm = bmesh.new()
    ves_centers = [
        (0.0, -0.02, 0.00),
        (0.0, length * 0.14, 0.015),
        (0.0, length * 0.32, 0.038),
        (0.0, length * 0.52, 0.068),
        (0.0, length * 0.72, 0.102),
        (0.0, length * 0.90, 0.140),
        (0.0, length * 1.06, 0.180),
        (0.0, length * 1.18, 0.220),
    ]
    ves_radii = [
        (radius * 0.52, radius * 0.54),
        (radius * 0.86, radius * 0.92),
        (radius * 1.02, radius * 1.10),
        (radius * 1.04, radius * 1.12),
        (radius * 0.92, radius * 1.00),
        (radius * 0.70, radius * 0.76),
        (radius * 0.46, radius * 0.50),
        (radius * 0.32, radius * 0.34),
    ]
    add_lofted_tube(
        bm,
        centers=ves_centers,
        radii=ves_radii,
        radial_segs=28,
        keel_amp=0.06,
        keel_count=6.0,
        keel_full_ring=True,
        keel_power=2.0,
        axis_hint=(0.0, 0.0, 1.0),
    )

    # Smooth curved stinger barb tapering to a sharp needle
    sting_centers = [
        (0.0, length * 1.14, 0.21),
        (0.0, length * 1.38, 0.31),
        (0.0, length * 1.60, 0.46),
        (0.0, length * 1.76, 0.65),
        (0.0, length * 1.82, 0.87),
        (0.0, length * 1.76, 1.08),
        (0.0, length * 1.62, 1.24),
        (0.0, length * 1.44, 1.36),
    ]
    sting_radii = [
        (radius * 0.34, radius * 0.36),
        (radius * 0.28, radius * 0.30),
        (radius * 0.22, radius * 0.24),
        (radius * 0.16, radius * 0.17),
        (radius * 0.11, radius * 0.12),
        (0.030, 0.032),
        (0.016, 0.018),
        (0.007, 0.008),
    ]
    add_lofted_tube(
        bm,
        centers=sting_centers,
        radii=sting_radii,
        radial_segs=20,
        axis_hint=(1.0, 0.0, 0.0),
    )
    return make_mesh_object("scorpion_telson_mesh", bm, col, mat, split_marked_sharp=False)


def build_claw_upper(col, mat, side, side_sign):
    """Jointed, armoured, keeled upper pedipalp arm (femur) with dorsal spines (S09 & T-G)."""
    bm = bmesh.new()
    L = CLAW_UPPER_LEN
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (s * L * 0.10, 0.01, 0.01),
            (s * L * 0.24, 0.03, 0.03),
            (s * L * 0.56, 0.04, 0.04),
            (s * L * 0.82, 0.03, 0.03),
            (s * L * 0.92, 0.02, 0.02),
            (s * L, 0.0, 0.0),
        ],
        radii=[
            (0.17, 0.15),
            (0.28, 0.23),
            (0.25, 0.20),
            (0.27, 0.21),
            (0.32, 0.25),
            (0.29, 0.23),
            (0.19, 0.16),
        ],
        radial_segs=20,
        keel_amp=0.16,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
        flatten_bottom=0.16,
        dorsal_ridge_amp=0.055,
    )
    # Armoured anterior/dorsal spines along the pedipalp femur (T-G & S09)
    for frac in (0.32, 0.58, 0.80):
        add_claw_tip(bm, (s * L * frac, 0.14, 0.16), (s * L * (frac + 0.08), 0.24, 0.28), base_r=0.052, segs=6)
    return make_mesh_object(f"scorpion_claw_upper_mesh_{side}", bm, col, mat, split_marked_sharp=False)


def build_claw_forearm(col, mat, side, side_sign):
    """Jointed, armoured, keeled pedipalp forearm (patella) with elbow/wrist collars & spines (S09 & T-G)."""
    bm = bmesh.new()
    L = CLAW_FOREARM_LEN
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (s * L * 0.12, 0.02, 0.04),
            (s * L * 0.28, 0.04, 0.08),
            (s * L * 0.58, 0.05, 0.09),
            (s * L * 0.82, 0.04, 0.06),
            (s * L * 0.92, 0.02, 0.03),
            (s * L, 0.0, 0.0),
        ],
        radii=[
            (0.19, 0.16),
            (0.32, 0.26),
            (0.30, 0.24),
            (0.35, 0.28),
            (0.40, 0.32),
            (0.35, 0.28),
            (0.24, 0.20),
        ],
        radial_segs=20,
        keel_amp=0.16,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
        flatten_bottom=0.16,
        dorsal_ridge_amp=0.060,
    )
    # Armoured patellar spines on inner/dorsal edge
    for frac in (0.34, 0.64, 0.84):
        add_claw_tip(bm, (s * L * frac, 0.17, 0.22), (s * L * (frac + 0.08), 0.28, 0.35), base_r=0.058, segs=6)
    return make_mesh_object(f"scorpion_claw_forearm_mesh_{side}", bm, col, mat, split_marked_sharp=False)


def build_claw_palm(col, mat, side, side_sign):
    """Heavy bulbous armoured hand (manus) with longitudinal keel, rows of grains & short thick toothed upper finger (S09 & T-G)."""
    bm = bmesh.new()
    s = side_sign

    # 1. Heavy, bulbous, armoured hand (manus — plump and massive like T-G & S09, NOT a thin flat oval)
    palm_centers = [
        (s * -0.04, 0.00,  0.00),
        (s *  0.08, 0.02,  0.03),
        (s *  0.22, 0.04,  0.06),
        (s *  0.38, 0.05,  0.08),
        (s *  0.54, 0.05,  0.08),
        (s *  0.70, 0.04,  0.07),
        (s *  0.84, 0.03,  0.05),
        (s *  0.96, 0.02,  0.03),
        (s *  1.06, 0.01,  0.02),
    ]
    # Plump bulbous cross-section (r1 = horizontal Z width, r2 = vertical Y height) with strong outer keel
    palm_radii = [
        (0.32, 0.25),
        (0.50, 0.37),
        (0.60, 0.44),
        (0.64, 0.47),
        (0.63, 0.46),
        (0.58, 0.42),
        (0.49, 0.36),
        (0.38, 0.28),
        (0.26, 0.20),
    ]
    add_lofted_tube(
        bm,
        centers=palm_centers,
        radii=palm_radii,
        radial_segs=26,
        keel_amp=0.16,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
        flatten_bottom=0.18,
        dorsal_ridge_amp=0.088,
    )

    # Raised rows of armoured grains/tubercles along the outer keel and dorsal crest of the bulbous hand (T-G & S09)
    for k in range(7):
        t = k / 6.0
        gx = s * (0.18 + t * 0.72)
        # Dorsal keel grain row
        add_ellipsoid(bm, (gx, 0.46 - 0.14 * (t - 0.45) ** 2, 0.10 - 0.04 * t), (0.045, 0.036, 0.042), u_segs=6, v_segs=5)
        # Outer frontal keel grain row
        add_ellipsoid(bm, (gx, 0.10, 0.62 - 0.18 * (t - 0.40) ** 2), (0.048, 0.040, 0.046), u_segs=6, v_segs=5)

    # 2. Short, thick, heavy armoured upper fixed finger (NOT a long thin horn) hooking down at the tip
    fixed_centers = [
        (s * 0.80,  0.16,  0.04),
        (s * 1.00,  0.22,  0.08),
        (s * 1.22,  0.23,  0.14),
        (s * 1.44,  0.19,  0.20),
        (s * 1.62,  0.11,  0.26),
        (s * 1.76,  0.01,  0.30),
        (s * 1.84, -0.09,  0.33),
    ]
    fixed_radii = [
        (0.255, 0.265),
        (0.235, 0.245),
        (0.205, 0.215),
        (0.165, 0.175),
        (0.120, 0.128),
        (0.068, 0.072),
        (0.022, 0.024),
    ]
    add_lofted_tube(
        bm,
        centers=fixed_centers,
        radii=fixed_radii,
        radial_segs=18,
        keel_amp=0.12,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
        dorsal_ridge_amp=0.044,
    )

    # 3. Prominent jagged biting teeth along the inner (lower) edge of the upper fixed finger
    tooth_specs = [
        (1.02,  0.12, 0.09, 0.105),
        (1.16,  0.13, 0.12, 0.120),
        (1.30,  0.12, 0.16, 0.115),
        (1.44,  0.09, 0.20, 0.105),
        (1.56,  0.04, 0.24, 0.088),
        (1.68, -0.02, 0.28, 0.068),
    ]
    for tx, ty, tz, tlen in tooth_specs:
        add_claw_tip(
            bm,
            (s * tx, ty, tz),
            (s * (tx + 0.015), ty - tlen * 1.40, tz + 0.015),
            base_r=tlen * 0.48,
            segs=7,
        )

    return make_mesh_object(f"scorpion_claw_palm_mesh_{side}", bm, col, mat, split_marked_sharp=False)


def build_claw_movable(col, mat, side, side_sign):
    """Short, thick, heavy curved lower movable finger with jagged teeth (S09 & T-G)."""
    bm = bmesh.new()
    s = side_sign
    mov_centers = [
        (0.0,       0.00, 0.00),
        (s * 0.20, -0.06, 0.04),
        (s * 0.42, -0.08, 0.10),
        (s * 0.64, -0.06, 0.16),
        (s * 0.84,  0.01, 0.22),
        (s * 0.98,  0.10, 0.27),
        (s * 1.08,  0.20, 0.30),
    ]
    mov_radii = [
        (0.240, 0.250),
        (0.215, 0.225),
        (0.185, 0.195),
        (0.148, 0.156),
        (0.108, 0.114),
        (0.062, 0.066),
        (0.020, 0.022),
    ]
    add_lofted_tube(
        bm,
        centers=mov_centers,
        radii=mov_radii,
        radial_segs=18,
        keel_amp=0.12,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
    )
    tooth_specs = [
        (0.22, -0.01, 0.05, 0.095),
        (0.36, -0.02, 0.09, 0.112),
        (0.50, -0.01, 0.12, 0.108),
        (0.64,  0.01, 0.16, 0.098),
        (0.78,  0.05, 0.20, 0.082),
        (0.90,  0.10, 0.24, 0.062),
    ]
    for tx, ty, tz, tlen in tooth_specs:
        add_claw_tip(
            bm,
            (s * tx, ty, tz),
            (s * (tx + 0.015), ty + tlen * 1.40, tz + 0.015),
            base_r=tlen * 0.46,
            segs=7,
        )
    return make_mesh_object(f"scorpion_claw_movable_mesh_{side}", bm, col, mat, split_marked_sharp=False)


def build_leg_femur(col, mat):
    """Multi-jointed, thick black armoured upper leg (T-G & S09): coxa/trochanter + keeled muscular femur + spines + distinct patella knee."""
    bm = bmesh.new()
    L = FEMUR_LENGTH_M
    # 1. Coxa & trochanter hip collar (0..18% of L)
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.09, 0.02, 0.0),
            (L * 0.18, 0.01, 0.0),
        ],
        radii=[
            (0.140, 0.120),
            (0.185, 0.155),
            (0.120, 0.102),
        ],
        radial_segs=14,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
    )
    # 2. Muscular keeled armoured femur (16%..76% of L) with pinched proximal & distal joints
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.16, 0.01, 0.0),
            (L * 0.26, 0.06, 0.0),
            (L * 0.48, 0.08, 0.0),
            (L * 0.68, 0.06, 0.0),
            (L * 0.77, 0.02, 0.0),
        ],
        radii=[
            (0.118, 0.100),
            (0.172, 0.146),
            (0.168, 0.142),
            (0.152, 0.128),
            (0.112, 0.096),
        ],
        radial_segs=14,
        keel_amp=0.16,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
        dorsal_ridge_amp=0.048,
    )
    # 3. Distinct armoured patella knee segment (75%..100% of L) + dorsal knee spines
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.75, 0.02, 0.0),
            (L * 0.85, 0.06, 0.0),
            (L * 0.95, 0.05, 0.0),
            (L * 1.02, 0.01, 0.0),
        ],
        radii=[
            (0.112, 0.096),
            (0.165, 0.142),
            (0.160, 0.138),
            (0.115, 0.100),
        ],
        radial_segs=14,
        keel_amp=0.15,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
    )
    # Armoured spines along femur & patella knee (S09 & T-G)
    add_claw_tip(bm, (L * 0.38, 0.15, 0.0), (L * 0.43, 0.26, 0.0), base_r=0.042, segs=6)
    add_claw_tip(bm, (L * 0.60, 0.14, 0.0), (L * 0.65, 0.25, 0.0), base_r=0.040, segs=6)
    add_claw_tip(bm, (L * 0.92, 0.13, 0.0), (L * 1.00, 0.26, 0.0), base_r=0.056, segs=6)
    return make_mesh_object("scorpion_leg_femur_mesh", bm, col, mat, split_marked_sharp=False)


def build_leg_tibia(col, mat):
    """Multi-jointed lower leg by T-G & S09: 4 short articulated joints (tibia + basitarsus + metatarsus + small tan-brown tarsus with twin curved claws) planted within 5 mm of floor."""
    bm = bmesh.new()
    L = TIBIA_LENGTH_M
    # Joint 1: Thick keeled tibia (0..36% of L) with pinched ends & spines
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.08, 0.05, 0.0),
            (L * 0.22, 0.11, 0.0),
            (L * 0.33, 0.13, 0.0),
            (L * 0.37, 0.11, 0.0),
        ],
        radii=[
            (0.112, 0.098),
            (0.152, 0.132),
            (0.146, 0.126),
            (0.136, 0.118),
            (0.096, 0.084),
        ],
        radial_segs=14,
        keel_amp=0.15,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
        dorsal_ridge_amp=0.036,
    )
    add_claw_tip(bm, (L * 0.20, 0.18, 0.0), (L * 0.25, 0.28, 0.0), base_r=0.036, segs=6)
    add_claw_tip(bm, (L * 0.34, 0.17, 0.0), (L * 0.39, 0.28, 0.0), base_r=0.042, segs=6)

    # Joint 2: Articulated armoured basitarsus (36%..68% of L) with crisp joint condyle & spines
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.36, 0.11, 0.0),
            (L * 0.44, 0.14, 0.0),
            (L * 0.56, 0.12, 0.0),
            (L * 0.65, 0.10, 0.0),
            (L * 0.69, 0.08, 0.0),
        ],
        radii=[
            (0.094, 0.082),
            (0.124, 0.108),
            (0.116, 0.100),
            (0.108, 0.094),
            (0.076, 0.066),
        ],
        radial_segs=14,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
    )
    add_claw_tip(bm, (L * 0.54, 0.17, 0.0), (L * 0.59, 0.25, 0.0), base_r=0.032, segs=6)
    add_claw_tip(bm, (L * 0.66, 0.14, 0.0), (L * 0.71, 0.22, 0.0), base_r=0.034, segs=6)

    # Joint 3: Short stepped metatarsus (68%..87% of L) with distinct ankle collar
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.68, 0.080, 0.0),
            (L * 0.74, 0.092, 0.0),
            (L * 0.82, 0.084, 0.0),
            (L * 0.87, 0.068, 0.0),
        ],
        radii=[
            (0.074, 0.064),
            (0.096, 0.084),
            (0.088, 0.076),
            (0.064, 0.056),
        ],
        radial_segs=12,
        keel_amp=0.12,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
        phase=math.pi * 0.25,
    )
    add_claw_tip(bm, (L * 0.84, 0.11, 0.0), (L * 0.88, 0.18, 0.0), base_r=0.028, segs=6)

    # Joint 4: Last small tan-brown tarsus joint (87%..96% of L) + twin curved black claws planted cleanly at (L, 0, 0)
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.86, 0.068, 0.0),
            (L * 0.91, 0.074, 0.0),
            (L * 0.95, 0.052, 0.0),
            (L * 0.98, 0.024, 0.0),
        ],
        radii=[
            (0.062, 0.054),
            (0.068, 0.058),
            (0.054, 0.046),
            (0.036, 0.030),
        ],
        radial_segs=10,
        keel_amp=0.06,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=1.6,
    )
    # Twin curved hooked ungues claws planting right at (L, 0, +/- 0.022) — lowest point within 5 mm of floor!
    for cz in (-0.022, 0.022):
        add_claw_tip(bm, (L * 0.96, 0.040, cz * 0.6), (L * 1.00, 0.002, cz), base_r=0.020, segs=6)
    return make_mesh_object("scorpion_leg_tibia_mesh", bm, col, mat, split_marked_sharp=False)


def auto_uv_unwrap(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60.0), island_margin=0.025)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")


def build_posed_preview(col_preview, parts_by_name):
    """Assemble the exact ScorpionRig `hiss` threat pose matching S09's silhouette at scorpion.test."""
    def clone_part(part_name, inst_name, parent_obj):
        src = parts_by_name[part_name]
        obj = bpy.data.objects.new(inst_name, src.data)
        col_preview.objects.link(obj)
        obj.parent = parent_obj
        return obj

    def make_empty(name, parent_obj, loc_three=(0, 0, 0), rot_three=(0, 0, 0), order="XYZ"):
        e = bpy.data.objects.new(name, None)
        col_preview.objects.link(e)
        e.parent = parent_obj
        e.location = Vector(loc_three)
        e.rotation_mode = order
        e.rotation_euler = Euler(rot_three, order)
        return e

    root = bpy.data.objects.new("preview_root", None)
    col_preview.objects.link(root)
    root.rotation_euler = Euler((math.pi * 0.5, 0.0, 0.0), "XYZ")

    body = make_empty("preview_body", root, (0.0, HIP_HEIGHT_M, 0.0), (BODY_PITCH_RAD, 0.0, 0.0))

    def attach_mesh(part_name, inst_name, parent_obj):
        o = clone_part(part_name, inst_name, parent_obj)
        o.rotation_euler = Euler((-math.pi * 0.5, 0.0, 0.0), "XYZ")
        return o

    attach_mesh("scorpion_carapace", "p_carapace", body)
    attach_mesh("scorpion_eyes", "p_eyes", body)

    # Broad heavy mouth claws tucked under the overhanging frontal brow (S09 & T-G)
    for side, s in (("L", -1.0), ("R", 1.0)):
        cg = make_empty(f"p_chel_{side}", body, (s * 0.21, -0.01, 1.24), (0.05, s * 0.06, 0.0))
        attach_mesh(f"scorpion_chelicera_jaw_{side}", f"p_chel_mesh_{side}", cg)

    # Tail: thick armoured shaft arching forward over the domed back, heavy bulb + long sting hanging forward high in frame (S09)
    tail_curl = 1.00
    tail_weights = [-0.04, 0.20, 0.44, 0.60, 0.62, 0.34]
    tail_yaws =    [ 0.10, 0.06, -0.08, -0.16, -0.12, -0.04]
    tail_rolls =   [-0.24, -0.14, 0.12, 0.22, 0.16, 0.06]
    parent_tail = body
    for i, seg_len in enumerate(TAIL_LENGTHS):
        loc = (0.0, 0.56, -1.36) if i == 0 else (0.0, TAIL_LENGTHS[i - 1], 0.0)
        pitch = tail_curl * tail_weights[i]
        tg = make_empty(f"p_tail_{i}", parent_tail, loc, (pitch, tail_yaws[i], tail_rolls[i]), order="YXZ")
        mesh_name = f"scorpion_tail_mesh_{i}" if i < 5 else "scorpion_telson_mesh"
        attach_mesh(mesh_name, f"p_tail_m_{i}", tg)
        parent_tail = tg

    # Claws (S09 & T-G): heavy bulbous armoured hands with short thick toothed fingers;
    # shoulder roll adjusted (+0.08 rad) so the thicker bulbous hand clears Plinth 7 top (y=0.70m) without changing size or place.
    for side, s in (("L", -1.0), ("R", 1.0)):
        sh = make_empty(f"p_sh_{side}", body, (s * 0.60, 0.36, 1.08), (-BODY_PITCH_RAD * 0.4, -s * 0.42, s * 0.34))
        attach_mesh(f"scorpion_claw_upper_mesh_{side}", f"p_up_{side}", sh)
        fo = make_empty(f"p_fo_{side}", sh, (s * CLAW_UPPER_LEN, 0.0, 0.0), (0.0, -s * 0.18, s * 0.08))
        attach_mesh(f"scorpion_claw_forearm_mesh_{side}", f"p_fo_m_{side}", fo)
        pa = make_empty(f"p_pa_{side}", fo, (s * CLAW_FOREARM_LEN, 0.0, 0.0), (0.08, s * 0.46, -s * 0.22))
        attach_mesh(f"scorpion_claw_palm_mesh_{side}", f"p_pa_m_{side}", pa)
        mv = make_empty(f"p_mv_{side}", pa, (s * 0.78, -0.14, 0.04), (0.0, 0.0, -s * 0.34))
        attach_mesh(f"scorpion_claw_movable_mesh_{side}", f"p_mv_m_{side}", mv)

    # Legs (S09): 4 long, thin, angular armoured legs per side, splayed WIDE with feet planted far out from the body,
    # knees standing high above the domed back, 100% clear of Plinths 7 & 8 and within 7.5 m horizontal span!
    hip_z =       [0.44,  0.00, -0.44, -0.90]
    rest_foot_z = [1.52,  0.88,  0.18, -0.34]
    rest_foot_x = [1.68,  2.34,  2.98,  3.58]
    L1, L2 = FEMUR_LENGTH_M, TIBIA_LENGTH_M
    body_rot_inv = Euler((-BODY_PITCH_RAD, 0.0, 0.0), "XYZ").to_matrix()
    for side, s in (("L", -1.0), ("R", 1.0)):
        for i in range(4):
            hx, hy, hz = s * 0.86, 0.06, hip_z[i]
            foot_world_rel = Vector((s * rest_foot_x[i], -HIP_HEIGHT_M, rest_foot_z[i]))
            foot_local = body_rot_inv @ foot_world_rel
            dx, dy, dz = foot_local.x - hx, foot_local.y - hy, foot_local.z - hz
            r = math.hypot(dx, dz)
            dist = max(abs(L1 - L2) + 0.04, min(L1 + L2 - 0.02, math.hypot(r, dy)))
            coxa_yaw = math.atan2(-dz, dx)
            cos_a = max(-1.0, min(1.0, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)))
            cos_g = max(-1.0, min(1.0, (L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2)))
            femur_pitch = math.atan2(dy, max(r, 1e-6)) + math.acos(cos_a)
            knee_pitch = -(math.pi - math.acos(cos_g))

            coxa = make_empty(f"p_leg_{side}{i}_c", body, (hx, hy, hz), (0.0, coxa_yaw, 0.0))
            fem = make_empty(f"p_leg_{side}{i}_f", coxa, (0.0, 0.0, 0.0), (0.0, 0.0, femur_pitch))
            attach_mesh("scorpion_leg_femur_mesh", f"p_leg_{side}{i}_fm", fem)
            tib = make_empty(f"p_leg_{side}{i}_t", fem, (L1, 0.0, 0.0), (0.0, 0.0, knee_pitch))
            attach_mesh("scorpion_leg_tibia_mesh", f"p_leg_{side}{i}_tm", tib)


def measure_posed_clearance(col_preview, cam_obj=None):
    """Measure clearance, foot heights, knee heights, tail tip, projected S09 ratios, and per-leg visibility at scorpion.test."""
    bpy.context.view_layer.update()
    claw_min_y = 999.0
    claw_max_x = 0.0
    body_max_y = -999.0
    body_min_y = 999.0
    body_max_x = 0.0
    body_front_z = -999.0
    knee_max_y = -999.0
    feet_max_x = 0.0
    tail_max_y = -999.0
    telson_max_z = -999.0
    telson_min_y = 999.0
    telson_tip_pos = None

    plinth_penetrations = {}
    for pname, (pcx, pcy, pcz), (pw, ph, pd) in PLINTHS_LOCAL:
        plinth_penetrations[pname] = {"inside_verts": 0, "min_y_over_footprint": 999.0, "max_penetration_m": 0.0}

    leg_foot_min_y = {}
    leg_knee_max_y = {}
    leg_objs = {}

    for obj in col_preview.objects:
        if obj.type != "MESH":
            continue
        mw = obj.matrix_world
        is_claw = any(k in obj.name for k in ("p_up_", "p_fo_m_", "p_pa_m_", "p_mv_m_"))
        is_body = obj.name == "p_carapace"
        is_leg = "p_leg_" in obj.name
        is_tail = "p_tail_m_" in obj.name
        is_telson = obj.name == "p_tail_m_5"

        if is_leg:
            lid = obj.name.split("_")[2]
            leg_objs.setdefault(lid, []).append(obj)

        for v in obj.data.vertices:
            p_bl = mw @ v.co
            p = blender_to_three(p_bl)
            if is_claw:
                claw_min_y = min(claw_min_y, p.y)
                claw_max_x = max(claw_max_x, abs(p.x))
                for pname, (pcx, pcy, pcz), (pw, ph, pd) in PLINTHS_LOCAL:
                    in_x = (pcx - pw * 0.5) <= p.x <= (pcx + pw * 0.5)
                    in_z = (pcz - pd * 0.5) <= p.z <= (pcz + pd * 0.5)
                    if in_x and in_z:
                        plinth_penetrations[pname]["min_y_over_footprint"] = min(
                            plinth_penetrations[pname]["min_y_over_footprint"], p.y
                        )
                        if p.y < pcy + ph * 0.5:
                            plinth_penetrations[pname]["inside_verts"] += 1
                            plinth_penetrations[pname]["max_penetration_m"] = max(
                                plinth_penetrations[pname]["max_penetration_m"], (pcy + ph * 0.5) - p.y
                            )
            elif is_body:
                body_max_y = max(body_max_y, p.y)
                body_min_y = min(body_min_y, p.y)
                body_max_x = max(body_max_x, abs(p.x))
                body_front_z = max(body_front_z, p.z)
            elif is_leg:
                lid = obj.name.split("_")[2]
                knee_max_y = max(knee_max_y, p.y)
                leg_knee_max_y[lid] = max(leg_knee_max_y.get(lid, -999.0), p.y)
                if obj.name.endswith("_tm"):
                    leg_foot_min_y[lid] = min(leg_foot_min_y.get(lid, 999.0), p.y)
                if p.y < 0.25:
                    feet_max_x = max(feet_max_x, abs(p.x))
                for pname, (pcx, pcy, pcz), (pw, ph, pd) in PLINTHS_LOCAL:
                    in_x = (pcx - pw * 0.5) <= p.x <= (pcx + pw * 0.5)
                    in_z = (pcz - pd * 0.5) <= p.z <= (pcz + pd * 0.5)
                    if in_x and in_z and p.y < pcy + ph * 0.5:
                        plinth_penetrations[pname]["inside_verts"] += 1
                        plinth_penetrations[pname]["max_penetration_m"] = max(
                            plinth_penetrations[pname]["max_penetration_m"], (pcy + ph * 0.5) - p.y
                        )
            elif is_tail:
                tail_max_y = max(tail_max_y, p.y)
                if is_telson:
                    telson_max_z = max(telson_max_z, p.z)
                    if p.y < telson_min_y:
                        telson_min_y = p.y
                        telson_tip_pos = (p.x, p.y, p.z)

    body_width = body_max_x * 2.0
    feet_spread = feet_max_x * 2.0
    tip_z = telson_tip_pos[2] if telson_tip_pos else telson_max_z
    print(
        f"[measure] body_y=[{body_min_y:.3f}, {body_max_y:.3f}] m, body_width={body_width:.3f} m, "
        f"body_front_z={body_front_z:+.3f} m"
    )
    print(
        f"[measure] feet_spread_x={feet_spread:.3f} m ({feet_spread / max(body_width, 1e-4):.2f}x body_width), "
        f"knee_max_y={knee_max_y:.3f} m (vs back_max_y={body_max_y:.3f} m, diff={knee_max_y - body_max_y:+.3f} m)"
    )
    for lid in sorted(leg_foot_min_y.keys()):
        fy = leg_foot_min_y[lid]
        ky = leg_knee_max_y.get(lid, 0.0)
        print(f"[measure] leg {lid}: foot_tip_y={fy:+.4f} m, knee_y={ky:.3f} m (knee - back = {ky - body_max_y:+.3f} m)")
    print(
        f"[measure] tail_arch_top_y={tail_max_y:.3f} m, telson_tip={telson_tip_pos}, "
        f"tail_tip_z_vs_body_front={tip_z - body_front_z:+.3f} m (tip_z={tip_z:+.3f}, front_z={body_front_z:+.3f}), "
        f"bulb_drop_below_top={tail_max_y - telson_min_y:.3f} m"
    )
    print(f"[measure] claw_span={claw_max_x * 2:.3f} m, claw_min_y={claw_min_y:.3f} m")
    for pname, st in plinth_penetrations.items():
        if st["min_y_over_footprint"] < 900.0 or st["inside_verts"] > 0:
            clearance = st["min_y_over_footprint"] - 0.70
            print(
                f"[measure] {pname}: inside_verts={st['inside_verts']}, "
                f"max_penetration={st['max_penetration_m']:.4f} m, clearance_above_0.70m_top={clearance:+.4f} m"
            )

    if cam_obj is not None:
        scene = bpy.context.scene
        depsgraph = bpy.context.evaluated_depsgraph_get()
        cam_loc = cam_obj.matrix_world.translation

        # Projected screen-width ratios at scorpion.test
        def proj_x_span(objs, z_three_min=None):
            xs = []
            for o in objs:
                mw = o.matrix_world
                for v in o.data.vertices:
                    p_bl = mw @ v.co
                    if z_three_min is not None and blender_to_three(p_bl).z < z_three_min:
                        continue
                    co_ndc = world_to_camera_view(scene, cam_obj, p_bl)
                    if co_ndc.z > 0.0:
                        xs.append(co_ndc.x)
            return (min(xs), max(xs), max(xs) - min(xs)) if xs else (0.0, 0.0, 0.0)

        carapace_objs = [o for o in col_preview.objects if o.name == "p_carapace"]
        claw_objs = [o for o in col_preview.objects if any(k in o.name for k in ("p_up_", "p_fo_m_", "p_pa_m_", "p_mv_m_"))]
        tail_shaft_objs = [o for o in col_preview.objects if o.name in ("p_tail_m_1", "p_tail_m_2", "p_tail_m_3")]

        sh_x0, sh_x1, sh_w = proj_x_span(carapace_objs, z_three_min=0.40)
        cl_x0, cl_x1, cl_w = proj_x_span(claw_objs)
        # Measure single-segment tail width (max across segments 1..3)
        tail_seg_ws = [proj_x_span([o])[2] for o in tail_shaft_objs]
        tl_w = sum(tail_seg_ws) / max(1, len(tail_seg_ws))
        print(
            f"[measure-proj] head_shield_w={sh_w:.4f} of frame (x=[{sh_x0:.3f},{sh_x1:.3f}]), "
            f"claw_span_w={cl_w:.4f} of frame (x=[{cl_x0:.3f},{cl_x1:.3f}]), "
            f"tail_seg_w={tl_w:.4f} of frame"
        )
        print(
            f"[measure-ratios] shield/frame={sh_w:.4f} (S09 ~0.129), "
            f"shield/claw_span={sh_w / max(cl_w, 1e-5):.4f} (S09 ~0.146), "
            f"tail/shield={tl_w / max(sh_w, 1e-5):.4f} (S09 ~0.46)"
        )

        # Ray-cast visibility of each of the 8 legs from scorpion.test camera!
        # Sample faces facing the camera (dot(n_world, to_cam) > 0) so we measure the camera-facing side cleanly.
        for lid in sorted(leg_objs.keys()):
            own_names = {o.name for o in leg_objs[lid]}
            visible = 0
            total = 0
            for o in leg_objs[lid]:
                mw = o.matrix_world
                nm = mw.to_3x3().inverted().transposed()
                for poly in o.data.polygons:
                    p_bl = mw @ poly.center
                    n_bl = (nm @ poly.normal).normalized()
                    to_cam = cam_loc - p_bl
                    dist = to_cam.length
                    if dist < 1e-4:
                        continue
                    to_cam_dir = to_cam / dist
                    if n_bl.dot(to_cam_dir) <= 0.05:
                        continue
                    co_ndc = world_to_camera_view(scene, cam_obj, p_bl)
                    total += 1
                    if not (0.0 <= co_ndc.x <= 1.0 and 0.0 <= co_ndc.y <= 1.0 and co_ndc.z > 0.0):
                        continue
                    # Cast ray from camera toward the polygon center
                    hit, hit_loc, _, _, hit_obj, _ = scene.ray_cast(depsgraph, cam_loc, -to_cam_dir, distance=dist + 0.05)
                    if hit and (hit_obj is not None and hit_obj.name in own_names):
                        visible += 1
                    elif hit and (hit_loc - p_bl).length < 0.04:
                        visible += 1
            share = visible / max(1, total)
            print(f"[measure-vis] leg {lid}: in_sight={share*100:.1f}% ({visible}/{total} front-facing faces)")


def render_clay_views(col_parts, col_preview):
    """Render unmarked clay still at exact scorpion.test frame (1.65 m eye, 7.5 m distance, 70 deg HFOV) + side view."""
    os.makedirs(WORK_DIR, exist_ok=True)
    col_parts.hide_render = True
    col_preview.hide_render = False
    col_parts.hide_viewport = True
    col_preview.hide_viewport = False

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48 if CLAY_HI_RES else 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2720 if CLAY_HI_RES else 1360
    scene.render.resolution_y = 1530 if CLAY_HI_RES else 765
    scene.render.image_settings.file_format = "PNG"

    clay = bpy.data.materials.new("ClayMat")
    clay.use_nodes = True
    bsdf = clay.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.48, 0.46, 0.44, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.62
    for obj in col_preview.objects:
        if obj.type == "MESH":
            obj.data.materials.clear()
            obj.data.materials.append(clay)

    env_col = ensure_collection("ClayEnv")
    floor_mat = bpy.data.materials.new("ClayFloor")
    floor_mat.use_nodes = True
    fbsdf = floor_mat.node_tree.nodes.get("Principled BSDF")
    fbsdf.inputs["Base Color"].default_value = (0.30, 0.28, 0.26, 1.0)
    fbsdf.inputs["Roughness"].default_value = 0.85

    plinth_mat = bpy.data.materials.new("ClayPlinth")
    plinth_mat.use_nodes = True
    pbsdf = plinth_mat.node_tree.nodes.get("Principled BSDF")
    pbsdf.inputs["Base Color"].default_value = (0.24, 0.22, 0.20, 1.0)
    pbsdf.inputs["Roughness"].default_value = 0.88

    bpy.ops.mesh.primitive_plane_add(size=24.0, location=(0.0, 0.0, 0.0))
    fl = bpy.context.active_object
    fl.data.materials.append(floor_mat)
    env_col.objects.link(fl)
    bpy.context.scene.collection.objects.unlink(fl)

    for pname, (pcx, pcy, pcz), (pw, ph, pd) in PLINTHS_LOCAL[:2]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=three_to_blender((pcx, pcy, pcz)))
        pl = bpy.context.active_object
        pl.name = pname
        pl.scale = (pw, pd, ph)
        pl.data.materials.append(plinth_mat)
        env_col.objects.link(pl)
        bpy.context.scene.collection.objects.unlink(pl)

    scene.world = bpy.data.worlds.new("ClayWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.11, 0.11, 0.12, 1.0)
    bg.inputs["Strength"].default_value = 0.75

    def add_area(name, loc_bl, target_bl, energy, size, color=(1.0, 0.97, 0.93)):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        env_col.objects.link(lo)
        lo.location = Vector(loc_bl)
        lo.rotation_euler = (Vector(target_bl) - lo.location).to_track_quat("-Z", "Y").to_euler()

    add_area("Key", (-4.4, -5.6, 4.8), (0.0, 0.0, 1.2), 1700.0, 2.8, (1.0, 0.95, 0.88))
    add_area("Fill", (5.2, -4.4, 2.8), (0.0, 0.0, 1.0), 600.0, 4.0, (0.88, 0.93, 1.0))
    add_area("Rim", (0.8, 5.4, 4.8), (0.0, 0.0, 1.6), 1250.0, 3.4, (1.0, 0.92, 0.82))

    cam_data = bpy.data.cameras.new("ClayCam")
    cam_data.lens_unit = "FOV"
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.angle = math.radians(70.0)
    cam_obj = bpy.data.objects.new("ClayCam", cam_data)
    env_col.objects.link(cam_obj)
    scene.camera = cam_obj

    views = [
        ("scorpion_test", (0.0, 1.65, 7.5), (0.0, 1.20, 0.0)),
        ("side", (7.40, 1.35, 0.25), (0.0, 1.35, 0.15)),
    ]

    for tag, loc_three, tgt_three in views:
        loc_bl = three_to_blender(loc_three)
        tgt_bl = three_to_blender(tgt_three)
        cam_obj.location = loc_bl
        cam_obj.rotation_euler = (tgt_bl - loc_bl).to_track_quat("-Z", "Y").to_euler()
        if tag == "scorpion_test":
            measure_posed_clearance(col_preview, cam_obj=cam_obj)
            if MEASURE_ONLY:
                return
        out_path = os.path.join(WORK_DIR, f"clay_{TAKE_TAG}_{tag}.png")
        scene.render.filepath = out_path
        print(
            f"[clay-cam] {tag}: local_pos={loc_three}, local_target={tgt_three}, "
            f"world_pos=({loc_three[0]:.2f}, {loc_three[1] - 3.5:.2f}, {loc_three[2] - 98.8:.2f}), "
            f"world_target=({tgt_three[0]:.2f}, {tgt_three[1] - 3.5:.2f}, {tgt_three[2] - 98.8:.2f}), hfov_deg=70.0"
        )
        bpy.ops.render.render(write_still=True)
        print(f"[clay] wrote {out_path}")

    col_parts.hide_render = False
    col_parts.hide_viewport = False
    col_preview.hide_render = True


def main():
    clear_scene()
    col_parts = ensure_collection("ScorpionParts")
    col_preview = ensure_collection("ScorpionPreview")

    base_mat = bpy.data.materials.new("ScorpionChitinBase")
    base_mat.use_nodes = True

    parts = []
    parts.append(build_carapace(col_parts, base_mat))
    parts.append(build_eyes(col_parts, base_mat))
    parts.append(build_chelicera(col_parts, base_mat, "L", -1.0))
    parts.append(build_chelicera(col_parts, base_mat, "R", 1.0))
    for i in range(5):
        parts.append(build_tail_segment(col_parts, base_mat, i, TAIL_LENGTHS[i], TAIL_RADII[i]))
    parts.append(build_telson(col_parts, base_mat, TAIL_LENGTHS[5], TAIL_RADII[5]))
    for side, s in (("L", -1.0), ("R", 1.0)):
        parts.append(build_claw_upper(col_parts, base_mat, side, s))
        parts.append(build_claw_forearm(col_parts, base_mat, side, s))
        parts.append(build_claw_palm(col_parts, base_mat, side, s))
        parts.append(build_claw_movable(col_parts, base_mat, side, s))
    parts.append(build_leg_femur(col_parts, base_mat))
    parts.append(build_leg_tibia(col_parts, base_mat))

    parts_by_name = {o.name: o for o in parts}

    unique_tris = 0
    instanced_tris = 0
    part_stats = {}
    for o in parts:
        tris = sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)
        inst = 8 if o.name in ("scorpion_leg_femur_mesh", "scorpion_leg_tibia_mesh") else 1
        unique_tris += tris
        instanced_tris += tris * inst
        part_stats[o.name] = {"triangles": tris, "instances": inst}
    print(f"[build_scorpion] unique_tris={unique_tris}, instanced_tris={instanced_tris} (cap 25000)")

    build_posed_preview(col_preview, parts_by_name)
    if CLAY_ONLY or MEASURE_ONLY:
        render_clay_views(col_parts, col_preview)
        return

    measure_posed_clearance(col_preview)
    auto_uv_unwrap(parts)
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(WORK_DIR, exist_ok=True)

    blend_path = os.path.join(WORK_DIR, "scorpion_r4.blend")
    col_preview.hide_viewport = True
    col_preview.hide_render = True
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    glb_path = os.path.join(OUT_DIR, "scorpion.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_materials="NONE",
        export_normals=True,
        export_texcoords=True,
    )
    glb_mb = os.path.getsize(glb_path) / (1024.0 * 1024.0)
    print(f"[build_scorpion] exported {glb_path} ({glb_mb:.3f} MB)")

    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    manifest = {
        "asset": "hero_giant_scorpion",
        "version": 4,
        "glb": "scorpion.glb",
        "textures": {
            "albedo": "scorpion_albedo.png",
            "normal": "scorpion_normal.png",
            "orm": "scorpion_orm.png",
        },
        "textureResolution": 1280,
        "textureDiskMB": 0.0,
        "glbDiskMB": round(glb_mb, 3),
        "uniqueTriangles": unique_tris,
        "instancedTriangles": instanced_tris,
        "drawCalls": 34,
        "emissive": False,
        "parts": part_stats,
    }
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)


if __name__ == "__main__":
    main()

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
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "scorpion_r9")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
CLAY_ONLY = "--clay-only" in argv
MEASURE_ONLY = "--measure-only" in argv
CLAY_HI_RES = "--hi-res" in argv
TAKE_TAG = "r9_c1"
if "--take" in argv:
    idx = argv.index("--take")
    if idx + 1 < len(argv):
        TAKE_TAG = argv[idx + 1]

# Synchronized rig dimensions (MUST match src/creatures/scorpion.ts — Round 12 S09 angular plates, long thick wide legs, open toothed claws)
HIP_HEIGHT_M = 0.34
BODY_PITCH_RAD = 0.04
FEMUR_LENGTH_M = 1.26
TIBIA_LENGTH_M = 1.56
TAIL_LENGTHS = [0.68, 0.72, 0.76, 0.80, 0.78, 0.62]
TAIL_RADII = [0.34, 0.32, 0.30, 0.28, 0.26, 0.31]
CLAW_UPPER_LEN = 0.80
CLAW_FOREARM_LEN = 0.82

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


def make_mesh_object(name, bm, collection, material=None, split_marked_sharp=False, split_angle_deg=None):
    """Finalize bmesh with smooth shading on curved surfaces and crisp creases on keels, rims, and joints."""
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

    if split_marked_sharp or split_angle_deg is not None:
        mod = obj.modifiers.new("PlateRims", "EDGE_SPLIT")
        mod.use_edge_angle = split_angle_deg is not None
        if split_angle_deg is not None:
            mod.split_angle = math.radians(split_angle_deg)
        mod.use_edge_sharp = bool(split_marked_sharp)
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


def add_overlapping_plate(bm, z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift, thickness=0.115, arc_segs=26):
    """Hard overlapping tergite plate with crisp stepped leading rim, transverse ridge & bold raised hind rim (Round 12 S09)."""
    z_step = z_front * 0.84 + z_back * 0.16
    z_mid = z_front * 0.48 + z_back * 0.52
    z_lip = z_front * 0.14 + z_back * 0.86
    hw_step = hw_front * 0.84 + hw_back * 0.16
    hw_mid = hw_front * 0.48 + hw_back * 0.52
    hw_lip = hw_front * 0.14 + hw_back * 0.86
    stations = [
        (z_front,        hw_front * 0.94, y_front - 0.095, 0.000, 0.00),
        (z_step,         hw_step * 1.03,  y_front + rim_lift * 1.05, 0.062, 1.15),
        (z_mid,          hw_mid * 1.00,   y_back + rim_lift * 0.58, 0.044, 0.95),
        (z_lip,          hw_lip * 1.05,   y_back + rim_lift * 1.68, 0.088, 1.45),
        (z_back,         hw_back * 1.01,  y_back + rim_lift * 0.85, 0.052, 0.85),
    ]
    top_rows = []
    bot_rows = []
    for st_idx, (zp, rx, yt, flare, ridge_w) in enumerate(stations):
        t_row = []
        b_row = []
        for k in range(arc_segs + 1):
            u = (k / arc_segs) * 2.0 - 1.0
            ang = u * (math.pi * 0.52)
            # Bold median keel + paired lateral carinae + subtle scalloped transverse ribbing
            median_ridge = 0.068 * ridge_w * math.exp(-(u * 5.2) ** 2)
            lat_ridge = 0.052 * ridge_w * math.exp(-((abs(u) - 0.46) * 5.5) ** 2)
            outer_keel = 0.036 * ridge_w * math.exp(-((abs(u) - 0.80) * 6.5) ** 2)
            x = (rx + flare) * math.sin(ang)
            y_base = -0.02
            y_top = y_base + (yt - y_base) * (math.cos(ang * 0.88) ** 0.82) + median_ridge + lat_ridge + outer_keel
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
        # Sharp crease on leading step, transverse crest, raised hind rim, and trailing edge so plates are countable in clay
        for rim_row in (top_rows[1], top_rows[-2], top_rows[-1]):
            e_rim = bm.edges.get((rim_row[k], rim_row[k + 1]))
            if e_rim is not None:
                e_rim.smooth = False
    for ir in range(len(top_rows) - 1):
        bm.faces.new((bot_rows[ir][0], top_rows[ir][0], top_rows[ir + 1][0], bot_rows[ir + 1][0]))
        bm.faces.new((top_rows[ir][-1], bot_rows[ir][-1], bot_rows[ir + 1][-1], top_rows[ir + 1][-1]))


def build_carapace(col, mat):
    """Armoured scorpion body (Round 12 S09): recessed core + ridged head shield + 6 bold countable overlapping tergite plates."""
    bm = bmesh.new()

    # 1. Recessed inner body core (strictly BELOW the stair-stepped plates so all 6 tergites stand proud in 3D!)
    z_stations = [
        (-1.44, 0.46,  0.52,  0.02),
        (-1.12, 0.72,  0.62, -0.10),
        (-0.74, 0.92,  0.66, -0.18),
        (-0.30, 1.00,  0.60, -0.22),
        ( 0.14, 0.94,  0.48, -0.22),
        ( 0.54, 0.82,  0.34, -0.20),
        ( 0.94, 0.70,  0.26, -0.16),
        ( 1.24, 0.58,  0.18, -0.12),
        ( 1.44, 0.44,  0.10, -0.07),
    ]
    radial_segs = 22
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

    c_back = bm.verts.new(three_to_blender((0.0, 0.16, -1.42)))
    c_front = bm.verts.new(three_to_blender((0.0, -0.02, 1.44)))
    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((c_back, rings[0][sn], rings[0][s]))
        bm.faces.new((c_front, rings[-1][s], rings[-1][sn]))

    # 2. Angular, keeled prosoma HEAD SHIELD (lower front slope so all 6 back plates stair-step clearly above it in fit view!)
    head_stations = [
        (0.46, 0.92, 0.44,  0.03),
        (0.64, 0.90, 0.42,  0.02),
        (0.84, 0.86, 0.38,  0.00),
        (1.02, 0.82, 0.34, -0.01),
        (1.20, 0.76, 0.30, -0.02),
        (1.36, 0.70, 0.26, -0.02),
        (1.48, 0.60, 0.21, -0.01),
    ]
    h_arc = 24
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
            # Crisp raised hind rim of the head shield separating prosoma from tergite 1
            if z < 0.56:
                y += 0.095 * (1.0 - (z - 0.46) / 0.10) * (0.4 + 0.6 * dome)
            # Bold paired superciliary/dorsal carinae + median ocular ridge
            y += 0.058 * math.exp(-((abs(u) - 0.38) * 5.2) ** 2)
            y += 0.036 * math.exp(-((abs(u) - 0.72) * 6.0) ** 2)
            occ = math.exp(-((z - 0.86) / 0.14) ** 2) * math.exp(-(u * 5.0) ** 2)
            y += 0.150 * occ
            # Bilobed overhanging frontal brow framing the dark mouthparts between the arms
            if z > 0.90:
                t_fwd = min(1.0, (z - 0.90) / 0.56)
                y += 0.110 * t_fwd * math.exp(-((abs(u) - 0.36) * 4.4) ** 2)
                y -= 0.068 * t_fwd * math.exp(-(u * 5.0) ** 2)
                y += 0.058 * t_fwd * math.exp(-((abs(u) - 0.76) * 6.5) ** 2)
            z_mod = z - 0.07 * math.exp(-(u * 4.8) ** 2) * max(0.0, (z - 1.18) / 0.28)
            tr.append(bm.verts.new(three_to_blender((x, y, z_mod))))
            br.append(bm.verts.new(three_to_blender((x * 0.94, y - 0.085, z_mod))))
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

    # 3. Six stair-stepped overlapping mesosoma back plates rising steadily toward the rear so ALL 6 rims are countable in fit view!
    tergites = [
        # (z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift)
        ( 0.44,  0.14, 0.92, 1.04, 0.38, 0.50, 0.145),
        ( 0.13, -0.18, 1.04, 1.14, 0.52, 0.65, 0.165),
        (-0.19, -0.50, 1.14, 1.16, 0.66, 0.79, 0.180),
        (-0.51, -0.82, 1.14, 1.04, 0.78, 0.91, 0.190),
        (-0.83, -1.14, 1.00, 0.84, 0.86, 0.98, 0.185),
        (-1.15, -1.44, 0.80, 0.56, 0.88, 0.96, 0.165),
    ]
    for zf, zb, hwf, hwb, yf, yb, lift in tergites:
        add_overlapping_plate(bm, zf, zb, hwf, hwb, yf, yb, lift, thickness=0.115, arc_segs=26)

    return make_mesh_object("scorpion_carapace", bm, col, mat, split_marked_sharp=True)


def build_eyes(col, mat):
    """Small median eye pair perched on top of the carapace + tiny lateral ocelli (Round 11 S09 match)."""
    bm = bmesh.new()
    for sx in (-1.0, 1.0):
        add_ellipsoid(bm, (sx * 0.095, 0.565, 0.84), (0.042, 0.036, 0.044), u_segs=10, v_segs=7)
        for j in range(3):
            add_ellipsoid(
                bm,
                (sx * (0.52 + j * 0.036), 0.280 - j * 0.016, 1.24 + j * 0.036),
                (0.020, 0.018, 0.022),
                u_segs=8,
                v_segs=6,
            )
    return make_mesh_object("scorpion_eyes", bm, col, mat)


def build_chelicera(col, mat, side, side_sign):
    """Compact angular V-shaped mouthparts/chelicerae tucked tightly under the frontal brow (Round 12 S09)."""
    bm = bmesh.new()
    s = side_sign
    # Compact keeled basal jaw tucked inside the frontal mouth arch (<= 1/6 of body width)
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.02, -0.06),
            (s * 0.04, 0.01, 0.05),
            (s * 0.04, -0.02, 0.16),
            (s * 0.01, -0.05, 0.25),
        ],
        radii=[(0.095, 0.085), (0.105, 0.092), (0.090, 0.080), (0.055, 0.048)],
        radial_segs=10,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        axis_hint=(0.0, 1.0, 0.0),
    )
    # Inward-curving upper chelicera fang
    add_lofted_tube(
        bm,
        centers=[
            (s * 0.03, 0.01, 0.15),
            (s * 0.02, -0.01, 0.25),
            (-s * 0.04, -0.05, 0.33),
            (-s * 0.10, -0.08, 0.37),
        ],
        radii=[(0.052, 0.045), (0.042, 0.036), (0.028, 0.024), (0.011, 0.010)],
        radial_segs=8,
        axis_hint=(0.0, 1.0, 0.0),
    )
    # Inward-curving lower chelicera fang
    add_lofted_tube(
        bm,
        centers=[
            (s * 0.03, -0.06, 0.14),
            (s * 0.03, -0.08, 0.24),
            (-s * 0.02, -0.10, 0.32),
            (-s * 0.09, -0.09, 0.36),
        ],
        radii=[(0.046, 0.040), (0.036, 0.032), (0.024, 0.021), (0.010, 0.009)],
        radial_segs=8,
        axis_hint=(0.0, 1.0, 0.0),
    )
    return make_mesh_object(f"scorpion_chelicera_jaw_{side}", bm, col, mat, split_angle_deg=42.0)


def build_tail_segment(col, mat, idx, length, radius):
    """Angular blocky metasoma segment with sharp longitudinal keels and narrow pinched waists (Round 12 S09)."""
    bm = bmesh.new()
    rx = radius * 0.96
    rz = radius * 1.10
    centers = [
        (0.0, -0.02, 0.000),
        (0.0, length * 0.08, 0.004),
        (0.0, length * 0.20, 0.014),
        (0.0, length * 0.50, 0.020),
        (0.0, length * 0.78, 0.018),
        (0.0, length * 0.88, 0.012),
        (0.0, length * 0.95, 0.004),
        (0.0, length + 0.02, 0.000),
    ]
    # Narrow pinched waists (0.48*r) -> blocky keeled body (1.02*r) -> flared angular distal collar (1.14*r) -> narrow waist!
    radii = [
        (rx * 0.48, rz * 0.48),
        (rx * 0.54, rz * 0.56),
        (rx * 0.98, rz * 1.02),
        (rx * 1.02, rz * 1.06),
        (rx * 1.04, rz * 1.08),
        (rx * 1.14, rz * 1.20),
        (rx * 0.62, rz * 0.66),
        (rx * 0.48, rz * 0.48),
    ]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=18,
        keel_amp=0.34,
        keel_count=6.0,
        keel_full_ring=True,
        keel_power=3.6,
        phase=math.pi / 6.0,
        axis_hint=(0.0, 0.0, 1.0),
    )
    return make_mesh_object(f"scorpion_tail_mesh_{idx}", bm, col, mat, split_angle_deg=38.0)


def build_telson(col, mat, length, radius):
    """Drop-shaped keeled venom bulb with a THICK curved thorn sting (NOT a thin wire — Round 12 S09)."""
    bm = bmesh.new()
    ves_centers = [
        (0.0, -0.02, 0.00),
        (0.0, length * 0.16, 0.012),
        (0.0, length * 0.42, 0.032),
        (0.0, length * 0.72, 0.060),
        (0.0, length * 1.04, 0.095),
        (0.0, length * 1.32, 0.135),
        (0.0, length * 1.54, 0.180),
    ]
    # Pinched waist -> elongated drop-shaped bulb -> thick thorn root
    ves_radii = [
        (radius * 0.40, radius * 0.42),
        (radius * 0.68, radius * 0.72),
        (radius * 0.90, radius * 0.96),
        (radius * 0.92, radius * 0.98),
        (radius * 0.76, radius * 0.82),
        (radius * 0.52, radius * 0.56),
        (radius * 0.36, radius * 0.38),
    ]
    add_lofted_tube(
        bm,
        centers=ves_centers,
        radii=ves_radii,
        radial_segs=18,
        keel_amp=0.14,
        keel_count=6.0,
        keel_full_ring=True,
        keel_power=2.6,
        axis_hint=(0.0, 0.0, 1.0),
    )

    # THICK, heavy curved thorn sting (root ~0.12 m thick, tapering cleanly to a sharp curved barb — NOT a thin wire!)
    sting_centers = [
        (0.0, length * 1.50, 0.175),
        (0.0, length * 1.76, 0.235),
        (0.0, length * 2.00, 0.315),
        (0.0, length * 2.22, 0.415),
        (0.0, length * 2.40, 0.525),
        (0.0, length * 2.52, 0.635),
        (0.0, length * 2.58, 0.735),
    ]
    sting_radii = [
        (radius * 0.38, radius * 0.40),
        (radius * 0.32, radius * 0.34),
        (radius * 0.25, radius * 0.27),
        (radius * 0.18, radius * 0.19),
        (radius * 0.11, radius * 0.12),
        (radius * 0.055, radius * 0.060),
        (0.012, 0.012),
    ]
    add_lofted_tube(
        bm,
        centers=sting_centers,
        radii=sting_radii,
        radial_segs=14,
        keel_amp=0.06,
        keel_count=4.0,
        keel_full_ring=True,
        axis_hint=(1.0, 0.0, 0.0),
    )
    return make_mesh_object("scorpion_telson_mesh", bm, col, mat, split_angle_deg=42.0)


def build_claw_upper(col, mat, side, side_sign):
    """Angular, strongly keeled upper pedipalp arm segment with sharp stepped joint collars (Round 12 S09)."""
    bm = bmesh.new()
    L = CLAW_UPPER_LEN
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (s * L * 0.10, 0.01, 0.01),
            (s * L * 0.22, 0.03, 0.02),
            (s * L * 0.56, 0.04, 0.03),
            (s * L * 0.84, 0.03, 0.02),
            (s * L * 0.92, 0.01, 0.01),
            (s * L, 0.0, 0.0),
        ],
        radii=[
            (0.13, 0.12),
            (0.15, 0.14),
            (0.24, 0.22),
            (0.25, 0.23),
            (0.27, 0.24),
            (0.16, 0.15),
            (0.14, 0.13),
        ],
        radial_segs=12,
        keel_amp=0.24,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.8,
        phase=math.pi * 0.25,
        flatten_bottom=0.14,
        dorsal_ridge_amp=0.06,
    )
    return make_mesh_object(f"scorpion_claw_upper_mesh_{side}", bm, col, mat, split_angle_deg=38.0)


def build_claw_forearm(col, mat, side, side_sign):
    """Angular, strongly keeled pedipalp forearm (patella) with sharp stepped joint flanges (Round 12 S09)."""
    bm = bmesh.new()
    L = CLAW_FOREARM_LEN
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (s * L * 0.10, 0.01, 0.01),
            (s * L * 0.24, 0.03, 0.03),
            (s * L * 0.62, 0.04, 0.04),
            (s * L * 0.86, 0.03, 0.03),
            (s * L * 0.94, 0.01, 0.01),
            (s * L, 0.0, 0.0),
        ],
        radii=[
            (0.14, 0.13),
            (0.17, 0.16),
            (0.27, 0.25),
            (0.29, 0.27),
            (0.32, 0.29),
            (0.20, 0.19),
            (0.18, 0.17),
        ],
        radial_segs=12,
        keel_amp=0.24,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.8,
        phase=math.pi * 0.25,
        flatten_bottom=0.14,
        dorsal_ridge_amp=0.07,
    )
    return make_mesh_object(f"scorpion_claw_forearm_mesh_{side}", bm, col, mat, split_angle_deg=38.0)


def build_claw_palm(col, mat, side, side_sign):
    """Rough, deep keeled S09 hand with rows of low chitin bumps + thick toothed upper finger held OPEN (Round 12 S09)."""
    bm = bmesh.new()
    s = side_sign

    # 1. Deep, angular, keeled hand (manus): x = 0.00 .. 0.82 (~53% of ~1.54 m claw length)
    #    radii = (rx_depth_Z, ry_height_Y) — ry up to 0.51 targets palm_h / claw_len ~ 0.67-0.68 (S09: 0.679 ± 0.04)!
    palm_centers = [
        (s * -0.02, 0.00, 0.00),
        (s *  0.12, 0.03, 0.02),
        (s *  0.30, 0.05, 0.04),
        (s *  0.48, 0.05, 0.05),
        (s *  0.66, 0.04, 0.04),
        (s *  0.78, 0.03, 0.03),
        (s *  0.86, 0.02, 0.02),
    ]
    palm_radii = [
        (0.24, 0.25),
        (0.42, 0.42),
        (0.48, 0.50),
        (0.50, 0.52),
        (0.44, 0.45),
        (0.35, 0.36),
        (0.25, 0.26),
    ]
    add_lofted_tube(
        bm,
        centers=palm_centers,
        radii=palm_radii,
        radial_segs=18,
        keel_amp=0.18,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.6,
        phase=math.pi * 0.25,
        flatten_bottom=0.10,
        dorsal_ridge_amp=0.08,
    )

    # Two distinct rows of low chitin bumps on the camera-facing (+Z) & upper outer face of the rough hand (S09 Point 3)
    for tx, ty, tz, rx, ry, rz in (
        (0.18,  0.26, 0.46, 0.068, 0.052, 0.064),
        (0.34,  0.30, 0.52, 0.074, 0.056, 0.068),
        (0.50,  0.28, 0.50, 0.070, 0.054, 0.064),
        (0.64,  0.22, 0.44, 0.062, 0.048, 0.058),
        (0.20, -0.10, 0.50, 0.068, 0.052, 0.064),
        (0.38, -0.12, 0.54, 0.074, 0.056, 0.068),
        (0.56, -0.10, 0.50, 0.070, 0.052, 0.062),
        (0.70, -0.06, 0.42, 0.060, 0.046, 0.054),
    ):
        add_ellipsoid(bm, (s * tx, ty, tz), (rx, ry, rz), u_segs=6, v_segs=4)

    # 2. Thick, powerful upper fixed finger (~47% of total claw length: x = 0.76 .. 1.50), angled OPEN, tapering to a point
    fixed_centers = [
        (s * 0.76,  0.20,  0.04),
        (s * 0.92,  0.28,  0.08),
        (s * 1.08,  0.31,  0.12),
        (s * 1.24,  0.28,  0.15),
        (s * 1.38,  0.20,  0.18),
        (s * 1.50,  0.10,  0.21),
    ]
    # Thick root tapering to a strong curved point
    fixed_radii = [
        (0.20, 0.22),
        (0.175, 0.19),
        (0.148, 0.158),
        (0.115, 0.120),
        (0.074, 0.076),
        (0.024, 0.024),
    ]
    add_lofted_tube(
        bm,
        centers=fixed_centers,
        radii=fixed_radii,
        radial_segs=12,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
        phase=math.pi * 0.25,
        dorsal_ridge_amp=0.05,
    )

    # 4 integrated serrated gripping teeth along the inner lower edge of the upper fixed finger
    for tx, ty, tz, rad in (
        (0.92, 0.12, 0.08, 0.064),
        (1.06, 0.15, 0.11, 0.058),
        (1.20, 0.14, 0.14, 0.050),
        (1.34, 0.09, 0.17, 0.038),
    ):
        add_ellipsoid(bm, (s * tx, ty, tz), (rad * 1.20, rad * 1.05, rad * 0.72), u_segs=5, v_segs=4)

    return make_mesh_object(f"scorpion_claw_palm_mesh_{side}", bm, col, mat, split_angle_deg=40.0)


def build_claw_movable(col, mat, side, side_sign):
    """Thick, powerful lower movable finger (~47% of claw length), toothed on inner edge, held OPEN (Round 12 S09)."""
    bm = bmesh.new()
    s = side_sign
    mov_centers = [
        (0.00,      0.00, 0.00),
        (s * 0.15, -0.05, 0.04),
        (s * 0.31, -0.06, 0.08),
        (s * 0.46, -0.02, 0.12),
        (s * 0.60,  0.05, 0.16),
        (s * 0.72,  0.14, 0.20),
    ]
    mov_radii = [
        (0.20, 0.22),
        (0.175, 0.19),
        (0.145, 0.155),
        (0.112, 0.118),
        (0.072, 0.074),
        (0.022, 0.022),
    ]
    add_lofted_tube(
        bm,
        centers=mov_centers,
        radii=mov_radii,
        radial_segs=12,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
        phase=math.pi * 0.25,
    )
    # 4 distinct serrated gripping teeth along the inner upper edge of the lower movable finger
    for tx, ty, tz, rad in (
        (0.16, 0.11, 0.04, 0.066),
        (0.31, 0.10, 0.08, 0.060),
        (0.45, 0.12, 0.11, 0.050),
        (0.58, 0.15, 0.15, 0.038),
    ):
        add_ellipsoid(bm, (s * tx, ty, tz), (rad * 0.85, rad * 1.15, rad * 0.72), u_segs=5, v_segs=4)
    return make_mesh_object(f"scorpion_claw_movable_mesh_{side}", bm, col, mat, split_angle_deg=40.0)


def build_leg_femur(col, mat):
    """Long, thick, angular keeled upper leg with crisp stepped coxa & knee collars (Round 12 S09)."""
    bm = bmesh.new()
    L = FEMUR_LENGTH_M
    # 1. Thick angular coxa/trochanter collar (0..18% of L)
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.09, 0.015, 0.0),
            (L * 0.18, 0.008, 0.0),
        ],
        radii=[
            (0.165, 0.155),
            (0.195, 0.180),
            (0.140, 0.135),
        ],
        radial_segs=10,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
    )
    # 2. Thick keeled femur shaft (17%..79% of L)
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.17, 0.008, 0.0),
            (L * 0.30, 0.045, 0.0),
            (L * 0.52, 0.055, 0.0),
            (L * 0.72, 0.035, 0.0),
            (L * 0.80, 0.010, 0.0),
        ],
        radii=[
            (0.145, 0.138),
            (0.182, 0.168),
            (0.168, 0.156),
            (0.148, 0.138),
            (0.122, 0.118),
        ],
        radial_segs=10,
        keel_amp=0.16,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
    )
    # 3. Bold angular patella knee joint (78%..101% of L)
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.78, 0.010, 0.0),
            (L * 0.88, 0.050, 0.0),
            (L * 0.96, 0.035, 0.0),
            (L * 1.01, 0.00, 0.0),
        ],
        radii=[
            (0.122, 0.118),
            (0.172, 0.158),
            (0.156, 0.146),
            (0.124, 0.120),
        ],
        radial_segs=10,
        keel_amp=0.15,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
    )
    return make_mesh_object("scorpion_leg_femur_mesh", bm, col, mat, split_angle_deg=42.0)


def build_leg_tibia(col, mat):
    """Long, thick, angular keeled 4-segment lower leg tapering to a strong planted foot (Round 12 S09)."""
    bm = bmesh.new()
    L = TIBIA_LENGTH_M
    # Joint 1: Thick keeled tibia (0..38% of L)
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.10, 0.025, 0.0),
            (L * 0.25, 0.045, 0.0),
            (L * 0.35, 0.038, 0.0),
            (L * 0.39, 0.018, 0.0),
        ],
        radii=[
            (0.126, 0.122),
            (0.154, 0.144),
            (0.138, 0.130),
            (0.118, 0.112),
            (0.096, 0.094),
        ],
        radial_segs=10,
        keel_amp=0.15,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
    )
    # Joint 2: Keeled basitarsus (38%..70% of L)
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.38, 0.018, 0.0),
            (L * 0.47, 0.035, 0.0),
            (L * 0.60, 0.030, 0.0),
            (L * 0.68, 0.022, 0.0),
            (L * 0.71, 0.012, 0.0),
        ],
        radii=[
            (0.096, 0.094),
            (0.118, 0.112),
            (0.102, 0.096),
            (0.086, 0.082),
            (0.070, 0.068),
        ],
        radial_segs=10,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
    )
    # Joint 3: Tapering metatarsus (70%..89% of L)
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.70, 0.012, 0.0),
            (L * 0.77, 0.022, 0.0),
            (L * 0.85, 0.018, 0.0),
            (L * 0.90, 0.010, 0.0),
        ],
        radii=[
            (0.070, 0.068),
            (0.084, 0.078),
            (0.068, 0.064),
            (0.048, 0.046),
        ],
        radial_segs=8,
        keel_amp=0.12,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.2,
    )
    # Joint 4: Strong tarsus claw planting cleanly at (L, 0, 0)
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.89, 0.010, 0.0),
            (L * 0.94, 0.012, 0.0),
            (L * 0.975, 0.006, 0.0),
            (L * 1.00, 0.000, 0.0),
        ],
        radii=[
            (0.048, 0.046),
            (0.046, 0.042),
            (0.026, 0.024),
            (0.010, 0.010),
        ],
        radial_segs=8,
        keel_amp=0.06,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.0,
    )
    return make_mesh_object("scorpion_leg_tibia_mesh", bm, col, mat, split_angle_deg=42.0)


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

    # Small dark mouth pincers tucked under the carapace rim (Round 11 S09)
    for side, s in (("L", -1.0), ("R", 1.0)):
        cg = make_empty(f"p_chel_{side}", body, (s * 0.15, -0.04, 1.14), (0.05, s * 0.06, 0.0))
        attach_mesh(f"scorpion_chelicera_jaw_{side}", f"p_chel_mesh_{side}", cg)

    # Tail (Round 11 S09): 5 heavy segments rising visibly as a column slightly to the right behind the body,
    # bending forward & to the left at the top of the frame so all 5 segments read beside & above the drop-shaped bulb,
    # with the long curved sting tip near S09's (0.475, 0.429).
    tail_curl = 1.00
    tail_weights = [-0.14, 0.04, 0.22, 0.48, 0.76, 0.78]
    tail_yaws =    [ 0.20, 0.14, -0.12, -0.48, -0.44, -0.16]
    tail_rolls =   [-0.34, -0.18,  0.22,  0.72,  0.68,  0.28]
    parent_tail = body
    for i, seg_len in enumerate(TAIL_LENGTHS):
        loc = (0.0, 0.54, -1.36) if i == 0 else (0.0, TAIL_LENGTHS[i - 1], 0.0)
        pitch = tail_curl * tail_weights[i]
        tg = make_empty(f"p_tail_{i}", parent_tail, loc, (pitch, tail_yaws[i], tail_rolls[i]), order="YXZ")
        mesh_name = f"scorpion_tail_mesh_{i}" if i < 5 else "scorpion_telson_mesh"
        attach_mesh(mesh_name, f"p_tail_m_{i}", tg)
        parent_tail = tg

    # Claws (Round 12 S09): angular keeled arm segments sweeping outward & up (well clear of 0.70m plinths)
    # to rough keeled hands with thick toothed fingers held OPEN.
    for side, s in (("L", -1.0), ("R", 1.0)):
        sh = make_empty(f"p_sh_{side}", body, (s * 0.64, 0.48, 0.96), (-BODY_PITCH_RAD * 0.4, -s * 0.36, s * 0.22))
        attach_mesh(f"scorpion_claw_upper_mesh_{side}", f"p_up_{side}", sh)
        fo = make_empty(f"p_fo_{side}", sh, (s * CLAW_UPPER_LEN, 0.0, 0.0), (0.0, -s * 0.14, s * 0.08))
        attach_mesh(f"scorpion_claw_forearm_mesh_{side}", f"p_fo_m_{side}", fo)
        pa = make_empty(f"p_pa_{side}", fo, (s * CLAW_FOREARM_LEN, 0.0, 0.0), (0.04, s * 0.56, -s * 0.08))
        attach_mesh(f"scorpion_claw_palm_mesh_{side}", f"p_pa_m_{side}", pa)
        mv = make_empty(f"p_mv_{side}", pa, (s * 0.76, -0.22, 0.04), (0.0, 0.0, -s * 0.48))
        attach_mesh(f"scorpion_claw_movable_mesh_{side}", f"p_mv_m_{side}", mv)

    # Legs (Round 12 S09): 8 long thick wide-splayed legs; knees stand beside the back about level with its top,
    # feet planted wide of the body (within 0.01 m of y=0, zero plinth contact), nearest pair reaching toward claws' elbows.
    hip_z =       [0.64,  0.16, -0.32, -0.78]
    rest_foot_z = [1.46,  0.84,  0.20, -0.44]
    rest_foot_x = [1.96,  2.36,  2.60,  2.54]
    L1, L2 = FEMUR_LENGTH_M, TIBIA_LENGTH_M
    body_rot_inv = Euler((-BODY_PITCH_RAD, 0.0, 0.0), "XYZ").to_matrix()
    for side, s in (("L", -1.0), ("R", 1.0)):
        for i in range(4):
            hx, hy, hz = s * 0.72, 0.04, hip_z[i]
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
        os.makedirs(WORK_DIR, exist_ok=True)
        clay_blend = "/home/user/workspace/repo/out/work/scorpion_r11/scorpion_r11_clay.blend"
        os.makedirs(os.path.dirname(clay_blend), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=clay_blend)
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

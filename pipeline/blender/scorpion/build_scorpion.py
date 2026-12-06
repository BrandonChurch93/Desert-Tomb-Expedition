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
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "scorpion_r17", "clay")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
CLAY_ONLY = "--clay-only" in argv
MEASURE_ONLY = "--measure-only" in argv
CLAY_HI_RES = "--hi-res" in argv
TAKE_TAG = "r17_clay"
if "--take" in argv:
    idx = argv.index("--take")
    if idx + 1 < len(argv):
        TAKE_TAG = argv[idx + 1]

# Synchronized rig dimensions (MUST match src/creatures/scorpion.ts — Round 21 Clay 2 S09 armored anatomy)
HIP_HEIGHT_M = 0.72
BODY_PITCH_RAD = 0.20
FEMUR_LENGTH_M = 1.32
TIBIA_LENGTH_M = 1.88
TAIL_LENGTHS = [0.80, 0.84, 0.86, 0.82, 0.76, 0.56]
TAIL_RADII = [0.255, 0.242, 0.230, 0.218, 0.205, 0.31]
CLAW_UPPER_LEN = 0.88
CLAW_FOREARM_LEN = 0.96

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


def add_overlapping_plate(bm, z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift, thickness=0.14, arc_segs=24):
    """Bold arched overlapping tergite plate with crisp longitudinal keels and deep overlapping rear lip (Round 19 Clay 2 S09)."""
    z_step = z_front * 0.78 + z_back * 0.22
    z_mid = z_front * 0.42 + z_back * 0.58
    z_lip = z_front * 0.08 + z_back * 0.92
    hw_step = hw_front * 0.78 + hw_back * 0.22
    hw_mid = hw_front * 0.42 + hw_back * 0.58
    hw_lip = hw_front * 0.08 + hw_back * 0.92
    stations = [
        (z_front, hw_front * 0.94, y_front - 0.065, 0.000, 0.00),
        (z_step,  hw_step * 1.04,  y_front + rim_lift * 0.85, 0.042, 0.85),
        (z_mid,   hw_mid * 1.03,   y_back + rim_lift * 0.65,  0.048, 0.95),
        (z_lip,   hw_lip * 1.06,   y_back + rim_lift * 1.45,  0.072, 1.30),
        (z_back,  hw_back * 1.03,  y_back + rim_lift * 0.78,  0.048, 0.80),
    ]
    top_rows = []
    bot_rows = []
    for st_idx, (zp, rx, yt, flare, ridge_w) in enumerate(stations):
        t_row = []
        b_row = []
        for k in range(arc_segs + 1):
            u = (k / arc_segs) * 2.0 - 1.0
            ang = u * (math.pi * 0.50)
            # Bold central & twin lateral longitudinal carinae/keels along each overlapping plate
            median_ridge = 0.088 * ridge_w * math.exp(-(u * 6.0) ** 2)
            lat_ridge = 0.068 * ridge_w * math.exp(-((abs(u) - 0.48) * 6.0) ** 2)
            x = (rx + flare) * math.sin(ang)
            y_base = 0.05
            y_top = y_base + (yt - y_base) * (math.cos(ang * 0.88) ** 0.84) + median_ridge + lat_ridge
            t_row.append(bm.verts.new(three_to_blender((x, y_top, zp))))
            b_row.append(bm.verts.new(three_to_blender((x * 0.93, y_top - thickness, zp))))
        top_rows.append(t_row)
        bot_rows.append(b_row)

    for ir in range(len(top_rows) - 1):
        for k in range(arc_segs):
            bm.faces.new((top_rows[ir][k], top_rows[ir][k + 1], top_rows[ir + 1][k + 1], top_rows[ir + 1][k]))
    for k in range(arc_segs):
        bm.faces.new((top_rows[-1][k], top_rows[-1][k + 1], bot_rows[-1][k + 1], bot_rows[-1][k]))
        bm.faces.new((bot_rows[0][k], bot_rows[0][k + 1], top_rows[0][k + 1], top_rows[0][k]))
        # Subtle organic plate-overlap edge only at the trailing lip so plates round smoothly over the back
        e_rim = bm.edges.get((top_rows[-1][k], top_rows[-1][k + 1]))
        if e_rim is not None:
            e_rim.smooth = False
    for ir in range(len(top_rows) - 1):
        bm.faces.new((bot_rows[ir][0], top_rows[ir][0], top_rows[ir + 1][0], bot_rows[ir + 1][0]))
        bm.faces.new((top_rows[ir][-1], bot_rows[ir][-1], bot_rows[ir + 1][-1], top_rows[ir + 1][-1]))


def add_triangular_tooth(bm, base_three, tip_three, width_axis, half_w=0.045, half_d=0.032):
    """Crisp 4-sided triangular chitin tooth along jaw or arm front edge."""
    b = Vector(base_three)
    t = Vector(tip_three)
    axis = t - b
    if axis.length < 1e-5:
        return
    up = axis.normalized()
    w = Vector(width_axis).normalized()
    d = up.cross(w)
    if d.length < 1e-5:
        d = Vector((0.0, 0.0, 1.0))
    else:
        d = d.normalized()
    v0 = bm.verts.new(three_to_blender(b + w * half_w))
    v1 = bm.verts.new(three_to_blender(b + d * half_d))
    v2 = bm.verts.new(three_to_blender(b - w * half_w))
    v3 = bm.verts.new(three_to_blender(b - d * half_d))
    vt = bm.verts.new(three_to_blender(t))
    for a, c in ((v0, v1), (v1, v2), (v2, v3), (v3, v0)):
        try:
            bm.faces.new((a, c, vt))
        except ValueError:
            pass
    try:
        bm.faces.new((v3, v2, v1, v0))
    except ValueError:
        pass


def build_carapace(col, mat):
    """Large plated carapace with keels, a head with eyes and jaws, and 7 overlapping tergite plates stepping up toward the tail (Round 19 Clay 2 S09)."""
    bm = bmesh.new()

    # 1. Larger, broader, rising-back armored carapace core (~2.80 m across, rising toward the tail so every plate reads head-on)
    n_z = 22
    radial_segs = 26
    z_min, z_max = -1.62, 1.62

    def profile_at_z(z):
        u = (z - z_min) / (z_max - z_min)  # 0 at rear, 1 at front
        # Lean armored predator thorax (~2.25 m across) so forward arms, elbows, and outer pincer wedges dominate width
        hw = 0.42 + 0.64 * (math.sin(math.pi * (u ** 0.80)) ** 0.54)
        if z > 0.78:
            t_f = min(1.0, (z - 0.78) / 0.84)
            hw = hw * (1.0 - 0.20 * t_f) + 0.62 * 0.20 * t_f
        # Rises cleanly from scalloped head visor (y~0.46) to tall plated dorsal arch (y~0.92) toward the tail
        y_top = 0.24 + 0.60 * (math.sin(math.pi * (u ** 0.62)) ** 0.52)
        if z < -0.25:
            t_b = min(1.0, (-0.25 - z) / 1.37)
            y_top += 0.14 * (1.0 - t_b * 0.50) * math.sin(math.pi * (1.0 - t_b * 0.42))
        y_bot = -0.20 * (math.sin(math.pi * (u ** 0.88)) ** 0.68) - 0.04
        return hw, y_top, y_bot

    rings = []
    for iz in range(n_z):
        t = iz / (n_z - 1)
        z = z_min + (z_max - z_min) * (0.5 - 0.5 * math.cos(math.pi * t))
        if iz == 0:
            z = z_min + 0.015
        elif iz == n_z - 1:
            z = z_max - 0.015
        hw, y_top, y_bot = profile_at_z(z)
        ymid = 0.5 * (y_top + y_bot)
        ry_top = max(0.08, y_top - ymid)
        ry_bot = max(0.06, ymid - y_bot)
        ring = []
        for s in range(radial_segs):
            a = (s / radial_segs) * math.tau
            ca = math.cos(a)
            sa = math.sin(a)
            if sa >= 0.0:
                x = hw * (abs(ca) ** 0.86) * (1.0 if ca >= 0 else -1.0)
                y = ymid + ry_top * (sa ** 0.74)
                # Sculpted head visor & twin frontal brow keels overhanging the chelicerae
                if z > 0.62:
                    t_fwd = min(1.0, (z - 0.62) / 1.00)
                    brow = math.exp(-((abs(ca) - 0.34) * 2.4) ** 2) - 0.28 * math.exp(-(ca * 3.8) ** 2)
                    y += 0.105 * t_fwd * brow * sa
            else:
                x = hw * 0.92 * ca
                y = ymid - ry_bot * (abs(sa) ** 0.90)
            ring.append(bm.verts.new(three_to_blender((x, y, z))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    c_back = bm.verts.new(three_to_blender((0.0, 0.36, z_min)))
    c_front = bm.verts.new(three_to_blender((0.0, 0.14, z_max)))
    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((c_back, rings[0][sn], rings[0][s]))
        bm.faces.new((c_front, rings[-1][s], rings[-1][sn]))

    # 2. Seven deeply stepped overlapping keeled tergite plates stepping visibly UP and back toward the tail (Round 21 Clay 2 S09)
    plate_specs = [
        # (z_front, z_back, hw_f, hw_b, y_f, y_b, rim_lift)
        ( 1.46,  0.94, 0.72, 0.98, 0.46, 0.72, 0.210),
        ( 1.02,  0.52, 0.94, 1.12, 0.62, 0.88, 0.230),
        ( 0.58,  0.08, 1.08, 1.18, 0.76, 1.02, 0.245),
        ( 0.14, -0.34, 1.16, 1.18, 0.88, 1.12, 0.255),
        (-0.28, -0.76, 1.12, 1.08, 0.94, 1.10, 0.240),
        (-0.70, -1.16, 1.04, 0.92, 0.92, 1.02, 0.220),
        (-1.10, -1.58, 0.88, 0.70, 0.84, 0.86, 0.190),
    ]
    for zf, zb, hwf, hwb, yf, yb, rl in plate_specs:
        add_overlapping_plate(bm, zf, zb, hwf, hwb, yf, yb, rl, thickness=0.185, arc_segs=22)
        # Raised median & paired lateral armor ridges on each tergite plate so light catches every plate step
        zc = 0.5 * (zf + zb)
        yc = 0.5 * (yf + yb) + rl * 0.62
        add_ellipsoid(bm, (0.0, yc, zc), (0.14, 0.085, 0.22), u_segs=8, v_segs=5)
        for sx in (-1.0, 1.0):
            add_ellipsoid(bm, (sx * hwb * 0.42, yc - 0.06, zc - 0.02), (0.11, 0.075, 0.20), u_segs=8, v_segs=5)

    # 3. Sculpted prosoma head shield with prominent median ocular mound + frontal brow shield + lateral keels (Round 20 S09)
    add_overlapping_plate(bm, 1.62, 1.16, 0.68, 1.02, 0.36, 0.60, 0.115, thickness=0.12, arc_segs=18)
    add_ellipsoid(bm, (0.0, 0.76, 1.14), (0.30, 0.165, 0.24), u_segs=14, v_segs=8)
    for sx in (-1.0, 1.0):
        add_ellipsoid(bm, (sx * 0.14, 0.83, 1.18), (0.095, 0.068, 0.17), u_segs=10, v_segs=6)
        # Frontal-lateral head keels framing the eye cluster
        add_lofted_tube(
            bm,
            centers=[
                (sx * 0.22, 0.72, 1.20),
                (sx * 0.44, 0.62, 1.36),
                (sx * 0.60, 0.48, 1.48),
            ],
            radii=[(0.072, 0.060), (0.082, 0.068), (0.060, 0.052)],
            radial_segs=10,
            keel_amp=0.12,
            keel_count=4.0,
            keel_full_ring=True,
            keel_power=2.6,
        )

    # 4. Heavy rounded coxa/shoulder armour bosses flanking mouthparts left & right
    for sx in (-1.0, 1.0):
        add_lofted_tube(
            bm,
            centers=[
                (sx * 0.60, 0.12, 0.84),
                (sx * 0.76, 0.10, 1.04),
                (sx * 0.80, 0.03, 1.22),
                (sx * 0.68, -0.05, 1.36),
            ],
            radii=[(0.28, 0.27), (0.31, 0.30), (0.26, 0.26), (0.16, 0.16)],
            radial_segs=14,
            keel_amp=0.05,
            keel_count=4.0,
            keel_full_ring=True,
            keel_power=2.6,
            axis_hint=(0.0, 1.0, 0.0),
        )
        # Tapered armoured leg-hip buttresses along lower flanks
        for hz, hx, r_hip in (
            ( 0.64, 0.94, 0.24),
            ( 0.14, 1.02, 0.25),
            (-0.36, 1.00, 0.25),
            (-0.84, 0.88, 0.23),
        ):
            add_lofted_tube(
                bm,
                centers=[(sx * (hx - 0.16), 0.08, hz), (sx * (hx + 0.10), 0.05, hz)],
                radii=[(r_hip * 1.05, r_hip * 0.92), (r_hip * 0.82, r_hip * 0.76)],
                radial_segs=12,
                keel_amp=0.05,
                keel_count=4.0,
                keel_full_ring=True,
                keel_power=2.6,
            )

    return make_mesh_object("scorpion_carapace", bm, col, mat, split_angle_deg=52)


def build_eyes(col, mat):
    """Prominent glossy median eyes on the head shield + lateral eye clusters (Round 20 S09)."""
    bm = bmesh.new()
    # Twin glossy median eyes seated cleanly on the raised head tubercle
    for sx in (-1.0, 1.0):
        add_ellipsoid(bm, (sx * 0.115, 0.86, 1.18), (0.088, 0.072, 0.088), u_segs=10, v_segs=7)
    # Frontal-lateral cluster of 4 eyes per side along the head shield rim
    for sx in (-1.0, 1.0):
        for j, (ex, ey, ez, er) in enumerate((
            (0.28, 0.62, 1.46, 0.048),
            (0.42, 0.56, 1.49, 0.044),
            (0.55, 0.49, 1.46, 0.040),
            (0.66, 0.42, 1.40, 0.036),
        )):
            add_ellipsoid(
                bm,
                (sx * ex, ey, ez),
                (er, er * 0.88, er),
                u_segs=8,
                v_segs=5,
            )
    return make_mesh_object("scorpion_eyes", bm, col, mat)


def build_chelicera(col, mat, side, side_sign):
    """Compact tucked-in armored scorpion chelicerae pincers under the frontal visor (Round 20 S09, NOT a sticking-out crab mouth)."""
    bm = bmesh.new()
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0,        0.08, -0.04),
            (s * 0.04,   0.04,  0.08),
            (s * 0.02,  -0.02,  0.18),
            (-s * 0.04, -0.09,  0.26),
            (-s * 0.10, -0.15,  0.30),
        ],
        radii=[(0.16, 0.17), (0.17, 0.18), (0.13, 0.14), (0.08, 0.085), (0.030, 0.032)],
        radial_segs=12,
        keel_amp=0.07,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.6,
        axis_hint=(0.0, 1.0, 0.0),
    )
    for tz, ty, len_t in (
        (0.10, -0.03, 0.075),
        (0.17, -0.07, 0.080),
        (0.23, -0.11, 0.068),
    ):
        add_triangular_tooth(
            bm,
            base_three=(-s * 0.06, ty, tz),
            tip_three=(-s * (0.06 + len_t), ty - 0.02, tz + 0.015),
            width_axis=(0.0, 0.0, 1.0),
            half_w=0.024,
            half_d=0.022,
        )
    return make_mesh_object(f"scorpion_chelicera_jaw_{side}", bm, col, mat, split_angle_deg=48)


def build_tail_segment(col, mat, idx, length, radius):
    """Slender, angular 8-keeled metasoma segment clearly longer than thick (~2.4x) with pinched joints (Round 20 Clay 2 S09)."""
    bm = bmesh.new()
    rx = radius * 1.02
    rz = radius * 1.12
    t_vals =     [-0.06, 0.00, 0.12, 0.30, 0.52, 0.74, 0.88, 0.96, 1.02, 1.06]
    scale_vals = [ 0.72, 0.90, 1.00, 1.04, 1.02, 1.02, 1.05, 1.08, 0.92, 0.72]
    centers = []
    radii = []
    for t, sc in zip(t_vals, scale_vals):
        y = length * t
        z_arch = 0.03 * math.sin(math.pi * max(0.0, min(1.0, t)))
        centers.append((0.0, y, z_arch))
        radii.append((rx * sc, rz * sc))
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=24,
        keel_amp=0.145,
        keel_count=8.0,
        keel_full_ring=True,
        keel_power=3.0,
        phase=math.pi * 0.125,
        axis_hint=(0.0, 0.0, 1.0),
    )
    return make_mesh_object(f"scorpion_tail_mesh_{idx}", bm, col, mat, split_angle_deg=44)


def build_telson(col, mat, length, radius):
    """Bulbous teardrop venom vesicle tapering into a short, stout curved sting pointing down toward the head (Round 20 Clay 2 S09)."""
    bm = bmesh.new()
    ves_t =  [-0.10, 0.00, 0.16, 0.36, 0.56, 0.74, 0.88, 1.00]
    ves_sc = [ 0.42, 0.68, 0.96, 1.12, 1.06, 0.84, 0.56, 0.28]
    ves_centers = []
    ves_radii = []
    for t, sc in zip(ves_t, ves_sc):
        y = (length * 1.32) * t
        z = 0.04 * (max(0.0, t) ** 1.10)
        ves_centers.append((0.0, y, z))
        ves_radii.append((radius * sc * 0.92, radius * sc * 1.12))
    add_lofted_tube(
        bm,
        centers=ves_centers,
        radii=ves_radii,
        radial_segs=22,
        keel_amp=0.055,
        keel_count=6.0,
        keel_full_ring=True,
        keel_power=2.4,
        axis_hint=(0.0, 0.0, 1.0),
    )

    # Short, stout curved thorn sting pointing DOWN toward the head (local +Z curves downward toward the head)
    sting_centers = [
        (0.00, length * 1.24,  0.03),
        (0.00, length * 1.48,  0.08),
        (0.00, length * 1.70,  0.18),
        (0.00, length * 1.86,  0.32),
        (0.00, length * 1.94,  0.46),
        (0.00, length * 1.92,  0.60),
    ]
    sting_radii = [
        (radius * 0.34, radius * 0.38),
        (radius * 0.26, radius * 0.29),
        (radius * 0.19, radius * 0.21),
        (radius * 0.125, radius * 0.135),
        (radius * 0.062, radius * 0.068),
        (0.009, 0.009),
    ]
    add_lofted_tube(
        bm,
        centers=sting_centers,
        radii=sting_radii,
        radial_segs=14,
        keel_amp=0.035,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.2,
        axis_hint=(1.0, 0.0, 0.0),
    )
    return make_mesh_object("scorpion_telson_mesh", bm, col, mat, split_angle_deg=50)


def build_claw_upper(col, mat, side, side_sign):
    """Swollen, ridged, muscular pedipalp femur with pinched joints, bold longitudinal keels, and serrated leading edge (Round 20 S09, NOT a plain block)."""
    bm = bmesh.new()
    L = CLAW_UPPER_LEN
    s = side_sign
    t_vals =  [-0.08, 0.06, 0.22, 0.44, 0.66, 0.86, 0.98, 1.08]
    rx_vals = [ 0.16, 0.25, 0.35, 0.38, 0.36, 0.33, 0.28, 0.18]
    ry_vals = [ 0.15, 0.23, 0.32, 0.35, 0.33, 0.31, 0.25, 0.16]
    centers = [(s * L * t, 0.045 * math.sin(math.pi * max(0.0, min(1.0, t))), 0.045 * math.sin(math.pi * max(0.0, min(1.0, t)))) for t in t_vals]
    radii = [(rx, ry) for rx, ry in zip(rx_vals, ry_vals)]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=20,
        keel_amp=0.095,
        keel_count=6.0,
        keel_full_ring=True,
        keel_power=2.6,
        phase=math.pi * 0.16,
        axis_hint=(0.0, 1.0, 0.0),
    )
    # Swollen distal elbow condyle cuff
    add_ellipsoid(bm, (s * L * 0.96, 0.02, 0.02), (0.24, 0.30, 0.31), u_segs=12, v_segs=8)
    # Armored chitin serrations along front upper edge
    for tx, h_f in ((0.22, 0.115), (0.48, 0.135), (0.74, 0.110)):
        add_triangular_tooth(
            bm,
            base_three=(s * L * tx, 0.18, 0.28),
            tip_three=(s * L * tx, 0.27, 0.28 + h_f),
            width_axis=(1.0, 0.0, 0.0),
            half_w=0.068,
            half_d=0.040,
        )
    return make_mesh_object(f"scorpion_claw_upper_mesh_{side}", bm, col, mat, split_angle_deg=50)


def build_claw_forearm(col, mat, side, side_sign):
    """Swollen, ridged, muscular pedipalp patella/forearm flaring into a heavy armored wrist cuff (Round 20 S09, NOT a plain block)."""
    bm = bmesh.new()
    L = CLAW_FOREARM_LEN
    s = side_sign
    t_vals =  [-0.08, 0.06, 0.22, 0.44, 0.68, 0.88, 1.00, 1.08]
    rx_vals = [ 0.18, 0.32, 0.39, 0.40, 0.39, 0.42, 0.34, 0.22]
    ry_vals = [ 0.17, 0.30, 0.37, 0.38, 0.37, 0.40, 0.32, 0.20]
    centers = [(s * L * t, 0.05 * math.sin(math.pi * max(0.0, min(1.0, t))), 0.05 * math.sin(math.pi * max(0.0, min(1.0, t)))) for t in t_vals]
    radii = [(rx, ry) for rx, ry in zip(rx_vals, ry_vals)]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=20,
        keel_amp=0.105,
        keel_count=6.0,
        keel_full_ring=True,
        keel_power=2.6,
        phase=math.pi * 0.16,
        axis_hint=(0.0, 1.0, 0.0),
    )
    add_ellipsoid(bm, (s * L * 0.94, 0.02, 0.03), (0.26, 0.36, 0.36), u_segs=12, v_segs=8)
    for tx, th in ((0.26, 0.115), (0.54, 0.130), (0.80, 0.105)):
        add_triangular_tooth(
            bm,
            base_three=(s * L * tx, 0.22, 0.32),
            tip_three=(s * L * tx, 0.30, 0.32 + th),
            width_axis=(1.0, 0.0, 0.0),
            half_w=0.068,
            half_d=0.040,
        )
    return make_mesh_object(f"scorpion_claw_forearm_mesh_{side}", bm, col, mat, split_angle_deg=50)


def build_claw_palm(col, mat, side, side_sign):
    """Heavy, deep, tall, swollen armored pincer palm (~1.35 m long, ~1.04 m tall, ridged & keeled) flowing into a stout curved fixed upper finger shorter than the palm (Round 20 S09)."""
    bm = bmesh.new()
    s = side_sign

    # Broad, solid, faceted armored pincer wedge (px=-0.06..1.28) + tapered curved fixed upper finger (px=1.28..1.98, Round 21 S09)
    wedge_sections = [
        # (px, y_top, y_bot, z_front, z_back)
        (-0.06,  0.34, -0.30,  0.34, -0.32),
        ( 0.16,  0.54, -0.42,  0.52, -0.44),
        ( 0.44,  0.64, -0.50,  0.64, -0.52),
        ( 0.74,  0.66, -0.52,  0.66, -0.54),
        ( 1.02,  0.60, -0.46,  0.60, -0.48),
        ( 1.24,  0.52, -0.30,  0.54, -0.36),
        # Tapered curved fixed upper finger opposing the tapered lower finger with a clean V bite gap
        ( 1.40,  0.46,  0.06,  0.48, -0.14),
        ( 1.56,  0.40,  0.11,  0.46,  0.00),
        ( 1.72,  0.31,  0.10,  0.46,  0.14),
        ( 1.84,  0.20,  0.05,  0.48,  0.24),
        ( 1.92,  0.09, -0.01,  0.48,  0.34),
        ( 1.98,  0.01, -0.04,  0.46,  0.40),
    ]
    wedge_prof = [
        ( 1.00,  0.06, True ),
        ( 0.92,  0.42, False),
        ( 0.74,  0.74, False),
        ( 0.42,  0.95, False),
        ( 0.04,  1.00, False),
        (-0.34,  0.96, False),
        (-0.74,  0.76, False),
        (-1.00,  0.16, True ),
        (-0.88, -0.46, False),
        (-0.36, -0.94, True ),
        ( 0.24, -0.96, False),
        ( 0.76, -0.62, True ),
    ]
    n_prof = len(wedge_prof)
    sharp_keel_indices = {k for k, (_, _, sh) in enumerate(wedge_prof) if sh}
    rings = []
    for st_i, (px, y_top, y_bot, z_front, z_back) in enumerate(wedge_sections):
        ymid = 0.5 * (y_top + y_bot)
        ry_t = max(0.015, y_top - ymid)
        ry_b = max(0.015, ymid - y_bot)
        zmid = 0.5 * (z_front + z_back)
        rz_f = max(0.015, z_front - zmid)
        rz_b = max(0.015, zmid - z_back)
        ring = []
        for uz, uy, _ in wedge_prof:
            y_off = uy * (ry_t if uy >= 0 else ry_b)
            z_off = uz * (rz_f if uz >= 0 else rz_b)
            ring.append(bm.verts.new(three_to_blender((s * px, ymid + y_off, zmid + z_off))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(n_prof):
            kn = (k + 1) % n_prof
            bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            if k in sharp_keel_indices and 1 <= i <= len(rings) - 3:
                e_keel = bm.edges.get((r0[k], r1[k]))
                if e_keel is not None:
                    e_keel.smooth = False
    c0 = bm.verts.new(three_to_blender((s * wedge_sections[0][0], 0.02, 0.01)))
    c1 = bm.verts.new(three_to_blender((s * (wedge_sections[-1][0] + 0.04), -0.06, 0.52)))
    for k in range(n_prof):
        kn = (k + 1) % n_prof
        bm.faces.new((c0, rings[0][kn], rings[0][k]))
        bm.faces.new((c1, rings[-1][k], rings[-1][kn]))

    # Heavy armored dorsal/front bosses & granules along the swollen palm keels
    # Subtle flush dorsal keel bosses on the upper palm
    for gx, gy, gz in (
        (0.36, 0.52, 0.34),
        (0.68, 0.55, 0.36),
        (0.96, 0.50, 0.32),
    ):
        add_ellipsoid(bm, (s * gx, gy, gz), (0.085, 0.032, 0.055), u_segs=6, v_segs=4)

    # Stout crushing teeth along the inner edge of the fixed upper finger
    for tx, ty, tz, th, hw in (
        (1.34, 0.08, 0.18, 0.085, 0.068),
        (1.50, 0.10, 0.22, 0.088, 0.070),
        (1.66, 0.07, 0.28, 0.076, 0.060),
    ):
        add_triangular_tooth(
            bm,
            base_three=(s * tx, ty, tz),
            tip_three=(s * (tx - 0.01), ty - th, tz + 0.02),
            width_axis=(1.0, 0.0, 0.0),
            half_w=hw,
            half_d=0.056,
        )

    return make_mesh_object(f"scorpion_claw_palm_mesh_{side}", bm, col, mat, split_marked_sharp=True)


def build_claw_movable(col, mat, side, side_sign):
    """Shorter, cleanly tapered opposing lower finger (~half palm length) leaving a clear bite gap between the tips (Round 20 Note 2 S09)."""
    bm = bmesh.new()
    s = side_sign
    mov_centers = [
        (0.00,      0.00,  0.00),
        (s * 0.16, -0.02,  0.04),
        (s * 0.34, -0.01,  0.10),
        (s * 0.52,  0.04,  0.18),
        (s * 0.66,  0.12,  0.26),
        (s * 0.74,  0.22,  0.34),
    ]
    mov_radii = [
        (0.155, 0.175),
        (0.128, 0.145),
        (0.100, 0.114),
        (0.070, 0.080),
        (0.040, 0.046),
        (0.014, 0.016),
    ]
    add_lofted_tube(
        bm,
        centers=mov_centers,
        radii=mov_radii,
        radial_segs=14,
        keel_amp=0.11,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.8,
        phase=math.pi * 0.25,
    )
    for tx, ty, tz, th, hw in (
        (0.24, 0.06, 0.07, 0.078, 0.056),
        (0.42, 0.07, 0.14, 0.082, 0.058),
        (0.58, 0.11, 0.22, 0.068, 0.048),
    ):
        add_triangular_tooth(
            bm,
            base_three=(s * tx, ty, tz),
            tip_three=(s * (tx - 0.01), ty + th, tz + 0.02),
            width_axis=(1.0, 0.0, 0.0),
            half_w=hw,
            half_d=0.046,
        )
    return make_mesh_object(f"scorpion_claw_movable_mesh_{side}", bm, col, mat, split_angle_deg=50)


def build_leg_femur(col, mat):
    """Muscular armored upper leg: thick at the body, tapering toward the knee, with bold longitudinal keels and dorsal spines (Round 20 S09)."""
    bm = bmesh.new()
    L = FEMUR_LENGTH_M
    t_vals = [0.00, 0.08, 0.18, 0.36, 0.56, 0.76, 0.90, 0.96, 1.00]
    r_vals = [0.225, 0.248, 0.208, 0.182, 0.164, 0.152, 0.174, 0.182, 0.128]
    y_vals = [0.00, 0.032, 0.068, 0.105, 0.115, 0.098, 0.060, 0.026, 0.004]
    centers = [(L * t, y, 0.0) for t, y in zip(t_vals, y_vals)]
    radii = [(r, r * 1.14) for r in r_vals]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=14,
        keel_amp=0.115,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.8,
    )
    add_ellipsoid(bm, (0.06, 0.02, 0.0), (0.24, 0.23, 0.22), u_segs=10, v_segs=6)
    add_ellipsoid(bm, (L * 0.96, 0.028, 0.0), (0.195, 0.195, 0.185), u_segs=10, v_segs=6)
    for tx, by, sh in ((0.24, 0.24, 0.095), (0.46, 0.26, 0.105), (0.68, 0.24, 0.098), (0.84, 0.21, 0.088)):
        add_triangular_tooth(
            bm,
            base_three=(L * tx, by, 0.0),
            tip_three=(L * (tx + 0.05), by + sh, 0.0),
            width_axis=(0.0, 0.0, 1.0),
            half_w=0.036,
            half_d=0.044,
        )
    return make_mesh_object("scorpion_leg_femur_mesh", bm, col, mat, split_angle_deg=50)


def build_leg_tibia(col, mat):
    """Armored lower leg stout at the knee and ankle/metatarsus, tapering cleanly to a zero-penetration planted foot at L (Round 21 S09)."""
    bm = bmesh.new()
    L = TIBIA_LENGTH_M
    t_vals = [0.00, 0.06, 0.18, 0.36, 0.54, 0.62, 0.72, 0.85, 0.94, 0.9985]
    r_vals = [0.155, 0.176, 0.144, 0.124, 0.106, 0.132, 0.104, 0.088, 0.072, 0.008]
    y_vals = [0.000, 0.030, 0.068, 0.098, 0.104, 0.096, 0.074, 0.044, 0.020, 0.000]
    centers = [(L * t, y, 0.0) for t, y in zip(t_vals, y_vals)]
    radii = [(r, r * 1.12) for r in r_vals]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=14,
        keel_amp=0.105,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.8,
    )
    add_ellipsoid(bm, (L * 0.62, 0.096, 0.0), (0.132, 0.132, 0.126), u_segs=10, v_segs=6)
    for tx, by, sh in ((0.22, 0.18, 0.088), (0.44, 0.19, 0.086), (0.64, 0.18, 0.076), (0.80, 0.12, 0.062)):
        add_triangular_tooth(
            bm,
            base_three=(L * tx, by, 0.0),
            tip_three=(L * (tx + 0.04), by + sh, 0.0),
            width_axis=(0.0, 0.0, 1.0),
            half_w=0.030,
            half_d=0.038,
        )
    return make_mesh_object("scorpion_leg_tibia_mesh", bm, col, mat, split_angle_deg=50)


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

    # Compact tucked scorpion chelicerae under the overhanging frontal visor (Round 20 S09)
    for side, s in (("L", -1.0), ("R", 1.0)):
        cg = make_empty(f"p_chel_{side}", body, (s * 0.14, 0.08, 1.30), (0.14, s * 0.04, 0.0))
        attach_mesh(f"scorpion_chelicera_jaw_{side}", f"p_chel_mesh_{side}", cg)

    # Tail (Round 20 Clay 2 S09): slender chain of 5 ridged segments rising steeply behind the body
    # as an open hook with air between the stem and hanging bulb, short curved sting pointing DOWN toward the head!
    tail_curl = 1.00
    tail_weights = [-0.26, 0.06, 0.38, 0.72, 0.92, 0.82]
    tail_yaws =    [0.00, -0.05, -0.10, -0.14, -0.10, 0.04]
    tail_rolls =   [-0.12, -0.16, -0.14, 0.06, 0.14, 0.08]
    parent_tail = body
    for i, seg_len in enumerate(TAIL_LENGTHS):
        loc = (0.22, 0.78, -1.48) if i == 0 else (0.0, TAIL_LENGTHS[i - 1], 0.0)
        pitch = tail_curl * tail_weights[i]
        tg = make_empty(f"p_tail_{i}", parent_tail, loc, (pitch, tail_yaws[i], tail_rolls[i]), order="YXZ")
        mesh_name = f"scorpion_tail_mesh_{i}" if i < 5 else "scorpion_telson_mesh"
        attach_mesh(mesh_name, f"p_tail_m_{i}", tg)
        parent_tail = tg

    # Claws (Round 21 Clay 2 S09): visible angled forward elbows in front of legs + broad solid outer pincer wedges + tapered lower fingers (span <= 7.0 m)
    for side, s in (("L", -1.0), ("R", 1.0)):
        sh = make_empty(f"p_sh_{side}", body, (s * 0.78, 0.30, 0.92), (-BODY_PITCH_RAD * 0.6, s * 0.42, s * 0.14))
        attach_mesh(f"scorpion_claw_upper_mesh_{side}", f"p_up_{side}", sh)
        fo = make_empty(f"p_fo_{side}", sh, (s * CLAW_UPPER_LEN, 0.0, 0.0), (0.0, -s * 0.94, s * 0.10))
        attach_mesh(f"scorpion_claw_forearm_mesh_{side}", f"p_fo_m_{side}", fo)
        pa = make_empty(f"p_pa_{side}", fo, (s * CLAW_FOREARM_LEN, 0.0, 0.0), (0.04, -s * 0.22, s * 0.08))
        attach_mesh(f"scorpion_claw_palm_mesh_{side}", f"p_pa_m_{side}", pa)
        mv = make_empty(f"p_mv_{side}", pa, (s * 1.12, -0.26, 0.14), (0.0, 0.0, -s * 0.46))
        attach_mesh(f"scorpion_claw_movable_mesh_{side}", f"p_mv_m_{side}", mv)

    # Legs (Round 21 Clay 3 S09): behind claw elbows, knees below carapace & palms, stouter clearly visible feet inside 6.40m aisle (0 plinth clipping, >=0 floor y)
    hip_z =       [ 0.36, -0.06, -0.48, -0.90]
    hip_y_off =   [ 0.00,  0.04,  0.08,  0.10]
    rest_foot_z = [ 1.20,  0.50, -0.05, -0.35]
    rest_foot_x = [ 1.78,  2.18,  2.46,  2.60]
    L1, L2 = FEMUR_LENGTH_M, TIBIA_LENGTH_M
    body_rot_inv = Euler((-BODY_PITCH_RAD, 0.0, 0.0), "XYZ").to_matrix()
    for side, s in (("L", -1.0), ("R", 1.0)):
        for i in range(4):
            hx, hy, hz = s * 0.90, hip_y_off[i], hip_z[i]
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
            f"[measure-ratios] shield/frame={sh_w:.4f} (S09 ~0.16), "
            f"shield/claw_span={sh_w / max(cl_w, 1e-5):.4f}, "
            f"tail/shield={tl_w / max(sh_w, 1e-5):.4f} (S09 ~0.33)"
        )

        # Round 16 exact 2720x1530 fit-view pixel measurements of 1 (Claw) and 3 (Body) + fit extents
        W_PX, H_PX = 2720.0, 1530.0
        def proj_uv_bounds(objs, local_x_filter=None):
            us, vs = [], []
            for o in objs:
                mw = o.matrix_world
                for v in o.data.vertices:
                    if local_x_filter is not None:
                        p_loc_three = blender_to_three(v.co)
                        if not local_x_filter(p_loc_three):
                            continue
                    p_bl = mw @ v.co
                    co_ndc = world_to_camera_view(scene, cam_obj, p_bl)
                    if co_ndc.z > 0.0:
                        us.append(co_ndc.x)
                        vs.append(1.0 - co_ndc.y)  # v=0 at top, v=1 at bottom
            if not us:
                return (0.0, 0.0, 0.0, 0.0)
            return (min(us), max(us), min(vs), max(vs))

        # Fit extents
        all_mesh_objs = [o for o in col_preview.objects if o.type == "MESH"]
        tail_all_objs = [o for o in col_preview.objects if "p_tail_m_" in o.name]
        c_u0, c_u1, _, _ = proj_uv_bounds(claw_objs)
        _, _, t_v0, _ = proj_uv_bounds(tail_all_objs)
        _, _, _, all_v1 = proj_uv_bounds(all_mesh_objs)
        print(
            f"[measure-extents] clawLeftU={c_u0:.4f} (target 0.0808), clawRightU={c_u1:.4f} (target 0.9192), "
            f"tailTopV={t_v0:.4f} (target 0.1301), lowestV={all_v1:.4f}"
        )

        # 1. Claw (measure left palm p_pa_m_L and lower jaw p_mv_m_L)
        palm_L = [o for o in col_preview.objects if o.name == "p_pa_m_L"]
        mov_L = [o for o in col_preview.objects if o.name == "p_mv_m_L"]
        # Loaf palm body is |x_local| <= 1.48; protruding upper fixed finger is |x_local| >= 1.48
        pu0, pu1, pv0, pv1 = proj_uv_bounds(palm_L, lambda p: abs(p.x) <= 1.50)
        palm_len_px = (pu1 - pu0) * W_PX
        palm_h_px = (pv1 - pv0) * H_PX
        fu0, fu1, fv0, fv1 = proj_uv_bounds(palm_L, lambda p: abs(p.x) >= 1.48)
        upper_finger_len_px = math.hypot((fu1 - fu0) * W_PX, (fv1 - fv0) * H_PX * 0.45)
        upper_finger_dx_px = (fu1 - fu0) * W_PX
        mu0, mu1, mv0, mv1 = proj_uv_bounds(mov_L)
        lower_jaw_len_px = math.hypot((mu1 - mu0) * W_PX, (mv1 - mv0) * H_PX * 0.35)
        lower_jaw_dx_px = (mu1 - mu0) * W_PX
        print(
            f"[measure-r16-claw] palm={palm_len_px:.0f}x{palm_h_px:.0f} px "
            f"(aspect {palm_len_px / max(palm_h_px, 1e-4):.2f}:1, S09 ~490x280 / 1.75:1), "
            f"upper_finger={upper_finger_dx_px:.0f} px (diag {upper_finger_len_px:.0f} px, S09 ~110 px), "
            f"lower_jaw={lower_jaw_dx_px:.0f} px (diag {lower_jaw_len_px:.0f} px, S09 ~460 px)"
        )

        # 3. Body dome (carapace + chelicerae)
        body_all = [o for o in col_preview.objects if o.name in ("p_carapace", "p_chel_mesh_L", "p_chel_mesh_R")]
        bu0, bu1, bv0, bv1 = proj_uv_bounds(body_all)
        body_w_frac = bu1 - bu0
        body_h_frac = bv1 - bv0
        print(
            f"[measure-r16-body] body_w={body_w_frac:.4f} ({body_w_frac * W_PX:.0f} px, S09 ~0.16 / 435 px), "
            f"body_h={body_h_frac:.4f} ({body_h_frac * H_PX:.0f} px, S09 ~0.24 / 367 px)"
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
    scene.cycles.samples = 32 if CLAY_HI_RES else 16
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
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle = math.radians(52.0)
    cam_obj = bpy.data.objects.new("ClayCam", cam_data)
    env_col.objects.link(cam_obj)
    scene.camera = cam_obj

    # Exact shared S09 / scorpion.fit camera (world [0,-1.85,-88.5] -> [0,-2.25,-96.0], vfov=52.0 deg) relative to SCORPION_FIGHT_POS (0,-3.5,-98.8)
    views = [
        ("fit", (0.0, 1.65, 10.30), (0.0, 1.25, 2.80)),
        ("side", (3.20, 1.95, 7.60), (0.0, 1.45, 2.60)),
    ]

    for tag, loc_three, tgt_three in views:
        loc_bl = three_to_blender(loc_three)
        tgt_bl = three_to_blender(tgt_three)
        cam_obj.location = loc_bl
        cam_obj.rotation_euler = (tgt_bl - loc_bl).to_track_quat("-Z", "Y").to_euler()
        if tag == "fit":
            deps = bpy.context.evaluated_depsgraph_get()
            rw, rh = scene.render.resolution_x, scene.render.resolution_y
            proj = cam_obj.calc_matrix_camera(deps, x=rw, y=rh, scale_x=scene.render.pixel_aspect_x, scale_y=scene.render.pixel_aspect_y)
            act_vfov = math.degrees(2.0 * math.atan(1.0 / proj[1][1]))
            act_hfov = math.degrees(2.0 * math.atan(1.0 / proj[0][0]))
            print(
                f"[clay-proj] sensor_fit={cam_data.sensor_fit} res={rw}x{rh} aspect={rw/rh:.6f} "
                f"proj[0][0]={proj[0][0]:.6f} proj[1][1]={proj[1][1]:.6f} "
                f"actual_vfov_deg={act_vfov:.4f} actual_hfov_deg={act_hfov:.4f}"
            )
            measure_posed_clearance(col_preview, cam_obj=cam_obj)
            if MEASURE_ONLY:
                return
        out_path = os.path.join(WORK_DIR, f"scorpion_{TAKE_TAG}_{tag}.png")
        scene.render.filepath = out_path
        print(
            f"[clay-cam] {tag}: local_pos={loc_three}, local_target={tgt_three}, "
            f"world_pos=({loc_three[0]:.2f}, {loc_three[1] - 3.5:.2f}, {loc_three[2] - 98.8:.2f}), "
            f"world_target=({tgt_three[0]:.2f}, {tgt_three[1] - 3.5:.2f}, {tgt_three[2] - 98.8:.2f}), vfov_deg=52.0"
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

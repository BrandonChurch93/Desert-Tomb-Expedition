"""Build the Hero Giant Scorpion canonical parts (Round 4 large-form & anatomy overhaul).

Usage:
    blender --background --python pipeline/blender/scorpion/build_scorpion.py [-- --clay-only --hi-res --take r4_c1]
"""

import json
import math
import os
import sys

import bpy
import bmesh
from mathutils import Matrix, Vector, Euler

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "creatures", "scorpion")
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "scorpion_r4")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
CLAY_ONLY = "--clay-only" in argv
CLAY_HI_RES = "--hi-res" in argv
TAKE_TAG = "r4_c1"
if "--take" in argv:
    idx = argv.index("--take")
    if idx + 1 < len(argv):
        TAKE_TAG = argv[idx + 1]

# Synchronized rig dimensions (MUST match src/creatures/scorpion.ts)
# Measured from S09: belly front edge ~0.42 m above floor, back crest ~1.58 m above floor (depth ~1.16 m).
HIP_HEIGHT_M = 0.82
FEMUR_LENGTH_M = 1.24
TIBIA_LENGTH_M = 1.66
TAIL_LENGTHS = [0.68, 0.72, 0.72, 0.68, 0.64, 0.54]
TAIL_RADII = [0.23, 0.21, 0.195, 0.18, 0.165, 0.225]
CLAW_UPPER_LEN = 0.88
CLAW_FOREARM_LEN = 0.96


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


def make_mesh_object(name, bm, collection, material=None):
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
    return obj


def add_lofted_tube(
    bm,
    centers,
    radii,
    radial_segs=16,
    cap_start=True,
    cap_end=True,
    keel_amp=0.0,
    keel_count=4.0,
    keel_full_ring=False,
    flatten_bottom=0.0,
    top_arch=0.0,
    axis_hint=None,
):
    """Build a sculpted organic lofted tube in Three.js coordinates, converted to Blender Z-up."""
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
            a = (s / radial_segs) * math.tau
            ca = math.cos(a)
            sa = math.sin(a)
            ridge = 1.0
            if keel_amp > 0.0:
                if keel_full_ring:
                    k = max(0.0, math.cos(a * keel_count)) ** 2.2
                    ridge += keel_amp * k
                elif sa > -0.25:
                    k = max(0.0, math.cos(a * keel_count)) ** 1.8
                    ridge += keel_amp * k * max(0.0, sa + 0.25)
            r_x = rx * ca * ridge
            r_y = ry * sa * ridge
            if sa < 0.0 and flatten_bottom > 0.0:
                r_y *= (1.0 - flatten_bottom)
            if sa > 0.0 and top_arch > 0.0:
                r_y += top_arch * (sa ** 2)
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


def add_tooth(bm, base_three, tip_three, base_r=0.045, segs=6):
    b = Vector(base_three)
    t = Vector(tip_three)
    axis = (t - b)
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


def build_carapace(col, mat):
    """Deep, heavy, convex domed scorpion body (~3.05 m long, ~1.66 m wide, ~1.10 m deep).

    Belly sits at y_local = -0.40 m (y_world = 0.42 m above floor);
    Vaulted dorsal carapace crests at y_local = +0.70 m (y_world = 1.52 m above floor).
    Combines:
      1. Deep solid rounded body core (prosoma + mesosoma + rounded ventral sternum)
      2. Sculpted prosoma head-shield with overhanging brow, median eye tubercle & orbital ridges
      3. Seven strongly vaulted, stepped mesosoma tergite plates with raised rear rims
    """
    bm = bmesh.new()

    # 1. Deep solid body core from rear (-1.46) to prosoma front (+1.50)
    # Cross-section: deep vaulted dome on top (crest +0.76 => y_world 1.58 m), rounded heavy belly underneath (-0.40 => y_world 0.42 m)
    z_stations = [
        # (z, half_w, y_top, y_bot)
        (-1.46, 0.32,  0.50,  0.02),
        (-1.25, 0.54,  0.64, -0.14),
        (-0.95, 0.72,  0.72, -0.28),
        (-0.55, 0.85,  0.76, -0.37),
        (-0.10, 0.88,  0.77, -0.40),
        ( 0.35, 0.86,  0.74, -0.39),
        ( 0.75, 0.78,  0.66, -0.36),
        ( 1.10, 0.66,  0.50, -0.29),
        ( 1.36, 0.50,  0.28, -0.20),
        ( 1.50, 0.30,  0.06, -0.12),
    ]
    radial_segs = 32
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
                arch = (sa ** 0.80)
                x = hw * (abs(ca) ** 0.86) * (1.0 if ca >= 0 else -1.0)
                y = ymid + ry_top * arch
                # Authentic bilobed anterior prosoma groove & smooth brow flare (no glued-on tubes)
                if z > 0.70 and abs(ca) < 0.32:
                    notch = (1.0 - abs(ca) / 0.32) ** 1.5 * ((z - 0.70) / 0.80)
                    y -= 0.055 * notch
                elif z > 0.70 and 0.32 <= abs(ca) <= 0.68:
                    brow = math.sin(((abs(ca) - 0.32) / 0.36) * math.pi) * ((z - 0.70) / 0.80)
                    y += 0.028 * brow
            else:
                x = hw * 0.90 * ca
                y = ymid - ry_bot * (abs(sa) ** 0.92)
            ring.append(bm.verts.new(three_to_blender((x, y, z))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    c_back = bm.verts.new(three_to_blender((0.0, 0.26, -1.50)))
    c_front = bm.verts.new(three_to_blender((0.0, -0.04, 1.52)))
    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((c_back, rings[0][sn], rings[0][s]))
        bm.faces.new((c_front, rings[-1][s], rings[-1][sn]))

    # 2. Sculpted median ocular tubercle on prosoma head-shield (T-G & S09)
    add_ellipsoid(bm, (0.0, 0.68, 0.76), (0.14, 0.075, 0.17), u_segs=16, v_segs=10)

    # 3. Seven stepped overlapping mesosoma tergite armor plates with raised rear rims
    tergite_specs = [
        # (z_front, z_back, half_w, y_crest, rim_lift)
        ( 0.52,  0.22, 0.89, 0.75, 0.055),
        ( 0.24, -0.06, 0.92, 0.79, 0.058),
        (-0.04, -0.34, 0.91, 0.80, 0.060),
        (-0.32, -0.60, 0.86, 0.78, 0.058),
        (-0.58, -0.84, 0.78, 0.74, 0.054),
        (-0.82, -1.06, 0.67, 0.68, 0.048),
        (-1.04, -1.28, 0.53, 0.60, 0.042),
    ]
    arc_segs = 22
    for zf, zb, hw, yc, lift in tergite_specs:
        # Each plate wraps cleanly across the upper 200° of the domed back with a distinct raised rear lip
        stations = [
            (zf, hw * 0.96, yc - 0.025, 0.0),
            (0.5 * (zf + zb), hw * 1.00, yc + 0.005, 0.015),
            (zb + 0.03, hw * 1.02, yc + lift, 0.032),
            (zb, hw * 0.99, yc + lift - 0.045, 0.0),
        ]
        p_rings = []
        for zp, rx, yt, edge_out in stations:
            row = []
            for k in range(arc_segs + 1):
                u = (k / arc_segs) * 2.0 - 1.0  # -1..+1 across width
                ang = u * (math.pi * 0.58)
                x = (rx + edge_out) * math.sin(ang)
                # Vaulted dome height matching core + stepped rear lip
                y_base = 0.04
                y = y_base + (yt - y_base) * (math.cos(ang * 0.85) ** 1.05)
                row.append(bm.verts.new(three_to_blender((x, y, zp))))
            p_rings.append(row)

        for ir in range(len(p_rings) - 1):
            for k in range(arc_segs):
                bm.faces.new((p_rings[ir][k], p_rings[ir][k + 1], p_rings[ir + 1][k + 1], p_rings[ir + 1][k]))

    return make_mesh_object("scorpion_carapace", bm, col, mat)


def build_eyes(col, mat):
    """Glossy obsidian median eye pair on the prosoma tubercle + lateral ocelli clusters."""
    bm = bmesh.new()
    for sx in (-1.0, 1.0):
        add_ellipsoid(bm, (sx * 0.062, 0.70, 0.74), (0.040, 0.034, 0.040), u_segs=10, v_segs=7)
        for j in range(3):
            add_ellipsoid(
                bm,
                (sx * (0.42 + j * 0.028), 0.28 - j * 0.032, 1.32 + j * 0.035),
                (0.020, 0.018, 0.020),
                u_segs=7,
                v_segs=5,
            )
    return make_mesh_object("scorpion_eyes", bm, col, mat)


def build_chelicera(col, mat, side, side_sign):
    """Compact paired chelicerae tucked neatly underneath the front lip of the head-shield (T-G)."""
    bm = bmesh.new()
    # Small tucked basal segment + tiny curved inner pincer tips (NOT hanging fists)
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, -0.02),
            (side_sign * 0.02, -0.02, 0.08),
            (side_sign * 0.01, -0.04, 0.17),
            (-side_sign * 0.04, -0.05, 0.23),
        ],
        radii=[(0.068, 0.055), (0.072, 0.058), (0.055, 0.044), (0.016, 0.014)],
        radial_segs=10,
        axis_hint=(0.0, 1.0, 0.0),
    )
    add_lofted_tube(
        bm,
        centers=[
            (side_sign * 0.03, -0.03, 0.10),
            (side_sign * 0.06, -0.05, 0.17),
            (side_sign * 0.02, -0.06, 0.22),
        ],
        radii=[(0.038, 0.032), (0.030, 0.025), (0.012, 0.010)],
        radial_segs=8,
        axis_hint=(0.0, 1.0, 0.0),
    )
    return make_mesh_object(f"scorpion_chelicera_jaw_{side}", bm, col, mat)


def build_tail_segment(col, mat, idx, length, radius):
    """Chunky, organically barrel-shaped keeled metasoma segment along +Y (S09 & T-G)."""
    bm = bmesh.new()
    rx = radius * 1.06
    rz = radius * 1.18
    # Slightly bulbous in the middle with collared articular ends and crisp longitudinal carinae
    centers = [
        (0.0, -0.02, 0.0),
        (0.0, length * 0.16, 0.012),
        (0.0, length * 0.50, 0.024),
        (0.0, length * 0.84, 0.012),
        (0.0, length + 0.02, 0.0),
    ]
    radii = [
        (rx * 0.80, rz * 0.80),
        (rx * 1.02, rz * 1.04),
        (rx * 1.06, rz * 1.08),
        (rx * 0.98, rz * 1.00),
        (rx * 0.78, rz * 0.78),
    ]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=22,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        axis_hint=(0.0, 0.0, 1.0),
    )
    # Distal dorsal armored collar ring
    add_ellipsoid(bm, (0.0, length * 0.88, -rz * 0.25), (rx * 0.72, length * 0.12, rz * 0.45), u_segs=10, v_segs=6)
    return make_mesh_object(f"scorpion_tail_mesh_{idx}", bm, col, mat)


def build_telson(col, mat, length, radius):
    """Smooth bulbous teardrop venom vesicle + long smoothly curved needle stinger (S09 & T-G).

    Local +Y continues out of tail seg 4; when seg 0..4 curl forward (+X rotation),
    local +Z points DOWNWARD/FORWARD toward the back, so the aculeus hooks along +Z / +Y cleanly.
    """
    bm = bmesh.new()
    # Smooth, heavy, rounded teardrop vesicle (NOT faceted!)
    ves_centers = [
        (0.0, -0.02, 0.00),
        (0.0, length * 0.18, 0.02),
        (0.0, length * 0.48, 0.05),
        (0.0, length * 0.78, 0.09),
        (0.0, length * 1.02, 0.13),
        (0.0, length * 1.18, 0.18),
    ]
    ves_radii = [
        (radius * 0.58, radius * 0.58),
        (radius * 0.96, radius * 1.04),
        (radius * 1.18, radius * 1.30),
        (radius * 1.06, radius * 1.18),
        (radius * 0.68, radius * 0.74),
        (radius * 0.30, radius * 0.32),
    ]
    add_lofted_tube(
        bm,
        centers=ves_centers,
        radii=ves_radii,
        radial_segs=26,
        keel_amp=0.03,
        keel_count=4.0,
        keel_full_ring=True,
        axis_hint=(0.0, 0.0, 1.0),
    )

    # Long, lethal, smoothly curving needle aculeus hooking forward & down
    sting_centers = [
        (0.0, length * 1.14, 0.17),
        (0.0, length * 1.36, 0.26),
        (0.0, length * 1.56, 0.39),
        (0.0, length * 1.70, 0.56),
        (0.0, length * 1.76, 0.75),
        (0.0, length * 1.72, 0.93),
        (0.0, length * 1.62, 1.07),
    ]
    sting_radii = [
        (radius * 0.28, radius * 0.30),
        (radius * 0.22, radius * 0.24),
        (radius * 0.17, radius * 0.18),
        (radius * 0.125, radius * 0.13),
        (radius * 0.085, radius * 0.09),
        (radius * 0.045, radius * 0.048),
        (0.012, 0.012),
    ]
    add_lofted_tube(
        bm,
        centers=sting_centers,
        radii=sting_radii,
        radial_segs=14,
        axis_hint=(1.0, 0.0, 0.0),
    )
    return make_mesh_object("scorpion_telson_mesh", bm, col, mat)


def build_claw_upper(col, mat, side, side_sign):
    """Heavy pedipalp femur (upper arm) from shoulder (0,0,0) to outer elbow (side_sign * CLAW_UPPER_LEN, 0, 0)."""
    bm = bmesh.new()
    L = CLAW_UPPER_LEN
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (side_sign * L * 0.24, 0.03, 0.04),
            (side_sign * L * 0.58, 0.05, 0.06),
            (side_sign * L * 0.86, 0.03, 0.03),
            (side_sign * L, 0.0, 0.0),
        ],
        radii=[
            (0.18, 0.17),
            (0.21, 0.20),
            (0.22, 0.21),
            (0.21, 0.20),
            (0.18, 0.17),
        ],
        radial_segs=14,
        keel_amp=0.10,
        keel_count=4.0,
        keel_full_ring=True,
    )
    # Armored elbow condyle
    add_ellipsoid(bm, (side_sign * L, 0.0, 0.0), (0.20, 0.19, 0.20), u_segs=10, v_segs=7)
    return make_mesh_object(f"scorpion_claw_upper_mesh_{side}", bm, col, mat)


def build_claw_forearm(col, mat, side, side_sign):
    """Massive armored pedipalp patella (forearm) from elbow (0,0,0) to wrist (side_sign * CLAW_FOREARM_LEN, 0, 0)."""
    bm = bmesh.new()
    L = CLAW_FOREARM_LEN
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (side_sign * L * 0.24, 0.04, 0.07),
            (side_sign * L * 0.56, 0.06, 0.10),
            (side_sign * L * 0.86, 0.04, 0.06),
            (side_sign * L, 0.0, 0.0),
        ],
        radii=[
            (0.20, 0.19),
            (0.25, 0.24),
            (0.28, 0.27),
            (0.26, 0.25),
            (0.22, 0.21),
        ],
        radial_segs=14,
        keel_amp=0.11,
        keel_count=4.0,
        keel_full_ring=True,
    )
    return make_mesh_object(f"scorpion_claw_forearm_mesh_{side}", bm, col, mat)


def build_claw_palm(col, mat, side, side_sign):
    """HUGE swollen round palm (as deep as it is wide, ~0.88x0.86x1.02 m) + thick curved upper fixed finger (~0.92 m).

    Matches S09 & T-G: massive bulbous manus (each the size of a king's chest in S09)
    with a thick curved upper pincer finger about as long as the palm.
    """
    bm = bmesh.new()
    s = side_sign

    # 1. Swollen bulbous round palm (manus) — deep, heavy, rounded ovoid
    palm_centers = [
        (s * -0.02, 0.00,  0.00),
        (s *  0.14, 0.02,  0.04),
        (s *  0.40, 0.04,  0.08),
        (s *  0.68, 0.04,  0.09),
        (s *  0.90, 0.02,  0.07),
        (s *  1.04, 0.00,  0.04),
    ]
    # Width (Z-ish) and Height (Y) both ~0.43..0.46 m radius => ~0.88 m wide x ~0.86 m deep!
    palm_radii = [
        (0.24, 0.23),
        (0.38, 0.37),
        (0.45, 0.44),
        (0.44, 0.43),
        (0.36, 0.35),
        (0.23, 0.22),
    ]
    add_lofted_tube(
        bm,
        centers=palm_centers,
        radii=palm_radii,
        radial_segs=28,
        keel_amp=0.06,
        keel_count=4.0,
        keel_full_ring=True,
    )

    # 2. Thick, meaty, curved upper fixed finger (~0.92 m long, curving inward/downward toward movable finger)
    fixed_centers = [
        (s * 0.88,  0.14,  0.06),
        (s * 1.14,  0.22,  0.10),
        (s * 1.40,  0.24,  0.16),
        (s * 1.64,  0.18,  0.22),
        (s * 1.82,  0.08,  0.26),
        (s * 1.94, -0.02,  0.29),
    ]
    fixed_radii = [
        (0.18, 0.16),
        (0.16, 0.14),
        (0.135, 0.12),
        (0.105, 0.095),
        (0.072, 0.068),
        (0.032, 0.030),
    ]
    add_lofted_tube(
        bm,
        centers=fixed_centers,
        radii=fixed_radii,
        radial_segs=14,
        keel_amp=0.06,
        keel_count=3.0,
        keel_full_ring=True,
    )

    # Coarse rounded inner grasping denticles along the lower biting edge
    for k in range(5):
        u = 0.22 + k * 0.15
        px = s * (1.00 + u * 0.84)
        py = 0.18 - u * 0.12
        pz = 0.08 + u * 0.18
        add_tooth(
            bm,
            (px, py - 0.04, pz),
            (px + s * 0.01, py - 0.14 + k * 0.008, pz + 0.02),
            base_r=0.044 - k * 0.004,
            segs=6,
        )

    return make_mesh_object(f"scorpion_claw_palm_mesh_{side}", bm, col, mat)


def build_claw_movable(col, mat, side, side_sign):
    """Thick, meaty, curved lower movable finger (~0.90 m long, hinged at lower front of palm)."""
    bm = bmesh.new()
    s = side_sign
    mov_centers = [
        (0.0,       0.00, 0.00),
        (s * 0.24, -0.06, 0.05),
        (s * 0.50, -0.07, 0.11),
        (s * 0.74, -0.01, 0.17),
        (s * 0.94,  0.08, 0.23),
        (s * 1.06,  0.17, 0.27),
    ]
    mov_radii = [
        (0.16, 0.15),
        (0.145, 0.13),
        (0.125, 0.11),
        (0.098, 0.088),
        (0.068, 0.062),
        (0.030, 0.028),
    ]
    add_lofted_tube(
        bm,
        centers=mov_centers,
        radii=mov_radii,
        radial_segs=14,
        keel_amp=0.05,
        keel_count=3.0,
        keel_full_ring=True,
    )
    for k in range(4):
        u = 0.22 + k * 0.18
        px = s * (0.12 + u * 0.84)
        py = -0.06 + u * 0.14
        pz = 0.04 + u * 0.19
        add_tooth(
            bm,
            (px, py + 0.03, pz),
            (px + s * 0.01, py + 0.13 - k * 0.008, pz + 0.02),
            base_r=0.040 - k * 0.004,
            segs=6,
        )
    return make_mesh_object(f"scorpion_claw_movable_mesh_{side}", bm, col, mat)


def build_leg_femur(col, mat):
    """Slender jointed leg femur (~0.16 m thick = ~1/10 of body width, matching S09 & T-G)."""
    bm = bmesh.new()
    L = FEMUR_LENGTH_M
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.14, 0.01, 0.0),
            (L * 0.50, 0.025, 0.0),
            (L * 0.86, 0.012, 0.0),
            (L, 0.0, 0.0),
        ],
        radii=[
            (0.082, 0.076),
            (0.088, 0.082),
            (0.080, 0.074),
            (0.072, 0.066),
            (0.066, 0.062),
        ],
        radial_segs=10,
        keel_amp=0.07,
        keel_count=2.0,
    )
    # Compact knee patella knuckle
    add_ellipsoid(bm, (L, 0.008, 0.0), (0.080, 0.074, 0.074), u_segs=8, v_segs=6)
    return make_mesh_object("scorpion_leg_femur_mesh", bm, col, mat)


def build_leg_tibia(col, mat):
    """Slender jointed leg tibia + tarsus tapering to small twin foot claws (S09 & T-G)."""
    bm = bmesh.new()
    L = TIBIA_LENGTH_M
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.25, 0.018, 0.0),
            (L * 0.58, 0.008, 0.0),
            (L * 0.84, -0.010, 0.0),
            (L * 0.95, -0.015, 0.0),
            (L, 0.0, 0.0),
        ],
        radii=[
            (0.066, 0.062),
            (0.060, 0.056),
            (0.048, 0.045),
            (0.036, 0.034),
            (0.028, 0.026),
            (0.016, 0.016),
        ],
        radial_segs=10,
        keel_amp=0.06,
        keel_count=2.0,
    )
    # Small twin curved tarsal claws at the planted foot tip
    for sz in (-1.0, 1.0):
        add_tooth(bm, (L * 0.94, -0.010, sz * 0.016), (L * 1.02, -0.028, sz * 0.042), base_r=0.016, segs=5)
    return make_mesh_object("scorpion_leg_tibia_mesh", bm, col, mat)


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
    """Assemble the exact ScorpionRig `hiss` threat pose for clay inspection in scorpion.test's frame."""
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

    # Root in Three.js Y-up rotated +90 deg X into Blender Z-up
    root = bpy.data.objects.new("preview_root", None)
    col_preview.objects.link(root)
    root.rotation_euler = Euler((math.pi * 0.5, 0.0, 0.0), "XYZ")

    body = make_empty("preview_body", root, (0.0, HIP_HEIGHT_M, 0.0), (0.0, 0.0, 0.0))

    # Mesh data is in Blender Z-up; cancel root's +90 deg X on each mesh instance
    def attach_mesh(part_name, inst_name, parent_obj):
        o = clone_part(part_name, inst_name, parent_obj)
        o.rotation_euler = Euler((-math.pi * 0.5, 0.0, 0.0), "XYZ")
        return o

    attach_mesh("scorpion_carapace", "p_carapace", body)
    attach_mesh("scorpion_eyes", "p_eyes", body)

    # Compact chelicerae tucked neatly under front brow of head-shield
    for side, s in (("L", -1.0), ("R", 1.0)):
        cg = make_empty(f"p_chel_{side}", body, (s * 0.16, -0.08, 1.38), (0.04, s * 0.06, 0.0))
        attach_mesh(f"scorpion_chelicera_jaw_{side}", f"p_chel_mesh_{side}", cg)

    # Tail: 5 chunky segments in ONE smooth sweeping C-arc rising behind and arching forward over the back
    # Slight S09/T-G organic 3/4 sweep so the C-arch curvature reads clearly even from dead-ahead
    tail_curl = 0.94
    tail_weights = [-0.34, 0.28, 0.62, 0.72, 0.74, 0.52]
    parent_tail = body
    for i, seg_len in enumerate(TAIL_LENGTHS):
        loc = (0.0, 0.28, -1.40) if i == 0 else (0.0, TAIL_LENGTHS[i - 1], 0.0)
        pitch = tail_curl * tail_weights[i]
        yaw = 0.16 if i == 0 else (-0.05 if i in (2, 3, 4) else 0.0)
        roll = -0.08 if i == 0 else (0.03 if i in (2, 3) else 0.0)
        tg = make_empty(f"p_tail_{i}", parent_tail, loc, (pitch, yaw, roll), order="YXZ")
        mesh_name = f"scorpion_tail_mesh_{i}" if i < 5 else "scorpion_telson_mesh"
        attach_mesh(mesh_name, f"p_tail_m_{i}", tg)
        parent_tail = tg

    # Claws: TWO distinct bent segments each side (elbows out), huge swollen palms carried forward & wide at back height
    # Stays cleanly inside the 2720x1530 scorpion.test frame (~6.4 m tip-to-tip, matching S09)
    for side, s in (("L", -1.0), ("R", 1.0)):
        # Shoulder angled outward & slightly backward + lifted to clear front legs
        sh = make_empty(f"p_sh_{side}", body, (s * 0.62, 0.10, 0.94), (0.0, s * 0.34, s * 0.20))
        attach_mesh(f"scorpion_claw_upper_mesh_{side}", f"p_up_{side}", sh)
        # Elbow bends sharply FORWARD (~72 deg) carrying the forearm forward & outward
        fo = make_empty(f"p_fo_{side}", sh, (s * CLAW_UPPER_LEN, 0.0, 0.0), (0.0, -s * 1.26, s * 0.14))
        attach_mesh(f"scorpion_claw_forearm_mesh_{side}", f"p_fo_m_{side}", fo)
        # Wrist angles the massive swollen palm forward-outward at back height, open pincers curving slightly forward inside frame (~6.4 m span)
        pa = make_empty(f"p_pa_{side}", fo, (s * CLAW_FOREARM_LEN, 0.0, 0.0), (0.08, -s * 0.16, -s * 0.14))
        attach_mesh(f"scorpion_claw_palm_mesh_{side}", f"p_pa_m_{side}", pa)
        # Open movable lower finger (~0.40 rad gape)
        mv = make_empty(f"p_mv_{side}", pa, (s * 0.82, -0.14, 0.06), (0.0, 0.0, -s * 0.40))
        attach_mesh(f"scorpion_claw_movable_mesh_{side}", f"p_mv_m_{side}", mv)

    # Legs: 8 slender jointed legs cleanly behind the pedipalp shoulders, knees just above the back edge, feet planted wide
    hip_z = [0.54, 0.08, -0.38, -0.84]
    rest_foot_z = [1.18, 0.36, -0.48, -1.36]
    rest_foot_x = [2.05, 2.46, 2.54, 2.22]
    L1, L2 = FEMUR_LENGTH_M, TIBIA_LENGTH_M
    for side, s in (("L", -1.0), ("R", 1.0)):
        for i in range(4):
            hx, hy, hz = s * 0.72, -0.10, hip_z[i]
            fx, fy, fz = s * rest_foot_x[i], -HIP_HEIGHT_M, rest_foot_z[i]
            dx, dy, dz = fx - hx, fy - hy, fz - hz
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


def render_clay_views(col_parts, col_preview):
    """Render unmarked clay still at exact scorpion.test frame (1.65 m eye, 7.5 m distance, 70 deg HFOV)."""
    os.makedirs(WORK_DIR, exist_ok=True)
    col_parts.hide_render = True
    col_preview.hide_render = False

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48 if CLAY_HI_RES else 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2720 if CLAY_HI_RES else 1360
    scene.render.resolution_y = 1530 if CLAY_HI_RES else 765
    scene.render.image_settings.file_format = "PNG"

    # Matte warm-grey sculptor's clay material
    clay = bpy.data.materials.new("ClayMat")
    clay.use_nodes = True
    bsdf = clay.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.48, 0.46, 0.44, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.68
    for obj in col_preview.objects:
        if obj.type == "MESH":
            obj.data.materials.clear()
            obj.data.materials.append(clay)

    # Neutral hall floor at z=0 and Area 7 reference plinths (world/layout.json: x=±3.45, h=0.70, w=1.60, d=1.20)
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

    # Flanking plinth blocks at exact gallery aisle spacing (x = ±3.45, top at y=0.70 m, near scorpion z=+2.0)
    for sx in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * 3.45, -2.2, 0.35))
        pl = bpy.context.active_object
        pl.scale = (1.60, 1.20, 0.70)
        pl.data.materials.append(plinth_mat)
        env_col.objects.link(pl)
        bpy.context.scene.collection.objects.unlink(pl)

    # Studio 3-point clay lighting (clearly reveals large-form volumes, depth, bends, and arc)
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

    add_area("Key", (-4.2, -5.8, 4.6), (0.0, 0.0, 1.1), 1600.0, 3.2, (1.0, 0.95, 0.88))
    add_area("Fill", (5.0, -4.5, 2.8), (0.0, 0.0, 1.0), 620.0, 4.0, (0.88, 0.93, 1.0))
    add_area("Rim", (0.5, 5.2, 4.5), (0.0, 0.0, 1.5), 1150.0, 3.8, (1.0, 0.92, 0.82))

    # Camera matching scorpion.test: eye (0, 1.65, 7.5), target (0, 1.20, 0), HFOV = 70 deg
    cam_data = bpy.data.cameras.new("ClayCam")
    cam_data.lens_unit = "FOV"
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.angle = math.radians(70.0)
    cam_obj = bpy.data.objects.new("ClayCam", cam_data)
    env_col.objects.link(cam_obj)
    scene.camera = cam_obj

    views = [
        ("scorpion_test", three_to_blender((0.0, 1.65, 7.5)), three_to_blender((0.0, 1.20, 0.0))),
    ]
    if not CLAY_HI_RES:
        views.append(("side_3q", three_to_blender((5.6, 2.2, 4.4)), three_to_blender((0.0, 1.2, 0.0))))

    for tag, loc_bl, tgt_bl in views:
        cam_obj.location = loc_bl
        cam_obj.rotation_euler = (tgt_bl - loc_bl).to_track_quat("-Z", "Y").to_euler()
        out_path = os.path.join(WORK_DIR, f"clay_{TAKE_TAG}_{tag}.png")
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        print(f"[clay] wrote {out_path}")

    col_parts.hide_render = False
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

    # Measure triangle counts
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
    if CLAY_ONLY:
        render_clay_views(col_parts, col_preview)
        return

    auto_uv_unwrap(parts)
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(WORK_DIR, exist_ok=True)

    # Save .blend for bake_scorpion.py
    blend_path = os.path.join(WORK_DIR, "scorpion_r4.blend")
    col_preview.hide_viewport = True
    col_preview.hide_render = True
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    # Export canonical parts only to public/assets/creatures/scorpion/scorpion.glb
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

    # Write intermediate geometry manifest (bake_scorpion.py updates texture sizes)
    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    manifest = {
        "asset": "hero_giant_scorpion",
        "version": 3,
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

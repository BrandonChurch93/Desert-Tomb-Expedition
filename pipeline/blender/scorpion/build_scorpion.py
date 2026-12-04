"""Build the Hero Giant Scorpion canonical parts (Round 2 large-form overhaul, Take 2).

Usage:
    blender --background --python pipeline/blender/scorpion/build_scorpion.py [-- --clay-only --take t2]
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
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "scorpion_r2")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
CLAY_ONLY = "--clay-only" in argv
CLAY_HI_RES = "--hi-res" in argv
TAKE_TAG = "t2"
if "--take" in argv:
    idx = argv.index("--take")
    if idx + 1 < len(argv):
        TAKE_TAG = argv[idx + 1]

# Synchronized rig dimensions (MUST match src/creatures/scorpion.ts)
HIP_HEIGHT_M = 0.72
FEMUR_LENGTH_M = 1.24
TIBIA_LENGTH_M = 1.76
TAIL_LENGTHS = [0.68, 0.70, 0.70, 0.68, 0.66, 0.58]
TAIL_RADII = [0.27, 0.255, 0.24, 0.225, 0.21, 0.25]
CLAW_UPPER_LEN = 0.86
CLAW_FOREARM_LEN = 0.86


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
            if keel_amp > 0.0 and sa > -0.15:
                ridge += keel_amp * (0.5 + 0.5 * math.cos(a * 4.0)) * max(0.0, sa)
            r_x = rx * ca * ridge
            r_y = ry * sa * ridge
            if flatten_bottom > 0.0 and sa < 0.0:
                r_y *= 1.0 - flatten_bottom * (-sa)
            if top_arch > 0.0 and sa > 0.0:
                r_y += top_arch * (sa * sa)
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
        rn = rings[-1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            try:
                bm.faces.new((c1, rn[s], rn[sn]))
            except ValueError:
                pass


def add_ellipsoid(bm, center_three, radii_three, u_segs=14, v_segs=10, rot_euler=(0.0, 0.0, 0.0)):
    """Add a sculpted ellipsoid in Three.js coordinates."""
    rx, ry, rz = radii_three
    c = Vector(center_three)
    rot_m = Euler(rot_euler, "YXZ").to_matrix()

    top = bm.verts.new(three_to_blender(c + rot_m @ Vector((0.0, ry, 0.0))))
    bot = bm.verts.new(three_to_blender(c + rot_m @ Vector((0.0, -ry, 0.0))))

    rings = []
    for iv in range(1, v_segs):
        phi = math.pi * iv / v_segs
        sp = math.sin(phi)
        cp = math.cos(phi)
        ring = []
        for iu in range(u_segs):
            th = math.tau * iu / u_segs
            p_local = Vector((rx * sp * math.cos(th), ry * cp, rz * sp * math.sin(th)))
            ring.append(bm.verts.new(three_to_blender(c + rot_m @ p_local)))
        rings.append(ring)

    for iu in range(u_segs):
        iun = (iu + 1) % u_segs
        bm.faces.new((top, rings[0][iun], rings[0][iu]))
        bm.faces.new((bot, rings[-1][iu], rings[-1][iun]))

    for iv in range(len(rings) - 1):
        r0 = rings[iv]
        r1 = rings[iv + 1]
        for iu in range(u_segs):
            iun = (iu + 1) % u_segs
            bm.faces.new((r0[iu], r0[iun], r1[iun], r1[iu]))


def add_tergite_plate(bm, z_front, z_back, rx, ry_top, y_center, step_drop=0.075, segs=20):
    """Add a bold, proud, stepped overlapping dorsal tergite plate with crisp rear overhang."""
    z_mid1 = z_front * 0.72 + z_back * 0.28
    z_mid2 = z_front * 0.22 + z_back * 0.78
    z_specs = [
        (z_front + 0.025, rx * 0.88, ry_top * 0.80, y_center - 0.045),
        (z_front,         rx * 0.99, ry_top * 0.96, y_center + 0.010),
        (z_mid1,          rx * 1.05, ry_top * 1.06, y_center + 0.035),
        (z_mid2,          rx * 1.04, ry_top * 1.03, y_center + 0.020),
        (z_back,          rx * 0.98, ry_top * 0.95, y_center - 0.015),
        (z_back - 0.045,  rx * 0.84, ry_top * 0.74, y_center - step_drop),
    ]
    rings = []
    for z, w, h, yc in z_specs:
        ring = []
        for s in range(segs):
            u = s / (segs - 1)
            ang = math.radians(-20.0 + 220.0 * u)
            ca = math.cos(ang)
            sa = math.sin(ang)
            # Subtle central dorsal keel
            crown = 1.0 + 0.06 * math.exp(-((u - 0.5) * 5.0) ** 2)
            x = w * ca
            y = yc + h * max(-0.28, sa) * crown
            ring.append(bm.verts.new(three_to_blender((x, y, z))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(segs - 1):
            bm.faces.new((r0[s], r0[s + 1], r1[s + 1], r1[s]))

    for end_idx, flip in ((0, True), (-1, False)):
        r = rings[end_idx]
        z_cap = z_specs[end_idx][0]
        y_cap = z_specs[end_idx][3] - 0.12
        c_v = bm.verts.new(three_to_blender((0.0, y_cap, z_cap)))
        for s in range(segs - 1):
            if flip:
                bm.faces.new((c_v, r[s + 1], r[s]))
            else:
                bm.faces.new((c_v, r[s], r[s + 1]))


def build_carapace(col, mat):
    """Deep, heavy, domed emperor-scorpion trunk (~54% as tall as wide) with bold proud stepped tergites."""
    bm = bmesh.new()

    # 1. Recessed inner structural core body (kept slightly smaller than dorsal plates so tergite steps stand proud!)
    body_centers = [
        (0.0, -0.02,  1.28),
        (0.0,  0.00,  1.08),
        (0.0,  0.02,  0.76),
        (0.0,  0.02,  0.40),
        (0.0,  0.02,  0.02),
        (0.0,  0.01, -0.38),
        (0.0,  0.00, -0.78),
        (0.0,  0.01, -1.08),
        (0.0,  0.03, -1.28),
    ]
    body_radii = [
        (0.32, 0.18),
        (0.50, 0.28),
        (0.60, 0.34),
        (0.66, 0.38),
        (0.68, 0.39),
        (0.62, 0.36),
        (0.52, 0.31),
        (0.39, 0.25),
        (0.30, 0.23),
    ]
    add_lofted_tube(
        bm,
        body_centers,
        body_radii,
        radial_segs=18,
        cap_start=True,
        cap_end=True,
        flatten_bottom=0.22,
    )

    # 2. Heavy domed prosoma front carapace shield (with curved frontal brow)
    add_tergite_plate(bm, z_front=1.30, z_back=0.52, rx=0.73, ry_top=0.52, y_center=0.12, step_drop=0.055, segs=20)

    # 3. Prominent raised dorsal eye mound (ocular tubercle) on the front plate + front brow lobes
    add_ellipsoid(bm, (0.0, 0.62, 0.94), (0.16, 0.11, 0.18), u_segs=14, v_segs=8)
    for s in (-1.0, 1.0):
        add_ellipsoid(bm, (s * 0.34, 0.26, 1.18), (0.22, 0.15, 0.19), u_segs=10, v_segs=6, rot_euler=(0.18, s * 0.30, 0.0))

    # 4. Seven bold, heavy, stepped overlapping mesosoma tergite plates stepping cleanly down toward the tail
    tergite_specs = [
        ( 0.56,  0.30, 0.80, 0.56, 0.15),
        ( 0.33,  0.06, 0.82, 0.58, 0.15),
        ( 0.09, -0.18, 0.79, 0.55, 0.13),
        (-0.15, -0.42, 0.73, 0.50, 0.10),
        (-0.39, -0.66, 0.66, 0.44, 0.08),
        (-0.63, -0.90, 0.56, 0.38, 0.05),
        (-0.87, -1.16, 0.46, 0.32, 0.03),
    ]
    for zf, zb, rx, ry, yc in tergite_specs:
        add_tergite_plate(bm, zf, zb, rx, ry, yc, step_drop=0.08, segs=20)

    # 5. Armored coxa sockets + pedipalp shoulder cuffs
    for s in (-1.0, 1.0):
        for hz in (0.74, 0.28, -0.18, -0.64):
            add_ellipsoid(bm, (s * 0.56, -0.05, hz), (0.15, 0.14, 0.15), u_segs=10, v_segs=6)
        add_ellipsoid(bm, (s * 0.48, 0.04, 0.96), (0.22, 0.20, 0.22), u_segs=10, v_segs=6)

    return make_mesh_object("scorpion_carapace", bm, col, mat)


def build_eyes(col, mat):
    """Glossy dark median eyes seated prominently on the front-plate eye mound + lateral ocelli."""
    bm = bmesh.new()
    for s in (-1.0, 1.0):
        add_ellipsoid(bm, (s * 0.095, 0.67, 0.98), (0.058, 0.052, 0.062), u_segs=12, v_segs=8)
    for s in (-1.0, 1.0):
        for dx, dy, dz in ((0.48, 0.24, 1.24), (0.52, 0.22, 1.16), (0.55, 0.20, 1.08)):
            add_ellipsoid(bm, (s * dx, dy, dz), (0.026, 0.024, 0.028), u_segs=8, v_segs=6)
    return make_mesh_object("scorpion_eyes", bm, col, mat)


def build_chelicera(col, mat, side, side_sign):
    """Thick, heavy, inward-curving chelicerae mouthpart tucked cleanly under the frontal brow."""
    bm = bmesh.new()
    s = side_sign
    centers = [
        (0.0,        0.00,  0.00),
        (s * 0.04,  -0.02,  0.14),
        (s * 0.03,  -0.06,  0.29),
        (-s * 0.02, -0.09,  0.42),
        (-s * 0.09, -0.11,  0.50),
    ]
    rads = [
        (0.145, 0.140),
        (0.152, 0.148),
        (0.130, 0.125),
        (0.088, 0.085),
        (0.032, 0.032),
    ]
    add_lofted_tube(bm, centers, rads, radial_segs=12, cap_start=True, cap_end=True)

    tooth_c = [
        (s * 0.02, -0.06, 0.22),
        (-s * 0.02, -0.12, 0.34),
        (-s * 0.08, -0.16, 0.43),
    ]
    tooth_r = [(0.080, 0.075), (0.060, 0.058), (0.022, 0.022)]
    add_lofted_tube(bm, tooth_c, tooth_r, radial_segs=10, cap_start=True, cap_end=True)
    return make_mesh_object(f"scorpion_chelicera_jaw_{side}", bm, col, mat)


def build_tail_segment(col, mat, idx, length, radius):
    """Heavy, arm-thick ringed metasoma tail segment with crisp recessed joint collars and dorsal carinae."""
    bm = bmesh.new()
    centers = [
        (0.0, 0.00 * length,  0.00),
        (0.0, 0.09 * length, -0.01),
        (0.0, 0.20 * length, -0.02),
        (0.0, 0.50 * length, -0.02),
        (0.0, 0.80 * length, -0.01),
        (0.0, 0.91 * length,  0.00),
        (0.0, 1.00 * length,  0.00),
    ]
    rads = [
        (radius * 0.70, radius * 0.68),
        (radius * 0.96, radius * 0.94),
        (radius * 1.10, radius * 1.06),
        (radius * 1.12, radius * 1.08),
        (radius * 1.08, radius * 1.04),
        (radius * 0.92, radius * 0.88),
        (radius * 0.68, radius * 0.66),
    ]
    add_lofted_tube(
        bm,
        centers,
        rads,
        radial_segs=16,
        cap_start=True,
        cap_end=True,
        keel_amp=0.065,
        axis_hint=(0.0, 0.0, 1.0),
    )
    # Bold raised armored ring collar near the distal rim so all 5 rings read crisply
    add_ellipsoid(
        bm,
        (0.0, 0.84 * length, -0.01),
        (radius * 1.14, length * 0.10, radius * 1.10),
        u_segs=16,
        v_segs=6,
    )
    return make_mesh_object(f"scorpion_tail_mesh_{idx}", bm, col, mat)


def build_telson(col, mat, length, radius):
    """Plump dark teardrop venom bulb with a long, dramatic hooked stinger pointing straight down toward the viewer."""
    bm = bmesh.new()

    bulb_c = [
        (0.0, 0.00 * length,  0.00),
        (0.0, 0.18 * length, -0.02),
        (0.0, 0.42 * length, -0.03),
        (0.0, 0.66 * length, -0.01),
        (0.0, 0.86 * length,  0.03),
        (0.0, 1.02 * length,  0.08),
    ]
    bulb_r = [
        (radius * 0.62, radius * 0.62),
        (radius * 1.02, radius * 1.04),
        (radius * 1.20, radius * 1.26),
        (radius * 1.05, radius * 1.12),
        (radius * 0.68, radius * 0.72),
        (radius * 0.32, radius * 0.34),
    ]
    add_lofted_tube(
        bm,
        bulb_c,
        bulb_r,
        radial_segs=18,
        cap_start=True,
        cap_end=True,
        axis_hint=(0.0, 0.0, 1.0),
    )

    # Long, dramatic curved aculeus stinger extending far out along +Y/+Z so when telson hangs down over back,
    # the razor-sharp hooked stinger clearly dangles straight DOWN toward the viewer (matching S09 & T-G!)
    sting_c = [
        (0.0, 0.98 * length,  0.07),
        (0.0, 1.24 * length,  0.12),
        (0.0, 1.50 * length,  0.19),
        (0.0, 1.72 * length,  0.29),
        (0.0, 1.88 * length,  0.41),
        (0.0, 1.94 * length,  0.54),
    ]
    sting_r = [
        (radius * 0.34, radius * 0.35),
        (radius * 0.26, radius * 0.27),
        (radius * 0.19, radius * 0.20),
        (radius * 0.12, radius * 0.13),
        (radius * 0.065, radius * 0.068),
        (radius * 0.016, radius * 0.016),
    ]
    add_lofted_tube(
        bm,
        sting_c,
        sting_r,
        radial_segs=12,
        cap_start=True,
        cap_end=True,
        axis_hint=(0.0, 0.0, 1.0),
    )
    return make_mesh_object("scorpion_telson_mesh", bm, col, mat)


def build_claw_upper(col, mat, side, side_sign):
    """Pedipalp segment 1 (trochanter + heavy rounded femur) with crisp joint cuffs."""
    bm = bmesh.new()
    s = side_sign
    L = CLAW_UPPER_LEN
    centers = [
        (s * 0.00 * L,  0.00,  0.00),
        (s * 0.14 * L,  0.02,  0.03),
        (s * 0.48 * L,  0.04,  0.05),
        (s * 0.84 * L,  0.03,  0.03),
        (s * 1.00 * L,  0.00,  0.00),
    ]
    rads = [
        (0.16, 0.15),
        (0.22, 0.21),
        (0.24, 0.23),
        (0.22, 0.21),
        (0.17, 0.16),
    ]
    add_lofted_tube(bm, centers, rads, radial_segs=14, cap_start=True, cap_end=True, keel_amp=0.045)
    add_ellipsoid(bm, (s * 0.04, 0.00, 0.00), (0.19, 0.18, 0.19), u_segs=10, v_segs=6)
    add_ellipsoid(bm, (s * L, 0.00, 0.00), (0.20, 0.19, 0.20), u_segs=10, v_segs=6)
    return make_mesh_object(f"scorpion_claw_upper_mesh_{side}", bm, col, mat)


def build_claw_forearm(col, mat, side, side_sign):
    """Pedipalp segment 2 (heavy rounded patella/forearm) with recessed wrist cuff."""
    bm = bmesh.new()
    s = side_sign
    L = CLAW_FOREARM_LEN
    centers = [
        (s * 0.00 * L,  0.00,  0.00),
        (s * 0.20 * L,  0.03,  0.05),
        (s * 0.54 * L,  0.04,  0.07),
        (s * 0.84 * L,  0.02,  0.04),
        (s * 1.00 * L,  0.00,  0.00),
    ]
    rads = [
        (0.18, 0.17),
        (0.25, 0.24),
        (0.27, 0.26),
        (0.25, 0.24),
        (0.20, 0.19),
    ]
    add_lofted_tube(bm, centers, rads, radial_segs=14, cap_start=True, cap_end=True, keel_amp=0.045)
    add_ellipsoid(bm, (s * L, 0.00, 0.00), (0.22, 0.21, 0.22), u_segs=10, v_segs=6)
    return make_mesh_object(f"scorpion_claw_forearm_mesh_{side}", bm, col, mat)


def build_claw_palm(col, mat, side, side_sign):
    """Swollen, sculpted, almond/teardrop rounded 3D claw palm (nearly as deep as wide) + LONG curved pointed fixed finger."""
    bm = bmesh.new()
    s = side_sign

    # 1. Swollen, deep, rounded teardrop manus flowing smoothly into the thick curved upper finger
    palm_c = [
        (s * 0.00,  0.00,  0.00),
        (s * 0.16,  0.02,  0.01),
        (s * 0.36,  0.05,  0.02),
        (s * 0.58,  0.09,  0.02),
        (s * 0.78,  0.14,  0.04),
        (s * 0.98,  0.16,  0.08),
        (s * 1.18,  0.13,  0.14),
        (s * 1.34,  0.05,  0.19),
        (s * 1.44, -0.04,  0.22),
    ]
    palm_r = [
        (0.21, 0.21),
        (0.34, 0.35),
        (0.39, 0.40),   # swollen deep fist (~0.80 m deep x 0.78 m wide)
        (0.31, 0.32),
        (0.20, 0.20),   # smooth muscular taper into fixed finger!
        (0.145, 0.140),
        (0.105, 0.100),
        (0.058, 0.055),
        (0.018, 0.018),
    ]
    add_lofted_tube(bm, palm_c, palm_r, radial_segs=18, cap_start=True, cap_end=True, keel_amp=0.03)
    return make_mesh_object(f"scorpion_claw_palm_mesh_{side}", bm, col, mat)


def build_claw_movable(col, mat, side, side_sign):
    """LONG, curved, pointed lower movable pincer finger sweeping outward then hooking back up toward the fixed finger tip."""
    bm = bmesh.new()
    s = side_sign
    centers = [
        (s * 0.00,  0.00,  0.00),
        (s * 0.18, -0.05,  0.03),
        (s * 0.38, -0.08,  0.08),
        (s * 0.58, -0.06,  0.14),
        (s * 0.76,  0.00,  0.19),
        (s * 0.88,  0.09,  0.21),
    ]
    rads = [
        (0.155, 0.150),
        (0.136, 0.132),
        (0.110, 0.106),
        (0.082, 0.078),
        (0.048, 0.046),
        (0.016, 0.016),
    ]
    add_lofted_tube(bm, centers, rads, radial_segs=12, cap_start=True, cap_end=True)
    return make_mesh_object(f"scorpion_claw_movable_mesh_{side}", bm, col, mat)


def build_leg_femur(col, mat):
    """Muscular, jointed upper leg (femur + distinct armored knee patella) along +X of length FEMUR_LENGTH_M."""
    bm = bmesh.new()
    L = FEMUR_LENGTH_M
    centers = [
        (0.00 * L,  0.00, 0.00),
        (0.14 * L,  0.02, 0.00),
        (0.48 * L,  0.05, 0.00),
        (0.82 * L,  0.04, 0.00),
        (0.95 * L,  0.02, 0.00),
        (1.00 * L,  0.00, 0.00),
    ]
    rads = [
        (0.090, 0.102),
        (0.112, 0.128),
        (0.118, 0.138),
        (0.110, 0.126),
        (0.116, 0.130),
        (0.095, 0.108),
    ]
    add_lofted_tube(bm, centers, rads, radial_segs=10, cap_start=True, cap_end=True, keel_amp=0.04)
    # Distinct armored knee cap (patella)
    add_ellipsoid(bm, (0.98 * L, 0.03, 0.0), (0.125, 0.135, 0.118), u_segs=10, v_segs=6)
    return make_mesh_object("scorpion_leg_femur_mesh", bm, col, mat)


def build_leg_tibia(col, mat):
    """Jointed lower leg (tibia -> angled basitarsus -> curved pointed foot claw) along +X of length TIBIA_LENGTH_M."""
    bm = bmesh.new()
    L = TIBIA_LENGTH_M
    # Gentle outward arachnid arch in upper tibia, then crisp ankle joint at 0.62*L angling into slender pointed tarsus!
    centers = [
        (0.00 * L,  0.00, 0.00),
        (0.16 * L,  0.06, 0.00),
        (0.42 * L,  0.09, 0.00),
        (0.62 * L,  0.06, 0.00),   # crisp ankle / basitarsus joint
        (0.80 * L,  0.00, 0.00),
        (0.93 * L, -0.04, 0.00),   # subtle outward foot hook
        (1.00 * L,  0.00, 0.00),   # pointed ungues tip exactly on IK target (L, 0, 0)
    ]
    rads = [
        (0.098, 0.110),
        (0.105, 0.118),
        (0.088, 0.098),
        (0.068, 0.078),
        (0.052, 0.058),
        (0.032, 0.036),
        (0.012, 0.012),
    ]
    add_lofted_tube(bm, centers, rads, radial_segs=10, cap_start=True, cap_end=True, keel_amp=0.03)
    # Distinct ankle/tarsus joint cuff so every leg clearly reads as 3-jointed (not a straight stick!)
    add_ellipsoid(bm, (0.62 * L, 0.06, 0.0), (0.082, 0.090, 0.080), u_segs=8, v_segs=6)
    return make_mesh_object("scorpion_leg_tibia_mesh", bm, col, mat)


def auto_uv_unwrap(objects):
    for obj in objects:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.02)
        bpy.ops.object.mode_set(mode="OBJECT")


def build_posed_preview(col_preview, parts_by_name):
    """Assemble posed threat-stance ('hiss') scorpion matching exact src/creatures/scorpion.ts transforms."""
    def add_empty(name, parent, loc_three, rot_three_yxz=(0.0, 0.0, 0.0)):
        e = bpy.data.objects.new(name, None)
        col_preview.objects.link(e)
        if parent is not None:
            e.parent = parent
        e.location = three_to_blender(loc_three)
        m_three = Euler(rot_three_yxz, "YXZ").to_matrix()
        c = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
        m_bl = c @ m_three @ c.transposed()
        e.rotation_mode = "XYZ"
        e.rotation_euler = m_bl.to_euler("XYZ")
        return e

    def add_inst(mesh_name, inst_name, parent):
        src = parts_by_name[mesh_name]
        o = bpy.data.objects.new(inst_name, src.data)
        col_preview.objects.link(o)
        o.parent = parent
        return o

    body_y = HIP_HEIGHT_M + 0.06
    body_pitch = -0.04
    root = add_empty("scorpion_preview_root", None, (0.0, body_y, 0.0), (body_pitch, 0.0, 0.0))
    add_inst("scorpion_carapace", "prev_carapace", root)
    add_inst("scorpion_eyes", "prev_eyes", root)

    for side, s in (("L", -1.0), ("R", 1.0)):
        ch = add_empty(f"prev_chel_{side}", root, (s * 0.21, -0.04, 1.24), (0.0, s * 0.08, 0.0))
        add_inst(f"scorpion_chelicera_jaw_{side}", f"prev_chel_m_{side}", ch)

    # 5 heavy ringed tail segments + teardrop telson arching HIGH UP AND FORWARD,
    # slightly asymmetric sweep so the rising ringed stalk reads behind the hanging teardrop bulb & hooked sting!
    tail_curl = 0.96
    per_seg_weights = [-0.18, 0.20, 0.48, 0.66, 0.76, 0.78]
    tail_sweep = 0.22
    parent = root
    for i in range(6):
        loc = (0.0, 0.06, -1.20) if i == 0 else (0.0, TAIL_LENGTHS[i - 1], 0.0)
        px = tail_curl * per_seg_weights[i]
        py = tail_sweep * (0.72 if i == 0 else 0.14)
        pz = tail_sweep * (0.34 if i == 0 else 0.06)
        seg = add_empty(f"prev_tail_{i}", parent, loc, (px, py, pz))
        mname = f"scorpion_tail_mesh_{i}" if i < 5 else "scorpion_telson_mesh"
        add_inst(mname, f"prev_tail_m_{i}", seg)
        parent = seg

    # 2 heavy articulated pedipalps (hiss spread = 0.60 -> heroic open 3/4 silhouette showing swollen palm + long open jaws!)
    fold = 1.0 - 0.60
    lift = 0.24
    for side, s in (("L", -1.0), ("R", 1.0)):
        sh_yaw = -s * (0.04 + fold * 0.74)
        sh_lift = s * (0.10 + lift * 0.28)
        sh = add_empty(f"prev_claw_sh_{side}", root, (s * 0.50, 0.04, 0.96), (0.0, sh_yaw, sh_lift))
        add_inst(f"scorpion_claw_upper_mesh_{side}", f"prev_claw_up_{side}", sh)

        el_yaw = -s * (0.10 + fold * 0.85)
        fa = add_empty(f"prev_claw_fa_{side}", sh, (s * CLAW_UPPER_LEN, 0.0, 0.0), (0.0, el_yaw, s * (0.06 + lift * 0.12)))
        add_inst(f"scorpion_claw_forearm_mesh_{side}", f"prev_claw_fam_{side}", fa)

        pm_yaw = -s * (0.04 + fold * 0.48)
        pm = add_empty(f"prev_claw_pm_{side}", fa, (s * CLAW_FOREARM_LEN, 0.0, 0.0), (0.0, pm_yaw, s * (0.02 + lift * 0.06)))
        add_inst(f"scorpion_claw_palm_mesh_{side}", f"prev_claw_pmm_{side}", pm)

        # Open curved movable finger
        mv = add_empty(f"prev_claw_mv_{side}", pm, (s * 0.54, -0.10, -0.02), (0.0, 0.0, -s * 0.56))
        add_inst(f"scorpion_claw_movable_mesh_{side}", f"prev_claw_mvm_{side}", mv)

    # 8 thick splayed walking legs planted wide & outward on floor y = 0 via exact 2-bone IK
    hip_z = [0.74, 0.28, -0.18, -0.64]
    foot_z = [1.52, 0.64, -0.26, -1.18]
    foot_x = [2.10, 2.38, 2.38, 2.05]
    L1, L2 = FEMUR_LENGTH_M, TIBIA_LENGTH_M
    for side, s in (("L", -1.0), ("R", 1.0)):
        for i in range(4):
            hx, hy, hz = s * 0.56, -0.04, hip_z[i]
            fx, fy, fz = s * foot_x[i], -body_y, foot_z[i]
            dx, dy, dz = fx - hx, fy - hy, fz - hz
            r = math.hypot(dx, dz)
            d = min(L1 + L2 - 0.02, max(abs(L1 - L2) + 0.04, math.hypot(r, dy)))
            coxa_yaw = math.atan2(-dz, dx)
            cos_alpha = max(-1.0, min(1.0, (L1 * L1 + d * d - L2 * L2) / (2.0 * L1 * d)))
            cos_gamma = max(-1.0, min(1.0, (L1 * L1 + L2 * L2 - d * d) / (2.0 * L1 * L2)))
            base_ang = math.atan2(dy, max(r, 1e-6))
            femur_pitch = base_ang + math.acos(cos_alpha)
            knee_pitch = -(math.pi - math.acos(cos_gamma))

            coxa = add_empty(f"prev_leg_{side}{i}_coxa", root, (hx, hy, hz), (0.0, coxa_yaw, 0.0))
            fem = add_empty(f"prev_leg_{side}{i}_fem", coxa, (0.0, 0.0, 0.0), (0.0, 0.0, femur_pitch))
            add_inst("scorpion_leg_femur_mesh", f"prev_leg_{side}{i}_femm", fem)
            tib = add_empty(f"prev_leg_{side}{i}_tib", fem, (L1, 0.0, 0.0), (0.0, 0.0, knee_pitch))
            add_inst("scorpion_leg_tibia_mesh", f"prev_leg_{side}{i}_tibm", tib)

    return root


def render_clay_views(col_parts, col_preview):
    """Render unmarked plain grey clay stills at exact scorpion.test angle and T-G 3/4 angle."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32 if CLAY_HI_RES else 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2720 if CLAY_HI_RES else 1280
    scene.render.resolution_y = 1530 if CLAY_HI_RES else 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    col_parts.hide_render = True
    col_preview.hide_render = False

    clay = bpy.data.materials.new("ScorpionPlainGreyClay")
    clay.use_nodes = True
    bsdf = clay.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.58, 0.58, 0.58, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.68
    scene.view_layers[0].material_override = clay

    if not scene.world:
        scene.world = bpy.data.worlds.new("ClayWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.10, 0.105, 0.115, 1.0)
        bg.inputs["Strength"].default_value = 1.0

    col_studio = ensure_collection("ClayStudio")
    bpy.ops.mesh.primitive_plane_add(size=24.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    for c in list(floor.users_collection):
        c.objects.unlink(floor)
    col_studio.objects.link(floor)

    def add_area(name, loc_three, target_three, energy, size):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        col_studio.objects.link(lo)
        loc_b = three_to_blender(loc_three)
        tgt_b = three_to_blender(target_three)
        lo.location = loc_b
        lo.rotation_euler = (tgt_b - loc_b).to_track_quat("-Z", "Y").to_euler()

    tgt_mid = (0.0, 1.15, 0.0)
    add_area("clay_key", (4.5, 5.2, 6.0), tgt_mid, 1800.0, 3.0)
    add_area("clay_fill", (-5.5, 3.4, 4.2), tgt_mid, 620.0, 3.5)
    add_area("clay_rim", (-1.8, 5.5, -5.5), tgt_mid, 1100.0, 2.8)

    os.makedirs(WORK_DIR, exist_ok=True)

    # View 1: exact scorpion.test camera
    cam1_d = bpy.data.cameras.new("ClayCamScorpionTest")
    cam1_d.sensor_fit = "VERTICAL"
    cam1_d.sensor_height = 24.0
    cam1_d.lens = 23.05
    cam1_o = bpy.data.objects.new("ClayCamScorpionTest", cam1_d)
    col_studio.objects.link(cam1_o)
    cam1_o.location = three_to_blender((0.0, 1.65, 7.5))
    cam1_o.rotation_euler = (three_to_blender((0.0, 1.20, 0.0)) - cam1_o.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam1_o
    out1 = os.path.join(WORK_DIR, f"clay_{TAKE_TAG}_scorpion_test.png")
    scene.render.filepath = out1
    bpy.ops.render.render(write_still=True)
    print(f"[scorpion-build] Rendered {out1}")

    # View 2: T-G front-3/4 elevated angle
    cam2_d = bpy.data.cameras.new("ClayCamTG")
    cam2_d.sensor_fit = "VERTICAL"
    cam2_d.sensor_height = 24.0
    cam2_d.lens = 26.0
    cam2_o = bpy.data.objects.new("ClayCamTG", cam2_d)
    col_studio.objects.link(cam2_o)
    cam2_o.location = three_to_blender((2.4, 3.1, 6.2))
    cam2_o.rotation_euler = (three_to_blender((0.0, 1.00, 0.1)) - cam2_o.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam2_o
    out2 = os.path.join(WORK_DIR, f"clay_{TAKE_TAG}_tg_angle.png")
    scene.render.filepath = out2
    bpy.ops.render.render(write_still=True)
    print(f"[scorpion-build] Rendered {out2}")

    scene.view_layers[0].material_override = None
    for o in list(col_studio.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(col_studio)
    col_parts.hide_render = False


def main():
    clear_scene()
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(WORK_DIR, exist_ok=True)

    col_parts = ensure_collection("ScorpionParts")
    col_preview = ensure_collection("ScorpionPreview")

    mat_chitin = bpy.data.materials.new("ScorpionChitinMat")
    mat_chitin.use_nodes = True
    bsdf = mat_chitin.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.014, 0.016, 0.022, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.40

    mat_telson = bpy.data.materials.new("ScorpionTelsonMat")
    mat_telson.use_nodes = True
    bsdf_t = mat_telson.node_tree.nodes.get("Principled BSDF")
    bsdf_t.inputs["Base Color"].default_value = (0.022, 0.012, 0.011, 1.0)
    bsdf_t.inputs["Roughness"].default_value = 0.36

    mat_eyes = bpy.data.materials.new("ScorpionEyesMat")
    mat_eyes.use_nodes = True
    bsdf_e = mat_eyes.node_tree.nodes.get("Principled BSDF")
    bsdf_e.inputs["Base Color"].default_value = (0.008, 0.010, 0.014, 1.0)
    bsdf_e.inputs["Roughness"].default_value = 0.08

    parts = []
    parts.append(build_carapace(col_parts, mat_chitin))
    parts.append(build_eyes(col_parts, mat_eyes))
    parts.append(build_chelicera(col_parts, mat_chitin, "L", -1.0))
    parts.append(build_chelicera(col_parts, mat_chitin, "R", 1.0))

    for i in range(5):
        parts.append(build_tail_segment(col_parts, mat_chitin, i, TAIL_LENGTHS[i], TAIL_RADII[i]))
    parts.append(build_telson(col_parts, mat_telson, TAIL_LENGTHS[5], TAIL_RADII[5]))

    for side, s in (("L", -1.0), ("R", 1.0)):
        parts.append(build_claw_upper(col_parts, mat_chitin, side, s))
        parts.append(build_claw_forearm(col_parts, mat_chitin, side, s))
        parts.append(build_claw_palm(col_parts, mat_chitin, side, s))
        parts.append(build_claw_movable(col_parts, mat_chitin, side, s))

    parts.append(build_leg_femur(col_parts, mat_chitin))
    parts.append(build_leg_tibia(col_parts, mat_chitin))

    parts_by_name = {p.name: p for p in parts}

    unique_tris = 0
    part_tris = {}
    for p in parts:
        bm = bmesh.new()
        bm.from_mesh(p.data)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        t = len(bm.faces)
        bm.free()
        part_tris[p.name] = t
        unique_tris += t

    instanced_tris = (
        unique_tris
        + 7 * part_tris["scorpion_leg_femur_mesh"]
        + 7 * part_tris["scorpion_leg_tibia_mesh"]
    )
    print(f"[scorpion-build] Unique parts: {len(parts)}, unique tris: {unique_tris}, instanced runtime tris: {instanced_tris} / 25000")

    build_posed_preview(col_preview, parts_by_name)
    render_clay_views(col_parts, col_preview)

    if CLAY_ONLY:
        print("[scorpion-build] --clay-only complete; skipping UV/GLB export.")
        return

    auto_uv_unwrap(parts)

    blend_path = os.path.join(WORK_DIR, "scorpion_canonical.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[scorpion-build] Saved {blend_path}")

    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    glb_path = os.path.join(OUT_DIR, "scorpion.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="PLACEHOLDER",
    )
    print(f"[scorpion-build] Exported {glb_path} ({os.path.getsize(glb_path) / 1024:.1f} KB)")

    manifest = {
        "unit": "scorpion",
        "partId": "scorpion.giant-scorpion",
        "uniqueParts": len(parts),
        "uniqueTriangles": unique_tris,
        "instancedTriangles": instanced_tris,
        "budgetTriangles": 25000,
        "drawCalls": 34,
        "emissive": False,
        "partTriangles": part_tris,
    }
    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)
    print(f"[scorpion-build] Wrote {manifest_path}")


if __name__ == "__main__":
    main()

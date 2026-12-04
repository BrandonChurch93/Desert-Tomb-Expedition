"""Build the Hero Giant Scorpion canonical parts (Round 3 clay & silhouette overhaul).

Usage:
    blender --background --python pipeline/blender/scorpion/build_scorpion.py [-- --clay-only --hi-res --take r3_t1]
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
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "scorpion_r3")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
CLAY_ONLY = "--clay-only" in argv
CLAY_HI_RES = "--hi-res" in argv
TAKE_TAG = "r3_t1"
if "--take" in argv:
    idx = argv.index("--take")
    if idx + 1 < len(argv):
        TAKE_TAG = argv[idx + 1]

# Synchronized rig dimensions (MUST match src/creatures/scorpion.ts)
HIP_HEIGHT_M = 0.48
FEMUR_LENGTH_M = 1.32
TIBIA_LENGTH_M = 1.82
TAIL_LENGTHS = [0.74, 0.76, 0.76, 0.74, 0.70, 0.58]
TAIL_RADII = [0.21, 0.195, 0.185, 0.175, 0.165, 0.235]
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
                    # Sharp carinae around full circumference (ideal for scorpion tail segments & keeled palms)
                    k = max(0.0, math.cos(a * keel_count)) ** 2.2
                    ridge += keel_amp * k
                elif sa > -0.25:
                    k = max(0.0, math.cos(a * keel_count)) ** 1.8
                    ridge += keel_amp * k * max(0.0, sa + 0.25)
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


def add_tooth(bm, base_three, tip_three, base_r=0.042, segs=6):
    """Add a crisp triangular/conical chitin serration tooth along a jaw or pincer edge."""
    b = Vector(base_three)
    t = Vector(tip_three)
    d = t - b
    if d.length < 1e-5:
        return
    tang = d.normalized()
    up_ref = Vector((0.0, 0.0, 1.0)) if abs(tang.z) < 0.85 else Vector((0.0, 1.0, 0.0))
    right = tang.cross(up_ref).normalized()
    up = right.cross(tang).normalized()

    ring = []
    for s in range(segs):
        a = (s / segs) * math.tau
        p = b + right * (base_r * math.cos(a)) + up * (base_r * 0.72 * math.sin(a))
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


def add_prosoma_shield(bm, segs=24):
    """Sculpted emperor-scorpion head-shield (prosoma) with deep median frontal notch, raised eye ridges & rear rim."""
    z_specs = [
        # (z, width, crown_h, y_base, notch_depth, rim_flare)
        (1.32, 0.42, 0.14, 0.00, 0.14, 0.000),  # anterior brow with median notch!
        (1.22, 0.58, 0.26, 0.03, 0.10, 0.008),
        (1.04, 0.69, 0.36, 0.06, 0.03, 0.012),
        (0.84, 0.75, 0.40, 0.07, 0.00, 0.010),
        (0.62, 0.78, 0.42, 0.07, 0.00, 0.032),  # raised rear flange rim of head-shield!
        (0.55, 0.71, 0.32, 0.00, 0.00, 0.000),  # crisp recessed step drop under rear rim
    ]
    rings = []
    for z, w, h, yc, notch, flare in z_specs:
        ring = []
        for s in range(segs):
            u = s / (segs - 1)
            ang = math.radians(-16.0 + 212.0 * u)
            ca = math.cos(ang)
            sa = math.sin(ang)
            # Flat-crowned terraced top with lateral eye carinae & central ocular ridge
            top_flat = max(-0.22, sa)
            if top_flat > 0.65:
                top_flat = 0.65 + (top_flat - 0.65) * 0.55
            # Paired lateral carinae at u ~ 0.25 and 0.75
            lat_keel = 0.024 * (
                math.exp(-((u - 0.24) * 9.0) ** 2) + math.exp(-((u - 0.76) * 9.0) ** 2)
            )
            # Median frontal notch pulls center of anterior edge backward and slightly down
            center_w = math.exp(-((u - 0.5) * 6.5) ** 2)
            z_mod = z - notch * center_w
            y_mod = yc + h * top_flat + flare * max(0.0, sa) + lat_keel - notch * 0.18 * center_w
            x = w * ca
            ring.append(bm.verts.new(three_to_blender((x, y_mod, z_mod))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(segs - 1):
            bm.faces.new((r0[s], r0[s + 1], r1[s + 1], r1[s]))

    for end_idx, flip in ((0, True), (-1, False)):
        r = rings[end_idx]
        z_cap = z_specs[end_idx][0] - (0.10 if end_idx == 0 else 0.0)
        y_cap = z_specs[end_idx][3] - 0.08
        c_v = bm.verts.new(three_to_blender((0.0, y_cap, z_cap)))
        for s in range(segs - 1):
            if flip:
                bm.faces.new((c_v, r[s + 1], r[s]))
            else:
                bm.faces.new((c_v, r[s], r[s + 1]))


def add_tergite_plate(bm, z_front, z_back, rx, ry_top, y_center, step_drop=0.105, segs=22):
    """Stepped overlapping mesosoma tergite plate with flat terraced crown, dorsal keels & SHARP RAISED REAR RIM."""
    z_mid1 = z_front * 0.62 + z_back * 0.38
    z_rim_in = z_back + 0.042
    z_rim_out = z_back + 0.010
    z_specs = [
        # Tucked under the preceding plate's rear rim
        (z_front + 0.032, rx * 0.86, ry_top * 0.76, y_center - 0.060, 0.000),
        (z_front,         rx * 0.97, ry_top * 0.93, y_center + 0.000, 0.000),
        (z_mid1,          rx * 1.02, ry_top * 0.97, y_center + 0.012, 0.006),
        # Crisp double-ring raised rear flange rim so smooth shading holds a sharp bevelled step!
        (z_rim_in,        rx * 1.06, ry_top * 1.05, y_center + 0.045, 0.042),
        (z_rim_out,       rx * 1.06, ry_top * 1.06, y_center + 0.048, 0.045),
        (z_back,          rx * 1.03, ry_top * 1.01, y_center + 0.018, 0.012),
        # Sharp recessed vertical step drop down into the next plate seam
        (z_back - 0.034,  rx * 0.82, ry_top * 0.70, y_center - step_drop, 0.000),
    ]
    rings = []
    for z, w, h, yc, rim_boost in z_specs:
        ring = []
        for s in range(segs):
            u = s / (segs - 1)
            ang = math.radians(-18.0 + 216.0 * u)
            ca = math.cos(ang)
            sa = math.sin(ang)
            # Slightly terraced / arched scorpion back (not a smooth hemisphere!)
            sa_t = max(-0.26, sa)
            if sa_t > 0.68:
                sa_t = 0.68 + (sa_t - 0.68) * 0.58
            # 3 crisp longitudinal dorsal keels (median + paired sub-median)
            med_keel = 0.022 * math.exp(-((u - 0.5) * 10.0) ** 2)
            sub_keel = 0.018 * (
                math.exp(-((u - 0.28) * 10.0) ** 2) + math.exp(-((u - 0.72) * 10.0) ** 2)
            )
            x = w * ca
            y = yc + h * sa_t + (med_keel + sub_keel + rim_boost) * max(0.0, sa)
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
        y_cap = z_specs[end_idx][3] - 0.11
        c_v = bm.verts.new(three_to_blender((0.0, y_cap, z_cap)))
        for s in range(segs - 1):
            if flip:
                bm.faces.new((c_v, r[s + 1], r[s]))
            else:
                bm.faces.new((c_v, r[s], r[s + 1]))


def build_carapace(col, mat):
    """Low-slung armored prosoma head-shield with eye bump + 7 stepped tergite plates with raised rear rims."""
    bm = bmesh.new()

    # 1. Recessed structural underside/sternum core (flatter belly so creature sits low & grounded)
    body_centers = [
        (0.0, -0.04,  1.18),
        (0.0, -0.02,  0.96),
        (0.0,  0.00,  0.64),
        (0.0,  0.00,  0.28),
        (0.0,  0.00, -0.08),
        (0.0, -0.01, -0.44),
        (0.0, -0.01, -0.80),
        (0.0,  0.00, -1.08),
        (0.0,  0.02, -1.26),
    ]
    body_radii = [
        (0.30, 0.14),
        (0.48, 0.21),
        (0.58, 0.25),
        (0.64, 0.28),
        (0.64, 0.28),
        (0.58, 0.26),
        (0.48, 0.22),
        (0.36, 0.18),
        (0.24, 0.16),
    ]
    add_lofted_tube(
        bm,
        body_centers,
        body_radii,
        radial_segs=16,
        cap_start=True,
        cap_end=True,
        flatten_bottom=0.35,
    )

    # 2. Articulated prosoma head-shield with median frontal notch & raised rear rim
    add_prosoma_shield(bm, segs=24)

    # 3. Prominent central dorsal ocular tubercle (eye bump) + brow ridges on the prosoma (matching T-G)
    add_ellipsoid(bm, (0.0, 0.44, 0.90), (0.145, 0.085, 0.17), u_segs=14, v_segs=8)
    for s in (-1.0, 1.0):
        add_ellipsoid(bm, (s * 0.085, 0.45, 0.93), (0.055, 0.042, 0.13), u_segs=10, v_segs=6)

    # 4. Seven boldly stepped overlapping mesosoma tergite plates, each with a raised rear rim
    tergite_specs = [
        ( 0.58,  0.34, 0.80, 0.44, 0.07),
        ( 0.36,  0.10, 0.83, 0.46, 0.07),
        ( 0.12, -0.14, 0.80, 0.44, 0.06),
        (-0.12, -0.38, 0.74, 0.40, 0.05),
        (-0.36, -0.62, 0.66, 0.36, 0.04),
        (-0.60, -0.86, 0.56, 0.31, 0.03),
        (-0.84, -1.14, 0.44, 0.26, 0.02),
    ]
    for zf, zb, rx, ry, yc in tergite_specs:
        add_tergite_plate(bm, zf, zb, rx, ry, yc, step_drop=0.095, segs=20)

    # 5. Armored coxa leg sockets + pedipalp shoulder cuffs
    for s in (-1.0, 1.0):
        for hz in (0.70, 0.24, -0.22, -0.68):
            add_ellipsoid(bm, (s * 0.56, -0.04, hz), (0.15, 0.13, 0.15), u_segs=8, v_segs=5)
        add_ellipsoid(bm, (s * 0.49, 0.04, 0.96), (0.22, 0.19, 0.22), u_segs=10, v_segs=6)

    return make_mesh_object("scorpion_carapace", bm, col, mat)


def build_eyes(col, mat):
    """Glossy dark median eyes seated proudly on the central eye bump + 6 lateral ocelli along the frontal brow."""
    bm = bmesh.new()
    for s in (-1.0, 1.0):
        add_ellipsoid(bm, (s * 0.058, 0.495, 0.94), (0.034, 0.030, 0.036), u_segs=10, v_segs=6)
    for s in (-1.0, 1.0):
        for dx, dy, dz in ((0.40, 0.17, 1.24), (0.45, 0.16, 1.17), (0.49, 0.15, 1.10)):
            add_ellipsoid(bm, (s * dx, dy, dz), (0.018, 0.016, 0.018), u_segs=8, v_segs=5)
    return make_mesh_object("scorpion_eyes", bm, col, mat)


def build_chelicera(col, mat, side, side_sign):
    """Large, armored, toothed chelicerae mouthparts low at front centre (matching S09 & T-G)."""
    bm = bmesh.new()
    s = side_sign
    # Heavy armored cheliceral palm + upper curved serrated fang
    centers = [
        (0.0,        0.02, -0.04),
        (s * 0.05,   0.00,  0.12),
        (s * 0.04,  -0.04,  0.30),
        (-s * 0.03, -0.08,  0.48),
        (-s * 0.13, -0.11,  0.60),
    ]
    rads = [
        (0.165, 0.160),
        (0.185, 0.175),
        (0.155, 0.145),
        (0.095, 0.092),
        (0.028, 0.028),
    ]
    add_lofted_tube(bm, centers, rads, radial_segs=12, cap_start=True, cap_end=True, keel_amp=0.06)

    # Heavy lower opposing pincer blade
    lower_c = [
        (s * 0.03,  -0.06,  0.16),
        (s * 0.02,  -0.13,  0.34),
        (-s * 0.04, -0.17,  0.48),
        (-s * 0.12, -0.16,  0.56),
    ]
    lower_r = [(0.110, 0.100), (0.092, 0.084), (0.056, 0.052), (0.020, 0.020)]
    add_lofted_tube(bm, lower_c, lower_r, radial_segs=10, cap_start=True, cap_end=True)

    # Explicit sharp inner serration teeth along the biting V-cleft (clearly visible in S09 & T-G!)
    for idx, (tz, ty, tr) in enumerate(((0.24, -0.05, 0.042), (0.35, -0.08, 0.038), (0.45, -0.10, 0.032))):
        base = (-s * (0.01 + idx * 0.02), ty, tz)
        tip = (-s * (0.11 + idx * 0.02), ty - 0.045, tz + 0.035)
        add_tooth(bm, base, tip, base_r=tr, segs=6)
        base_l = (-s * (0.01 + idx * 0.02), ty - 0.075, tz + 0.02)
        tip_l = (-s * (0.10 + idx * 0.02), ty - 0.035, tz + 0.05)
        add_tooth(bm, base_l, tip_l, base_r=tr * 0.85, segs=6)

    return make_mesh_object(f"scorpion_chelicera_jaw_{side}", bm, col, mat)


def build_tail_segment(col, mat, idx, length, radius):
    """Longer-than-wide metasoma tail segment with 6 sharp longitudinal keels (carinae) & distal joint collar."""
    bm = bmesh.new()
    centers = [
        (0.0, 0.00 * length,  0.00),
        (0.0, 0.08 * length, -0.01),
        (0.0, 0.22 * length, -0.02),
        (0.0, 0.50 * length, -0.02),
        (0.0, 0.78 * length, -0.01),
        (0.0, 0.90 * length,  0.00),
        (0.0, 1.00 * length,  0.00),
    ]
    rads = [
        (radius * 0.70, radius * 0.68),
        (radius * 0.94, radius * 0.92),
        (radius * 1.05, radius * 1.02),
        (radius * 1.06, radius * 1.03),
        (radius * 1.04, radius * 1.01),
        (radius * 0.92, radius * 0.89),
        (radius * 0.68, radius * 0.66),
    ]
    add_lofted_tube(
        bm,
        centers,
        rads,
        radial_segs=18,
        cap_start=True,
        cap_end=True,
        keel_amp=0.135,
        keel_count=6.0,
        keel_full_ring=True,
        axis_hint=(0.0, 0.0, 1.0),
    )
    # Raised faceted distal rim collar so every segment break catches torchlight
    add_ellipsoid(
        bm,
        (0.0, 0.86 * length, -0.01),
        (radius * 1.12, length * 0.085, radius * 1.08),
        u_segs=16,
        v_segs=5,
    )
    return make_mesh_object(f"scorpion_tail_mesh_{idx}", bm, col, mat)


def build_telson(col, mat, length, radius):
    """Ridged teardrop venom bulb with a long, gracefully curved hooked aculeus sting."""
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
        (radius * 0.58, radius * 0.58),
        (radius * 0.98, radius * 1.02),
        (radius * 1.18, radius * 1.24),
        (radius * 1.02, radius * 1.10),
        (radius * 0.64, radius * 0.68),
        (radius * 0.30, radius * 0.32),
    ]
    add_lofted_tube(
        bm,
        bulb_c,
        bulb_r,
        radial_segs=18,
        cap_start=True,
        cap_end=True,
        keel_amp=0.065,
        keel_count=6.0,
        keel_full_ring=True,
        axis_hint=(0.0, 0.0, 1.0),
    )

    # Long, dramatic curved aculeus stinger hanging clearly below the teardrop bulb
    sting_c = [
        (0.0, 0.98 * length,  0.07),
        (0.0, 1.26 * length,  0.12),
        (0.0, 1.54 * length,  0.20),
        (0.0, 1.78 * length,  0.32),
        (0.0, 1.94 * length,  0.46),
        (0.0, 2.02 * length,  0.60),
    ]
    sting_r = [
        (radius * 0.32, radius * 0.33),
        (radius * 0.24, radius * 0.25),
        (radius * 0.17, radius * 0.18),
        (radius * 0.11, radius * 0.12),
        (radius * 0.055, radius * 0.058),
        (radius * 0.014, radius * 0.014),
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
    """Pedipalp femur with prominent longitudinal keels and armored shoulder/elbow cuffs."""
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
    add_lofted_tube(
        bm, centers, rads, radial_segs=14, cap_start=True, cap_end=True,
        keel_amp=0.11, keel_count=4.0, keel_full_ring=True,
    )
    add_ellipsoid(bm, (s * 0.04, 0.00, 0.00), (0.19, 0.18, 0.19), u_segs=10, v_segs=5)
    add_ellipsoid(bm, (s * L, 0.00, 0.00), (0.20, 0.19, 0.20), u_segs=10, v_segs=5)
    return make_mesh_object(f"scorpion_claw_upper_mesh_{side}", bm, col, mat)


def build_claw_forearm(col, mat, side, side_sign):
    """Pedipalp patella/forearm with sharp longitudinal keels and wrist cuff."""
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
    add_lofted_tube(
        bm, centers, rads, radial_segs=14, cap_start=True, cap_end=True,
        keel_amp=0.11, keel_count=4.0, keel_full_ring=True,
    )
    add_ellipsoid(bm, (s * L, 0.00, 0.00), (0.22, 0.21, 0.22), u_segs=10, v_segs=5)
    return make_mesh_object(f"scorpion_claw_forearm_mesh_{side}", bm, col, mat)


def build_claw_palm(col, mat, side, side_sign):
    """Swollen rounded palm WITH sharp sculpted keels + LONGER, FLATTER fixed upper finger with toothed inner edge."""
    bm = bmesh.new()
    s = side_sign

    # 1. Swollen rounded palm (T-G) tapering into a LONGER, flatter blade-like fixed finger (S09)
    palm_c = [
        (s * 0.00,  0.00,  0.00),
        (s * 0.16,  0.02,  0.01),
        (s * 0.36,  0.05,  0.02),
        (s * 0.58,  0.09,  0.02),
        (s * 0.82,  0.14,  0.04),
        (s * 1.08,  0.16,  0.08),
        (s * 1.34,  0.13,  0.15),
        (s * 1.58,  0.05,  0.22),
        (s * 1.78, -0.05,  0.28),
    ]
    # Note: along X-axis tube, right ~= Z (width/thickness) and up ~= Y (height).
    # Flatter fingers = smaller vertical height (ry) relative to lateral blade width (rx)!
    palm_r = [
        (0.21, 0.21),
        (0.35, 0.35),
        (0.40, 0.39),   # swollen rounded palm
        (0.32, 0.29),
        (0.22, 0.155),  # flatter, wider blade-like fixed finger!
        (0.175, 0.115),
        (0.130, 0.082),
        (0.075, 0.048),
        (0.020, 0.016),
    ]
    add_lofted_tube(
        bm, palm_c, palm_r, radial_segs=18, cap_start=True, cap_end=True,
        keel_amp=0.105, keel_count=4.0, keel_full_ring=True,
    )

    # 2. Explicit sculpted longitudinal dorsal & outer-lateral keel ridges along the palm
    dorsal_keel_c = [
        (s * 0.08, 0.26,  0.02),
        (s * 0.32, 0.42,  0.04),
        (s * 0.60, 0.35,  0.05),
        (s * 0.92, 0.26,  0.07),
    ]
    dorsal_keel_r = [(0.04, 0.05), (0.055, 0.065), (0.045, 0.055), (0.025, 0.035)]
    add_lofted_tube(bm, dorsal_keel_c, dorsal_keel_r, radial_segs=8, cap_start=True, cap_end=True)

    # 3. Sculpted toothed inner biting edge along the underside of the fixed upper finger (6 crisp teeth!)
    fixed_teeth = [
        (0.76,  0.02, 0.04, 0.050),
        (0.92,  0.04, 0.06, 0.048),
        (1.08,  0.05, 0.09, 0.045),
        (1.24,  0.04, 0.13, 0.040),
        (1.40,  0.01, 0.17, 0.034),
        (1.56, -0.03, 0.22, 0.026),
    ]
    for tx, ty, tz, tr in fixed_teeth:
        add_tooth(bm, (s * tx, ty, tz), (s * (tx + 0.03), ty - tr * 1.9, tz + 0.02), base_r=tr, segs=6)

    return make_mesh_object(f"scorpion_claw_palm_mesh_{side}", bm, col, mat)


def build_claw_movable(col, mat, side, side_sign):
    """LONGER, FLATTER curved movable lower pincer finger with explicit toothed inner biting edge."""
    bm = bmesh.new()
    s = side_sign
    centers = [
        (s * 0.00,  0.00,  0.00),
        (s * 0.22, -0.05,  0.04),
        (s * 0.48, -0.08,  0.09),
        (s * 0.74, -0.07,  0.16),
        (s * 0.98, -0.01,  0.22),
        (s * 1.18,  0.08,  0.26),
    ]
    # Flatter blade profile (rx > ry) matching S09's long flat pincers
    rads = [
        (0.165, 0.130),
        (0.150, 0.105),
        (0.125, 0.084),
        (0.096, 0.064),
        (0.060, 0.040),
        (0.018, 0.015),
    ]
    add_lofted_tube(
        bm, centers, rads, radial_segs=12, cap_start=True, cap_end=True,
        keel_amp=0.08, keel_count=4.0, keel_full_ring=True,
    )

    # Sculpted toothed inner biting edge along the upper face of the movable finger (6 crisp teeth!)
    mov_teeth = [
        (0.18,  0.02, 0.03, 0.044),
        (0.34,  0.01, 0.07, 0.042),
        (0.50,  0.00, 0.10, 0.038),
        (0.66,  0.00, 0.14, 0.034),
        (0.82,  0.02, 0.18, 0.028),
        (0.98,  0.05, 0.22, 0.022),
    ]
    for tx, ty, tz, tr in mov_teeth:
        add_tooth(bm, (s * tx, ty, tz), (s * (tx + 0.02), ty + tr * 1.9, tz + 0.01), base_r=tr, segs=6)

    return make_mesh_object(f"scorpion_claw_movable_mesh_{side}", bm, col, mat)


def build_leg_femur(col, mat):
    """Chunky, jointed upper leg (femur + prominent armored knee patella boss) along +X of length FEMUR_LENGTH_M."""
    bm = bmesh.new()
    L = FEMUR_LENGTH_M
    centers = [
        (0.00 * L,  0.00, 0.00),
        (0.14 * L,  0.03, 0.00),
        (0.48 * L,  0.06, 0.00),
        (0.82 * L,  0.05, 0.00),
        (0.95 * L,  0.02, 0.00),
        (1.00 * L,  0.00, 0.00),
    ]
    rads = [
        (0.105, 0.118),
        (0.132, 0.150),
        (0.138, 0.162),
        (0.128, 0.148),
        (0.135, 0.155),
        (0.112, 0.126),
    ]
    add_lofted_tube(
        bm, centers, rads, radial_segs=10, cap_start=True, cap_end=True,
        keel_amp=0.10, keel_count=4.0, keel_full_ring=True,
    )
    # Prominent armored knee cap (patella) so the bent knees read clearly above the back line
    add_ellipsoid(bm, (0.98 * L, 0.04, 0.0), (0.148, 0.162, 0.140), u_segs=10, v_segs=5)
    return make_mesh_object("scorpion_leg_femur_mesh", bm, col, mat)


def build_leg_tibia(col, mat):
    """Heavy jointed lower leg (tibia -> crisp angled basitarsus ankle -> splayed hooked foot) along +X of length TIBIA_LENGTH_M."""
    bm = bmesh.new()
    L = TIBIA_LENGTH_M
    # Strong outward arachnid bend in tibia + crisp ankle joint at 0.62*L angling down into clawed tarsus
    centers = [
        (0.00 * L,  0.00, 0.00),
        (0.16 * L,  0.09, 0.00),
        (0.42 * L,  0.13, 0.00),
        (0.62 * L,  0.08, 0.00),   # crisp ankle / basitarsus joint
        (0.80 * L,  0.01, 0.00),
        (0.93 * L, -0.05, 0.00),   # outward tarsal bend
        (1.00 * L,  0.00, 0.00),   # foot claw tip exactly on IK target (L, 0, 0)
    ]
    rads = [
        (0.116, 0.132),
        (0.124, 0.140),
        (0.102, 0.116),
        (0.080, 0.092),
        (0.062, 0.070),
        (0.040, 0.046),
        (0.014, 0.014),
    ]
    add_lofted_tube(
        bm, centers, rads, radial_segs=10, cap_start=True, cap_end=True,
        keel_amp=0.09, keel_count=4.0, keel_full_ring=True,
    )
    # Distinct ankle/tarsus joint boss so every leg clearly reads as multi-jointed
    add_ellipsoid(bm, (0.62 * L, 0.08, 0.0), (0.098, 0.108, 0.095), u_segs=8, v_segs=5)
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

    body_y = HIP_HEIGHT_M + 0.02
    body_pitch = -0.03
    root = add_empty("scorpion_preview_root", None, (0.0, body_y, 0.0), (body_pitch, 0.0, 0.0))
    add_inst("scorpion_carapace", "prev_carapace", root)
    add_inst("scorpion_eyes", "prev_eyes", root)

    for side, s in (("L", -1.0), ("R", 1.0)):
        ch = add_empty(f"prev_chel_{side}", root, (s * 0.21, -0.04, 1.24), (0.0, s * 0.08, 0.0))
        add_inst(f"scorpion_chelicera_jaw_{side}", f"prev_chel_m_{side}", ch)

    # Centered, smoothly forward-arching 5-segment tail + teardrop telson & long curved sting over back's centre
    tail_curl = 1.00
    per_seg_weights = [-0.24, 0.22, 0.52, 0.66, 0.70, 0.74]
    tail_sweep = 0.0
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

    # 2 heavy articulated pedipalps (hiss spread = 0.62, lift = 0.14)
    fold = 1.0 - 0.62
    lift = 0.14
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

        mv = add_empty(f"prev_claw_mv_{side}", pm, (s * 0.54, -0.10, -0.02), (0.0, 0.0, -s * 0.54))
        add_inst(f"scorpion_claw_movable_mesh_{side}", f"prev_claw_mvm_{side}", mv)

    # 8 thick, sharply bent legs with knees rising high above the back & feet planted wide on floor y = 0
    hip_z = [0.70, 0.24, -0.22, -0.68]
    foot_z = [1.42, 0.46, -0.50, -1.52]
    foot_x = [2.20, 2.58, 2.66, 2.38]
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
    bsdf.inputs["Base Color"].default_value = (0.42, 0.42, 0.42, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.64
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

    tgt_mid = (0.0, 1.05, 0.0)
    add_area("clay_key", (4.8, 4.6, 5.2), tgt_mid, 1050.0, 2.4)
    add_area("clay_fill", (-5.5, 3.0, 4.0), tgt_mid, 380.0, 3.2)
    add_area("clay_rim", (-1.8, 5.5, -5.5), tgt_mid, 900.0, 2.6)

    os.makedirs(WORK_DIR, exist_ok=True)

    # View 1: exact scorpion.test camera (walk.eyeHeightM = 1.65 m above floor, 7.5 m back, looking at y = 1.20 m)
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
    cam2_o.rotation_euler = (three_to_blender((0.0, 0.90, 0.1)) - cam2_o.location).to_track_quat("-Z", "Y").to_euler()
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
    bsdf.inputs["Base Color"].default_value = (0.010, 0.012, 0.016, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.22

    mat_telson = bpy.data.materials.new("ScorpionTelsonMat")
    mat_telson.use_nodes = True
    bsdf_t = mat_telson.node_tree.nodes.get("Principled BSDF")
    bsdf_t.inputs["Base Color"].default_value = (0.016, 0.010, 0.010, 1.0)
    bsdf_t.inputs["Roughness"].default_value = 0.20

    mat_eyes = bpy.data.materials.new("ScorpionEyesMat")
    mat_eyes.use_nodes = True
    bsdf_e = mat_eyes.node_tree.nodes.get("Principled BSDF")
    bsdf_e.inputs["Base Color"].default_value = (0.006, 0.008, 0.012, 1.0)
    bsdf_e.inputs["Roughness"].default_value = 0.06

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

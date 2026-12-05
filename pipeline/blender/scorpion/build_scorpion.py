"""Build the Hero Giant Scorpion canonical parts (Round 4 Clay Pass 2 — armored faceted large form).

Usage:
    blender --background --python pipeline/blender/scorpion/build_scorpion.py [-- --clay-only --hi-res --take r4_c4]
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
TAKE_TAG = "r4_c4"
if "--take" in argv:
    idx = argv.index("--take")
    if idx + 1 < len(argv):
        TAKE_TAG = argv[idx + 1]

# Synchronized rig dimensions (MUST match src/creatures/scorpion.ts)
# S09: broad low armored dome (~2.05 m wide x ~0.98 m deep), belly ~0.46 m, crest ~1.44 m.
HIP_HEIGHT_M = 0.82
FEMUR_LENGTH_M = 1.32
TIBIA_LENGTH_M = 1.72
TAIL_LENGTHS = [0.76, 0.80, 0.80, 0.76, 0.72, 0.56]
TAIL_RADII = [0.25, 0.225, 0.205, 0.188, 0.172, 0.235]
CLAW_UPPER_LEN = 0.90
CLAW_FOREARM_LEN = 0.98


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


def make_mesh_object(name, bm, collection, material=None, sharp_angle_deg=34.0):
    """Finalize bmesh with crisp armor-plate edge splits above sharp_angle_deg (preserves hard facets & ridges)."""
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

    if sharp_angle_deg is not None and sharp_angle_deg > 0.0:
        mod = obj.modifiers.new("ArmorEdges", "EDGE_SPLIT")
        mod.split_angle = math.radians(sharp_angle_deg)
        mod.use_edge_angle = True
        mod.use_edge_sharp = True
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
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
    keel_power=2.2,
    facet_power=1.0,
    flatten_bottom=0.0,
    top_arch=0.0,
    axis_hint=None,
    phase=0.0,
):
    """Build a sculpted organic or faceted armored lofted tube in Three.js coords -> Blender Z-up."""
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
            # Superellipse faceting when facet_power < 1.0 (boxier/armored cross section)
            if facet_power != 1.0:
                ca_f = math.copysign(abs(ca) ** facet_power, ca)
                sa_f = math.copysign(abs(sa) ** facet_power, sa)
            else:
                ca_f, sa_f = ca, sa

            ridge = 1.0
            if keel_amp > 0.0:
                if keel_full_ring:
                    k = max(0.0, math.cos(a * keel_count)) ** keel_power
                    ridge += keel_amp * k
                elif sa > -0.25:
                    k = max(0.0, math.cos(a * keel_count)) ** keel_power
                    ridge += keel_amp * k * max(0.0, sa + 0.25)

            r_x = rx * ca_f * ridge
            r_y = ry * sa_f * ridge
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


def add_ellipsoid(bm, center_three, radii_three, u_segs=10, v_segs=7, rot_euler=(0.0, 0.0, 0.0)):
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


def add_tooth(bm, base_three, tip_three, base_r=0.048, segs=6):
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


def add_thick_plate_band(bm, z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift, thickness=0.075, arc_segs=18):
    """Build a solid, thick, overlapping armored dorsal tergite plate with crisp beveled rear rim & underside."""
    stations = [
        # (z, hw, y_crest, flare_out)
        (z_front, hw_front * 0.95, y_front - 0.02, 0.00),
        (z_front * 0.35 + z_back * 0.65, hw_front * 0.45 + hw_back * 0.55, y_front * 0.35 + y_back * 0.65 + rim_lift * 0.45, 0.02),
        (z_back + 0.04, hw_back * 1.03, y_back + rim_lift, 0.055),
        (z_back, hw_back * 1.01, y_back + rim_lift - 0.025, 0.035),
    ]
    top_rows = []
    bot_rows = []
    for zp, rx, yt, flare in stations:
        t_row = []
        b_row = []
        for k in range(arc_segs + 1):
            u = (k / arc_segs) * 2.0 - 1.0
            ang = u * (math.pi * 0.54)
            # Subtle median keel + broad lateral flank facets
            keel = 0.032 * max(0.0, 1.0 - abs(u) * 3.8)
            x = (rx + flare) * math.sin(ang)
            y_base = -0.06
            y_top = y_base + (yt - y_base) * (math.cos(ang * 0.88) ** 0.95) + keel
            t_row.append(bm.verts.new(three_to_blender((x, y_top, zp))))
            b_row.append(bm.verts.new(three_to_blender((x * 0.94, y_top - thickness, zp))))
        top_rows.append(t_row)
        bot_rows.append(b_row)

    # Top shell
    for ir in range(len(top_rows) - 1):
        for k in range(arc_segs):
            bm.faces.new((top_rows[ir][k], top_rows[ir][k + 1], top_rows[ir + 1][k + 1], top_rows[ir + 1][k]))
    # Crisp thick rear lip face (catches strong undercut shadow!)
    for k in range(arc_segs):
        bm.faces.new((top_rows[-1][k], top_rows[-1][k + 1], bot_rows[-1][k + 1], bot_rows[-1][k]))
    # Crisp thick front edge
    for k in range(arc_segs):
        bm.faces.new((bot_rows[0][k], bot_rows[0][k + 1], top_rows[0][k + 1], top_rows[0][k]))
    # Side skirt edges
    for ir in range(len(top_rows) - 1):
        bm.faces.new((bot_rows[ir][0], top_rows[ir][0], top_rows[ir + 1][0], bot_rows[ir + 1][0]))
        bm.faces.new((top_rows[ir][-1], bot_rows[ir][-1], bot_rows[ir + 1][-1], top_rows[ir + 1][-1]))


def build_carapace(col, mat):
    """Broad low armored scorpion dome (~2.05 m wide x ~0.96 m deep x ~3.0 m long, wider than deep).

    Matches S09:
      1. Broad low armored ventral core (belly at y_local=-0.36 => y_world=0.46 m, crest ~+0.60 => 1.42 m)
      2. Separate, angular trapezoidal prosoma head-shield in front carrying the median eye tubercle & overhanging brow lip
      3. Seven bold, thick, overlapping mesosoma back plates with crisp raised rear rims & deep dark undercuts
    """
    bm = bmesh.new()

    # 1. Recessed inner body core (sits slightly inside the overlapping dorsal plates so every plate rim casts a deep shadow)
    z_stations = [
        # (z, half_w, y_top, y_bot)
        (-1.44, 0.34,  0.34,  0.00),
        (-1.18, 0.60,  0.42, -0.14),
        (-0.82, 0.82,  0.48, -0.26),
        (-0.38, 0.95,  0.50, -0.34),
        ( 0.08, 0.97,  0.49, -0.36),
        ( 0.48, 0.90,  0.44, -0.34),
        ( 0.88, 0.74,  0.34, -0.28),
        ( 1.24, 0.56,  0.18, -0.20),
        ( 1.44, 0.36,  0.02, -0.12),
    ]
    radial_segs = 20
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
                x = hw * (abs(ca) ** 0.85) * (1.0 if ca >= 0 else -1.0)
                y = ymid + ry_top * (sa ** 0.75)
            else:
                x = hw * 0.88 * ca
                y = ymid - ry_bot * (abs(sa) ** 0.88)
            ring.append(bm.verts.new(three_to_blender((x, y, z))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    c_back = bm.verts.new(three_to_blender((0.0, 0.16, -1.48)))
    c_front = bm.verts.new(three_to_blender((0.0, -0.05, 1.46)))
    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((c_back, rings[0][sn], rings[0][s]))
        bm.faces.new((c_front, rings[-1][s], rings[-1][sn]))

    # 2. Separate, angular prosoma HEAD-SHIELD (cephalothorax carapace, z = +0.46 to +1.48)
    # Distinct faceted brow lip overhanging the thick jaws, separated by a crisp rear rim from tergite 1
    head_stations = [
        # (z, half_w, y_crest, y_edge)
        (0.46, 0.96, 0.57, 0.04),
        (0.76, 0.88, 0.55, 0.02),
        (1.08, 0.74, 0.45, -0.02),
        (1.34, 0.56, 0.28, -0.05),
        (1.48, 0.40, 0.14, -0.06),
    ]
    h_arc = 14
    ht_rows = []
    hb_rows = []
    for z, hw, yc, ye in head_stations:
        tr = []
        br = []
        for k in range(h_arc + 1):
            u = (k / h_arc) * 2.0 - 1.0
            ang = u * (math.pi * 0.52)
            x = hw * math.sin(ang)
            # Flattened trapezoidal armored head-shield with raised orbital brows & shallow median front notch
            dome = math.cos(ang * 0.90) ** 0.82
            y = ye + (yc - ye) * dome
            if z > 0.85:
                # Raised lateral ocular ridges framing the median groove
                if 0.28 <= abs(u) <= 0.65:
                    y += 0.045 * math.sin(((abs(u) - 0.28) / 0.37) * math.pi)
                elif abs(u) < 0.25:
                    y -= 0.04 * (1.0 - abs(u) / 0.25) * ((z - 0.85) / 0.63)
            # Slight upward flare at the very front brow lip over the jaws
            if z > 1.38:
                y += 0.03
            tr.append(bm.verts.new(three_to_blender((x, y, z))))
            br.append(bm.verts.new(three_to_blender((x * 0.95, y - 0.075, z))))
        ht_rows.append(tr)
        hb_rows.append(br)

    for ir in range(len(ht_rows) - 1):
        for k in range(h_arc):
            bm.faces.new((ht_rows[ir][k], ht_rows[ir][k + 1], ht_rows[ir + 1][k + 1], ht_rows[ir + 1][k]))
    # Thick overhanging front brow lip & rear head-shield seam
    for k in range(h_arc):
        bm.faces.new((ht_rows[-1][k], ht_rows[-1][k + 1], hb_rows[-1][k + 1], hb_rows[-1][k]))
        bm.faces.new((hb_rows[0][k], hb_rows[0][k + 1], ht_rows[0][k + 1], ht_rows[0][k]))
    for ir in range(len(ht_rows) - 1):
        bm.faces.new((hb_rows[ir][0], ht_rows[ir][0], ht_rows[ir + 1][0], hb_rows[ir + 1][0]))
        bm.faces.new((ht_rows[ir][-1], hb_rows[ir][-1], hb_rows[ir + 1][-1], ht_rows[ir + 1][-1]))

    # Sculpted median ocular tubercle carrying the eyes on the head-shield
    add_ellipsoid(bm, (0.0, 0.56, 0.88), (0.16, 0.08, 0.19), u_segs=10, v_segs=6)

    # 3. Seven thick, overlapping mesosoma back plates (tergites) stepping up behind the head-shield
    # so the overlapping armored bands read clearly from scorpion.test as well as 3/4!
    tergites = [
        # (z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift)
        ( 0.44,  0.14, 0.97, 1.03, 0.56, 0.61, 0.082),
        ( 0.16, -0.14, 1.02, 1.05, 0.61, 0.65, 0.086),
        (-0.12, -0.40, 1.03, 1.02, 0.64, 0.66, 0.086),
        (-0.38, -0.66, 0.99, 0.94, 0.64, 0.63, 0.080),
        (-0.64, -0.90, 0.90, 0.82, 0.60, 0.57, 0.072),
        (-0.88, -1.12, 0.78, 0.67, 0.54, 0.50, 0.064),
        (-1.10, -1.34, 0.63, 0.48, 0.47, 0.42, 0.056),
    ]
    for zf, zb, hwf, hwb, yf, yb, lift in tergites:
        add_thick_plate_band(bm, zf, zb, hwf, hwb, yf, yb, lift, thickness=0.085, arc_segs=20)

    return make_mesh_object("scorpion_carapace", bm, col, mat, sharp_angle_deg=36.0)


def build_eyes(col, mat):
    """Median eye pair on the head-shield tubercle + lateral ocelli clusters."""
    bm = bmesh.new()
    for sx in (-1.0, 1.0):
        add_ellipsoid(bm, (sx * 0.072, 0.60, 0.88), (0.044, 0.036, 0.044), u_segs=10, v_segs=7)
        for j in range(3):
            add_ellipsoid(
                bm,
                (sx * (0.48 + j * 0.03), 0.18 - j * 0.02, 1.32 + j * 0.035),
                (0.022, 0.020, 0.022),
                u_segs=7,
                v_segs=5,
            )
    return make_mesh_object("scorpion_eyes", bm, col, mat, sharp_angle_deg=60.0)


def build_chelicera(col, mat, side, side_sign):
    """Thick, armored paired jaws tucked squarely under the front lip of the head-shield (S09)."""
    bm = bmesh.new()
    s = side_sign
    # Stout armored basal jaw block + thick curved upper/lower toothed pincer jaws
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, -0.04),
            (s * 0.03, -0.02, 0.09),
            (s * 0.02, -0.05, 0.22),
            (-s * 0.05, -0.07, 0.32),
        ],
        radii=[(0.125, 0.105), (0.135, 0.115), (0.105, 0.088), (0.032, 0.028)],
        radial_segs=8,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        facet_power=0.82,
        axis_hint=(0.0, 1.0, 0.0),
    )
    # Lower opposing jaw pincer
    add_lofted_tube(
        bm,
        centers=[
            (s * 0.04, -0.06, 0.12),
            (s * 0.08, -0.09, 0.23),
            (s * 0.01, -0.10, 0.31),
        ],
        radii=[(0.078, 0.065), (0.060, 0.052), (0.024, 0.022)],
        radial_segs=8,
        facet_power=0.82,
        axis_hint=(0.0, 1.0, 0.0),
    )
    add_tooth(bm, (-s * 0.01, -0.05, 0.22), (-s * 0.08, -0.06, 0.26), base_r=0.034, segs=5)
    return make_mesh_object(f"scorpion_chelicera_jaw_{side}", bm, col, mat, sharp_angle_deg=32.0)


def build_tail_segment(col, mat, idx, length, radius):
    """Angular, heavily armored, keeled metasoma segment along +Y (S09: 5 distinct angular armored blocks)."""
    bm = bmesh.new()
    rx = radius * 1.10
    rz = radius * 1.24
    # Sharp armored block with pinched articular neck at base, broad faceted body, and flared distal collar!
    centers = [
        (0.0, -0.02, 0.0),
        (0.0, length * 0.10, 0.0),
        (0.0, length * 0.24, 0.018),
        (0.0, length * 0.68, 0.024),
        (0.0, length * 0.88, 0.016),
        (0.0, length * 0.96, 0.006),
        (0.0, length + 0.02, 0.0),
    ]
    radii = [
        (rx * 0.62, rz * 0.62),
        (rx * 0.68, rz * 0.68),
        (rx * 1.04, rz * 1.06),
        (rx * 1.12, rz * 1.14),
        (rx * 1.20, rz * 1.22),  # flared armored distal rim
        (rx * 0.82, rz * 0.82),
        (rx * 0.60, rz * 0.60),
    ]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=12,
        keel_amp=0.22,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.6,
        facet_power=0.78,
        axis_hint=(0.0, 0.0, 1.0),
        phase=math.pi / 4.0,
    )
    # Pair of dorsal rear armor spurs on the distal collar
    for sx in (-1.0, 1.0):
        add_tooth(
            bm,
            (sx * rx * 0.72, length * 0.78, -rz * 0.55),
            (sx * rx * 0.88, length * 0.98, -rz * 0.95),
            base_r=rx * 0.26,
            segs=5,
        )
    return make_mesh_object(f"scorpion_tail_mesh_{idx}", bm, col, mat, sharp_angle_deg=30.0)


def build_telson(col, mat, length, radius):
    """Heavy sculpted teardrop venom bulb + long sweeping curved aculeus stinger hooking forward & down."""
    bm = bmesh.new()
    ves_centers = [
        (0.0, -0.02, 0.00),
        (0.0, length * 0.18, 0.03),
        (0.0, length * 0.48, 0.07),
        (0.0, length * 0.78, 0.12),
        (0.0, length * 1.02, 0.16),
        (0.0, length * 1.18, 0.21),
    ]
    ves_radii = [
        (radius * 0.56, radius * 0.56),
        (radius * 0.98, radius * 1.08),
        (radius * 1.22, radius * 1.36),
        (radius * 1.08, radius * 1.22),
        (radius * 0.68, radius * 0.74),
        (radius * 0.30, radius * 0.32),
    ]
    add_lofted_tube(
        bm,
        centers=ves_centers,
        radii=ves_radii,
        radial_segs=18,
        keel_amp=0.06,
        keel_count=4.0,
        keel_full_ring=True,
        axis_hint=(0.0, 0.0, 1.0),
    )

    # Long, dramatic curved needle stinger hooking forward & down
    sting_centers = [
        (0.0, length * 1.14, 0.20),
        (0.0, length * 1.38, 0.32),
        (0.0, length * 1.58, 0.48),
        (0.0, length * 1.72, 0.68),
        (0.0, length * 1.76, 0.90),
        (0.0, length * 1.68, 1.10),
        (0.0, length * 1.54, 1.24),
    ]
    sting_radii = [
        (radius * 0.29, radius * 0.31),
        (radius * 0.23, radius * 0.25),
        (radius * 0.18, radius * 0.19),
        (radius * 0.13, radius * 0.14),
        (radius * 0.09, radius * 0.095),
        (radius * 0.05, radius * 0.052),
        (0.014, 0.014),
    ]
    add_lofted_tube(
        bm,
        centers=sting_centers,
        radii=sting_radii,
        radial_segs=12,
        axis_hint=(1.0, 0.0, 0.0),
    )
    return make_mesh_object("scorpion_telson_mesh", bm, col, mat, sharp_angle_deg=42.0)


def build_claw_upper(col, mat, side, side_sign):
    """Armored, hard-edged pedipalp femur (upper arm) with faceted keels & angular elbow guard."""
    bm = bmesh.new()
    L = CLAW_UPPER_LEN
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (s * L * 0.12, 0.02, 0.02),
            (s * L * 0.45, 0.05, 0.05),
            (s * L * 0.84, 0.04, 0.03),
            (s * L, 0.0, 0.0),
        ],
        radii=[
            (0.17, 0.16),
            (0.23, 0.21),
            (0.25, 0.23),
            (0.27, 0.24),  # flared hard-edged elbow armor collar
            (0.21, 0.19),
        ],
        radial_segs=14,
        keel_amp=0.20,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=3.0,
        facet_power=0.84,
        phase=math.pi / 4.0,
    )
    # Hard-edged armored elbow guard spur projecting outward
    add_tooth(bm, (s * L * 0.78, 0.04, -0.10), (s * L * 1.12, 0.06, -0.24), base_r=0.14, segs=6)
    add_ellipsoid(bm, (s * L, 0.0, 0.0), (0.21, 0.20, 0.21), u_segs=10, v_segs=7)
    return make_mesh_object(f"scorpion_claw_upper_mesh_{side}", bm, col, mat, sharp_angle_deg=36.0)


def build_claw_forearm(col, mat, side, side_sign):
    """Armored, hard-edged pedipalp patella (forearm) with crisp elbow ridge & faceted armor plates."""
    bm = bmesh.new()
    L = CLAW_FOREARM_LEN
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (s * L * 0.14, 0.03, 0.05),
            (s * L * 0.50, 0.06, 0.10),
            (s * L * 0.84, 0.05, 0.07),
            (s * L, 0.0, 0.0),
        ],
        radii=[
            (0.20, 0.19),
            (0.29, 0.26),  # wide angular elbow armor shoulder
            (0.32, 0.29),
            (0.30, 0.27),
            (0.23, 0.22),
        ],
        radial_segs=14,
        keel_amp=0.22,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=3.0,
        facet_power=0.84,
        phase=math.pi / 4.0,
    )
    # Hard anterior elbow armor boss
    add_tooth(bm, (s * L * 0.18, 0.04, 0.18), (s * L * 0.36, 0.07, 0.36), base_r=0.13, segs=6)
    return make_mesh_object(f"scorpion_claw_forearm_mesh_{side}", bm, col, mat, sharp_angle_deg=36.0)


def build_claw_palm(col, mat, side, side_sign):
    """Massive FACETED, RIDGED armored palm (manus) + thick curved faceted upper fixed finger (S09 & T-G)."""
    bm = bmesh.new()
    s = side_sign

    # 1. Massive sculpted, strongly ridged armored palm (~0.90 m wide x ~0.86 m deep x ~1.06 m long)
    # Smooth sculpted lobes broken by 5 sharp longitudinal armor keels (never low-poly octagonal, never smooth egg!)
    palm_centers = [
        (s * -0.02, 0.00,  0.00),
        (s *  0.14, 0.02,  0.04),
        (s *  0.40, 0.05,  0.08),
        (s *  0.68, 0.05,  0.09),
        (s *  0.90, 0.02,  0.07),
        (s *  1.05, 0.00,  0.04),
    ]
    palm_radii = [
        (0.24, 0.23),
        (0.41, 0.38),
        (0.47, 0.44),
        (0.46, 0.43),
        (0.38, 0.36),
        (0.24, 0.22),
    ]
    add_lofted_tube(
        bm,
        centers=palm_centers,
        radii=palm_radii,
        radial_segs=22,
        keel_amp=0.15,
        keel_count=5.0,
        keel_full_ring=True,
        keel_power=3.6,
        facet_power=0.88,
        phase=math.pi / 10.0,
    )

    # Raised armored wrist ridge & finger-base knuckle collar
    add_ellipsoid(bm, (s * 0.86, 0.14, 0.08), (0.18, 0.16, 0.17), u_segs=10, v_segs=7)

    # 2. Thick, armored, ridged curved upper fixed finger (~0.95 m long)
    fixed_centers = [
        (s * 0.88,  0.14,  0.06),
        (s * 1.14,  0.22,  0.10),
        (s * 1.40,  0.24,  0.16),
        (s * 1.64,  0.18,  0.22),
        (s * 1.82,  0.08,  0.26),
        (s * 1.94, -0.02,  0.29),
    ]
    fixed_radii = [
        (0.195, 0.175),
        (0.175, 0.155),
        (0.148, 0.132),
        (0.115, 0.102),
        (0.080, 0.074),
        (0.036, 0.034),
    ]
    add_lofted_tube(
        bm,
        centers=fixed_centers,
        radii=fixed_radii,
        radial_segs=14,
        keel_amp=0.13,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=3.0,
        facet_power=0.88,
    )

    # Coarse armored inner grasping teeth along the lower biting edge
    for k in range(5):
        u = 0.22 + k * 0.15
        px = s * (1.00 + u * 0.84)
        py = 0.18 - u * 0.12
        pz = 0.08 + u * 0.18
        add_tooth(
            bm,
            (px, py - 0.04, pz),
            (px + s * 0.01, py - 0.15 + k * 0.008, pz + 0.02),
            base_r=0.050 - k * 0.005,
            segs=6,
        )

    return make_mesh_object(f"scorpion_claw_palm_mesh_{side}", bm, col, mat, sharp_angle_deg=38.0)


def build_claw_movable(col, mat, side, side_sign):
    """Thick, armored, ridged curved lower movable finger (~0.92 m long)."""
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
        (0.175, 0.165),
        (0.160, 0.145),
        (0.138, 0.122),
        (0.108, 0.096),
        (0.075, 0.068),
        (0.034, 0.032),
    ]
    add_lofted_tube(
        bm,
        centers=mov_centers,
        radii=mov_radii,
        radial_segs=14,
        keel_amp=0.12,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=3.0,
        facet_power=0.88,
    )
    for k in range(4):
        u = 0.22 + k * 0.18
        px = s * (0.12 + u * 0.84)
        py = -0.06 + u * 0.14
        pz = 0.04 + u * 0.19
        add_tooth(
            bm,
            (px, py + 0.03, pz),
            (px + s * 0.01, py + 0.14 - k * 0.008, pz + 0.02),
            base_r=0.046 - k * 0.004,
            segs=6,
        )
    return make_mesh_object(f"scorpion_claw_movable_mesh_{side}", bm, col, mat, sharp_angle_deg=38.0)


def build_leg_femur(col, mat):
    """Stout armored leg femur (~half arm thickness at thigh: r=0.145 m, tapering in clear knuckled segments)."""
    bm = bmesh.new()
    L = FEMUR_LENGTH_M
    # 1. Trochanter / hip armored knuckle segment (0..22% of L)
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.10, 0.02, 0.0),
            (L * 0.22, 0.025, 0.0),
        ],
        radii=[
            (0.125, 0.115),
            (0.155, 0.142),
            (0.130, 0.118),
        ],
        radial_segs=8,
        keel_amp=0.18,
        keel_count=4.0,
        keel_full_ring=True,
        facet_power=0.80,
    )
    # 2. Main stout faceted thigh/femur segment (20%..94% of L) with dorsal armor crest
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.18, 0.02, 0.0),
            (L * 0.34, 0.05, 0.0),
            (L * 0.64, 0.055, 0.0),
            (L * 0.88, 0.03, 0.0),
            (L * 0.98, 0.0, 0.0),
        ],
        radii=[
            (0.118, 0.110),
            (0.148, 0.136),
            (0.136, 0.124),
            (0.118, 0.108),
            (0.098, 0.092),
        ],
        radial_segs=8,
        keel_amp=0.20,
        keel_count=4.0,
        keel_full_ring=True,
        facet_power=0.78,
    )
    # 3. Bold armored patella KNEE KNUCKLE standing proud at the joint
    add_ellipsoid(bm, (L, 0.025, 0.0), (0.132, 0.122, 0.118), u_segs=8, v_segs=6)
    add_tooth(bm, (L * 0.90, 0.06, 0.0), (L * 1.06, 0.14, 0.0), base_r=0.062, segs=5)
    return make_mesh_object("scorpion_leg_femur_mesh", bm, col, mat, sharp_angle_deg=28.0)


def build_leg_tibia(col, mat):
    """Stout segmented armored lower leg: curved tibia + bold mid-shin knuckle + basitarsus + tarsus + twin foot claws."""
    bm = bmesh.new()
    L = TIBIA_LENGTH_M
    # 1. Upper armored tibia segment (0..52% of L) bowing outward into a strong armored shin knuckle
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.16, 0.065, 0.0),
            (L * 0.36, 0.095, 0.0),
            (L * 0.52, 0.070, 0.0),
        ],
        radii=[
            (0.118, 0.110),
            (0.128, 0.118),
            (0.110, 0.102),
            (0.092, 0.086),
        ],
        radial_segs=10,
        keel_amp=0.16,
        keel_count=4.0,
        keel_full_ring=True,
        facet_power=0.84,
    )
    # Mid-shin armored knuckle joint
    add_ellipsoid(bm, (L * 0.52, 0.072, 0.0), (0.104, 0.098, 0.096), u_segs=8, v_segs=6)

    # 2. Lower basitarsus + tarsus foot segment (50%..98% of L) angling back down cleanly to the planted foot
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.50, 0.070, 0.0),
            (L * 0.68, 0.032, 0.0),
            (L * 0.84, -0.005, 0.0),
            (L * 0.94, -0.014, 0.0),
            (L, 0.0, 0.0),
        ],
        radii=[
            (0.088, 0.082),
            (0.082, 0.076),
            (0.068, 0.064),
            (0.052, 0.048),
            (0.034, 0.032),
        ],
        radial_segs=10,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        facet_power=0.84,
    )
    # Ankle knuckle & sturdy twin curved foot claws planting on the floor
    add_ellipsoid(bm, (L * 0.84, -0.004, 0.0), (0.074, 0.068, 0.068), u_segs=8, v_segs=6)
    for sz in (-1.0, 1.0):
        add_tooth(bm, (L * 0.91, -0.010, sz * 0.025), (L * 1.04, -0.044, sz * 0.078), base_r=0.030, segs=6)
    return make_mesh_object("scorpion_leg_tibia_mesh", bm, col, mat, sharp_angle_deg=34.0)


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

    root = bpy.data.objects.new("preview_root", None)
    col_preview.objects.link(root)
    root.rotation_euler = Euler((math.pi * 0.5, 0.0, 0.0), "XYZ")

    body = make_empty("preview_body", root, (0.0, HIP_HEIGHT_M, 0.0), (0.0, 0.0, 0.0))

    def attach_mesh(part_name, inst_name, parent_obj):
        o = clone_part(part_name, inst_name, parent_obj)
        o.rotation_euler = Euler((-math.pi * 0.5, 0.0, 0.0), "XYZ")
        return o

    attach_mesh("scorpion_carapace", "p_carapace", body)
    attach_mesh("scorpion_eyes", "p_eyes", body)

    # Thick paired jaws tucked squarely under the front lip of the head-shield
    for side, s in (("L", -1.0), ("R", 1.0)):
        cg = make_empty(f"p_chel_{side}", body, (s * 0.20, -0.08, 1.32), (0.05, s * 0.06, 0.0))
        attach_mesh(f"scorpion_chelicera_jaw_{side}", f"p_chel_mesh_{side}", cg)

    # Tail: 5 angular armored segments climbing high behind the body in an OPEN C-ARC visible from scorpion.test!
    # Sweeps out right (+X) as it climbs high in the frame, then arches back across the centerline
    # so the teardrop venom bulb & long curved sting hang cleanly in open air hooking forward and down over the back.
    tail_curl = 0.96
    tail_weights = [-0.26, 0.16, 0.50, 0.66, 0.72, 0.58]
    tail_yaws =    [ 0.28, 0.06, -0.14, -0.22, -0.22, -0.14]
    tail_rolls =   [-0.30, -0.14, 0.24, 0.36, 0.30, 0.14]
    parent_tail = body
    for i, seg_len in enumerate(TAIL_LENGTHS):
        loc = (0.0, 0.28, -1.36) if i == 0 else (0.0, TAIL_LENGTHS[i - 1], 0.0)
        pitch = tail_curl * tail_weights[i]
        tg = make_empty(f"p_tail_{i}", parent_tail, loc, (pitch, tail_yaws[i], tail_rolls[i]), order="YXZ")
        mesh_name = f"scorpion_tail_mesh_{i}" if i < 5 else "scorpion_telson_mesh"
        attach_mesh(mesh_name, f"p_tail_m_{i}", tg)
        parent_tail = tg

    # Claws: TWO distinct hard-edged armored arm segments (elbows out), massive ridged palms carried forward & wide
    # Lifted slightly so the open pincers ride cleanly ABOVE the flanking 0.70 m plinths (matching S09)
    for side, s in (("L", -1.0), ("R", 1.0)):
        sh = make_empty(f"p_sh_{side}", body, (s * 0.72, 0.08, 0.90), (0.0, s * 0.36, s * 0.24))
        attach_mesh(f"scorpion_claw_upper_mesh_{side}", f"p_up_{side}", sh)
        fo = make_empty(f"p_fo_{side}", sh, (s * CLAW_UPPER_LEN, 0.0, 0.0), (0.0, -s * 1.28, s * 0.15))
        attach_mesh(f"scorpion_claw_forearm_mesh_{side}", f"p_fo_m_{side}", fo)
        pa = make_empty(f"p_pa_{side}", fo, (s * CLAW_FOREARM_LEN, 0.0, 0.0), (0.08, -s * 0.14, -s * 0.16))
        attach_mesh(f"scorpion_claw_palm_mesh_{side}", f"p_pa_m_{side}", pa)
        mv = make_empty(f"p_mv_{side}", pa, (s * 0.82, -0.14, 0.06), (0.0, 0.0, -s * 0.40))
        attach_mesh(f"scorpion_claw_movable_mesh_{side}", f"p_mv_m_{side}", mv)

    # Legs: 8 stout armored segmented legs with knuckled knees standing ABOVE the body's sides & wide planted feet
    hip_z = [0.50, 0.04, -0.42, -0.88]
    rest_foot_z = [1.22, 0.36, -0.52, -1.42]
    rest_foot_x = [2.16, 2.58, 2.66, 2.34]
    L1, L2 = FEMUR_LENGTH_M, TIBIA_LENGTH_M
    for side, s in (("L", -1.0), ("R", 1.0)):
        for i in range(4):
            hx, hy, hz = s * 0.82, -0.06, hip_z[i]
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

    for sx in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * 3.45, -2.2, 0.35))
        pl = bpy.context.active_object
        pl.scale = (1.60, 1.20, 0.70)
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

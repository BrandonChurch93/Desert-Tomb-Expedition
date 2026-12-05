"""Build the Hero Giant Scorpion canonical parts (Round 4 Clay Pass 3 — smooth organic chitin, hard plate rims only).

Usage:
    blender --background --python pipeline/blender/scorpion/build_scorpion.py [-- --clay-only --hi-res --take r4_c6]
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
TAKE_TAG = "r4_c6"
if "--take" in argv:
    idx = argv.index("--take")
    if idx + 1 < len(argv):
        TAKE_TAG = argv[idx + 1]

# Synchronized rig dimensions (MUST match src/creatures/scorpion.ts)
HIP_HEIGHT_M = 0.56
BODY_PITCH_RAD = 0.16
FEMUR_LENGTH_M = 1.68
TIBIA_LENGTH_M = 2.24
TAIL_LENGTHS = [0.76, 0.80, 0.84, 0.82, 0.78, 0.56]
TAIL_RADII = [0.28, 0.255, 0.235, 0.215, 0.195, 0.245]
CLAW_UPPER_LEN = 0.88
CLAW_FOREARM_LEN = 0.94

# Exact world/layout.json Area 7 flanking plinths relative to SCORPION_FIGHT_POS [0, -3.5, -98.8]:
# Plinth, left/right 7: centre [±3.45, -3.15, -96.4], size [1.6, 0.7, 1.2] => local (x=±3.45, y=0..0.70, z=+1.80..+3.00)
# Plinth, left/right 8: centre [±3.45, -3.15, -99.9], size [1.6, 0.7, 1.2] => local (x=±3.45, y=0..0.70, z=-1.70..-0.50)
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
    """Finalize bmesh with smooth organic shading; split ONLY explicitly marked hard plate-rim edges when requested."""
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
    radial_segs=20,
    cap_start=True,
    cap_end=True,
    keel_amp=0.0,
    keel_count=4.0,
    keel_full_ring=False,
    keel_power=2.0,
    flatten_bottom=0.0,
    top_arch=0.0,
    axis_hint=None,
    phase=0.0,
    mark_keel_sharp=False,
    dorsal_ridge_amp=0.0,
):
    """Build an organic armoured lofted tube with optional mesh-level keels & crisp keel crests."""
    n = len(centers)
    pts = [Vector(c) for c in centers]
    rings = []
    keel_vals = []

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
        kv_ring = []
        for s in range(radial_segs):
            a = (s / radial_segs) * math.tau + phase
            ca = math.cos(a)
            sa = math.sin(a)
            ridge = 1.0
            k_peak = 0.0
            if keel_amp > 0.0:
                if keel_full_ring:
                    k = max(0.0, math.cos(a * keel_count)) ** keel_power
                    ridge += keel_amp * k
                    k_peak = k
                elif sa > -0.25:
                    k = max(0.0, math.cos(a * keel_count)) ** keel_power
                    ridge += keel_amp * k * max(0.0, sa + 0.25)
                    k_peak = k * max(0.0, sa + 0.25)

            r_x = rx * ca * ridge
            r_y = ry * sa * ridge
            if sa < 0.0 and flatten_bottom > 0.0:
                r_y *= (1.0 - flatten_bottom)
            if sa > 0.0 and top_arch > 0.0:
                r_y += top_arch * (sa ** 2)
            if dorsal_ridge_amp > 0.0 and sa > 0.0:
                # Sharp dorsal crest ridge along top of palm/arm (sa near 1.0)
                d_crest = math.exp(-((ca) * 4.5) ** 2) * (sa ** 1.5)
                r_y += dorsal_ridge_amp * d_crest
                k_peak = max(k_peak, d_crest)
            p_three = pts[i] + right * r_x + up * r_y
            ring.append(bm.verts.new(three_to_blender(p_three)))
            kv_ring.append(k_peak)
        rings.append(ring)
        keel_vals.append(kv_ring)

    # Identify crest ring indices (local maxima of keel_vals[mid]) for sharp keel edges
    sharp_s = set()
    if mark_keel_sharp and len(keel_vals) > 0:
        kv = keel_vals[len(keel_vals) // 2]
        for s in range(radial_segs):
            prev_v = kv[(s - 1) % radial_segs]
            next_v = kv[(s + 1) % radial_segs]
            if kv[s] > 0.55 and kv[s] >= prev_v and kv[s] >= next_v:
                sharp_s.add(s)

    for i in range(n - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            try:
                bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            except ValueError:
                pass

    if sharp_s:
        bm.edges.ensure_lookup_table()
        for i in range(n - 1):
            for s in sharp_s:
                e = bm.edges.get((rings[i][s], rings[i + 1][s]))
                if e is not None:
                    e.smooth = False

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


def add_claw_tip(bm, base_three, tip_three, base_r=0.026, segs=8):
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


def add_overlapping_plate(bm, z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift, thickness=0.095, arc_segs=26):
    """Build a smoothly arched dorsal tergite plate with crisp front/rear stepped rims & ridges (T-G & S09)."""
    stations = [
        (z_front, hw_front * 0.96, y_front - 0.055, 0.00),
        (z_front - 0.035, hw_front * 1.00, y_front + 0.025, 0.038),
        (z_front * 0.28 + z_back * 0.72, hw_front * 0.28 + hw_back * 0.72, y_back + rim_lift * 1.05, 0.058),
        (z_back, hw_back * 1.02, y_back + rim_lift * 0.72, 0.042),
    ]
    top_rows = []
    bot_rows = []
    for st_idx, (zp, rx, yt, flare) in enumerate(stations):
        t_row = []
        b_row = []
        ridge_w = 1.0 if st_idx in (1, 2) else 0.55
        for k in range(arc_segs + 1):
            u = (k / arc_segs) * 2.0 - 1.0
            ang = u * (math.pi * 0.54)
            # Bold organic dorsal median ridge + paired lateral keels (like T-G & S09)
            median_ridge = 0.048 * ridge_w * math.exp(-(u * 4.8) ** 2)
            lat_ridge = 0.030 * ridge_w * math.exp(-((abs(u) - 0.44) * 5.8) ** 2)
            x = (rx + flare) * math.sin(ang)
            y_base = -0.05
            y_top = y_base + (yt - y_base) * (math.cos(ang * 0.86) ** 0.90) + median_ridge + lat_ridge
            t_row.append(bm.verts.new(three_to_blender((x, y_top, zp))))
            b_row.append(bm.verts.new(three_to_blender((x * 0.94, y_top - thickness, zp))))
        top_rows.append(t_row)
        bot_rows.append(b_row)

    for ir in range(len(top_rows) - 1):
        for k in range(arc_segs):
            bm.faces.new((top_rows[ir][k], top_rows[ir][k + 1], top_rows[ir + 1][k + 1], top_rows[ir + 1][k]))
    # Crisp hard edges ONLY at the plate's stepped front and rear rims!
    for k in range(arc_segs):
        bm.faces.new((top_rows[-1][k], top_rows[-1][k + 1], bot_rows[-1][k + 1], bot_rows[-1][k]))
        bm.faces.new((bot_rows[0][k], bot_rows[0][k + 1], top_rows[0][k + 1], top_rows[0][k]))
        for edge_pair in (
            (top_rows[0][k], top_rows[0][k + 1]),
            (top_rows[1][k], top_rows[1][k + 1]),
            (top_rows[2][k], top_rows[2][k + 1]),
            (top_rows[-1][k], top_rows[-1][k + 1]),
        ):
            e_rim = bm.edges.get(edge_pair)
            if e_rim is not None:
                e_rim.smooth = False
    for ir in range(len(top_rows) - 1):
        bm.faces.new((bot_rows[ir][0], top_rows[ir][0], top_rows[ir + 1][0], bot_rows[ir + 1][0]))
        bm.faces.new((top_rows[ir][-1], bot_rows[ir][-1], bot_rows[ir + 1][-1], top_rows[ir + 1][-1]))


def build_carapace(col, mat):
    """Long broad armored scorpion back of overlapping ridged plates (T-G & S09).

    Smoothly shaded carapace domes with hard edges ONLY at the overlapping plates' rear rims
    and the overhanging head-shield front lip. Zero stuck-on button on top.
    """
    bm = bmesh.new()

    # 1. Recessed organic ventral/inner body core (~3.05 m long, ~1.98 m wide, broad front)
    z_stations = [
        (-1.46, 0.36,  0.34,  0.00),
        (-1.18, 0.62,  0.42, -0.14),
        (-0.82, 0.84,  0.50, -0.26),
        (-0.36, 0.94,  0.50, -0.34),
        ( 0.12, 0.94,  0.40, -0.36),
        ( 0.56, 0.90,  0.30, -0.34),
        ( 0.98, 0.82,  0.24, -0.28),
        ( 1.32, 0.66,  0.14, -0.20),
        ( 1.50, 0.46,  0.03, -0.12),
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
                x = hw * (abs(ca) ** 0.86) * (1.0 if ca >= 0 else -1.0)
                y = ymid + ry_top * (sa ** 0.78)
            else:
                x = hw * 0.90 * ca
                y = ymid - ry_bot * (abs(sa) ** 0.90)
            ring.append(bm.verts.new(three_to_blender((x, y, z))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(radial_segs):
            sn = (s + 1) % radial_segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    c_back = bm.verts.new(three_to_blender((0.0, 0.18, -1.50)))
    c_front = bm.verts.new(three_to_blender((0.0, -0.04, 1.52)))
    for s in range(radial_segs):
        sn = (s + 1) % radial_segs
        bm.faces.new((c_back, rings[0][sn], rings[0][s]))
        bm.faces.new((c_front, rings[-1][s], rings[-1][sn]))

    # 2. Broad, low, organic prosoma HEAD-SHIELD (z = +0.46 to +1.50) — low enough that all 7 ridged back plates behind it show clearly!
    head_stations = [
        (0.46, 0.98, 0.40, 0.00),
        (0.76, 0.94, 0.38, -0.02),
        (1.06, 0.86, 0.32, -0.04),
        (1.32, 0.72, 0.21, -0.06),
        (1.50, 0.54, 0.10, -0.07),
    ]
    h_arc = 22
    ht_rows = []
    hb_rows = []
    for z, hw, yc, ye in head_stations:
        tr = []
        br = []
        for k in range(h_arc + 1):
            u = (k / h_arc) * 2.0 - 1.0
            ang = u * (math.pi * 0.52)
            x = hw * math.sin(ang)
            dome = math.cos(ang * 0.88) ** 0.82
            y = ye + (yc - ye) * dome
            # T-G's paired smooth longitudinal brow ridges flanking a subtle median groove
            if z > 0.60:
                t_fwd = min(1.0, (z - 0.60) / 0.85)
                y += 0.036 * t_fwd * math.exp(-((abs(u) - 0.24) * 5.5) ** 2)
                y -= 0.042 * t_fwd * math.exp(-(u * 6.0) ** 2)
            tr.append(bm.verts.new(three_to_blender((x, y, z))))
            br.append(bm.verts.new(three_to_blender((x * 0.95, y - 0.07, z))))
        ht_rows.append(tr)
        hb_rows.append(br)

    for ir in range(len(ht_rows) - 1):
        for k in range(h_arc):
            bm.faces.new((ht_rows[ir][k], ht_rows[ir][k + 1], ht_rows[ir + 1][k + 1], ht_rows[ir + 1][k]))
    for k in range(h_arc):
        bm.faces.new((ht_rows[-1][k], ht_rows[-1][k + 1], hb_rows[-1][k + 1], hb_rows[-1][k]))
        bm.faces.new((hb_rows[0][k], hb_rows[0][k + 1], ht_rows[0][k + 1], ht_rows[0][k]))
        # Crisp hard edge ONLY on the front brow lip and rear head-shield rim
        e_front = bm.edges.get((ht_rows[-1][k], ht_rows[-1][k + 1]))
        if e_front is not None:
            e_front.smooth = False
        e_rear = bm.edges.get((ht_rows[0][k], ht_rows[0][k + 1]))
        if e_rear is not None:
            e_rear.smooth = False
    for ir in range(len(ht_rows) - 1):
        bm.faces.new((hb_rows[ir][0], ht_rows[ir][0], ht_rows[ir + 1][0], hb_rows[ir + 1][0]))
        bm.faces.new((ht_rows[ir][-1], hb_rows[ir][-1], hb_rows[ir + 1][-1], ht_rows[ir + 1][-1]))

    # 3. Seven overlapping ridged mesosoma back plates rising steadily behind the low head-shield
    # so EVERY plate's raised transverse ridge & dark inter-plate groove reads clearly in scorpion.test (T-G & S09)!
    tergites = [
        # (z_front, z_back, hw_front, hw_back, y_front, y_back, rim_lift)
        ( 0.44,  0.18, 0.98, 1.02, 0.44, 0.47, 0.065),
        ( 0.16, -0.10, 1.02, 1.04, 0.55, 0.58, 0.070),
        (-0.12, -0.38, 1.03, 1.02, 0.65, 0.68, 0.072),
        (-0.40, -0.66, 0.99, 0.94, 0.74, 0.76, 0.072),
        (-0.68, -0.94, 0.90, 0.82, 0.80, 0.78, 0.068),
        (-0.96, -1.20, 0.78, 0.66, 0.78, 0.72, 0.060),
        (-1.22, -1.44, 0.62, 0.46, 0.68, 0.58, 0.052),
    ]
    for zf, zb, hwf, hwb, yf, yb, lift in tergites:
        add_overlapping_plate(bm, zf, zb, hwf, hwb, yf, yb, lift, thickness=0.095, arc_segs=26)

    return make_mesh_object("scorpion_carapace", bm, col, mat, split_marked_sharp=True)


def build_eyes(col, mat):
    """Flush glossy median eye pair nestled inside the head-shield dorsal groove + lateral ocelli (T-G)."""
    bm = bmesh.new()
    for sx in (-1.0, 1.0):
        # Flush tiny dark ocelli beads on the prosoma ridge (NO protruding button!)
        add_ellipsoid(bm, (sx * 0.068, 0.37, 0.84), (0.030, 0.022, 0.032), u_segs=10, v_segs=7)
        for j in range(3):
            add_ellipsoid(
                bm,
                (sx * (0.54 + j * 0.03), 0.14 - j * 0.02, 1.34 + j * 0.035),
                (0.020, 0.018, 0.020),
                u_segs=7,
                v_segs=5,
            )
    return make_mesh_object("scorpion_eyes", bm, col, mat)


def build_chelicera(col, mat, side, side_sign):
    """Rounded, stout segmented mouthparts projecting forward under the broad front brow (T-G)."""
    bm = bmesh.new()
    s = side_sign
    # Rounded basal chelicera palm + curved smooth opposing fingers projecting boldly forward
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, -0.05),
            (s * 0.05, -0.01, 0.14),
            (s * 0.04, -0.04, 0.34),
            (-s * 0.05, -0.07, 0.48),
        ],
        radii=[(0.15, 0.13), (0.165, 0.14), (0.12, 0.105), (0.036, 0.030)],
        radial_segs=14,
        axis_hint=(0.0, 1.0, 0.0),
    )
    add_lofted_tube(
        bm,
        centers=[
            (s * 0.05, -0.05, 0.18),
            (s * 0.09, -0.09, 0.34),
            (s * 0.00, -0.10, 0.46),
        ],
        radii=[(0.092, 0.078), (0.070, 0.060), (0.028, 0.024)],
        radial_segs=12,
        axis_hint=(0.0, 1.0, 0.0),
    )
    return make_mesh_object(f"scorpion_chelicera_jaw_{side}", bm, col, mat)


def build_tail_segment(col, mat, idx, length, radius):
    """Thick armoured metasoma segment with 6 pronounced mesh ridges (carinae) & pinched narrow joint collars (S09 & T-G)."""
    bm = bmesh.new()
    rx = radius * 1.08
    rz = radius * 1.16
    centers = [
        (0.0, -0.02, 0.0),
        (0.0, length * 0.09, 0.005),
        (0.0, length * 0.24, 0.018),
        (0.0, length * 0.62, 0.022),
        (0.0, length * 0.84, 0.016),
        (0.0, length * 0.93, 0.008),
        (0.0, length + 0.02, 0.0),
    ]
    radii = [
        (rx * 0.54, rz * 0.54),
        (rx * 0.68, rz * 0.70),
        (rx * 1.06, rz * 1.10),
        (rx * 1.10, rz * 1.14),
        (rx * 1.14, rz * 1.18),  # flared armoured distal rim before pinched joint
        (rx * 0.74, rz * 0.76),
        (rx * 0.54, rz * 0.54),
    ]
    add_lofted_tube(
        bm,
        centers=centers,
        radii=radii,
        radial_segs=24,
        keel_amp=0.16,
        keel_count=6.0,
        keel_full_ring=True,
        keel_power=2.6,
        axis_hint=(0.0, 0.0, 1.0),
        mark_keel_sharp=True,
    )
    return make_mesh_object(f"scorpion_tail_mesh_{idx}", bm, col, mat, split_marked_sharp=True)


def build_telson(col, mat, length, radius):
    """Ridged teardrop venom bulb hanging forward + long razor-curved stinger barb pointing down toward viewer (S09 & T-G)."""
    bm = bmesh.new()
    ves_centers = [
        (0.0, -0.02, 0.00),
        (0.0, length * 0.16, 0.02),
        (0.0, length * 0.46, 0.06),
        (0.0, length * 0.76, 0.10),
        (0.0, length * 1.00, 0.14),
        (0.0, length * 1.16, 0.19),
    ]
    ves_radii = [
        (radius * 0.52, radius * 0.52),
        (radius * 0.96, radius * 1.06),
        (radius * 1.18, radius * 1.30),
        (radius * 1.04, radius * 1.16),
        (radius * 0.64, radius * 0.72),
        (radius * 0.28, radius * 0.30),
    ]
    add_lofted_tube(
        bm,
        centers=ves_centers,
        radii=ves_radii,
        radial_segs=24,
        keel_amp=0.10,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
        axis_hint=(0.0, 0.0, 1.0),
        mark_keel_sharp=True,
    )

    # Long, dramatic curved barb (aculeus) sweeping smoothly downward & hooking toward the viewer!
    sting_centers = [
        (0.0, length * 1.10, 0.17),
        (0.0, length * 1.38, 0.28),
        (0.0, length * 1.66, 0.44),
        (0.0, length * 1.86, 0.66),
        (0.0, length * 1.94, 0.92),
        (0.0, length * 1.88, 1.16),
        (0.0, length * 1.72, 1.34),
    ]
    sting_radii = [
        (radius * 0.34, radius * 0.36),
        (radius * 0.25, radius * 0.27),
        (radius * 0.19, radius * 0.20),
        (radius * 0.135, radius * 0.145),
        (radius * 0.088, radius * 0.095),
        (radius * 0.046, radius * 0.050),
        (0.012, 0.012),
    ]
    add_lofted_tube(
        bm,
        centers=sting_centers,
        radii=sting_radii,
        radial_segs=14,
        axis_hint=(1.0, 0.0, 0.0),
    )
    return make_mesh_object("scorpion_telson_mesh", bm, col, mat, split_marked_sharp=True)


def build_claw_upper(col, mat, side, side_sign):
    """Angular armoured pedipalp femur (upper arm) with 4 sharp longitudinal keels & flared joint collars (T-G)."""
    bm = bmesh.new()
    L = CLAW_UPPER_LEN
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (s * L * 0.12, 0.01, 0.01),
            (s * L * 0.30, 0.04, 0.04),
            (s * L * 0.68, 0.04, 0.04),
            (s * L * 0.88, 0.02, 0.02),
            (s * L, 0.0, 0.0),
        ],
        radii=[
            (0.16, 0.14),
            (0.24, 0.20),
            (0.25, 0.21),
            (0.24, 0.20),
            (0.26, 0.22),  # angular flared elbow collar
            (0.18, 0.16),
        ],
        radial_segs=16,
        keel_amp=0.18,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.6,
        phase=math.pi * 0.25,
        mark_keel_sharp=True,
        dorsal_ridge_amp=0.05,
    )
    return make_mesh_object(f"scorpion_claw_upper_mesh_{side}", bm, col, mat, split_marked_sharp=True)


def build_claw_forearm(col, mat, side, side_sign):
    """Angular armoured pedipalp patella (forearm) with strong longitudinal keels & flared wrist collar (T-G)."""
    bm = bmesh.new()
    L = CLAW_FOREARM_LEN
    s = side_sign
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (s * L * 0.12, 0.02, 0.04),
            (s * L * 0.34, 0.05, 0.09),
            (s * L * 0.72, 0.05, 0.08),
            (s * L * 0.90, 0.03, 0.04),
            (s * L, 0.0, 0.0),
        ],
        radii=[
            (0.18, 0.16),
            (0.26, 0.22),
            (0.30, 0.24),
            (0.29, 0.23),
            (0.31, 0.25),  # thick angular wrist collar
            (0.22, 0.19),
        ],
        radial_segs=16,
        keel_amp=0.18,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.6,
        phase=math.pi * 0.25,
        mark_keel_sharp=True,
        dorsal_ridge_amp=0.06,
    )
    return make_mesh_object(f"scorpion_claw_forearm_mesh_{side}", bm, col, mat, split_marked_sharp=True)


def build_claw_palm(col, mat, side, side_sign):
    """Broad, FLATTENED armoured palm (manus) thick at wrist with sharp dorsal ridge along top + fixed finger (T-G & S09)."""
    bm = bmesh.new()
    s = side_sign

    # 1. Broad, flattened palm in S09 proportion (wider rx than thickness ry, thick at wrist, sharp dorsal crest ridge!)
    palm_centers = [
        (s * -0.02, 0.00,  0.00),
        (s *  0.08, 0.01,  0.03),
        (s *  0.22, 0.02,  0.06),
        (s *  0.40, 0.03,  0.08),
        (s *  0.58, 0.03,  0.08),
        (s *  0.74, 0.02,  0.07),
        (s *  0.88, 0.00,  0.05),
    ]
    # Note: for a tube running along +/-X with up_ref=(0,1,0), right is +/-Z (palm width/depth), up is +Y (palm height/thickness)
    # Flattened palm: broad along Z (rx), flatter along Y (ry) with sharp dorsal crest ridge along +Y!
    palm_radii = [
        (0.25, 0.21),
        (0.35, 0.26),
        (0.41, 0.28),
        (0.42, 0.28),
        (0.39, 0.26),
        (0.32, 0.22),
        (0.20, 0.16),
    ]
    add_lofted_tube(
        bm,
        centers=palm_centers,
        radii=palm_radii,
        radial_segs=24,
        keel_amp=0.12,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.6,
        flatten_bottom=0.18,
        mark_keel_sharp=True,
        dorsal_ridge_amp=0.09,
    )

    # 2. Ridged, curved upper fixed finger (longer than movable finger, smooth inner bumps as in T-G)
    fixed_centers = [
        (s * 0.72,  0.10,  0.06),
        (s * 0.98,  0.16,  0.11),
        (s * 1.24,  0.17,  0.17),
        (s * 1.48,  0.12,  0.23),
        (s * 1.66,  0.04,  0.27),
        (s * 1.78, -0.05,  0.30),
    ]
    fixed_radii = [
        (0.165, 0.135),
        (0.144, 0.118),
        (0.118, 0.098),
        (0.092, 0.078),
        (0.062, 0.054),
        (0.028, 0.024),
    ]
    add_lofted_tube(
        bm,
        centers=fixed_centers,
        radii=fixed_radii,
        radial_segs=16,
        keel_amp=0.10,
        keel_count=3.0,
        keel_full_ring=True,
        mark_keel_sharp=True,
        dorsal_ridge_amp=0.04,
    )

    # Subtle small rounded gripping bumps embedded cleanly along inner biting edge (matching T-G, NOT saw teeth)
    for k in range(4):
        u = 0.22 + k * 0.18
        px = s * (0.86 + u * 0.74)
        py = 0.11 - u * 0.08
        pz = 0.09 + u * 0.17
        add_ellipsoid(bm, (px, py, pz), (0.026, 0.020, 0.024), u_segs=8, v_segs=5)

    return make_mesh_object(f"scorpion_claw_palm_mesh_{side}", bm, col, mat, split_marked_sharp=True)


def build_claw_movable(col, mat, side, side_sign):
    """Curved lower movable finger — SHORTER than the fixed finger as in T-G, with dorsal/ventral ridge & small bumps."""
    bm = bmesh.new()
    s = side_sign
    mov_centers = [
        (0.0,       0.00, 0.00),
        (s * 0.18, -0.04, 0.05),
        (s * 0.38, -0.05, 0.10),
        (s * 0.56,  0.00, 0.16),
        (s * 0.72,  0.08, 0.21),
        (s * 0.82,  0.15, 0.24),
    ]
    mov_radii = [
        (0.145, 0.125),
        (0.130, 0.112),
        (0.110, 0.094),
        (0.086, 0.074),
        (0.058, 0.050),
        (0.026, 0.022),
    ]
    add_lofted_tube(
        bm,
        centers=mov_centers,
        radii=mov_radii,
        radial_segs=16,
        keel_amp=0.10,
        keel_count=3.0,
        keel_full_ring=True,
        mark_keel_sharp=True,
    )
    for k in range(3):
        u = 0.24 + k * 0.20
        px = s * (0.14 + u * 0.60)
        py = 0.01 + u * 0.10
        pz = 0.05 + u * 0.15
        add_ellipsoid(bm, (px, py, pz), (0.024, 0.017, 0.020), u_segs=8, v_segs=5)
    return make_mesh_object(f"scorpion_claw_movable_mesh_{side}", bm, col, mat, split_marked_sharp=True)


def build_leg_femur(col, mat):
    """Thick, angular-ridged armoured thigh (femur) thick at hip with bold longitudinal keels & patella knee knuckle."""
    bm = bmesh.new()
    L = FEMUR_LENGTH_M
    # 1. Broad trochanter / hip segment (0..22% of L)
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.11, 0.02, 0.0),
            (L * 0.22, 0.02, 0.0),
        ],
        radii=[
            (0.150, 0.140),
            (0.180, 0.165),
            (0.145, 0.135),
        ],
        radial_segs=14,
        keel_amp=0.14,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
        mark_keel_sharp=True,
    )
    # 2. Thick ridged femur thigh (18%..98% of L)
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.18, 0.02, 0.0),
            (L * 0.36, 0.06, 0.0),
            (L * 0.66, 0.06, 0.0),
            (L * 0.88, 0.03, 0.0),
            (L * 0.98, 0.0, 0.0),
        ],
        radii=[
            (0.145, 0.132),
            (0.175, 0.160),
            (0.158, 0.144),
            (0.136, 0.125),
            (0.118, 0.110),
        ],
        radial_segs=16,
        keel_amp=0.16,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.6,
        mark_keel_sharp=True,
        dorsal_ridge_amp=0.04,
    )
    # 3. Bold armoured patella knee knuckle
    add_ellipsoid(bm, (L, 0.02, 0.0), (0.148, 0.140, 0.135), u_segs=12, v_segs=8)
    return make_mesh_object("scorpion_leg_femur_mesh", bm, col, mat, split_marked_sharp=True)


def build_leg_tibia(col, mat):
    """Long sturdy ridged lower leg (tibia + knuckle + basitarsus/tarsus + twin foot claws) angling out & down to wide feet."""
    bm = bmesh.new()
    L = TIBIA_LENGTH_M
    # 1. Sturdy ridged tibia (0..52% of L)
    add_lofted_tube(
        bm,
        centers=[
            (0.0, 0.0, 0.0),
            (L * 0.18, 0.06, 0.0),
            (L * 0.38, 0.085, 0.0),
            (L * 0.52, 0.065, 0.0),
        ],
        radii=[
            (0.132, 0.124),
            (0.142, 0.132),
            (0.124, 0.114),
            (0.106, 0.098),
        ],
        radial_segs=16,
        keel_amp=0.15,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.6,
        mark_keel_sharp=True,
    )
    add_ellipsoid(bm, (L * 0.52, 0.066, 0.0), (0.116, 0.110, 0.106), u_segs=10, v_segs=7)

    # 2. Sturdy ridged basitarsus + tarsus (50%..100% of L)
    add_lofted_tube(
        bm,
        centers=[
            (L * 0.50, 0.065, 0.0),
            (L * 0.68, 0.045, 0.0),
            (L * 0.84, 0.050, 0.0),
            (L * 0.94, 0.095, 0.0),
            (L * 1.00, 0.135, 0.0),
        ],
        radii=[
            (0.102, 0.094),
            (0.094, 0.086),
            (0.082, 0.075),
            (0.068, 0.062),
            (0.052, 0.048),
        ],
        radial_segs=14,
        keel_amp=0.12,
        keel_count=4.0,
        keel_full_ring=True,
        keel_power=2.4,
        mark_keel_sharp=True,
    )
    add_ellipsoid(bm, (L * 0.84, 0.050, 0.0), (0.090, 0.084, 0.082), u_segs=10, v_segs=7)
    for sz in (-1.0, 1.0):
        add_claw_tip(bm, (L * 0.94, 0.095, sz * 0.030), (L * 1.03, 0.175, sz * 0.092), base_r=0.038, segs=8)
    return make_mesh_object("scorpion_leg_tibia_mesh", bm, col, mat, split_marked_sharp=True)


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

    body = make_empty("preview_body", root, (0.0, HIP_HEIGHT_M, 0.0), (BODY_PITCH_RAD, 0.0, 0.0))

    def attach_mesh(part_name, inst_name, parent_obj):
        o = clone_part(part_name, inst_name, parent_obj)
        o.rotation_euler = Euler((-math.pi * 0.5, 0.0, 0.0), "XYZ")
        return o

    attach_mesh("scorpion_carapace", "p_carapace", body)
    attach_mesh("scorpion_eyes", "p_eyes", body)

    # Rounded segmented mouthparts projecting forward under the broad front lip (T-G)
    for side, s in (("L", -1.0), ("R", 1.0)):
        cg = make_empty(f"p_chel_{side}", body, (s * 0.20, -0.04, 1.44), (0.04, s * 0.05, 0.0))
        attach_mesh(f"scorpion_chelicera_jaw_{side}", f"p_chel_mesh_{side}", cg)

    # Tail: rises behind the body, sweeps boldly to viewer's right, then arches high & hooks forward + back to center
    # so the last two segments & teardrop bulb hang forward over the back in OPEN SPACE beside the rising stem, barb pointing down!
    tail_curl = 1.00
    tail_weights = [-0.24, 0.12, 0.42, 0.72, 0.78, 0.48]
    tail_yaws =    [ 0.18, 0.08, -0.18, -0.28, -0.20, -0.08]
    tail_rolls =   [-0.52, -0.32, 0.36, 0.56, 0.34, 0.08]
    parent_tail = body
    for i, seg_len in enumerate(TAIL_LENGTHS):
        loc = (0.0, 0.30, -1.42) if i == 0 else (0.0, TAIL_LENGTHS[i - 1], 0.0)
        pitch = tail_curl * tail_weights[i]
        tg = make_empty(f"p_tail_{i}", parent_tail, loc, (pitch, tail_yaws[i], tail_rolls[i]), order="YXZ")
        mesh_name = f"scorpion_tail_mesh_{i}" if i < 5 else "scorpion_telson_mesh"
        attach_mesh(mesh_name, f"p_tail_m_{i}", tg)
        parent_tail = tg

    # Claws: broad flattened ridged palms on angular ridged two-segment arms, carried wide & cleanly above plinths!
    for side, s in (("L", -1.0), ("R", 1.0)):
        sh = make_empty(f"p_sh_{side}", body, (s * 0.78, 0.14, 0.92), (-BODY_PITCH_RAD * 0.5, s * 0.34, s * 0.44))
        attach_mesh(f"scorpion_claw_upper_mesh_{side}", f"p_up_{side}", sh)
        fo = make_empty(f"p_fo_{side}", sh, (s * CLAW_UPPER_LEN, 0.0, 0.0), (0.0, -s * 1.18, s * 0.22))
        attach_mesh(f"scorpion_claw_forearm_mesh_{side}", f"p_fo_m_{side}", fo)
        pa = make_empty(f"p_pa_{side}", fo, (s * CLAW_FOREARM_LEN, 0.0, 0.0), (0.10, -s * 0.18, -s * 0.16))
        attach_mesh(f"scorpion_claw_palm_mesh_{side}", f"p_pa_m_{side}", pa)
        mv = make_empty(f"p_mv_{side}", pa, (s * 0.70, -0.10, 0.06), (0.0, 0.0, -s * 0.34))
        attach_mesh(f"scorpion_claw_movable_mesh_{side}", f"p_mv_m_{side}", mv)

    # Legs: ALL 8 sturdy ridged legs fanned apart (front pair forward, back pair backward),
    # placed in the open bays cleanly clear of Plinth 7 & Plinth 8, with 4 distinct knee arches at different depths!
    hip_z = [0.68, 0.20, -0.30, -0.82]
    rest_foot_z = [1.45, 0.42, -0.35, -1.92]
    rest_foot_x = [2.35, 2.95, 3.35, 3.15]
    L1, L2 = FEMUR_LENGTH_M, TIBIA_LENGTH_M
    body_rot_inv = Euler((-BODY_PITCH_RAD, 0.0, 0.0), "XYZ").to_matrix()
    for side, s in (("L", -1.0), ("R", 1.0)):
        for i in range(4):
            hx, hy, hz = s * 0.90, 0.02, hip_z[i]
            # Transform floor-level world foot (y=0) into pitched body-local frame (exact match to scorpion.ts worldToLocal!)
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


def measure_posed_clearance(col_preview):
    """Measure exact claw-vs-plinth clearance, tail tip vs body front edge, and feet spread vs body width by code."""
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

    for obj in col_preview.objects:
        if obj.type != "MESH":
            continue
        mw = obj.matrix_world
        is_claw = any(k in obj.name for k in ("p_up_", "p_fo_m_", "p_pa_m_", "p_mv_m_"))
        is_body = obj.name == "p_carapace"
        is_leg = "p_leg_" in obj.name
        is_tail = "p_tail_m_" in obj.name
        is_telson = obj.name == "p_tail_m_5"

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
                knee_max_y = max(knee_max_y, p.y)
                if p.y < 0.25:
                    feet_max_x = max(feet_max_x, abs(p.x))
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
        f"knee_max_y={knee_max_y:.3f} m"
    )
    print(
        f"[measure] tail_arch_top_y={tail_max_y:.3f} m, telson_tip={telson_tip_pos}, "
        f"tail_tip_z_vs_body_front={tip_z - body_front_z:+.3f} m (tip_z={tip_z:+.3f}, front_z={body_front_z:+.3f}), "
        f"bulb_drop_below_top={tail_max_y - telson_min_y:.3f} m"
    )
    print(
        f"[measure] claw_span={claw_max_x * 2:.3f} m, claw_min_y={claw_min_y:.3f} m"
    )
    for pname, st in plinth_penetrations.items():
        if st["min_y_over_footprint"] < 900.0 or st["inside_verts"] > 0:
            clearance = st["min_y_over_footprint"] - 0.70
            print(
                f"[measure] {pname}: inside_verts={st['inside_verts']}, "
                f"max_penetration={st['max_penetration_m']:.4f} m, clearance_above_0.70m_top={clearance:+.4f} m"
            )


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

    # Exact world/layout.json Plinth, left 7 & Plinth, right 7 relative to SCORPION_FIGHT_POS [0, -3.5, -98.8]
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
    measure_posed_clearance(col_preview)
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

"""Build King 6 (left 2 of the gallery of kings) on the MPFB route. In work.

King 6 on its sheet (keys T-E, the second figure from the left): tower crown, beard, staff and coil of rope,
gold robe with blue zigzag.

Route (kit/addenda/007, Part B):
  - The head, the hands and the forearms start from MPFB v2.0.18's bundled CC0 base (pipeline/install_mpfb.sh),
    shaped by its own targets and posed on its game_engine rig by script. No asset pack.
  - The crown, the beard, the robe, the foot block, the staff, the rope and the cuff are made by script.
  - Every size is a fraction of H read from sheet_table.json / SHEET below (measure_sheet.py).

Run from the repo root:
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/gallery/kings/king6/build_king6.py -- [--clay out/work/king6/clay.png]

Writes public/assets/gallery/kings/king6/king6.glb, out/work/king6/king6.blend and built_table.json beside this file.
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
GALLERY = os.path.abspath(os.path.join(HERE, "..", ".."))
if GALLERY not in sys.path:
    sys.path.insert(0, GALLERY)

from common import REPO_ROOT, find_solid, load_gallery_layout, three_to_blender  # noqa: E402

OUT_PUBLIC = os.path.join(REPO_ROOT, "public", "assets", "gallery", "kings", "king6")
OUT_WORK = os.path.join(REPO_ROOT, "out", "work", "king6")
KING_NAME = "Gold king, left 2: King 6"
PLINTH_NAME = "Plinth, left 2"

# ---------------------------------------------------------------------------------------------------------------
# The sheet, as fractions of H (soles to the crown's top). MEASURED by measure_sheet.py (sheet_table.json) unless
# a line says "read": those were read off the unmarked crop at a pixel row and are STATED, not measured by code.
# ---------------------------------------------------------------------------------------------------------------
SHEET = {
    # heights
    "crown_top": 1.000,
    "tower_base": 0.899,          # the cap's flat top, where the tower stands
    "tower_tier1_top": 0.932,     # read: row 196 of 1285
    "tower_tier2_top": 0.9575,     # read: row 110+40
    "merlon_base": 0.986,         # read
    "cap_front_edge": 0.841,      # read: the band's lower edge over the brow
    "cap_side_edge": 0.826,       # the narrowest row under the cap (outline profile)
    "brow": 0.830,                # read
    "eyes": 0.812,                # read
    "nose_base": 0.790,           # read
    "mouth": 0.771,               # read
    "chin": 0.740,                # under the beard: from eyes to mouth at the head's scale (UNKNOWN on the sheet)
    "beard_bottom": 0.707,        # read; the outline's narrowest row under the ears stands at 0.744
    "shoulders": 0.693,           # the row where the outline reaches 85 % of its widest
    "staff_top": 0.755,
    "staff_bottom": 0.528,        # read
    "fist_staff": 0.623,          # read, centre of the fist on the viewer's left
    "fist_rope": 0.604,           # read, centre of the fist on the viewer's right
    "elbows": 0.550,              # the widest row
    "rope_bottom": 0.518,         # read: the coil's lowest loop (row 690)
    "rope_tail": 0.479,           # read: the rope's free end
    "hem": 0.094,
    # widths
    "tower_top_w": 0.0720,
    "tower_mid_w": 0.0825,
    "tower_base_w": 0.0918,
    "cap_top_w": 0.1331,
    "cap_bottom_w": 0.1074,
    "head_ears_w": 0.1198,
    "face_w": 0.0970,             # read: cheek to cheek without the ears
    "beard_w_at_chin": 0.0740,    # measure_beard.py at 0.745 H (0.084 before was the outline's row, not the beard's)
    "beard_bottom_w": 0.0530,     # read
    "widest_w": 0.3004,
    "hips_w": 0.2311,
    "knees_w": 0.1961,
    "hem_w": 0.1650,
    "foot_block_w": 0.1681,
    "foot_block_bottom_w": 0.1751,  # the sheet's row at 0.030 H (measure_foot.py); the rows below read the floor
    "staff_w": 0.0100,
    # Dec 3, 11:07 AM MT, measure_fingers.py (creases between the fingers): one finger 0.0117 H at the rod and 0.0123 at
    # the rope on the sheet, 0.0103 and 0.0120 on the mesh's front still at 0.0600 here. 0.0630 keeps the fist within
    # 0.003 H of the height read before (0.058 to 0.062) and thickens the fingers by a twentieth.
    # Dec 3, 11:44 AM MT (follow-up 10, item 4): at 0.0630 the creases read 0.0112 (rod) and 0.0111 (rope) against the
    # sheet's 0.0117 and 0.0123. The creases' spacing is the hand's scale; 0.0660 brings the rod's fingers to the sheet's
    # and the rope's to 0.0116, and stops there: the whole fist then stands 0.004 H over the height read on the sheet.
    # MEASURED after that build (measure_fingers.py on the front still): 0.0126 at the rod and at the rope, over the
    # sheet's 0.0117 and 0.0123 where 0.0630 stood under them (0.0112, 0.0111). 0.0645 lies between the two.
    "fist_w": 0.0620,             # the sheet's 0.058 to 0.062 (the lead, follow-up 11); 0.0645, 0.0660, 0.0630 and 0.0600 before; read again on a crop at the build's own scale: the fists stand 0.058 to 0.062 high
    "forearm_w": 0.0520,          # read again at the same scale: 0.047 at the cuff, 0.058 toward the elbow
    "rope_w": 0.0100,             # STATED by eye on an unmarked crop (0.0085 read as too thin beside the sheet, the lead, Dec 3)
    "eye_open_w": 0.0230,         # STATED by eye on an unmarked crop: the eye's opening from corner to corner
    "coil_w": 0.0860,             # read
    "coil_h": 0.1170,             # read
    # offsets from the centre line (viewer's right is +)
    "fist_staff_x": -0.059,       # read
    "fist_rope_x": 0.039,         # read
    "staff_x": -0.070,            # read
    "coil_x": 0.070,              # read: the coil spans +0.023 to +0.116
}

# The robe's outline: (height, half width), from the outline profile of sheet_table.json.
ROBE_HALF = [
    (0.741, 0.0405), (0.736, 0.0472), (0.730, 0.0727), (0.726, 0.0765), (0.720, 0.0934), (0.7136, 0.1075), (0.705, 0.119), (0.700, 0.124),
    (0.6887, 0.130), (0.6638, 0.137),   # the rows over 0.69 from measure_widths.py
    (0.6265, 0.1405), (0.600, 0.1444), (0.5767, 0.1475), (0.5393, 0.150), (0.515, 0.143), (0.502, 0.1335),
    (0.4895, 0.124), (0.477, 0.119), (0.4521, 0.1165), (0.400, 0.1156), (0.365, 0.111), (0.3276, 0.1047),
    (0.290, 0.0969), (0.2654, 0.095), (0.228, 0.097), (0.2031, 0.098), (0.1658, 0.0945), (0.1284, 0.0887),
    (0.094, 0.0825),
]
# The beard's half width by height: measure_beard.py (beard_table.json), the mean of the sheet's two sides, by the
# carved field's grain (the lead's follow-up of Dec 3, 9:12 AM MT). The rows before it were read from the outline, which
# under 0.745 H is the shoulders' and not the beard's: they made the beard too broad below, and it looked short.
BEARD_HALF = [(0.790, 0.0460), (0.776, 0.0470), (0.768, 0.0465), (0.760, 0.0430), (0.752, 0.0385), (0.744, 0.0370), (0.736, 0.0325),
              (0.728, 0.0290), (0.720, 0.0275), (0.712, 0.0265), (0.706, 0.0255)]
# Depths are not on the sheet (one view). CHOSEN: (height, front, back) in fractions of H from the body's axis.
ROBE_DEPTH = [
    (0.736, 0.047, 0.050), (0.713, 0.068, 0.064), (0.690, 0.075, 0.066), (0.650, 0.077, 0.064), (0.600, 0.084, 0.063),
    (0.540, 0.082, 0.062), (0.480, 0.072, 0.062), (0.400, 0.068, 0.062), (0.290, 0.062, 0.056), (0.200, 0.060, 0.054),
    (0.094, 0.058, 0.050),
]

BX, BY = 2.02, 1.90      # the body's widening from the base's metres to the king's (the sheet's stocky build)
HS = 2.20                # the head's scale: eyes to mouth on the sheet against the base
HAND_SCALE = 1.22        # fists: 0.060 H on the sheet
FOREARM_THICK = 1.15


def robe_exp(z):
    """The robe's section by height (z in H). Between the elbows and the shoulders the sheet's chest and upper arms
    are one broad block: the section is squarer there, so the upper arms lie in it as low relief and not as lumps."""
    def sm(t):
        t = max(0.0, min(1.0, t))
        return t * t * (3.0 - 2.0 * t)
    CHEST = 3.6
    if z >= 0.690:
        return 2.6 + (CHEST - 2.6) * sm((0.730 - z) / (0.730 - 0.700))
    if z >= 0.555:
        return CHEST
    # Below the arms the sheet's robe has a flat front between two clear corners, not a round column: squarer there too.
    LOWER = 4.0     # 3.2 before: in the hall the body below the arms read as a narrow column at the sheet's own widths
    return LOWER + (CHEST - LOWER) * sm((z - 0.490) / (0.555 - 0.490))


def lerp_table(tab, z, col=1):
    tab = sorted(tab)
    if z <= tab[0][0]:
        return tab[0][col]
    if z >= tab[-1][0]:
        return tab[-1][col]
    for a, b in zip(tab[:-1], tab[1:]):
        if a[0] <= z <= b[0]:
            t = (z - a[0]) / max(1e-9, b[0] - a[0])
            return a[col] + (b[col] - a[col]) * t
    return tab[-1][col]


# ---------------------------------------------------------------------------------------------------------------
# small mesh helpers (copies of the ideas in build_king_mpfb.py, kept in this file)
# ---------------------------------------------------------------------------------------------------------------
def loft(bm, rings, mat=0, cap_bottom=False, cap_top=False, closed=True):
    vr = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings]
    n = len(vr[0])
    faces = []
    for a, b in zip(vr[:-1], vr[1:]):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            f = bm.faces.new((a[i], a[j], b[j], b[i]))
            f.material_index = mat
            faces.append(f)
    if cap_bottom:
        f = bm.faces.new(list(reversed(vr[0])))
        f.material_index = mat
    if cap_top:
        f = bm.faces.new(vr[-1])
        f.material_index = mat
    return vr


def box(bm, lo, hi, mat=0):
    x0, y0, z0 = lo
    x1, y1, z1 = hi
    ring0 = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]
    ring1 = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    loft(bm, [ring0, ring1], mat=mat, cap_bottom=True, cap_top=True)


def tube(bm, pts, radius, segs=8, mat=0, cap=True):
    """A round tube along a polyline of points (parallel-transport frames)."""
    pts = [Vector(p) for p in pts]
    rings = []
    t_prev = (pts[1] - pts[0]).normalized()
    ref = Vector((0, 0, 1)) if abs(t_prev.z) < 0.9 else Vector((1, 0, 0))
    n = t_prev.cross(ref).normalized()
    for i, p in enumerate(pts):
        if i == 0:
            t = t_prev
        elif i == len(pts) - 1:
            t = (pts[i] - pts[i - 1]).normalized()
        else:
            t = (pts[i + 1] - pts[i - 1]).normalized()
        q = t_prev.rotation_difference(t)
        n = (q @ n).normalized()
        n = (n - t * n.dot(t)).normalized()
        b = t.cross(n).normalized()
        r = radius(i / (len(pts) - 1)) if callable(radius) else radius
        rings.append([p + (n * math.cos(a) + b * math.sin(a)) * r for a in [2 * math.pi * k / segs for k in range(segs)]])
        t_prev = t
    loft(bm, rings, mat=mat, cap_bottom=cap, cap_top=cap)


def superellipse_ring(cx, cy, z, a, front, back, n, exp=2.5, zfn=None):
    """A closed ring: half width a along x, `front` toward -y and `back` toward +y. Angle 0 is the front."""
    ring = []
    for i in range(n):
        th = 2.0 * math.pi * i / n
        c, s = math.cos(th), math.sin(th)
        ex = 2.0 / exp
        px = a * (abs(s) ** ex) * (1 if s >= 0 else -1)
        d = front if c >= 0 else back
        py = -d * (abs(c) ** ex) * (1 if c >= 0 else -1)
        ring.append((cx + px, cy + py, z if zfn is None else zfn(th)))
    return ring


# ---------------------------------------------------------------------------------------------------------------
# MPFB: shape, rig, pose
# ---------------------------------------------------------------------------------------------------------------
def rotate_bone_world(rig, name, q_world):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[name]
    pb.rotation_mode = "QUATERNION"
    bw = (rig.matrix_world @ pb.matrix).to_3x3().normalized().to_quaternion()
    pb.rotation_quaternion = (pb.rotation_quaternion @ (bw.inverted() @ q_world @ bw)).normalized()
    bpy.context.view_layer.update()


def aim_bone(rig, name, target):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[name]
    h = rig.matrix_world @ pb.head
    t = rig.matrix_world @ pb.tail
    rotate_bone_world(rig, name, (t - h).normalized().rotation_difference((Vector(target) - h).normalized()))


def bone_pts(rig, name):
    pb = rig.pose.bones[name]
    return rig.matrix_world @ pb.head, rig.matrix_world @ pb.tail


def apply_targets(basemesh):
    """A generic mature man with a broad calm statue face; the likeness of no real person."""
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    for k, v in (("gender", 1.0), ("age", 0.55), ("muscle", 0.55), ("weight", 0.55), ("proportions", 0.50),
                 ("height", 0.50), ("african", 0.34), ("caucasian", 0.33), ("asian", 0.33)):
        HumanObjectProperties.set_value(k, v, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh)
    tdir = LocationService.get_mpfb_data("targets")
    targets = [
        ("head/head-rectangular", 0.30), ("head/head-oval", 0.20), ("head/head-scale-horiz-incr", 0.30),
        ("forehead/forehead-scale-vert-decr", 0.15),
        # the sheet's face is calm and open: large almond eyes under a smooth brow, not a heavy ridge
        ("eyebrows/eyebrows-trans-forward", 0.40), ("eyebrows/eyebrows-trans-down", 0.0),
        ("eyes/l-eye-scale-incr", 1.0), ("eyes/r-eye-scale-incr", 1.0),
        ("eyes/l-eye-height2-incr", 0.80), ("eyes/r-eye-height2-incr", 0.80),
        ("eyes/l-eye-height1-incr", 0.40), ("eyes/r-eye-height1-incr", 0.40),
        ("eyes/l-eye-height3-incr", 0.40), ("eyes/r-eye-height3-incr", 0.40),
        ("eyes/l-eye-eyefold-up", 0.30), ("eyes/r-eye-eyefold-up", 0.30),
        ("eyes/l-eye-bag-decr", 0.50), ("eyes/r-eye-bag-decr", 0.50),
        ("cheek/l-cheek-bones-incr", 0.35), ("cheek/r-cheek-bones-incr", 0.35),
        ("nose/nose-scale-vert-incr", 0.35), ("nose/nose-greek-incr", 0.45), ("nose/nose-width2-incr", 0.20),
        ("nose/nose-scale-depth-incr", 0.20),
        # Dec 3, 10:32 AM MT (the lead: the mouth read as a wide grin; the sheet's is closed and small). CHOSEN: the
        # mouth is the base's own width (0.15 wider before) and the lips are thinner (lower 0.30 and upper 0.20 before).
        # Dec 3, 1:56 PM MT (the lead, follow-up 13, item 3: the lips fuller than the sheet's). CHOSEN: both lips thinner
        # than the base's own, the upper more (on the sheet it is a thin edge under the moustache).
        ("mouth/mouth-scale-horiz-incr", 0.0), ("mouth/mouth-lowerlip-volume-decr", 0.45),
        # Dec 3, 9:12 AM MT round, measure_face.py: the sheet's lip line stands at 0.772 H, the mesh's stood at 0.768
        ("mouth/mouth-trans-up", 0.50),
        # the sheet's cheeks are full and round over the beard (STATED by eye beside the clay; one view gives no depth)
        ("cheek/l-cheek-volume-incr", 0.35), ("cheek/r-cheek-volume-incr", 0.35),
        ("mouth/mouth-upperlip-volume-decr", 0.60),
        ("chin/chin-width-incr", 0.35), ("chin/chin-bones-incr", 0.30),
        ("ears/l-ear-scale-incr", 0.30), ("ears/r-ear-scale-incr", 0.30),
        ("ears/l-ear-wing-incr", 0.35), ("ears/r-ear-wing-incr", 0.35),
        # Dec 3, 10:32 AM MT: the fingers at the add-on's full thickness (0.60 before); the fist's height is still solved
        # to the sheet's (fist_w)
        ("hands/l-hand-fingers-diameter-incr", 1.0), ("hands/r-hand-fingers-diameter-incr", 1.0),
        ("arms/l-lowerarm-muscle-incr", 0.50), ("arms/r-lowerarm-muscle-incr", 0.50),
        ("arms/l-lowerarm-fat-incr", 0.40), ("arms/r-lowerarm-fat-incr", 0.40),
    ]
    n = 0
    for rel, w in targets:
        p = os.path.join(tdir, rel + ".target.gz")
        if os.path.exists(p):
            TargetService.load_target(basemesh, p, weight=w)
            n += 1
        else:
            print("[king6] target missing:", rel)
    print(f"[king6] targets applied {n}/{len(targets)}")


def pose(rig, to_raw, adj, thick, hand_scale):
    """Arms crossed low on the chest. The base faces -Y; +X is the figure's left and the viewer's right.

    The left arm (from the viewer's right) reaches across to the fist on the viewer's left, which holds the staff.
    The right arm lies over it and its fist, on the viewer's right, holds the rope.
    """
    H = 3.5
    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.scale = (1, 1, 1)
    bpy.context.view_layer.update()
    for b in ("hand_l", "hand_r"):
        rig.data.bones[b].inherit_scale = "NONE"
    # legs together (they stand inside the robe)
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        rotate_bone_world(rig, f"thigh_{side}", Quaternion((0, 1, 0), math.radians(sgn * 10.0)))
        rotate_bone_world(rig, f"calf_{side}", Quaternion((0, 1, 0), math.radians(-sgn * 9.0)))
    fists = {
        "l": to_raw(Vector((SHEET["fist_staff_x"] * H, -0.345, SHEET["fist_staff"] * H)) + adj["l"]),
        "r": to_raw(Vector((SHEET["fist_rope_x"] * H, -0.430, SHEET["fist_rope"] * H)) + adj["r"]),
    }
    elbows = {
        # the elbows lie inside the block: the forearms rise out of the chest's front, they do not stand on its corners
        "l": to_raw(Vector((+0.104 * H, -0.150, (SHEET["elbows"] + 0.012) * H))),
        "r": to_raw(Vector((-0.104 * H, -0.170, (SHEET["elbows"] + 0.004) * H))),
    }
    for side in ("l", "r"):
        aim_bone(rig, f"upperarm_{side}", elbows[side])
        aim_bone(rig, f"lowerarm_{side}", fists[side])
        # the forearm's length, so that the fist's middle and not the wrist comes to the sheet's place
        h, t = bone_pts(rig, f"lowerarm_{side}")
        hh, ht = bone_pts(rig, f"hand_{side}")
        m1, _ = bone_pts(rig, f"middle_01_{side}")
        grip_off = (m1 - hh).length * hand_scale * 0.95
        want = (fists[side] - h).length - grip_off
        ls = max(0.70, min(1.45, want / max(1e-6, (t - h).length)))
        pb = rig.pose.bones[f"lowerarm_{side}"]
        pb.scale = (thick, ls, thick)
        rig.pose.bones[f"hand_{side}"].scale = (hand_scale, hand_scale, hand_scale)
        bpy.context.view_layer.update()
        print(f"[king6] forearm_{side} length scale {ls:.3f}")
        # hand in line with the forearm
        h, t = bone_pts(rig, f"lowerarm_{side}")
        axis = (t - h).normalized()
        hh, _ = bone_pts(rig, f"hand_{side}")
        aim_bone(rig, f"hand_{side}", hh + axis * 0.1)
        # twist: the knuckle line upright, index above, so the fist closes round an upright thing, palm to the chest
        ia, _ = bone_pts(rig, f"index_01_{side}")
        pa, _ = bone_pts(rig, f"pinky_01_{side}")
        across = pa - ia
        across = (across - axis * across.dot(axis)).normalized()
        want_v = Vector((0, 0, -1))
        want_v = (want_v - axis * want_v.dot(axis)).normalized()
        ang = across.angle(want_v)
        if across.cross(want_v).dot(axis) < 0:
            ang = -ang
        rotate_bone_world(rig, f"lowerarm_{side}", Quaternion(axis, ang * 0.45))
        hh, ht = bone_pts(rig, f"hand_{side}")
        axis = (ht - hh).normalized()
        ia, _ = bone_pts(rig, f"index_01_{side}")
        pa, _ = bone_pts(rig, f"pinky_01_{side}")
        across = pa - ia
        across = (across - axis * across.dot(axis)).normalized()
        want_v = Vector((0, 0, -1))
        want_v = (want_v - axis * want_v.dot(axis)).normalized()
        ang = across.angle(want_v)
        if across.cross(want_v).dot(axis) < 0:
            ang = -ang
        rotate_bone_world(rig, f"hand_{side}", Quaternion(axis, ang))
        # close the fingers toward the palm (the side of the hand that faces the chest, +Y)
        hh, ht = bone_pts(rig, f"hand_{side}")
        hdir = (ht - hh).normalized()
        ia, _ = bone_pts(rig, f"index_01_{side}")
        pa, _ = bone_pts(rig, f"pinky_01_{side}")
        across = (pa - ia).normalized()
        pn = hdir.cross(across).normalized()
        if pn.y < 0:
            pn = -pn
        m1, _ = bone_pts(rig, f"middle_01_{side}")
        palm = 0.5 * (hh + m1) + pn * 0.035

        def curl(bname, deg, ax):
            pb = rig.pose.bones[bname]
            pb.rotation_mode = "QUATERNION"
            q0 = pb.rotation_quaternion.copy()
            best = None
            for sg in (1.0, -1.0):
                pb.rotation_quaternion = q0.copy()
                bpy.context.view_layer.update()
                rotate_bone_world(rig, bname, Quaternion(ax, math.radians(sg * deg)))
                d = ((rig.matrix_world @ pb.tail) - palm).length
                if best is None or d < best[0]:
                    best = (d, pb.rotation_quaternion.copy())
            pb.rotation_quaternion = best[1]
            bpy.context.view_layer.update()

        for finger in ("index", "middle", "ring", "pinky"):
            for i, deg in enumerate((70.0, 86.0, 62.0), start=1):
                curl(f"{finger}_0{i}_{side}", deg, across)
        for i, deg in enumerate((38.0, 46.0, 40.0), start=1):
            bn = f"thumb_0{i}_{side}"
            th, tt = bone_pts(rig, bn)
            ax = (tt - th).normalized().cross((palm - th).normalized())
            ax = ax.normalized() if ax.length > 1e-4 else hdir
            curl(bn, deg, ax)
    bpy.context.view_layer.update()


# ---------------------------------------------------------------------------------------------------------------
def build():
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.rigservice import RigService

    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)

    area = load_gallery_layout()
    king = find_solid(area, KING_NAME)
    plinth = find_solid(area, PLINTH_NAME)
    H = float(king["size"][1])
    kx, ky, kz = king["centre"]
    sole_y = ky - 0.5 * H
    plinth_top = plinth["centre"][1] + 0.5 * plinth["size"][1]
    assert abs(sole_y - plinth_top) < 1e-6, (sole_y, plinth_top)
    base_bl = three_to_blender(kx, sole_y, kz)
    print(f"[king6] MEASURED from world/layout.json: x={kx} z={kz} soles y={sole_y:.3f} plinth top y={plinth_top:.3f} H={H}")

    basemesh = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True,
                                         feet_on_ground=False, scale=0.1)
    apply_targets(basemesh)
    rig = HumanService.add_builtin_rig(basemesh, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, basemesh)
    for m in basemesh.modifiers:
        if m.type == "MASK":
            m.show_viewport = False
    bpy.context.view_layer.update()

    gnames = {g.index: g.name for g in basemesh.vertex_groups}
    gidx = {g.name: g.index for g in basemesh.vertex_groups}

    def eval_positions():
        dg = bpy.context.evaluated_depsgraph_get()
        ob = basemesh.evaluated_get(dg)
        me = ob.to_mesh()
        co = [v.co.copy() for v in me.vertices]
        ob.to_mesh_clear()
        return co

    # ---- the unposed base: landmarks of the head and the soles, in the base's own metres -----------------------
    rest = eval_positions()
    verts = basemesh.data.vertices

    def in_group(v, name):
        gi = gidx.get(name)
        return gi is not None and any(g.group == gi and g.weight > 0.5 for g in v.groups)

    def dominant(v):
        best, bw = None, 0.0
        for g in v.groups:
            n = gnames[g.group]
            if n in rig.pose.bones and g.weight > bw:
                best, bw = n, g.weight
        return best

    body_ids = [v.index for v in verts if in_group(v, "body")]
    dom = {i: dominant(verts[i]) for i in body_ids}
    eye_groups = [n for n in gidx if "eye" in n.lower() and "helper" in n.lower() and "lash" not in n.lower() and "brow" not in n.lower()]
    print("[king6] eye helper groups:", eye_groups)
    eye_ids = {n: [v.index for v in verts if in_group(v, n)] for n in eye_groups}
    z_min = min(rest[i].z for i in body_ids)
    head_ids = [i for i in body_ids if dom[i] == "head"]
    lips = [i for i in body_ids if in_group(verts[i], "lips")]
    z_mouth = sum(rest[i].z for i in lips) / len(lips)
    eye_c = {}
    for n, ids in eye_ids.items():
        if ids:
            c = sum((rest[i] for i in ids), Vector()) / len(ids)
            eye_c[n] = c
    z_eyes = sum(c.z for c in eye_c.values()) / max(1, len(eye_c))
    eye_x = max(abs(c.x) for c in eye_c.values())
    # the face's centre line
    prof = sorted([rest[i] for i in head_ids if abs(rest[i].x) < 0.004], key=lambda p: p.z)
    front = [p for p in prof if p.y < -0.06]
    # chin: the lowest point of the centre line that still lies forward of the throat
    y_lip = min(p.y for p in front if abs(p.z - z_mouth) < 0.012)
    chin_c = [p for p in front if p.z < z_mouth - 0.02 and p.y < y_lip + 0.035]
    z_chin = min(p.z for p in chin_c)
    y_chin = min(p.y for p in chin_c)
    # brow: the most forward point of the centre line just above the eyes
    brow_c = [p for p in front if z_eyes + 0.004 < p.z < z_eyes + 0.035]
    z_brow = min(brow_c, key=lambda p: p.y).z
    nose_c = [p for p in front if z_mouth < p.z < z_eyes]
    nose_tip = min(nose_c, key=lambda p: p.y)
    z_top = max(rest[i].z for i in head_ids)
    hb_head, hb_tail = bone_pts(rig, "head")
    y_piv = hb_head.y
    print(f"[king6] base landmarks (base metres above soles): chin {z_chin - z_min:.3f} mouth {z_mouth - z_min:.3f} "
          f"nose tip {nose_tip.z - z_min:.3f} eyes {z_eyes - z_min:.3f} brow {z_brow - z_min:.3f} top {z_top - z_min:.3f}")

    # ---- the map from the base's metres to the king's (soles at 0, x to the viewer's right, face to -y) --------
    Zc = SHEET["chin"] * H
    z_b = z_chin - 0.004
    z_a = z_chin - 0.050
    loc_b = Zc - (z_chin - z_b) * HS
    SZ = (loc_b - (z_b - z_a) * 0.5 * HS) / ((z_a - z_min) + 0.5 * (z_b - z_a))
    loc_a = (z_a - z_min) * SZ
    print(f"[king6] body scale: x {BX} y {BY} z {SZ:.3f}; head scale {HS}")

    def smooth(t):
        t = max(0.0, min(1.0, t))
        return t * t * (3 - 2 * t)

    def to_local(p):
        if p.z <= z_a:
            return Vector((p.x * BX, p.y * BY, (p.z - z_min) * SZ))
        if p.z >= z_b:
            return Vector((p.x * HS, y_piv * BY + (p.y - y_piv) * HS, loc_b + (p.z - z_b) * HS))
        t = (p.z - z_a) / (z_b - z_a)
        s = smooth(t)
        sx = BX + (HS - BX) * s
        sy = BY + (HS - BY) * s
        return Vector((p.x * sx, y_piv * BY + (p.y - y_piv) * sy, loc_a + (loc_b - loc_a) * t))

    def to_raw(p):  # for points of the body below the neck only
        return Vector((p.x / BX, p.y / BY, z_min + p.z / SZ))

    # ---- pose ---------------------------------------------------------------------------------------------------
    FING = ("index", "middle", "ring", "pinky", "thumb", "hand")
    adj = {"l": Vector((0, 0, 0)), "r": Vector((0, 0, 0))}
    thick, hand_scale = FOREARM_THICK, HAND_SCALE
    want_c = {"l": (SHEET["fist_staff_x"] * H, SHEET["fist_staff"] * H), "r": (SHEET["fist_rope_x"] * H, SHEET["fist_rope"] * H)}
    tight = {}
    for it in range(6):
        pose(rig, to_raw, adj, thick, hand_scale)
        posed = eval_positions()
        lm = {}
        for b in ("upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r"):
            h, t = bone_pts(rig, b)
            lm[b] = (to_local(h), to_local(t))
        fw_all, aw_all = [], []
        for side in ("l", "r"):
            # the fist as the sheet shows it: fingers and palm, seen from the front
            fp = [to_local(posed[i]) for i in body_ids if (dom[i] or "").startswith(FING) and (dom[i] or "").endswith("_" + side)]
            fgr = [q for q, i in ((to_local(posed[i]), i) for i in body_ids if (dom[i] or "").endswith("_" + side) and (dom[i] or "").startswith(FING[:4]))]
            x0, x1 = min(q.x for q in fgr), max(q.x for q in fgr)
            z0, z1 = min(q.z for q in fgr), max(q.z for q in fgr)
            hz0, hz1 = min(q.z for q in fp), max(q.z for q in fp)   # the whole fist as the front view shows it
            # the fist's place: the middle of the closed fingers with the palm's knuckle end
            czm = 0.5 * (z0 + z1)
            # across, the fist is what the sheet shows of it: the back of the hand with the fingers, from knuckles to wrist
            hx0, hx1 = min(q.x for q in fp), max(q.x for q in fp)
            cxm = 0.5 * (hx0 + hx1)
            x0, x1 = hx0, hx1
            tight[side] = {"x": cxm / H, "z": czm / H, "w": (x1 - x0) / H, "h": (z1 - z0) / H}
            fw_all.append(hz1 - hz0)
            # the forearm's width seen from the front, at its middle
            a, b = lm[f"lowerarm_{side}"]
            ax2 = Vector((b.x - a.x, b.z - a.z))
            ln = ax2.length
            ax2 /= ln
            ds = []
            for i in body_ids:
                if dom[i] == f"lowerarm_{side}":
                    q = to_local(posed[i])
                    r2 = Vector((q.x - a.x, q.z - a.z))
                    u = r2.dot(ax2) / ln
                    if 0.35 < u < 0.65:
                        ds.append(r2.x * ax2.y - r2.y * ax2.x)
            aw_all.append(max(ds) - min(ds))
            ex = want_c[side][0] - cxm
            ez = want_c[side][1] - czm
            adj[side] = adj[side] + Vector((ex / BX, 0.0, ez / SZ)) * 0.9
        tight["fist_h"] = sum(fw_all) / 2 / H
        tight["forearm_w"] = sum(aw_all) / 2 / H
        print(f"[king6] pose pass {it}: fists {tight['l']} {tight['r']} forearm width {tight['forearm_w']:.4f} fist height {tight['fist_h']:.4f} "
              f"thick {thick:.3f} hand {hand_scale:.3f}")
        if it < 5:
            thick = max(0.8, min(1.8, thick * SHEET["forearm_w"] / tight["forearm_w"]))
            hand_scale = max(0.9, min(1.9, hand_scale * SHEET["fist_w"] / tight["fist_h"]))
    grips = {}
    for side in ("l", "r"):
        pts_i = [bone_pts(rig, f"index_0{i}_{side}")[0] for i in (1, 2, 3)] + [bone_pts(rig, f"index_03_{side}")[1]]
        pts_p = [bone_pts(rig, f"pinky_0{i}_{side}")[0] for i in (1, 2, 3)] + [bone_pts(rig, f"pinky_03_{side}")[1]]
        ci = to_local(sum(pts_i, Vector()) / 4)
        cp = to_local(sum(pts_p, Vector()) / 4)
        grips[side] = (ci, cp)

    head_split_y = to_local(Vector((0, max(rest[i].y for i in body_ids if in_group(verts[i], "ears")), z_eyes))).y
    # ---- the base's mesh: keep the head with its neck, the eyes, the forearms and the hands --------------------
    ARM = ("lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb")
    keep = set()
    for i in body_ids:
        d = dom[i] or ""
        if d in ("head", "neck_01") or d.startswith(ARM):
            keep.add(i)
    for ids in eye_ids.values():
        keep.update(ids)
    bm = bmesh.new()
    PARTS = ["other", "head", "fist", "lowerarm", "upperarm", "robe", "cap", "tower", "beard", "staff", "rope", "cuff", "uraeus", "moustache"]
    play = bm.verts.layers.int.new("part")

    class PartMap:
        def __setitem__(self, v, name):
            v[play] = PARTS.index(name)

    part_of = PartMap()
    vmap = {}
    for i in sorted(keep):
        vmap[i] = bm.verts.new(to_local(posed[i]))
    human_faces = 0
    for poly in basemesh.data.polygons:
        if all(v in vmap for v in poly.vertices):
            try:
                bm.faces.new([vmap[v] for v in poly.vertices])
                human_faces += 1
            except ValueError:
                pass
    bm.verts.ensure_lookup_table()
    for i, v in vmap.items():
        d = dom.get(i) or "eye"
        part_of[v] = "head" if d in ("head", "neck_01", "eye") else ("fist" if not d.startswith(("lowerarm", "upperarm")) else d[:8])
    print(f"[king6] base faces kept: {human_faces}")
    # one level of smoothing subdivision on the face only, so it holds a close view
    hid = PARTS.index("head")
    z_lo_face = (SHEET["mouth"] - 0.010) * H
    z_hi_face = (SHEET["cap_front_edge"] + 0.006) * H
    # ... and only as far out as the eyes' outer corners and the nose's wings reach (triangles near King 1's)
    x_face = 0.041 * H
    face_edges = [e for e in bm.edges if all(v[play] == hid and v.co.y < head_split_y - 0.06 and z_lo_face < v.co.z < z_hi_face and abs(v.co.x) < x_face for v in e.verts)]
    bmesh.ops.subdivide_edges(bm, edges=face_edges, cuts=1, use_grid_fill=True, smooth=1.0)
    for v in bm.verts:
        if v[play] == 0:
            v[play] = hid
    # the skull's top stands inside the closed cap: not kept
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v[play] == hid and v.co.z > (SHEET["cap_front_edge"] + 0.022) * H], context="VERTS")

    # The neck stands behind the beard: on the sheet the outline's narrowest row there is the beard's (0.083 of H at
    # 0.74, measure_widths.py), so the base's neck is drawn in under the jaw.
    z_nk1, z_nk0 = 0.764 * H, 0.744 * H
    for v in bm.verts:
        if v[play] == hid and v.co.z < z_nk1:
            wn = smooth(max(0.0, min(1.0, (z_nk1 - v.co.z) / (z_nk1 - z_nk0))))
            v.co.x *= 1.0 - 0.42 * wn

    # Dec 3, 1:56 PM MT (the lead, follow-up 13, item 2; measure_face_forms.py on the maps' front still): the outline
    # under the ears stood 0.0080 to 0.0095 H narrower than the sheet's at 0.775 to 0.765 H (0.0862, 0.0831, 0.0816
    # against 0.0942, 0.0926, 0.0911), and at the ears' height 0.0015 to 0.0032 H broader (0.1167, 0.1152, 0.1129,
    # 0.1091 at 0.800 to 0.785 H against 0.1152, 0.1128, 0.1097, 0.1066). The jaw's sides are moved out by 0.0046 H
    # each (the ears stay), and the ears are drawn in toward the head by up to 16 % of their reach.
    JAW_OUT = 0.0046 * H
    ear_moved = 0
    # follow-up 15, item 4 (the outline at 0.800 H 0.0015 H broad: 0.1167 against 0.1152; at 0.795 and 0.790 H 0.0009
    # broad, at 0.785 H 0.0006 narrow; measure_face_forms.py on the maps' front still). The outline there is the ears';
    # their reach is drawn in by what each row lacks (the table's factors reckoned from those four rows).
    EAR_IN = ((0.770, 0.0), (0.776, 0.30), (0.780, 0.55), (0.785, 0.74), (0.790, 1.28), (0.795, 1.04), (0.800, 0.81), (0.806, 0.25), (0.812, 0.0))
    for v in bm.verts:
        if v[play] != hid:
            continue
        zh, xa = v.co.z / H, abs(v.co.x) / H
        sg = 1.0 if v.co.x > 0 else -1.0
        if xa > 0.047 and 0.770 <= zh <= 0.812:        # the ears: what stands farther out than the cheeks at their height
            k_ = 0.0
            for (z0_, k0_), (z1_, k1_) in zip(EAR_IN[:-1], EAR_IN[1:]):
                if z0_ <= zh <= z1_:
                    k_ = k0_ + (k1_ - k0_) * (zh - z0_) / (z1_ - z0_)
                    break
            v.co.x = sg * (0.047 + (xa - 0.047) * (1.0 - 0.16 * k_)) * H
            ear_moved += 1 if k_ > 0.0 else 0
        elif 0.742 < zh < 0.7815:
            wz_ = smooth(min(1.0, (0.7815 - zh) / 0.0050)) * smooth(min(1.0, (zh - 0.742) / 0.018))
            wx_ = smooth(max(0.0, min(1.0, (xa - 0.020) / 0.016)))
            v.co.x += sg * JAW_OUT * wz_ * wx_
            # follow-up 14, item 6: at 0.775 H the outline stood 0.0019 H narrow (0.0923 against 0.0942): 0.0011 H more each side there
            v.co.x += sg * 0.0011 * H * math.exp(-((zh - 0.7755) / 0.0022) ** 2) * wx_

    print(f"[king6] ears: {ear_moved} points drawn in toward the head")

    L = {  # the head's landmarks in the king's frame
        "chin": to_local(Vector((0, y_chin, z_chin))),
        "mouth": to_local(Vector((0, y_lip, z_mouth))),
        "eyes": to_local(Vector((eye_x, 0, z_eyes))),
        "brow": to_local(Vector((0, 0, z_brow))),
        "nose_tip": to_local(nose_tip),
        "top": to_local(Vector((0, 0, z_top))),
    }
    head_loc = [to_local(rest[i]) for i in head_ids]
    hx = max(abs(p.x) for p in head_loc)
    hy0 = min(p.y for p in head_loc)
    hy1 = max(p.y for p in head_loc)
    head_cy = 0.5 * (hy0 + hy1)

    def head_half_w(z0, z1, ymax=None):
        xs = [abs(p.x) for p in head_loc if z0 <= p.z <= z1 and (ymax is None or p.y < ymax)]
        return max(xs) if xs else 0.0

    ears = [to_local(rest[i]) for i in body_ids if in_group(verts[i], "ears")]
    ear_top = max(p.z for p in ears)
    ear_front_y = min(p.y for p in ears)
    face_half = head_half_w(L["mouth"].z, L["eyes"].z, ymax=ear_front_y)
    temple_half = head_half_w(L["brow"].z, L["brow"].z + 0.05, ymax=ear_front_y + 0.05)
    print(f"[king6] head in the king's frame: chin {L['chin'].z / H:.3f} mouth {L['mouth'].z / H:.3f} eyes {L['eyes'].z / H:.3f} "
          f"brow {L['brow'].z / H:.3f} skull top {L['top'].z / H:.3f} half width with ears {hx / H:.4f} face {face_half / H:.4f}")

    # ---- the robe: one closed shell from the neck to the hem, then the foot block ------------------------------
    NSEG = 44
    # Dec 3, 9:52 AM MT: a ring at 0.726 H. Between the rings at 0.730 and 0.722 the shell ran straight and stood 0.0054 H
    # wider than the sheet at 0.725 (0.1642 against 0.1588, widths_built.json): the one row of the shoulders' line
    # that differed by more than 0.005 H. The rows at 0.740 and 0.735 had differed by the staff's top beside the neck,
    # which the mesh's measure counted and the sheet's did not (measure_mesh_widths.py leaves the staff out now).
    # Without the staff the mesh stood 0.013 H narrower than the sheet at 0.740 (0.0703, the beard alone, against
    # 0.0833) and 0.0057 H wider at 0.735 (0.1076 against 0.1019): the shell's top ring is 0.0472 H half wide now
    # (0.050 before) and one ring is added over it at 0.741 H, 0.0405 H half wide.
    zs = [0.741, 0.736, 0.730, 0.726, 0.722, 0.7136, 0.705, 0.697, 0.6887, 0.676, 0.6638, 0.645, 0.6265, 0.600, 0.5767, 0.558,
          0.5393, 0.527, 0.515, 0.502, 0.4895, 0.477, 0.4521, 0.425, 0.400, 0.365, 0.3276, 0.290, 0.2654, 0.228,
          0.2031, 0.1658, 0.1284, 0.108, 0.094]
    body_cy = -0.02
    rings = []
    for z in zs:
        a = lerp_table(ROBE_HALF, z) * H
        f = lerp_table(ROBE_DEPTH, z, 1) * H
        b = lerp_table(ROBE_DEPTH, z, 2) * H
        rings.append(superellipse_ring(0.0, body_cy, z * H, a, f, b, NSEG, exp=robe_exp(z)))
    hem_a = lerp_table(ROBE_HALF, 0.094) * H
    hem_f = lerp_table(ROBE_DEPTH, 0.094, 1) * H
    hem_b = lerp_table(ROBE_DEPTH, 0.094, 2) * H
    # the hem's step, then the foot block (one shrouded block, wider and deeper to the front at the sole)
    fa0 = 0.5 * SHEET["foot_block_w"] * H
    fa1 = 0.5 * SHEET["foot_block_bottom_w"] * H
    # The sheet's foot block is a wedge: a flat sole, a top that slopes straight down to the front from the hem, an
    # upright toe face, square in plan, wider than deep. Width at the hem and at the sole and the height are the
    # sheet's (measure_sheet.py); the reach to the front and the toe face's height are CHOSEN (one view).
    FOOT_REACH, TOE_H = 0.196, 0.030 * H
    FOOT_W = {0.080: 0.1655, 0.062: 0.1670, 0.044: 0.1720}
    foot_depth = hem_f + FOOT_REACH + hem_b + 0.008      # front to back at the sole, metres
    print(f"[king6] foot block: width at the sole {2 * fa1 / H:.4f} H, front to back at the sole {foot_depth / H:.4f} H, toe face {TOE_H / H:.4f} H high")
    # the top is one straight slope from under the hem to the toe face's upper edge, and that edge is kept sharp
    for zf_, wq, ex in ((0.090, 0.0, 3.4), (0.080, 0.107, 3.8), (0.062, 0.429, 4.2), (0.044, 0.75, 4.5)):
        # widths by the sheet's rows (measure_foot.py, foot_table.json): 0.165 to 0.168 H from 0.090 down to 0.050 H,
        # widening to 0.175 at 0.030 H; a straight widening from the hem stood up to 0.0073 H too wide there
        aq = (hem_a + 0.003) if zf_ > 0.085 else 0.5 * FOOT_W[zf_] * H
        rings.append(superellipse_ring(0.0, body_cy, zf_ * H, aq, hem_f + 0.012 + (FOOT_REACH - 0.018) * wq, hem_b + 0.006 * wq, NSEG, exp=ex))
    rings.append(superellipse_ring(0.0, body_cy, TOE_H, fa1, hem_f + FOOT_REACH, hem_b + 0.008, NSEG, exp=4.5))
    rings.append(superellipse_ring(0.0, body_cy, 0.010, fa1, hem_f + FOOT_REACH, hem_b + 0.008, NSEG, exp=4.5))
    rings.append(superellipse_ring(0.0, body_cy, 0.0, fa1 - 0.010, hem_f + FOOT_REACH - 0.010, hem_b - 0.002, NSEG, exp=4.5))
    rings = list(reversed(rings))  # bottom to top
    robe_v = loft(bm, rings, cap_bottom=True, cap_top=True)
    for ring in robe_v:
        for v in ring:
            part_of[v] = "robe"

    for side, sgn in (("l", 1.0), ("r", -1.0)):
        el = lm[f"lowerarm_{side}"][0]
        r0, r1 = 0.039 * H, 0.031 * H
        # Dec 3, 9:52 AM MT, CHOSEN (depth, one view): the sheet's upper arms are full round arms with a clear crease
        # to the chest; here they stood 2.5 mm proud of the chest's front and read from the aisle as thin, the
        # shoulders as narrow. They stand 20 mm further to the front now; the front outline is the same.
        sh = Vector((sgn * (lerp_table(ROBE_HALF, 0.676) * H - r0), -0.155, 0.676 * H))
        el2 = Vector((sgn * (lerp_table(ROBE_HALF, el.z / H) * H - r1), -0.165, el.z))
        axis = (el2 - sh).normalized()
        apts, arads = [], []
        for k in range(9):                      # the shoulder's round cap: a half ball in nine rings (five to follow-up 14, item 4)
            ang = 0.5 * math.pi * k / 8
            apts.append(sh - axis * (r0 * math.cos(ang)))
            arads.append(max(0.010, r0 * math.sin(ang)))
        for i in range(1, 6):                   # the straight part needs no more than five steps
            apts.append(sh + (el2 - sh) * (i / 5))
            arads.append(r0 + (r1 - r0) * (i / 5))
        for k in range(1, 5):                   # the elbow's end, round as well
            ang = 0.5 * math.pi * k / 4
            apts.append(el2 + axis * (r1 * math.sin(ang)))
            arads.append(max(0.010, r1 * math.cos(ang)))
        NPT = len(apts)

        def rad(t, NPT=NPT, arads=arads):
            return arads[max(0, min(NPT - 1, int(round(t * (NPT - 1)))))]

        n0 = len(bm.verts)
        # Dec 3, 2:43 PM MT (follow-up 14, item 4: flat facets with hard edges on the upper arms): 20 sides (10 before)
        tube(bm, apts, rad, segs=20)
        bm.verts.ensure_lookup_table()
        for v in bm.verts[n0:]:
            part_of[v] = "upperarm"

    # ---- the crown: a flared cap as one closed shape, its lower edge by the brow; the tower on its flat top -----
    # the band's lower edge, level, at the sheet's height: the sheet shows a strip of forehead between band and brows
    z_cap_front = max(L["brow"].z + 0.0065 * H, (SHEET["cap_front_edge"] - 0.0015) * H)
    # at the sides the band comes down toward the ears, as the sheet's outline has it (0.826 H there)
    z_cap_side = min(z_cap_front - 0.003 * H, (SHEET["cap_side_edge"] + 0.004) * H)
    z_cap_back = z_cap_side - 0.012 * H
    z_cap_top = SHEET["tower_base"] * H
    cap_a0 = max(0.5 * SHEET["cap_bottom_w"] * H, temple_half + 0.012)
    cap_a1 = 0.5 * SHEET["cap_top_w"] * H
    head_ry = 0.5 * (hy1 - hy0)
    cap_d0 = head_ry + 0.014
    cap_d1 = cap_d0 * (cap_a1 / cap_a0) * 0.96
    NC = 48

    def edge_z(th):
        c = math.cos(th)
        if c >= 0:  # front half: from the brow down to the ears
            return z_cap_side + (z_cap_front - z_cap_side) * smooth(c ** 1.2)
        return z_cap_side + (z_cap_back - z_cap_side) * smooth(-c)

    cap_rings = []
    # inside lip, band, flared wall, top
    cap_rings.append(superellipse_ring(0, head_cy, 0, cap_a0 - 0.02, cap_d0 - 0.02, cap_d0 - 0.02, NC, exp=2.0, zfn=lambda th: edge_z(th) + 0.012))
    cap_rings.append(superellipse_ring(0, head_cy, 0, cap_a0 + 0.006, cap_d0 + 0.006, cap_d0 + 0.006, NC, exp=2.0, zfn=edge_z))
    band_h = 0.0085 * H
    cap_rings.append(superellipse_ring(0, head_cy, 0, cap_a0 + 0.008, cap_d0 + 0.008, cap_d0 + 0.008, NC, exp=2.0, zfn=lambda th: edge_z(th) + band_h))
    cap_rings.append(superellipse_ring(0, head_cy, 0, cap_a0, cap_d0, cap_d0, NC, exp=2.0, zfn=lambda th: edge_z(th) + band_h + 0.004))
    for t in (0.2, 0.4, 0.6, 0.8, 0.93, 1.0):
        w = t  # the sheet's wall flares straight
        a = cap_a0 + (cap_a1 - cap_a0) * w
        d = cap_d0 + (cap_d1 - cap_d0) * w
        cap_rings.append(superellipse_ring(0, head_cy, 0, a, d, d, NC, exp=2.0,
                                           zfn=lambda th, t=t: (edge_z(th) + band_h + 0.004) * (1 - t) + z_cap_top * t))
    cap_rings.append(superellipse_ring(0, head_cy, z_cap_top + 0.004, cap_a1 - 0.012, cap_d1 - 0.012, cap_d1 - 0.012, NC, exp=2.0))
    cap_v = loft(bm, cap_rings, cap_bottom=True, cap_top=True)
    for ring in cap_v:
        for v in ring:
            part_of[v] = "cap"
    # the tower: three stepped tiers of square plan as one closed shape, merlons on the top tier
    t1 = 0.5 * SHEET["tower_base_w"] * H
    t2 = 0.5 * SHEET["tower_mid_w"] * H
    t3 = 0.5 * SHEET["tower_top_w"] * H
    zt0, zt1, zt2, zt3, ztop = z_cap_top, SHEET["tower_tier1_top"] * H, SHEET["tower_tier2_top"] * H, SHEET["merlon_base"] * H, H

    def sq(hw, z):
        return [(-hw, head_cy - hw, z), (hw, head_cy - hw, z), (hw, head_cy + hw, z), (-hw, head_cy + hw, z)]

    # Battlements on every tier, as the sheet has them: each upper tier's wall starts a little inside its width, and
    # merlons stand at the lower tier's own edge in front of it, so the gaps between them are open notches. The tiers' widths and
    # heights stay the sheet's. CHOSEN: four merlons a side on the two lower tiers and their height (0.010 H); the
    # top tier's three a side are the sheet's runs.
    mh = 0.010 * H
    hw1, hw2a, hw2b, hw3a = 0.5 * 0.0895 * H, 0.5 * 0.0833 * H, 0.5 * 0.0810 * H, 0.5 * 0.0786 * H
    hw2b += 0.001 * H   # keeps the middle tier's measured width at the sheet's
    core1, core2 = hw2a - 0.002 * H, hw3a - 0.003 * H   # the upper tier's wall starts here, behind the merlons, open above
    tv = loft(bm, [sq(0.5 * 0.0926 * H, zt0 - 0.01), sq(hw1, zt1 - mh), sq(core1, zt1 - mh),
                   sq(hw2b, zt2 - mh), sq(core2, zt2 - mh), sq(t3, zt3)], cap_bottom=True, cap_top=True)
    n0 = len(bm.verts)
    for hw_t, z_t, mw_t in ((hw1, zt1, 0.0150 * H), (hw2b, zt2, 0.0135 * H)):
        NM = 4
        cs_t = [-hw_t + 0.5 * mw_t + i * (2 * hw_t - mw_t) / (NM - 1) for i in range(NM)]
        for ix, mx in enumerate(cs_t):
            for iy, my_ in enumerate(cs_t):
                if 0 < ix < NM - 1 and 0 < iy < NM - 1:
                    continue
                box(bm, (mx - 0.5 * mw_t, head_cy + my_ - 0.5 * mw_t, z_t - mh - 0.003), (mx + 0.5 * mw_t, head_cy + my_ + 0.5 * mw_t, z_t))
    mw = 0.0165 * H  # three merlons a side by the sheet's runs: 0.0165 wide, gaps 0.0105
    cs = [-t3 + 0.5 * mw, 0.0, t3 - 0.5 * mw]
    for ix, mx in enumerate(cs):
        for iy, my in enumerate(cs):
            if ix == 1 and iy == 1:
                continue
            box(bm, (mx - 0.5 * mw, head_cy + my - 0.5 * mw, zt3 - 0.004), (mx + 0.5 * mw, head_cy + my + 0.5 * mw, ztop))
    bm.verts.ensure_lookup_table()
    for ring in tv:
        for v in ring:
            part_of[v] = "tower"
    for v in bm.verts[n0:]:
        part_of[v] = "tower"

    # the cobra on the cap's front: one closed shape, proud of the wall
    def cap_front_y(z):
        zb = z_cap_front + band_h + 0.004
        t = max(0.0, min(1.0, (z - zb) / (z_cap_top - zb)))
        return head_cy - (cap_d0 + (cap_d1 - cap_d0) * t)

    n0 = len(bm.verts)
    ur = []
    for zf, hw, pr in ((0.8445, 0.0050, 0.012), (0.850, 0.0058, 0.020), (0.858, 0.0085, 0.024), (0.866, 0.0105, 0.026), (0.873, 0.0100, 0.030),
                       (0.878, 0.0070, 0.040), (0.882, 0.0048, 0.046), (0.885, 0.0030, 0.040)):
        yf = cap_front_y(zf * H)
        hw *= H
        ur.append([(-hw, yf + 0.01, zf * H), (-hw * 0.6, yf - pr, zf * H), (hw * 0.6, yf - pr, zf * H), (hw, yf + 0.01, zf * H)])
    loft(bm, ur, cap_bottom=True, cap_top=True)
    # the moustache: one arched roll over the upper lip
    mz, my = L["mouth"].z, L["mouth"].y
    # Dec 3, 8:53 PM MT (the lead, follow-up 15, item 3: wide, open-looking thick lips; the sheet's mouth is small,
    # calm and closed under a moustache band that runs into the beard). Seen on the sheet, unmarked: the moustache
    # is a band of curls from under the nose down to the lips' line; it covers the upper lip; under it stands the
    # lower lip alone, about 0.024 H wide. The roll stood 0.0062 H over the lips' line and 0.0031 H in front of the
    # lip, so the upper lip and a dark gap showed under it. It now lies on the upper lip (its middle 0.0032 H over
    # the lips' line, its lower edge on that line, its front 0.0012 H in front of the lip's), a little thicker; its ends droop
    # 0.0100 H into the beard. Depths CHOSEN.
    # Dec 3, 9:38 PM MT (the lead, follow-up 16, item 2: the curl shell's strip on the upper lip is to be a sculpted
    # moustache that flows cleanly into the beard). The round roll under a shell of curls is replaced by one sculpted
    # band, bare of the shell: from the lips' line (its lower edge 0.0003 H over it) up to under the nose, 0.0080 H
    # high beside the middle, parted by a shallow notch under the nose, 0.0028 H deep to the front; each half thins
    # toward its end and droops 0.0105 H past the mouth's corner, where it dives under the beard's curls. Its strands
    # are in the normal map (bake_king6.py). Heights and depths CHOSEN from one view.
    MOU_HW, MOU_DROOP = 0.0215 * H, 0.0105 * H

    def mou_av(u):                            # the band's half height at u (0 the middle, 1 its end)
        u = min(1.0, abs(u))
        return 0.0040 * H * (1.0 - 0.18 * math.exp(-(u / 0.10) ** 2)) * (1.0 - 0.72 * u ** 2.4)

    def mou_zc(u):                            # its middle line's height: the lower edge stays on the lips' line
        u = min(1.0, abs(u))
        return mz + 0.0003 * H + 0.0040 * H * (1.0 - 0.72 * u ** 2.4) - MOU_DROOP * u ** 2.2

    mrings = []
    NM = 17
    for i in range(NM):
        u = -1.0 + 2.0 * i / (NM - 1)
        c_ = Vector((u * MOU_HW, my + 0.0063 + 0.052 * u * u, mou_zc(u)))
        sl_ = (mou_zc(min(1.0, u + 0.01)) - mou_zc(max(-1.0, u - 0.01))) / ((min(1.0, u + 0.01) - max(-1.0, u - 0.01)) * MOU_HW)
        t_ = Vector((1.0, 0.0, sl_)).normalized()
        up_ = Vector((-t_.z, 0.0, t_.x))
        av_, ad_ = mou_av(u), 0.0020 * H * (1.0 - 0.62 * abs(u) ** 2.4)   # follow-up 16, second build: 0.0020 H deep (0.0028 in the first read as a lip from below in the hall), CHOSEN
        mrings.append([c_ + up_ * (av_ * math.cos(a_)) + Vector((0.0, -1.0, 0.0)) * (ad_ * math.sin(a_))
                       for a_ in [2.0 * math.pi * k_ / 8 for k_ in range(8)]])
    loft(bm, mrings, cap_bottom=True, cap_top=True)
    bm.verts.ensure_lookup_table()
    for v in bm.verts[n0:]:
        part_of[v] = "uraeus"

    # ---- the beard: one closed wedge from under the lower lip and along the jaw down to its squared end ----------
    z_bb = SHEET["beard_bottom"] * H
    z_ft = L["mouth"].z - 0.011 * H          # under the lower lip
    # measure_face.py (face_table.json): the beard's carved field begins at 0.776 to 0.777 H at 0.022 H from the middle
    # line, at 0.776 at 0.030, 0.780 at 0.034, 0.781 to 0.787 at 0.038 and 0.784 at 0.042, and climbs to the ear from there
    z_st = L["mouth"].z + 0.022 * H            # the beard's edge on the cheeks, toward the ears
    z_mo = L["mouth"].z + 0.0050 * H           # where the beard meets the moustache's ends beside the mouth
    y_face = L["mouth"].y
    a_top = face_half + 0.004
    a_chin = 0.5 * SHEET["beard_w_at_chin"] * H
    a_bot = 0.5 * SHEET["beard_bottom_w"] * H
    NB = 32
    y_back_top = ear_front_y + 0.02
    brings = []
    # The beard grows out of the face: its upper rings are laid on the head's own surface (rays toward the head's
    # axis), the first just under the skin, the next ones standing out of it by a growing offset.
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    bm.verts.index_update()
    # The eyes to the sheet's opening: the base's eye at the add-on's full weight opens 0.0165 H (MEASURED on the mesh);
    # the sheet's is wider. The face round each eye is scaled in the front plane about the eye's middle, full within
    # the eye and fading out before the nose's middle line, the brow and the cheek; the back of the head stays.
    EYE_S = max(1.0, SHEET["eye_open_w"] / 0.0165)
    SOCKET_D, CHEEK_D = 0.0040 * H, 0.0030 * H
    eye_mid = []
    for gname, ids in eye_ids.items():
        ep_ = [to_local(rest[i]) for i in ids]
        if ep_:
            c_ = sum(ep_, Vector()) / len(ep_)
            eye_mid.append((c_, sum((q - c_).length for q in ep_) / len(ep_)))
    if EYE_S > 1.0:
        for v in bm.verts:
            if v[play] != hid:
                continue
            dxs, dzs = 0.0, 0.0
            for c_, er_ in eye_mid:
                ddx, ddz = v.co.x - c_.x, v.co.z - c_.z
                r_ = math.hypot(ddx, ddz)
                R0, R1 = max(0.0100 * H, 1.15 * er_), 0.0270 * H
                w_ = 1.0 - smooth(max(0.0, min(1.0, (r_ - R0) / (R1 - R0))))
                wy_ = 1.0 - smooth(max(0.0, min(1.0, (v.co.y - (c_.y + 0.5 * er_)) / 0.06)))
                dxs += (EYE_S - 1.0) * w_ * wy_ * ddx
                dzs += 0.6 * (EYE_S - 1.0) * w_ * wy_ * ddz      # less in height: the sheet's eye is a long almond
            v.co.x += dxs
            v.co.z += dzs
    # The face's depth, CHOSEN (the sheet is one front view; the lead, Dec 3, 9:52 AM MT): as a carved face has it, the
    # eyes lie in sockets under the brow's ridge (the eye and its lids set back 0.0040 H, the brow and the nose's
    # bridge stay), and the cheekbones stand forward under and outside the eyes (0.0030 H).
    for v in bm.verts:
        if v[play] != hid:
            continue
        dy_ = 0.0
        for c_, er_ in eye_mid:
            ddx, ddz = v.co.x - c_.x, v.co.z - c_.z
            wy_ = 1.0 - smooth(max(0.0, min(1.0, (v.co.y - (c_.y + 0.5 * er_)) / 0.06)))
            r_ = math.hypot(ddx, ddz * (2.0 if ddz > 0 else 1.2))      # the socket ends sooner toward the brow
            R0 = max(0.0085 * H, 1.12 * er_)
            dy_ += SOCKET_D * (1.0 - smooth(max(0.0, min(1.0, (r_ - R0) / (0.0240 * H - R0))))) * wy_
            r2_ = math.hypot(v.co.x - 1.28 * c_.x, v.co.z - (c_.z - 0.0210 * H))
            dy_ -= CHEEK_D * (1.0 - smooth(max(0.0, min(1.0, r2_ / (0.0200 * H))))) * wy_
        v.co.y += dy_
    # Dec 3, 1:56 PM MT (the lead, follow-up 13, item 3: the line between the lips dark to the sides, 0.021 and 0.013 H
    # on the sheet, none on the built face). The lips' seam is cut in as form: the skin within 0.0014 H of the seam's
    # height is set back by up to 0.0032 H, to 0.013 H each side at full depth and out at 0.019 H. Depth CHOSEN.
    lip_cut = 0
    for v in bm.verts:
        if v[play] != hid:
            continue
        xa = abs(v.co.x) / H
        dz_ = (v.co.z - L["mouth"].z) / (0.0010 * H)
        if xa < 0.021 and abs(dz_) < 2.2 and v.co.y < L["mouth"].y + 0.035:
            # follow-up 15: the seam read as an open mouth; it is cut 0.0016 H deep (0.0030 before), full to 0.010 H
            # each side and out at 0.014 H (0.015 and 0.021 before): a closed line under the moustache
            w_ = math.exp(-dz_ * dz_) * (1.0 - smooth(max(0.0, min(1.0, (xa - 0.010) / 0.004))))
            v.co.y += 0.0016 * H * w_
            lip_cut += 1 if w_ > 0.3 else 0
        # ... and the hollow under the lower lip (dark on the sheet's middle line from 0.766 to 0.762 H, none on the built
        # face: measure_face.py), so that the lower lip stands as a lip 0.005 H high over it. Depth CHOSEN.
        dz_ = (v.co.z - (SHEET["mouth"] - 0.0075) * H) / (0.0017 * H)
        if xa < 0.017 and abs(dz_) < 2.2 and v.co.y < L["mouth"].y + 0.035:
            v.co.y += 0.0030 * H * math.exp(-dz_ * dz_) * (1.0 - smooth(max(0.0, min(1.0, (xa - 0.009) / 0.008))))
    print(f"[king6] the lips' seam cut in: {lip_cut} points set back by more than a third of 0.0032 H")
    # Dec 3, 2:43 PM MT (the lead, follow-up 14, item 3: the lips read full and pushed forward; the sheet's mouth is
    # small, closed and calm; the lower lip no further forward than the upper, the lead's choice). MEASURED on the
    # sheet's middle line (measure_mouth.py): dark under the nose from 0.789 to 0.782 H, the lips' line 0.773 to 0.771,
    # the lower lip bright 0.770 to 0.767 (0.004 H high), dark under it 0.766 to 0.762. Built before: no dark row under
    # the nose, the lower lip bright from 0.771 down with no dark row under it.
    up_y = [v.co.y for v in bm.verts if v[play] == hid and 0.7725 * H < v.co.z < 0.7765 * H and abs(v.co.x) < 0.008 * H and v.co.y < L["mouth"].y + 0.02]
    y_up = min(up_y) if up_y else L["mouth"].y
    lip_back, lip_most = 0, 0.0
    for v in bm.verts:
        if v[play] != hid or v.co.y > L["mouth"].y + 0.035:
            continue
        xa, zh = abs(v.co.x) / H, v.co.z / H
        # the lower lip: no point of it stands in front of the upper lip's front (it ends 0.0018 H behind it)
        if 0.7600 < zh < 0.7722 and xa < 0.020:
            w_ = smooth(min(1.0, (0.7722 - zh) / 0.0015)) * smooth(min(1.0, (zh - 0.7600) / 0.0030)) * (1.0 - smooth(max(0.0, min(1.0, (xa - 0.012) / 0.008))))
            y_t = y_up + 0.0004 * H      # follow-up 15: 0.0004 H behind the upper lip's front (0.0018 before: the lip lay in the moustache's shade)
            if v.co.y < y_t:
                lip_most = max(lip_most, (y_t - v.co.y) / H)
                v.co.y += (y_t - v.co.y) * w_
                lip_back += 1
        # the hollow under the lower lip, deeper and nearer the lip: the lip ends at 0.767 H (0.0035 H more, CHOSEN)
        dz_ = (zh - 0.7632) / 0.0018
        if xa < 0.017 and abs(dz_) < 2.2:
            v.co.y += 0.0035 * H * math.exp(-dz_ * dz_) * (1.0 - smooth(max(0.0, min(1.0, (xa - 0.009) / 0.008))))
        # the hollow under the nose: it deepens from 0.790 H down to 0.7825 H and ends on the moustache's upper edge
        # at 0.780 H (0.0040 H deep, CHOSEN); the nose's own tip and underside stay
        if xa < 0.009 and 0.7795 < zh < 0.7900 and v.co.y > y_up - 0.0030 * H:
            pz_ = (0.7900 - zh) / 0.0075 if zh > 0.7825 else (zh - 0.7795) / 0.0030
            v.co.y += 0.0040 * H * smooth(max(0.0, min(1.0, pz_))) * (1.0 - smooth(max(0.0, min(1.0, (xa - 0.004) / 0.005))))
    print(f"[king6] the mouth: the upper lip's front at y {y_up:.4f}; {lip_back} points of the lower lip stood in front of it (by up to {lip_most:.4f} H) and are set back")
    hv, hp, hix = [], [], {}
    for f in bm.faces:
        if all(v[play] == hid for v in f.verts):
            poly = []
            for v in f.verts:
                if v.index not in hix:
                    hix[v.index] = len(hv)
                    hv.append(v.co.copy())
                poly.append(hix[v.index])
            hp.append(poly)
    head_bvh = BVHTree.FromPolygons(hv, hp)
    # Dec 3, 9:52 AM MT: the upper edge without the step. The rings on the face stood 10 mm out of the skin 6 % of the way
    # down and 22 mm at 14 %: a ledge across the cheeks. Now the beard leaves the skin slowly (2, 7 and 16 mm), so its
    # upper edge lies in the cheek and is told by the curls alone.
    # Dec 3, 10:32 AM MT: in the hall the beard's upper slope faced up, away from the fires, and stood as a dark band
    # from ear to ear (read as a grin). The beard lies closer on the cheeks (2, 7 and 16 mm off the skin before).
    # Dec 3, 12:29 PM MT (the lead, follow-up 11: a jagged seam across both cheeks where the beard begins). The first
    # ring stood 4 mm under the skin and the next 1 mm over it: the beard came out of the cheek at a flat angle, and
    # the line where the two meshes cross wandered with every facet of the face. Now the first two rings lie on the
    # skin (1.5 and 2.5 mm over it): the beard's upper edge is the ring's own even line, and its upper strip faces as
    # the cheek under it and takes the cheek's light. The curls thin out toward that edge (bake_king6.py).
    # Dec 3, 1:10 PM MT (the lead, follow-up 12: the beard as form, rows of curls growing out of the cheeks, the line
    # across the cheeks gone). The wedge is the curls' ground now and its upper rings stand under the skin again (4 mm
    # and 0.5 mm): what comes out of the cheek first is the curls' tops (the shell below), not the wedge's edge.
    WRAP = {0.0: (-0.004, 1.0), 0.06: (-0.0005, 1.0), 0.14: (0.004, 0.95), 0.24: (0.010, 0.70)}   # (offset from the skin, weight)
    wrap_hits = 0

    def wrap_ring(ring, t):
        nonlocal wrap_hits
        off, wgt = WRAP[t]
        out = []
        for q in ring:
            pt = Vector(q)
            axis = Vector((0.0, head_cy, pt.z))
            dv = axis - pt
            ln = dv.length
            dn = dv / ln
            hit = head_bvh.ray_cast(pt - dn * 0.5, dn, 0.5 + ln)[0]
            wy = 1.0 - smooth(max(0.0, min(1.0, (pt.y - (ear_front_y - 0.035)) / 0.035)))   # the front of the ears only
            if hit is not None and wy > 0.0 and (t < 0.1 or (hit - axis).length > 0.7 * ln):
                wrap_hits += 1
                pt = pt.lerp(hit - dn * off, wgt * wy)
            out.append((pt.x, pt.y, pt.z))
        return out

    END = {0.90: (0.014, 1.00), 0.95: (0.006, 0.99), 0.98: (0.002, 0.95), 1.0: (0.0, 0.84)}   # the rounded end: (height over the bottom, scale)
    for t in (0.0, 0.06, 0.14, 0.24, 0.36, 0.5, 0.64, 0.78, 0.90, 0.95, 0.98, 1.0):
        zf = z_ft + (z_bb - z_ft) * t
        # the half width is the sheet's at the height where this ring's sides stand (they start higher than its front)
        z_side = z_st + (z_bb + END.get(t, (0.014, 1.0))[0] - z_st) * min(t / 0.90, 1.0)
        a = lerp_table(BEARD_HALF, z_side / H) * H
        if t <= 0.14:                            # the rings that are laid on the face start as wide as the face
            a = max(a, face_half + 0.001)
        puff = smooth(min(1.0, t / 0.22))          # the beard grows out of the cheeks: its upper edge lies in the face
        a *= 0.94 + 0.06 * puff
        front_y = y_face - 0.001 - 0.005 * puff - 0.040 * smooth(t * 3.0) + 0.030 * t   # a little proud of the chin, slants back
        back_y = y_back_top + (front_y + 0.13 - y_back_top) * smooth(t * 1.5)
        cy = 0.5 * (front_y + back_y)
        d = 0.5 * (back_y - front_y)
        exp = 2.2 + 0.5 * t
        z_off, sc_end = END.get(t, (0.014, 1.0))
        a, d = a * sc_end, d * sc_end

        def zfn(th, t=t, z_off=z_off, a=a, exp=exp):
            c = math.cos(th)
            # The beard's upper edge by the distance from the middle line (read on the sheet beside the clay, unmarked,
            # STATED): bare lips to 0.012 H each side; beside the mouth's corners the beard climbs to the moustache's
            # ends; from there its edge runs up the cheek in one slant to the ear. Before, the edge was level from the
            # ear to the mouth and fell in one step beside it: that step was the lump beside the mouth.
            xa = a * abs(math.sin(th)) ** (2.0 / exp) if c > 0 else a
            k1 = smooth(max(0.0, min(1.0, (xa - 0.0105 * H) / (0.0085 * H))))
            k2 = max(0.0, min(1.0, (xa - 0.019 * H) / max(1e-6, a_top - 0.019 * H)))
            ztop_here = z_ft + (z_mo - z_ft) * k1 + (z_st - z_mo) * k2
            zb = z_bb + z_off
            return ztop_here + (zb - ztop_here) * min(t / 0.90, 1.0)

        ring = superellipse_ring(0, cy, 0, a, d, d, NB, exp=exp, zfn=zfn)
        if t == 0.0:
            # Dec 3, 12:29 PM MT (the lead: a jagged seam across both cheeks where the beard begins). The beard's top
            # was closed by one face on its first ring, 4 mm under the skin: that face's upward normal was shared by
            # the ring and bent the shading of the strip that comes out of the cheek. One more ring stands under
            # it, 10 mm deeper in the head, and carries the closing face; the first ring's normal is the strip's own now.
            inner = []
            for q in wrap_ring(ring, 0.0):
                pt = Vector(q)
                dn = (Vector((0.0, head_cy, pt.z)) - pt).normalized()
                inner.append(tuple(pt + dn * 0.010))
            brings.append(inner)
        brings.append(wrap_ring(ring, t) if t in WRAP else ring)
    print(f"[king6] beard: {wrap_hits} ring points laid on the face")
    bv = loft(bm, brings, cap_bottom=True, cap_top=True)
    for _ in range(3):                      # the step between the rings on the face and the free rings is smoothed out
        moved = {}
        for j in range(2, 7):
            for i in range(NB):
                avg = (bv[j][(i - 1) % NB].co + bv[j][(i + 1) % NB].co + bv[j - 1][i].co + bv[j + 1][i].co) / 4.0
                moved[(j, i)] = bv[j][i].co.lerp(avg, 0.5)
        for (j, i), co in moved.items():
            bv[j][i].co = co
    for ring in bv:
        for v in ring:
            part_of[v] = "beard"

    # ---- the beard's curls as form (the lead, Dec 3, 1:10 PM MT) --------------------------------------------------
    # A shell of knobs over the wedge, one knob to each curl of the generated beard sheet as the bake lays it
    # (bake_king6.py: a curl CW across round the beard's axis and ROWH down, the sheet's twelve by twelve in level
    # rows). Three nodes to a curl each way: the node lines between two curls are the grooves, the four nodes within
    # a curl its top. The shell's nodes lie on the wedge (rays toward the beard's upright axis); the knobs' height is
    # CHOSEN (the sheet is one front view). Toward the beard's upper edge whole curls are left out one by one, and the
    # wedge under them dives under the skin: single curls stand out of the cheek, then rows of them. The shell's own
    # rim is tucked under the wedge.
    # Dec 3, 1:56 PM MT (the lead, follow-up 13, item 4: a level grid of square knobs where the sheet's curls are smaller
    # and run in waves; dark specks at the upper edge). The curls are 0.0032 H across and 0.0035 H down now (0.0050 by
    # 0.0056 before), two nodes to a curl each way in the place of three, so that the triangles stay under the cap:
    # each curl is one raised node with its eight neighbours low, the rows set half a curl against each other, and the
    # rows run in waves (0.020 H long, 0.0008 H high on the cheeks growing to 0.0022 H in the lower rows). The form
    # carries the curls' places, size and waves; the normal map carries each curl's own turns from the generated beard
    # sheet, laid on the same lattice (bake_king6.py). The specks: the shell's rim was tucked 2.5 mm under the skin
    # and single curls were left out beside standing ones, so steep little walls faced up and away from the light.
    # Now no curl is left out, the curls' height grows from a third at the edge to the full height 0.006 H under
    # it, and the rim lies 0.8 mm under the skin.
    CW_B, ROWH_B, CURL_D, GROOVE_D = 0.0032 * H, 0.0035 * H, 0.0032, 0.0005
    WAVE_L = 0.020 * H

    def wave_z(s_, z_):
        return (0.0008 + 0.0014 * max(0.0, min(1.0, (0.775 - z_ / H) / 0.030))) * H * math.sin(2.0 * math.pi * s_ / WAVE_L)
    y_ax = y_face + 0.09                      # the beard's upright axis, in the head, 9 cm behind the mouth's front
    bpts = [v.co.copy() for ring in bv[1:] for v in ring]
    bpolys = []
    for j in range(len(bv) - 2):
        for i in range(NB):
            i2 = (i + 1) % NB
            bpolys.append([j * NB + i, j * NB + i2, (j + 1) * NB + i2, (j + 1) * NB + i])
    beard_bvh = BVHTree.FromPolygons(bpts, bpolys)
    # Dec 3, 1:10 PM MT, second step (seen beside the sheet, unmarked: the sheet's beard runs up the cheeks to the ears
    # in one dense field with a clean upper edge, and a band of curls arches over the upper lip into it; the built
    # curls ended 0.015 H lower at the ears, thinned out over 0.012 H, and the moustache was a smooth roll). The shell
    # also lies on the face's own skin and on the moustache's roll wherever the sheet's field reaches: its upper edge
    # by the distance from the middle line as read on the sheet's still (0.780 H over the lip, 0.781 at 0.021 H, 0.786
    # at 0.035 H, 0.797 at 0.045 H, 0.803 at the ears; STATED by eye beside measure_face.py's 0.776 to 0.797), the
    # lips bare under the moustache's roll.
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    skin_ids, skin_pts, skin_polys = {}, [], []
    for f in bm.faces:
        if all(PARTS[v[play]] in ("head", "uraeus", "moustache") for v in f.verts) and min(v.co.z for v in f.verts) < 0.85 * H:
            ix_ = []
            for v in f.verts:
                if v not in skin_ids:
                    skin_ids[v] = len(skin_pts)
                    skin_pts.append(v.co.copy())
                ix_.append(skin_ids[v])
            skin_polys.append(ix_)
    skin_bvh = BVHTree.FromPolygons(skin_pts, skin_polys)
    # follow-up 15, item 4 (the bare strip between ear and beard): on the sheet a strip of curls runs up in front of
    # the ear to the cap's band, about 0.003 H wide from the front. The built field ended at 0.803 H and at 84
    # degrees round the head. It now also takes the head's side before the ear: from the field's old upper edge up to
    # 0.846 H, whatever lies within 0.0065 H of the head's own outline at its height (MEASURED on the mesh, the ears
    # left out) and before the ear's front; and it runs to 96 degrees on the skin (STATED by eye from the sheet).
    FIELD_TOP = ((0.0, 0.7800), (0.012, 0.7800), (0.021, 0.7810), (0.035, 0.7860), (0.045, 0.7970), (0.050, 0.8030))
    HW_BIN = 0.0025 * H
    hw_tab = {}
    for v in bm.verts:
        if v[play] == hid and v.co.y < ear_front_y and 0.780 * H < v.co.z < 0.852 * H:
            k_ = int(v.co.z / HW_BIN)
            hw_tab[k_] = max(hw_tab.get(k_, 0.0), abs(v.co.x))
    mz_b = L["mouth"].z

    def in_field(pt):
        xa = abs(pt.x) / H
        if xa > 0.050:
            return False
        zt = FIELD_TOP[-1][1]
        for (xa0, z0), (xa1, z1) in zip(FIELD_TOP[:-1], FIELD_TOP[1:]):
            if xa <= xa1:
                zt = z0 + (z1 - z0) * (xa - xa0) / (xa1 - xa0)
                break
        if pt.z > zt * H:
            hw_ = hw_tab.get(int(pt.z / HW_BIN), 0.0)
            return pt.z < 0.846 * H and pt.y < ear_front_y and hw_ > 0.0 and abs(pt.x) > hw_ - 0.0065 * H
        # follow-up 15, second step (seen on the maps' front still beside the sheet, unmarked: a smooth band of the
        # upper lip, about 0.003 H high, still showed between the curls and the lips' line, and the bare lip stood as
        # a box with upright sides). The shell's lowest row lies under the skin and its first curl stands one to two
        # rows (0.00175 H each) higher, so the field's edge is set 0.0018 H lower (0.0026 H lower in a first try: points hung into the line): the band ends on the lips' line.
        # The bare lower lip is a half round under that line (0.0125 H to each side at the line, closing 0.0105 H
        # under it), not a box. CHOSEN from one view.
        # follow-up 16: the moustache is sculpted form, bare of the shell; the shell begins beside and over it and
        # takes its thin ends (beyond 0.88 of its half length) under its curls
        u_m = abs(pt.x) / MOU_HW
        if u_m < 0.88 and mou_zc(u_m) - mou_av(u_m) - 0.0004 * H < pt.z < mou_zc(u_m) + mou_av(u_m) + 0.0007 * H:
            return False
        if pt.z >= mz_b:
            hw_lip = 0.0125
        else:
            hw_lip = 0.0125 * math.sqrt(max(0.0, 1.0 - ((mz_b - pt.z) / (0.0105 * H)) ** 2))
        if xa < hw_lip:                       # the lower lip stays bare under the moustache's band, 0.025 H wide (the sheet's about 0.024)
            return pt.z > mou_zc(u_m) + mou_av(u_m)
        return True                           # the lips' corners lie under the curls (bare to 0.0205 H before)
    dphi, dzn = (CW_B / 2.0) / 0.16, ROWH_B / 2.0
    m_max = int(math.radians(96.0) / dphi)
    m_wedge = int(math.radians(84.0) / dphi)
    nodes = {}
    skin_nodes = 0
    for n in range(int(math.floor(z_bb / dzn)) - 1, int(math.ceil(0.848 * H / dzn)) + 2):
        for m in range(-m_max, m_max + 1):
            ph = m * dphi
            dirv = Vector((math.sin(ph), -math.cos(ph), 0.0))
            z_nd = n * dzn + wave_z(ph * 0.16, n * dzn)
            hit, nrm, _ix, _d = beard_bvh.ray_cast(Vector((0.0, y_ax, z_nd)) + dirv * 0.6, -dirv, 0.6)
            hit_s, nrm_s, _ix, d_s = skin_bvh.ray_cast(Vector((0.0, y_ax, z_nd)) + dirv * 0.6, -dirv, 0.6)
            on_skin = hit_s is not None and in_field(hit_s) and (hit is None or d_s < _d + 0.0005)
            if on_skin:
                hit, nrm = hit_s, nrm_s
                skin_nodes += 1
            elif abs(m) > m_wedge and z_nd < 0.765 * H:
                hit = None                    # beyond 84 degrees the wedge takes curls at the jaw's height alone, beside the ear (its back lower down stays plain: triangles)
            if hit is not None:
                if nrm.dot(dirv) < 0.0:
                    nrm = -nrm
                nodes[(m, n)] = (hit, (nrm + dirv).normalized())
    top_n = {}
    for (m, n) in nodes:
        top_n[m] = max(top_n.get(m, n), n)

    def curl_hash(a, b):
        q = (a * 374761393 + b * 668265263 + 1013904223) & 0xFFFFFFFF
        q = ((q ^ (q >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((q ^ (q >> 16)) & 0xFFFFFF) / float(1 << 24)

    sv, curls_up, curls_left_out, peaks = {}, set(), set(), set()
    spos = {}
    for (m, n), (hit, out_) in nodes.items():
        rim = any((m + a_, n + b_) not in nodes for a_ in (-1, 0, 1) for b_ in (-1, 0, 1))
        # follow-up 15, third step: over the mouth the curls' lowest row stood as points hanging into the lips' line
        # (seen in the clay close view, unmarked). The two rows over the shell's lower edge there carry no curl: an
        # even edge 0.9 mm before the skin, so the moustache's band ends in one smooth line on the lips' line.
        lip_edge = (abs(hit.x) < 0.016 * H and abs(hit.z - mz_b) < 0.006 * H
                    and ((m, n - 1) not in nodes or (m, n - 2) not in nodes or (m, n - 3) not in nodes))
        # follow-up 16, item 2 (bright specks on the face: seen in the hall's face still, unmarked, as single bright
        # bits of curls along the beard's upper edge, up the strip before the ear and in the lips' line). Along the
        # shell's whole border the row next to the edge carries no curl (0.6 mm before the skin, even), and the row
        # after it curls of 45 % of their height: the beard ends in an even low step, not in single points.
        near1 = any((m + a_, n + b_) not in nodes for a_ in range(-2, 3) for b_ in range(-2, 3))
        near2 = near1 or any((m + a_, n + b_) not in nodes for a_ in range(-3, 4) for b_ in range(-3, 4))
        if rim:
            h_ = -0.0008
        elif lip_edge:
            h_ = 0.0009
        elif near1:
            h_ = 0.0006
        elif n % 2 == 0 or (m + n // 2) % 2 == 0:
            h_ = GROOVE_D
        else:
            cu, cv = (m + n // 2) // 2, n // 2
            under = (top_n[m] - n) * dzn                                            # the curl's middle under the upper edge
            # follow-up 15, item 4 (dark specks along the beard's upper edge in the hall's face still: 11, then 9;
            # the sheet none; measure_beard_edge.py): the first curls under the edge stood at 35 % of their height
            # and threw their shade on the skin. They now begin at 10 % and reach full height 0.009 H under the
            # edge (0.006 before). CHOSEN.
            h_ = GROOVE_D + CURL_D * min(1.0, 0.10 + 0.90 * under / (0.009 * H)) * (0.45 if near2 else 1.0)
            curls_up.add((cu, cv))
            peaks.add((m, n))
        spos[(m, n)] = hit + out_ * h_
    # follow-up 15: a node that ends in no quad is not made (made and removed before: the freed places were taken by
    # the next new points, and the parts counted by "the points made since" went wrong: faces of no part)
    used = set()
    for (m, n) in spos:
        ks = [(m, n), (m + 1, n), (m + 1, n + 1), (m, n + 1)]
        if all(k_ in spos for k_ in ks) and max((spos[ks[i]] - spos[ks[(i + 1) % 4]]).length for i in range(4)) < 0.030:
            used.update(ks)
    for k_ in spos:
        if k_ in used:
            v = bm.verts.new(spos[k_])
            part_of[v] = "beard"
            sv[k_] = v
    shell_quads = 0
    for (m, n) in list(sv):
        ks = [(m, n), (m + 1, n), (m + 1, n + 1), (m, n + 1)]
        if all(k_ in sv for k_ in ks):
            q4 = [sv[k_] for k_ in ks]
            if max((q4[i].co - q4[(i + 1) % 4].co).length for i in range(4)) < 0.030:
                # each cell is cut through its raised node, so that every curl is a round knob of eight triangles
                pk = [i for i, k_ in enumerate(ks) if k_ in peaks]
                i0 = pk[0] if pk else 0
                bm.faces.new((q4[i0], q4[(i0 + 1) % 4], q4[(i0 + 2) % 4]))
                bm.faces.new((q4[i0], q4[(i0 + 2) % 4], q4[(i0 + 3) % 4]))
                shell_quads += 1
    # With one raised node to a curl and smooth shading every node's normal looks straight out and the curls show in
    # the outline only (seen in the first clay of this round). Each curl is shaded as its own round knob: the edges
    # that touch a raised node stay smooth, the low edges between two curls are kept sharp (set where the mesh's
    # edges are marked, below).
    curl_low = set(v for k_, v in sv.items() if k_ not in peaks)
    assert all(v.link_faces for v in sv.values())
    print(f"[king6] beard's curls as form: {len(curls_up)} curls stand, {len(curls_left_out)} left out toward the upper edge; "
          f"{len(nodes)} nodes ({skin_nodes} on the face's skin and the moustache), {shell_quads} quads; a knob {CURL_D * 1000.0:.1f} mm high, {CW_B / H:.4f} H by {ROWH_B / H:.4f} H")
    with open(os.path.join(HERE, "beard_axis.json"), "w") as fh:
        json.dump({"fr_ax": round(-y_ax, 5), "fr_ear_front": round(-ear_front_y, 5), "mou_z0_m": round(mz + 0.0003 * H, 5), "mou_half_w_m": round(MOU_HW, 5), "mou_droop_m": round(MOU_DROOP, 5), "curl_w_m": round(CW_B, 5), "row_h_m": round(ROWH_B, 5), "knob_height_m": CURL_D,
                   "curls_standing": len(curls_up), "curls_left_out_toward_the_edge": len(curls_left_out),
                   "shell_quads": shell_quads, "nodes_to_a_curl": 2, "rows_half_a_curl_apart": True, "wave_length_m": round(WAVE_L, 5), "wave_height_H": [0.0008, 0.0022], "basis": "CHOSEN height; lattice as the generated beard sheet's"}, fh, indent=1)

    # ---- the face: raised rims round the eyes and raised brows, laid on the face by rays from the front ----------
    # The eye's opening is found on the mesh: rays from the front that end on the eyeball (a ball round the eye's
    # middle) and not on a lid. The rim follows that opening. The brow's height over the eye (0.0095 H) and its
    # reach are STATED by eye from an unmarked crop of the sheet.
    n0 = len(bm.verts)
    face_rows = {}
    for gname, ids in eye_ids.items():
        ep = [to_local(rest[i]) for i in ids]
        if not ep:
            continue
        ec = sum(ep, Vector()) / len(ep)
        e_r = sum((q - ec).length for q in ep) / len(ep)
        ec = ec + Vector((0.0, SOCKET_D, 0.0))      # the ball stands back in its socket
        inside = []
        ST = e_r / 14.0
        for ix in range(-36, 37):
            for iz in range(-22, 23):
                o = Vector((ec.x + ix * ST, ec.y - 1.0, ec.z + iz * ST))
                hit = head_bvh.ray_cast(o, Vector((0, 1, 0)), 2.0)[0]
                # the ball was scaled with the face: the hit is taken back to the ball's own size
                hq = None if hit is None else Vector((ec.x + (hit.x - ec.x) / EYE_S, hit.y, ec.z + (hit.z - ec.z) / (1.0 + 0.6 * (EYE_S - 1.0))))
                if hit is not None and (hq - ec).length <= e_r * 1.035 and hit.y < ec.y:
                    inside.append((o.x, o.z))
        if len(inside) >= 12:
            ox0, ox1 = min(q[0] for q in inside), max(q[0] for q in inside)
            oz0, oz1 = min(q[1] for q in inside), max(q[1] for q in inside)
        else:
            ox0, ox1, oz0, oz1 = ec.x - 1.2 * e_r, ec.x + 1.2 * e_r, ec.z - 0.42 * e_r, ec.z + 0.42 * e_r
        ocx, ocz = 0.5 * (ox0 + ox1), 0.5 * (oz0 + oz1)
        ocz_base = ocz
        face_rows[gname] = (len(inside), (ox1 - ox0) / H, (oz1 - oz0) / H, ocx / H, ocz_base / H)

        def on_face(px, pz, lift):
            hit, nrm = head_bvh.ray_cast(Vector((px, ec.y - 1.0, pz)), Vector((0, 1, 0)), 2.0)[:2]
            if hit is None:
                return None
            return (hit.x, hit.y - lift, hit.z)

        # Dec 3, 2:43 PM MT (the lead, follow-up 14, item 2 and its ruling: the eyes read as two dark round hollows
        # inside a raised round rim, like goggles; the sheet's are almond, of the face's gold, with a thin dark lid
        # line; the rim goes; the dark comes from the form and the occlusion map only; both eyes level).
        # MEASURED on the sheet at the eyes' middle columns (measure_mouth.py, rows 0.001 H apart): the forehead is
        # bright to 0.830 H; a dark band under the brow from 0.826 to 0.820; the upper lid's bright edge at 0.819 to
        # 0.818; a thin dark line at 0.817; the ball from 0.817 to 0.809 (0.39 to 0.47 of the forehead); the lower
        # lid's bright edge at 0.808. The opening is 0.009 H tall, its middle at 0.813 H. (Follow-up 13's "0.016 H tall"
        # took the dark band under the brow and the opening as one: wrong, and the round rim followed from it.)
        # The rim and the plate are gone. Each eye is one small sheet of gold laid over the face: an almond opening
        # 0.0232 H wide (the base's own width), 0.009 H tall at its middle and closing to both corners, an upper lid
        # with a hollow over it and a fine edge that stands over the ball, the ball 0.0011 to 0.0022 H behind that
        # edge, a lower lid as a fine ridge. Both eyes are built from the same numbers at the same height (the mesh
        # is one half mirrored: MEASURED, printed below). Depths CHOSEN (the sheet is one view).
        EYE_Z, EYE_HU, EYE_HL, EYE_HW = 0.8115 * H, 0.0060 * H, 0.0030 * H, 0.0116 * H
        Z_T, Z_B = 0.8285 * H, 0.8040 * H
        # the sheet ends 0.0063 H from the middle line at the nose's side (the nose's bridge stays the
        # base's) and 0.0046 H beyond the outer corner; 24 columns, so that no fold stands between two of them
        US = (-1.30, -1.20, -1.10, -1.0, -0.9, -0.8, -0.68, -0.55, -0.42, -0.28, -0.14, 0.0, 0.14, 0.28, 0.42, 0.55, 0.68, 0.8, 0.9, 1.0, 1.10, 1.20, 1.30, 1.40)
        if ocx < 0:
            US = tuple(-u for u in reversed(US))
        SGN_IN = -1.0 if ocx > 0 else 1.0      # the nose's side of this eye, in u

        def col_rows(u):
            e = max(0.12, 1.0 - u * u)
            q_ = 0.35 + 0.65 * e
            zu, zl = EYE_Z + EYE_HU * e, EYE_Z - EYE_HL * e
            zbt, zbb = zu - 0.0009 * H * e, zl + 0.0006 * H * e
            qu = 0.75 + 0.25 * e          # the hollow under the brow stays level toward the corners
            # from the brow down: the crease under the brow, the hollow (deepest 0.0030 H over the lid's edge, as the
            # sheet's dark band ends at 0.820 H), the upper lid's edge standing over the ball, the ball (0.0032 H
            # behind the face's skin under the lid, 0.0042 H at the lower lid: it leans back under the upper lid),
            # the lower lid as a fine ridge with a groove under it
            return [(zu + 0.0095 * H * qu, -0.0005), (zu + 0.0060 * H * qu, 0.0018), (zu + 0.0030 * H * qu, 0.0036),
                    (zu + 0.0014 * H * q_, 0.0006), (zu + 0.0004 * H * q_, -0.0008), (zu - 0.0003 * H * e, 0.0028),
                    (zbt, 0.0032), (zbt + 0.30 * (zbb - zbt), 0.0036), (zbt + 0.62 * (zbb - zbt), 0.0040), (zbb, 0.0042),
                    (zl, 0.0001), (zl - 0.0008 * H * q_, -0.0008), (zl - 0.0024 * H * q_, 0.0009), (zl - 0.0045 * H * q_, 0.0002)]

        def w_col(u):
            # the relief dies away toward the corners and beyond them, evenly, so that no edge of the sheet and no
            # fold between two columns stands on the face; it ends at the sheet's border (1.30 at the nose's side,
            # 1.40 at the outer side)
            ua = abs(u)
            end = 1.30 if u * SGN_IN > 0 else 1.40
            if ua <= 0.5:
                return 1.0
            if ua <= 1.0:
                return 1.0 - 0.55 * smooth((ua - 0.5) / 0.5)
            return 0.45 * (1.0 - smooth(min(1.0, (ua - 1.0) / (end - 1.0))))

        NRW = len(col_rows(0.0)) + 2
        xs_ = [ocx + u * EYE_HW for u in US]
        top_y = [on_face(x_, Z_T, 0.0) for x_ in xs_]
        bot_y = [on_face(x_, Z_B, 0.0) for x_ in xs_]
        zl_ = [Z_T + (Z_B - Z_T) * k / 24.0 for k in range(25)]
        lef_y = [on_face(xs_[0], z_, 0.0) for z_ in zl_]
        rig_y = [on_face(xs_[-1], z_, 0.0) for z_ in zl_]
        # Dec 3, 8:53 PM MT (the lead, follow-up 15, item 2: the eye's sheet showed as a straight-edged panel, with
        # facets under the brows and slivers by the nose; the eyelids are to blend smoothly into the base's face).
        # The sheet is no longer laid: the eye is the base's own eye, its lids part of the face's own mesh, its
        # opening as MEASURED on the mesh by the rays above (0.0232 H wide, 0.0090 H tall, middle 0.8118 H, both
        # eyes from one mirrored half). No point of the base is set back behind a sheet.
        EYE_SHEET = False
        if EYE_SHEET and all(q is not None for q in top_y + bot_y + lef_y + rig_y):
            def side(arr, z_):
                t_ = max(0.0, min(24.0, (Z_T - z_) / (Z_T - Z_B) * 24.0))
                i_ = min(23, int(t_))
                return arr[i_][1] + (arr[i_ + 1][1] - arr[i_][1]) * (t_ - i_)

            def y_ref(ci, z_):
                su = (xs_[ci] - xs_[0]) / (xs_[-1] - xs_[0])
                sv = (Z_T - z_) / (Z_T - Z_B)
                yt, yb = top_y[ci][1], bot_y[ci][1]
                return ((1 - sv) * yt + sv * yb + (1 - su) * side(lef_y, z_) + su * side(rig_y, z_)
                        - ((1 - su) * (1 - sv) * top_y[0][1] + su * (1 - sv) * top_y[-1][1] + (1 - su) * sv * bot_y[0][1] + su * sv * bot_y[-1][1]))

            grid = []
            for ci, u in enumerate(US):
                rows_ = [(Z_T, 0.0)] + col_rows(u) + [(Z_B, 0.0)]
                wc0 = w_col(u)
                colv = []
                for ri, (z_, d_) in enumerate(rows_):
                    sv = (Z_T - z_) / (Z_T - Z_B)
                    edge_ = ri in (0, NRW - 1) or ci in (0, len(US) - 1)
                    wc = wc0 * wc0 if ri in (1, 2, 3) else wc0      # the hollow under the brow ends sooner toward the corners: no pit under the brow's ends
                    # the sheet lies 0.0001 H in front of the skin at its border; the socket under the brow is
                    # 0.0012 H deep at the opening's height (CHOSEN)
                    dep = -0.00005 * H if edge_ else (d_ * H * wc - (0.00015 + 0.0004 * wc) * H + 0.0012 * H * wc * math.sin(math.pi * sv))
                    colv.append(bm.verts.new((xs_[ci], y_ref(ci, z_) + dep, z_)))
                grid.append(colv)
            for ci in range(len(US) - 1):
                for ri in range(NRW - 1):
                    bm.faces.new((grid[ci][ri], grid[ci][ri + 1], grid[ci + 1][ri + 1], grid[ci + 1][ri]))
            eye_back = 0
            for v in bm.verts:
                if v[play] == hid and v.co.y < ec.y + 0.5 * e_r:
                    if min(xs_) + 0.0008 * H < v.co.x < max(xs_) - 0.0008 * H and Z_B + 0.0008 * H < v.co.z < Z_T - 0.0008 * H:
                        v.co.y += 0.0100 * H
                        eye_back += 1
            print(f"[king6] eye {gname}: a sheet of {len(US)} by {NRW} points, its opening's middle at x {ocx / H:.4f} z {EYE_Z / H:.4f} H, "
                  f"{2 * EYE_HW / H:.4f} H wide, {(EYE_HU + EYE_HL) / H:.4f} H tall; {eye_back} points of the base set behind it")
        else:
            print(f"[king6] eye {gname}: a ray of the sheet's border found no skin; the eye is the base's own")
        sgn = 1.0 if ocx > 0 else -1.0
        brow = []
        NBW = 18
        for i in range(NBW):
            u = i / (NBW - 1)                              # 0 at the nose, 1 at the temple: one long arch
            bx = sgn * (0.0065 + 0.0345 * u) * H
            # read on an unmarked crop of the sheet (STATED): 0.011 H over the eye's middle at the nose, 0.014 at its highest, 0.004 at the temple
            bz = ocz_base + (0.0138 + 0.0192 * u - 0.0261 * u * u) * H
            q = on_face(bx, bz, 0.0009 * H)
            if q is not None:
                brow.append(q)
        # Dec 3, 9:38 PM MT (the lead, follow-up 16, item 2: crisp raised upper and lower eyelid rims on the base's
        # eyelids). The opening's edge is the one found by the rays above, column by column (the mean of three
        # columns); along it lie two thin ridges, one on the upper lid's edge and one on the lower's, of a four
        # sided section with one edge to the front (a crisp line), 0.0011 H at the eye's middle and thinning to the
        # corners, where they meet. They lie on the lids' own skin, 0.0005 H before it. Size CHOSEN.
        if len(inside) >= 12:
            cols_ = {}
            for (px_, pz_) in inside:
                kc_ = int(round((px_ - ec.x) / ST))
                lo_, hi_ = cols_.get(kc_, (pz_, pz_))
                cols_[kc_] = (min(lo_, pz_), max(hi_, pz_))
            NL = 9
            for sg_ in (1.0, -1.0):                         # the upper lid's rim, then the lower's
                rim_pts = []
                for i in range(NL):
                    t_ = i / (NL - 1)
                    xk = ox0 + (ox1 - ox0) * t_
                    kf = (xk - ec.x) / ST
                    near_ = [cols_[k_] for k_ in cols_ if abs(k_ - kf) <= 1.5] or [cols_[min(cols_, key=lambda k_: abs(k_ - kf))]]
                    ze_ = sum(q[1] if sg_ > 0 else q[0] for q in near_) / len(near_) + sg_ * 0.5 * ST
                    e_ = math.sin(math.pi * t_)
                    zc_ = ze_ * e_ + ocz * (1.0 - e_) + sg_ * 0.0006 * H * e_
                    xo_ = xk + (2.0 * t_ - 1.0) * 0.0010 * H
                    q = on_face(xo_, zc_ + sg_ * 0.0009 * H * e_, 0.0005 * H)
                    if q is not None:
                        rim_pts.append((q[0], q[1], zc_))
                if len(rim_pts) == NL:
                    tube(bm, rim_pts, lambda t: 0.0011 * H * (0.35 + 0.65 * math.sin(math.pi * t) ** 0.6), segs=4)
        if len(brow) >= 6:
            # Dec 3, 11:07 AM MT: the sheet's brow is heavy; the roll is 0.0030 H at the nose (0.0019 before), CHOSEN
            # (its end at the nose thins to a half, so that it does not stand there as a block)
            tube(bm, brow, lambda t: (0.0030 - 0.0014 * t) * min(1.0, 0.5 + 5.0 * t) * H, segs=6)
    print("[king6] eyes' openings found on the mesh (rays on the ball, width, height, middle x, middle z in H): "
          + "; ".join(f"{k}: {v[0]} {v[1]:.4f} {v[2]:.4f} {v[3]:.4f} {v[4]:.4f}" for k, v in face_rows.items()))
    bm.verts.ensure_lookup_table()
    for v in bm.verts[n0:]:
        part_of[v] = "uraeus"

    # ---- the staff: a flat rule through the fist on the viewer's left, ending where the sheet ends it -----------
    gi, gp = grips["l"]
    sx_grip = 0.5 * (gi.x + gp.x)
    sx = SHEET["staff_x"] * H               # the sheet's place; it lies inside the closed fist (printed)
    print(f"[king6] staff: x {sx / H:.4f}, the grip's middle {sx_grip / H:.4f}")
    sy = 0.5 * (gi.y + gp.y)
    sw = 0.5 * SHEET["staff_w"] * H * 1.1
    sd = 0.011
    n0 = len(bm.verts)
    box(bm, (sx - sw, sy - sd, SHEET["staff_bottom"] * H), (sx + sw, sy + sd, SHEET["staff_top"] * H))
    bm.verts.ensure_lookup_table()
    for v in bm.verts[n0:]:
        part_of[v] = "staff"

    # ---- the rope: a coil hung from the fist on the viewer's right, and its free end -----------------------------
    gi, gp = grips["r"]
    gx, gy, gz = 0.5 * (gi.x + gp.x), 0.5 * (gi.y + gp.y), 0.5 * (gi.z + gp.z)
    rr = 0.5 * SHEET["rope_w"] * H
    coil_h = SHEET["coil_h"] * H
    coil_w = SHEET["coil_w"] * H
    z_coil_bot = SHEET["rope_bottom"] * H
    n0 = len(bm.verts)
    NLOOP = 3
    sa, sb = lm["lowerarm_l"]                                     # the arm that lies under the coil

    def robe_front_y(x, z):
        zf = max(0.10, min(0.73, z / H))
        aa = lerp_table(ROBE_HALF, zf) * H
        ff = lerp_table(ROBE_DEPTH, zf, 1) * H
        q = min(0.999, abs(x) / aa)
        ex = robe_exp(zf)
        return body_cy - ff * (1.0 - q ** ex) ** (1.0 / ex)

    def front_y(x, z):
        y = robe_front_y(x, z)
        R = 0.5 * SHEET["forearm_w"] * H * FOREARM_THICK + 0.012
        d2 = (sb.x - sa.x) ** 2 + (sb.z - sa.z) ** 2
        u = max(0.0, min(1.0, ((x - sa.x) * (sb.x - sa.x) + (z - sa.z) * (sb.z - sa.z)) / d2))
        px, py, pz = sa.x + (sb.x - sa.x) * u, sa.y + (sb.y - sa.y) * u, sa.z + (sb.z - sa.z) * u
        d = math.hypot(x - px, z - pz)
        w = smooth(max(0.0, 1.0 - d / (1.6 * R)))
        return min(y, y + (py - R - y) * w)

    ccx = SHEET["coil_x"] * H
    ccz = z_coil_bot + 0.5 * coil_h
    # Three loops of one bundle: they lie together where the fist holds them (the ring's upper left) and spread
    # toward the bottom and the far side, the ring's middle open, as on the sheet.
    th0 = math.radians(152.0)
    ra0, rb0 = 0.5 * coil_w - rr, 0.5 * coil_h - rr
    p0x, p0z = ccx + ra0 * math.cos(th0), ccz + rb0 * math.sin(th0)
    print(f"[king6] coil: the loops meet at x {p0x / H:.4f} z {p0z / H:.4f}; the fist's grip x {gx / H:.4f} z {gz / H:.4f}")
    for k in range(NLOOP):
        s_k = (1.0, 0.87, 0.75)[k]
        ra, rb = ra0 * s_k, rb0 * s_k
        tilt = math.radians((0.0, 7.0, -6.0)[k])
        ct, st = math.cos(tilt), math.sin(tilt)
        e0x, e0z = ra * math.cos(th0), rb * math.sin(th0)
        cxk = p0x - (e0x * ct - e0z * st)
        czk = p0z - (e0x * st + e0z * ct)
        pts = []
        NP = 32
        for i in range(NP):
            th = th0 + 2 * math.pi * i / NP                           # each loop closes where the fist holds it
            ex, ez = ra * math.cos(th), rb * math.sin(th)
            x = cxk + ex * ct - ez * st
            z = czk + ex * st + ez * ct
            pts.append((x, front_y(x, z) - rr * (1.0 + 1.1 * (NLOOP - 1 - k)), z))   # the outer loop lies in front
        tube(bm, pts + [pts[0]], rr, segs=5, cap=False)
    # the free end, hanging from under the fist
    tx = p0x                                                      # it leaves the fist where the loops meet
    tail = [(tx - 0.01, gy - 0.006, gz - 0.02), (tx - 0.018, gy - 0.012, gz - 0.12), (tx - 0.03, gy + 0.004, gz - 0.24),
            (tx - 0.035, gy + 0.03, SHEET["rope_tail"] * H + 0.06), (tx - 0.03, gy + 0.05, SHEET["rope_tail"] * H)]
    tube(bm, tail, rr, segs=5)
    bm.verts.ensure_lookup_table()
    for v in bm.verts[n0:]:
        part_of[v] = "rope"

    # ---- the cuff on the wrist of the arm that lies on top (the fist with the rope) ------------------------------
    a, b = lm["lowerarm_r"]
    ax = (b - a).normalized()
    fr = 0.5 * SHEET["forearm_w"] * H
    n0 = len(bm.verts)
    ref = Vector((0, 0, 1))
    u = ax.cross(ref).normalized()
    w = ax.cross(u).normalized()
    crs = []
    for t, r in ((0.70, fr * 0.98), (0.705, fr * 1.16), (0.80, fr * 1.13), (0.895, fr * 1.10), (0.90, fr * 0.92)):
        c = a + (b - a) * t
        crs.append([c + (u * math.cos(2 * math.pi * i / 20) + w * math.sin(2 * math.pi * i / 20)) * r for i in range(20)])
    loft(bm, crs, cap_bottom=True, cap_top=True)
    bm.verts.ensure_lookup_table()
    for v in bm.verts[n0:]:
        part_of[v] = "cuff"

    # ---- the table: built, measured from the mesh by code ------------------------------------------------------
    bm.verts.ensure_lookup_table()
    P = [(v.co.copy(), PARTS[v[play]]) for v in bm.verts]
    zmax = max(p.z for p, _ in P)
    zmin2 = min(p.z for p, _ in P)

    def width_at(zf, band=0.004, parts=None):
        xs = [p.x for p, k in P if abs(p.z - zf * H) <= band * H and (parts is None or k in parts)]
        return (max(xs) - min(xs)) / H if xs else 0.0

    def slice_w(zf, parts):
        ids = {PARTS.index(q) for q in parts}
        z = zf * H
        xs = []
        for e in bm.edges:
            v0, v1 = e.verts
            if v0[play] in ids and v1[play] in ids and (v0.co.z - z) * (v1.co.z - z) < 0:
                t = (z - v0.co.z) / (v1.co.z - v0.co.z)
                xs.append(v0.co.x + (v1.co.x - v0.co.x) * t)
        return (max(xs) - min(xs)) / H if xs else 0.0

    def part_ext(part, axis):
        vals = [getattr(p, axis) for p, k in P if k == part]
        return (min(vals), max(vals)) if vals else (0.0, 0.0)

    fist_l = [p for p, k in P if k == "fist" and p.x < 0.02 * H]   # viewer's left: the staff
    fist_r = [p for p, k in P if k == "fist" and p.x >= 0.02 * H]

    def ext(pts, axis):
        vals = [getattr(p, axis) for p in pts]
        return (min(vals), max(vals))

    def fz(pts):
        e = ext(pts, "z")
        return 0.5 * (e[0] + e[1]) / H

    def fx(pts):
        e = ext(pts, "x")
        return 0.5 * (e[0] + e[1]) / H

    def fw(pts):
        e = ext(pts, "x")
        return (e[1] - e[0]) / H

    fore_w = []
    for side in ("l", "r"):
        a, b = lm[f"lowerarm_{side}"]
        mid = a + (b - a) * 0.55
        ax = (b - a).normalized()
        ds = sorted(((p - mid) - ax * (p - mid).dot(ax)).length for p, k in P if k == "lowerarm" and abs((p - mid).dot(ax)) < 0.03 and (p - mid).length < 0.2)
        if ds:
            fore_w.append(2 * ds[int(0.9 * (len(ds) - 1))] / H)
    rope_x = part_ext("rope", "x")
    rope_z = part_ext("rope", "z")
    staff_z = part_ext("staff", "z")
    staff_x = part_ext("staff", "x")
    built = {
        "crown_top": (zmax - zmin2) / H,
        "tower_base": z_cap_top / H,
        "cap_front_edge": z_cap_front / H,
        "cap_side_edge": z_cap_side / H,
        "brow": L["brow"].z / H,
        "eyes": L["eyes"].z / H,
        "mouth": L["mouth"].z / H,
        "chin": L["chin"].z / H,
        "beard_bottom": part_ext("beard", "z")[0] / H,
        "shoulders": next((z for z in [0.74 - 0.001 * i for i in range(120)] if width_at(z, parts=("robe",)) >= 0.85 * width_at(0.5393)), 0.0),
        "staff_top": staff_z[1] / H,
        "staff_bottom": staff_z[0] / H,
        "fist_staff": tight["l"]["z"],
        "fist_rope": tight["r"]["z"],
        "rope_bottom": min((p.z for p, k in P if k == "rope" and p.x > gx + 0.02), default=0.0) / H,
        "rope_tail": rope_z[0] / H,
        "hem": 0.094,
        "tower_top_w": slice_w(0.975, ("tower",)),
        "tower_mid_w": slice_w(0.940, ("tower",)),
        "tower_base_w": slice_w(0.910, ("tower",)),
        "cap_top_w": slice_w(0.890, ("cap",)),
        "cap_bottom_w": slice_w(0.845, ("cap",)),
        "head_ears_w": 2 * hx / H,
        "face_w": 2 * face_half / H,
        "beard_w_at_chin": slice_w(0.745, ("beard",)),
        "beard_bottom_w": slice_w(0.711, ("beard",)),
        "widest_w": width_at(0.5393),
        "hips_w": width_at(0.400),
        "knees_w": width_at(0.220, band=0.008),
        "hem_w": width_at(0.096, band=0.003),
        "foot_block_w": width_at(0.060, band=0.012),
        "foot_block_bottom_w": slice_w(0.012, ("robe",)),      # across the sole's upright edge, by the edges that cross that height
        "foot_block_depth": foot_depth / H,
        "foot_block_toe_h": TOE_H / H,
        "staff_w": (staff_x[1] - staff_x[0]) / H,
        "fist_w": tight["fist_h"],
        "forearm_w": tight["forearm_w"],
        "rope_w": 2 * rr / H,
        "coil_w": (rope_x[1] - min((p.x for p, k in P if k == "rope" and p.z > SHEET["rope_bottom"] * H + 0.02), default=rope_x[0])) / H,
        "coil_h": (rope_z[1] - min((p.z for p, k in P if k == "rope" and p.x > gx + 0.02), default=rope_z[0])) / H,
        "fist_staff_x": tight["l"]["x"],
        "fist_rope_x": tight["r"]["x"],
        "staff_x": 0.5 * (staff_x[0] + staff_x[1]) / H,
        "coil_x": 0.5 * (rope_x[0] + rope_x[1]) / H,
    }
    rows = []
    print("[king6] TABLE sheet against built (fractions of H)")
    for k in SHEET:
        if k in built:
            rows.append({"what": k, "sheet": round(SHEET[k], 4), "built": round(built[k], 4), "diff": round(built[k] - SHEET[k], 4)})
            print(f"  {k:22s} sheet {SHEET[k]:7.4f}  built {built[k]:7.4f}  diff {built[k] - SHEET[k]:+.4f}")

    # ---- finish: one mesh, placed at the plinth, facing the aisle (+X) -------------------------------------------
    # the skull's top stands inside the closed cap and is never seen: its faces are left out (triangles near King 1's)
    z_hid = z_cap_front + 0.008 * H
    hidden = [f for f in bm.faces if all(v[play] == hid and v.co.z > z_hid for v in f.verts)]
    print(f"[king6] head faces inside the cap left out: {len(hidden)}")
    bmesh.ops.delete(bm, geom=hidden, context="FACES")
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # Dec 3, 1:10 PM MT: the shell of curls is an open sheet, and with its part on the cheeks the step above turned
    # it inside out (MEASURED: the beard's occlusion mean fell from 0.649 to 0.273 in the bake, 5206 of its 6532 faces
    # looked toward the beard's middle). Every beard face looks away from the beard's upright axis.
    # Each connected sheet of the beard is turned as a whole, by the vote of its faces weighed by area: turning face
    # by face left the steep faces beside the mouth inside out (seen in the hall's face still as dark holes).
    bid = PARTS.index("beard")
    bfaces = [f for f in bm.faces if all(v[play] == bid for v in f.verts)]
    bset, seen, turned, sheets = set(bfaces), set(), 0, 0
    for f0 in bfaces:
        if f0 in seen:
            continue
        comp, stack = [], [f0]
        seen.add(f0)
        while stack:
            f = stack.pop()
            comp.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g in bset and g not in seen:
                        seen.add(g)
                        stack.append(g)
        vote = 0.0
        for f in comp:
            c_ = f.calc_center_median()
            d_ = Vector((c_.x, c_.y - y_ax, 0.0))
            if d_.length > 1e-6:
                vote += f.normal.dot(d_.normalized()) * f.calc_area()
        sheets += 1
        if vote < 0.0:
            for f in comp:
                f.normal_flip()
            turned += len(comp)
    print(f"[king6] beard: {sheets} connected sheets, {len(bfaces)} faces")
    print(f"[king6] beard faces turned to look outward: {turned}")
    hard = {PARTS.index("tower"), PARTS.index("staff")}
    for f in bm.faces:
        f.smooth = not all(v[play] in hard for v in f.verts)
    n_low = 0
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > math.radians(55.0):
            e.smooth = False
        elif e.verts[0] in curl_low and e.verts[1] in curl_low:
            e.smooth = False                 # the low edge between two curls of the beard
            n_low += 1
        # the foot block's edge between its sloping top and its upright toe face
        elif (len(e.link_faces) == 2 and all(v[play] == PARTS.index("robe") and v.co.z < 0.050 * H for v in e.verts)
              and abs(e.verts[0].co.z - e.verts[1].co.z) < 0.002 and e.calc_face_angle(0.0) > math.radians(26.0)):
            e.smooth = False
    print(f"[king6] beard: {n_low} low edges between curls kept sharp")
    # the parts, kept on the mesh for the bake (as a float attribute per vertex)
    pf = bm.verts.layers.float.new("partf")
    for v in bm.verts:
        v[pf] = float(v[play])
    rot = Matrix.Rotation(math.radians(90.0), 4, "Z")
    for v in bm.verts:
        v.co = (rot @ v.co) + base_bl
    me = bpy.data.meshes.new("king6")
    bm.to_mesh(me)
    tris = len(bm.faces)
    per_part = {}
    for f in bm.faces:
        nm_ = PARTS[f.verts[0][play]]
        per_part[nm_] = per_part.get(nm_, 0) + 1
        if nm_ == "other":
            print("[king6] a face of no part at", [tuple(round(c / H, 4) for c in v.co) for v in f.verts], [PARTS[v[play]] for v in f.verts])
    print("[king6] triangles by part:", per_part)
    bm.free()
    obj = bpy.data.objects.new("king6", me)
    bpy.context.scene.collection.objects.link(obj)
    obj["base_bl"] = list(base_bl)
    bpy.data.objects.remove(basemesh, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)
    for o in list(bpy.data.objects):
        if o is not obj:
            bpy.data.objects.remove(o, do_unlink=True)

    wz = [v.co.z for v in me.vertices]
    print(f"[king6] MEASURED on the mesh: triangles {tris}; soles z {min(wz):.4f} (plinth top {plinth_top:.4f}); "
          f"crown top z {max(wz):.4f}; height {max(wz) - min(wz):.4f}")
    info = {"triangles": tris, "soles_y": round(min(wz), 4), "crown_top_y": round(max(wz), 4), "height_m": round(max(wz) - min(wz), 4),
            "place": {"x": kx, "z": kz, "plinth_top_y": plinth_top, "faces": "+X, the aisle"}, "rows": rows}
    with open(os.path.join(HERE, "built_table.json"), "w") as f:
        json.dump(info, f, indent=1)
    return obj, base_bl, H


def weld_sliver_islands(me, layer, res):
    """Smart projection leaves single small faces (in the lids, the nostrils, the ears, between the fingers) as UV
    islands of their own, smaller than a texel or thinner than one: no texel's centre lies in them, so the bake writes
    nothing there and its margin fills them from whatever island lies nearest, which shows as specks (found by King 3's
    builder; the lead's follow-up of Dec 3, 9:12 AM MT). Each such face takes the UVs its own corners have in a
    neighbouring island of full size, so it reads the same texels as the surface beside it."""
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    bm.verts.index_update()
    uvl = bm.loops.layers.uv[layer]
    parent = {}

    def find(a):
        while parent.setdefault(a, a) != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    def key(l):
        return (l.vert.index, round(l[uvl].uv.x, 6), round(l[uvl].uv.y, 6))

    for f in bm.faces:
        ks = [key(l) for l in f.loops]
        for k in ks[1:]:
            ra, rb = find(ks[0]), find(k)
            if ra != rb:
                parent[ra] = rb
    isl = {}
    for f in bm.faces:
        r = find(key(f.loops[0]))
        uv = [l[uvl].uv for l in f.loops]
        ar = sum(abs((uv[i] - uv[0]).cross(uv[i + 1] - uv[0])) * 0.5 for i in range(1, len(uv) - 1))
        d = isl.setdefault(r, [0.0, 9.0, 9.0, -9.0, -9.0, []])
        d[0] += ar
        for u in uv:
            d[1], d[2], d[3], d[4] = min(d[1], u.x), min(d[2], u.y), max(d[3], u.x), max(d[4], u.y)
        d[5].append(f)
    small = {r for r, d in isl.items() if d[0] * res * res < 4.0 or min(d[3] - d[1], d[4] - d[2]) * res < 1.0}
    # each corner's island and UV as they stand before any face is moved
    was = {(l.face.index, l.vert.index): (find(key(l)), l[uvl].uv.copy()) for f in bm.faces for l in f.loops}
    n_faces = sum(len(isl[r][5]) for r in small)
    welded, pinned = 0, 0
    for r in small:
        for f in isl[r][5]:
            # every corner from one and the same neighbouring island (corners taken from two islands would stretch
            # the face across the map): the island that holds most of the face's corners
            cand = {}
            for ci, l in enumerate(f.loops):
                for l2 in l.vert.link_loops:
                    r2, uv2 = was[(l2.face.index, l2.vert.index)]
                    if r2 not in small:
                        cand.setdefault(r2, {}).setdefault(ci, uv2)
            if not cand:
                continue
            r_best = max(cand, key=lambda q: (len(cand[q]), isl[q][0]))
            got = cand[r_best]
            if len(got) == len(f.loops):
                welded += 1
            else:
                pinned += 1
            first = got[min(got)]
            uvs = [got.get(ci, first) for ci in range(len(f.loops))]
            if max((uvs[i] - uvs[i - 1]).length for i in range(len(uvs))) * res > 12.0:
                uvs = [first] * len(uvs)        # corners from two sides of a seam: the face is held at one corner instead
            for l, g in zip(f.loops, uvs):
                l[uvl].uv = g
    bm.to_mesh(me)
    bm.free()
    print(f"[king6] UV {layer}: {len(isl)} islands, {len(small)} of them under 4 texels or thinner than one texel at {res} ({n_faces} faces); "
          f"{welded} faces laid into their neighbours' islands, {pinned} more held at a neighbour's corner")


def uv_and_export(obj):
    me = obj.data
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    for name, ang, margin in (("UVMap", 66.0, 0.004), ("UVLightmap", 60.0, 0.012)):
        if name not in me.uv_layers:
            me.uv_layers.new(name=name)
        me.uv_layers.active = me.uv_layers[name]
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(ang), island_margin=margin, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode="OBJECT")
    me.uv_layers.active = me.uv_layers["UVMap"]
    me.uv_layers["UVMap"].active_render = True
    weld_sliver_islands(me, "UVMap", 2048)
    os.makedirs(OUT_PUBLIC, exist_ok=True)
    os.makedirs(OUT_WORK, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT_WORK, "king6.blend"))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT_PUBLIC, "king6.glb"), export_format="GLB", use_selection=True, export_yup=True,
                              export_apply=True, export_texcoords=True, export_normals=True, export_tangents=True,
                              export_materials="PLACEHOLDER", export_cameras=False, export_lights=False, export_animations=False)


def render_clay(obj, base_bl, H, path):
    """Clay, front and level, one fixed camera, 2720x1530, the figure centred. No mark is put on the picture."""
    sc = bpy.context.scene
    mat = bpy.data.materials.new("king6_clay")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.62, 0.60, 0.57, 1)
    bsdf.inputs["Roughness"].default_value = 0.62
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    cam_d = bpy.data.cameras.new("clay_cam")
    cam = bpy.data.objects.new("clay_cam", cam_d)
    sc.collection.objects.link(cam)
    D = 16.0
    frac = 0.84  # the sheet's figure stands 1285 of 1530 rows high
    cam_d.sensor_fit = "VERTICAL"
    cam_d.sensor_height = 24.0
    cam_d.lens = 24.0 / (2.0 * (H / frac * 0.5) / D)
    cam.location = base_bl + Vector((D, 0.0, 0.5 * H))
    cam.rotation_euler = (math.radians(90.0), 0.0, math.radians(90.0))
    sc.camera = cam
    for name, loc, energy, size in (("key", (9.0, -6.0, 6.5), 520.0, 5.0), ("fill", (9.0, 7.0, 2.0), 150.0, 7.0), ("rim", (-3.0, 5.0, 7.0), 160.0, 4.0)):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = base_bl + Vector(loc)
        sc.collection.objects.link(lo)
        d = (base_bl + Vector((0, 0, 0.55 * H))) - lo.location
        lo.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("clay_world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.020, 0.019, 0.018, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0
    sc.world = world
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 40
    sc.cycles.use_denoising = True
    sc.render.resolution_x = 2720
    sc.render.resolution_y = 1530
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "Standard"
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("[king6] clay still:", path)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    obj, base_bl, H = build()
    uv_and_export(obj)
    if "--clay" in argv:
        render_clay(obj, base_bl, H, os.path.abspath(argv[argv.index("--clay") + 1]))

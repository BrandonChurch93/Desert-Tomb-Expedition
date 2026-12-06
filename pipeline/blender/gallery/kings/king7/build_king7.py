"""King 7 (gallery, right 1) from MPFB v2.0.18's bundled CC0 base, shaped and posed by script.

Sheet: key T-E in config/showcase.json, the third figure from the left
("skull cap with a horned ring, two crossed blades, robe of dark red drops").
All target numbers come from sheet_measure.json (made by measure_sheet.py) and world/layout.json.

Run (from the repo root):
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/gallery/kings/king7/build_king7.py
Writes (git-ignored): out/work/king7/king7.blend, out/work/king7/geom.npz, out/work/king7/built_landmarks.json

King-local frame while building: the figure faces -Y, +X is its left, +Z is up, z = 0 at the soles.
At the end the figure is turned to face -X (the aisle) and moved to its place on the plinth.
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
GALLERY_DIR = os.path.abspath(os.path.join(HERE, "..", ".."))
if GALLERY_DIR not in sys.path:
    sys.path.insert(0, GALLERY_DIR)
from common import REPO_ROOT, clear_scene, ensure_collection, find_solid, load_gallery_layout, make_object_from_bmesh, three_to_blender  # noqa: E402

OUT = os.environ.get("K7_OUT") or os.path.join(REPO_ROOT, "out", "work", "king7")
os.makedirs(OUT, exist_ok=True)
SHEET = json.load(open(os.path.join(HERE, "sheet_measure.json")))
TH = SHEET["heights_frac_H"]
TW = SHEET["widths_frac_H"]
OUTLINE = SHEET["outline_frac_H"]

HAND_SCALE = float(os.environ.get("K7_HAND_SCALE", "1.28"))  # pass J: by env
# round 13, the hands' large form: the sheet's fists show their fingers' first joints to the aisle at the fist's outer end, four
# fingers apart, with a row of knuckles; here the fists lay with their backs square to the aisle and the fingers behind them.
FIST_TURN = float(os.environ.get("K7_FIST_TURN", "0.25"))      # how far the hand's axis leans to the aisle (its y over its length; 0.12 in round 12, 0.50 in round 13: the sheet has no such lean, measure_fists.py, so round 14 takes half of it back)
FINGER_PINCH = float(os.environ.get("K7_FINGER_PINCH", "0.30"))  # each finger drawn in to its own bones along the knuckle line by this share: the gaps between the fingers
KNUCKLE = float(os.environ.get("K7_KNUCKLE", "0.0022"))        # each knuckle raised by this (fraction of H)
NOSE_K, NOSE_A0, NOSE_A1 = float(os.environ.get("K7_NOSE_K", 0.64)), 0.015, 0.032  # the nose's strip: its width's share kept, its half width and where the easing ends (fractions of H)
THUMB_OFF = float(os.environ.get("K7_THUMB_OFF", 0.0005))  # how far behind the fingers' second joints (toward the chest) the thumb's tip lies, before the hand's scale
FINGER_PLANE = os.environ.get("K7_FINGER_PLANE", "1") == "1"  # round 9: fingers curl square to the knuckle line
THUMB_OFF_L = float(os.environ.get("K7_THUMB_OFF_L", -0.0016))  # round 15: the left hand's own (its thumb stood 2.1 mm off the fingers, the right's 0.3 mm; at -0.0022 one vertex lies 1.2 mm inside a finger)
THUMB_DROP = float(os.environ.get("K7_THUMB_DROP", 0.035))  # round 9: the thumb's place moved toward the little finger along the knuckle line (rig units)
THUMB_BOW, THUMB_BOW_DOWN = float(os.environ.get("K7_THUMB_BOW", 0.035)), float(os.environ.get("K7_THUMB_BOWD", 0.010))  # round 9: the bow toward the chest, and down (it was 0.05 and 0.012 up)
THUMB_DOWN = os.environ.get("K7_THUMB", "1") == "1"  # the thumb laid over the fingers (0: round 7's thumb)
AGE = float(os.environ.get("K7_AGE", 0.50))      # MPFB's head-age target: an old, gaunt face (0.25 read as young)
LAUGH = float(os.environ.get("K7_LAUGH", 1.0))   # MPFB's laugh-lines target: the lines that run from the nose's wings down beside the mouth
MAT_GOLD, MAT_ROBE, MAT_RED, MAT_BLACK = 0, 1, 2, 3
MAT_NAMES = ("king7_gold", "king7_robe", "king7_red", "king7_black")

# ---- numbers set by hand against the table (each is printed back, sheet against built) ----
SB = 2.02            # body scale: MPFB units to metres (shoulder width)
SH_TOP = 0.940       # skull top as a fraction of H (the cap's dome lies over it)
HEAD_X = float(os.environ.get("K7_S_HEAD_X", 1.27))       # extra width of the head (temples)
SHOULDER_IN = 0.02   # shoulders drawn in, as a share of their width
NECK_THIN = 0.10     # the neck drawn thin between shoulders and jaw
TEMPLE_OUT = float(os.environ.get("K7_S_TEMPLE", 0.07))     # the temples widened, so the head fills the band
BROW_FWD, BROW_UP = float(os.environ.get("K7_BROW_FWD", 0.30)), float(os.environ.get("K7_BROW_UP", 0.55))  # round 9: the brow was a shelf (0.80, 0.70)
CHEEK_HOLLOW = float(os.environ.get("K7_HOLLOW", 0.0065))  # round 9: how far the cheek under the cheekbone is drawn back (fraction of H), at the sheet's hollow (0.840 H, 0.036 H off the mid line)
JAW_FIT = ((-0.006, float(os.environ.get("K7_S_JM", 1.0))), (0.000, float(os.environ.get("K7_S_J0", 1.04))), (0.006, float(os.environ.get("K7_J1", 1.08))), (0.012, float(os.environ.get("K7_J2", 1.005))), (0.020, float(os.environ.get("K7_J3", 0.945))), (0.028, float(os.environ.get("K7_J4", 0.915))), (0.040, float(os.environ.get("K7_S_J5", 0.97))), (0.054, float(os.environ.get("K7_S_J6", 1.0))), (0.066, 1.0))  # round 9: sheet over mesh, outline width by row above the chin
SOCKET = float(os.environ.get("K7_SOCKET", "0.0040"))  # round 11: how far the skin round each eye is drawn back (fraction of H); round 15: was 0.0040; both tries stood as dark hollows in the world's close view (ROUND15.md, 2), so the round's take keeps round 14's value
CREASE = float(os.environ.get("K7_CREASE", "0.0022"))  # round 11: the crease over the lid (fraction of H); round 15: was 0.0022 (the wall under the brow stood dark over 0.878 to 0.888 H); both tries stood as dark hollows in the world's close view (ROUND15.md, 2), so the round's take keeps round 14's value
BROW_EDGE = float(os.environ.get("K7_BROW_EDGE", "0.0010"))  # round 11: the brow's edge over the crease, forward (fraction of H)
LID_SX, LID_SZ = float(os.environ.get("K7_LID_SX", "1.07")), float(os.environ.get("K7_LID_SZ", "1.16"))  # round 11: the lid fills its socket
LID_PROUD = float(os.environ.get("K7_LID_PROUD", "0.0015"))  # round 11: the lid's dome stands this far before the socket's skin (fraction of H); round 15: was 0.0015; both tries stood as dark hollows in the world's close view (ROUND15.md, 2), so the round's take keeps round 14's value
LID_LINE = float(os.environ.get("K7_LID_LINE", "0.0027"))  # round 12: 0.0016 read weaker than the sheet's line (0.90 against 0.82 of the lid's light)
LID_DZ = float(os.environ.get("K7_LID_DZ", "-0.0025"))  # round 14: the lid's middle against the socket's (fraction of H): in the front still the lid stood 0.003 to 0.004 H over the sheet's
LID_ARC = float(os.environ.get("K7_LID_ARC", "0.52"))  # round 14: the lid line is an arc from corner to corner that hangs this far under the lid's middle (in its half heights): the sheet's line is the lid's lower edge, not a slit across its middle
LID_UNDER = float(os.environ.get("K7_LID_UNDER", "0.0012"))  # and what lies under the line steps back by this (fraction of H), so the lid stands over the lower lid as a fold
LID_HOOD = float(os.environ.get("K7_LID_HOOD", "0.0"))  # round 14, tried: the lid leans back from its line up to the crease by this (fraction of H), so no part of it faces the aisle squarely (a gold dome mirrors the dark before it as a level band across its middle); round 15, second take: 0.0045 hid the lid behind the socket (dark slots), 0.0012 with the lid taller and prouder shows it from 0.862 to 0.880 H (measure_eye_mesh.py); both tries stood as dark hollows in the world's close view (ROUND15.md, 2), so the round's take keeps round 14's value
EYE_DZ = float(os.environ.get("K7_EYE_DZ", "0.0"))  # round 15: the socket and the lid together, down (fraction of H). measure_eye_profile.py: the sheet's eye is one dark band from 0.870 to 0.890 H with no lit ball in it; the still's ran from 0.878 to 0.894 with a lit ball (LID_HOOD 0 -> 0.0045 takes the ball's light away: the round 14 try, read then by a measure that picked the wrong rows); tried at -0.0035 in round 15 (ROUND15.md, 2); the take keeps 0
LID_OFF = float(os.environ.get("K7_LID_OFF", "0.12"))  # and how far above the lid's lower edge its middle lies (in the lid's half heights)
# Round 16: the sheet's eyes are narrow and open under heavy lids: an almond opening 0.022 H broad and 0.008 H tall with a raised
# rim round it (the upper lid's edge an arch, the lower lid's nearly level), and in it the ball of the eye as a smooth gold dome
# that takes the light (looked at beside T-E, unmarked). So the almond set in the socket is shaped as a ball between two lids:
# no groove, no recess, and the bake darkens nothing on it (k7_lw stays 0). In the lid's half breadths and half heights:
EYE_OPEN = float(os.environ.get("K7_EYE_OPEN", "1"))  # 0: round 14's shut lid with its line
EYE_OW = float(os.environ.get("K7_EYE_OW", "0.74"))  # the opening's half breadth
EYE_OC = float(os.environ.get("K7_EYE_OC", "-0.10"))  # the height of its corners over the almond's middle
EYE_OUP, EYE_ODN = float(os.environ.get("K7_EYE_OUP", "0.56")), float(os.environ.get("K7_EYE_ODN", "0.24"))  # the upper and lower edge at the middle
EYE_BALL = float(os.environ.get("K7_EYE_BALL", "0.0012"))  # the ball's crest stands this far before the almond's own surface (fraction of H)
EYE_LID_T = float(os.environ.get("K7_EYE_LID_T", "0.0010"))  # the lids' thickness at the opening's edge (fraction of H)
EYE_GROOVE = float(os.environ.get("K7_EYE_GROOVE", "0"))  # 1: round 16's lids and ball, with the groove round the ball
EYE_RIM_DN = float(os.environ.get("K7_EYE_RIM_DN", "0.0005"))  # round 18: the lower lid swells this far up to the ball's lower edge (fraction of H; 0: round 17's wall)
EYE_STEP_UP, EYE_STEP_DN = float(os.environ.get("K7_EYE_STEP_UP", "0.0002")), float(os.environ.get("K7_EYE_STEP_DN", "0.0001"))  # round 17: the ball's edge lies this far under the upper and the lower lid's edge (fraction of H)
# round 18: what lies hidden where the almond and the socket's skin cross is taken out on both sides: the skin behind the almond's
# front, and the almond's border behind the skin's front (each by more than EYE_HID_D, a fraction of H; the skin only inside
# EYE_HID_R of the almond's half axes). Their texels held no light, next to the lids' and the skin's own. K7_EYE_HID 0: round 17's.
EYE_HID, EYE_HID_R, EYE_HID_D = float(os.environ.get("K7_EYE_HID", "1")), float(os.environ.get("K7_EYE_HID_R", "0.94")), float(os.environ.get("K7_EYE_HID_D", "0.0002"))
# round 19: the lids' border laid flush on the socket's skin. The almond is a dome that ran into the skin at an angle (measured,
# K7_EYE_FLUSH_DBG: over the upper lid it fell from 5 mm before the skin to 8 mm behind it within 8 mm, some 58 degrees, and only
# 3.6 mm of upper lid stood between the opening and the skin): a sharp corner under the brow, the dark line over the lid in the
# close view from below. Each vertex of the almond's front now lies at the soft least of its own depth and the skin's
# (-k log(exp(-y_dome / k) + exp(-y_skin / k)), k = EYE_FLUSH_K * H): the dome where it stands well before the skin, the skin's own
# surface where the dome ran under it, and a hollow round of about k between the two in place of the corner. The border that lies on
# the skin by less than a twentieth of k is taken out (EYE_FLUSH_CUT, in k). K7_EYE_FLUSH 0: round 18's dome.
EYE_FLUSH, EYE_FLUSH_K, EYE_FLUSH_CUT = float(os.environ.get("K7_EYE_FLUSH", "1")), float(os.environ.get("K7_EYE_FLUSH_K", "0.0010")), float(os.environ.get("K7_EYE_FLUSH_CUT", "3.0"))
EYE_BACK = float(os.environ.get("K7_EYE_BACK", "0"))  # 1: keep the almond's hidden back half (round 16)
EYE_RIM = float(os.environ.get("K7_EYE_RIM", "0.0003" if EYE_GROOVE <= 0.0 else "0.0007"))  # and the raised rim along the edge, over the lid (fraction of H)
S_WEDGE, S_BROW, S_GLAB, S_SINEW, S_BROW_Z = (float(os.environ.get(k_, d_)) for k_, d_ in (("K7_S_WEDGE", "0"), ("K7_S_BROW", "0"), ("K7_S_GLAB", "0"), ("K7_S_SINEW", "0"), ("K7_S_BROW_Z", "0.8925")))  # pass S: see to_local
S_EAR, S_EARKEEP = [0.0], float(os.environ.get("K7_S_EARKEEP", "0"))
JAW_DROP = float(os.environ.get("K7_JDROP", "0.0045"))  # round 10: the jaw's lower edge beside the chin comes down by this (fraction of H)
JAW_IN = -0.19        # the jaw's width against the base's (below zero widens): the sheet's jaw is strong, 0.082 H just above the chin; the base's was 0.065 H
DOME_TOP = 0.963     # the cap\'s dome top, fraction of H
ARM_DIAM = (float(os.environ.get("K7_ARM_U", "0.067")), float(os.environ.get("K7_ARM_F", "0.052")))  # pass I: by env;  # upper arm and forearm, thickness as fractions of H (the sheet's heavy arms)
SHRUG = 12.0            # degrees: the collar bones raised, so the shoulders stand square
SKULL_IN = 0.26        # the skull above the brows drawn in, so the ring is the sheet's width
BLADE_LEAF = float(os.environ.get("K7_BLADE_LEAF", "0.80"))  # round 16: the leaf's fullness (the power of the curve from the greatest breadth to the point; 0: round 14's eight sections)
BLADE_RIDGE = float(os.environ.get("K7_BLADE_RIDGE", "0.042"))  # the mid ridge's height over the blade's plane, metres; round 16: 0.042 (0.032 before), so the ridge reads in the close view
BLADE_G = os.environ.get("K7_BLADE_G", "0") == "1"  # pass G: flat leaf with a midrib and bevelled edges
BLADE_PEAK, BLADE_FOOT = float(os.environ.get("K7_BLADE_PEAK", "0.45")), float(os.environ.get("K7_BLADE_FOOT", "0.58"))  # where the leaf is broadest (share of its length), and its foot's share of that breadth
BLADE_STRAIGHT = float(os.environ.get("K7_BLADE_STRAIGHT", "0"))  # pass I: the power of a straight taper from the greatest breadth to the point (0: the leaf)
BLADE_T, BLADE_RIB, BLADE_RIB_W, BLADE_BEV = (float(os.environ.get(n_, d_)) for n_, d_ in (("K7_BLADE_T", "0.010"), ("K7_BLADE_RIB", "0.014"), ("K7_BLADE_RIB_W", "0.20"), ("K7_BLADE_BEV", "0.30")))  # half thickness of the flat (m), the rib's rise over it (m), the rib's half breadth and the bevel's breadth (shares of the half breadth)
BLADE_GUARD_T = float(os.environ.get("K7_BLADE_GUARD_T", "0.030"))  # the guard's half thickness (m)
BLADE_W = float(os.environ.get("K7_BLADE_W", "0.031"))  # round 14: the sheet's blades are 0.030 to 0.031 H broad (measure_blades.py; 0.035 before) # a blade\'s greatest width, fraction of H (about a forearm\'s)
GRIP_SLANT = math.radians(30.0)  # how far the fist's grip line stands from the blade's line
BLADE_GUARD = float(os.environ.get("K7_BLADE_GUARD", "1.02"))  # round 14: the guard's half breadth over the blade's greatest half breadth (0: none)
BLADE_ROLL_L = math.radians(float(os.environ.get("K7_BLADE_ROLL_L", "8.0")))  # round 15: the blade at the sheet's left is rolled about its own axis, its ridge outward, so its outer facet falls darker as the sheet's does (0.84 against the sheet's 0.64); at 8 degrees it read 0.73, at 14 degrees 0.75 (the take that is laid); the take is laid at 8
BLADE_TILT = math.radians(19.0)  # each blade leans outward across its shoulder (fist near the mid chest to the sheet's tip)
SHOULDER_TOP_OVER_JOINT = 0.058
CAP_FULL = float(os.environ.get("K7_CAP_FULL", "0.85"))        # the share of the upper arm's added weight kept at the shoulder joint (a square, full cap)
CHEST_HALF = 0.084     # half of the robe's width between the upper arms, fraction of H (the sheet shows 0.155 to 0.177 H of pattern there)
ARM_TUCK = float(os.environ.get("K7_ARM_TUCK", "0.0075"))      # fraction of H: the upper arm's middle drawn toward the body, so its added weight does not widen the outline (the sheet's outer edge stands straight at 0.137 H)
SHOULDER_DROP = 0.015   # fraction of H: with SHRUG, makes the shoulder line square and nearly level


def outline_half(f, win=0.03):
    """Half width of the sheet's outline at height f (fraction of H): mean of both sides, smoothed over +-win."""
    rows = [r for r in OUTLINE if abs(r[0] - f) <= win] or [min(OUTLINE, key=lambda r: abs(r[0] - f))]
    return sum(0.5 * (abs(r[1]) + abs(r[2])) for r in rows) / len(rows)


# ------------------------------------------------------------------ small mesh helpers
def loft(bm, rings, mat=0, cap_bottom=False, cap_top=False, closed=True):
    vr = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings]
    n = len(vr[0])
    faces = []
    for a, b in zip(vr, vr[1:]):
        rng = range(n) if closed else range(n - 1)
        for i in rng:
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
    return vr, faces


def ellipsoid(bm, c, r, u=12, v=8, mat=0):
    rings = []
    for iv in range(1, v):
        phi = math.pi * iv / v - 0.5 * math.pi
        cp, sp = math.cos(phi), math.sin(phi)
        rings.append([Vector((c[0] + r[0] * cp * math.cos(2 * math.pi * iu / u), c[1] + r[1] * cp * math.sin(2 * math.pi * iu / u), c[2] + r[2] * sp)) for iu in range(u)])
    loft(bm, rings, mat=mat, cap_bottom=True, cap_top=True)


def tube(bm, pts, radii, segs=8, mat=0):
    """A closed tube along a list of points (round sections, capped)."""
    rings = []
    for i, p in enumerate(pts):
        p = Vector(p)
        d = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        ref = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
        xa = d.cross(ref).normalized()
        ya = d.cross(xa).normalized()
        rings.append([p + (xa * math.cos(2 * math.pi * k / segs) + ya * math.sin(2 * math.pi * k / segs)) * radii[i] for k in range(segs)])
    loft(bm, rings, mat=mat, cap_bottom=True, cap_top=True)


def rot_bone_world(rig, name, q):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[name]
    pb.rotation_mode = "QUATERNION"
    bq = (rig.matrix_world @ pb.matrix).to_3x3().normalized().to_quaternion()
    pb.rotation_quaternion = (pb.rotation_quaternion @ (bq.inverted() @ q @ bq)).normalized()
    bpy.context.view_layer.update()


def bone_pts(rig, name):
    pb = rig.pose.bones[name]
    return rig.matrix_world @ pb.head, rig.matrix_world @ pb.tail


def aim_and_reach(rig, name, target):
    """Turn a bone at its head toward target and scale it so that its tail lands on target."""
    h, t = bone_pts(rig, name)
    q = (t - h).normalized().rotation_difference((Vector(target) - h).normalized())
    rot_bone_world(rig, name, q)
    h, t = bone_pts(rig, name)
    s = (Vector(target) - h).length / max(1e-6, (t - h).length)
    pb = rig.pose.bones[name]
    pb.scale = pb.scale * s
    bpy.context.view_layer.update()
    return s


# ------------------------------------------------------------------ the human base
def shape_human(basemesh):
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    for k, v in (("gender", 1.0), ("age", 0.55), ("muscle", 0.62), ("weight", 0.30), ("proportions", 0.5), ("height", 0.5),
                 ("african", 0.34), ("caucasian", 0.33), ("asian", 0.33)):
        HumanObjectProperties.set_value(k, v, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh)
    tdir = LocationService.get_mpfb_data("targets")
    # Lean, old, strong cheekbones, deep eyes that read as open, a thin mouth: as the sheet has it (generic, likeness of no real person).
    sym = [
        ("cheek/%s-cheek-volume-decr", 0.25), ("cheek/%s-cheek-bones-incr", 0.70), ("cheek/%s-cheek-inner-decr", 0.20),  # round 8: hollow cheeks under high cheekbones
        ("ears/%s-ear-scale-incr", 0.90), ("ears/%s-ear-wing-decr", 0.10), ("ears/%s-ear-scale-vert-incr", 0.80),
        ("eyes/%s-eye-scale-incr", 1.00), ("eyes/%s-eye-trans-out", 1.00), ("eyes/%s-eye-push2-in", 0.60), ("eyes/%s-eye-push1-in", 0.85),
        ("eyes/%s-eye-height2-decr", 0.50), ("eyes/%s-eye-eyefold-down", 0.50),
    ]
    one = [
        ("head/head-oval", 0.60), ("head/head-age-incr", AGE), ("head/head-fat-decr", 0.30), ("head/head-scale-vert-incr", 0.25),
        ("forehead/forehead-temple-decr", 0.30), ("eyebrows/eyebrows-trans-forward", BROW_FWD), ("eyebrows/eyebrows-trans-up", BROW_UP),
        ("nose/nose-scale-horiz-decr", 0.50), ("nose/nose-width2-decr", 0.60), ("nose/nose-width3-decr", 0.60), ("nose/nose-point-down", 0.30),
        ("nose/nose-trans-up", float(os.environ.get("K7_NOSE_UP", "1.0"))), ("nose/nose-scale-vert-decr", float(os.environ.get("K7_NOSE_SHORT", "0.0"))), ("nose/nose-greek-incr", 0.40),
        ("mouth/mouth-scale-horiz-decr", float(os.environ.get("K7_MOUTH_NARROW", "0.25"))), ("mouth/mouth-trans-down", 0.80), ("mouth/mouth-angles-down", float(os.environ.get("K7_MOUTH_ANG", "0.40"))),
        ("mouth/mouth-philtrum-volume-incr", 0.3), ("mouth/mouth-upperlip-volume-incr", 0.30 * float(os.environ.get("K7_LIP", "1"))), ("mouth/mouth-lowerlip-volume-incr", 0.25 * float(os.environ.get("K7_LIP", "1"))), ("mouth/mouth-upperlip-height-incr", 0.20), ("mouth/mouth-lowerlip-height-incr", 0.20), ("mouth/mouth-cupidsbow-incr", 0.4), ("mouth/mouth-laugh-lines-in", LAUGH),  # round 8: the lines beside the nose ("mouth/mouth-scale-depth-decr", 0.60),
        ("chin/chin-bones-incr", 0.50), ("chin/chin-prominent-incr", 0.45),
        ("neck/neck-scale-vert-incr", 0.50), ("neck/neck-double-decr", 0.50),
        ("torso/torso-scale-horiz-incr", 0.25), ("torso/torso-vshape-incr", 0.3),
    ]
    for it_ in [x for x in os.environ.get("K7_EXTRA_T", "").split(",") if x]:  # pass L: further MPFB targets by env, "group/name:weight" ("%s" in a name: both sides)
        nm_, w_ = it_.rsplit(":", 1)
        (sym if "%s" in nm_ else one).append((nm_, float(w_)))
    todo = [(p % s, w) for p, w in sym for s in ("l", "r")] + one
    n = 0
    for rel, w in todo:
        fp = os.path.join(tdir, rel + ".target.gz")
        if os.path.exists(fp):
            TargetService.load_target(basemesh, fp, weight=w)
            n += 1
    print(f"[king7] targets applied {n}/{len(todo)}")


def pose(rig, P):
    """Arms crossed at the wrists in front of the chest; each fist closed round a handle.

    P holds target points in MPFB units (see build()). The figure's right arm lies in front.
    """
    info = {}
    for side, sx in (("r", -1.0), ("l", 1.0)):
        if f"clavicle_{side}" in rig.pose.bones:  # square shoulders
            rot_bone_world(rig, f"clavicle_{side}", Quaternion((0.0, 1.0, 0.0), math.radians(-sx * SHRUG)))
        aim_and_reach(rig, f"upperarm_{side}", P[f"elbow_{side}"])
        s = aim_and_reach(rig, f"lowerarm_{side}", P[f"wrist_{side}"])
        info[f"lowerarm_scale_{side}"] = s
        # hand: wrist bent so the handle stands BLADE_TILT from upright, leaning outward on the far side
        d = Vector((-sx * math.sin(BLADE_TILT), 0.0, math.cos(BLADE_TILT)))  # the blade's direction (the fist lies on the far side)
        # round 7: the sheet's fist carries on along its forearm, rising past the crossing, and the grip lies slanted in it; so the
        # hand is set to a grip line GRIP_SLANT nearer upright than the blade (the blade itself still runs to the sheet's tip)
        d = Vector((-sx * math.sin(BLADE_TILT - GRIP_SLANT), 0.0, math.cos(BLADE_TILT - GRIP_SLANT)))
        fa_h, fa_t = bone_pts(rig, f"lowerarm_{side}")
        fa = (fa_t - fa_h).normalized()
        h_t = (fa - d * fa.dot(d))
        h_t.y = -FIST_TURN * h_t.length  # round 13: the fist's outer end, with the fingers' first joints, turns to the aisle (0.12: flat to the chest)
        h_t = (h_t - d * h_t.dot(d)).normalized()
        wr, _ = bone_pts(rig, f"hand_{side}")
        kn, _ = bone_pts(rig, f"middle_01_{side}")
        rot_bone_world(rig, f"hand_{side}", (kn - wr).normalized().rotation_difference(h_t))
        # roll about the hand's axis until the knuckle line (little finger to forefinger) lies along the blade
        for _ in range(2):
            wr, _ = bone_pts(rig, f"hand_{side}")
            kn, _ = bone_pts(rig, f"middle_01_{side}")
            ax = (kn - wr).normalized()
            i0, _ = bone_pts(rig, f"index_01_{side}")
            p0, _ = bone_pts(rig, f"pinky_01_{side}")
            ac = (i0 - p0)
            ac = (ac - ax * ac.dot(ax)).normalized()
            dd = (d - ax * d.dot(ax)).normalized()
            ang = math.atan2(ac.cross(dd).dot(ax), ac.dot(dd))
            rot_bone_world(rig, f"hand_{side}", Quaternion(ax, ang))
        # the sheet's fists are broad and blocky, taller than the forearm is thick (by eye; no measure): the hand and its fingers are made larger
        # pass N, point b: the hand stood 0.099 H from the wrist to the fingers' front (T-E's fist about 0.055 H): K7_N_HAND_LEN
        # shortens the hand and its fingers along the hand's own axis (the bone's Y), the breadth across the knuckles stays.
        rig.pose.bones[f"hand_{side}"].scale = (HAND_SCALE, HAND_SCALE * float(os.environ.get("K7_N_HAND_LEN", "1.0")), HAND_SCALE)
        bpy.context.view_layer.update()
        # close the fingers round the handle: turn each joint about the knuckle line, toward the palm
        i0, _ = bone_pts(rig, f"index_01_{side}")
        p0, _ = bone_pts(rig, f"pinky_01_{side}")
        across = (p0 - i0).normalized()
        wr, _ = bone_pts(rig, f"hand_{side}")
        kn, _ = bone_pts(rig, f"middle_01_{side}")
        palm = wr + (kn - wr) * 0.55 + Vector((0.0, 0.035, 0.0))  # the palm faces the chest (+Y)

        def curl(bname, deg, axis):
            pb = rig.pose.bones[bname]
            pb.rotation_mode = "QUATERNION"
            q0 = pb.rotation_quaternion.copy()
            best = None
            for sg in (1.0, -1.0):
                pb.rotation_quaternion = q0.copy()
                rot_bone_world(rig, bname, Quaternion(axis, math.radians(sg * deg)))
                dist = (bone_pts(rig, bname)[1] - palm).length
                if best is None or dist < best[0]:
                    best = (dist, pb.rotation_quaternion.copy())
            pb.rotation_quaternion = best[1]
            bpy.context.view_layer.update()

        # the palm faces the chest (+Y): every joint of a finger turns the same way about the knuckle line, toward the palm,
        # so the fingers close round the grip into a fist (a sign found joint by joint left them half open)
        n_palm = Vector((0.0, 1.0, 0.0))
        n_palm = (n_palm - across * n_palm.dot(across)).normalized()
        for finger in ("index", "middle", "ring", "pinky"):
            fh, ft = bone_pts(rig, f"{finger}_01_{side}")
            print(f"[king7] pass P: finger {finger} {side}: bones " + ", ".join("%.1f mm" % ((bone_pts(rig, f"{finger}_0{s_}_{side}")[1] - bone_pts(rig, f"{finger}_0{s_}_{side}")[0]).length * 1000) for s_ in (1, 2, 3)))
            if FINGER_PLANE:
                # round 9: each finger is first laid square to the knuckle line (no splay), so that it curls in its own plane. The
                # forefinger's end joint had come up over the fist's top as a stub (MEASURED: the skin over the fist was index_03).
                for seg in (1, 2, 3):
                    sh_, st_ = bone_pts(rig, f"{finger}_0{seg}_{side}")
                    dd_ = (st_ - sh_).normalized()
                    dp_ = dd_ - across * dd_.dot(across)
                    if dp_.length > 1e-6:
                        q_ = dd_.rotation_difference(dp_.normalized())
                        if q_.angle > 1e-4:
                            rot_bone_world(rig, f"{finger}_0{seg}_{side}", q_)
                fh, ft = bone_pts(rig, f"{finger}_01_{side}")
            sg = 1.0 if across.cross((ft - fh).normalized()).dot(n_palm) > 0 else -1.0
            # pass P, point 3 (the lead: "open the fingers round a grip of T-E's thickness; do not thin the bar inside the fist"):
            # the three joints' turns by env (K7_P_CURL, degrees; they stood 78, 96, 58: a fist closed on itself, whose hollow took
            # a bar of 4 to 5 mm only)
            for seg, deg in zip((1, 2, 3), [float(x_) for x_ in os.environ.get("K7_P_CURL", "78,96,58").split(",")]):
                rot_bone_world(rig, f"{finger}_0{seg}_{side}", Quaternion(across, math.radians(sg * deg)))
        # Round 8: the thumb lies over the fingers (it stood up over the fist as a peak). In a fist round a handle the thumb goes
        # round the handle's far side and lies on the second joints of the fore and middle fingers, on the side of the chest. So
        # the thumb is first laid straight toward a point bowed out to the chest, then its tip is brought, joint by joint, onto
        # the second joints of those two fingers from the chest's side.
        if THUMB_DOWN:
            back = Vector((0.0, 1.0, 0.0))
            i2h, i2t = bone_pts(rig, f"index_02_{side}")
            m2h, m2t = bone_pts(rig, f"middle_02_{side}")
            tgt = (i2h + i2t + m2h + m2t) / 4.0 + back * ((THUMB_OFF_L if side == "l" else THUMB_OFF) * HAND_SCALE) + across * THUMB_DROP  # round 9: lower along the knuckle line, so no joint of the thumb stands over the fist
            tb = bone_pts(rig, f"thumb_01_{side}")[0]
            bow = (tb + tgt) / 2.0 + back * THUMB_BOW + across * THUMB_BOW_DOWN
            for seg in (1, 2, 3):
                th, tt = bone_pts(rig, f"thumb_0{seg}_{side}")
                q = (tt - th).normalized().rotation_difference((bow - tb).normalized())
                if q.angle > 1e-4:
                    rot_bone_world(rig, f"thumb_0{seg}_{side}", q)
            for _ in range(8):
                for seg, lim in ((3, 25.0), (2, 25.0), (1, 12.0)):
                    bname = f"thumb_0{seg}_{side}"
                    th, _t = bone_pts(rig, bname)
                    tip = bone_pts(rig, f"thumb_03_{side}")[1]
                    q = (tip - th).normalized().rotation_difference((tgt - th).normalized())
                    if q.angle > 1e-4:
                        rot_bone_world(rig, bname, Quaternion(q.axis, min(q.angle, math.radians(lim))))
            print(f"[king7] thumb {side}: tip to its place {(bone_pts(rig, f'thumb_03_{side}')[1] - tgt).length:.4f} m; place from the forefinger's knuckle {tuple(round(x, 3) for x in (tgt - bone_pts(rig, f'index_01_{side}')[0]))}")
        else:
            tgt = bone_pts(rig, f"index_03_{side}")[1]
            for seg, lim in ((1, 60.0), (2, 75.0), (3, 75.0)):
                bname = f"thumb_0{seg}_{side}"
                th, tt = bone_pts(rig, bname)
                q = (tt - th).normalized().rotation_difference((tgt - th).normalized())
                if q.angle > 1e-4:
                    rot_bone_world(rig, bname, Quaternion(q.axis, min(q.angle, math.radians(lim))))
    bpy.context.view_layer.update()
    for side in ("r", "l"):  # what the hands do, printed
        wr, _ = bone_pts(rig, f"hand_{side}")
        kn, _ = bone_pts(rig, f"middle_01_{side}")
        i0, _ = bone_pts(rig, f"index_01_{side}")
        p0, _ = bone_pts(rig, f"pinky_01_{side}")
        _, tip = bone_pts(rig, f"middle_03_{side}")
        _, tht = bone_pts(rig, f"thumb_03_{side}")
        f = lambda v: tuple(round(x, 3) for x in v)
        print(f"[king7] forefinger {side}: its tip over its knuckle along the knuckle line {(bone_pts(rig, f'index_03_{side}')[1] - i0).dot((i0 - p0).normalized()):+.4f} (rig units; above zero stands over the fist)")
        print(f"[king7] hand {side}: axis {f((kn - wr).normalized())} knuckle line {f((i0 - p0).normalized())} middle tip from knuckle {f(tip - kn)} thumb tip from knuckle {f(tht - kn)} thumb tip above the index knuckle along the knuckle line {(tht - i0).dot((i0 - p0).normalized()):+.3f} hand length {(kn - wr).length:.3f}")
    return info


# ------------------------------------------------------------------ build
def build():
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.rigservice import RigService

    clear_scene()
    col = ensure_collection("king7")
    area = load_gallery_layout()
    solid = find_solid(area, "Gold king, right 1: King 7")
    plinth = find_solid(area, "Plinth, right 1")
    H = float(solid["size"][1])
    cx, cy, cz = solid["centre"]
    plinth_top = plinth["centre"][1] + plinth["size"][1] * 0.5
    assert abs((cy - H * 0.5) - plinth_top) < 1e-6, "the king's solid must stand on the plinth's top"
    base_bl = three_to_blender(cx, plinth_top, cz)
    print(f"[king7] H={H} base(three)={[cx, plinth_top, cz]} base(blender)={tuple(base_bl)}")

    basemesh = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=False, scale=0.1)
    shape_human(basemesh)
    rig = HumanService.add_builtin_rig(basemesh, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, basemesh)
    bpy.context.view_layer.update()

    # rest measures in MPFB units
    co = np.array([v.co[:] for v in basemesh.data.vertices])
    sk = basemesh.data.shape_keys
    if sk is not None:  # the shaped human is the mix of its targets, not the basis
        basis = np.array([d.co[:] for d in sk.reference_key.data])
        co = basis.copy()
        for kb in sk.key_blocks:
            if kb != sk.reference_key and abs(kb.value) > 1e-6:
                co += kb.value * (np.array([d.co[:] for d in kb.data]) - basis)
    vg = {g.name: g.index for g in basemesh.vertex_groups}
    body_idx = [v.index for v in basemesh.data.vertices if any(g.group == vg["body"] for g in v.groups)]
    cb = co[body_idx]
    sj = bone_pts(rig, "upperarm_l")[0]
    z_shn = sj.z + SHOULDER_TOP_OVER_JOINT  # top of the arm over the shoulder joint, MPFB units (checked on the built outline)
    eye_n = []
    for n in ("helper-l-eye", "helper-r-eye"):
        pts = co[[v.index for v in basemesh.data.vertices if any(g.group == vg[n] for g in v.groups)]]
        eye_n.append((Vector(pts.mean(0)), float(0.5 * (pts[:, 0].max() - pts[:, 0].min()))))
    z_hj = bone_pts(rig, "head")[0].z
    z_top_n = float(cb[:, 2].max())
    # chin: the lowest point of the jaw on the mid line, under the lips and in front of the neck
    lips = co[[v.index for v in basemesh.data.vertices if any(g.group == vg["lips"] for g in v.groups)]]
    z_lips, y_lips = float(lips[:, 2].mean()), float(lips[:, 1].min())
    midl = cb[(np.abs(cb[:, 0]) < 0.012) & (cb[:, 2] < z_lips) & (cb[:, 2] > z_lips - 0.09) & (cb[:, 1] < y_lips + 0.030)]
    z_chin_n = float(midl[:, 2].min())
    z_nb = z_shn + 0.012       # the neck's stretch starts just over the shoulders
    z_piv = z_chin_n - 0.006   # and ends just under the chin: the head above it is scaled whole
    print(f"[king7] rest: z_shn={z_shn:.3f} z_nb={z_nb:.3f} z_piv={z_piv:.3f} z_chin={z_chin_n:.3f} z_hj={z_hj:.3f} z_top={z_top_n:.3f}")

    # --- the map from MPFB units to king-local metres ---
    Z_SH = (TH["shoulders (top of the arm)"] - SHOULDER_DROP) * H  # the neck side lies lower; the raised collar bones bring the outer points back up
    Z_CHIN = TH["chin"] * H
    SH = (SH_TOP * H - Z_CHIN) / (z_top_n - z_chin_n)  # head scale: chin to skull top
    Z_NB = Z_SH + (z_nb - z_shn) * SB
    Z_PIV = Z_CHIN - (z_chin_n - z_piv) * SH
    head_piv = Vector((0.0, bone_pts(rig, "head")[0].y))
    print(f"[king7] SB={SB} SH={SH:.3f} neck base at {Z_NB / H:.3f} H, pivot at {Z_PIV / H:.3f} H")

    z_eye_n = float(eye_n[0][0].z)
    z_el_n = z_shn - 0.16  # about the elbows' height at rest pose scale, MPFB units

    def to_local(p):
        if p.z <= z_nb:
            t = min(1.0, max(0.0, (p.z - z_el_n) / (z_shn - z_el_n)))
            sx = 1.0 - SHOULDER_IN * t * t * (3 - 2 * t)  # the sheet's shoulders are narrower than its elbows
            return Vector((p.x * SB * sx, p.y * SB, Z_SH + (p.z - z_shn) * SB))
        if p.z <= z_piv:
            t = (p.z - z_nb) / (z_piv - z_nb)
            ts = t * t * (3 - 2 * t)
            thin = 1.0
            sxy = (SB * (1 - ts) + SH * ts) * thin
            xn_, yn_, zn_ = p.x * (SB * (1 - SHOULDER_IN) * (1 - ts) + SH * HEAD_X * ts) * thin, head_piv.y * SB + (p.y - head_piv.y) * sxy, Z_NB + t * (Z_PIV - Z_NB)
            # pass S, K7_S_SINEW: the neck's two sinews, from under the jaw's corners down to the pit between the collar bones, each
            # a soft ridge, and the throat between them a little back (T-E's neck is two cords and a hollow, not a column).
            if S_SINEW > 0.0 and (p.y - head_piv.y) < 0.0:
                xs_ = (0.008 + 0.016 * t) * H
                e_ = min(1.0, t / 0.2) * min(1.0, (1.0 - t) / 0.15)
                yn_ -= S_SINEW * H * e_ * math.exp(-((abs(xn_) - xs_) / (0.0050 * H)) ** 2)
                yn_ += 0.6 * S_SINEW * H * e_ * math.exp(-(xn_ / (0.0080 * H)) ** 2)
            return Vector((xn_, yn_, zn_))
        zl = Z_PIV + (p.z - z_piv) * SH
        u = min(1.0, max(0.0, (zl - 0.912 * H) / (0.018 * H)))  # the skull draws in under the cap only: the forehead's sides run straight up to the band
        # the jaw's width set to the sheet's, from the cheekbones down: most at the mouth's row, none at the head's pivot
        Zc_, Zm_ = 0.860 * H, 0.822 * H
        if zl >= Zm_:
            wj = min(1.0, max(0.0, (Zc_ - zl) / (Zc_ - Zm_)))
        else:
            wj = min(1.0, max(0.0, (zl - Z_PIV) / max(1e-6, Zm_ - Z_PIV)))
        wj = wj * wj * (3 - 2 * wj)
        wt = min(1.0, max(0.0, (zl - 0.868 * H) / (0.030 * H)))  # the temples: the sheet's head runs straight up from the cheekbones to the band
        wt = wt * wt * (3 - 2 * wt)
        xl = p.x * SH * HEAD_X * (1.0 - SKULL_IN * u * u * (3 - 2 * u)) * (1.0 - JAW_IN * wj) * (1.0 + TEMPLE_OUT * wt)
        # round 8: a long narrow nose. The head's widening had widened the nose and its bridge with it; the strip about the mid line
        # is drawn narrow again from under the nose's base up to the brow, and the skin beside it is eased out to its old place.
        wn = min(1.0, max(0.0, (zl - 0.836 * H) / (0.006 * H))) * min(1.0, max(0.0, (0.893 * H - zl) / (0.008 * H)))
        wn *= 1.0 - 0.55 * min(1.0, max(0.0, (zl - 0.866 * H) / (0.010 * H)))  # less between the eyes: the lids' inner corners stay closed
        if wn > 0.0 and abs(xl) < NOSE_A1 * H and (p.y - head_piv.y) < 0.0:
            a_ = abs(xl)
            g_ = a_ * NOSE_K if a_ <= NOSE_A0 * H else NOSE_K * NOSE_A0 * H + (a_ - NOSE_A0 * H) * (NOSE_A1 - NOSE_K * NOSE_A0) / (NOSE_A1 - NOSE_A0)
            xl = math.copysign(a_ + (g_ - a_) * wn, xl)
        yl = head_piv.y * SB + (p.y - head_piv.y) * SH
        # round 9: the lower face to the sheet's outline, row by row (the sheet's face is gaunt: narrower at the mouth's and the
        # cheeks' rows, squarer just above the chin). JAW_FIT is the width's factor at heights above the chin (fractions of H),
        # eased in from the mid line outward (nose and mouth keep their place) and from the head's pivot plane forward.
        fr = min(1.0, max(0.0, (head_piv.y * SB + 0.015 * H - yl) / (0.030 * H)))
        fr = fr * fr * (3 - 2 * fr)
        dz_ = (zl - Z_CHIN) / H
        if fr > 0.0 and JAW_FIT[0][0] < dz_ < JAW_FIT[-1][0]:
            k_ = next(i for i in range(1, len(JAW_FIT)) if JAW_FIT[i][0] >= dz_)
            (d0, c0), (d1, c1) = JAW_FIT[k_ - 1], JAW_FIT[k_]
            c_ = c0 + (c1 - c0) * (dz_ - d0) / (d1 - d0)
            xl *= 1.0 + (c_ - 1.0) * fr * min(1.0, abs(xl) / (0.025 * H)) * (1.0 - S_EARKEEP * min(1.0, 2.0 * S_EAR[0]))
        # round 10: the row 0.006 H over the chin. Widening could not reach it (a factor of 1.34 there gave 0.0686 against the
        # sheet's 0.0744: the chin's underside is round, so that row cuts it where it turns under). The jaw's lower edge is
        # brought down beside the chin instead, so the chin is square: nothing at the mid line, most from 0.032 H outward.
        if JAW_DROP > 0.0 and fr > 0.0 and -0.008 < dz_ < 0.022:
            wx_ = min(1.0, max(0.0, (abs(xl) - 0.014 * H) / (0.018 * H)))
            wx_ = wx_ * wx_ * (3 - 2 * wx_)
            wz_ = 1.0 if dz_ < 0.007 else min(1.0, max(0.0, 1.0 - (dz_ - 0.007) / 0.015))
            zl -= JAW_DROP * H * wx_ * wz_ * wz_ * (3 - 2 * wz_) * fr
        if (p.y - head_piv.y) < 0.0:
            # round 9: the cheek's hollow under the cheekbone, at the sheet's row; the skin is drawn back, most at its middle
            hx, hz = (abs(xl) - 0.041 * H) / (0.010 * H), (zl - 0.838 * H) / (0.012 * H)
            yl += CHEEK_HOLLOW * H * math.exp(-(hx * hx + hz * hz))
        # pass S (Dec 5): T-E's head beside the clay in T-E's own frame, unmarked (out/work/king7_S/pairG_TE_R4.png). The outline's
        # widths by row lay within a few thousandths of T-E's from round 9 on, but inside the outline the lower face was one flat
        # front plane with square corners (a block), and the brow one straight shelf. Three things by env, each nothing at 0:
        # K7_S_WEDGE: the cheeks and the jaw's sides turn away from the front plane: from 0.016 H off the mid line outward the skin
        # is drawn back, most from the mouth's row down to the chin, nothing at the cheekbone's row (which so stands as a bone).
        if S_WEDGE > 0.0 and (p.y - head_piv.y) < 0.0:
            wx_ = min(1.0, max(0.0, (abs(xl) - 0.016 * H) / (0.030 * H)))
            wz_ = min(1.0, max(0.0, (0.866 * H - zl) / (0.022 * H))) * min(1.0, max(0.0, (zl - (Z_CHIN - 0.012 * H)) / (0.012 * H)))
            yl += S_WEDGE * H * wx_ * wx_ * wz_ * wz_ * (3 - 2 * wz_) * fr * (1.0 - S_EARKEEP * min(1.0, 2.0 * S_EAR[0]))
        # K7_S_BROW: two brows, each an arch that stands forward over its eye (crest over the eye's middle, both ends lower), and
        # K7_S_GLAB: the skin between them drawn back, so the two arches do not join into one bar.
        if (S_BROW > 0.0 or S_GLAB > 0.0) and (p.y - head_piv.y) < 0.0:
            ax_ = abs(xl) / H
            if 0.004 < ax_ < 0.050:
                za_ = S_BROW_Z - 0.0050 * ((ax_ - 0.026) / 0.018) ** 2
                e_ = min(1.0, max(0.0, (ax_ - 0.006) / 0.008)) * min(1.0, max(0.0, (0.048 - ax_) / 0.010))
                yl -= S_BROW * H * e_ * math.exp(-((zl / H - za_) / 0.0036) ** 2)
            if S_GLAB > 0.0:
                yl += S_GLAB * H * math.exp(-(ax_ / 0.0065) ** 2) * math.exp(-((zl / H - (S_BROW_Z - 0.003)) / 0.0060) ** 2)
        return Vector((xl, yl, zl))

    def to_native(x_m, y_m, z_m):  # below the neck only
        zn = z_shn + (z_m - Z_SH) / SB
        t = min(1.0, max(0.0, (zn - z_el_n) / (z_shn - z_el_n)))
        return Vector((x_m / (SB * (1.0 - SHOULDER_IN * t * t * (3 - 2 * t))), y_m / SB, zn))

    # --- robe sections (king-local metres), from the sheet's outline ---
    hem_f = TH["hem"]
    el_f = TH["elbows (outline steps in)"]
    robe_top_f = 0.762
    ROBE_SHOULDER_F = 0.705
    CY = -0.02

    robe_full_f = el_f + 0.035  # the column keeps its width up to under the forearms: no ledge below the elbows

    def robe_ab(f):
        if f <= robe_full_f:
            a = outline_half(min(max(f, hem_f + 0.005), el_f - 0.02), win=0.018) * H
            # round 8: the wrapped body narrows to the ankles in depth as in width (it kept 0.066 H of depth to the hem: a tube from the side)
            q_ = min(1.0, max(0.0, (f - hem_f) / (0.46 - hem_f)))
            b = a * (0.58 + 0.12 * q_ * q_ * (3 - 2 * q_))
        else:
            a0 = outline_half(el_f - 0.02) * H
            t = (f - robe_full_f) / (robe_top_f - robe_full_f)
            # chest between the arms: the sheet shows 0.18 H of robe between the upper arms; closes under the collar
            a = a0 + (CHEST_HALF * H - a0) * min(1.0, t / 0.16)
            b = 0.70 * a0 * (1.0 - 0.22 * t * t)
            if f > ROBE_SHOULDER_F:  # the robe's shoulder: it closes in a rounded slope to the neck, under the collar
                q = (f - ROBE_SHOULDER_F) / (robe_top_f - ROBE_SHOULDER_F)
                k = math.sqrt(max(0.0, 1.0 - q ** 1.6))
                a = 0.030 * H + (a - 0.030 * H) * k
                b = 0.030 * H + (b - 0.030 * H) * k
        return a, b

    chest_front = CY - robe_ab(0.63)[1]
    arm_r = 0.070  # forearm radius near the wrist, metres
    y_back_arm = chest_front - arm_r - 0.02           # the figure's left arm, behind
    y_front_arm = y_back_arm - 1.6 * arm_r           # the figure's right arm, in front
    wz = TH["wrists (crossing, mid)"] * H + float(os.environ.get("K7_WRIST_DZ", "0")) * H  # pass L: T-E's fists sit 0.014 H lower than ours stood: the collar shows over the crossing
    ELB_X, ELB_Z = float(os.environ.get("K7_ELBOW_X", "1.0")), float(os.environ.get("K7_ELBOW_Z", "0.550"))
    # pass N, the lead's note of 3:59, point b ("yours cross at the wrists in one knot at the centre; T-E's forearms lie flatter and
    # cross higher on the forearm, so that each fist sits before the opposite side of the chest"): K7_N_WRIST_PAST, share of H, how
    # far each wrist lies past the mid line on the far side (it stood 0.006 H short of the mid line: -0.006).
    N_WP = float(os.environ.get("K7_N_WRIST_PAST", "-0.006"))
    P = {
        "elbow_r": to_native(-0.114 * H * ELB_X, -0.17, ELB_Z * H), "elbow_l": to_native(0.120 * H * ELB_X, -0.12, ELB_Z * H),  # pass I: by env
        # each wrist lies just past the mid line, on the far side
        "wrist_r": to_native(N_WP * H, y_front_arm, wz - 0.002 * H), "wrist_l": to_native(-N_WP * H, y_back_arm, wz - 0.002 * H),  # the wrists cross at the mid chest; the fists lie near it
    }
    info = pose(rig, P)
    print(f"[king7] pose: {info}")

    # --- take the posed mesh ---
    dg = bpy.context.evaluated_depsgraph_get()
    ev = basemesh.evaluated_get(dg)
    me = ev.to_mesh()
    bm_h = bmesh.new()
    bm_h.from_mesh(me)
    ev.to_mesh_clear()
    dl = bm_h.verts.layers.deform.verify()
    bmesh.ops.delete(bm_h, geom=[v for v in bm_h.verts if v[dl].get(vg["body"], 0.0) <= 0.0], context="VERTS")  # the base's body only: no helper, no joint cube
    lm = {}
    for b in rig.pose.bones:
        h, t = bone_pts(rig, b.name)
        lm[b.name + "_head"] = to_local(h)
        lm[b.name + "_tail"] = to_local(t)

    def w(v, names):
        return sum(v[dl].get(vg[n], 0.0) for n in names if n in vg)

    arm_groups = [g for g in vg if any(g.startswith(p) for p in ("upperarm", "lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb"))]
    low_groups = [g for g in vg if any(g.startswith(p) for p in ("pelvis", "spine_01", "spine_02", "thigh", "calf", "foot", "ball"))]
    arm_w = {v.index: w(v, arm_groups) for v in bm_h.verts}
    low_w = {v.index: w(v, low_groups) for v in bm_h.verts}
    ear_w = {v.index: v[dl].get(vg["ears"], 0.0) for v in bm_h.verts}
    # heavy arms, as the sheet has them: each arm's flesh is pushed out from its bone's axis
    def arm_diam(side, part, a, b):
        rr = []
        ab = b - a
        for v in bm_h.verts:
            if w(v, [g for g in vg if g.startswith(part) and g.endswith(f"_{side}")]) > 0.6:
                t = (v.co - a).dot(ab) / ab.length_squared
                if 0.35 < t < 0.65:
                    rr.append((v.co - (a + ab * t)).length)
        return 2.0 * float(np.percentile(rr, 85)) if rr else 0.0

    FA_TAPER = float(os.environ.get("K7_R_FA_TAPER", "0.0"))
    def thicken(side):
        ua, ub, la, lb = lm[f"upperarm_{side}_head"], lm[f"lowerarm_{side}_head"], lm[f"lowerarm_{side}_head"], lm[f"hand_{side}_head"]
        ku = min(1.8, max(1.0, ARM_DIAM[0] * H / max(1e-6, arm_diam(side, "upperarm", ua, ub))))
        kl = min(1.8, max(float(os.environ.get("K7_ARM_F_MIN", "1.0")), ARM_DIAM[1] * H / max(1e-6, arm_diam(side, "lowerarm", la, lb))))  # pass L: the forearm may be drawn slimmer than the base's own (T-E 0.031 near the wrist, 0.039 at the middle)
        segs = [(ua, ub, "upperarm", ku, 0.30), (la, lb, "lowerarm", kl, 0.0)]
        groups = {n: [g for g in vg if g.startswith(n) and g.endswith(f"_{side}")] for n in ("upperarm", "lowerarm")}
        for v in bm_h.verts:
            move = Vector()
            for a, b, name, k, t0 in segs:
                wv = w(v, groups[name])
                if wv <= 0.0:
                    continue
                ab = b - a
                t = max(0.0, min(1.0, (v.co - a).dot(ab) / ab.length_squared))
                ramp = 1.0 if t0 <= 0 else min(1.0, CAP_FULL + (1.0 - CAP_FULL) * t / t0)  # round 8: the cap of the upper arm keeps most of the arm's weight (it was eased to 0.35 at the joint, which sloped the shoulder's corner)
                # pass R: T-E's forearm is full at the elbow and slim at the wrist (by eye at four times: about 0.06, 0.045, 0.032 H);
                # ours was one tube. K7_R_FA_TAPER: the forearm's factor runs from k * (1 + taper) at the elbow to k * (1 - taper) at the wrist.
                kk = k * (1.0 + FA_TAPER * (1.0 - 2.0 * t)) if name == "lowerarm" else k
                move += (v.co - (a + ab * t)) * (kk - 1.0) * wv * ramp
            v.co += move
            wu = w(v, groups["upperarm"])
            if wu > 0.0:
                tu = max(0.0, min(1.0, (v.co - ua).dot(ub - ua) / (ub - ua).length_squared))
                v.co.x -= (1.0 if side == "l" else -1.0) * ARM_TUCK * H * wu * math.sin(math.pi * tu ** 0.7) ** 2  # most just under the cap, none at the joint and little at the elbow
        print(f"[king7] arm {side}: made heavier by {ku:.2f} (upper) and {kl:.2f} (fore); now {arm_diam(side, 'upperarm', ua, ub) / H:.3f} and {arm_diam(side, 'lowerarm', la, lb) / H:.3f} H")

    for v in bm_h.verts:
        S_EAR[0] = ear_w.get(v.index, 0.0)  # pass S: the ears keep their place when the jaw under them is drawn in (K7_S_EARKEEP)
        v.co = to_local(v.co)
    S_EAR[0] = 0.0
    for side in ("l", "r"):
        thicken(side)
    # pass I: T-E's ears are large; each ear grows about its root (the weighted middle of its lower-weight ring), by env
    EAR_K = float(os.environ.get("K7_EAR_K", "1.0"))
    if EAR_K != 1.0:
        for sgn in (-1.0, 1.0):
            ev = [v for v in bm_h.verts if ear_w[v.index] > 0.05 and v.co.x * sgn > 0.0]
            if not ev:
                continue
            cen = sum((v.co * ear_w[v.index] for v in ev), Vector()) / sum(ear_w[v.index] for v in ev)
            xin = min(abs(v.co.x) for v in ev if ear_w[v.index] > 0.5)
            root = Vector((sgn * xin, cen.y, cen.z))
            for v in ev:
                v.co = root + (v.co - root) * (1.0 + (EAR_K - 1.0) * min(1.0, ear_w[v.index]))
        print("[king7] pass I: ears grown by", EAR_K)
    # pass S: T-E's ear ends in a round lobe at about 0.837 H; the grown ear hung to 0.824 H in a point (the wide jaw had hidden
    # it). K7_S_LOBE (below 1): what lies under the ear's middle is drawn up toward it by this factor.
    # pass S (the lead, 11:40: "T-E's stand out from the head at the height of eyes and nose"): the whole ear lifted by K7_S_EAR_UP of H
    if float(os.environ.get("K7_S_EAR_UP", "0")) != 0.0:
        for v in bm_h.verts:
            if ear_w[v.index] > 0.05:
                v.co.z += float(os.environ.get("K7_S_EAR_UP", "0")) * H * min(1.0, 2.0 * ear_w[v.index])
    S_LOBE = float(os.environ.get("K7_S_LOBE", "1.0"))
    if S_LOBE != 1.0:
        for sgn in (-1.0, 1.0):
            ev = [v for v in bm_h.verts if ear_w[v.index] > 0.05 and v.co.x * sgn > 0.0]
            if not ev:
                continue
            zc_ = sum(v.co.z * ear_w[v.index] for v in ev) / sum(ear_w[v.index] for v in ev)
            for v in ev:
                if v.co.z < zc_:
                    v.co.z = zc_ + (v.co.z - zc_) * (1.0 - (1.0 - S_LOBE) * min(1.0, 2.0 * ear_w[v.index]))
            print("[king7] pass S: lobe drawn up by", S_LOBE, "about", zc_ / H)

    # pass G (Dec 4): mass front to back. The sheet's front view fixes the widths, not the depths; from the hall's side he read
    # as a flat post with pipe arms. Each arm's flesh is scaled in depth only (y, about its bone's axis): a full cap at the
    # shoulder (the deltoid), a swell at the middle of the upper arm, a thick forearm up to the wrist. No x or z moves.
    UA_DEEP, FA_DEEP, DELT_DEEP = (float(os.environ.get(n_, d_)) for n_, d_ in (("K7_UA_DEEP", "1.0"), ("K7_FA_DEEP", "1.0"), ("K7_DELT_DEEP", "0.0")))
    def mass(side):
        ua, ub, la, lb = lm[f"upperarm_{side}_head"], lm[f"lowerarm_{side}_head"], lm[f"lowerarm_{side}_head"], lm[f"hand_{side}_head"]
        gu = [g for g in vg if g.startswith("upperarm") and g.endswith(f"_{side}")]
        gl = [g for g in vg if g.startswith("lowerarm") and g.endswith(f"_{side}")]
        for v in bm_h.verts:
            wu, wl = min(1.0, w(v, gu)), min(1.0, w(v, gl))
            if wu > 0.0:
                ab = ub - ua
                t = max(0.0, min(1.0, (v.co - ua).dot(ab) / ab.length_squared))
                ax = ua + ab * t
                k = 1.0 + (UA_DEEP - 1.0) * (0.55 + 0.45 * math.sin(math.pi * min(1.0, max(0.0, (t - 0.18) / 0.72))) ** 2) + DELT_DEEP * math.exp(-((t - 0.10) / 0.20) ** 2)
                v.co.y = ax.y + (v.co.y - ax.y) * (1.0 + (k - 1.0) * wu)
            if wl > 0.0:
                ab = lb - la
                t = max(0.0, min(1.0, (v.co - la).dot(ab) / ab.length_squared))
                ax = la + ab * t
                k = 1.0 + (FA_DEEP - 1.0) * (0.80 + 0.20 * math.sin(math.pi * t))
                v.co.y = ax.y + (v.co.y - ax.y) * (1.0 + (k - 1.0) * wl)
    if UA_DEEP != 1.0 or FA_DEEP != 1.0 or DELT_DEEP != 0.0:
        for side in ("l", "r"):
            mass(side)
        print("[king7] pass G: arms' depth", UA_DEEP, FA_DEEP, DELT_DEEP)

    def shape_hand(side):
        """Round 13: the fingers stand apart and the knuckles stand up (the base's fingers, scaled with the hand, lay skin to skin
        and read as one smooth block). Returns the measures before and after: the gap between neighbouring fingers' skins at the
        first joint's middle, and the knuckles' rise over the line between their neighbours' valleys."""
        fingers = ("index", "middle", "ring", "pinky")
        i0, p0 = lm[f"index_01_{side}_head"], lm[f"pinky_01_{side}_head"]
        across = (p0 - i0).normalized()
        pitch = (p0 - i0).length / 3.0

        def gaps():
            # along the knuckle line: each finger's skin about its first joint's middle; the clear space between neighbours
            ext = []
            for fn in fingers:
                a, b = lm[f"{fn}_01_{side}_head"], lm[f"{fn}_01_{side}_tail"]
                mid, ab = (a + b) / 2.0, (b - a)
                xs = [(v.co - i0).dot(across) for v in bm_h.verts if w(v, [f"{fn}_01_{side}"]) > 0.5 and abs((v.co - mid).dot(ab) / ab.length_squared) < 0.25]
                ext.append((min(xs), max(xs)) if xs else (0.0, 0.0))
            return [round(ext[k + 1][0] - ext[k][1], 4) for k in range(3)]

        g0 = gaps()
        for fn in fingers:
            segs = [(lm[f"{fn}_0{k}_{side}_head"], lm[f"{fn}_0{k}_{side}_tail"]) for k in (1, 2, 3)]
            names = [f"{fn}_0{k}_{side}" for k in (1, 2, 3)]
            for v in bm_h.verts:
                wv = w(v, names)
                if wv <= 0.05:
                    continue
                best = None
                for a, b in segs:
                    ab = b - a
                    t = max(0.0, min(1.0, (v.co - a).dot(ab) / ab.length_squared))
                    q = a + ab * t
                    d = (v.co - q).length
                    if best is None or d < best[0]:
                        best = (d, q)
                v.co -= across * ((v.co - best[1]).dot(across) * FINGER_PINCH * min(1.0, wv))
        bm_h.normal_update()
        rise = []
        for fn in fingers:
            kn = lm[f"{fn}_01_{side}_head"]
            moved = 0.0
            for v in bm_h.verts:
                if w(v, [f"hand_{side}"] + [f"{f2}_01_{side}" for f2 in fingers]) <= 0.3:
                    continue
                dv = v.co - kn
                if dv.dot(v.normal) <= 0.0:
                    continue
                da = dv.dot(across)
                dr = (dv - across * da).length
                k = math.exp(-(da / (0.36 * pitch)) ** 2) * math.exp(-(dr / (0.75 * pitch)) ** 2)
                v.co += v.normal * (KNUCKLE * H * k)
                moved = max(moved, KNUCKLE * H * k)
            rise.append(round(moved, 4))
        # pass K, point 2: T-E's fists show the back of the hand as a broad fan: a ridge runs from the wrist to each knuckle.
        TENDON = float(os.environ.get("K7_TENDON", "0"))
        if TENDON > 0.0 and f"hand_{side}_head" in lm:
            wr_ = lm[f"hand_{side}_head"]
            for fn in fingers:
                kn = lm[f"{fn}_01_{side}_head"]
                ab = kn - wr_
                for v in bm_h.verts:
                    if w(v, [f"hand_{side}"]) <= 0.3:
                        continue
                    t = (v.co - wr_).dot(ab) / ab.length_squared
                    if t < 0.15 or t > 1.0:
                        continue
                    q = wr_ + ab * t
                    dv = v.co - q
                    if dv.dot(v.normal) <= 0.0:
                        continue
                    da = dv.dot(across)
                    v.co += v.normal * (TENDON * H * math.exp(-(da / (0.26 * pitch)) ** 2) * min(1.0, (t - 0.15) / 0.35))
        # pass K, point 2: the fist and the forearm measured as they show from the front (shares of H): the fist along the
        # knuckle line and from the wrist joint to the fingers' front; the forearm across its axis at its middle and near the wrist
        try:
            hn = [g_ for g_ in vg if g_.endswith(f"_{side}") and (g_.startswith("hand") or any(g_.startswith(f_) for f_ in fingers))]
            fv = [v for v in bm_h.verts if w(v, hn) > 0.5]
            wr_, el_ = lm[f"hand_{side}_head"], lm[f"lowerarm_{side}_head"]
            ax_ = (wr_ - el_)
            axf = Vector((ax_.x, 0.0, ax_.z)).normalized()
            acf = Vector((across.x, 0.0, across.z)).normalized()
            hs = [(v.co - wr_).dot(acf) for v in fv]
            ls = [(v.co - wr_).dot(axf) for v in fv]
            nf = Vector((-axf.z, 0.0, axf.x))
            ln = [g_ for g_ in vg if g_.endswith(f"_{side}") and g_.startswith("lowerarm")]
            th = {}
            for nm_, t0, t1 in (("middle", 0.45, 0.55), ("near the wrist", 0.80, 0.90)):
                ps = [(v.co - el_).dot(nf) for v in bm_h.verts if w(v, ln) > 0.5 and t0 <= (v.co - el_).dot(ax_) / ax_.length_squared <= t1]
                th[nm_] = round((max(ps) - min(ps)) / H, 4) if ps else None
            fl_ = Vector((ax_.x, 0.0, ax_.z)).length
            print(f"[king7] pass K: MEASURE {side}: fist along the knuckle line {(max(hs) - min(hs)) / H:.4f} H, wrist to fingers' front {(max(ls) - min(ls)) / H:.4f} H; forearm across: {th}; forearm elbow to wrist as seen from the front {fl_ / H:.4f} H")
        except Exception as e_:
            print("[king7] pass K: MEASURE failed", e_)
        return {"gaps between the fingers' skins at the first joint (m), before": g0, "after": gaps(), "knuckles raised by (m)": rise, "finger pitch (m)": round(pitch, 4)}

    hand_m = {side: shape_hand(side) for side in ("l", "r")}
    # pass G: the fists deeper front to back (y only, about each fist's own middle), so they read big from the hall's side
    FIST_DEEP = float(os.environ.get("K7_FIST_DEEP", "1.0"))
    if FIST_DEEP != 1.0:
        for side in ("l", "r"):
            gh = [g for g in vg if g.endswith(f"_{side}") and any(g.startswith(p_) for p_ in ("hand", "index", "middle", "ring", "pinky", "thumb"))]
            ws_ = [(v, min(1.0, w(v, gh))) for v in bm_h.verts]
            ys_ = [v.co.y for v, wv in ws_ if wv > 0.5]
            cy_ = 0.5 * (min(ys_) + max(ys_))
            for v, wv in ws_:
                if wv > 0.0:
                    v.co.y = cy_ + (v.co.y - cy_) * (1.0 + (FIST_DEEP - 1.0) * wv)
            print(f"[king7] pass G: fist {side} depth {(max(ys_) - min(ys_)) / H:.4f} H before, times {FIST_DEEP}")
    print("[king7] HANDS", json.dumps(hand_m))
    # a thin neck, as the sheet has it: the neck's flesh drawn toward its axis by its own weight
    nk_a, nk_b = lm["neck_01_head"], lm["head_head"]
    for v in bm_h.verts:
        wv = w(v, ["neck_01"])
        if wv > 0.0:
            t = max(0.0, min(1.0, (v.co.z - nk_a.z) / max(1e-6, nk_b.z - nk_a.z)))
            ax = nk_a + (nk_b - nk_a) * t
            k = NECK_THIN * min(1.0, wv * 1.5)
            v.co.x -= (v.co.x - ax.x) * k
            v.co.y -= (v.co.y - ax.y) * k * 0.6
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        ua = [v.co.x * sgn for v in bm_h.verts if w(v, [f"upperarm_{side}"]) > 0.5 and 0.63 * H < v.co.z < 0.67 * H]
        if ua:
            print(f"[king7] upper arm {side}: thickness at 0.65 H = {(max(ua) - min(ua)) / H:.3f} H (sheet {TW['upper arm thickness']:.3f}), outer edge {max(ua) / H:.3f} H")
    # drop what the robe hides: belly, hips, legs, feet
    kill = [f for f in bm_h.faces if all(low_w[v.index] > 0.5 and arm_w[v.index] < 0.2 for v in f.verts) or all(v.co.z < 0.45 * H and arm_w[v.index] < 0.2 for v in f.verts)]
    bmesh.ops.delete(bm_h, geom=kill, context="FACES")
    for f in bm_h.faces:
        f.material_index = MAT_GOLD
    bm_h.normal_update()
    bm_h.verts.ensure_lookup_table()
    print(f"[king7] human kept: {len(bm_h.faces)} faces")

    # --- head measures (king-local) ---
    head_v = [v for v in bm_h.verts if v.co.z > Z_CHIN]
    skull_top = max(v.co.z for v in head_v)
    # The band: the sheet is seen from below the head, so its band rides higher over the face (about 0.913 to 0.928 H at the
    # face's axis) than at the outline (0.895 to 0.917 H, the table's rows). The forehead reads by the axis rows: a narrow band there.
    ring_b, ring_t = float(os.environ.get("K7_RING_B", "0.919")) * H, float(os.environ.get("K7_RING_T", "0.931")) * H  # round 8: the sheet's rows beside the axis by code (band lit 0.919 to 0.931 H, its shadow to 0.913 H, forehead lit below)
    if os.environ.get("K7_DEBUG"):
        import numpy as _np
        zz = _np.array([v.co.z for v in head_v]) / H
        print("[king7] DEBUG head z hist", _np.histogram(zz, bins=[0.8, 0.84, 0.88, 0.92, 0.94, 0.96, 0.98, 1.0, 1.02])[0].tolist())
        for v in sorted(head_v, key=lambda v: -v.co.z)[:5]:
            print("[king7] DEBUG top vert", [round(c, 3) for c in v.co], {g: round(v[dl].get(i, 0), 2) for g, i in vg.items() if v[dl].get(i, 0) > 0})
        print("[king7] DEBUG eyes", eye_n, [to_local(c) for c, r in eye_n])
    eyes = [to_local(c) for c, r in eye_n]
    if os.environ.get("K7_FACE_DEBUG"):
        be = [e for e in bm_h.edges if e.is_boundary and e.verts[0].co.z > Z_CHIN]
        seen, loops = set(), []
        adjv = {}
        for e in be:
            for v in e.verts:
                adjv.setdefault(v.index, []).append(e)
        for e in be:
            if e.index in seen:
                continue
            st, vs_ = [e], set()
            seen.add(e.index)
            while st:
                x = st.pop()
                for v in x.verts:
                    vs_.add(v)
                    for e2 in adjv[v.index]:
                        if e2.index not in seen:
                            seen.add(e2.index)
                            st.append(e2)
            loops.append(vs_)
        for L in loops:
            xs_ = [v.co.x / H for v in L]; ys_ = [v.co.y / H for v in L]; zs_ = [v.co.z / H for v in L]
            print(f"[king7] FACE loop n={len(L)} x {min(xs_):+.4f}..{max(xs_):+.4f} y {min(ys_):+.4f}..{max(ys_):+.4f} z {min(zs_):.4f}..{max(zs_):.4f}")
        mid = sorted([v for v in head_v if abs(v.co.x) < 0.0012 * H and v.co.y < eyes[0].y + 0.02 * H], key=lambda v: -v.co.z)
        print("[king7] FACE midline z,y:", [(round(v.co.z / H, 4), round(v.co.y / H, 4)) for v in mid])
        print("[king7] FACE eyes", [(round(c.x / H, 4), round(c.y / H, 4), round(c.z / H, 4)) for c in eyes], [r for c, r in eye_n], "SH", SH, "Z_CHIN", Z_CHIN / H)

    # Round 11: the eyes hardly read from the aisle. On the sheet each shut eye lies in a hollow under the brow: a dark arched
    # crease over the lid and a dark lid line under it (measure_eyes.py). So the skin round each eye is drawn back into a socket
    # (SOCKET deep at the eye's middle, nothing at the brow's crest and at the nose's ridge), and the lid sits in it.
    if SOCKET > 0.0:
        ex_, ez_ = 0.5 * 0.0511 * H, 0.8706 * H + 0.0062 * H + EYE_DZ * H
        srx, srz_up, srz_dn = 1.55 * 0.0145 * H, 1.55 * 0.0082 * H, 1.9 * 0.0082 * H
        y_front = min(v.co.y for v in bm_h.verts if abs(v.co.z - ez_) < 0.02 * H and abs(v.co.x) < 0.06 * H)
        n_s = 0
        for v in bm_h.verts:
            if v.co.y > y_front + 0.035 * H or abs(v.co.z - ez_) > 2.2 * srz_dn:
                continue
            for sx in (-1.0, 1.0):
                dx_, dz_ = (v.co.x - sx * ex_) / srx, (v.co.z - ez_) / (srz_up if v.co.z > ez_ else srz_dn)
                q_ = dx_ * dx_ + dz_ * dz_
                if q_ < 1.0:
                    v.co.y += SOCKET * H * (1.0 - q_) ** 2
                    n_s += 1
                # the crease round the lid: deep over it (the dark arch under the brow), light under it (the lid line's own fold);
                # and the brow's edge just over the crease comes forward a little, so the arch has a lit edge above its dark
                r_ = math.hypot((v.co.x - sx * ex_) / (LID_SX * 0.0145 * H), (v.co.z - ez_) / (LID_SZ * 0.0082 * H))
                up_ = v.co.z > ez_
                v.co.y += (CREASE if up_ else 0.45 * CREASE) * H * math.exp(-((r_ - 1.10) / 0.16) ** 2)
                if up_:
                    v.co.y -= BROW_EDGE * H * math.exp(-((r_ - 1.55) / 0.22) ** 2) * max(0.0, 1.0 - ((v.co.x - sx * ex_) / (2.0 * 0.0145 * H)) ** 2)
        print("EYE_SOCKET vertices drawn back %d, %.4f H at the middle" % (n_s, SOCKET))
    bm = bm_h.copy()
    # Round 10: a number on each face that the bake reads (an attribute of the mesh, not exported): 1 a dagger's blade, 2 the neck
    # band, 3 the gash in the foot block. The gold's own values stay as they are everywhere else.
    L_PART = bm.faces.layers.float.new("k7_part")
    L_RAD = bm.verts.layers.float.new("k7_rad")  # on the neck band: metres from the neck's axis, for its fine round brushing
    L_GA = bm.verts.layers.float.new("k7_ga")  # round 11, on the foot block: metres along the gash's line from its lower end
    L_GP = bm.verts.layers.float.new("k7_gp")  # and metres across it (both are level in the front view, so they hold between vertices)
    L_LD = bm.verts.layers.float.new("k7_ld")  # round 13, on the lids: how far above the lid line the vertex lies (in the lid's half heights)
    L_LW = bm.verts.layers.float.new("k7_lw")  # and the line's weight there (1 at the lid's middle, 0 at its corners and off the lids)
    L_EYE = bm.verts.layers.float.new("k7_eye")  # round 16: 1 the ball of an eye, 2 its upper lid, 3 its lower lid (for the measures; the bake does not read it)
    L_ALM = bm.verts.layers.float.new("k7_alm")  # round 19: 1 on every vertex of an eye's almond (for the faces' turn at the end)
    bvh_body = BVHTree.FromBMesh(bm_h)

    # --- eyes: lidded balls set in the openings (gold, carved, no pupil: the sheet's eyes are nearly shut) ---
    # The sheet's eyes are shut: a large heavy lid over each, its lower edge the lid line. Each is one carved almond set into the
    # socket (width and height from sheet_face.json and the sheet's rows: lid line 0.871 H, brow's shadow 0.890 H).
    LID_RX, LID_RZ, LID_RY = LID_SX * 0.0145 * H, LID_SZ * 0.0082 * H, 0.0075 * H
    lids = []
    eye_gone = set()  # faces of the eyes that are never seen; taken out after both eyes are shaped
    LID_X, LID_Z = 0.5 * 0.0511 * H, (0.8706 * H + 0.0062 * H + LID_DZ * H + EYE_DZ * H)  # the sheet's eye spacing and lid line (sheet_face.json)
    y_fr = []
    for sx in (-1.0, 1.0):
        for dx in (-0.6, -0.3, 0.0, 0.3, 0.6):
            for dz in (-0.5, 0.0, 0.5):
                h_ = bvh_body.ray_cast(Vector((sx * LID_X + dx * LID_RX, -2.0, LID_Z + dz * LID_RZ)), Vector((0.0, 1.0, 0.0)))[0]
                if h_ is not None:
                    y_fr.append(h_.y)
    y_fr.sort()
    y_apex = y_fr[len(y_fr) // 4] - (0.0002 + LID_PROUD) * H  # the lid's crest stands before the socket's skin, behind the brow
    for sx in (-1.0, 1.0):
        c = Vector((sx * LID_X, y_apex + LID_RY, LID_Z))
        y_c = c.y
        lids.append(c)
        n_v0 = len(bm.verts)
        old_v = set(bm.verts)  # round 18: the almond's vertices are found as those that were not there before (a new vertex may take a removed one's place in the mesh's order)
        ellipsoid(bm, (c.x, y_c, c.z), (LID_RX, LID_RY, LID_RZ), u=32 if EYE_OPEN > 0.0 else 28 if LID_LINE > 0.0 else 20, v=36 if EYE_OPEN > 0.0 else 26 if LID_LINE > 0.0 else 12, mat=MAT_GOLD)
        if EYE_OPEN > 0.0:
            bm.verts.ensure_lookup_table()
            new_l = [v_ for v_ in bm.verts if v_ not in old_v]
            for v_ in new_l:
                v_[L_ALM] = 1.0
            for v_ in new_l:
                if v_.co.y >= y_c:
                    continue
                xr, zr = (v_.co.x - c.x) / LID_RX, (v_.co.z - c.z) / LID_RZ
                xo = xr / EYE_OW
                arch = max(0.0, 1.0 - xo * xo)
                z_up, z_dn = EYE_OC + EYE_OUP * arch, EYE_OC - EYE_ODN * arch
                edge_ = max(0.0, 1.0 - (xr * xr + zr * zr)) ** 0.5  # 0 at the almond's border, where it meets the socket's skin
                ef_ = min(1.0, edge_ / 0.45)
                if abs(xo) < 1.0 and z_dn < zr < z_up:
                    u_ = (zr - EYE_OC) / (z_up - EYE_OC) if zr >= EYE_OC else (EYE_OC - zr) / (EYE_OC - z_dn)
                    if EYE_GROOVE > 0.0:  # round 16: the ball's edge and the lid's edge both lay on the almond's own surface: a groove ran round the ball
                        v_.co.y -= EYE_BALL * H * (1.0 - u_ * u_) * arch ** 0.5
                    else:
                        # round 17: the ball rises from just under the lids' edges (a small step under the upper lid, next to none
                        # over the lower one), so no groove runs round it and the torch's light, which comes from below, finds no wall
                        us_ = u_ if zr >= EYE_OC else -u_
                        step_ = EYE_STEP_DN + (EYE_STEP_UP - EYE_STEP_DN) * 0.5 * (1.0 + us_)
                        if EYE_RIM_DN > 0.0 and zr < EYE_OC:
                            # round 18: under its crest the ball falls with no slope at its lower edge (a smooth step) onto a lower lid
                            # that swells up to meet it; before, a wall of 3.5 mm in 7 mm stood there, faced the floor and read as a dark line
                            crest_ = ef_ * (EYE_LID_T - 0.5 * (EYE_STEP_DN + EYE_STEP_UP)) * H + EYE_BALL * H * arch ** 0.5
                            edge_dn = ef_ * (EYE_LID_T + EYE_RIM_DN * arch ** 0.5 - EYE_STEP_DN) * H
                            v_.co.y -= edge_dn + (crest_ - edge_dn) * (1.0 - u_ * u_ * (3.0 - 2.0 * u_))
                        else:
                            v_.co.y -= ef_ * (EYE_LID_T - step_) * H + EYE_BALL * H * (1.0 - u_ * u_) * arch ** 0.5
                    v_[L_EYE] = 1.0  # the ball
                else:
                    if abs(xo) < 1.0:
                        d_ = (zr - z_up) if zr >= z_up else (z_dn - zr)
                    else:
                        d_ = math.hypot((abs(xo) - 1.0) * EYE_OW, zr - EYE_OC)
                    if EYE_GROOVE > 0.0:
                        v_.co.y -= ef_ * (EYE_LID_T * H * min(1.0, d_ / 0.07) + EYE_RIM * H * math.exp(-((d_ - 0.07) / 0.08) ** 2))
                    else:  # the lid keeps its thickness up to its edge; the rim, on the upper lid only, lies on the edge itself
                        rim_ = EYE_RIM * math.exp(-(d_ / 0.10) ** 2) if zr >= EYE_OC else (EYE_RIM_DN * arch ** 0.5 * math.exp(-(d_ / 0.30) ** 2) if abs(xo) < 1.0 else 0.0)
                        v_.co.y -= ef_ * (EYE_LID_T + rim_) * H
                    v_[L_EYE] = 2.0 if zr >= EYE_OC else 3.0  # the upper lid, the lower lid
            d_pre = {}  # round 19: how far each vertex of the almond's front lay behind the skin's front before it was laid flush (metres)
            if EYE_FLUSH > 0.0:
                k_ = EYE_FLUSH_K * H
                n_f, lift_ = 0, []
                dbg_ = {}
                for v_ in new_l:
                    if v_.co.y > y_c + 1e-7:
                        continue
                    h_ = bvh_body.ray_cast(Vector((v_.co.x, -2.0, v_.co.z)), Vector((0.0, 1.0, 0.0)))[0]
                    if h_ is None:
                        continue
                    d_ = v_.co.y - h_.y  # behind the skin: > 0
                    d_pre[v_] = d_
                    if os.environ.get("K7_EYE_FLUSH_DBG"):
                        xr, zr = (v_.co.x - c.x) / LID_RX, (v_.co.z - c.z) / LID_RZ
                        sec_ = "up" if zr > abs(xr) * 0.6 else "dn" if zr < -abs(xr) * 0.6 else ("in" if xr * sx < 0 else "out")
                        dbg_.setdefault((sec_, min(19, int(math.hypot(xr, zr) * 20))), []).append(-d_ * 1000.0)
                    y_n = min(v_.co.y, h_.y) - k_ * math.log(1.0 + math.exp(-abs(d_) / k_))
                    if d_ > -6.0 * k_:
                        n_f += 1
                        lift_.append((v_.co.y - y_n, v_[L_EYE]))
                    v_.co.y = y_n
                for sec_ in ("up", "dn", "in", "out"):
                    if dbg_:
                        print("DBG side %+d %s, mm before the skin: " % (int(sx), sec_) + "; ".join("r%.2f %s" % (q_ / 20.0, ",".join("%.1f" % t_ for t_ in sorted(dbg_[(sec_, q_)])[:: max(1, len(dbg_[(sec_, q_)]) // 4)])) for q_ in range(6, 20) if (sec_, q_) in dbg_))
                print("EYE_FLUSH side %+d: k %.2f mm; vertices moved by more than a four-hundredth of k %d; the ball's greatest lift %.2f mm, the lids' %.2f mm" % (
                    int(sx), k_ * 1000.0, n_f, 1000.0 * max([t_[0] for t_ in lift_ if t_[1] == 1.0] or [0.0]), 1000.0 * max([t_[0] for t_ in lift_ if t_[1] != 1.0] or [0.0])))
            if EYE_BACK <= 0.0:
                # round 17: the almond's back half lies inside the head and is never seen; its texels held no light and no
                # occlusion, next to the lids' own. It is taken out.
                new_ = set(new_l)
                eye_gone.update(f_ for f_ in bm.faces if all(w_ in new_ for w_ in f_.verts) and all(w_.co.y > y_c + 0.15 * LID_RY for w_ in f_.verts))
            if EYE_HID > 0.0:
                new_ = set(new_l)
                alm_f = [f_ for f_ in bm.faces if all(w_ in new_ for w_ in f_.verts)]
                idx_, pts_ = {}, []
                for f_ in alm_f:
                    for w_ in f_.verts:
                        if w_ not in idx_:
                            idx_[w_] = len(pts_)
                            pts_.append(w_.co.copy())
                bvh_alm = BVHTree.FromPolygons(pts_, [[idx_[w_] for w_ in f_.verts] for f_ in alm_f])

                def skin_hidden(w_):
                    xr, zr = (w_.co.x - c.x) / LID_RX, (w_.co.z - c.z) / LID_RZ
                    if xr * xr + zr * zr >= EYE_HID_R * EYE_HID_R or abs(w_.co.y - y_c) > 3.0 * LID_RY:
                        return False
                    h_ = bvh_alm.ray_cast(Vector((w_.co.x, -2.0, w_.co.z)), Vector((0.0, 1.0, 0.0)))[0]
                    return h_ is not None and w_.co.y > h_.y + EYE_HID_D * H

                def almond_hidden(w_):
                    if w_ in d_pre:  # round 19: laid flush; hidden means: it lies on the skin, the dome ran under it by more than EYE_FLUSH_CUT k
                        return d_pre[w_] > max(EYE_HID_D * H, EYE_FLUSH_CUT * EYE_FLUSH_K * H)
                    h_ = bvh_body.ray_cast(Vector((w_.co.x, -2.0, w_.co.z)), Vector((0.0, 1.0, 0.0)))[0]
                    return h_ is not None and w_.co.y > h_.y + EYE_HID_D * H

                gone_s = [f_ for f_ in bm.faces if not any(w_ in new_ for w_ in f_.verts) and all(skin_hidden(w_) for w_ in f_.verts)]
                gone_a = [f_ for f_ in alm_f if all(almond_hidden(w_) for w_ in f_.verts)]
                print("EYE_HID side %+d: skin faces taken out %d, almond faces taken out %d of %d" % (int(sx), len(gone_s), len(gone_a), len(alm_f)))
                eye_gone.update(gone_s)
                eye_gone.update(gone_a)
        elif LID_LINE > 0.0:
            # round 11: the lid line, a soft groove across the lid's lower part (the sheet's dark line at 0.8706 H; it rises a
            # little toward both corners), so the shut eye reads as an upper lid over a lower one
            bm.verts.ensure_lookup_table()
            for v_ in bm.verts[n_v0:]:
                xr, zr = (v_.co.x - c.x) / LID_RX, (v_.co.z - c.z) / LID_RZ
                zl = (0.8706 * H - c.z) / LID_RZ + LID_OFF + 0.22 * xr * xr
                if LID_ARC > 0.0:
                    zl = -LID_ARC * max(0.0, 1.0 - xr * xr)
                if v_.co.y < y_c:
                    v_.co.y += LID_LINE * H * math.exp(-((zr - zl) / 0.17) ** 2) * max(0.0, 1.0 - xr * xr) ** 0.5
                    if LID_HOOD > 0.0 and zr > zl:
                        v_.co.y += LID_HOOD * H * (zr - zl) / (1.0 - zl)
                    if LID_ARC > 0.0 and zr < zl:
                        v_.co.y += LID_UNDER * H * min(1.0, (zl - zr) / 0.17) * max(0.0, 1.0 - xr * xr) ** 0.5
                    # round 13: the bake carves and darkens the line from these two (the mesh's groove alone gave 0.91 of the
                    # lid's light against the sheet's 0.82)
                    v_[L_LD], v_[L_LW] = zr - zl, max(0.0, 1.0 - xr * xr) ** 0.5

    if eye_gone:
        bmesh.ops.delete(bm, geom=list(eye_gone), context="FACES")
        bm.verts.ensure_lookup_table()
        bm.faces.ensure_lookup_table()
        print("EYE faces never seen, taken out: %d; ball, upper lid, lower lid vertices left: %s" % (len(eye_gone), [sum(1 for w_ in bm.verts if w_[L_EYE] == k_) for k_ in (1.0, 2.0, 3.0)]))

    # --- the face, measured from the mesh by code (fractions of H; the sheet's column is measure_face.py's) ---
    def skin_y(x, z):
        hit, _, _, _ = bvh_body.ray_cast(Vector((x, -2.0, z)), Vector((0.0, 1.0, 0.0)))
        return hit.y if hit is not None else None

    def face_measure():
        mm = 0.0005
        out = {}
        # the cheek's edge at the cheekbones: seen from the front, where the skin falls back to the ear (the largest step in depth)
        cw = []
        for sg in (-1.0, 1.0):
            xs_ = []
            for zf in (0.858, 0.862, 0.866):
                sec = [(i * 0.001, skin_y(sg * i * 0.001, zf * H)) for i in range(int(0.035 * H / 0.001), int(0.085 * H / 0.001))]
                sec = [(x, y) for x, y in sec if y is not None]
                k = max(range(1, len(sec)), key=lambda i: sec[i][1] - sec[i - 1][1])
                xs_.append(sec[k - 1][0])
            cw.append(sum(xs_) / len(xs_))
        out["face width at the cheekbones"] = sum(cw) / H
        jw = []
        for sg in (-1.0, 1.0):  # the jaw just above the chin, the sheet's row (chin + 0.012 H): the outline's width
            x = 0.08 * H
            while x > 0.0 and skin_y(sg * x, Z_CHIN + 0.012 * H) is None:
                x -= mm
            jw.append(x)
        out["jaw width just above the chin"] = sum(jw) / H
        # ears: the rows where the head's outer edge steps out and in again, read as on the sheet (rows one sheet pixel apart)
        px = H / 1223.0
        rows_, halfs = [], []
        z = 0.897 * H
        while z > 0.818 * H:
            e = []
            for sg in (-1.0, 1.0):
                last = 0.0
                for i in range(int(0.03 * H / 0.001), int(0.10 * H / 0.001)):
                    if skin_y(sg * i * 0.001, z) is not None:
                        last = i * 0.001
                e.append(last)
            rows_.append(z / H)
            halfs.append(0.5 * (e[0] + e[1]) / H)
            z -= px
        hs_ = [sum(halfs[max(0, i - 1):i + 2]) / len(halfs[max(0, i - 1):i + 2]) for i in range(len(halfs))]
        st = [hs_[i + 4] - hs_[i] for i in range(len(hs_) - 4)]
        ti = max((i for i in range(len(st)) if 0.868 < rows_[i] < 0.895), key=lambda i: st[i])
        bi = min((i for i in range(len(st)) if 0.822 < rows_[i] < 0.862), key=lambda i: st[i])
        out["ear top"], out["ear bottom"] = rows_[ti + 2], rows_[bi + 2]
        out["ear height"] = out["ear top"] - out["ear bottom"]
        out["head width at the ears"] = 2.0 * max(hs_[i] for i in range(len(hs_)) if out["ear bottom"] < rows_[i] < out["ear top"])
        out["eye spacing (centre to centre)"] = abs(lids[0].x - lids[1].x) / H
        # the eye's opening: where the ball lies before the skin, seen from the front
        ws, hs = [], []
        for c in lids:
            xs_, zs_ = [], []
            x = c.x - 1.05 * LID_RX
            while x < c.x + 1.05 * LID_RX:
                z = c.z - 1.05 * LID_RZ
                while z < c.z + 1.05 * LID_RZ:
                    q = 1.0 - ((x - c.x) / LID_RX) ** 2 - ((z - c.z) / LID_RZ) ** 2
                    if q > 0.0:
                        ys = skin_y(x, z)
                        if ys is None or c.y - LID_RY * math.sqrt(q) < ys - 1e-4:
                            xs_.append(x)
                            zs_.append(z)
                    z += mm
                x += mm
            ws.append((max(xs_) - min(xs_)) / H if xs_ else 0.0)
            hs.append((max(zs_) - min(zs_)) / H if zs_ else 0.0)
            out.setdefault("lid line height", (min(zs_) / H) if zs_ else 0.0)
        out["eye width"], out["lid height"] = sum(ws) / 2, sum(hs) / 2
        # brow: the foremost point over the eye's centre, under the ring
        zs_ = [eyes[0].z + 0.003 * H + i * mm for i in range(int((ring_b - eyes[0].z - 0.003 * H) / mm))]
        col = [(skin_y(eyes[0].x, z), z) for z in zs_]
        col = [(y, z) for y, z in col if y is not None]
        brow_z = min(col)[1]
        out["brow"] = brow_z / H
        out["brow to chin"] = (brow_z - Z_CHIN) / H
        # the mid line from the brow down: nose tip, nose base (the first hollow under the tip), the line of the mouth
        prof = [(z, skin_y(0.0, z)) for z in [brow_z - i * mm for i in range(int((brow_z - Z_CHIN) / mm))]]
        prof = [(z, y) for z, y in prof if y is not None]
        it = min(range(len(prof)), key=lambda i: prof[i][1])
        ib = next((i for i in range(it + 2, len(prof) - 1) if prof[i][1] >= prof[i - 1][1] and prof[i][1] > prof[i + 1][1]), it + 2)
        out["nose tip"], out["nose base"] = prof[it][0] / H, prof[ib][0] / H
        out["nose length (brow to nose base)"] = (brow_z - prof[ib][0]) / H
        iu = next((i for i in range(ib + 1, len(prof) - 1) if prof[i][1] <= prof[i - 1][1] and prof[i][1] < prof[i + 1][1]), ib + 1)  # upper lip
        im_ = next((i for i in range(iu + 1, len(prof) - 1) if prof[i][1] >= prof[i - 1][1] and prof[i][1] > prof[i + 1][1]), iu + 1)  # the line between the lips
        z_m = prof[im_][0]
        out["mouth"] = z_m / H
        # nose width, round 8: across the wings, where the nose stands half of its own depth before the cheek (its width at half depth). On rows from
        # the nose's base up, the section's depth is read from the mid line outward; the cheek's depth is taken 0.026 H off the mid
        # line; the nose ends where the skin has fallen back to half way between the ridge and the cheek. The widest
        # row counts. (The sheet's number is the shadow under its nose: a rule of another kind, said so in FACE.md. A shadow cast by
        # code on the mesh was tried and gave 0.007 to 0.060 H by the light's angle: not sound.)
        z_nb, z_nt = prof[ib][0], prof[it][0]
        best_w = 0.0
        for jz in range(6):
            z_w = z_nb + (0.001 + 0.002 * jz) * H
            y_mid = skin_y(0.0, z_w)
            wsum = 0.0
            for sg in (-1.0, 1.0):
                y_ck = skin_y(sg * 0.026 * H, z_w)
                if y_mid is None or y_ck is None:
                    wsum = 0.0
                    break
                lim = y_ck - 0.5 * (y_ck - y_mid)
                x_end = 0.0
                for i in range(1, int(0.026 * H / mm)):
                    ys = skin_y(sg * i * mm, z_w)
                    if ys is None or ys > lim:
                        break
                    x_end = i * mm
                wsum += x_end
            best_w = max(best_w, wsum / H)
        out["nose width"] = best_w
        # mouth width: outward along the line of the mouth until its hollow between the lips is gone
        sides = []
        for sg in (-1.0, 1.0):
            x_end = 0.0
            for i in range(1, int(0.045 * H / mm)):
                x = sg * i * mm
                colm = [skin_y(x, z_m + k * mm) for k in range(-14, 15)]
                if any(y is None for y in colm):
                    break
                ctr = max(range(8, 21), key=lambda k: colm[k])
                depth = colm[ctr] - max(min(colm[:ctr]), min(colm[ctr + 1:]))
                if depth < 0.0006:
                    break
                x_end = i * mm
            sides.append(x_end)
        out["mouth width"] = sum(sides) / H
        # round 9: the jaw's taper (outline width at rows above the chin), the brow's ridge and the cheek's hollow
        for dz in (0.006, 0.012, 0.020, 0.028):
            ws_ = []
            for sg in (-1.0, 1.0):
                x = 0.08 * H
                while x > 0.0 and skin_y(sg * x, Z_CHIN + dz * H) is None:
                    x -= mm
                ws_.append(x)
            out[f"outline width at chin + {dz:.3f}"] = sum(ws_) / H
        rg, hl, hr_ = [], [], []
        for c in lids:
            colb = [(z, skin_y(c.x, z)) for z in [c.z + i * mm for i in range(int((ring_b - c.z) / mm))]]
            colb = [(z, y) for z, y in colb if y is not None]
            ir_ = min(range(len(colb)), key=lambda i: colb[i][1])  # the ridge: the foremost point over the eye
            below = colb[:ir_]
            if below:
                ih = max(range(len(below)), key=lambda i: below[i][1])  # the deepest point between the lid and the ridge
                rg.append((colb[ir_][0] / H, (colb[ir_][0] - below[ih][0]) / H, (below[ih][1] - colb[ir_][1]) / H))
            sg = 1.0 if c.x > 0 else -1.0
            colc = [(z, skin_y(sg * 0.036 * H, z)) for z in [0.812 * H + i * mm for i in range(int(0.050 * H / mm))]]
            colc = [(z, y) for z, y in colc if y is not None]
            (z0, y0), (z1, y1) = colc[0], colc[-1]
            dev = [(y - (y0 + (y1 - y0) * (z - z0) / (z1 - z0)), z) for z, y in colc]  # behind the chord from the jaw to the cheekbone
            hl.append(max(dev)[0] / H)
            hr_.append(max(dev)[1] / H)
        out["brow ridge row"] = sum(r[0] for r in rg) / max(1, len(rg))
        out["brow ridge to the hollow under it (height)"] = sum(r[1] for r in rg) / max(1, len(rg))
        out["brow ridge before the hollow under it (depth)"] = sum(r[2] for r in rg) / max(1, len(rg))
        out["cheek hollow depth (behind the chord 0.812 to 0.862 H, 0.036 H off the mid line)"] = sum(hl) / 2
        out["cheek hollow row"] = sum(hr_) / 2
        return {k: round(float(v), 4) for k, v in out.items()}

    def thumb_measure():
        # round 9: the thumbs against the fingers, from the skin itself: for every vertex of the thumb's two end joints, the
        # nearest point of the four fingers' skin and on which side of it the vertex lies (below zero: inside a finger)
        bm_h.verts.index_update()
        co = [v.co.copy() for v in bm_h.verts]
        res = {}
        for side in ("r", "l"):
            fg = [f"{fn}_0{k}_{side}" for fn in ("index", "middle", "ring", "pinky") for k in (1, 2, 3)]
            tg = [f"thumb_0{k}_{side}" for k in (2, 3)]
            polys = [[v.index for v in f.verts] for f in bm_h.faces if all(w(v, fg) > 0.5 for v in f.verts)]
            tv = [v for v in bm_h.verts if w(v, tg) > 0.5]
            if not polys or not tv:
                continue
            bv = BVHTree.FromPolygons(co, polys)
            sd = []
            for v in tv:
                loc, nor, _, dist = bv.find_nearest(v.co)
                sd.append(dist if (v.co - loc).dot(nor) >= 0.0 else -dist)
            sd.sort()
            res[side] = {"thumb vertices": len(sd), "inside a finger": sum(1 for d_ in sd if d_ < 0.0), "deepest inside (m)": round(-min(0.0, sd[0]), 4),
                         "nearest outside (m)": round(min((d_ for d_ in sd if d_ >= 0.0), default=0.0), 4),
                         "within 5 mm of a finger": sum(1 for d_ in sd if abs(d_) < 0.005), "median distance (m)": round(sd[len(sd) // 2], 4),
                         "thumb's top over the forefinger's top (m)": round(max(v.co.z for v in bm_h.verts if w(v, [f"thumb_0{k}_{side}" for k in (1, 2, 3)]) > 0.5)
                                                                             - max(v.co.z for v in bm_h.verts if w(v, [f"index_0{k}_{side}" for k in (1, 2, 3)]) > 0.5), 4)}
        if os.environ.get("K7_DEBUG_STUB"):
            import collections
            tal = collections.Counter()
            names = {i_: n_ for n_, i_ in vg.items()}
            for v in bm_h.verts:
                if 0.16 < abs(v.co.x) < 0.25 and 2.44 < v.co.z < 2.50:
                    ws_ = sorted(((v[dl][k_], names.get(k_, "?")) for k_ in v[dl].keys()), reverse=True)
                    tal[ws_[0][1] if ws_ else "none"] += 1
            print("[king7] DEBUG stub box", dict(tal))
        return res

    face_m = face_measure()
    thumb_m = thumb_measure()
    print("[king7] THUMBS against the fingers", json.dumps(thumb_m))
    print("[king7] FACE measured", json.dumps(face_m))

    # pass G: a gaunt old man's face, drawn into the skin itself (y only, so the front outline stays the sheet's): the folds
    # from the nose's wings down past the mouth's corners, lines across the brow and two between the brows, the cheekbone
    # brought forward over the hollow, a line under each eye, the mouth's corners down with a fold under each.
    FOLD, FURROW, CHEEKB, MOUTH_DN, BAG = (float(os.environ.get(n_, "0")) for n_ in ("K7_FOLD", "K7_FURROW", "K7_CHEEKBONE", "K7_MOUTH_DN", "K7_BAG"))
    if FOLD > 0.0 or FURROW > 0.0 or CHEEKB > 0.0 or MOUTH_DN > 0.0 or BAG > 0.0:
        zN, zM, zB, zL, zC = face_m["nose base"], face_m["mouth"], face_m["brow"], face_m["lid line height"], Z_CHIN / H
        def sm_(a_, b_, x_):
            t_ = max(0.0, min(1.0, (x_ - a_) / (b_ - a_)))
            return t_ * t_ * (3 - 2 * t_)
        def line_d(a_, z_, pts):
            best = (9.0, 0.0)
            for (a0, z0), (a1, z1) in zip(pts, pts[1:]):
                da, dz = a1 - a0, z1 - z0
                t_ = max(0.0, min(1.0, ((a_ - a0) * da + (z_ - z0) * dz) / (da * da + dz * dz)))
                d_ = math.hypot(a_ - a0 - da * t_, z_ - z0 - dz * t_)
                if d_ < best[0]:
                    best = (d_, a_ - (a0 + da * t_))
            return best
        NOSE_WIDE, TEAR = float(os.environ.get("K7_NOSE_WIDE", "0")), float(os.environ.get("K7_TEAR", "0"))
        NOSE_FWD = float(os.environ.get("K7_NOSE_FWD", "0"))
        BRIDGE = float(os.environ.get("K7_BRIDGE", "0"))
        MOUTH_TE = float(os.environ.get("K7_MOUTH_TE", "0"))
        CHEEK_LOW = float(os.environ.get("K7_CHEEK_LOW", "0"))
        LOWFACE = float(os.environ.get("K7_LOWFACE", "0"))
        if LOWFACE > 0.0:  # pass H: T-E's lower face is longer (its chin's light ends about 0.802 H, the mesh's chin stood at 0.806): from the nose's
            # base down the skin is drawn down, most at the chin's lower edge, and eased out into the neck under it
            n_lf = 0
            for v in bm.verts:
                a_, z_ = abs(v.co.x) / H, v.co.z / H
                if a_ < 0.075 and zC - 0.018 < z_ < zN:
                    # the whole of it by the mouth's row (T-E's mouth lies 0.005 H under the clay's, its chin 0.006 H: faceprof2.py)
                    w_ = sm_(zN - 0.0085, zN - 0.0005, z_)
                    w_ = (1.0 - w_) if z_ >= zC else sm_(zC - 0.018, zC, z_)
                    v.co.z -= LOWFACE * H * w_ * (1.0 - 0.6 * sm_(0.026, 0.045, a_))
                    n_lf += 1
            print("[king7] pass H: lower face drawn down by", LOWFACE, "H at the chin on", n_lf, "vertices")
            zM -= LOWFACE; zC -= LOWFACE  # the mouth's row and the chin's, as they stand now: the folds below are laid from them
        NOSE_DROP = float(os.environ.get("K7_NOSE_DROP", "0"))
        if NOSE_DROP > 0.0:  # pass G: the nose's tip and wings drawn down toward the lip (T-E's nose is long), the ridge above stretched with them
            ys_ = [v.co.y for v in bm.verts if abs(v.co.x) < 0.02 * H and zN * H < v.co.z < (zN + 0.012) * H]
            y_f = min(ys_)
            for v in bm.verts:
                a_, z_ = abs(v.co.x) / H, v.co.z / H
                if a_ < 0.024 and zM < z_ < zB and v.co.y < y_f + 0.05 * H and not (v[L_ALM] > 0.0 or v[L_EYE] > 0.0 or v[L_LW] > 0.0):
                    v.co.z -= NOSE_DROP * H * (1.0 - sm_(0.013, 0.024, a_)) * math.exp(-((z_ - (zN + 0.003)) / 0.010) ** 2)
            zN -= NOSE_DROP * 0.9
        nl = [(0.0125 * (1.0 + NOSE_WIDE), zN + 0.0065), (0.0200, zN - 0.0030), (0.0240, zM + 0.0060), (0.0252, zM + 0.0015)]
        NL_W = 0.0027
        if os.environ.get("K7_NL_TE", "0") == "1":  # pass H: the fold as T-E has it: from the wing out and down past the mouth's corner (0.0245 H off
            # the mid line at the mouth's row) to beside the chin, one soft line (wider, no kink at the corner)
            nl = [(0.0125 * (1.0 + NOSE_WIDE), zN + 0.0050), (0.0195, zN - 0.0050), (0.0235, 0.5 * (zN + zM) - 0.002), (0.0250, zM), (0.0245, zM - 0.0060), (0.0225, zM - 0.0120)]
            NL_W = float(os.environ.get("K7_NL_W", "0.0034"))
        tear = [(0.0115, zL - 0.0100), (0.0210, zL - 0.0190), (0.0320, zL - 0.0330)]
        mar = [(0.0175, zM - 0.0030), (0.0200, zM - 0.0110), (0.0212, zC + 0.0050)]
        bm.normal_update()
        nf = 0
        for v in bm.verts:
            if v[L_ALM] > 0.0 or v[L_EYE] > 0.0 or v[L_LW] > 0.0 or v.normal.y > -0.25:
                continue
            a_, z_ = abs(v.co.x) / H, v.co.z / H
            if not (zC - 0.004 < z_ < 0.922 and a_ < 0.062):
                continue
            if NOSE_WIDE > 0.0 and a_ < 0.024:
                # the nose's wings broader (T-E's nose is long with broad wings): the skin beside the mid line slides outward
                v.co.x *= 1.0 + NOSE_WIDE * math.exp(-((z_ - (zN + 0.0045)) / 0.0075) ** 2) * (1.0 - sm_(0.012, 0.024, a_))
                a_ = abs(v.co.x) / H
            dy = 0.0
            if NOSE_FWD > 0.0:  # the nose stands further before the face, most at its lower third
                dy -= NOSE_FWD * (1.0 - sm_(0.008, 0.019, a_)) * sm_(zN - 0.004, zN + 0.004, z_) * (1.0 - sm_(zN + 0.010, zB - 0.004, z_))
            if BRIDGE > 0.0:  # pass G: the nose's ridge stands before the face from the tip up to the brow (T-E's nose is long, with a clear ridge)
                dy -= BRIDGE * (math.exp(-(a_ / 0.0050) ** 2) - 0.35 * math.exp(-((a_ - 0.0125) / 0.0040) ** 2)) * sm_(zN + 0.002, zN + 0.010, z_) * (1.0 - sm_(zB - 0.008, zB + 0.003, z_))
            if TEAR > 0.0:
                d_, off = line_d(a_, z_, tear)
                dy += TEAR * FOLD * math.exp(-(d_ / 0.0024) ** 2)
            d_, off = line_d(a_, z_, nl)
            dy += FOLD * math.exp(-(d_ / NL_W) ** 2)
            if off > 0.0:
                dy -= 0.40 * FOLD * math.exp(-((d_ - 0.0062) / 0.0042) ** 2)
            d_, off = line_d(a_, z_, mar)
            dy += float(os.environ.get("K7_MARIO", "0.55")) * FOLD * math.exp(-(d_ / 0.0022) ** 2)
            fade = 1.0 - sm_(0.028, 0.044, a_)
            for z0, k_ in ((zB + 0.0050, 1.0), (zB + 0.0105, 0.9), (zB + 0.0165, 0.7)):
                zl_ = z0 + 0.0012 * math.cos(a_ / 0.040 * math.pi) - 0.0008 * math.exp(-(a_ / 0.006) ** 2)
                dy += FURROW * k_ * fade * math.exp(-((z_ - zl_) / 0.0017) ** 2)
            dy += 1.3 * FURROW * math.exp(-((a_ - 0.0050) / 0.0017) ** 2) * sm_(zB - 0.010, zB - 0.004, z_) * (1.0 - sm_(zB + 0.003, zB + 0.008, z_))
            dy -= CHEEKB * math.exp(-((a_ - 0.041) / 0.011) ** 2 - ((z_ - (zL - 0.0150)) / 0.0058) ** 2)
            zb_ = zL - 0.0085 - 0.0035 * math.sin(math.pi * sm_(0.011, 0.040, a_))
            dy += BAG * math.exp(-((z_ - zb_) / 0.0016) ** 2) * sm_(0.010, 0.015, a_) * (1.0 - sm_(0.034, 0.042, a_))
            if CHEEK_LOW > 0.0:  # pass H: the cheek's hollow goes on down beside the mouth to the jaw (T-E's cheek is one sunk plane under the cheekbone)
                dy += CHEEK_LOW * math.exp(-((a_ - 0.0335) / 0.0075) ** 2 - ((z_ - (zM + 0.0030)) / 0.0115) ** 2)
            if MOUTH_TE > 0.0:  # pass H: the mouth as T-E has it: a clear line between thin lips, a groove under the lower lip, a round chin under it
                dy += MOUTH_TE * 0.0022 * math.exp(-((z_ - zM) / 0.0018) ** 2) * (1.0 - sm_(0.012, 0.0175, a_))
                dy -= MOUTH_TE * 0.0010 * math.exp(-((z_ - (zM + 0.0032)) / 0.0018) ** 2) * (1.0 - sm_(0.010, 0.017, a_))
                dy -= MOUTH_TE * 0.0016 * math.exp(-((z_ - (zM - 0.0036)) / 0.0022) ** 2) * (1.0 - sm_(0.008, 0.0145, a_))
                dy += MOUTH_TE * 0.0022 * math.exp(-((z_ - (zM - 0.0088)) / 0.0026) ** 2) * (1.0 - sm_(0.010, 0.019, a_))
                dy -= MOUTH_TE * 0.0020 * math.exp(-(a_ / 0.014) ** 2 - ((z_ - (zM - 0.0165)) / 0.0062) ** 2)
            wm = math.exp(-((a_ - 0.0165) / 0.0055) ** 2 - ((z_ - zM) / 0.0045) ** 2)
            v.co.z -= MOUTH_DN * H * wm
            dy += 0.5 * MOUTH_DN * wm
            if dy != 0.0 or wm > 0.01:
                v.co.y += dy * H
                nf += 1
        print("[king7] pass G: face drawn on", nf, "vertices: fold", FOLD, "furrow", FURROW, "cheekbone", CHEEKB, "mouth corners down", MOUTH_DN, "bag", BAG)

    # --- robe: one closed column from the hem to under the collar, with the pattern's own UV (arc, height) ---
    robe_fs = [hem_f + (ROBE_SHOULDER_F - hem_f) * i / 50 for i in range(51)] + [ROBE_SHOULDER_F + (robe_top_f - ROBE_SHOULDER_F) * (1 - (1 - i / 10) ** 1.8) for i in range(1, 11)]
    NS = 72
    rings = []
    YOKE = float(os.environ.get("K7_YOKE", "0"))
    YOKE_P = float(os.environ.get("K7_YOKE_P", "1.1"))
    YOKE_ROUND = float(os.environ.get("K7_YOKE_ROUND", "0.5"))
    yoke_b0 = robe_ab(ROBE_SHOULDER_F)[1]
    ab = [list(robe_ab(f)) for f in robe_fs]
    for _ in range(2):  # one smooth sheath: no ring where the sheet's outline was read row by row (round 8: a shorter window, so the taper to the ankles holds)
        ab = [ab[i] if (i == 0 or robe_fs[i] > robe_full_f + 0.03) else [sum(ab[j][c] for j in range(max(0, i - 2), min(len(ab), i + 3))) / len(range(max(0, i - 2), min(len(ab), i + 3))) for c in (0, 1)] for i in range(len(ab))]
    for f, (a, b) in zip(robe_fs, ab):
        ring = []
        for i in range(NS):
            th = 2 * math.pi * i / NS + math.pi / 2  # i = 0 at the back (+Y), so the UV seam lies at the back
            ct, st = math.cos(th), math.sin(th)
            n_exp = 2.6
            z_r, b_r = f * H, b
            if YOKE > 0.0 and f > ROBE_SHOULDER_F:
                # pass H: the robe's top as a yoke, not a box: in front it falls from the neck's root forward and down in one
                # slope to the chest (T-E's collar lies on such a slope: its inner rim 0.021 H lower at the mid line than at the
                # sides, its outer rim 0.041 H); the sides and the back keep their rounded shoulder
                q_y = (f - ROBE_SHOULDER_F) / (robe_top_f - ROBE_SHOULDER_F)
                fr_y = max(0.0, -st) ** 1.5
                b_cone = 0.030 * H + (yoke_b0 - 0.030 * H) * (1.0 - q_y ** YOKE_P)
                b_r = b + (b_cone - b) * fr_y
                z_r = f * H - YOKE * H * fr_y * q_y ** 1.3
                n_exp = 2.6 - YOKE_ROUND * q_y
            ring.append(Vector((a * math.copysign(abs(ct) ** (2 / n_exp), ct), CY + b_r * math.copysign(abs(st) ** (2 / n_exp), st), z_r)))
        rings.append(ring)
    vr, _ = loft(bm, rings, mat=MAT_ROBE, cap_top=True)
    uvp = bm.loops.layers.uv.new("UVPattern")
    # arc length from the front mid line (i = NS/2), signed, in metres; v = height in metres
    for ir, ring in enumerate(vr):
        arc = [0.0] * NS
        half = NS // 2
        for i in range(half + 1, NS):
            arc[i] = arc[i - 1] + (ring[i].co - ring[i - 1].co).length
        for i in range(half - 1, -1, -1):
            arc[i] = arc[i + 1] - (ring[i].co - ring[i + 1].co).length
        for i, v in enumerate(ring):
            v.tag = False
            v["_"] if False else None
            ring[i] = (v, arc[i])
    arc_of = {v.index: a for ring in vr for v, a in ring} if False else {}
    bm.verts.index_update()
    for ring in vr:
        for v, a in ring:
            arc_of[v.index] = a
    back_seam = {ring[0][0].index: (ring[0][1], ring[-1][1] + (ring[0][0].co - ring[-1][0].co).length) for ring in vr}
    for f in bm.faces:
        if f.material_index != MAT_ROBE:
            continue
        idxs = [l.vert.index for l in f.loops]
        if not all(i in arc_of for i in idxs):
            continue
        arcs = [arc_of[i] for i in idxs]
        if max(arcs) - min(arcs) > 1.0:  # the face that closes the ring at the back
            arcs = [back_seam[i][1] if i in back_seam else arc_of[i] for i in idxs]
        for l, a in zip(f.loops, arcs):
            l[uvp].uv = (a, l.vert.co.z)
    # feet block: gold, one closed shape under the hem
    fr = []
    a_blk = 0.5 * TW["feet block"] * H
    a_hem, b_hem = robe_ab(hem_f)
    a_hem, b_hem = ab[0]
    # the foot block to the sheet's own rows (sheet_feet.json, measured by measure_feet.py): the sides stand nearly straight under
    # the hem, the sheet's right side swells a little near the base, the lower edge is rounded and worn. The wrapped feet come
    # forward from the hem as one rounded mass (the sheet's block is brightest at its middle, falling to both sides: no groove).
    FEET = json.load(open(os.path.join(HERE, "sheet_feet.json")))
    f_rows = [r for r in FEET["rows"] if r[0] < hem_f - 0.004]
    full_l = max(-r[1] for r in f_rows)
    full_r = max(r[2] for r in f_rows)
    top_f = hem_f + 0.004  # its top lies a little inside the hem, so there is no step and no groove
    F_TOE = float(os.environ.get("K7_FOOT_TOE", "0.050")) * H  # how far the toes stand before the hem's front
    F_BAND = 0.018  # the foot form is widest and furthest forward here (fraction of H); under it the lower edge is rounded
    # Round 8: a rounded foot form, not a tub. Its top is the hem's own section (the same plan, no rim and no ledge); from there the
    # front comes forward as the instep does, a little convex, to the toes near the floor, and the lower edge is rounded under.
    # The sides are the sheet's rows (narrow at the ankles, widest at 0.015 to 0.025 H).
    # Round 9: the sheet's form has a ridge across its front where the sloped instep meets an upright band at the floor
    # (measure_foot_top.py: the light rises sharply at 0.029 to 0.032 H near the middle and at 0.024 H toward the sides; under the
    # ridge the band is darker, over it the slope is lit). So the instep now comes down to the ridge at an angle, the band under it
    # stands upright, and the ridge lies lower toward the sides. Wear: the ridge wavers a little and the lower edge follows the
    # sheet's own lower edge column by column (sheet_feet.json: it lifts off the floor toward both front corners).
    F_FLAT = os.environ.get("K7_FOOT_FLAT", "1") == "1"  # round 10: flat faces with soft upright edges
    F_CORNER = float(os.environ.get("K7_FOOT_CORNER", "0.036"))  # the upright edges' radius (fraction of H): the sheet's strip of falling light
    F_GASH = ((0.0357, 0.0132), (0.0870, 0.0613)) if os.environ.get("K7_FOOT_GASH", "1") == "1" else None  # its two ends (across, up; fractions of H)
    F_GASH_BREADTH = 0.0042
    F_GASH_DEPTH = 0.0042
    F_PLANE = os.environ.get("K7_FOOT_PLANE", "1") == "1"  # round 11: the front face a plane
    F_GASH_MESH = os.environ.get("K7_GASH_MESH", "0") == "1"  # round 11: the groove is carved in the normal map (bake_king7.py), not cut into the mesh
    F_RIDGE = 0.032  # the ridge at the middle (fraction of H)
    F_RIDGE_SIDE = 0.027  # and toward the sides
    base = [(0.0, -f_rows[0][1] - 0.003, f_rows[0][2] - 0.003)] + [(r[0], -r[1], r[2]) for r in f_rows] + [(top_f, a_hem / H, a_hem / H)]
    base = [base[0], base[1]] + [(base[i][0], (base[i - 1][1] + 2 * base[i][1] + base[i + 1][1]) / 4, (base[i - 1][2] + 2 * base[i][2] + base[i + 1][2]) / 4)
                                 if base[i][0] > 0.012 else base[i] for i in range(2, len(base) - 1)] + [base[-1]]

    # at 0.006 H one pixel of the sheet's height changes the width by 0.008 H (the lower edge turns under there); the mesh read
    # 0.006 H narrow in that row with its ring half way to the next row's, so (round 9) the ring there takes the next row's widths
    base = [(f_, base[i + 1][1], base[i + 1][2]) if abs(f_ - 0.006) < 1e-6 else (f_, l_, r_) for i, (f_, l_, r_) in enumerate(base)]

    def half_at(f):
        for (f0, l0, r0), (f1, l1, r1) in zip(base, base[1:]):
            if f0 <= f <= f1:
                t = (f - f0) / max(1e-9, f1 - f0)
                return l0 + (l1 - l0) * t, r0 + (r1 - r0) * t
        return base[-1][1], base[-1][2]

    fs_foot = sorted(set([b_[0] for b_ in base if abs(b_[0] - F_RIDGE) > 0.0035] + [F_RIDGE - 0.006, F_RIDGE - 0.002, F_RIDGE, F_RIDGE + 0.003, F_RIDGE + 0.008]))
    # Round 12: the level bands across the instep under the hem (measure_instep_bands.py). There the plan turns from the block's
    # rectangle into the hem's own plan over 0.022 H, on three rings only: each column slid sideways from ring to ring, so every
    # quad was twisted and its two triangles stood up to 7.6 degrees apart (12.1 against 4.5), row after row. Now that zone has a
    # ring every 0.0025 H, and each column runs from the flat face to the hem on one smooth curve (below, after the rings).
    F_SMOOTH = os.environ.get("K7_FOOT_SMOOTH", "1") == "1"
    # Round 15: the cause of the faces' step on the instep (measure_instep_bands.py, 296 to 350 mm up): in this zone each column runs
    # from the flat face to the hem's rounded plan, so every quad is twisted, and its two triangles stand apart by the twist times the
    # quad's breadth: the rings' spacing does not come into it (which is why finer rings did not lessen it in round 14). The twist
    # falls with the zone's length: 0.026 H before, 0.052 H now, with a ring every 0.0025 H (as many rings as before).
    F_ZONE = top_f - float(os.environ.get("K7_FOOT_ZONE", "0.052"))
    if F_SMOOTH:
        fs_foot = [f_ for f_ in fs_foot if f_ <= F_ZONE or f_ >= top_f - 1e-9]
        n_z = int(round((top_f - F_ZONE) / float(os.environ.get("K7_FOOT_RING", "0.0025"))))  # round 15: a ring every 0.0025 H (0.00125 in round 14: no gain)
        fs_foot = sorted(set(fs_foot + [F_ZONE + (top_f - F_ZONE) * j_ / n_z for j_ in range(n_z)]))
    lower_edge = [(a_, h_) for a_, h_ in FEET["lower_edge"] if h_ is not None and h_ < 0.02]
    for li, f in enumerate(fs_foot):
        al, ar = half_at(f)
        al, ar = al * H, ar * H
        q = min(1.0, f / top_f)
        if f >= F_RIDGE:
            u_ = (f - F_RIDGE) / (top_f - F_RIDGE)
            fwd = 0.97 * (1.0 - u_) if F_FLAT else 0.97 * (lambda s_: 0.35 * s_ + 0.65 * (1.0 - (1.0 - s_) ** 2.2))(1.0 - u_)  # work goes on: a rounded mound: the shroud runs forward from the hem over the insteps and turns down round the toes  # work goes on: a rounded mound (a quarter of a soft oval), not a slope  # the instep: one flat sloped face (round 10; a little convex before)
        elif f >= F_RIDGE - 0.002:
            fwd = 1.0  # the ridge's own rounded edge
        elif f >= 0.006:
            fwd = 0.992  # the upright band
        else:
            fwd = 0.992 * math.sqrt(max(0.0, 1.0 - (0.30 if F_FLAT else float(os.environ.get("K7_FOOT_UNDER", "0.55"))) * (1.0 - f / 0.006) ** 2))  # the lower edge turns under a little
        bf = b_hem + F_TOE * fwd
        bb = b_hem + 0.003 * H * (1.0 - q)
        n_exp = 2.6 + 0.9 * (1.0 - q)  # the hem's plan at the top, a little squarer at the toes
        wz = math.exp(-((f - F_RIDGE) / 0.007) ** 2)  # how much of the ridge's own curve and waver this ring takes
        ring = []
        for k in range(NS):
            th = 2 * math.pi * k / NS + math.pi / 2
            ct, st = math.cos(th), math.sin(th)
            bx = bf if st < 0 else bb
            ax_ = ar if ct > 0 else al
            x = ax_ * math.copysign(abs(ct) ** (2 / n_exp), ct)
            y = bx * math.copysign(abs(st) ** (2 / n_exp), st)
            if F_FLAT:
                # round 10: a block with flat faces and soft upright edges. The plan is a rectangle whose corners are rounded with
                # the sheet's radius (F_CORNER, measure_foot_faces.py); at the hem it is still the hem's own plan, so no step.
                sc_ = 1.0 / max(abs(ct) / ax_, abs(st) / bx, 1e-9)
                px_, py_ = ct * sc_, st * sc_
                rr = min(F_CORNER * H, 0.8 * min(ax_, bx))
                qx_, qy_ = max(-ax_ + rr, min(ax_ - rr, px_)), max(-bx + rr, min(bx - rr, py_))
                dl_ = math.hypot(px_ - qx_, py_ - qy_) or 1.0
                wsq = min(1.0, max(0.0, (top_f - f) / 0.022))  # (the rings above F_ZONE are set again after the loop, on one curve each)
                wsq = wsq * wsq * (3 - 2 * wsq)
                x += (qx_ + rr * (px_ - qx_) / dl_ - x) * wsq
                y += (qy_ + rr * (py_ - qy_) / dl_ - y) * wsq
            z = f * H
            if st < 0:
                xa = min(1.0, abs(x) / max(1e-6, ax_))
                if F_PLANE:
                    # round 11: the front face is a plane (measure_foot_plane.py: under 1 mm). The ridge's waver is gone, and the ridge
                    # falls toward the sides only on the rounded upright edges, beyond the flat span.
                    rr_ = min(F_CORNER * H, 0.8 * min(ax_, bf))
                    xc = min(1.0, max(0.0, (abs(x) - (ax_ - rr_)) / max(1e-6, rr_)))
                    z += wz * H * (F_RIDGE_SIDE - F_RIDGE) * xc * xc
                else:
                    z += wz * H * ((F_RIDGE_SIDE - F_RIDGE) * xa * xa + 0.0011 * math.sin(41.0 * x + 1.3) + 0.0007 * math.sin(97.0 * x + 0.4))
                if f == 0.0:  # the worn lower edge: the sheet's own, column by column
                    xf = x / H
                    for (a0, h0), (a1, h1) in zip(lower_edge, lower_edge[1:]):
                        if a0 <= xf <= a1:
                            z = H * (h0 + (h1 - h0) * (xf - a0) / (a1 - a0)) * min(1.0, -st * 3.0)
                            break
                    else:
                        z = H * (lower_edge[0][1] if xf < lower_edge[0][0] else lower_edge[-1][1]) * min(1.0, -st * 3.0)
            ring.append(Vector((x, CY + y, z)))
        fr.append(ring)
    if F_SMOOTH:
        ia_ = max(i_ for i_, f_ in enumerate(fs_foot) if f_ <= F_ZONE + 1e-9)
        it_ = len(fs_foot) - 1
        fa_, fb_, ft_ = fs_foot[ia_], fs_foot[ia_ - 1], fs_foot[it_]
        for k in range(NS):
            for c_ in (0, 1):
                pa_, pb_, pt_ = fr[ia_][k][c_], fr[ia_ - 1][k][c_], fr[it_][k][c_]
                sl_ = (pa_ - pb_) / (fa_ - fb_) * (ft_ - fa_)  # the flat face's own slope, kept at both ends
                for i_ in range(ia_ + 1, it_):
                    t_ = (fs_foot[i_] - fa_) / (ft_ - fa_)
                    fr[i_][k][c_] = ((2 * t_ ** 3 - 3 * t_ ** 2 + 1) * pa_ + (t_ ** 3 - 2 * t_ ** 2 + t_) * sl_
                                     + (-2 * t_ ** 3 + 3 * t_ ** 2) * pt_ + (t_ ** 3 - t_ ** 2) * sl_)
    n_before_foot = len(bm.faces)
    loft(bm, fr, mat=MAT_GOLD, cap_bottom=True, cap_top=True)

    # Round 10: the gash in the front face, as the sheet has it (measure_foot_faces.py): a thin cut that runs up and outward at
    # 43 degrees from (0.036, 0.013 H) to (0.087, 0.061 H), 0.0042 H broad. The front view gives no depth: it is cut as deep as
    # it is broad (STATED), a V that runs out to nothing at both ends. The faces it crosses are divided first so the cut has form.
    if F_GASH:
        bm.faces.ensure_lookup_table()
        ga, gb = Vector((F_GASH[0][0] * H, F_GASH[0][1] * H)), Vector((F_GASH[1][0] * H, F_GASH[1][1] * H))
        gl = (gb - ga).length
        gd = (gb - ga) / gl

        def gash_at(co):
            p_ = Vector((co.x, co.z)) - ga
            s_ = max(0.0, min(gl, p_.dot(gd)))
            return s_ / gl, (p_ - gd * s_).length

        near = [f_ for f_ in bm.faces[n_before_foot:] if len(f_.verts) == 4 and f_.calc_center_median().y < CY - 0.02 * H
                and min(gash_at(v_.co)[1] for v_ in f_.verts) < (0.011 if F_GASH_MESH else 0.024) * H]
        n_cut, deep = 0, 0.0
        gn = Vector((-gd.y, gd.x))
        for v_ in bm.verts:
            p_ = Vector((v_.co.x, v_.co.z)) - ga
            v_[L_GA], v_[L_GP] = p_.dot(gd), p_.dot(gn)
        if not F_GASH_MESH:
            # round 11: a cut made by moving the vertices of a square net stood in stair-steps along a slanted line. The mesh stays
            # a plane here; the faces round the gash are numbered, and the bake carves the groove into the normal map from the
            # gash's own line (soft edges, dark only in its depth).
            for f_ in near:
                f_[L_PART] = 3.0
        else:
            eds = list({e_ for f_ in near for e_ in f_.edges})
            bmesh.ops.subdivide_edges(bm, edges=eds, cuts=4, use_grid_fill=True)
        for v_ in (bm.verts if F_GASH_MESH else []):
            if v_.co.y > CY - 0.02 * H or v_.co.z > 0.075 * H or v_.co.x < 0.0:
                continue
            s_, d_ = gash_at(v_.co)
            hw = 0.5 * F_GASH_BREADTH * H * (0.35 + 0.65 * math.sin(math.pi * s_) ** 0.6)
            if d_ < hw:
                dz = F_GASH_DEPTH * H * (1.0 - d_ / hw) * math.sin(math.pi * min(1.0, max(0.0, s_))) ** 0.5
                v_.co.y += dz
                n_cut += 1
                deep = max(deep, dz)
                v_.tag = True
        for f_ in (bm.faces if F_GASH_MESH else []):
            if sum(1 for v_ in f_.verts if v_.tag) >= 2 and f_.calc_center_median().z < 0.075 * H:
                f_[L_PART] = 3.0
        for v_ in bm.verts:
            v_.tag = False
        print("FOOT_GASH faces divided %d, vertices cut %d, deepest %.4f m (%.4f H)" % (len(near), n_cut, deep, deep / H))

    bm_tmp = bm.copy()

    # --- collar: a plain gold band lying on the shoulders and chest, kept outside by a measured offset ---
    COLLAR_OFF = float(os.environ.get("K7_COLLAR_OFF", "0.007"))
    COLLAR_U = float(os.environ.get("K7_COLLAR_U", "0"))
    COLLAR_IN = os.environ.get("K7_COLLAR_IN", "0")
    COLLAR_DN = float(os.environ.get("K7_COLLAR_DN", "0"))  # pass H: the shape step lifts the upper figure; in the clay the rim stood 0.008 H over T-E's at the mid line
    ct_f, cb_f = TH["collar top"], TH["collar bottom (beside the band)"]
    neck_c = Vector((0.0, lm["neck_01_head"].y))
    neck_v = [v.co for v in bm_h.verts if abs(v.co.z - ct_f * H) < 0.02 and w(v, ["neck_01", "head"]) > 0.5]
    n_rx = max(abs(p.x) for p in neck_v) + 0.010  # the band's inner rim lies close round the neck
    n_ry = 0.5 * (max(p.y for p in neck_v) - min(p.y for p in neck_v)) + 0.012
    n_cy = 0.5 * (max(p.y for p in neck_v) + min(p.y for p in neck_v))
    reach0 = 0.5 * TW["collar reach"] * H
    reach = reach0 * float(os.environ.get("K7_COLLAR_REACH", "1.0"))  # pass I (lead's note): a broad plate over the chest and the shoulders' tops, not a ring at the neck
    NC, NR = 56, 7
    bmesh.ops.recalc_face_normals(bm_tmp, faces=bm_tmp.faces)
    bvh_all = BVHTree.FromBMesh(bm_tmp)

    z_cast = ct_f * H + 0.03
    if COLLAR_IN == "auto":
        # pass H: where the neck's skin stands at the yoke's lowered front, by a level ray on the mid line from before the neck
        z_lo = (robe_top_f - YOKE) * H + 0.004
        h_lo = bvh_all.ray_cast(Vector((0.0, n_cy - n_ry - 0.06, z_lo)), Vector((0, 1, 0)), 0.2)
        COLLAR_IN = max(0.0, n_ry - (n_cy - h_lo[0].y + 0.004)) if h_lo[0] is not None else 0.0
        print("[king7] pass H: collar's inner rim at the front starts %.4f m nearer the axis (neck's skin at y %.4f at %.4f H; at the band's height its rim stood at y %.4f)" % (COLLAR_IN, h_lo[0].y if h_lo[0] is not None else float("nan"), z_lo / H, n_cy - n_ry))
    else:
        COLLAR_IN = float(COLLAR_IN)

    def lift_of(p):
        """How far p must rise to lie COLLAR_OFF over the shoulders and the chest (never sideways: the reach is the sheet's)."""
        hit, nor, _, _ = bvh_all.ray_cast(Vector((p.x, p.y, z_cast)), Vector((0, 0, -1)))
        return max(0.0, hit.z + COLLAR_OFF - p.z) if hit is not None else 0.0

    # A narrow gold rim that lies ON the shoulders and the chest (it was a plate held level and lifted clear, so it stood off the
    # chest). For each direction round the neck the surface is read from above, from the neck's rim outward, and the band is laid
    # along that surface by its own length: to the sheet's reach at the sides, shorter at the front, where the chest falls away.
    T_ROWS = (0.0, 0.04, 0.09, 0.13, 0.17, 0.25, 0.28, 0.31, 0.34, 0.60, 0.86, 0.90, 0.96, 1.0)  # across the band: rim, two fine lines, field, rim
    T_LIFT = (0.0, 0.0085, 0.0100, 0.0070, 0.0040, 0.0040, 0.0016, 0.0016, 0.0044, 0.0046, 0.0048, 0.0085, 0.0085, 0.0)  # a plain field between two low rims, in metres
    side_w = max(0.02 * H, reach - n_rx)
    grid = [[None] * NC for _ in T_ROWS]
    for i in range(NC):
        a = 2 * math.pi * i / NC
        ca, sa = math.cos(a), math.sin(a)  # sa = -1 at the front
        front = max(0.0, -sa)
        width = side_w * (1.0 + 0.15 * front ** 2 - 0.12 * max(0.0, sa))
        z_lim = (cb_f + 0.014 * (1.0 - front ** 2)) * H  # the lower rim is lowest at the front (the sheet's collar bottom) and rises to the sides
        prof = []  # the surface along this direction: (length along it, point, normal)
        arc, prev = 0.0, None
        z_top_dir = (robe_top_f - YOKE * front ** 1.5) * H  # pass H: the robe's top in this direction (the yoke falls toward the front)
        k_start = 0
        if COLLAR_U > 0.0 and os.environ.get("K7_COLLAR_NECK", "0") == "1":  # tried in pass H (h11): the band tore at the front; off
            # pass H: the inner rim starts where the neck stands in the robe's top in this direction (the neck's root lies further
            # back at the yoke's lowered front than at the height where its breadth was read), not at one fixed ellipse: the neck's
            # skin is found by a level ray from 0.03 m outside that ellipse toward the axis, just over the robe's top
            o_n = Vector(((n_rx + 0.03) * ca, n_cy + (n_ry + 0.03) * sa, z_top_dir + 0.008))
            d_n = Vector((-o_n.x, n_cy - o_n.y, 0.0)).normalized()
            h_n = bvh_all.ray_cast(o_n, d_n, 0.09)
            if h_n[0] is not None:
                k_start = int(math.ceil((0.03 - h_n[3] + 0.003) / 0.002))
        for k in range(k_start, 180):
            u = k * 0.002
            rx, ry = n_rx + u, n_ry + u - COLLAR_IN * front ** 2  # pass H: at the yoke's lowered front the neck's root lies further back: the inner rim starts nearer
            hit, nor, _, _ = bvh_all.ray_cast(Vector((rx * ca, n_cy + ry * sa, z_cast if COLLAR_U <= 0.0 else z_top_dir + 0.012)), Vector((0, 0, -1)))  # pass H: read from just over the robe's top, under the neck's overhang
            if hit is None or (prev is not None and prev.z - hit.z > 0.05):  # past the shoulder, or a fall onto the arms below
                break
            if prev is not None:
                arc += (hit - prev).length
            prof.append((arc, hit.copy(), nor.copy()))
            prev = hit
            if COLLAR_U > 0.0:
                # pass H: the outer rim as T-E has it, seen from the front: lowest at the mid line (the sheet's collar bottom), rising in
                # a half ellipse to the shoulders at the reach (T-E: 0.722 H at the mid line, 0.763 H at 0.078 H to each side)
                z_u = (cb_f - COLLAR_DN + COLLAR_U * (1.0 - math.sqrt(max(0.0, 1.0 - min(1.0, abs(hit.x) / reach0) ** 2)))) * H
                if u > width or (sa < 0.0 and u > 0.010 * H and hit.z < z_u):
                    break
            elif u > width or (front > 0.05 and hit.z < z_lim):  # the reach is counted level, as the sheet's width is (not along the slope)
                break
        if os.environ.get("K7_COLLAR_BIB", "0") == "1" and sa < 0.0 and prof:
            # pass L, point 2 (the lead: "a broad plain gold collar showing above the crossing"): the band lay on the shoulders' shelf only
            # and ended where the chest turns down, so from the front it was seen edge on. Here it runs on down the chest's front, read
            # by level rays from just before the chest, to T-E's outer rim (a half ellipse, lowest at the mid line): a crescent.
            last_ = prof[-1][1]
            z_u = (cb_f - COLLAR_DN + COLLAR_U * (1.0 - math.sqrt(max(0.0, 1.0 - min(1.0, abs(last_.x) / reach0) ** 2)))) * H
            zz = last_.z - 0.004
            if i % 4 == 0:
                print("[king7] pass L: collar bib column", i, "x %.3f last z %.4f H, rim z %.4f H, profile points %d, u end %.3f" % (last_.x, last_.z / H, z_u / H, len(prof), len(prof) * 0.002))
            while zz > z_u:
                hb = bvh_all.ray_cast(Vector((last_.x, last_.y - 0.035, zz)), Vector((0, 1, 0)), 0.14)
                if hb[0] is None:
                    break
                arc += (hb[0] - prev).length
                prof.append((arc, hb[0].copy(), hb[1].copy()))
                prev = hb[0]
                zz -= 0.004
        for ir, t in enumerate(T_ROWS):
            want = t * prof[-1][0]
            k = next((k for k in range(1, len(prof)) if prof[k][0] >= want), len(prof) - 1) if len(prof) > 1 else 0
            if k == 0:
                pt, nr_ = prof[0][1], prof[0][2]
            else:
                (a0, p0, n0), (a1, p1, n1) = prof[k - 1], prof[k]
                q = 0.0 if a1 - a0 < 1e-9 else (want - a0) / (a1 - a0)
                pt, nr_ = p0.lerp(p1, q), n0.lerp(n1, q).normalized()
            if nr_.z < 0.15:
                nr_ = Vector((nr_.x, nr_.y, 0.15)).normalized()
            grid[ir][i] = (pt, nr_)
    # one smooth rim, not a wavy one: each row is eased along the band
    rows_p = []
    for ir, row in enumerate(grid):
        ps = [sum((row[(i + k) % NC][0] for k in (-2, -1, 0, 1, 2)), Vector()) / 5 for i in range(NC)]
        ns = [sum((row[(i + k) % NC][1] for k in (-2, -1, 0, 1, 2)), Vector()).normalized() for i in range(NC)]
        rows_p.append([p + n * (0.0015 + T_LIFT[ir] * float(os.environ.get("K7_COLLAR_LIFT", "1.0")) + (float(os.environ.get("K7_COLLAR_BASE", "0")) if 0 < ir < len(grid) - 1 else 0.0)) for p, n in zip(ps, ns)])  # pass L: a plate with its own thickness
    top = rows_p
    grid = [[p for p in r] for r in rows_p]
    under = [[p - Vector((0, 0, 0.004)) for p in rows_p[0]], [p - Vector((0, 0, 0.004)) for p in rows_p[-1]]]
    n_before_collar = len(bm.faces)
    loft(bm, [under[0]] + top + [under[1]], mat=MAT_GOLD)
    bm.faces.ensure_lookup_table()
    for f_ in bm.faces[n_before_collar:]:
        f_[L_PART] = 2.0
        for v_ in f_.verts:
            v_[L_RAD] = math.hypot(v_.co.x - neck_c.x, v_.co.y - neck_c.y)
    collar_pts = [p for r in top for p in r]
    collar_min_off = min(bvh_all.find_nearest(p)[3] for r in grid for p in r)
    bm_tmp.free()

    # --- crown: skull cap and ring as one closed shape wrapped over the skull, rim cut at the ring's lower edge ---
    hc = Vector((0.0, 0.5 * (max(v.co.y for v in head_v if v.co.z > ring_b) + min(v.co.y for v in head_v if v.co.z > ring_b))))
    NCAP = 48
    skull_pts = [(math.atan2(v.co.y - hc.y, v.co.x - hc.x), math.hypot(v.co.x - hc.x, v.co.y - hc.y), v.co.z) for v in head_v if v.co.z > ring_b - 0.03 and ear_w[v.index] < 0.5]

    def skull_r(ang, z0, z1):
        best = 0.0
        for a, r, z in skull_pts:
            if z0 <= z <= z1:
                da = abs((a - ang + math.pi) % (2 * math.pi) - math.pi)
                if da < 0.22:
                    best = max(best, r)
        return best

    dome_top = max(DOME_TOP * H, skull_top + 0.012)  # the dome's own top under the emblem (the sheet's "cap dome top" row is the emblem's)
    ring_out = 0.5 * TW["crown at base (ring)"] * H
    temple = max(abs(v.co.x) for v in head_v if ring_b - 0.02 <= v.co.z <= ring_b + 0.02 and ear_w[v.index] < 0.5)
    ring_add = 0.014
    # pass U, point 3 (the lead: "the band to T-E's height, rising to the front; the dome lower at the sides"). T-E's band stands
    # with its lower edge near 0.918 H at the front and 0.895 to 0.900 H at the sides (by code on te_k7). K7_U_CAP_DROP (share of
    # H): the band, its studs and the dome's foot are lowered by so much at the sides and by K7_U_CAP_BACK times that at the back,
    # nothing at the front (the scorpion stays); the drop fades out toward the dome's top. K7_U_DOME_P: the dome's exponent
    # (0.5 = a round arc; more = lower shoulders). K7_U_DOME_SIDE: the dome's foot narrower at the sides by this share.
    U_DROP, U_BACK = float(os.environ.get("K7_U_CAP_DROP", "0")) * H, float(os.environ.get("K7_U_CAP_BACK", "1.3"))
    U_DOME_P, U_DOME_SIDE = float(os.environ.get("K7_U_DOME_P", "0.5")), float(os.environ.get("K7_U_DOME_SIDE", "0"))
    def cap_drop(ang):  # the front is -Y (ang = -pi/2)
        return U_DROP * min(U_BACK, 1.0 + math.sin(ang))
    base_r = [max(skull_r(2 * math.pi * i / NCAP, ring_b - cap_drop(2 * math.pi * i / NCAP) - 0.03, ring_t - cap_drop(2 * math.pi * i / NCAP) + 0.02), 0.05) for i in range(NCAP)]
    base_r = [(base_r[i - 1] + 2 * base_r[i] + base_r[(i + 1) % NCAP]) / 4 for i in range(NCAP)]
    # pass P, point 5 (the lead: "mend the seam in the cap's band"). The band's radius follows the skull's by 48 turns; where the
    # skull's radius jumps from one turn to the next (beside the ears) the band stepped. K7_P_BAND_SMOOTH: so many more passes of
    # smoothing round the ring, never more than 2 mm under the skull's own radius.
    def _close(rs, w=3):  # a notch narrower than 2w turns is filled to its shoulders (widest of the neighbours, then the least of those)
        n_ = len(rs); d_ = [max(rs[(i + j) % n_] for j in range(-w, w + 1)) for i in range(n_)]
        return [min(d_[(i + j) % n_] for j in range(-w, w + 1)) for i in range(n_)]
    if int(os.environ.get("K7_P_BAND_SMOOTH", "0")) > 0:
        base_r = _close(base_r)  # the notch beside the ear (no skull points in that turn: 0.116 m between 0.189 and 0.177)
    _raw_r = list(base_r)
    print("[king7] pass P: band radius, largest step between turns before %.4f m" % max(abs(base_r[i] - base_r[i - 1]) for i in range(NCAP)), ["%.3f" % r_ for r_ in base_r])
    for _k in range(int(os.environ.get("K7_P_BAND_SMOOTH", "0"))):
        base_r = [(base_r[i - 1] + 2 * base_r[i] + base_r[(i + 1) % NCAP]) / 4 for i in range(NCAP)]
        base_r = [max(base_r[i], _raw_r[i] - 0.002) for i in range(NCAP)]
        base_r = [(base_r[i - 1] + 2 * base_r[i] + base_r[(i + 1) % NCAP]) / 4 for i in range(NCAP)]
    print("[king7] pass P: band radius, largest step between turns after %.4f m" % max(abs(base_r[i] - base_r[i - 1]) for i in range(NCAP)))
    ring_add = max(0.010, ring_out - max(base_r[0], base_r[NCAP // 2]))  # the ring's width is the sheet's
    ring_add = float(os.environ.get("K7_T_RING_ADD", "0.011"))  # pass T: by env (caprows.py: T-E's band stands 0.007 H proud of the dome's foot, ours 0.003 H)
    CAP_IN = 0.005
    DOME_CLEAR = float(os.environ.get("K7_T_DOME_CLEAR", "0.006"))  # pass T: the dome's least clearance over the skull, by env (T-E's dome is lower and narrower than ours by 0.004 to 0.011 H)
    DOME_K = float(os.environ.get("K7_DOME_K", "0.80"))  # the dome's foot against the band's width (the sheet's); pass O: by env
    levels = [(ring_b, 0.004, "in"), (ring_b - 0.004, ring_add * 0.85, "ring"), (ring_b + 0.008, ring_add, "ring"), (ring_t - 0.008, ring_add, "ring"), (ring_t, ring_add * 0.92, "ring"), (ring_t + 0.001, ring_add * 0.5, "ring"), (ring_t + 0.002, 0.0, "cap")]
    nlev = 9
    for i in range(1, nlev):
        levels.append((ring_t + (dome_top - ring_t) * i / nlev, ring_add - CAP_IN, "cap"))
    cap_rings = []
    for z, add, kind in levels:
        ring = []
        for i in range(NCAP):
            ang = 2 * math.pi * i / NCAP
            if kind == "cap":
                # the sheet's dome springs inside the band (0.098 H wide at its foot against the band's 0.123 H) and is round
                u = min(1.0, max(0.0, (z - ring_t) / (dome_top - ring_t)))
                zt_ = z - cap_drop(ang) * (1.0 - u)
                r = max(skull_r(ang, zt_ - 0.01, zt_ + 0.05) + DOME_CLEAR, DOME_K * (1.0 - U_DOME_SIDE * math.cos(ang) ** 2) * (base_r[i] + ring_add) * max(0.0, 1 - u * u) ** U_DOME_P)
            else:
                r = base_r[i] + add
            ring.append(Vector((hc.x + r * math.cos(ang), hc.y + r * math.sin(ang), z)))
        if kind == "cap" and int(os.environ.get("K7_P_BAND_SMOOTH", "0")) > 0:
            rr_ = _close([math.hypot(q_.x - hc.x, q_.y - hc.y) for q_ in ring]); raw_ = list(rr_)
            for _k in range(int(os.environ.get("K7_P_BAND_SMOOTH", "0"))):
                rr_ = [(rr_[i - 1] + 2 * rr_[i] + rr_[(i + 1) % NCAP]) / 4 for i in range(NCAP)]
                rr_ = [max(rr_[i], raw_[i] - 0.002) for i in range(NCAP)]
                rr_ = [(rr_[i - 1] + 2 * rr_[i] + rr_[(i + 1) % NCAP]) / 4 for i in range(NCAP)]
            ring = [Vector((hc.x + rr_[i] * math.cos(2 * math.pi * i / NCAP), hc.y + rr_[i] * math.sin(2 * math.pi * i / NCAP), z)) for i in range(NCAP)]
        cap_rings.append(ring)
    crv, cap_faces = loft(bm, cap_rings, mat=MAT_GOLD)
    # round 12: the ring's band is numbered (k7_part 4) and its vertices carry their height across the band (k7_gp: 0 at its
    # lower edge, 1 at its upper), so the bake can lay the band's relief from the generated sheet
    for f_ in cap_faces:
        if all(ring_b - 0.0045 <= v_.co.z <= ring_t + 0.0005 for v_ in f_.verts):
            f_[L_PART] = 4.0
            for v_ in f_.verts:
                v_[L_GP] = (v_.co.z - ring_b) / (ring_t - ring_b)
    if U_DROP > 0.0:  # pass U: the drop is laid on after the band is numbered (its rows are read level)
        for row_ in crv:
            for i, v_ in enumerate(row_):
                u_ = min(1.0, max(0.0, (v_.co.z - ring_t) / (dome_top - ring_t)))
                v_.co.z -= cap_drop(2 * math.pi * i / NCAP) * (1.0 - u_)
        print("[king7] pass U: cap lowered at the sides by %.4f H, at the back by %.4f H" % (U_DROP / H, U_DROP * U_BACK / H))
    apex = bm.verts.new(Vector((hc.x, hc.y, dome_top)))
    for i in range(NCAP):
        bm.faces.new((crv[-1][i], crv[-1][(i + 1) % NCAP], apex)).material_index = MAT_GOLD
    # the rim's underside: closes the shape against the head
    under = [bm.verts.new(Vector((hc.x + (base_r[i] - 0.02) * math.cos(2 * math.pi * i / NCAP), hc.y + (base_r[i] - 0.02) * math.sin(2 * math.pi * i / NCAP), ring_b + 0.006 - cap_drop(2 * math.pi * i / NCAP)))) for i in range(NCAP)]
    for i in range(NCAP):
        j = (i + 1) % NCAP
        bm.faces.new((under[i], under[j], crv[0][j], crv[0][i])).material_index = MAT_GOLD
    # studs on the ring: round stones, black and red by turns (the sheet's ring)
    NSTUD = int(os.environ.get("K7_NSTUD", "22"))  # pass J: by env
    STUD_R, STUD_STONE = float(os.environ.get("K7_STUD_R", "0.0085")), os.environ.get("K7_STUD_STONE", "0") == "1"
    zr = 0.5 * (ring_b + ring_t)
    for k in range(1, NSTUD):  # round 8: none at the very front, where the scorpion's tail hangs over the band
        ang = -math.pi / 2 + 2 * math.pi * k / NSTUD
        i = int(round(ang / (2 * math.pi) * NCAP)) % NCAP
        r = base_r[i] + ring_add + 0.0005  # take 5: a round gold rivet standing on the band
        zr = 0.5 * (ring_b + ring_t) - cap_drop(ang)  # pass U: the studs go with the band
        if STUD_STONE:  # pass J, point 4: T-E's band carries large round dark stones, each in a gold seat
            ca_, sa_ = math.cos(ang), math.sin(ang)
            def stud_(rad_, deep_, mat_, lift_):
                # an ellipsoid flattened along the band's outward line: built round, then pressed toward the band
                n0 = len(bm.verts)
                ellipsoid(bm, (0.0, 0.0, 0.0), (rad_, rad_, rad_), u=12, v=8, mat=mat_)
                bm.verts.ensure_lookup_table()
                for v_ in bm.verts[n0:]:
                    out_ = v_.co.x * ca_ + v_.co.y * sa_
                    v_.co.x += ca_ * out_ * (deep_ - 1.0)
                    v_.co.y += sa_ * out_ * (deep_ - 1.0)
                    v_.co += Vector((hc.x + (r + lift_) * ca_, hc.y + (r + lift_) * sa_, zr))
            stud_(1.28 * STUD_R, 0.32, MAT_GOLD, 0.0)
            stud_(STUD_R, 0.62, MAT_BLACK, 0.0015)
        else:
            ellipsoid(bm, (hc.x + r * math.cos(ang), hc.y + r * math.sin(ang), zr), (STUD_R, STUD_R, STUD_R), u=10, v=8, mat=MAT_GOLD)

    # --- the horned emblem on the ring's front: a scorpion, its two claws raised as horns to the crown's top ---
    fr_i = (3 * NCAP) // 4  # front, -Y
    cap_front = sorted((ring[fr_i].z, ring[fr_i].y) for ring in cap_rings)

    def yf(z):
        """The cap's front (y) at height z."""
        if z >= cap_front[-1][0]:
            return hc.y - 0.02
        for (z0, y0), (z1, y1) in zip(cap_front, cap_front[1:]):
            if z0 <= z <= z1:
                return y0 + (y1 - y0) * (z - z0) / max(1e-6, z1 - z0)
        return cap_front[0][1]

    # Round 8: the sheet's scorpion lies down the dome's front, head up. Read off the sheet's cap (rows by code where the outline
    # gives them: pincer tips 0.999 H, 0.048 H across; the rest from the crop's own scale, band's lower edge to the tips = 0.090 H):
    # body 0.929 to 0.968 H and 0.013 H wide, its upper third standing free over the dome's top; eight legs splayed 0.061 H across;
    # two arms out and up to large claws; the tail a beaded loop hanging over the band's front.
    ztip = TH["crown top (horn tips)"] * H
    span = 0.5 * TW["crown at top (horn span)"] * H
    z_b0, z_b1, z_turn = 0.929 * H, 0.968 * H, 0.945 * H

    def y_dome(x, z):
        """The cap's front surface (y) at x off the axis and height z: the cap is round about its axis."""
        r = hc.y - yf(z)
        return hc.y - math.sqrt(max(r * r - x * x, (0.4 * r) ** 2))

    def y_body(z):
        return (yf(z) if z < z_turn else yf(z_turn) + (z - z_turn) * 0.40) - 0.009

    # Round 10: the scorpion's reach is the sheet's already (measure_r10_sheet.py: above the dome its span is within 0.002 H of the
    # sheet's row by row, and it fills 0.165 against the sheet's 0.180 summed over ten rows), but its limbs were thin wires, so
    # from the aisle it read small. Its legs, arms and body are made fuller (STATED: by eye on the sheet's crop, the legs about
    # as thick as a stud of the ring), its claws by the measured tenth, and it stands a little prouder of the dome.
    SC_FULL = float(os.environ.get("K7_SC_FULL", "1.6"))
    SC_CLAW = float(os.environ.get("K7_SC_CLAW", "1.05"))
    SC_ARM = 1.15  # the arms above the dome: at 1.6 they filled more than the sheet's rows there
    SC_TAIL = 1.25
    nseg = 10
    for k in range(nseg):
        t = k / (nseg - 1)
        z = z_b0 + (z_b1 - z_b0) * t
        wseg = 0.0066 * H * (0.66 + 0.34 * math.sin(math.pi * min(1.0, 0.12 + t * 0.95)))
        ellipsoid(bm, (0.0, y_body(z) - 0.004 * (SC_FULL - 1.0) / 0.5, z), (wseg * (1.0 + 0.4 * (SC_FULL - 1.0)), 0.013 * SC_FULL, 0.0125), u=10, v=6, mat=MAT_GOLD)
    feet = ((0.019, 0.927), (0.025, 0.935), (0.0295, 0.946), (0.0305, 0.957))
    for k in range(4):  # four thin legs to each side, each with a knee, lying on the dome's front
        zk = (0.936 + 0.0058 * k) * H
        for sx in (-1, 1):
            pts = []
            for x_, z_ in ((0.004 * H, zk), (0.5 * (0.004 + feet[k][0]) * H, zk + 0.0045 * H), (feet[k][0] * H, feet[k][1] * H)):
                pts.append((sx * x_, min(y_dome(x_, min(z_, z_turn)) - 0.005, y_body(z_) + 0.020), z_))
            tube(bm, pts, [0.0045 * SC_FULL, 0.004 * SC_FULL, 0.0022 * SC_FULL], segs=5, mat=MAT_GOLD)
    y_p = y_body(z_b1)
    x_c = span - 0.017  # the claw's middle: its outer edge is the sheet's span
    # pass S (the lead, 11:40: "its scorpion lies on the cap"): the arms and claws above the body's top lean back over the dome by
    # K7_S_CLAW_LEAN (run back per rise; 0: upright before the dome as it was). Their height stays T-E's (tips 0.999 H by code).
    S_CLAW_LEAN = float(os.environ.get("K7_S_CLAW_LEAN", "0"))
    def _lean(pts):
        return [(x_, y_ + S_CLAW_LEAN * max(0.0, z_ - z_b1), z_) for x_, y_, z_ in pts]
    for sx in (-1, 1):
        tube(bm, _lean([(0.0, y_p, z_b1 - 0.006), (sx * 0.010 * H, y_p, 0.9665 * H), (sx * (x_c - 0.004), y_p, 0.9685 * H), (sx * x_c, y_p, 0.9775 * H)]), [0.006 * SC_ARM, 0.0055 * SC_ARM, 0.0055 * SC_ARM, 0.007 * SC_ARM], segs=6, mat=MAT_GOLD)
        tube(bm, _lean([(sx * x_c, y_p, 0.9775 * H), (sx * (x_c + 0.001), y_p, 0.9845 * H), (sx * (x_c - 0.010), y_p, 0.9925 * H), (sx * (x_c - 0.026), y_p, ztip)]), [0.008 * SC_CLAW, 0.017 * SC_CLAW, 0.011 * SC_CLAW, 0.002], segs=8, mat=MAT_GOLD)
        tube(bm, _lean([(sx * (x_c - 0.004), y_p, 0.9855 * H), (sx * (x_c - 0.020), y_p, 0.9905 * H), (sx * (x_c - 0.034), y_p, 0.9950 * H)]), [0.008 * SC_CLAW, 0.0055 * SC_CLAW, 0.002], segs=6, mat=MAT_GOLD)
    NB = 15  # the tail: a loop of beads over the band's front
    for k in range(NB):
        a_ = math.pi * k / (NB - 1)
        x_, z_ = -0.0088 * H * math.cos(a_), 0.9300 * H - 0.0235 * H * math.sin(a_) ** 0.85
        ellipsoid(bm, (x_, y_dome(x_, z_) - 0.005, z_), (0.0078 * SC_TAIL, 0.0078 * SC_TAIL, 0.0078 * SC_TAIL), u=6, v=4, mat=MAT_GOLD)

    # --- blades: each rises from its fist; the handle ends at the fist's lower edge with a round knob ---
    blades = {}
    for side, sx in (("r", -1.0), ("l", 1.0)):
        fx = -sx  # the fist lies on the far side
        d = Vector((fx * math.sin(BLADE_TILT), 0.0, math.cos(BLADE_TILT)))
        joints = []
        for fn in ("index", "middle", "ring", "pinky"):
            joints += [lm[f"{fn}_01_{side}_head"], lm[f"{fn}_02_{side}_head"], lm[f"{fn}_03_{side}_head"], lm[f"{fn}_03_{side}_tail"]]
        g = sum(joints, Vector()) / len(joints)
        proj = [(j - g).dot(d) for j in joints]
        lo, hi = min(proj), max(proj)
        tip_x, tip_f = SHEET["blade_tips_frac_H"]["sheet_right" if fx > 0 else "sheet_left"][:2]
        tip_f += float(os.environ.get("K7_S_TIP_DZ", "0"))  # pass S: the blades stand before the body, so an eye near him sees their tips higher than the sheet's level view; by env, the tips come down (share of H)
        tip = Vector((tip_x * H, g.y, tip_f * H))  # the sheet's own tip
        d = (tip - g).normalized()
        top_fist = g + d * (hi - 0.006)  # the grip ends inside the fist
        bot_fist = g + d * (lo + 0.006)
        hr = float(os.environ.get("K7_GRIP_R", "0.024"))  # pass G: grips that fill the fists
        # pass O, step 3: MEASURED, the grip (a bar of radius hr through the mean of the fingers' joints) ran through the fingers:
        # the ring and little fingers' pads lay up to 22 mm inside it. K7_O_GRIP_FIT 1: the bar's axis is moved, square to
        # itself, to the middle of the hollow that the closed fingers, the thumb and the palm leave (the place within 13.5 mm of the
        # fingers' own middle whose nearest skin is farthest), and inside the fist the bar is no thicker than that hollow; the
        # hilt under the fist and the guard over it keep their own breadth.
        hr_g = hr
        if os.environ.get("K7_O_GRIP_FIT", "0") == "1":
            gh_ = [g_ for g_ in vg if g_.endswith(f"_{side}") and any(g_.startswith(p_) for p_ in ("hand", "index", "middle", "ring", "pinky", "thumb"))]
            pts_ = np.array([tuple(v.co) for v in bm_h.verts if w(v, gh_) > 0.5 and lo + 0.006 <= (v.co - g).dot(d) <= hi - 0.006])
            e1_ = (Vector((0.0, 1.0, 0.0)) - d * d.y).normalized()
            e2_ = d.cross(e1_).normalized()
            rel_ = pts_ - np.array(tuple(g))
            a_, b_ = rel_ @ np.array(tuple(e1_)), rel_ @ np.array(tuple(e2_))
            best_ = (-1.0, 0.0, 0.0)
            NG_ = int(os.environ.get("K7_O_GRIP_FIT_N", "9"))  # the axis stays within NG_ * 1.5 mm of the fingers' own middle (a first try let it go 45 mm: it left the fist for the gap behind it)
            for i_ in range(-NG_, NG_ + 1):
                for j_ in range(-NG_, NG_ + 1):
                    o1, o2 = i_ * 0.0015, j_ * 0.0015
                    da, db = a_ - o1, b_ - o2
                    r_ = np.hypot(da, db)
                    m_ = float(r_.min())
                    if m_ > best_[0]:
                        best_ = (m_, o1, o2)
            if os.environ.get("K7_P_FIST_DEBUG", "0") == "1":  # pass P: which skin bounds the hollow, and how thick each finger's flesh is
                vv_ = [v for v in bm_h.verts if w(v, gh_) > 0.5 and lo + 0.006 <= (v.co - g).dot(d) <= hi - 0.006]
                c_ = g + e1_ * best_[1] + e2_ * best_[2]
                near_ = {}
                for v in vv_:
                    r_ = v.co - c_
                    r_ = (r_ - d * r_.dot(d)).length
                    gn_ = max(gh_, key=lambda g_: v[dl].get(vg[g_], 0.0))
                    near_[gn_] = min(near_.get(gn_, 9.0), r_)
                print(f"[king7] pass P: fist {side}: skin nearest the hollow's middle by bone: " + ", ".join(f"{k_} {x_ * 1000:.0f}" for k_, x_ in sorted(near_.items(), key=lambda kv: kv[1])[:12]))
                for fn_ in ("index", "middle", "ring", "pinky"):
                    for sg_ in (1, 2, 3):
                        a_h, a_t = lm[f"{fn_}_0{sg_}_{side}_head"], lm[f"{fn_}_0{sg_}_{side}_tail"]
                        ax2 = (a_t - a_h).normalized()
                        rr_ = [((v.co - a_h) - ax2 * (v.co - a_h).dot(ax2)).length for v in bm_h.verts if v[dl].get(vg.get(f"{fn_}_0{sg_}_{side}", -1), 0.0) > 0.6 and 0.2 < (v.co - a_h).dot(ax2) / max((a_t - a_h).length, 1e-6) < 0.8] if f"{fn_}_0{sg_}_{side}" in vg else []
                        if rr_:
                            print(f"[king7] pass P: {fn_} {sg_} {side}: flesh radius median {np.median(rr_) * 1000:.1f} mm, max {max(rr_) * 1000:.1f} mm, bone {(a_t - a_h).length * 1000:.1f} mm")
            if best_[0] > 0.0:
                sh_ = e1_ * best_[1] + e2_ * best_[2]
                g, tip, top_fist, bot_fist = g + sh_, tip + sh_, top_fist + sh_, bot_fist + sh_
                hr_g = min(hr, max(0.004, best_[0] - 0.0008))
                if os.environ.get("K7_P_GRIP_R_IN", "") != "":  # pass P: the bar inside the fist is not thinned: its radius is given, and the fingers are opened round it
                    hr_g = float(os.environ["K7_P_GRIP_R_IN"])
                if os.environ.get("K7_P_GRIP_ROOM", "0") == "1":
                    # pass P, point 3: the fist is opened round the bar. Every vertex of the hand's skin (fingers, thumb, palm) is moved
                    # straight out from the bar's axis, r -> (r^3 + R^3)^(1/3) with R = the bar's radius + K7_P_GRIP_CLEAR: skin that lay
                    # at the axis comes to lie on the bar, skin 50 mm off moves 2 mm; the order of the skin is kept (no fold). Full
                    # along the bar inside the fist and 10 mm beyond its two ends, then fading over 15 mm.
                    Rb_ = hr_g + float(os.environ.get("K7_P_GRIP_CLEAR", "0.0012"))
                    bm.verts.ensure_lookup_table()
                    nb_, nm_, mx_ = len(bm.verts), 0, 0.0
                    for v in bm_h.verts:
                        if w(v, gh_) <= 0.3:
                            continue
                        t_ = (v.co - g).dot(d)
                        we_ = 1.0 - min(1.0, max(0.0, (max(lo + 0.006 - t_, t_ - (hi - 0.006)) - 0.010) / 0.015))  # full to 10 mm beyond each end (the hilt and the guard go on there), then fading over 15 mm
                        if we_ <= 0.0:
                            continue
                        rv_ = (v.co - g) - d * t_
                        r_ = rv_.length
                        if r_ < 1e-6 or r_ > 0.075:
                            continue
                        r2_ = (r_ ** 3 + Rb_ ** 3) ** (1.0 / 3.0)
                        mv_ = rv_ * ((r2_ - r_) * we_ / r_)
                        if v.index < nb_ and (bm.verts[v.index].co - v.co).length < 1e-6:
                            bm.verts[v.index].co += mv_
                            nm_ += 1
                            mx_ = max(mx_, mv_.length)
                        v.co += mv_
                    print(f"[king7] pass P: fist {side} opened round the bar (radius {hr_g * 1000:.1f} mm, clear {Rb_ * 1000 - hr_g * 1000:.1f} mm): {nm_} vertices of the skin moved, the farthest {mx_ * 1000:.1f} mm")
            print(f"[king7] pass O: grip {side} fitted to the fist's hollow: axis moved {best_[1] * 1000:+.1f} mm toward the chest's side and {best_[2] * 1000:+.1f} mm across; the hollow's radius {best_[0] * 1000:.1f} mm; the bar inside the fist {hr_g * 1000:.1f} mm (the hilt outside {hr * 1000:.1f} mm)")
        # pass J, point 2: T-E wears a band at each wrist. A plain raised cuff round the forearm just above the wrist, its
        # section taken from the arm's own skin there (so it sits on an arm that is deeper than broad), with bevelled edges.
        WB = float(os.environ.get("K7_WRIST_BAND", "0"))
        if WB > 0.0:
            la_, lb_ = lm[f"lowerarm_{side}_head"], lm[f"hand_{side}_head"]
            ab_ = lb_ - la_
            ax_ = ab_.normalized()
            e1 = (Vector((0.0, 1.0, 0.0)) - ax_ * ax_.y).normalized()
            e2 = ax_.cross(e1).normalized()
            tc_, bw_ = float(os.environ.get("K7_WRIST_AT", "0.86")), float(os.environ.get("K7_WRIST_W", "0.020")) * H
            c_ = la_ + ab_ * tc_
            gb_ = [g_ for g_ in vg if (g_.startswith("lowerarm") or g_.startswith("hand") or g_.startswith("wrist")) and g_.endswith(f"_{side}")]
            nb_ = 20
            rad = [0.0] * nb_
            for v in bm_h.verts:
                if w(v, gb_) < 0.5:
                    continue
                r_ = v.co - c_
                s_ = r_.dot(ax_)
                if abs(s_) > 0.5 * bw_ + 0.006:
                    continue
                pr = r_ - ax_ * s_
                k_ = int(round(math.atan2(pr.dot(e2), pr.dot(e1)) / (2.0 * math.pi) * nb_)) % nb_
                rad[k_] = max(rad[k_], pr.length)
            rmax = max(rad)
            rad = [r_ if r_ > 0.0 else 0.8 * rmax for r_ in rad]
            rad = [max(rad[k_], 0.5 * (rad[k_ - 1] + rad[(k_ + 1) % nb_])) for k_ in range(nb_)]
            rings_ = []
            for s_, lift in ((-0.5 * bw_, 0.25), (-0.5 * bw_ + 0.0035, 1.0), (0.5 * bw_ - 0.0035, 1.0), (0.5 * bw_, 0.25)):
                rings_.append([c_ + ax_ * s_ + (e1 * math.cos(2.0 * math.pi * k_ / nb_) + e2 * math.sin(2.0 * math.pi * k_ / nb_)) * (rad[k_] + WB * H * lift) for k_ in range(nb_)])
            loft(bm, rings_, mat=MAT_GOLD, cap_bottom=True, cap_top=True)
            print(f"[king7] pass J: wrist band {side}: at {tc_} of the forearm, {bw_ / H:.4f} H broad, raised {WB} H; the arm there {min(rad) / H:.4f} to {max(rad) / H:.4f} H from its axis")
        tube(bm, [bot_fist, top_fist], [hr_g, hr_g], segs=10, mat=MAT_GOLD)  # a plain grip, hidden in the fist
        POM_R, POM_L = float(os.environ.get("K7_POMMEL", "0.0")), float(os.environ.get("K7_HILT", "0.030"))
        if POM_R > 0.0:  # pass I: T-E's hilts run on below the fists and end in pommels
            pc_ = bot_fist - d * POM_L
            tube(bm, [pc_, bot_fist + d * 0.004], [hr * 0.80, hr * 0.92], segs=10, mat=MAT_GOLD)
            ellipsoid(bm, pc_ - d * (0.55 * POM_R), (POM_R, POM_R, POM_R), u=12, v=8, mat=MAT_GOLD)
        # round 8: does the thumb clear the grip? The nearest that the thumb's bone lines come to the grip's axis, sampled along each bone
        near = []
        for kb in (1, 2, 3):
            bh, bt = lm[f"thumb_0{kb}_{side}_head"], lm[f"thumb_0{kb}_{side}_tail"]
            for u in (0.0, 0.25, 0.5, 0.75, 1.0):
                pt = bh + (bt - bh) * u
                t_ = min(max((pt - g).dot(d), lo + 0.006), hi - 0.006)
                near.append(((pt - (g + d * t_)).length, kb, u))
        print(f"[king7] thumb {side} and its grip: nearest {min(near)[0]:.4f} m from the thumb's bone line (bone {min(near)[1]}, at {min(near)[2]:.2f}) to the grip's axis; "
              f"the grip's radius is {hr} m; by bone: " + ", ".join(f"{kb}: {min(n[0] for n in near if n[1] == kb):.4f}" for kb in (1, 2, 3)))
        # pass O, step 3 (the lead: "MEASURE by code: finger pads' distance to each grip, none inside it"): for each finger the skin
        # of its end joint (the pad lies on the grip's side) and of its middle joint against the grip's surface (a round bar of
        # radius hr about its axis): the nearest distance, and how many of the skin's vertices lie inside the bar.
        fp_ = []
        for fn in ("index", "middle", "ring", "pinky"):
            for seg in (3, 2):
                ds_ = []
                for v in bm_h.verts:
                    if w(v, [f"{fn}_0{seg}_{side}"]) > 0.5:
                        t_ = min(max((v.co - g).dot(d), lo + 0.006), hi - 0.006)
                        ds_.append((v.co - (g + d * t_)).length - hr_g)
                if ds_:
                    fp_.append(f"{fn} joint {seg}: nearest {min(ds_) * 1000:+.1f} mm, inside {sum(1 for x_ in ds_ if x_ < 0.0)} of {len(ds_)}")
        print(f"[king7] pass O: MEASURE fingers {side} against the grip's surface (the bar inside the fist: radius {hr_g:.4f} m): " + "; ".join(fp_))
        side_v = Vector((d.z, 0.0, -d.x))  # across the blade, in the front plane
        nrm = Vector((0.0, -1.0, 0.0))
        from mathutils import Matrix
        if side == "l" and BLADE_ROLL_L != 0.0:
            out_ = side_v if side_v.x * fx > 0 else -side_v  # across the blade, away from the figure's axis
            rot_ = Matrix.Rotation(BLADE_ROLL_L, 3, d)
            if (rot_ @ nrm).dot(out_) < 0:
                rot_ = Matrix.Rotation(-BLADE_ROLL_L, 3, d)
            nrm, side_v = rot_ @ nrm, rot_ @ side_v
        # leaf blade with a mid ridge: sections are flat diamonds
        b0 = top_fist - d * 0.020  # the blade rises out of the fist
        L = (tip - b0).length
        bw = 0.5 * BLADE_W * H
        # pass M, point 3: the blade's measures, by code (the guard's upper face lies 0.026 m over the fist's top)
        print(f"[king7] pass M: MEASURE blade {side}: from the guard's upper face to the tip {((tip - top_fist).length - 0.026) / H:.4f} H; greatest width {BLADE_W:.4f} H at {BLADE_PEAK:.2f} of its length; guard across {BLADE_GUARD * BLADE_W:.4f} H")
        secs = []
        # round 16: a leaf with curved edges (the lead, beside the sheet: ours read as wedges with straight edges). The foot is
        # narrower (0.60 of the greatest breadth, 0.74 before), the blade swells to its greatest breadth at 0.34 of its length
        # and runs to the point in one convex curve; 22 sections where there were 8, so the edge is a curve in the close view.
        def leaf_(s_):
            if BLADE_LEAF <= 0.0:
                return None
            if s_ <= 0.34:
                return 0.60 + 0.40 * math.sin(0.5 * math.pi * s_ / 0.34)
            return max(0.0, math.cos(0.5 * math.pi * (s_ - 0.34) / 0.66)) ** BLADE_LEAF
        old_ = ((0.0, 0.74), (0.08, 0.90), (0.20, 0.98), (0.32, 1.0), (0.50, 0.88), (0.68, 0.66), (0.84, 0.38), (0.95, 0.14))
        for s, wf in () if BLADE_G else (old_ if BLADE_LEAF <= 0.0 else tuple((i_ / 23.0, leaf_(i_ / 23.0)) for i_ in range(23))):
            c = b0 + d * (L * s)
            hw = bw * wf
            tk = BLADE_RIDGE * (0.5 + 0.5 * wf)  # round 10: 0.020 (0.011 before), so each facet turns 18 degrees from the front and the ridge reads
            secs.append([c + side_v * hw, c + nrm * tk, c - side_v * hw, c - nrm * tk])
        if BLADE_G:
            # pass G: T-E's blade is a long leaf, widest near its middle, flat with a raised midrib and bevelled edges. Each
            # section has twelve corners: edge, bevel's inner line, the rib's foot, the rib's crest, and the same on the other face.
            def leafg(s_):
                if s_ <= BLADE_PEAK:
                    return BLADE_FOOT + (1.0 - BLADE_FOOT) * math.sin(0.5 * math.pi * s_ / BLADE_PEAK)
                if BLADE_STRAIGHT > 0.0:  # pass I (lead's note): T-E's blades taper straight from the root to the point, not as a leaf does
                    return max(0.0, 1.0 - (s_ - BLADE_PEAK) / (1.0 - BLADE_PEAK)) ** BLADE_STRAIGHT
                return max(0.0, math.cos(0.5 * math.pi * (s_ - BLADE_PEAK) / (1.0 - BLADE_PEAK))) ** BLADE_LEAF
            for i_ in range(30):
                s = i_ / 30.0
                wf = leafg(s)
                c = b0 + d * (L * s)
                hw = bw * wf
                fd = min(1.0, (1.0 - s) / 0.12)  # the blade thins to its point
                tf = BLADE_T * fd * (0.65 + 0.35 * wf)
                tr = tf + BLADE_RIB * fd
                rw, bv = min(BLADE_RIB_W * bw, 0.45 * hw), hw * (1.0 - BLADE_BEV)
                secs.append([c + side_v * hw, c + side_v * bv + nrm * tf, c + side_v * rw + nrm * tf, c + nrm * tr, c - side_v * rw + nrm * tf, c - side_v * bv + nrm * tf,
                             c - side_v * hw, c - side_v * bv - nrm * tf, c - side_v * rw - nrm * tf, c - nrm * tr, c + side_v * rw - nrm * tf, c + side_v * bv - nrm * tf])
        secs.append([tip] * len(secs[0]))
        if BLADE_GUARD > 0.0:
            # round 14: the sheet's daggers have a short guard between the fist and the blade (a bar a little broader than the
            # blade's foot); it also gives the blade's foot its thickness
            gc_ = top_fist + d * 0.017  # just over the fist (the grip ends 0.006 m inside it)
            gx_, gy_, gz_ = side_v * (BLADE_GUARD * bw), nrm * (BLADE_GUARD_T if BLADE_G else BLADE_RIDGE * 0.95), d * (0.012 if BLADE_G else 0.009)
            gv_ = [gc_ + gx_ * sx_ + gy_ * sy_ + gz_ * sz_ for sz_ in (-1, 1) for sy_ in (-1, 1) for sx_ in (-1, 1)]
            for q_ in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
                fg_ = bm.faces.new([bm.verts.new(gv_[i_]) for i_ in q_])
                fg_.material_index = MAT_GOLD
                fg_[L_PART] = 1.0
                for v_ in fg_.verts:
                    v_[L_GA], v_[L_GP] = (v_.co - b0).dot(d), (v_.co - b0).dot(side_v)
        if BLADE_G:
            # pass G, second take: each facet is one strip of faces that share their corners along the blade (crisp between the
            # facets, smooth along them, and one UV island a facet: as single quads they baked as bands across the blade)
            n_ = len(secs[0])
            for k in range(n_):
                va_ = [bm.verts.new(sc_[k]) for sc_ in secs[:-1]]
                vb_ = [bm.verts.new(sc_[(k + 1) % n_]) for sc_ in secs[:-1]]
                vt_ = bm.verts.new(secs[-1][k])
                for v_ in va_ + vb_ + [vt_]:
                    v_[L_GA], v_[L_GP] = (v_.co - b0).dot(d), (v_.co - b0).dot(side_v)
                for i_ in range(len(secs) - 1):
                    last_ = i_ == len(secs) - 2
                    q = [va_[i_], vb_[i_], vt_] if last_ else [va_[i_], vb_[i_], vb_[i_ + 1], va_[i_ + 1]]
                    if any((q[a_].co - q[(a_ + 1) % len(q)].co).length < 1e-7 for a_ in range(len(q))):
                        continue
                    fb_ = bm.faces.new(q)
                    fb_.material_index = MAT_GOLD
                    fb_[L_PART] = 1.0
        for sa_, sb_ in () if BLADE_G else zip(secs, secs[1:]):  # each facet has its own corners, so the ridge and the edges stay crisp
            for k in range(len(sa_)):
                q = [sa_[k], sa_[(k + 1) % len(sa_)], sb_[(k + 1) % len(sa_)], sb_[k]]
                if (q[2] - q[3]).length < 1e-6:
                    q = q[:3]
                fb_ = bm.faces.new([bm.verts.new(x) for x in q])
                fb_.material_index = MAT_GOLD
                fb_[L_PART] = 1.0
                for v_ in fb_.verts:  # round 12: metres along the blade from its foot and across it from its mid line, for the bake
                    v_[L_GA], v_[L_GP] = (v_.co - b0).dot(d), (v_.co - b0).dot(side_v)
        blade_dims = [float(L), float(bw)]
        blades[side] = {"tip": tip, "fist": g, "handle_bottom": bot_fist, "b0": b0}

    # --- finish: normals, turn to the aisle, move to the plinth ---
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    local_pts = {
        "skull_top": skull_top, "dome_top": dome_top, "ring_b": ring_b, "ring_t": ring_t, "Z_CHIN": Z_CHIN,
        "face": face_m, "thumbs": thumb_m, "eyes_z": [c.z for c in eyes], "collar_min_offset_m": collar_min_off,
        "collar_top_z": max(p.z for p in collar_pts), "collar_bot_z": min(p.z for p in collar_pts),
        "collar_w": max(p.x for p in collar_pts) - min(p.x for p in collar_pts),
        "blade_tips": {k: list(v["tip"]) for k, v in blades.items()}, "fists": {k: list(v["fist"]) for k, v in blades.items()},
        "handle_bottoms": {k: list(v["handle_bottom"]) for k, v in blades.items()},
        "shoulder_joint_z": lm["upperarm_l_head"].z, "elbow_z": [lm["lowerarm_l_head"].z, lm["lowerarm_r_head"].z],
        "shoulder_top_z": max(v.co.z for v in bm_h.verts if sum(v[dl].get(vg[n], 0.0) for n in ("upperarm_l", "upperarm_r") if n in vg) > 0.5),
        "wrist_z": [lm["hand_l_head"].z, lm["hand_r_head"].z], "wrist_x": [lm["hand_l_head"].x, lm["hand_r_head"].x],
        "H": H, "hem_z": hem_f * H, "robe_front_y_hem": CY - b_hem, "robe_top_z": robe_top_f * H, "SB": SB, "SH": SH,
        "pose": info, "temple_half": temple,
    }
    # Round 10: which way the faces look. Found by measure_parts_maps.py: the neck band's own faces looked down (the normal's
    # up-part -0.68 at the median, 0.9 % of them looking up) and the fire sheets held no light on them or on the blades' facets
    # (0.000 and 0.001 of the upper arms'). The cause: the last step turns every face outward by Blender's own rule, which has
    # no answer for an open sheet (the band) or for a facet that shares no corner with another (the blades), so it turned them
    # inside out. Now that rule is run here, and then the band is turned so that it looks up and each facet of a blade so that
    # it looks away from the blade's own line.
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    band_f = [f_ for f_ in bm.faces if abs(f_[L_PART] - 2.0) < 0.5]
    band_up = sum(f_.normal.z * f_.calc_area() for f_ in band_f) / max(1e-9, sum(f_.calc_area() for f_ in band_f))
    turned = list(band_f) if band_up < 0.0 else []
    n_facets = n_facets_turned = 0
    for f_ in bm.faces:
        if abs(f_[L_PART] - 1.0) < 0.5:
            c_ = f_.calc_center_median()
            q_best = None
            for bl_ in blades.values():
                d_ = bl_["tip"] - bl_["b0"]
                q_ = c_ - (bl_["b0"] + d_ * ((c_ - bl_["b0"]).dot(d_) / d_.dot(d_)))
                if q_best is None or q_.length < q_best.length:
                    q_best = q_
            n_facets += 1
            if f_.normal.dot(q_best) < 0.0:
                turned.append(f_)
                n_facets_turned += 1
    # round 19: the almonds are open sheets too since their hidden faces went, and laid flush they lie nearly flat on the skin: the
    # rule turned them inside out (the world drew no eye, the clay did). Each of their faces looks to the front (-y here).
    n_alm = n_alm_turned = 0
    for f_ in bm.faces:
        if all(w_[L_ALM] > 0.5 for w_ in f_.verts):
            n_alm += 1
            if f_.normal.y > 0.0:
                turned.append(f_)
                n_alm_turned += 1
    print("FACES_TURNED the eyes' almonds: %d of %d turned to the front" % (n_alm_turned, n_alm))
    if turned:
        bmesh.ops.reverse_faces(bm, faces=turned)
    print("FACES_TURNED the neck band looked up by %.3f (area mean of the normal's up-part): %s; blade facets turned %d of %d"
          % (band_up, "turned" if band_up < 0.0 else "left", n_facets_turned, n_facets))
    # geometry for the measuring script (king-local metres, before the turn)
    bm.verts.index_update()
    np.savez(os.path.join(OUT, "geom.npz"), verts=np.array([v.co[:] for v in bm.verts], dtype=np.float32),
             tris=np.array([[v.index for v in f.verts] for f in bm.faces], dtype=np.int32),
             mats=np.array([f.material_index for f in bm.faces], dtype=np.int8))
    json.dump(local_pts, open(os.path.join(OUT, "built_landmarks.json"), "w"), indent=1)

    turn = Matrix.Rotation(math.radians(-90.0), 4, "Z")  # front -Y becomes -X: toward the aisle
    for v in bm.verts:
        v.co = (turn @ v.co) + base_bl
    obj = make_object_from_bmesh("king7", bm, col, smooth=True, recalc_normals=False)  # round 10: done above, by hand where Blender's rule has no answer
    for n in MAT_NAMES:
        m = bpy.data.materials.get(n) or bpy.data.materials.new(n)
        m.use_nodes = True
        obj.data.materials.append(m)
    obj["king7_base_blender"] = list(base_bl)
    obj["king7_blade"] = blade_dims  # round 12: a blade's length and half breadth, metres
    if F_GASH:
        obj["king7_gash"] = [float(gl), float(F_GASH_BREADTH * H)]  # the gash's length and breadth, metres, for the bake
    for o in (basemesh, rig):
        bpy.data.objects.remove(o, do_unlink=True)
    for o in list(bpy.data.objects):
        if o.name != "king7":
            bpy.data.objects.remove(o, do_unlink=True)
    tris = len(obj.data.polygons)
    zs = [v.co.z for v in obj.data.vertices]
    print(f"[king7] triangles={tris} z from {min(zs):.3f} to {max(zs):.3f} (plinth top {plinth_top}, crown top wanted {plinth_top + H})")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "king7.blend"))
    bm_h.free()


if __name__ == "__main__":
    build()

"""Build King 3 (T-D, third figure from the left: rayed crown, mace and spear, teal diamond robe).

Head, hands and body start from MPFB v2.0.18's bundled CC0 base (pipeline/install_mpfb.sh), shaped by
its targets and posed on its game_engine rig by script. Helmet, rayed crown, collar, robe, hem band,
mace and spear are made by script and fitted to the posed figure. Every size comes from
sheet_table.json (measure_sheet.py). The figure stands, origin at the soles, facing -Y in Blender
(+Z in the exported glTF), H = 3.5 m from the soles to the crown's top.

Run (from the repo root):
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/gallery/kings/king3/build_king3.py
Writes out/work/king3/king3_form.blend (git-ignored) and built_table.json / BUILT_TABLE.md beside this file.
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
GALLERY = os.path.abspath(os.path.join(HERE, "..", ".."))
REPO = os.path.abspath(os.path.join(GALLERY, "..", "..", ".."))
if GALLERY not in sys.path:
    sys.path.insert(0, GALLERY)
from common import make_object_from_bmesh  # noqa: E402
from build_king_mpfb import (  # noqa: E402  (pose and loft helpers of the worked example, unchanged)
    _aim_pose_bone_to_point,
    _append_cylinder,
    _append_ellipsoid,
    _append_loft,
    _rotate_pose_bone_world,
)

WORK = os.path.join(REPO, "out", "work", "king3")
os.makedirs(WORK, exist_ok=True)
H = 3.5
S = json.load(open(os.path.join(HERE, "sheet_table.json")))

# Parts (face layer "part")
BODY, ROBE, COLLAR, HEM, HELMET, CROWN, MACE, SPEAR, EYES = range(9)
PART_NAMES = ["body", "robe", "collar", "hem", "helmet", "crown", "mace", "spear", "eyes"]

# ----------------------------------------------------------------------------- targets from the sheet (fractions of H)
T = {
    "shoulder_top": 0.682,          # the fit reads the arm's top; the table's row measure then comes to the sheet's 0.668
    "shoulder_joint_x": 0.099,
    "elbow_x": 0.150, "elbow_z": 0.499, "elbow_outer": 0.5 * S["elbow_span_w(widest)"],
    "upper_arm_w": 0.118,
    "fist_h": 0.087,
    "fist_r": (-0.038, 0.5225),   # king's right hand (viewer's left): x, z of the fist's centre
    "fist_l": (0.0767, 0.533),   # king's left hand (viewer's right)
    "head_w": 0.132,             # skull with ears (the helmet with flaps is 0.113 wide on the sheet)
    "neck_w": 0.096,
    "chin": S["chin_y"], "eyes": S["eyes_y"], "brow_edge": S["crown_base_y(helmet_brow_edge)"],
    "helmet_w": S["head_w(helmet_with_flaps)"], "helmet_top": 0.886, "flap_bottom": 0.733, "face_w": S["face_w(between_flaps)"],
    "brow_plate_top": S["helmet_brow_plate_top_y"],
    "crown_cz": 1.0 - S["ray_tip_radius(from_fan_centre)"], "crown_R": S["ray_tip_radius(from_fan_centre)"],
    "disc_R": 0.080, "ray_n": S["ray_count"], "ray_w": 0.0146,
    "collar_top": S["collar_top_y(centre)"], "collar_bot": S["collar_bottom_y(centre, first teal)"],
    "strap_top": S["robe_neckline_top_y(straps)"], "neck_loop_rx": 0.075,
    "hem": S["hem_bottom_y"], "teal_bot": S["teal_bottom_y"],
    # robe half widths by height (sheet: teal extents), front view
    "robe_prof": [(S["hem_bottom_y"], 0.5 * (S["robe_w_at_hem"] + S["robe_outline_w_at_0.10H"] - S["robe_w_at_0.10H"])),
                  (0.10, 0.5 * S["robe_outline_w_at_0.10H"]), (0.15, 0.5 * S["robe_outline_w_at_0.15H"]), (0.20, 0.5 * S["robe_outline_w_at_0.20H"]),
                  (0.30, 0.5 * S["robe_outline_w_at_0.30H"]), (0.35, 0.5 * S["robe_outline_w_at_0.35H"]), (0.40, 0.5 * S["robe_outline_w_at_0.40H"]),
                  (0.47, 0.108), (0.54, 0.098), (0.60, 0.5 * S["robe_w_at_0.60H(chest)"])],
    "feet_cx": 0.050, "foot_w": 0.082,
    "mace_ball_d": S["mace_head_w"], "mace_ball_x": S["mace_head_centre_x_off"], "mace_ball_top": S["mace_ball_top_y"],
    "mace_knob_top": S["mace_head_top_y(with_knob)"], "mace_end_z": S["mace_lower_end_y(by eye)"], "mace_shaft_d": 0.0145,
    "spear_tip": (S["spear_tip_x_off"], S["spear_tip_y"]), "spear_end": (-0.0256, S["spear_lower_end_y(by eye)"]),
    "spear_blade_w": S["spear_blade_w(max)"], "spear_blade_widest": S["spear_blade_widest_y"], "spear_socket_z": 0.661,
    "spear_shaft_d": S["spear_shaft_w(perpendicular)"],
}

HEAD_TALL = 0.865      # the sheet's face is long: chin to eyes 0.0735 H against a head 0.100 H wide
SHOULDER_SCULPT = {"x0": 0.105, "x1": 0.170, "out": 0.0045, "out_z": 0.600, "out_s": 0.030, "in": 0.015, "in_z": 0.640, "in_s": 0.020, "in_x0": 0.120, "in_x1": 0.160}
FLAP_FLARE = 0.07      # the cheek pieces' lower ends stand this share farther out than the helmet's band
BROW_ARCH = 0.009      # the brow edge's drop from the middle to the temples (H)
JAW_WIDEN = 0.14       # the lower face's widening
JOWL_X = 0.030         # the jowls' middle, to each side of the face's middle (in H)
JOWL_BELOW_MOUTH = 0.010   # ... and below the mouth's line (in H)
JOWL_SX, JOWL_SZ = 0.013, 0.012   # their spread sideways and in height (in H)
CHIN_ROUND, CHIN_ROUND_X0, CHIN_ROUND_X1 = 0.45, 0.016, 0.050   # the jaw line's lift toward its corners (share; from, to in H)
JOWL_OUT = 0.0065      # how far they stand forward (in H)
# The face against the sheet (measure_face_mesh.py, face_mesh.json): MPFB targets' weights, set by the measured rows.
def _envf(name, default):
    return float(os.environ.get(name, default))


MOUTH_DOWN = _envf("KING3_MOUTH_DOWN", 0.15)              # was 0.8: the corners lay 0.008 H below the middle, the sheet's mouth is near straight
MOUTH_TRANS_DOWN = _envf("KING3_MOUTH_TRANS_DOWN", 0.35)  # nose's lower edge to the mouth: sheet 0.0153 H, was 0.0105 H
NOSE_TRANS_UP = _envf("KING3_NOSE_TRANS_UP", 0.45)        # the nose's lower edge: sheet 0.7685 H, was 0.7650 H
NOSE_WIDE = _envf("KING3_NOSE_WIDE", 1.0)                 # was 0.70: the sheet's nose is broad
NOSE_FLARE = _envf("KING3_NOSE_FLARE", 0.5)
EYE_SCALE = _envf("KING3_EYE_SCALE", 0.9)                 # was a decrease of 0.2: the sheet's eyes are large under heavy lids
BROW_FROWN = _envf("KING3_BROW_FROWN", 0.40)              # was 0.55
BROW_DOWN = _envf("KING3_BROW_DOWN", 0.3)                 # was 0.7: the brow pressed the eyes to slits
EYE_OPEN = _envf("KING3_EYE_OPEN", 0.15)
EYE_BEHIND_LIDS = _envf("KING3_EYE_BEHIND_LIDS", 0.0034)    # in H: how far the ball's front lies behind the lids' foremost edge
EYE_STATS = {}
LID_UP = _envf("KING3_LID_UP", 0.12)                         # in ball radii: the upper lid's roll, brought forward over the opening's edge
LID_CLOSE = _envf("KING3_LID_CLOSE", 0.43)   # round 17: 0.62 gave 0.55 r over 1.7 r (0.32); the sheet's 0.224 (sheet_lids.json) is 0.38 r 
#                   # in ball radii: the opening's height at its middle once the upper lid is drawn down (round 15: the sheet's half-closed lids; it stood at 0.875). 0 = off
LID_LO = _envf("KING3_LID_LO", 0.08)                         # the lower lid's roll
EYEFOLD_DOWN = _envf("KING3_EYEFOLD_DOWN", 0.9)             # the fold of the upper lid hangs lower over the eye (the sheet's heavy lids)
EYEFOLD_CONVEX = _envf("KING3_EYEFOLD_CONVEX", 0.7)         # ... and is fuller
SOLE_EDGE_AT, SOLE_EDGE_LIFT = (-0.29, -0.1897), 0.003          # metres, Blender's frame: where the right foot's edge is lifted, and by how much
SPEAR_BUTT_CLEAR = 0.0016                                  # metres: the butt's end above the plane of the soles
FACE_GAP_LOW = _envf("KING3_FACE_GAP_LOW", 0.0040)   # round 19 (was 0.0085): the sheet's face runs up to the cheek pieces with no dark slot between
# (FACE_GAP_LOW: the gap kept between the face's side and the cheek piece, at the jowls and below, in H)
FACE_GAP_EYES = _envf("KING3_FACE_GAP_EYES", 0.0020)       # ... from the mouth up to the brow
FACE_KNEE_EYES = _envf("KING3_FACE_KNEE_EYES", 0.92)        # the share of the limit from which the face's side is pressed in, from the mouth up
FACE_WIDEN_EYES = _envf("KING3_FACE_WIDEN_EYES", 0.0060)      # the face's sides stand this far farther out (in H), from the mouth up, before that limit
NOSE_BASE_UP = _envf("KING3_NOSE_BASE_UP", 0.5)
HEAD_SQUARE = _envf("KING3_HEAD_SQUARE", 0.60)            # was 0.80: the sheet's face is round
CHIN_WIDE = _envf("KING3_CHIN_WIDE", 0.35)                # was 0.95: the sheet's face narrows to a round chin
# The rays' taper, from the sheet (measure_rays.py, rays_check.json): width 0.0139 H at 0.60 R, 0.0132 at 0.70 R,
# 0.0126 at 0.80 R, 0.0111 at 0.90 R, 0.0094 at 0.95 R, 0.0061 at 0.98 R (R = the tips' radius, 0.1528 H).
RAY_ROOT_SHARE = 0.94                  # the root's share of the pitch on the plate's rim: the sheet's rays meet at 0.50-0.55 R
RAY_MID_F, RAY_MID_HW = 0.58, _envf("KING3_RAY_MID_HW", 0.0080)   # the station at 0.80 R: place along the free length, half width in H
RAY_FAR_F, RAY_FAR_HW = 0.90, _envf("KING3_RAY_FAR_HW", 0.0049)   # the station at 0.952 R (round 12: 0.976 R, 0.0050)
RAY_NIB_F, RAY_NIB_HW = 0.96, _envf("KING3_RAY_NIB_HW", 0.0035)   # round 13, a station more at 0.981 R: the sheet's tips are lancets
# (0.0096 H broad at 0.95 R, 0.0068 H at 0.98 R, by measure_rays.py); with one far station the tip read as a blunt end with a nib
PLATE_RING2 = 0.90
# the hands (the lead's mail of Dec 3, 2026, 10:18 MST): the sheet's fingers are thick and lie one on the other (the creases
# between them stand 0.018 H apart, fingers_check.json); MPFB's are slender. Each finger bone is scaled across its length.
FINGER_THICK = _envf("KING3_FINGER_THICK", 1.45)
# round 17: the creases between the spear hand's fingers stood 0.0189 H apart against the sheet's 0.0169 (fingers_check.json)
FINGER_THICK_SIDE = {"l": _envf("KING3_FINGER_THICK_SPEAR", 1.30), "r": FINGER_THICK}
GRIP_PINKY_FIST = os.environ.get("KING3_GRIP_PINKY_FIST", "1") != "0"   # round 17: a little finger that cannot reach the shaft closes as the ring finger does
THUMB_THICK = _envf("KING3_THUMB_THICK", 1.30)
FINGER_BONES = lambda s: [f"{f}_0{i}_{s}" for f in ("index", "middle", "ring", "pinky", "thumb") for i in (1, 2, 3)]
MACE_RIBS = 8                          # the sheet's mace head: a ball with ribs from pole to pole, a collar under it
PLATE_FLAT_TO = 0.975                  # the plate behind the head is flat to this share of its radius (was 0.93: it read fluted)
DOME_POWER = 2.5       # the cap's outline: 2 is an ellipse, more is fuller at the temples
CLAV_DROP_DEG = 6.0
NECK_LEN_MAX = 2.3
# Round 16 (the lead's mail of 13:13 MST, point 2): the arms' and the shoulders' form in the mesh. Seen in the clay beside
# the sheet: the sheet's shoulder is a round dome into a firm upper arm, and its forearm tapers to the wrist; ours was a
# padded mass (MPFB's fat targets at 1.0 and 0.5) with a notch under the shoulder's cap and a sack under the elbow.
# KING3_ARM_FORM=0 gives the arms of round 15. ARM_T: upper arm muscle, upper arm fat, forearm muscle, forearm fat, deltoid.
ARM_FORM = os.environ.get("KING3_ARM_FORM", "1") != "0"
ARM_T = (1.0, 0.45, 0.8, 0.15, 0.7) if ARM_FORM else (1.0, 1.0, 0.8, 0.5, 0.7)
ARM_TAPER = float(os.environ.get("KING3_ARM_TAPER", "0.16"))       # the forearm's cross-section drawn in toward the wrist, at most this share
ARM_SMOOTH_IT = int(os.environ.get("KING3_ARM_SMOOTH", "30"))      # Taubin steps on the shoulders' and the arms' skin (the hands not)
ARMHOLE_L, ARMHOLE_R = _envf("KING3_ARMHOLE_L", 0.0967), _envf("KING3_ARMHOLE_R", 0.1047)   # H from the centre line: the robe's edge at the armhole, the viewer's left and right
ARM_DEPTH = _envf("KING3_ARM_DEPTH", 0.72)                         # round 17: the upper arm's and the shoulder's depth (front to back) about the arm's bone, as a share of what it was
RAYS_FLAT = os.environ.get("KING3_RAYS_FLAT", "1") != "0"   # round 20
COLLAR_RISE = _envf("KING3_COLLAR_RISE", 0.014)        # H (round 20)
SPEAR_BANDS = os.environ.get("KING3_SPEAR_BANDS", "1") != "0"   # round 21
COLLAR_FLAT = os.environ.get("KING3_COLLAR_FLAT", "1") != "0"   # round 21: a flat bevelled band, flush with the robe's neck edge
COLLAR_LEAN = _envf("KING3_COLLAR_LEAN", 0.016)        # H: how far the band's upper edge lies in from its lower edge (round 21)
HELMET_RIM_LIFT = _envf("KING3_RIM_LIFT", 0.004)      # H (round 20)
HELMET_RIM_STEP = _envf("KING3_RIM_STEP", 0.007)      # H (round 20; was 0.014)
# round 20 (point 3): the viewer's left shoulder's outer side moved out by row (H above the soles; the clay's outer edge
# stood 0.1556 against the sheet's 0.1608 at row 0.64), in full from 0.150 H from the centre line outward, none nearer than 0.120 H
SHOULDER_OUT_ROWS = (0.595, 0.615, 0.640, 0.660, 0.685)
SHOULDER_OUT = {-1.0: tuple(_envf("KING3_SHOULDER_OUT", 1.35) * v for v in (0.0, 0.0050, 0.0080, 0.0080, 0.0020)), 1.0: (0.0, 0.0, 0.0, 0.0, 0.0)}
SHOULDER_TOP = os.environ.get("KING3_SHOULDER_TOP", "1") != "0"   # round 18: the outline's height across each shoulder fitted to the sheet's (measure_shoulder_top.py, shoulder_top.json)
# round 18: the upper arm's inner edge, moved out from the robe, in H, by row (H above the soles): the viewer's left and right.
# MEASURED on the sheet and on the round-17 still with maps, the same way on both (the gold run next to the outer edge): at
# row 0.60 the sheet's arm begins 0.099 from the centre line on the viewer's right (ours 0.086) and 0.087 on the left (0.082);
# at row 0.58 0.099 and 0.092 (ours 0.073 and 0.069).
SHOULDER_TOP_BIAS_COLS = (0.13, 0.14, 0.15, 0.16)
# Round 19, tried and not kept: (0.0, 0.002, 0.005, 0.022) read 0.6765 / 0.6712 / 0.6251 on the clay (the outermost column 0.018 low)
# with a square corner on the shoulder; (0.0, 0.002, 0.001, 0.034) read 0.6750 / 0.6750 / 0.6296 with a spike. The column lies
# on the outline's steep fall, where the clay's outer edge stands 0.005 H inside the sheet's: the mend is the shoulder's breadth.
SHOULDER_TOP_BIAS = {"viewer_left": (0.0, 0.0, 0.0, 0.0), "viewer_right": (0.0, 0.0, 0.0, 0.0)}
ARM_INNER = os.environ.get("KING3_ARM_INNER", "1") != "0"
ARM_INNER_ROWS = (0.55, 0.565, 0.585, 0.60, 0.635)
ARM_INNER_OUT = {-1.0: (0.0, 0.006, 0.012, 0.005, 0.0), 1.0: (0.0, 0.010, 0.020, 0.013, 0.0)}
GRIP_PINKY_YAW = os.environ.get("KING3_GRIP_PINKY_YAW", "1") != "0"   # round 18: the little finger's root turns in the palm's plane toward the shaft
ARM_EDGE_X0 = 0.105                                              # H from the centre line: inside of it the edge's fit moves nothing
HERE_K3 = os.path.dirname(os.path.abspath(__file__))
ARM_STATS = {}
ARM_BONES = lambda s: [f"upperarm_{s}", f"lowerarm_{s}", f"hand_{s}"] + [f"{f}_0{i}_{s}" for f in ("index", "middle", "ring", "pinky", "thumb") for i in (1, 2, 3)]
HAND_BONES = lambda s: [f"hand_{s}"] + [f"{f}_0{i}_{s}" for f in ("index", "middle", "ring", "pinky", "thumb") for i in (1, 2, 3)]


def make_human():
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties as HOP
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.rigservice import RigService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    bm = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=False, scale=0.1)
    # A heavy, thick-set man in his fifties: the sheet's king is stout, bull-necked, broad in the face.
    for k, v in (("gender", 1.0), ("age", 0.62), ("muscle", 0.80), ("weight", 0.92), ("proportions", 0.5), ("height", 0.5),
                 ("african", 0.33), ("caucasian", 0.34), ("asian", 0.33)):
        HOP.set_value(k, v, entity_reference=bm)
    TargetService.reapply_macro_details(bm)
    td = LocationService.get_mpfb_data("targets")
    targets = [
        ("head/head-square.target.gz", HEAD_SQUARE), ("head/head-fat-incr.target.gz", 0.55), ("head/head-scale-horiz-incr.target.gz", 0.35),
        ("cheek/l-cheek-volume-incr.target.gz", 0.95), ("cheek/r-cheek-volume-incr.target.gz", 0.95),
        ("cheek/l-cheek-inner-incr.target.gz", 0.5), ("cheek/r-cheek-inner-incr.target.gz", 0.5),
        ("cheek/l-cheek-bones-incr.target.gz", 0.35), ("cheek/r-cheek-bones-incr.target.gz", 0.35),
        ("chin/chin-width-incr.target.gz", CHIN_WIDE), ("chin/chin-bones-incr.target.gz", 0.5), ("chin/chin-prominent-incr.target.gz", 0.25),
        ("neck/neck-double-incr.target.gz", 0.35), ("neck/neck-scale-horiz-incr.target.gz", 0.6), ("neck/neck-scale-depth-incr.target.gz", 0.5),
        ("eyebrows/eyebrows-trans-down.target.gz", BROW_DOWN), ("eyebrows/eyebrows-angle-down.target.gz", BROW_FROWN), ("eyebrows/eyebrows-trans-forward.target.gz", _envf("KING3_BROW_FORWARD", 0.35)),
        ("eyes/l-eye-bag-incr.target.gz", 0.4), ("eyes/r-eye-bag-incr.target.gz", 0.4),
        ("nose/nose-scale-horiz-incr.target.gz", NOSE_WIDE), ("nose/nose-volume-incr.target.gz", 0.4), ("nose/nose-width2-incr.target.gz", 0.6),
        ("mouth/mouth-angles-down.target.gz", MOUTH_DOWN), ("mouth/mouth-scale-horiz-incr.target.gz", _envf("KING3_MOUTH_WIDE", 0.25)), ("mouth/mouth-lowerlip-volume-incr.target.gz", 0.6),
        ("mouth/mouth-laugh-lines-out.target.gz", 0.5),
        ("eyes/l-eye-scale-incr.target.gz", EYE_SCALE), ("eyes/r-eye-scale-incr.target.gz", EYE_SCALE),
        ("mouth/mouth-trans-down.target.gz", MOUTH_TRANS_DOWN), ("nose/nose-trans-up.target.gz", NOSE_TRANS_UP), ("nose/nose-flaring-incr.target.gz", NOSE_FLARE), ("nose/nose-base-up.target.gz", NOSE_BASE_UP),
        ("eyes/l-eye-height2-incr.target.gz", EYE_OPEN), ("eyes/r-eye-height2-incr.target.gz", EYE_OPEN),
        ("eyes/l-eye-eyefold-down.target.gz", EYEFOLD_DOWN), ("eyes/r-eye-eyefold-down.target.gz", EYEFOLD_DOWN),
        ("eyes/l-eye-eyefold-convex.target.gz", EYEFOLD_CONVEX), ("eyes/r-eye-eyefold-convex.target.gz", EYEFOLD_CONVEX),
        ("torso/torso-scale-horiz-incr.target.gz", 0.3), ("torso/measure-shoulder-dist-incr.target.gz", 0.5),
        ("arms/l-upperarm-muscle-incr.target.gz", ARM_T[0]), ("arms/r-upperarm-muscle-incr.target.gz", ARM_T[0]),
        ("arms/l-upperarm-fat-incr.target.gz", ARM_T[1]), ("arms/r-upperarm-fat-incr.target.gz", ARM_T[1]),
        ("arms/l-lowerarm-muscle-incr.target.gz", ARM_T[2]), ("arms/r-lowerarm-muscle-incr.target.gz", ARM_T[2]),
        ("arms/l-lowerarm-fat-incr.target.gz", ARM_T[3]), ("arms/r-lowerarm-fat-incr.target.gz", ARM_T[3]),
        ("arms/l-upperarm-shoulder-muscle-incr.target.gz", ARM_T[4]), ("arms/r-upperarm-shoulder-muscle-incr.target.gz", ARM_T[4]),
        ("hands/l-hand-fingers-diameter-incr.target.gz", 1.0), ("hands/r-hand-fingers-diameter-incr.target.gz", 1.0),
        ("hands/l-hand-fingers-distance-decr.target.gz", 0.6), ("hands/r-hand-fingers-distance-decr.target.gz", 0.6),
        ("hands/l-hand-fingers-length-decr.target.gz", 0.35), ("hands/r-hand-fingers-length-decr.target.gz", 0.35),
    ]
    n = 0
    for rel, w in targets:
        p = os.path.join(td, rel)
        if os.path.exists(p):
            TargetService.load_target(bm, p, weight=w)
            n += 1
    print(f"[king3] applied {n}/{len(targets)} targets")
    rig = HumanService.add_builtin_rig(bm, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, bm)
    return bm, rig


class Body:
    """The posed MPFB figure, measured in its own units."""

    def __init__(self, basemesh, rig):
        self.ob, self.rig = basemesh, rig
        self.gname = {g.index: g.name for g in basemesh.vertex_groups}
        self.bones = set(b.name for b in rig.data.bones)
        self.dom = None

    def arrays(self):
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        ob = self.ob.evaluated_get(dg)
        me = ob.to_mesh()
        n = len(me.vertices)
        co = np.empty(n * 3, dtype=np.float64)
        me.vertices.foreach_get("co", co)
        co = co.reshape(n, 3)
        if self.dom is None or len(self.dom) != n:
            dom, hw = [], np.zeros(n)
            for i, v in enumerate(me.vertices):
                best, bw = "", 0.0
                for g in v.groups:
                    nm = self.gname[g.group]
                    if nm in self.bones:
                        if g.weight > bw:
                            bw, best = g.weight, nm
                        if nm == "head":
                            hw[i] = g.weight
                dom.append(best)
            self.dom = np.array(dom)
            self.head_w = hw
        ob.to_mesh_clear()
        return co

    def eyes_native(self):
        """MPFB's own eye helpers (masked out of the body) give the eyes' place and size."""
        mods = [m for m in self.ob.modifiers if m.type == "MASK"]
        for m in mods:
            m.show_viewport = False
        bpy.context.view_layer.update()
        dg0 = bpy.context.evaluated_depsgraph_get()
        ev0 = self.ob.evaluated_get(dg0)
        me0 = ev0.to_mesh()
        out = []
        if not hasattr(self, "_eye_idx"):
            self._eye_idx = []
            for gn in ("helper-l-eye", "helper-r-eye"):
                g = self.ob.vertex_groups.get(gn)
                self._eye_idx.append([v.index for v in me0.vertices if any(q.group == g.index and q.weight > 0.5 for q in v.groups)])
        for idx in self._eye_idx:
            pts = [me0.vertices[i].co.copy() for i in idx]
            c = sum(pts, Vector()) / len(pts)
            out.append((c, float(np.mean([(q - c).length for q in pts]))))
        ev0.to_mesh_clear()
        for m in mods:
            m.show_viewport = True
        bpy.context.view_layer.update()
        return out

    def mask(self, names):
        return np.isin(self.dom, list(names))

    def bone_pt(self, name, end="head"):
        pb = self.rig.pose.bones[name]
        return self.rig.matrix_world @ (pb.head if end == "head" else pb.tail)


def pose_and_fit(body, adj, par=None, iters=7):
    """Pose the arms, then fit the bone scales so the measured widths and heights meet the sheet's."""
    rig = body.rig
    for b in rig.data.bones:
        if b.name.startswith(("upperarm", "lowerarm", "hand_", "head", "neck", "index_", "middle_", "ring_", "pinky_", "thumb_")):
            b.inherit_scale = "NONE"
    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION"
    co0 = body.arrays()
    z_sole = co0[:, 2].min()
    if par is None:
        par = {"s_u": 1.6, "s_f": 1.45, "s_head": 1.25, "s_neck": 1.55, "neck_len": 1.3, "s_clav": 1.3, "k": 1.62, "L_u": 0.92, "elbow_x": T["elbow_x"]}
    par["s_h"] = adj["s_h"]
    log = []
    for it in range(iters):
        # reset the pose
        for pb in rig.pose.bones:
            pb.rotation_quaternion = (1, 0, 0, 0)
            pb.scale = (1, 1, 1)
            pb.location = (0, 0, 0)
        k = par["k"]
        nat = lambda f: f * H / k   # a length in H -> native units
        zn = lambda f: f * H / k + z_sole
        for s, sg in (("l", 1.0), ("r", -1.0)):
            rig.pose.bones[f"clavicle_{s}"].scale = (1, par["s_clav"], 1)
            rig.pose.bones[f"upperarm_{s}"].scale = (par["s_u"], par["L_u"], par["s_u"])
            rig.pose.bones[f"lowerarm_{s}"].scale = (par["s_f"], 1.0, par["s_f"])
            rig.pose.bones[f"hand_{s}"].scale = (par["s_h"],) * 3
            for nm in FINGER_BONES(s):         # the hand's size, and thicker across the finger (y runs along the bone)
                ft = THUMB_THICK if nm.startswith("thumb") else FINGER_THICK_SIDE[s]
                rig.pose.bones[nm].scale = (par["s_h"] * ft, par["s_h"], par["s_h"] * ft)
        rig.pose.bones["neck_01"].scale = (par["s_neck"], par["neck_len"], par["s_neck"])
        rig.pose.bones["head"].scale = (par["s_head"], par["s_head"] * HEAD_TALL, par["s_head"] * 0.84)
        bpy.context.view_layer.update()
        for s, sg in (("l", 1.0), ("r", -1.0)):   # sloping shoulders: the collar bones drop
            _rotate_pose_bone_world(rig, f"clavicle_{s}", Quaternion((0, 1, 0), math.radians(sg * CLAV_DROP_DEG)))
        fists = {}
        for s, sg in (("l", 1.0), ("r", -1.0)):
            sh = body.bone_pt(f"upperarm_{s}")
            pb = rig.pose.bones[f"upperarm_{s}"]
            L = (body.bone_pt(f"upperarm_{s}", "tail") - sh).length
            ex, ez = sg * nat(par["elbow_x"]), zn(T["elbow_z"])
            ey = sh.y + nat(0.030)                             # the elbow sits a little back of the shoulder
            if s == "l":
                L_req = math.sqrt((ex - sh.x) ** 2 + (ez - sh.z) ** 2 + (ey - sh.y) ** 2)
                L_ratio = L_req / L
            _aim_pose_bone_to_point(rig, f"upperarm_{s}", (ex, ey, ez))
            fx, fz = T["fist_l"] if s == "l" else T["fist_r"]
            fx, fz = fx + adj[f"fist_{s}"][0], fz + adj[f"fist_{s}"][1]
            el = body.bone_pt(f"lowerarm_{s}")
            Lf = (body.bone_pt(f"lowerarm_{s}", "tail") - el).length + 0.045 * par["s_h"]
            wx, wz = nat(fx), zn(fz)
            dy2 = Lf * Lf - (wx - el.x) ** 2 - (wz - el.z) ** 2
            wy = el.y - math.sqrt(max(dy2, 1e-6))
            _aim_pose_bone_to_point(rig, f"lowerarm_{s}", (wx, wy, wz))
            lo_axis = (body.bone_pt(f"lowerarm_{s}", "tail") - body.bone_pt(f"lowerarm_{s}")).normalized()
            hh = body.bone_pt(f"hand_{s}")
            _aim_pose_bone_to_point(rig, f"hand_{s}", hh + lo_axis * 0.1)
            fists[s] = (wx, wy, wz)
        co = body.arrays()
        z = co[:, 2] - z_sole
        m_sh = body.mask(["clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r"])
        xa = np.abs(co[:, 0]) * k / H
        band_sh = m_sh & (xa > 0.100) & (xa < 0.140)
        sh_top = z[band_sh].max() if band_sh.any() else z[m_sh].max()
        arm_outer = co[body.mask(["upperarm_l", "lowerarm_l"]), 0].max() * k / H
        eyes_n = body.eyes_native()
        eyes_z = (float(np.mean([c.z for c, _ in eyes_n])) - z_sole) * k / H
        # upper arm width, king's left arm, mid row between the shoulder top and the elbow
        m_ul = body.mask(["upperarm_l"])
        e_z = body.bone_pt("lowerarm_l").z - z_sole
        zmid = 0.5 * (sh_top + e_z)
        band = m_ul & (np.abs(z - zmid) < 0.012)
        ua_w = np.ptp(co[band, 0]) if band.any() else 0.1
        m_hand = body.mask(HAND_BONES("l"))
        fist_h_open = np.ptp(z[m_hand])   # open hand here; the closed fist is measured after the grip
        m_head = body.mask(["head"])
        head_w = np.ptp(co[m_head, 0])
        m_neck = body.mask(["neck_01"])
        neck_w = np.ptp(co[m_neck, 0])
        hj = body.bone_pt("head")
        front = m_head & (co[:, 1] < hj.y - 0.05 * par["s_head"]) & (np.abs(co[:, 0]) < 0.03)
        chin = z[front].min()
        sj = body.bone_pt("upperarm_l")
        meas = {"k": k, "sh_top": sh_top * k / H, "ua_w": ua_w * k / H, "head_w": head_w * k / H, "neck_w": neck_w * k / H,
                "chin": chin * k / H, "sh_joint_x": sj.x * k / H, "eyes": eyes_z, "arm_outer": arm_outer}
        log.append(dict(meas, **{p: round(v, 3) for p, v in par.items()}))
        # corrections
        par["k"] = k * T["shoulder_top"] / meas["sh_top"]
        par["s_u"] *= (T["upper_arm_w"] / meas["ua_w"]) ** 0.9
        par["s_f"] = 0.96 * par["s_u"]
        par["s_head"] *= T["head_w"] / meas["head_w"]
        cl = rig.pose.bones["clavicle_l"]
        clh, clt = body.bone_pt("clavicle_l"), body.bone_pt("clavicle_l", "tail")
        par["s_clav"] *= (nat(T["shoulder_joint_x"]) - clh.x) / max(1e-4, clt.x - clh.x)
        nk = (body.bone_pt("neck_01", "tail") - body.bone_pt("neck_01")).length
        par["neck_len"] = max(0.7, min(NECK_LEN_MAX, par["neck_len"] * max(0.5, 1.0 + (T["eyes"] - meas["eyes"]) * H / k / max(1e-4, nk))))
        par["L_u"] *= L_ratio
        par["elbow_x"] += 0.8 * (T["elbow_outer"] - meas["arm_outer"])
    for row in log:
        print("[king3 fit]", {a: (round(b, 4) if isinstance(b, float) else b) for a, b in row.items()})
    return par, z_sole, fists


FINGER_CURL = tuple(float(v) for v in os.environ.get("KING3_FINGER_CURL", "66,100,74").split(","))   # degrees at the three joints of each finger (round 13: was 62, 92, 55)
GRIP_STATS = {}
# A search that closes each finger further by its own share. Off: at shares of 1.48 to 1.56 the ring and the little finger
# knotted in the clay (seen beside the sheet, round 13), and at 1.06 to 1.24 it changed the tips by under 0.004 m.
FINGER_CLOSE = os.environ.get("KING3_FINGER_CLOSE", "0") == "1"
FINGER_SHARES = tuple(float(v) for v in os.environ.get("KING3_FINGER_SHARES", "1.06,1.12,1.18,1.24").split(","))
FINGER_TIP_FLOOR = float(os.environ.get("KING3_FINGER_TIP_FLOOR", "0.018"))   # m, native: no fingertip nearer the shaft's line than this


# Round 15 (the lead's mail of Dec 3, 2026, 12:34 MST, point 2: the fingers closed around the mace and the spear). Until now
# every finger took the same three angles and the shaft was laid through the middle of the finger joints: the fingers neither
# met the shaft nor lay round it. Now the shaft's line is laid in the hand first (R = the shaft's radius + half a finger's
# thickness from the first segments' bones, on the palm's side), and each
# finger is closed joint by joint, each joint only until its segment meets the shaft (its bone R from the shaft's line).
GRIP_WRAP = os.environ.get("KING3_GRIP_WRAP", "1") == "1"
GRIP_T1 = _envf("KING3_GRIP_T1", 65.0)
GRIP_FOOT = _envf("KING3_GRIP_FOOT", 0.6)
GRIP_PRESS = _envf("KING3_GRIP_PRESS", 0.5)
GRIP_SPREAD = _envf("KING3_GRIP_SPREAD", 32.0)                  # degrees a finger's joint may differ from the middle finger's
GRIP_OWN = os.environ.get("KING3_GRIP_OWN", "1") != "0"         # round 16: index, ring and little finger each closed by its own joints
GRIP_MAX = tuple(float(v) for v in os.environ.get("KING3_GRIP_MAX", "100,112,88").split(","))   # degrees, the most each joint closes


def grip(body, side, shaft_dir, shaft_r=0.015):
    """Roll the hand so the knuckle line lies along the shaft, then close the fingers. Returns the grip's centre."""
    rig = body.rig
    lo = (body.bone_pt(f"lowerarm_{side}", "tail") - body.bone_pt(f"lowerarm_{side}")).normalized()
    across = (body.bone_pt(f"index_01_{side}") - body.bone_pt(f"pinky_01_{side}"))
    a = (across - lo * across.dot(lo)).normalized()
    b = (shaft_dir - lo * shaft_dir.dot(lo)).normalized()
    ang = math.atan2(a.cross(b).dot(lo), a.dot(b))
    _rotate_pose_bone_world(rig, f"hand_{side}", Quaternion(lo, ang))
    bpy.context.view_layer.update()
    across = (body.bone_pt(f"index_01_{side}") - body.bone_pt(f"pinky_01_{side}")).normalized()
    hand_dir = (body.bone_pt(f"middle_01_{side}") - body.bone_pt(f"hand_{side}")).normalized()
    # palm side: the thumb's root lies on the palm side of the knuckle plane
    n = across.cross(hand_dir).normalized()
    th = body.bone_pt(f"thumb_02_{side}") - body.bone_pt(f"hand_{side}")
    if n.dot(th) < 0:
        n = -n
    palm_c = body.bone_pt(f"middle_01_{side}") + n * 0.035 - hand_dir * 0.02

    def curl(bname, deg, axis):
        pb = rig.pose.bones[bname]
        q0 = pb.rotation_quaternion.copy()
        best, bq = 1e9, None
        for sgn in (1.0, -1.0):
            pb.rotation_quaternion = q0.copy()
            bpy.context.view_layer.update()
            _rotate_pose_bone_world(rig, bname, Quaternion(axis, math.radians(sgn * deg)))
            d = ((rig.matrix_world @ pb.tail) - palm_c).length
            if d < best:
                best, bq = d, pb.rotation_quaternion.copy()
        pb.rotation_quaternion = bq
        bpy.context.view_layer.update()

    q_open = {f"{f}_0{i}_{side}": rig.pose.bones[f"{f}_0{i}_{side}"].rotation_quaternion.copy()
              for f in ("index", "middle", "ring", "pinky") for i in (1, 2, 3)}

    def close_finger(f, k):
        for i in (1, 2, 3):
            rig.pose.bones[f"{f}_0{i}_{side}"].rotation_quaternion = q_open[f"{f}_0{i}_{side}"].copy()
        bpy.context.view_layer.update()
        for i, deg in enumerate(FINGER_CURL, start=1):
            curl(f"{f}_0{i}_{side}", min(deg * k, 118.0), across)

    sd = shaft_dir.normalized()
    FOUR = ("index", "middle", "ring", "pinky")

    def seg_off(bname, a0, lo_t=0.15):
        """The least distance of a bone's segment from the line through a0 along the shaft."""
        pb = rig.pose.bones[bname]
        h_, t_ = rig.matrix_world @ pb.head, rig.matrix_world @ pb.tail
        best = 1e9
        for u in np.linspace(lo_t, 1.0, 7):
            q = h_.lerp(t_, float(u)) - a0
            best = min(best, (q - sd * q.dot(sd)).length)
        return best

    for f in FOUR:
        close_finger(f, 1.0)
    wrap = None
    if GRIP_WRAP:
        # the closing as it was, measured against its own line (through the middle of the finger joints)
        pts0 = [body.bone_pt(f"{f}_0{i}_{side}") for f in FOUR for i in (1, 2, 3)] + [body.bone_pt(f"{f}_03_{side}", "tail") for f in FOUR]
        c_old = sum(pts0, Vector()) / len(pts0)
        before = {f: [round(seg_off(f"{f}_0{i}_{side}", c_old), 4) for i in (1, 2, 3)] for f in FOUR}
        for f in FOUR:
            for i in (1, 2, 3):
                rig.pose.bones[f"{f}_0{i}_{side}"].rotation_quaternion = q_open[f"{f}_0{i}_{side}"].copy()
        # half a finger's thickness: the median distance of the middle finger's second segment's vertices from its bone, open hand
        co_o = body.arrays()
        a_, b_ = body.bone_pt(f"middle_02_{side}"), body.bone_pt(f"middle_02_{side}", "tail")
        ax_ = (b_ - a_).normalized()
        m_ = body.mask([f"middle_02_{side}"])
        rel_ = co_o[m_] - np.array(a_)
        al_ = rel_ @ np.array(ax_)
        hf = float(np.median(np.linalg.norm(rel_ - al_[:, None] * np.array(ax_)[None, :], axis=1))) if m_.any() else 0.02
        # R: how near a finger's bone comes to the shaft's line. With the whole half thickness the fingers, which are as thick
        # as their segments are long, went only 137 degrees round and stood open (seen in the clay beside the sheet); the
        # finger's flesh is pressed by GRIP_PRESS of its half thickness, as a closed fist's is.
        R = shaft_r + GRIP_PRESS * hf
        k_mid = body.bone_pt(f"middle_01_{side}")
        # the shaft's line: where a first segment closed by GRIP_T1 degrees touches it at GRIP_FOOT of its length (the fingers
        # are as thick as their segments are long; a line set further off lets the first segment pass it by its end only,
        # and the next segments then start inside the shaft)
        L1 = (body.bone_pt(f"middle_01_{side}", "tail") - body.bone_pt(f"middle_01_{side}")).length
        th1 = math.radians(GRIP_T1)
        a0 = k_mid + (hand_dir * math.cos(th1) + n * math.sin(th1)) * (GRIP_FOOT * L1) + (n * math.cos(th1) - hand_dir * math.sin(th1)) * R
        seg_len = {f: [round((body.bone_pt(f"{f}_0{i}_{side}", "tail") - body.bone_pt(f"{f}_0{i}_{side}")).length, 4) for i in (1, 2, 3)] for f in FOUR}

        ax_of = {}                                # round 18: a finger's own axis of closing (the others close about the knuckles' row)
        yaw = {}                                  # round 18: a turn of a finger's root in the palm's plane (about the palm's normal), degrees

        def set_curl(bname, deg, sgn):
            pb = rig.pose.bones[bname]
            pb.rotation_quaternion = q_open[bname].copy()
            bpy.context.view_layer.update()
            if yaw.get(bname):
                _rotate_pose_bone_world(rig, bname, Quaternion(n, math.radians(yaw[bname])))
                bpy.context.view_layer.update()
            if deg > 0.0:
                _rotate_pose_bone_world(rig, bname, Quaternion(ax_of.get(bname, across), math.radians(sgn * deg)))
                bpy.context.view_layer.update()

        # the middle finger is closed joint by joint until each segment meets the shaft; the other three take its angles, so
        # that the four lie one beside the other as the sheet's do
        angles, offs = {}, {}
        for f in ("middle", "index", "ring", "pinky"):
            b1 = f"{f}_01_{side}"
            d_s = {}
            for sgn in (1.0, -1.0):
                set_curl(b1, 60.0, sgn)
                d_s[sgn] = ((rig.matrix_world @ rig.pose.bones[b1].tail) - palm_c).length
            sgn = 1.0 if d_s[1.0] < d_s[-1.0] else -1.0
            set_curl(b1, 0.0, sgn)
            angles[f], offs[f] = [], []
            for i in (1, 2, 3):
                bn = f"{f}_0{i}_{side}"
                lo_t = 0.45 if i == 1 else 0.6           # the first segment's root lies in the palm; the next ones start at the shaft already
                if f != "middle" and not GRIP_OWN:
                    set_curl(bn, angles["middle"][i - 1], sgn)
                    angles[f].append(angles["middle"][i - 1])
                    offs[f].append(round(seg_off(bn, a0, lo_t), 4))
                    continue
                if f != "middle":
                    # round 16: the shaft runs oblique to the row of knuckles, so the other three fingers are closed each by
                    # its own joints: within GRIP_SPREAD of the middle finger's, to the angle at which the segment lies nearest to R from the shaft's line
                    m_ = angles["middle"][i - 1]
                    scan = [(float(d_), seg_off(bn, a0, lo_t)) for d_ in np.arange(max(0.0, m_ - GRIP_SPREAD), min(GRIP_MAX[i - 1], m_ + GRIP_SPREAD) + 0.1, 2.0) if (set_curl(bn, float(d_), sgn) or True)]
                    # inside R counts three times (a finger in the shaft is worse than one off it); a little for leaving the middle's angle
                    got = min(scan, key=lambda q: (q[1] - R if q[1] >= R else 3.0 * (R - q[1])) + 0.00004 * abs(q[0] - m_))[0]
                    set_curl(bn, got, sgn)
                    angles[f].append(round(got, 1))
                    offs[f].append(round(seg_off(bn, a0, lo_t), 4))
                    continue
                got, prev = None, 0.0
                for deg in np.arange(0.0, GRIP_MAX[i - 1] + 0.1, 4.0):
                    set_curl(bn, float(deg), sgn)
                    if seg_off(bn, a0, lo_t) <= R:
                        got = float(deg)
                        break
                    prev = float(deg)
                if got is None:
                    got = GRIP_MAX[i - 1]
                elif got > 0.0:
                    lo_d, hi_d = prev, got
                    for _ in range(4):
                        mid = 0.5 * (lo_d + hi_d)
                        set_curl(bn, mid, sgn)
                        if seg_off(bn, a0, lo_t) <= R:
                            hi_d = mid
                        else:
                            lo_d = mid
                    got = lo_d
                set_curl(bn, got, sgn)
                angles[f].append(round(got, 1))
                offs[f].append(round(seg_off(bn, a0, lo_t), 4))
            if f != "middle" and GRIP_OWN:
                # kept only where it brings the fingertip nearer to R from the shaft's line than the middle finger's angles do
                b3 = f"{f}_03_{side}"
                d_own = abs(seg_off(b3, a0, 0.98) - R)
                for i in (1, 2, 3):
                    set_curl(f"{f}_0{i}_{side}", angles["middle"][i - 1], sgn)
                d_mid = abs(seg_off(b3, a0, 0.98) - R)
                if d_mid <= d_own:
                    angles[f] = list(angles["middle"])
                    offs[f] = [round(seg_off(f"{f}_0{i}_{side}", a0, 0.45 if i == 1 else 0.6), 4) for i in (1, 2, 3)]
                else:
                    for i in (1, 2, 3):
                        set_curl(f"{f}_0{i}_{side}", angles[f][i - 1], sgn)
                if f == "pinky" and GRIP_PINKY_FIST and abs(seg_off(b3, a0, 0.98) - R) > 0.5 * R:
                    # the shaft runs along this finger, so that its joints do not bring it round: it closes as the ring finger
                    # does, into the fist (round 17)
                    angles[f] = [max(angles["ring"][i - 1], angles["middle"][i - 1]) for i in (1, 2, 3)]
                    for i in (1, 2, 3):
                        set_curl(f"{f}_0{i}_{side}", angles[f][i - 1], sgn)
                    offs[f] = [round(seg_off(f"{f}_0{i}_{side}", a0, 0.45 if i == 1 else 0.6), 4) for i in (1, 2, 3)]
                if f == "pinky" and GRIP_PINKY_YAW and abs(seg_off(b3, a0, 0.98) - R) > 0.35 * R:
                    # round 18: the shaft runs oblique to the knuckles' row, away from the little finger: its root turns in the
                    # palm's plane toward the shaft (at most 32 degrees either way), then its three joints close again, each
                    # to the angle at which its segment lies nearest to R from the shaft's line
                    def _tip():
                        # the tip's distance from R off the shaft's line, and how far the finger runs along the shaft (a finger
                        # that lies along the shaft is not round it: over 0.012 m from root to tip along the line counts in full)
                        d_ = seg_off(b3, a0, 0.98)
                        al_ = abs(((rig.matrix_world @ rig.pose.bones[b3].tail) - (rig.matrix_world @ rig.pose.bones[b1].head)).dot(sd))
                        return (d_ - R if d_ >= R else 3.0 * (R - d_)) + max(0.0, al_ - 0.012)
                    best_ = (_tip(), 0.0, list(angles[f]), 0)
                    sd_ax = (sd if sd.dot(across) >= 0.0 else -sd).normalized()
                    for y_, own_ in [(y, o) for o in (0, 1, -1) for y in range(-32, 33, 8)]:
                        if y_ == 0 and not own_:
                            continue
                        yaw[b1] = float(y_)
                        for i in (1, 2, 3):          # own_: the finger closes about the shaft's own line (in either sense), so that it winds round it
                            if own_:
                                ax_of[f"{f}_0{i}_{side}"] = sd_ax * float(own_)
                            else:
                                ax_of.pop(f"{f}_0{i}_{side}", None)
                        ang_ = []
                        for i in (1, 2, 3):
                            bn = f"{f}_0{i}_{side}"
                            lo_t = 0.45 if i == 1 else 0.6
                            scan = [(float(d_), seg_off(bn, a0, lo_t)) for d_ in np.arange(20.0, GRIP_MAX[i - 1] + 0.1, 6.0) if (set_curl(bn, float(d_), sgn) or True)]
                            got = min(scan, key=lambda q: (q[1] - R if q[1] >= R else 3.0 * (R - q[1])))[0]
                            set_curl(bn, got, sgn); ang_.append(round(got, 1))
                        t_ = _tip() + 0.0001 * abs(y_)
                        if t_ < best_[0]:
                            best_ = (t_, float(y_), ang_, own_)
                    yaw[b1] = best_[1]; angles[f] = best_[2]
                    for i in (1, 2, 3):
                        if best_[3]:
                            ax_of[f"{f}_0{i}_{side}"] = sd_ax * float(best_[3])
                        else:
                            ax_of.pop(f"{f}_0{i}_{side}", None)
                    GRIP_STATS[side + "_pinky_closes_about_shaft_line"] = best_[3]
                    for i in (1, 2, 3):
                        set_curl(f"{f}_0{i}_{side}", angles[f][i - 1], sgn)
                    offs[f] = [round(seg_off(f"{f}_0{i}_{side}", a0, 0.45 if i == 1 else 0.6), 4) for i in (1, 2, 3)]
                    GRIP_STATS[side + "_pinky_root_turn_deg"] = best_[1]
        wrap = {"half_finger_m": round(hf, 4), "shaft_radius_m": round(shaft_r, 4), "R_m": round(R, 4), "joint_angles_deg": angles,
                "segments_from_shaft_line_m": offs, "segments_from_shaft_line_before_m": before, "segment_lengths_m": seg_len, "axis": a0}
    for i, deg in enumerate((38.0, 30.0, 48.0), start=1):
        pb = rig.pose.bones[f"thumb_0{i}_{side}"]
        t_dir = ((rig.matrix_world @ pb.tail) - (rig.matrix_world @ pb.head)).normalized()
        ax = t_dir.cross((palm_c - (rig.matrix_world @ pb.head)).normalized())
        ax = ax.normalized() if ax.length > 1e-4 else hand_dir
        q_free = pb.rotation_quaternion.copy()
        curl(f"thumb_0{i}_{side}", deg, ax)
        if wrap is not None:        # the thumb stops where it meets the shaft
            bn = f"thumb_0{i}_{side}"
            q_full = pb.rotation_quaternion.copy()
            for u in (1.0, 0.8, 0.6, 0.4, 0.2, 0.0):
                pb.rotation_quaternion = q_free.slerp(q_full, u)
                bpy.context.view_layer.update()
                if seg_off(bn, wrap["axis"], 0.3) >= shaft_r + 0.8 * wrap["half_finger_m"]:
                    break
            wrap.setdefault("thumb_share", []).append(u)
    pts = []
    for f in ("index", "middle", "ring", "pinky"):
        for i in (1, 2, 3):
            pts.append(body.bone_pt(f"{f}_0{i}_{side}"))
        pts.append(body.bone_pt(f"{f}_03_{side}", "tail"))
    c = Vector((0, 0, 0))
    for p in pts:
        c += p
    c = c / len(pts)
    if wrap is not None:            # the grip's centre is the point of the shaft's line beside the middle of the finger joints
        a0 = wrap.pop("axis")
        c = a0 + sd * (c - a0).dot(sd)
        GRIP_STATS[side + "_wrap"] = wrap
        print(f"[king3] grip {side}, fingers laid round the shaft:", wrap)
    # how far the fingers close: each fingertip's distance from the line of the shaft through the grip's centre, and from the palm

    def tip_off(f):
        t = body.bone_pt(f"{f}_03_{side}", "tail")
        return ((t - c) - sd * (t - c).dot(sd)).length

    # Round 13: with one curl for all four, the ring and the little finger stood off the shaft (their tips 0.040 to 0.056 m
    # from its line, the index and middle 0.018 to 0.027 m). Each finger is now closed further, joint by joint in one share,
    # until its tip lies as near the shaft's line as the nearer of index and middle does (never through the shaft).
    open_before = {f: round(tip_off(f), 4) for f in ("index", "middle", "ring", "pinky")}
    aim = max(FINGER_TIP_FLOOR, min(open_before["index"], open_before["middle"]))
    shares = {}
    if FINGER_CLOSE:
        for f in ("index", "middle", "ring", "pinky"):
            best_k, best_d = 1.0, abs(open_before[f] - aim)
            for k in FINGER_SHARES:
                close_finger(f, k)
                d = abs(tip_off(f) - aim)
                if d < best_d - 1e-5:
                    best_k, best_d = k, d
            close_finger(f, best_k)
            shares[f] = best_k
    GRIP_STATS[side + "_before"] = {"tips_from_shaft_line_m": [open_before[f] for f in ("index", "middle", "ring", "pinky")], "aim_m": round(aim, 4), "curl_share": shares}
    tips = [body.bone_pt(f"{f}_03_{side}", "tail") for f in ("index", "middle", "ring", "pinky")]
    GRIP_STATS[side] = {"tips_from_shaft_line_m": [round(((t - c) - sd * (t - c).dot(sd)).length, 4) for t in tips],
                        "tips_from_palm_m": [round((t - palm_c).length, 4) for t in tips]}
    print(f"[king3] fingers' closing {side}:", GRIP_STATS[side + "_before"], "->", GRIP_STATS[side])
    return c


def _append_ribbed_ball(bm, c, r, axis, ribs=8, rib_h=0.06, rib_half=0.08, u_segs=48, v_segs=14, squash=0.96):
    """A ball round `axis` with `ribs` ridges from pole to pole (they fade at the poles). One closed shape, normals outward."""
    ax = axis.normalized()
    e1 = ax.orthogonal().normalized()
    e2 = ax.cross(e1)
    rows = []
    for j in range(1, v_segs):
        ph = math.pi * j / v_segs
        row = []
        for i in range(u_segs):
            th = 2.0 * math.pi * i / u_segs
            q = (th * ribs / (2.0 * math.pi)) % 1.0
            dd = min(q, 1.0 - q) * 2.0 * math.pi / ribs
            t = max(0.0, 1.0 - dd / rib_half)
            rr = r * (1.0 + rib_h * t * t * (3.0 - 2.0 * t) * math.sqrt(math.sin(ph)))
            row.append(bm.verts.new(c + ax * (rr * squash * math.cos(ph)) + (e1 * math.cos(th) + e2 * math.sin(th)) * (rr * math.sin(ph))))
        rows.append(row)
    top, bot = bm.verts.new(c + ax * r * squash), bm.verts.new(c - ax * r * squash)
    for i in range(u_segs):
        i2 = (i + 1) % u_segs
        bm.faces.new((top, rows[0][i], rows[0][i2]))
        bm.faces.new((bot, rows[-1][i2], rows[-1][i]))
        for j in range(len(rows) - 1):
            bm.faces.new((rows[j][i], rows[j + 1][i], rows[j + 1][i2], rows[j][i2]))


def set_part(bm, faces, part):
    lay = bm.faces.layers.int.get("part") or bm.faces.layers.int.new("part")
    for f in faces:
        f[lay] = part


def new_faces_since(bm, n0):
    """The faces made since `n0 = faces_now(bm)`. Not by their place in the list: after a delete bmesh gives a new face
    the place of a deleted one, and a count would name the wrong faces (one eye's ball was marked skin so, MEASURED)."""
    return [f for f in bm.faces if f not in n0]


def faces_now(bm):
    return set(bm.faces)


def smooth_profile(prof, z):
    zs = [p[0] for p in prof]
    vs = [p[1] for p in prof]
    return float(np.interp(z, zs, vs))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    basemesh, rig = make_human()
    body = Body(basemesh, rig)
    adj = {"fist_l": [0.0, 0.0], "fist_r": [0.0, 0.0], "s_h": 2.1}
    par = None
    sp_dir0 = Vector(((T["spear_tip"][0] - T["spear_end"][0]) * H, 0.0, (T["spear_tip"][1] - T["spear_end"][1]) * H)).normalized()
    for ps in range(3):
        par, z_sole, fist_targets = pose_and_fit(body, adj, par, iters=7 if ps == 0 else 3)
        k = par["k"]

        def to_final(p):  # native -> metres, soles at 0
            return Vector((p[0] * k, p[1] * k, (p[2] - z_sole) * k))

        g_r0 = to_final(Vector(fist_targets["r"]))
        mace_top0 = Vector((T["mace_ball_x"] * H, g_r0.y + 0.05 * H, (T["mace_ball_top"] - 0.5 * T["mace_ball_d"]) * H))
        mc_dir0 = (mace_top0 - g_r0).normalized()
        gl = to_final(grip(body, "l", sp_dir0, 0.5 * T["spear_shaft_d"] * H / k))
        gr = to_final(grip(body, "r", mc_dir0, 0.5 * T["mace_shaft_d"] * H / k))
        co_p = body.arrays()
        hs = []
        for s in ("l", "r"):
            m = body.mask(HAND_BONES(s))
            xs, zs = co_p[m, 0] * k / H, (co_p[m, 2] - z_sole) * k / H
            cx, cz, fh = 0.5 * (xs.min() + xs.max()), 0.5 * (zs.min() + zs.max()), zs.max() - zs.min()
            tx, tz = T[f"fist_{s}"]
            print(f"[king3 pass {ps}] fist {s}: centre ({cx:.4f}, {cz:.4f}) target ({tx:.4f}, {tz:.4f}) height {fh:.4f} width {xs.max() - xs.min():.4f}")
            g = (gl if s == "l" else gr) / H
            if s == "l":
                (x0, z0), (x1, z1) = T["spear_end"], T["spear_tip"]
            else:
                (x0, z0), (x1, z1) = (S["mace_lower_end_x_off(by eye)"], T["mace_end_z"]), (T["mace_ball_x"], T["mace_ball_top"] - 0.5 * T["mace_ball_d"])
            x_line = x0 + (g.z - z0) / (z1 - z0) * (x1 - x0)
            print(f"[king3 pass {ps}] grip {s}: x {g.x:.4f}, the sheet's shaft line there {x_line:.4f}")
            if ps < 2:
                adj[f"fist_{s}"][0] += x_line - g.x
                adj[f"fist_{s}"][1] += tz - cz
            hs.append(fh)
        if ps < 2:
            adj["s_h"] *= T["fist_h"] / (0.5 * (hs[0] + hs[1]))
    print("[king3] adj", adj)
    # the fingers' thickness, measured on the closed hands: twice the 90th percentile of the distance of the middle
    # finger's second segment's vertices from its bone
    finger_thick = {}
    co_f = body.arrays()
    for s, nm in (("l", "viewer_right"), ("r", "viewer_left")):
        a, b = body.bone_pt(f"middle_02_{s}"), body.bone_pt(f"middle_02_{s}", "tail")
        ax = (b - a).normalized()
        m = body.mask([f"middle_02_{s}"])
        rel = co_f[m] - np.array(a)
        along = rel @ np.array(ax)
        dist = np.linalg.norm(rel - along[:, None] * np.array(ax)[None, :], axis=1)
        finger_thick[nm] = round(float(2.0 * np.percentile(dist, 90) * k / H), 4) if m.any() else None
    print("[king3] finger thickness (H)", finger_thick)

    # ---- what the hands hold: lines through the grips, from the sheet's ends
    # spear (king's left hand): from the butt in front of the toes to the tip beside the head

    # eye balls: MPFB's own eye helpers give their place and size (they are masked out of the body)
    eye_balls = [(to_final(c), r * k) for c, r in body.eyes_native()]
    co = body.arrays()
    dom = body.dom
    # ---- the body's mesh, in metres
    dg = bpy.context.evaluated_depsgraph_get()
    ev = basemesh.evaluated_get(dg)
    me = ev.to_mesh()
    bm = bmesh.new()
    bm.from_mesh(me)
    ev.to_mesh_clear()
    bm.verts.ensure_lookup_table()
    for v in bm.verts:
        v.co = to_final(v.co)
    part = bm.faces.layers.int.new("part")
    bid = bm.verts.layers.int.new("bid")      # which bone moves a body vertex most (for the table's measures)
    BID = {"head": 1, "neck_01": 2, "upperarm_l": 3, "upperarm_r": 4, "lowerarm_l": 5, "lowerarm_r": 6}
    for nm in HAND_BONES("l"):
        BID[nm] = 7
    for nm in HAND_BONES("r"):
        BID[nm] = 8
    for v in bm.verts:
        v[bid] = BID.get(dom[v.index], 0)
    # The sheet's shoulder (measured by code: outer edge 0.1595 H from the centre line 0.02 H below the shoulder's top,
    # 0.186 H at the middle of the upper arm, 0.187 H at the elbow): a sloping shoulder over an upper arm that is
    # widest at its middle. MPFB's arm, scaled as one, is as wide at the deltoid as at the middle; so the deltoid's
    # outer bulge is drawn in and the middle of the upper arm is drawn out, by smooth falloffs, sideways only.
    lower = set(ARM_BONES("l")[1:] + ARM_BONES("r")[1:])
    for v in bm.verts:
        if dom[v.index] in lower:
            continue
        xa, zf = abs(v.co.x) / H, v.co.z / H
        if xa < SHOULDER_SCULPT["x0"] or zf < 0.46 or zf > 0.76:
            continue
        w = (xa - SHOULDER_SCULPT["x0"]) / (SHOULDER_SCULPT["x1"] - SHOULDER_SCULPT["x0"])
        w = 1.0 if w >= 1.0 else w * w * (3.0 - 2.0 * w)
        # the middle of the upper arm, outward
        d = SHOULDER_SCULPT["out"] * math.exp(-((zf - SHOULDER_SCULPT["out_z"]) / SHOULDER_SCULPT["out_s"]) ** 2)
        v.co.x += math.copysign(w * d * H, v.co.x)
        # the deltoid's outer bulge below the shoulder's top, inward: the sheet's outline runs straight from the top to the middle
        w2 = (xa - SHOULDER_SCULPT["in_x0"]) / (SHOULDER_SCULPT["in_x1"] - SHOULDER_SCULPT["in_x0"])
        w2 = 0.0 if w2 <= 0.0 else (1.0 if w2 >= 1.0 else w2 * w2 * (3.0 - 2.0 * w2))
        d2 = SHOULDER_SCULPT["in"] * math.exp(-((zf - SHOULDER_SCULPT["in_z"]) / SHOULDER_SCULPT["in_s"]) ** 2)
        v.co.x -= math.copysign(w2 * d2 * H, v.co.x)
    def _arm_profile():
        out = {}
        for sd_ in ("l", "r"):
            for bn in (f"upperarm_{sd_}", f"lowerarm_{sd_}"):
                a_, b_ = np.array(to_final(body.bone_pt(bn))), np.array(to_final(body.bone_pt(bn, "tail")))
                ax_ = (b_ - a_) / np.linalg.norm(b_ - a_)
                P_ = np.array([v.co[:] for v in bm.verts if dom[v.index] == bn])
                t_ = (P_ - a_) @ ax_ / np.linalg.norm(b_ - a_)
                r_ = np.linalg.norm((P_ - a_) - ((P_ - a_) @ ax_)[:, None] * ax_[None, :], axis=1)
                out[bn] = [round(float(np.median(r_[(t_ >= lo_) & (t_ < lo_ + 0.2)])) / H, 4) if ((t_ >= lo_) & (t_ < lo_ + 0.2)).any() else None for lo_ in (0.0, 0.2, 0.4, 0.6, 0.8)]
        return out
    ARM_STATS["radius_H_along_bone_fifths_before_form"] = _arm_profile()
    if ARM_FORM:
        # the forearm drawn in toward the wrist, about its bone: nothing at the elbow, the most at 0.8 of its length, and
        # back to two thirds of it at the wrist, where the fist begins
        for sd_ in ("l", "r"):
            bn = f"lowerarm_{sd_}"
            a_, b_ = to_final(body.bone_pt(bn)), to_final(body.bone_pt(bn, "tail"))
            L_ = (b_ - a_).length
            ax_ = (b_ - a_) / L_
            for v in bm.verts:
                if dom[v.index] != bn:
                    continue
                t_ = (v.co - a_).dot(ax_) / L_
                if t_ <= 0.15:
                    continue
                u_ = min(1.0, (t_ - 0.15) / 0.65)
                f_ = ARM_TAPER * u_ * u_ * (3.0 - 2.0 * u_) * (1.0 - 0.35 * max(0.0, min(1.0, (t_ - 0.8) / 0.2)))
                foot_ = a_ + ax_ * (v.co - a_).dot(ax_)
                v.co = foot_ + (v.co - foot_) * (1.0 - f_)
        # Taubin's smoothing (no shrinking) of the shoulders' and the arms' skin: the notch under the shoulder's cap and
        # the fold's lumps at the elbow go; the rim to the chest, the neck and the hands stays where it is
        soft = {f"{b_}_{s_}" for b_ in ("clavicle", "upperarm", "lowerarm") for s_ in ("l", "r")}
        sel = [v for v in bm.verts if dom[v.index] in soft]
        idx = {v.index: i for i, v in enumerate(sel)}
        free = np.array([all(e.other_vert(v).index in idx for e in v.link_edges) for v in sel])
        nb = [[idx[e.other_vert(v).index] for e in v.link_edges if e.other_vert(v).index in idx] for v in sel]
        P_ = np.array([v.co[:] for v in sel], np.float64)
        rows = np.concatenate([np.full(len(n_), i) for i, n_ in enumerate(nb)]); cols = np.concatenate([np.array(n_, np.int64) for n_ in nb])
        deg_ = np.maximum(1, np.bincount(rows, minlength=len(sel)))[:, None]
        P0_ = P_.copy()
        for _ in range(ARM_SMOOTH_IT):
            for lam in (0.5, -0.53):
                avg = np.zeros_like(P_); np.add.at(avg, rows, P_[cols]); avg /= deg_
                P_ = np.where(free[:, None], P_ + lam * (avg - P_), P_)
        for v, p_ in zip(sel, P_):
            v.co = Vector(p_)
        ARM_STATS["smoothed_vertices"] = int(free.sum()); ARM_STATS["smoothing_moved_m_median_max"] = [round(float(np.median(np.linalg.norm(P_ - P0_, axis=1))), 4), round(float(np.linalg.norm(P_ - P0_, axis=1).max()), 4)]
    if ARM_FORM and os.path.exists(os.path.join(HERE_K3, "arm_outline.json")):
        # The arm's outer edge, row by row, brought to the sheet's (measure_arm_outline.py: the sheet's edge runs straight
        # from 0.155 H at the shoulder to 0.187 H at the elbow; ours stood out 0.011 H at the middle of the upper arm
        # and read swollen). Each vertex of the shoulders' and the arms' skin is moved sideways by the row's difference,
        # in full at the edge and by nothing at ARM_EDGE_X0 from the centre line.
        sh_ = json.load(open(os.path.join(HERE_K3, "arm_outline.json")))["sheet"]["outer_edge_from_centre_H(viewer_left, viewer_right)"]
        rows_ = sorted(float(k_) for k_ in sh_)
        tgt_ = np.array([0.5 * (sh_["%.2f" % r_][0] + sh_["%.2f" % r_][1]) for r_ in rows_])
        tgt_side = {-1.0: np.array([sh_["%.2f" % r_][0] for r_ in rows_]), 1.0: np.array([sh_["%.2f" % r_][1] for r_ in rows_])}   # round 17: each side to its own edge
        soft = {f"{b_}_{s_}" for b_ in ("clavicle", "upperarm", "lowerarm") for s_ in ("l", "r")}
        sel = [v for v in bm.verts if dom[v.index] in soft]
        ARM_STATS["outer_edge_H"] = {"rows": rows_, "sheet": tgt_.round(4).tolist()}
        def _depth():
            out_ = {}
            for sg_, nm_ in ((-1.0, "viewer_left"), (1.0, "viewer_right")):
                out_[nm_] = []
                for r_ in (0.64, 0.62, 0.60, 0.58, 0.56):
                    m_ = [v.co.y for v in sel if abs(v.co.z / H - r_) < 0.008 and sg_ * v.co.x / H > 0.11]
                    out_[nm_].append(round((max(m_) - min(m_)) / H, 4) if m_ else None)
            return out_
        ARM_STATS["depth_H(rows 0.64 to 0.56, outside 0.11 H)"] = {"before": _depth()}
        if ARM_DEPTH != 1.0:
            for sd_, sg_ in (("l", 1.0), ("r", -1.0)):
                a_, b_ = to_final(body.bone_pt(f"upperarm_{sd_}")), to_final(body.bone_pt(f"upperarm_{sd_}", "tail"))
                for v in sel:
                    if v.co.x * a_.x <= 0.0:
                        continue
                    zf = v.co.z / H
                    wz = min(1.0, max(0.0, (zf - 0.515) / 0.05)) * min(1.0, max(0.0, (0.70 - zf) / 0.03))
                    wx = min(1.0, max(0.0, (abs(v.co.x) / H - 0.095) / 0.035))
                    w_ = wz * wz * (3.0 - 2.0 * wz) * wx * wx * (3.0 - 2.0 * wx)
                    if w_ <= 0.0:
                        continue
                    u_ = min(1.0, max(0.0, (a_.z - v.co.z) / max(1e-6, a_.z - b_.z)))
                    yc = a_.y + (b_.y - a_.y) * u_
                    v.co.y = yc + (v.co.y - yc) * (1.0 - (1.0 - ARM_DEPTH) * w_)
            ARM_STATS["depth_H(rows 0.64 to 0.56, outside 0.11 H)"]["after"] = _depth(); ARM_STATS["depth_share"] = ARM_DEPTH
        for it_ in range(2):
          for sg_ in (-1.0, 1.0):
            tgt_ = tgt_side[sg_]
            on_ = [v for v in sel if sg_ * v.co.x > 0.0]
            xs_ = np.array([abs(v.co.x) for v in on_]) / H; zs_ = np.array([v.co.z for v in on_]) / H
            cur_ = np.array([xs_[np.abs(zs_ - r_) < 0.008].max() if (np.abs(zs_ - r_) < 0.008).any() else t_ for r_, t_ in zip(rows_, tgt_)])
            if it_ == 0:
                ARM_STATS["outer_edge_H"]["before_" + ("viewer_right" if sg_ > 0 else "viewer_left")] = cur_.round(4).tolist()
            dz_ = np.concatenate([[rows_[0] - 0.03], rows_, [rows_[-1] + 0.025]]); dd_ = np.concatenate([[0.0], tgt_ - cur_, [0.0]]); cc_ = np.concatenate([[cur_[0]], cur_, [cur_[-1]]])
            for v in on_:
                zf = v.co.z / H
                if zf <= dz_[0] or zf >= dz_[-1]:
                    continue
                d_ = float(np.interp(zf, dz_, dd_)); c_ = float(np.interp(zf, dz_, cc_))
                w_ = (abs(v.co.x) / H - ARM_EDGE_X0) / max(1e-6, c_ - ARM_EDGE_X0)
                w_ = 0.0 if w_ <= 0.0 else (1.0 if w_ >= 1.0 else w_ * w_ * (3.0 - 2.0 * w_))
                v.co.x += sg_ * w_ * d_ * H
        if ARM_INNER:
            # round 18: the upper arm's inner side is moved out from the robe (a full move at 0.095 H from the centre line and
            # nearer, none at 0.135 H and farther; none nearer than 0.065 H, where the chest lies)
            arm_only = [v for v in bm.verts if dom[v.index] in {f"{b_}_{s_}" for b_ in ("upperarm", "lowerarm") for s_ in ("l", "r")}]
            moved_ = {-1.0: 0.0, 1.0: 0.0}
            for v in arm_only:
                sg_ = 1.0 if v.co.x > 0.0 else -1.0
                zf, xf = v.co.z / H, abs(v.co.x) / H
                d_ = float(np.interp(zf, ARM_INNER_ROWS, ARM_INNER_OUT[sg_], left=0.0, right=0.0))
                if d_ <= 0.0:
                    continue
                w_ = min(1.0, max(0.0, (0.135 - xf) / 0.04)) * min(1.0, max(0.0, (xf - 0.065) / 0.015))
                w_ = w_ * w_ * (3.0 - 2.0 * w_)
                v.co.x += sg_ * w_ * d_ * H
                moved_[sg_] = max(moved_[sg_], w_ * d_)
            ARM_STATS["inner_edge_moved_out_H(viewer_left, viewer_right)"] = [round(moved_[-1.0], 4), round(moved_[1.0], 4)]
        moved_ = {-1.0: 0.0, 1.0: 0.0}
        for v in sel:
            sg_ = 1.0 if v.co.x > 0.0 else -1.0
            zf, xf = v.co.z / H, abs(v.co.x) / H
            d_ = float(np.interp(zf, SHOULDER_OUT_ROWS, SHOULDER_OUT[sg_], left=0.0, right=0.0))
            if d_ <= 0.0:
                continue
            w_ = min(1.0, max(0.0, (xf - 0.120) / 0.030))
            w_ = w_ * w_ * (3.0 - 2.0 * w_)
            v.co.x += sg_ * w_ * d_ * H
            moved_[sg_] = max(moved_[sg_], w_ * d_)
        ARM_STATS["shoulder_outer_side_moved_out_H(viewer_left, viewer_right)"] = [round(moved_[-1.0], 4), round(moved_[1.0], 4)]
        if SHOULDER_TOP and os.path.exists(os.path.join(HERE_K3, "shoulder_top.json")):
            # round 18: the outline's height across each shoulder, column by column, brought to the sheet's. Each vertex of the
            # shoulder's skin is moved up by its column's difference: in full at the column's top, by nothing 0.05 H below
            # it; by nothing at the armhole (0.105 H from the centre line), where the robe's strap lies on the skin.
            st_ = json.load(open(os.path.join(HERE_K3, "shoulder_top.json")))
            ARM_STATS["shoulder_top_H"] = {"columns": st_["columns_from_centre_H"], "sheet": st_["sheet"]}
            for it_ in range(4):
                for sg_, nm_ in ((-1.0, "viewer_left"), (1.0, "viewer_right")):
                    pr_ = [(c_, t_) for c_, t_ in zip(st_["columns_from_centre_H"], st_["sheet"][nm_]) if t_ is not None]
                    cs_ = np.array([p_[0] for p_ in pr_]); ts_ = np.array([p_[1] for p_ in pr_])
                    # round 19: the clay still read the viewer's left shoulder lower at its outer columns than the mesh's edges
                    # here (0.6591 and 0.6153 against the sheet's 0.6654 and 0.6432): the aim is raised there by that reading
                    ts_ = ts_ + np.array([float(np.interp(c_, SHOULDER_TOP_BIAS_COLS, SHOULDER_TOP_BIAS[nm_])) for c_ in cs_])
                    on_ = [v for v in sel if sg_ * v.co.x > 0.0 and v.co.z / H > 0.57]
                    # the outline's height at a column: the highest crossing of the skin's edges with it (a band of vertices
                    # reads too high where the outline falls steeply)
                    ids_ = {v.index for v in on_}
                    ed_ = np.array([[abs(e.verts[0].co.x), e.verts[0].co.z, abs(e.verts[1].co.x), e.verts[1].co.z] for e in bm.edges if e.verts[0].index in ids_ and e.verts[1].index in ids_]) / H
                    cur_ = []
                    for c_, t_ in zip(cs_, ts_):
                        x0_, x1_ = np.minimum(ed_[:, 0], ed_[:, 2]), np.maximum(ed_[:, 0], ed_[:, 2])
                        k_ = (x0_ <= c_) & (x1_ >= c_) & (x1_ - x0_ > 1e-7)
                        if not k_.any():
                            cur_.append(t_); continue
                        u_ = (c_ - ed_[k_, 0]) / (ed_[k_, 2] - ed_[k_, 0])
                        cur_.append(float((ed_[k_, 1] + u_ * (ed_[k_, 3] - ed_[k_, 1])).max()))
                    cur_ = np.array(cur_)
                    if it_ == 0:
                        ARM_STATS["shoulder_top_H"]["before_" + nm_] = cur_.round(4).tolist()
                    if it_ == 3:
                        ARM_STATS["shoulder_top_H"]["after_" + nm_] = cur_.round(4).tolist()
                        continue
                    dd_ = np.clip(ts_ - cur_, -0.02, 0.035)
                    for v in on_:
                        xf, zf = abs(v.co.x) / H, v.co.z / H
                        if xf <= 0.105:
                            continue
                        d_ = float(np.interp(xf, cs_, dd_)); c_ = float(np.interp(xf, cs_, cur_))
                        wx = min(1.0, (xf - 0.105) / 0.015)
                        wz = min(1.0, max(0.0, (zf - (c_ - 0.05)) / 0.05))
                        v.co.z += wx * wx * (3.0 - 2.0 * wx) * wz * wz * (3.0 - 2.0 * wz) * d_ * H
        xs_ = np.array([abs(v.co.x) for v in sel]) / H; zs_ = np.array([v.co.z for v in sel]) / H
        ARM_STATS["outer_edge_H"]["after"] = [round(float(xs_[np.abs(zs_ - r_) < 0.008].max()), 4) if (np.abs(zs_ - r_) < 0.008).any() else None for r_ in rows_]
        ARM_STATS["outer_edge_H"]["sheet_viewer_left_right"] = [tgt_side[-1.0].round(4).tolist(), tgt_side[1.0].round(4).tolist()]
    ARM_STATS["radius_H_along_bone_fifths"] = _arm_profile()
    ARM_STATS["targets"] = list(ARM_T); ARM_STATS["taper"] = ARM_TAPER if ARM_FORM else 0.0
    print("[king3] arms' form:", ARM_STATS)
    lm = {}
    for b in ("head", "neck_01", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r", "clavicle_l", "spine_03", "pelvis"):
        lm[b] = to_final(body.bone_pt(b))
        lm[b + "_tail"] = to_final(body.bone_pt(b, "tail"))
    bpy.data.objects.remove(basemesh, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)

    leg = np.isin(dom, ["thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r"])
    belly = np.isin(dom, ["pelvis", "spine_01", "spine_02"])
    arm = np.isin(dom, ARM_BONES("l") + ARM_BONES("r"))
    headm = np.isin(dom, ["head"])
    # feet: scale and place by the sheet (both feet 0.184 H across, soles on the ground)
    for sg in (1.0, -1.0):
        idx = [i for i in np.where(leg)[0] if co[i, 0] * sg > 0]
        sole = [i for i in idx if bm.verts[i].co.z < 0.03 * H]
        xs = [bm.verts[i].co.x for i in sole]
        ys = [bm.verts[i].co.y for i in sole]
        xc, w = 0.5 * (min(xs) + max(xs)), max(xs) - min(xs)
        yc = max(ys)  # heel
        sx = T["foot_w"] * H / w
        sy, sz = 0.80 * sx, 0.9 * sx
        for i in idx:
            v = bm.verts[i]
            v.co.x = sg * T["feet_cx"] * H + (v.co.x - xc) * sx
            v.co.y = 0.055 * H + (v.co.y - yc) * sy
            v.co.z = v.co.z * sz
    # delete what the robe hides: thighs, belly, and the legs above the shins
    kill = []
    for f in bm.faces:
        ids = [v.index for v in f.verts]
        if all(belly[i] for i in ids) or all(leg[i] and bm.verts[i].co.z > 0.125 * H for i in ids):
            kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context="FACES")
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    bm.verts.index_update()
    vl_dom = {v: None for v in bm.verts}
    bm.normal_update()

    # body BVH without the arms, for the robe and the collar
    bm_t = bm.copy()
    bm_t.verts.ensure_lookup_table()
    # after the delete the indices changed: rebuild masks by position lookups through a layer set earlier is costly;
    # instead classify by geometry: arm = further out than the armpit line and below the shoulder top
    bvh_all = BVHTree.FromBMesh(bm)

    # head measures (final metres)
    head_pts = [v.co for v in bm.verts if v.co.z > lm["head"].z + 0.0 and abs(v.co.x) < 0.2 * H and v.co.z > T["chin"] * H - 0.02 * H]
    hx0, hx1 = min(p.x for p in head_pts), max(p.x for p in head_pts)
    hy0, hy1 = min(p.y for p in head_pts if p.z > T["eyes"] * H), max(p.y for p in head_pts)
    hz1 = max(p.z for p in head_pts)
    skull = [p for p in head_pts if p.z > (T["eyes"] + 0.02) * H]
    sy0, sy1 = min(p.y for p in skull), max(p.y for p in skull)
    head_c = Vector((0.0, 0.5 * (sy0 + sy1), 0.0))
    eye_z = float(np.mean([c.z for c, _ in eye_balls])) if eye_balls else T["eyes"] * H
    # the bull neck: the sheet's neck is as wide as the jaw and flares to the shoulders. MPFB's neck is pushed out
    # to that girth (only outward, fading out at the jaw).
    neck_y0 = 0.5 * (lm["neck_01"].y + lm["neck_01_tail"].y) + 0.004 * H
    nz0, nz2 = 0.650 * H, 0.748 * H
    for v in bm.verts:
        if v[bid] > 2 or v.co.z < nz0 or v.co.z > nz2:
            continue
        t = (v.co.z - nz0) / (nz2 - nz0)
        ay = neck_y0 + (head_c.y - neck_y0) * t
        rx = (0.074 - 0.024 * min(1.0, t / 0.5)) * H
        ry = rx * 0.96
        dx, dy = v.co.x, v.co.y - ay
        rel = math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2)
        if 1e-3 < rel < 1.0:
            w = 1.0 if t < 0.72 else max(0.0, (1.0 - t) / 0.28)
            w = w * min(1.0, t / 0.12)
            f = 1.0 + (1.0 / rel - 1.0) * w
            v.co.x, v.co.y = dx * f, ay + dy * f
    bm.normal_update()
    # the heavy shoulders' ridge from the neck to the arm (the sheet's strap top stands at 0.6975 H, the arm's top at 0.668 H)
    for v in bm.verts:
        ax = abs(v.co.x) / H
        if v[bid] > 2 or ax > 0.125 or v.co.z < 0.60 * H or v.co.z > 0.70 * H or v.normal.z < 0.25:
            continue
        zt = float(np.interp(ax, [0.0, 0.05, 0.075, 0.115, 0.125], [0.700, 0.700, 0.693, 0.668, 0.660])) * H
        w = min(1.0, (v.normal.z - 0.25) / 0.5) * max(0.0, 1.0 - abs(v.co.y - neck_y0) / (0.05 * H)) * min(1.0, max(0.0, (ax - 0.035) / 0.02))
        if v.co.z < zt:
            v.co.z += (zt - v.co.z) * w
    bm.normal_update()
    bvh_skin = BVHTree.FromBMesh(bm)
    print("[king3] eye balls:", [(tuple(round(q / H, 4) for q in c), round(r / H, 4)) for c, r in eye_balls])
    n0 = faces_now(bm)
    # Round 13: the balls sat about 0.006 H behind the lids' edges, and from the aisle each eye read as a dark hole (a deep slot,
    # dark in the occlusion and in the fire light). Each ball is brought forward until its front lies EYE_BEHIND_LIDS behind
    # the foremost skin over its middle (the lids' edges); its size and its place in x and z are MPFB's, unchanged.
    # Round 14 (the lead's mail of Dec 3, 2026, 11:39 MST, point 4): the upper and the lower lid as form. The eye's opening
    # is found by code: rays from the front, on a field of points before each ball, meet the ball or the skin first; per
    # column the open span gives the lower and the upper lid's edge. The skin just over the upper edge and just under the
    # lower edge is brought forward as a roll (LID_UP, LID_LO, in ball radii). The edges go to eye_lids.json, from which
    # finish_king3.py draws the lids' fine relief, the dark rims and the iris' line at the same places.
    lid_curves = []
    for c, r in eye_balls:
        lidv = [v.co.y for v in bm.verts if math.hypot(v.co.x - c.x, v.co.z - c.z) < 0.6 * r and v.co.y < c.y]
        cy0 = c.y - (max(0.0, (c.y - r) - (min(lidv) + EYE_BEHIND_LIDS * H)) if lidv else 0.0)
        def _opening(tree):
            xs_, up_, lo_ = [], [], []
            for dx in np.linspace(-1.5 * r, 1.5 * r, 61):
                op = []
                for dz in np.linspace(-1.2 * r, 1.2 * r, 97):
                    rr = dx * dx + dz * dz
                    if rr >= 0.98 * r * r:
                        continue
                    yb = cy0 - math.sqrt(r * r - rr)
                    hit = tree.ray_cast(Vector((c.x + dx, cy0 - 3.0 * r, c.z + dz)), Vector((0.0, 1.0, 0.0)), 6.0 * r)
                    if hit[0] is None or hit[0].y > yb:
                        op.append(dz)
                if op:
                    xs_.append(float(dx)); up_.append(float(max(op))); lo_.append(float(min(op)))
            return xs_, up_, lo_

        xs_, up_, lo_ = _opening(bvh_skin)
        h_open0 = float((np.array(up_) - np.array(lo_)).max()) / r if xs_ else None
        # Round 15 (the lead's mail of Dec 3, 2026, 12:34 MST, point 3): the lids half closed as the sheet's. The upper lid is drawn
        # down over the ball (most at the opening's middle, nothing at its corners) until the opening is LID_CLOSE ball radii high;
        # the skin above follows, less with height, and what comes to lie on the ball is laid just in front of it.
        if len(xs_) >= 5 and LID_CLOSE > 0.0 and h_open0 > LID_CLOSE:
            xa, ua = np.array(xs_), np.array(up_)
            drop0 = (h_open0 - LID_CLOSE) * r
            xm, hw = 0.5 * (xa[0] + xa[-1]), 0.5 * (xa[-1] - xa[0])
            for v in bm.verts:
                dx, dz = v.co.x - c.x, v.co.z - c.z
                if abs(dx - xm) > 1.1 * hw or v.co.y > cy0 - 0.2 * r or v.co.y < cy0 - 2.2 * r:
                    continue
                du = dz - float(np.interp(dx, xa, ua))
                if du < -0.12 * r or du > 1.0 * r:
                    continue
                prof = max(0.0, 1.0 - ((dx - xm) / hw) ** 2)
                t_ = min(1.0, max(0.0, (du - 0.1 * r) / (0.9 * r)))
                nz = dz - drop0 * prof * (1.0 - t_ * t_ * (3.0 - 2.0 * t_))
                v.co.z = c.z + nz
                rr = dx * dx + nz * nz
                if rr < 0.96 * r * r:
                    v.co.y = min(v.co.y, cy0 - math.sqrt(r * r - rr) - 0.035 * r)
            bm.normal_update()
            bvh_skin = BVHTree.FromBMesh(bm)
            xs_, up_, lo_ = _opening(bvh_skin)
        if len(xs_) < 5:
            print("[king3] lids: no opening found for the eye at", tuple(c)); continue
        xa, ua, la = np.array(xs_), np.array(up_), np.array(lo_)
        moved = 0
        for v in bm.verts:
            dx, dz = v.co.x - c.x, v.co.z - c.z
            if abs(dx) > 1.9 * r or abs(dz) > 1.5 * r or v.co.y > cy0 - 0.45 * r or v.co.y < cy0 - 2.2 * r:
                continue
            zu, zl = float(np.interp(dx, xa, ua)), float(np.interp(dx, xa, la))
            beyond = max(0.0, xa[0] - dx, dx - xa[-1])
            tx = math.exp(-(beyond / (0.22 * r)) ** 2)
            du, dl = dz - zu, zl - dz
            b = 0.0
            if du > -0.03 * r:
                b += LID_UP * r * math.exp(-((du - 0.10 * r) / (0.20 * r)) ** 2)
            if dl > -0.03 * r:
                b += LID_LO * r * math.exp(-((dl - 0.08 * r) / (0.16 * r)) ** 2)
            if b * tx > 1e-5:
                v.co.y -= b * tx; moved += 1
        lid_curves.append({"xs": [round(q, 5) for q in xs_], "up": [round(q, 5) for q in up_], "lo": [round(q, 5) for q in lo_],
                           "opening_width_r": round(float(xa[-1] - xa[0]) / r, 3), "opening_height_r": round(float((ua - la).max()) / r, 3), "opening_height_before_the_lid_was_drawn_down_r": round(h_open0, 3),
                           "skin_vertices_moved": moved})
    eye_set = []
    for c, r in eye_balls:
        lid = [v.co.y for v in bm.verts if math.hypot(v.co.x - c.x, v.co.z - c.z) < 0.6 * r and v.co.y < c.y]
        fwd = max(0.0, (c.y - r) - (min(lid) + EYE_BEHIND_LIDS * H)) if lid else 0.0
        eye_set.append({"ball_front_behind_lids_before_H": round(((c.y - r) - min(lid)) / H, 4) if lid else None,
                        "brought_forward_H": round(fwd / H, 4), "after_H": round(((c.y - fwd - r) - min(lid)) / H, 4) if lid else None})
        c = Vector((c.x, c.y - fwd, c.z))
        eye_set[-1]["centre_model(x his left, y up, z front)_m"] = [round(c.x, 4), round(c.z, 4), round(-c.y, 4)]
        eye_set[-1]["radius_m"] = round(r, 4)
        _append_ellipsoid(bm, (c.x, c.y, c.z), (r, r, r), u_segs=16, v_segs=12)
    EYE_STATS["eyes"] = eye_set
    if len(lid_curves) == len(eye_set):
        for e, lc in zip(eye_set, lid_curves):
            lc["c_blender_m"] = [e["centre_model(x his left, y up, z front)_m"][0], -e["centre_model(x his left, y up, z front)_m"][2], e["centre_model(x his left, y up, z front)_m"][1]]
            lc["r_m"] = e["radius_m"]
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "eye_lids.json"), "w", encoding="utf-8") as fh:
            json.dump({"what": "the eyes' openings found by rays from the front (build_king3.py): per column xs (metres from the ball's centre, x), the upper and the lower lid's edge (metres from the centre, z)",
                       "LID_UP_r": LID_UP, "LID_LO_r": LID_LO, "eyes": lid_curves}, fh, indent=1)
        print("[king3] lids:", [(lc["opening_width_r"], lc["opening_height_r"], lc["skin_vertices_moved"]) for lc in lid_curves])
    print("[king3] eyes:", eye_set)
    set_part(bm, new_faces_since(bm, n0), EYES)

    # ------------------------------------------------------------------ robe (one closed loft: hem band, robe, collar)
    NT = 96
    offs = 0.006 * H            # the robe stands off the body by this much (measured in the table)
    cy = 0.5 * (lm["pelvis"].y + lm["spine_03"].y)
    zc_top = 0.60 * H           # below this the robe is a column from the sheet's widths; above, a yoke to the neck loop

    def column_ring(z):
        a = smooth_profile(T["robe_prof"], z / H) * H
        t = min(1.0, max(0.0, (z / H - T["hem"]) / (0.42 - T["hem"])))
        bf = a * (0.92 - 0.10 * t)     # depth to the front
        bb = a * (0.86 - 0.10 * t)     # depth to the back
        ring = []
        for j in range(NT):
            th = 2 * math.pi * j / NT          # 0 = front (-Y), counter-clockwise seen from above
            sx, cyy = math.sin(th), -math.cos(th)
            b = bf if cyy < 0 else bb
            # superellipse, a little squarer than an ellipse
            e = 2.4
            r = 1.0 / ((abs(sx) / a) ** e + (abs(cyy) / b) ** e) ** (1.0 / e)
            ring.append(Vector((r * sx, cy + r * cyy, z)))
        return ring

    neck_c = Vector((0.0, lm["neck_01"].y * 0.5 + lm["neck_01_tail"].y * 0.5 + 0.004 * H, 0.0))

    def neck_loop(extra_r=0.0, dz=0.0):
        ring = []
        rx = T["neck_loop_rx"] * H + extra_r
        ryf, ryb = rx * 0.98, rx * 0.92
        for j in range(NT):
            th = 2 * math.pi * j / NT
            sx, cyy = math.sin(th), -math.cos(th)
            ry = ryf if cyy < 0 else ryb
            # height: the scoop at the front (collar bottom), the strap top at the sides, a little higher at the back
            front = max(0.0, -cyy)
            back = max(0.0, cyy)
            z = T["strap_top"] * H - (T["strap_top"] - T["collar_bot"]) * H * front ** 1.6 + 0.010 * H * back
            ring.append(Vector((rx * sx, neck_c.y + ry * cyy, z + dz)))
        return ring

    rings, kinds = [], []
    z_hem, z_teal = T["hem"] * H, T["teal_bot"] * H
    # bottom cap ring (inside), hem band (proud), then the column
    base = column_ring(z_hem)
    rings.append([Vector((p.x * 0.55, cy + (p.y - cy) * 0.55, z_hem + 0.004 * H)) for p in base]); kinds.append(HEM)
    rings.append([Vector((p.x * 1.0, p.y, z_hem)) + Vector(((p.x) * 0.03, (p.y - cy) * 0.03, 0)) for p in base]); kinds.append(HEM)
    rings.append([p + Vector((p.x * 0.03, (p.y - cy) * 0.03, 0)) for p in column_ring(z_teal)]); kinds.append(HEM)
    rings.append(column_ring(z_teal + 0.0005 * H)); kinds.append(ROBE)
    NZ = 34
    for i in range(1, NZ + 1):
        z = z_teal + (zc_top - z_teal) * i / NZ
        rings.append(column_ring(z)); kinds.append(ROBE)
    chest = rings[-1]
    nl = neck_loop()
    NY = 9
    for i in range(1, NY + 1):
        t = i / NY
        tt = t ** 0.8
        ring = []
        for j in range(NT):
            p = chest[j].lerp(nl[j], tt)
            # the yoke rises faster than it narrows near the armpit: a shoulder, not a cone
            p.z = chest[j].z + (nl[j].z - chest[j].z) * (1 - (1 - t) ** 1.7)
            ring.append(p)
        rings.append(ring); kinds.append(ROBE)
    # collar: a gold band up the neck from the robe's neck edge
    band_h = (T["collar_top"] - T["collar_bot"]) * H
    # (the sheet's collar is a thin gold rim on the neckline, no band up the neck)
    # round 20 (point 3: "raise the collar 0.012 H"): the collar's top at the middle stood at 0.6763 against the sheet's
    # 0.6883: the rim is now a low band, COLLAR_RISE higher, leaning in to the neck (it was a rim 0.004 H high)
    cr_ = COLLAR_RISE * H
    if COLLAR_FLAT:
        # round 21 ("flatten the thick round neck ring into a flat, bevelled metallic band flush with the top of the
        # diamond tunic"): the five rings of round 20 made a round roll standing proud of the robe. Now one straight
        # face from the robe's neck edge (no step out: flush) up and in to the neck, with a narrow bevel at each edge
        # and a short lip in to the skin. The top at the middle stays where round 20 set it.
        rise_, lean_ = 0.004 * H + cr_, COLLAR_LEAN * H
        bev_ = 0.0015 * H
        for er_, dz_ in ((0.0, 0.0), (-0.0004 * H, bev_), (-0.0004 * H - 0.5 * lean_, 0.5 * rise_), (-0.0004 * H - lean_, rise_ - bev_),
                         (-0.0004 * H - lean_ - bev_, rise_), (-0.0004 * H - lean_ - bev_ - 0.004 * H, rise_ - 0.0025 * H)):
            rings.append(neck_loop(extra_r=er_, dz=dz_)); kinds.append(COLLAR)
    else:
        rings.append(neck_loop(extra_r=0.001 * H, dz=0.0005 * H)); kinds.append(COLLAR)
        rings.append(neck_loop(extra_r=-0.002 * H, dz=0.003 * H + 0.45 * cr_)); kinds.append(COLLAR)
        rings.append(neck_loop(extra_r=-0.005 * H, dz=0.0035 * H + 0.85 * cr_)); kinds.append(COLLAR)
        rings.append(neck_loop(extra_r=-0.009 * H, dz=0.004 * H + cr_)); kinds.append(COLLAR)
        rings.append(neck_loop(extra_r=-0.014 * H, dz=0.003 * H + 0.9 * cr_)); kinds.append(COLLAR)

    # the robe is fitted to the trunk alone (the arms and hands pass outside it)
    bm_t = bm.copy()
    lb = bm_t.verts.layers.int.get("bid")
    bmesh.ops.delete(bm_t, geom=[v for v in bm_t.verts if v[lb] >= 3], context="VERTS")
    bvh_torso = BVHTree.FromBMesh(bm_t)

    def push_out(p, off):
        hit = bvh_torso.find_nearest(p)
        if hit[0] is None:
            return p
        loc, nrm, _, dist = hit
        if (p - loc).dot(nrm) < off:
            return loc + nrm * off
        return p

    x_arm = 0.0917 * H           # the armhole's edge: the robe's straps end here (sheet: 0.5 * robe_w_at_0.60H)
    # round 17 (measure_arm_inner.py, arm_inner.json): the sheet's robe shows farther out than ours on both sides, most on
    # the viewer's right (+x): 0.087 to 0.091 H against 0.081 on the viewer's left, 0.089 to 0.098 against 0.081 on the right
    x_arm_side = {-1: ARMHOLE_L * H, 1: ARMHOLE_R * H}
    def xarm(x):
        return x_arm_side[1 if x >= 0.0 else -1]


    def off_at(off, x, z):
        """The offset from the skin; at the armhole's edge the robe dives under the skin along a clean line."""
        if z < 0.565 * H:
            return off
        t = (abs(x) - (xarm(x) - 0.014 * H)) / (0.014 * H)
        return off if t <= 0 else off - min(1.6, t) * (off + 0.010 * H)

    for ri in range(len(rings)):
        off = offs if kinds[ri] == ROBE else offs + 0.003 * H
        if COLLAR_FLAT and kinds[ri] == COLLAR:
            off = offs + 0.0008 * H      # round 21: the band lies flush with the robe's surface, not proud of it
        last = ri >= len(rings) - 2
        if last:
            off = 0.0008 * H if ri == len(rings) - 2 else -0.004 * H
        for j in range(NT):
            p = rings[ri][j]
            if p.z < 0.44 * H:
                continue
            tree = bvh_skin if p.z > 0.585 * H else bvh_torso
            if p.z < 0.64 * H:      # radial: out from the trunk's axis to the skin plus the offset
                t_ax = min(1.0, max(0.0, (p.z / H - 0.60) / 0.10))
                o = Vector((0.0, cy + (neck_c.y - cy) * t_ax, p.z))
                dv = Vector((p.x, p.y - o.y, 0.0))
                r0 = dv.length
                dn = dv / r0
                if p.z < 0.585 * H:
                    hit = tree.ray_cast(o + dn * 1.5, -dn, 1.5)
                    if hit[0] is not None:
                        p = o + dn * max(r0, (hit[0] - o).length + off_at(off, hit[0].x, p.z))
                else:               # the arm is one skin with the trunk here: where the ray meets the arm, the robe ends
                    hit = tree.ray_cast(o + dn * 1.5, -dn, 1.5)
                    if hit[0] is not None:
                        q = hit[0] + dn * off_at(off, hit[0].x, p.z)
                        if abs(q.x) > xarm(q.x):
                            q = o + dn * (xarm(q.x) / abs(dn.x))
                        p = q
            else:                   # at the shoulders and the neck: the robe lies on the skin, out and up from the neck's axis
                dv = Vector((p.x, p.y - neck_c.y, 0.0))
                dvn = dv.normalized()
                up = 0.50 + 0.40 * abs(dvn.x)       # more outward at the chest and the back, more upward on the shoulders
                dn = (dvn * math.sqrt(1.0 - up * up) + Vector((0.0, 0.0, up))).normalized()
                hit = tree.ray_cast(p + dn * 0.04 * H, -dn, 0.11 * H)
                if hit[0] is not None:
                    p = hit[0] + dn * off_at(off, hit[0].x, p.z)
            rings[ri][j] = p
        # no hollow of the skin (the pit of the throat, the armpit's fold) shows through: the ring's shift is evened out
        if rings[ri][0].z > 0.585 * H or rings[ri][NT // 4].z > 0.585 * H:
            new = [rings[ri][j].copy() for j in range(NT)]
            for _ in range(2):
                cur = [q.copy() for q in new]
                for j in range(NT):
                    acc = Vector((0.0, 0.0, 0.0))
                    for dj in (-3, -2, -1, 0, 1, 2, 3):
                        acc += cur[(j + dj) % NT]
                    new[j] = acc / 7.0
            for j in range(NT):
                # keep the higher and the farther of the two (never back under the skin), except at the armhole
                q = new[j]
                if abs(rings[ri][j].x) < xarm(rings[ri][j].x) - 0.016 * H:
                    rings[ri][j].z = max(rings[ri][j].z, q.z) if kinds[ri] == ROBE else q.z
    if os.environ.get("KING3_DEBUG"):
        for ri in range(len(rings) - 8, len(rings)):
            print("[dbg ring]", ri, kinds[ri], [tuple(round(c / H, 4) for c in rings[ri][j]) for j in (NT - 3, NT - 2, NT - 1, 0, 1, 2, 3, 6)])
    bm_t.free()
    n0 = len(bm.faces)
    nv_skin = len(bm.verts)
    skin_vs = list(bm.verts)          # the skin's own vertices, by themselves and not by their place in the list
    vr = [[bm.verts.new(p) for p in ring] for ring in rings]
    lay = bm.faces.layers.int.get("part")
    for i in range(len(vr) - 1):
        for j in range(NT):
            j2 = (j + 1) % NT
            f = bm.faces.new((vr[i][j], vr[i][j2], vr[i + 1][j2], vr[i + 1][j]))
            f[lay] = kinds[i + 1] if kinds[i + 1] != ROBE or kinds[i] == ROBE else kinds[i]
    f = bm.faces.new(list(reversed(vr[0])))
    f[lay] = HEM

    # No skin shows through the robe or the collar (the specks at the armhole and the neckline): the rings follow the
    # skin at NT points a ring, and between them a bulge of the skin stood out. Each skin vertex under the robe that
    # lies nearer than 0.0035 H below it, or outside it, is set 0.0035 H below the robe's own surface.
    rv = [v for ring in vr for v in ring]
    ridx = {v: i for i, v in enumerate(rv)}
    rpolys = [[ridx[vr[i][j]], ridx[vr[i][(j + 1) % NT]], ridx[vr[i + 1][(j + 1) % NT]], ridx[vr[i + 1][j]]] for i in range(len(vr) - 1) for j in range(NT)]
    robe_tree = BVHTree.FromPolygons([v.co.copy() for v in rv], rpolys)
    bm.verts.ensure_lookup_table()
    n_tucked = 0
    for v in skin_vs:
        if v.co.z < 0.52 * H or abs(v.co.x) > xarm(v.co.x) - 0.012 * H:
            continue
        loc, nrm, _, dist = robe_tree.find_nearest(v.co, 0.02 * H)
        if loc is None:
            continue
        ref = Vector((v.co.x, v.co.y - cy, 0.0))
        ref = (ref.normalized() if ref.length > 1e-6 else Vector((0.0, -1.0, 0.0))) + Vector((0.0, 0.0, 0.7))
        if nrm.dot(ref) < 0.0:
            nrm = -nrm
        sd = (v.co - loc).dot(nrm)
        if dist * dist - sd * sd > (0.004 * H) ** 2:        # the nearest point lies on the robe's border: the skin there is bare
            continue
        if sd > -0.0035 * H:
            v.co = v.co - nrm * (sd + 0.0035 * H)
            n_tucked += 1
    print(f"[king3] skin vertices set below the robe: {n_tucked}")

    # The faces between the pelvis and the thighs go here, after the robe is laid: the feet's scaling carries the thighs'
    # tops up to 0.63-0.72 H, and 64 such faces (up to 0.96 m long) ran inside the trunk from the pelvis' rim at
    # 0.39-0.45 H to there. Two of them came out through the neck's skin above the collar's rim by 0.5 to 4.8 mm and
    # were seen from their backs as two dark smudges (measure_neck_seen.py). The robe was laid with them in the trunk,
    # and stays as it was.
    long_f = [f for f in bm.faces if f[lay] == BODY and max(e.calc_length() for e in f.edges) > 0.25]
    bmesh.ops.delete(bm, geom=long_f, context="FACES")
    n_long = sum(1 for f in bm.faces if f[lay] == BODY and max(e.calc_length() for e in f.edges) > 0.25)
    print(f"[king3] faces of the skin with an edge over 0.25 m: {len(long_f)} cut, {n_long} left")
    assert n_long == 0, "a face of the skin runs through the trunk"

    # ------------------------------------------------------------------ helmet (one shell with a rim), crown (one closed shape)
    a = 0.5 * T["helmet_w"] * H
    skull_d = sy1 - sy0
    b = 0.5 * skull_d + 0.005 * H
    z_eq = (T["eyes"] + 0.012) * H
    z_top = T["helmet_top"] * H
    c = z_top - z_eq
    # round 20 (the lead's mail of Dec 3, 2026, 20:53 MST, point 2: "open/lift the helmet's front rim slightly"): the rim's
    # front edge stands HELMET_RIM_LIFT higher, and the forehead goes back in under it over HELMET_RIM_STEP only (it was
    # 0.014 H: a dark slot under the rim, which the face still read as the brow's shadow at 0.0217 H over the eyes' row)
    z_brow, z_flap = (T["brow_edge"] + HELMET_RIM_LIFT) * H, T["flap_bottom"] * H
    th_f = math.asin(min(1.0, 0.5 * T["face_w"] * H / a))   # where the flap's front edge stands, from the front
    NH, NV = 72, 22

    def dome_s(z):
        """The cap's outline above its widest row: fuller than an ellipse, a round cap close to the skull (sheet)."""
        u = min(1.0, max(0.0, (z - z_eq) / c))
        return (1.0 - u ** DOME_POWER) ** (1.0 / DOME_POWER)

    def helmet_pt(th, z, bump=0.0):
        if z >= z_eq:
            s = dome_s(z)
        else:
            s = 1.0 + FLAP_FLARE * ((z_eq - z) / (z_eq - z_flap)) ** 1.5   # the cheek pieces stand out to the jaw's sides (sheet)
        s += bump / a
        return Vector((a * s * math.sin(th), head_c.y - b * s * math.cos(th), z))

    def edge_z(th):
        d = abs((th + math.pi) % (2 * math.pi) - math.pi)   # angle from the front
        # the window's upper corners are round and the cheek pieces narrow downward to the jaw (a quarter of an ellipse), not a square window
        t = min(1.0, max(0.0, (d - th_f + math.radians(20.0)) / math.radians(22.0)))
        t = 1.0 - math.sqrt(max(0.0, 1.0 - t * t))
        zb = brow_z(d)
        return zb + (z_flap - zb) * t

    def brow_z(d):
        """The brow edge is a low arch on the sheet: highest over the nose, lower toward the temples."""
        return z_brow - BROW_ARCH * H * min(1.0, d / th_f) ** 2

    def plate_top(th):
        d = abs((th + math.pi) % (2 * math.pi) - math.pi)
        return T["brow_plate_top"] * H - (T["brow_plate_top"] - T["brow_edge"] - 0.022) * H * min(1.0, d / th_f)

    # the sheet's face is broad and heavy in the jaw: wider at the mouth's height than at the eyes (measured on the sheet's
    # head: about 0.092 H between the cheek pieces at the eyes, about 0.106 H across the jaw). The lower face is widened,
    # with falloffs to the eyes above, to the neck below and to the back of the head.
    lay_bid = bm.verts.layers.int.get("bid")
    zj0, zj1, zj2, zj3 = (T["chin"] - 0.022) * H, (T["chin"] + 0.006) * H, S["mouth_y"] * H, (S["nose_bottom_y"] + 0.014) * H
    for v in bm.verts:
        if v[lay_bid] not in (1, 2) or v.co.z < zj0 or v.co.z > zj3:
            continue
        up = min(1.0, max(0.0, (v.co.z - zj0) / (zj1 - zj0)))
        dn = min(1.0, max(0.0, (zj3 - v.co.z) / (zj3 - zj2)))
        fr = min(1.0, max(0.0, (head_c.y + 0.012 * H - v.co.y) / (0.03 * H)))
        wj = (up * up * (3 - 2 * up)) * (dn * dn * (3 - 2 * dn)) * (fr * fr * (3 - 2 * fr))
        v.co.x *= 1.0 + JAW_WIDEN * wj
    # the sheet's heavy jowls: the lower cheeks hang forward and down beside the mouth and over the jaw's line (the lead's
    # mail of Dec 3, 2026, 08:24 MST, point 4). A soft bulge on each side, large form, in the mesh and not in a map.
    jx, jz = JOWL_X * H, (S["mouth_y"] - JOWL_BELOW_MOUTH) * H
    for v in bm.verts:
        if v[lay_bid] not in (1, 2) or v.co.y > head_c.y:
            continue
        g = math.exp(-0.5 * (((abs(v.co.x) - jx) / (JOWL_SX * H)) ** 2 + ((v.co.z - jz) / (JOWL_SZ * H)) ** 2))
        if g < 0.02:
            continue
        v.co.y -= JOWL_OUT * H * g
        v.co.z -= 0.45 * JOWL_OUT * H * g
        v.co.x += math.copysign(0.35 * JOWL_OUT * H * g, v.co.x)
    # the sheet's face narrows below the jowls to a round chin (face_check.json: 0.0978 H wide at 0.740 H, 0.0718 H at
    # 0.732 H); MPFB's jaw, widened above, ran flat and wide to its corners. The jaw's line is lifted toward its corners.
    zc0 = (S["mouth_y"] - 0.006) * H
    for v in bm.verts:
        if v[lay_bid] != 1 or v.co.y > head_c.y or v.co.z > zc0:
            continue
        t = min(1.0, max(0.0, (abs(v.co.x) / H - CHIN_ROUND_X0) / (CHIN_ROUND_X1 - CHIN_ROUND_X0)))
        v.co.z += (zc0 - v.co.z) * CHIN_ROUND * t * t * (3.0 - 2.0 * t)
    # the face stays between the cheek pieces, which stand clear at its sides from the brow to the jaw (a soft limit sideways)
    for v in bm.verts:
        if v[lay_bid] != 1 or v.co.z < z_flap or v.co.z > z_brow or v.co.y > head_c.y:
            continue
        s_ = 1.0 if v.co.z >= z_eq else 1.0 + FLAP_FLARE * ((z_eq - v.co.z) / (z_eq - z_flap)) ** 1.5
        # from the mouth up the face fills the window nearly to the cheek pieces (sheet: 0.0947 H under the eyes, 0.1047 H at the
        # mouth); at the jowls and below the old, wider gap holds, so the jowls keep their measured width
        tz = min(1.0, max(0.0, (v.co.z / H - 0.742) / 0.008))
        tz = tz * tz * (3.0 - 2.0 * tz)
        gap = FACE_GAP_LOW + (FACE_GAP_EYES - FACE_GAP_LOW) * tz
        knee = 0.8 + (FACE_KNEE_EYES - 0.8) * tz
        lim = a * s_ - gap * H
        ax = abs(v.co.x)
        tw = min(1.0, max(0.0, (ax / H - 0.034) / 0.010))      # only outside the eyes' outer corners: the eyes stay where their balls are
        ax += FACE_WIDEN_EYES * H * tz * tw * tw * (3.0 - 2.0 * tw)
        if ax > knee * lim:
            ax = knee * lim + (1.0 - knee) * lim * (1.0 - math.exp(-(ax - knee * lim) / ((1.0 - knee) * lim)))
        v.co.x = math.copysign(ax, v.co.x)
    # the skull and the ears stay inside the helmet's wall
    for v in bm.verts:
        if v[lay_bid] != 1 or v.co.z < z_flap:
            continue
        zz = min(v.co.z, z_top - 0.012 * H)
        dth = abs(math.atan2(v.co.x, -(v.co.y - head_c.y)))
        # inside the window the brow stands free; toward the temples and up under the band it goes back in by a soft step,
        # so that no bar with square ends stands across the forehead
        if zz > z_brow + 0.003 * H or dth > th_f + math.radians(3.0):
            w_in = 1.0
        else:
            k1 = min(1.0, max(0.0, (dth - (th_f - math.radians(16.0))) / math.radians(19.0)))
            k2 = min(1.0, max(0.0, (zz - (z_brow - HELMET_RIM_STEP * H)) / ((HELMET_RIM_STEP + 0.003) * H)))
            w_in = max(k1 * k1 * (3 - 2 * k1), k2 * k2 * (3 - 2 * k2))
            if w_in <= 0.0:
                continue
        s_ = dome_s(zz) if zz >= z_eq else 1.0 + FLAP_FLARE * ((z_eq - zz) / (z_eq - z_flap)) ** 1.5
        ai, bi = max(1e-3, a * s_ - 0.0075 * H), max(1e-3, b * s_ - 0.0075 * H)
        rel = (v.co.x / ai) ** 2 + ((v.co.y - head_c.y) / bi) ** 2
        if rel > 1.0:
            q = 1.0 / math.sqrt(rel)
            q = 1.0 + (q - 1.0) * w_in
            v.co.x *= q
            v.co.y = head_c.y + (v.co.y - head_c.y) * q
        if w_in >= 1.0:
            v.co.z = zz
    hv = []
    for i in range(NV + 1):
        row = []
        t = i / NV
        for j in range(NH):
            th = 2 * math.pi * j / NH
            ze = edge_z(th)
            z = z_top - (z_top - ze) * (1 - (1 - t) ** 1.6) if i > 0 else z_top
            d = abs((th + math.pi) % (2 * math.pi) - math.pi)
            bump = 0.0
            if d < th_f + math.radians(4):
                if z < brow_z(d) + 0.016 * H:
                    bump = 0.0050 * H          # the brow band
                elif z < plate_top(th):
                    bump = 0.0032 * H          # the peaked brow plate
            elif z < z_flap + 0.012 * H:
                bump = 0.0035 * H              # the flap's lower rim
            row.append(helmet_pt(th, z, bump))
        hv.append(row)
    bmh = bmesh.new()
    top_v = bmh.verts.new(Vector((0.0, head_c.y, z_top)))
    rows = [[bmh.verts.new(p) for p in row] for row in hv[1:]]
    for j in range(NH):
        bmh.faces.new((top_v, rows[0][(j + 1) % NH], rows[0][j]))
    for i in range(len(rows) - 1):
        for j in range(NH):
            j2 = (j + 1) % NH
            bmh.faces.new((rows[i][j], rows[i][j2], rows[i + 1][j2], rows[i + 1][j]))
    bmesh.ops.recalc_face_normals(bmh, faces=bmh.faces)
    # give it a wall: an inner copy and a rim
    geom = bmh.faces[:]
    ret = bmesh.ops.solidify(bmh, geom=geom, thickness=0.006 * H)
    mh = bpy.data.meshes.new("tmp_helmet")
    bmh.to_mesh(mh)
    bmh.free()
    n0 = faces_now(bm)
    bm.from_mesh(mh)
    bpy.data.meshes.remove(mh)
    set_part(bm, new_faces_since(bm, n0), HELMET)

    # crown: half disc with 17 rays, one closed shape, in the plane across the head
    n0 = faces_now(bm)
    ccz, R, Rd = T["crown_cz"] * H, T["crown_R"] * H, T["disc_R"] * H
    yc = head_c.y + 0.004 * H
    nray = int(T["ray_n"])
    hw_ray = 0.5 * T["ray_w"] * H
    t_disc, t_ray = 0.007 * H, _envf("KING3_RAY_THICK", 0.0014) * H   # round 19 (was 0.0045): flat blades with a low ridge, as the sheet's; a rhombus read as a thin spike under the gold
    da = math.pi / (nray - 1)
    ha = min(math.asin(hw_ray / Rd) * 0.95, RAY_ROOT_SHARE * 0.5 * da)     # half angle of a ray's root on the disc's rim

    def P(r, ang, y=0.0):
        return Vector((r * math.cos(ang), yc + y, ccz + r * math.sin(ang)))

    outline = []          # rim vertices in order (shared by front and back), tagged
    ray_parts = []
    for i in range(nray):
        ang = i * da
        a0, a1 = ang - ha, ang + ha
        root0, root1 = P(Rd, a0), P(Rd, a1)
        # a blade as the sheet has it (measure_rays.py): broad at the root, where it nearly meets its neighbours, a slow
        # taper to 0.80 R, a faster one to 0.96 R, and a short blunt point
        u = Vector((math.cos(ang), 0, math.sin(ang)))
        w = Vector((-math.sin(ang), 0, math.cos(ang)))
        base = Vector((0, yc, ccz))
        mid0 = base + u * (Rd + RAY_MID_F * (R - Rd)) - w * RAY_MID_HW * H
        mid1 = base + u * (Rd + RAY_MID_F * (R - Rd)) + w * RAY_MID_HW * H
        far0 = base + u * (Rd + RAY_FAR_F * (R - Rd)) - w * RAY_FAR_HW * H
        far1 = base + u * (Rd + RAY_FAR_F * (R - Rd)) + w * RAY_FAR_HW * H
        nib0 = base + u * (Rd + RAY_NIB_F * (R - Rd)) - w * RAY_NIB_HW * H
        nib1 = base + u * (Rd + RAY_NIB_F * (R - Rd)) + w * RAY_NIB_HW * H
        tip = base + u * R
        ray_parts.append((root0, mid0, far0, nib0, tip, nib1, far1, mid1, root1, ang))
    rim_between = []
    for i in range(nray - 1):
        a_s, a_e = i * da + ha, (i + 1) * da - ha
        rim_between.append([P(Rd, a_s + (a_e - a_s) * q / 3) for q in (1, 2)])
    V = lambda p: bm.verts.new(p)
    cf, cb = V(P(0.0, 0.0, -t_disc)), V(P(0.0, 0.0, t_disc))
    # an inner ring just inside the rim, on both faces, makes the disc a flat plate with a bevelled rim
    rim_seq = []      # (vertex on rim, angle)
    for i in range(nray):
        rp = ray_parts[i]
        v_root0, v_mid0, v_far0, v_nib0, v_tip, v_nib1, v_far1, v_mid1, v_root1 = [V(p) for p in rp[:9]]
        ang = rp[9]
        u = Vector((math.cos(ang), 0, math.sin(ang)))
        base = Vector((0, yc, ccz))
        for sgn in (-1.0, 1.0):
            r_root = V(base + u * Rd * PLATE_FLAT_TO + Vector((0, sgn * t_disc, 0)))      # in the plate's flat face: no flutes
            r_mid = V(base + u * (Rd + RAY_MID_F * (R - Rd)) + Vector((0, sgn * t_ray, 0)))
            r_far = V(base + u * (Rd + RAY_FAR_F * (R - Rd)) + Vector((0, sgn * t_ray * 0.7, 0)))
            r_nib = V(base + u * (Rd + RAY_NIB_F * (R - Rd)) + Vector((0, sgn * t_ray * 0.5, 0)))
            quads = [(v_root0, v_mid0, r_mid, r_root), (v_mid0, v_far0, r_far, r_mid), (r_root, r_mid, v_mid1, v_root1), (r_mid, r_far, v_far1, v_mid1),
                     (v_far0, v_nib0, r_nib, r_far), (r_far, r_nib, v_nib1, v_far1)]
            tris = [(v_nib0, v_tip, r_nib), (r_nib, v_tip, v_nib1)]
            for q in quads + tris:
                bm.faces.new(q if sgn < 0 else tuple(reversed(q)))
            rp_ridge = r_root
            if sgn < 0:
                ridge_f = r_root
            else:
                ridge_b = r_root
        rim_seq.append((v_root0, ang - ha, None, None))
        rim_seq.append((None, ang, ridge_f, ridge_b))
        rim_seq.append((v_root1, ang + ha, None, None))
        if i < nray - 1:
            for p in rim_between[i]:
                rim_seq.append((V(p), None, None, None))
    # disc faces: front and back fans through an inner ring
    for sgn, cv in ((-1.0, cf), (1.0, cb)):
        inner = []
        for v, ang, rf, rb in rim_seq:
            if v is None:
                inner.append(rf if sgn < 0 else rb)
            else:
                d = v.co - Vector((0, yc, ccz))
                inner.append(V(Vector((0, yc, ccz)) + d * PLATE_FLAT_TO + Vector((0, sgn * t_disc, 0))))
        # a second ring in the same flat face keeps the bevel's shading at the rim: the plate reads as a flat band
        inner2 = [V(Vector((0, yc, ccz)) + (iv.co - Vector((0, iv.co.y, ccz))) * PLATE_RING2 + Vector((0, sgn * t_disc, 0))) for iv in inner]
        rimv = [v for v, *_ in rim_seq]
        for q in range(len(rim_seq) - 1):
            v0, v1 = rimv[q], rimv[q + 1]
            i0, i1 = inner[q], inner[q + 1]
            if v0 is not None and v1 is not None:
                fq = (v0, v1, i1, i0)
                bm.faces.new(fq if sgn > 0 else tuple(reversed(fq)))
            elif v0 is None:   # ridge root sits between root0 and root1: i0 is the ridge vertex
                fq = (i0, v1, i1)
                bm.faces.new(fq if sgn > 0 else tuple(reversed(fq)))
            else:
                fq = (v0, i1, i0)
                bm.faces.new(fq if sgn > 0 else tuple(reversed(fq)))
            j0, j1 = inner2[q], inner2[q + 1]
            for ft in ((i0, i1, j1, j0), (j0, j1, cv)):
                bm.faces.new(ft if sgn > 0 else tuple(reversed(ft)))
        # close the straight lower edge of the half disc
        if sgn < 0:
            first_i_f, last_i_f, first_j_f, last_j_f = inner[0], inner[-1], inner2[0], inner2[-1]
        else:
            first_i_b, last_i_b, first_j_b, last_j_b = inner[0], inner[-1], inner2[0], inner2[-1]
    v_first, v_last = rim_seq[0][0], rim_seq[-1][0]
    for fq in ((v_first, first_i_f, first_j_f, cf, cb, first_j_b, first_i_b), (v_last, last_i_b, last_j_b, cb, cf, last_j_f, last_i_f)):
        try:
            bm.faces.new(fq)
        except ValueError:
            pass
    crown_faces = new_faces_since(bm, n0)
    set_part(bm, crown_faces, CROWN)
    # round 20 (point 3): the rays' faces are flat faces. Smooth shading across a blade's sharp outline bent its normals
    # round to the sides, so that under the gold each ray read as a rod with one narrow light (0.0057 H against the
    # sheet's 0.0128 at mid-length) though its outline held the breadth (0.0136 on the clay). Set on the object, below.
    kx = S["ray_span_w"] / (2.0 * T["crown_R"])       # the sheet's fan is a little narrower than it is high
    for v in set(v for f in crown_faces for v in f.verts):
        v.co.x *= kx
    bmesh.ops.recalc_face_normals(bm, faces=list(crown_faces))

    # ------------------------------------------------------------------ mace (king's right hand, viewer's left)
    n0 = faces_now(bm)
    ball_r = 0.5 * T["mace_ball_d"] * H
    ball_c = Vector((T["mace_ball_x"] * H, 0.0, (T["mace_ball_top"]) * H - ball_r))
    # depth: the ball stands just clear of the shoulder and chest
    hit = bvh_all.ray_cast(Vector((ball_c.x, -3.0, ball_c.z)), Vector((0, 1, 0)))
    y_surf = hit[0].y if hit[0] is not None else gr.y
    ball_c.y = min(y_surf - ball_r * 0.9, gr.y + 0.02 * H)
    end = Vector((S["mace_lower_end_x_off(by eye)"] * H, 0.0, T["mace_end_z"] * H))
    end.y = ball_c.y + (gr.y - ball_c.y) * (end.z - ball_c.z) / (gr.z - ball_c.z)
    d = (ball_c - end).normalized()
    rs = 0.5 * T["mace_shaft_d"] * H
    _append_cylinder(bm, end, ball_c - d * ball_r * 0.8, rs * 1.05, rs * 0.95, segs=14)
    _append_ribbed_ball(bm, ball_c, ball_r / 1.07, d, ribs=MACE_RIBS)                                                   # the sheet's head: ribbed from pole to pole
    _append_cylinder(bm, ball_c - d * ball_r * 1.34, ball_c - d * ball_r * 1.22, rs * 1.95, rs * 1.95, segs=16)   # the collar's ring
    _append_cylinder(bm, ball_c - d * ball_r * 1.22, ball_c - d * ball_r * 0.88, rs * 1.45, rs * 2.35, segs=16)   # the collar's cup under the ball
    knob_h = (T["mace_knob_top"] - T["mace_ball_top"]) * H
    _append_ellipsoid(bm, ball_c + d * (ball_r + 0.35 * knob_h), (rs * 1.25, rs * 1.25, knob_h * 0.75), u_segs=12, v_segs=8)
    _append_ellipsoid(bm, end + d * rs * 2.6, (rs * 1.65, rs * 1.65, rs * 3.0), u_segs=12, v_segs=8)   # pommel: the sheet's is a long bulb
    set_part(bm, new_faces_since(bm, n0), MACE)
    mace_info = {"ball_c": ball_c.copy(), "end": end.copy(), "dir": d.copy()}

    # ------------------------------------------------------------------ spear (king's left hand, viewer's right)
    n0 = faces_now(bm)
    toe_y = min(v.co.y for v in bm.verts if v.co.z < 0.05 * H)
    tip = Vector((T["spear_tip"][0] * H, 0.0, T["spear_tip"][1] * H))
    butt = Vector((T["spear_end"][0] * H, toe_y - 0.012 * H, T["spear_end"][1] * H))
    # the line runs butt -> grip; the tip lies on it at the sheet's height
    tip.y = butt.y + (gl.y - butt.y) * (tip.z - butt.z) / (gl.z - butt.z)
    d = (tip - butt).normalized()
    # the butt stands on the ground beside his feet (the lead's ruling of Dec 3, 2026, 11:03 MST): the shaft is made longer,
    # down its own line, until its end meets the plane of both soles; the line through the grip and the tip is not changed.
    butt_sheet = butt.copy()
    lay_part_ = bm.faces.layers.int.get("part")
    zs_min = {}
    for f_ in bm.faces:
        if f_[lay_part_] == BODY:
            for v_ in f_.verts:
                if v_.co.z < 0.03 * H:
                    sd = v_.co.x > 0
                    zs_min[sd] = min(zs_min.get(sd, 1e9), v_.co.z)
    sole_pts = np.array([list(v_.co) for f_ in bm.faces if f_[lay_part_] == BODY for v_ in f_.verts
                         if v_.co.z < 0.03 * H and v_.co.z <= zs_min[v_.co.x > 0] + 0.006])
    A_ = np.c_[np.ones(len(sole_pts)), sole_pts[:, 0], sole_pts[:, 1]]
    pl_ = np.linalg.lstsq(A_, sole_pts[:, 2], rcond=None)[0]          # z = pl_[0] + pl_[1] x + pl_[2] y: the plane of both soles
    for _ in range(4):
        gap_ = butt.z - (pl_[0] + pl_[1] * butt.x + pl_[2] * butt.y) - SPEAR_BUTT_CLEAR
        butt = butt - d * (gap_ / d.z)
    rs = 0.5 * T["spear_shaft_d"] * H
    z_sock = T["spear_socket_z"] * H
    sock = butt + d * ((z_sock - butt.z) / d.z)
    _append_cylinder(bm, butt + d * 0.05 * H, sock, rs, rs * 0.92, segs=14)
    _append_cylinder(bm, butt, butt + d * 0.05 * H, rs * 0.25, rs, segs=14)         # the tapered butt
    if SPEAR_BANDS:
        # round 21 ("add the spear blade's bands"): the sheet has three narrow rings round the shaft under the blade,
        # where the one broad socket ring stood
        for b0_, b1_ in ((-0.0125, -0.0085), (-0.0055, -0.0015), (0.0015, 0.0055)):
            _append_cylinder(bm, sock + d * b0_ * H, sock + d * b1_ * H, rs * 1.34, rs * 1.34, segs=14)
    else:
        _append_cylinder(bm, sock - d * 0.012 * H, sock + d * 0.006 * H, rs * 1.35, rs * 1.25, segs=14)  # socket ring
    # the blade: a leaf, flat to the front, with a ridge; one closed shape
    bl_len = (tip - sock).length
    wmax = 0.5 * T["spear_blade_w"] * H
    t_w = ((T["spear_blade_widest"] * H - sock.z) / (tip.z - sock.z))
    side = Vector((1, 0, 0)) - d * d.x
    side.normalize()
    fwd = d.cross(side).normalized()
    t_w *= 0.8
    stations = [(0.0, 0.30, 1.0), (0.07, 0.60, 0.9), (t_w * 0.6, 0.93, 0.75), (t_w, 1.0, 0.7), (t_w + 0.33 * (1 - t_w), 0.70, 0.6), (t_w + 0.62 * (1 - t_w), 0.42, 0.45), (t_w + 0.88 * (1 - t_w), 0.15, 0.25)]
    ringsb = []
    for t, wf, tf in stations:
        cpt = sock + d * (t * bl_len)
        w_, th_ = wmax * wf, rs * 0.5 * tf
        ringsb.append([cpt - side * w_, cpt - fwd * th_, cpt + side * w_, cpt + fwd * th_])
    vb = [[bm.verts.new(p) for p in r] for r in ringsb]
    for i in range(len(vb) - 1):
        for j in range(4):
            bm.faces.new((vb[i][j], vb[i][(j + 1) % 4], vb[i + 1][(j + 1) % 4], vb[i + 1][j]))
    vt = bm.verts.new(tip)
    for j in range(4):
        bm.faces.new((vb[-1][j], vb[-1][(j + 1) % 4], vt))
    bm.faces.new(list(reversed(vb[0])))
    sp_faces = new_faces_since(bm, n0)
    set_part(bm, sp_faces, SPEAR)
    bmesh.ops.recalc_face_normals(bm, faces=list(sp_faces))
    spear_info = {"tip": tip.copy(), "butt": butt.copy(), "dir": d.copy(), "sock": sock.copy(), "butt_sheet": butt_sheet.copy(),
                  "shaft_longer_m": [(butt_sheet - butt).length, 0.0, 0.0]}

    # Round 16 (the lead's mail of 13:13 MST, point 5): one vertex of the right foot's outer edge (0.0068 m over the soles'
    # plane) lay 0.0010 m inside the broken plinth's stone. The edge there is lifted by SOLE_EDGE_LIFT, falling off over 0.03 m.
    for v in bm.verts:
        if v.co.z < 0.02:
            d_ = math.hypot(v.co.x - SOLE_EDGE_AT[0], v.co.y - SOLE_EDGE_AT[1])
            if d_ < 0.03 and v.co.z > 0.003:
                v.co.z += SOLE_EDGE_LIFT * (1.0 - (d_ / 0.03) ** 2)
    # ------------------------------------------------------------------ object
    col = bpy.data.collections.new("king3")
    bpy.context.scene.collection.children.link(col)
    ob = make_object_from_bmesh("king3_form", bm, col, smooth=True, recalc_normals=False)
    pa_ = ob.data.attributes.get("part")
    nflat_ = 0
    if pa_ is not None and RAYS_FLAT:
        vs_ = ob.data.vertices
        for p_ in ob.data.polygons:
            if pa_.data[p_.index].value != CROWN:
                continue
            rs_ = [math.hypot(vs_[i_].co.x / kx, vs_[i_].co.z - ccz) for i_ in p_.vertices]
            if max(rs_) > 1.02 * Rd and min(rs_) > PLATE_FLAT_TO * Rd - 1e-4:
                p_.use_smooth = False; nflat_ += 1
        ob.data.update()
    print("[king3] rays: %d flat faces" % nflat_)
    info = {"par": par, "k": k, "gl": list(gl), "gr": list(gr), "eye_z": eye_z / H, "head_c_y": head_c.y,
            "lm": {a_: list(b_) for a_, b_ in lm.items()}, "mace": {a_: list(b_) for a_, b_ in mace_info.items()},
            "spear": {a_: list(b_) for a_, b_ in spear_info.items()}, "neck_c_y": neck_c.y, "robe_cy": cy, "NT": NT,
            "finger_thick": finger_thick}
    ob["king3_info"] = json.dumps(info)
    return ob, info


def measure(ob, info):
    """The built figure, measured from the mesh by code, in the sheet's terms (fractions of H)."""
    me = ob.data
    n = len(me.vertices)
    co = np.empty(n * 3)
    me.vertices.foreach_get("co", co)
    co = co.reshape(n, 3)
    part_f = np.array([d.value for d in me.attributes["part"].data])
    vpart = np.full(n, -1)
    for p in me.polygons:
        for vi in p.vertices:
            vpart[vi] = part_f[p.index]
    X, Y, Z = co[:, 0] / H, co[:, 1] / H, co[:, 2] / H
    r4 = lambda v: round(float(v), 4)
    B = {}
    pm = np.zeros((9, n), dtype=bool)
    for p in me.polygons:
        pm[part_f[p.index], list(p.vertices)] = True
    vbid = np.array([d.value for d in me.attributes["bid"].data])
    body = pm[BODY]
    robe = pm[ROBE]
    B["crown_top_y"] = r4(Z.max())
    B["soles_y"] = r4(Z.min())
    cr = pm[CROWN]
    B["ray_span_w"] = r4(np.ptp(X[cr]))
    B["ray_tip_radius(from_fan_centre)"] = r4(Z[cr].max() - T["crown_cz"])
    B["ray_count"] = int(T["ray_n"])
    hm = pm[HELMET]
    B["head_w(helmet_with_flaps)"] = r4(np.ptp(X[hm & (Z > T["eyes"])]))
    front_edge = hm & (np.abs(X) < 0.012) & (Y < info["head_c_y"] / H)
    B["crown_base_y(helmet_brow_edge)"] = r4(Z[front_edge].min())
    B["helmet_top_y"] = r4(Z[hm].max())
    B["helmet_flap_bottom_y"] = r4(Z[hm].min())
    B["eyes_y"] = r4(info["eye_z"])
    lmz = {a: np.array(b) / H for a, b in info["lm"].items()}
    hj = lmz["head"]
    chin_m = body & (vbid == 1) & (np.abs(X) < 0.012) & (Z < info["eye_z"] - 0.045)
    # chin = the lowest point of the jaw's front on the centre line (within 0.02 H behind the chin's point)
    if chin_m.any():
        yy = Y[chin_m]; zz = Z[chin_m]
        B["chin_y"] = r4(zz[yy < yy.min() + 0.02].min())
    cl = pm[COLLAR]
    cfm = cl & (np.abs(X) < 0.01) & (Y < info["neck_c_y"] / H)
    B["collar_top_y(centre)"] = r4(Z[cfm].max())
    B["collar_bottom_y(centre, first teal)"] = r4(Z[cfm].min())
    B["robe_neckline_top_y(straps)"] = r4(Z[robe].max() - 0.010)   # the back stands 0.010 higher than the straps by design
    B["hem_bottom_y"] = r4(Z[pm[HEM]].min())
    B["teal_bottom_y"] = r4(Z[robe].min())
    for key, f in (("robe_outline_w_at_0.10H", 0.10), ("robe_outline_w_at_0.15H", 0.15), ("robe_outline_w_at_0.20H", 0.20), ("robe_outline_w_at_0.25H", 0.25),
                   ("robe_outline_w_at_0.30H", 0.30), ("robe_outline_w_at_0.35H", 0.35), ("robe_outline_w_at_0.40H", 0.40), ("robe_outline_w_at_0.44H", 0.44),
                   ("robe_w_at_0.60H(chest)", 0.60)):
        m = robe & (np.abs(Z - f) < 0.012)
        B[key] = r4(np.ptp(X[m]))
    m = robe & (Z < T["teal_bot"] + 0.03)
    B["robe_w_at_hem"] = r4(np.ptp(X[m]))
    feet = body & (Z < T["hem"] - 0.004)
    B["feet_w(both)"] = r4(np.ptp(X[feet]))
    arms_l = body & (X > 0.085) & (Z > 0.44) & (Z < 0.70)
    arms_r = body & (X < -0.085) & (Z > 0.44) & (Z < 0.70)
    B["elbow_span_w(widest)"] = r4(X[arms_l].max() - X[arms_r].min())
    B["elbow_y(widest_row, viewer_left/right)"] = [r4(Z[arms_r][np.argmin(X[arms_r])]), r4(Z[arms_l][np.argmax(X[arms_l])])]
    sh_top_l = Z[body & (X > 0.085) & (X < 0.20)].max()
    sh_top_r = Z[body & (X < -0.085) & (X > -0.20)].max()
    # as on the sheet: first row from above whose outer edge passes 80 % of the half span
    half = 0.5 * B["elbow_span_w(widest)"]
    def sh_row(sign):
        for z in np.arange(0.74, 0.5, -0.002):
            m = body & (np.abs(Z - z) < 0.004) & (sign * X > 0)
            if m.any() and (sign * X[m]).max() > 0.8 * half:
                return z
        return 0
    B["shoulder_top_y(viewer_left/right)"] = [r4(sh_row(-1)), r4(sh_row(1))]
    zs = min(B["shoulder_top_y(viewer_left/right)"]) - 0.02
    m = body & (np.abs(Z - zs) < 0.006)
    B["shoulder_w(at 0.02H below shoulder top)"] = r4(np.ptp(X[m]))
    # the same row as on the sheet (the middle between the sheet's shoulder top and the sheet's elbow row), so that both
    # numbers are taken at one height
    zmid = 0.5 * (S["shoulder_top_y(viewer_left/right)"][1] + S["elbow_y(widest_row, viewer_left/right)"][1])
    for nm, sign in (("upper_arm_w(viewer_right, mid)", 1), ("upper_arm_w(viewer_left, mid)", -1)):
        robe_edge = (sign * X[robe & (np.abs(Z - zmid) < 0.01)]).max()
        m = body & (np.abs(Z - zmid) < 0.008) & (sign * X > 0.05)
        B[nm] = r4((sign * X[m]).max() - robe_edge)
        B[nm.replace("upper_arm_w", "upper_arm_w_own")] = r4((sign * X[m]).max() - (sign * X[m]).min())
    gl, gr = np.array(info["gl"]) / H, np.array(info["gr"]) / H
    for nm, g in (("viewer_right", gl), ("viewer_left", gr)):
        m = body & (vbid == (7 if nm == "viewer_right" else 8))
        B[f"fist_h({nm})"] = r4(np.ptp(Z[m]))
        B[f"fist_top_y({nm})"] = r4(Z[m].max())
        B[f"fist_bottom_y({nm})"] = r4(Z[m].min())
        B[f"fist_w({nm})"] = r4(np.ptp(X[m]))
        B[f"fist_centre_x_off({nm})"] = r4(0.5 * (X[m].max() + X[m].min()))
        B[f"finger_thick({nm}, middle finger's second segment)"] = info["finger_thick"][nm]
    mc = pm[MACE]
    bc = np.array(info["mace"]["ball_c"]) / H
    B["mace_head_w"] = r4(np.ptp(X[mc & (np.abs(Z - bc[2]) < 0.01)]))
    B["mace_head_top_y(with_knob)"] = r4(Z[mc].max())
    B["mace_head_centre_x_off"] = r4(bc[0])
    B["mace_lower_end_y(by eye)"] = r4(Z[mc].min())
    B["mace_lower_end_x_off(by eye)"] = r4(info["mace"]["end"][0] / H)
    dm = np.array(info["mace"]["dir"])
    B["mace_shaft_lean_deg(by eye ends; top toward viewer left)"] = round(float(np.degrees(np.arctan2(-dm[0], dm[2]))), 1)
    sp = pm[SPEAR]
    B["spear_tip_y"] = r4(Z[sp].max())
    B["spear_tip_x_off"] = r4(info["spear"]["tip"][0] / H)
    B["spear_blade_w(max)"] = r4(np.ptp(X[sp & (Z > T["spear_socket_z"] + 0.02)]))
    ds = np.array(info["spear"]["dir"])
    B["spear_lean_deg(from vertical, top toward viewer right)"] = round(float(np.degrees(np.arctan2(ds[0], ds[2]))), 2)
    B["spear_lower_end_y(by eye)"] = r4(Z[sp].min())      # the sheet's number is the butt as drawn, before the toes; built, it stands on the soles' plane (ruled)
    B["_fingers_closing(native m, before the hand's scale)"] = GRIP_STATS
    B["_arms_form"] = ARM_STATS
    B["_eyes_brought_forward"] = EYE_STATS.get("eyes")
    B["_spear_shaft_made_longer_m"] = round(float(info["spear"]["shaft_longer_m"][0]), 4)
    B["spear_shaft_w(perpendicular)"] = r4(T["spear_shaft_d"])
    B["_spear_lean_depth_deg(top toward the front)"] = round(float(np.degrees(np.arctan2(-ds[1], ds[2]))), 2)
    B["_triangles"] = int(sum(len(p.vertices) - 2 for p in me.polygons))
    return B


def write_table(B):
    json.dump(B, open(os.path.join(HERE, "built_table.json"), "w"), indent=1)
    lines = ["# King 3: the sheet against the built figure", "",
             "Sheet numbers: `sheet_table.json` (`measure_sheet.py`). Built numbers: measured from the mesh by `build_king3.py`.",
             "Fractions of H (soles to the crown's top; built H = 3.5 m).", "", "| what | sheet | built | built - sheet |", "|---|---|---|---|"]
    for kx, bv in B.items():
        if kx.startswith("_"):
            continue
        sv = S.get(kx)
        if isinstance(sv, (int, float)) and isinstance(bv, (int, float)):
            lines.append(f"| {kx} | {sv} | {bv} | {bv - sv:+.4f} |")
        else:
            lines.append(f"| {kx} | {sv if sv is not None else '-'} | {bv} | |")
    lines += ["", "Other built numbers: " + json.dumps({a: b for a, b in B.items() if a.startswith('_')}), ""]
    open(os.path.join(HERE, "BUILT_TABLE.md"), "w").write("\n".join(lines))
    print("\n".join(lines))


if __name__ == "__main__":
    ob, info = build()
    B = measure(ob, info)
    trial = os.environ.get("KING3_TRIAL")       # a trial build: its own .blend in the work folder, and no table is written
    if not trial:
        write_table(B)
    form = os.path.join(WORK, "king3_trial.blend" if trial else "king3_form.blend")
    bpy.ops.wm.save_as_mainfile(filepath=form)
    print("[king3] saved", form)

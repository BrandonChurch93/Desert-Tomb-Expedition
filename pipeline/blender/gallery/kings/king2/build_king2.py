"""King 2 of the gallery of kings (right 2), on the MPFB route. In work.

Head, hands, arms and feet start from MPFB v2.0.18's bundled CC0 base (pipeline/install_mpfb.sh),
shaped by MPFB's own targets and posed on its game_engine rig by script. The cap with its ram's
horns, the beard, the cape and robe of scales, the sickle and the rod are made by script, to the
numbers of sheet_table.json (measure_sheet.py, sheet T-D, second figure from the left).

The steps are kept apart (body, head-dress, beard, cape, robe, what the hands hold) and every part
carries its own name in the vertex group list, so the figure can later be cut at the waist.

Run (from the repo root):
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/gallery/kings/king2/build_king2.py
Writes out/work/k2/king2_build.blend (git-ignored) and prints the table sheet against built.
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
GALLERY_DIR = os.path.abspath(os.path.join(HERE, "..", ".."))
if GALLERY_DIR not in sys.path:
    sys.path.insert(0, GALLERY_DIR)
from common import REPO_ROOT, clear_scene, find_solid, load_gallery_layout, three_to_blender  # noqa: E402

WORK = os.path.join(REPO_ROOT, "out", "work", "k2")
SHEET = json.load(open(os.path.join(HERE, "sheet_table.json")))
SH = SHEET["heights_fraction_of_H"]
SW = SHEET["widths_fraction_of_H"]

# Material slots (one mesh, the bake reads the slot of each face).
M_GOLD, M_RED, M_GREEN, M_BLUE, M_BEARD, M_STEEL, M_MOUSTACHE, M_EYE = range(8)
MAT_NAMES = ["k2_gold", "k2_inlay_red", "k2_inlay_green", "k2_inlay_blue", "k2_beard_blue", "k2_steel", "k2_moustache", "k2_eye"]

# ----------------------------------------------------------------------------------------------
# Numbers from the sheet (fractions of H). Those the table does not hold are read from the same
# sheet by code in measure_sheet.py's profile and written here with the row they came from.
# ----------------------------------------------------------------------------------------------
F_HEM = SH["hem"]
F_ELBOW = 0.562            # elbow joint: between the widest row (0.597) and the forearm's middle
F_CAPE_BOT = SH["cape_bottom_at_sides"]
F_CAPE_TOP = SH["cape_top_at_neck"]
F_BEARD_BOT = SH["beard_bottom"]
F_BEARD_TOP = SH["beard_top"]
F_CHIN = 0.803             # under the beard: ESTIMATED from the face's outline on the sheet
F_EYES = 0.895
F_BROW = SH["brow_crown_base"]
F_NECK_BASE = 0.765
W_HEAD = SW["head_with_ears"]
W_CAP_BASE = 0.125         # the cap's base, profile row 150 to 156 of the window
W_CAP_TOP = 0.150
W_ELBOWS = SW["elbows"]
W_HIPS, W_MID, W_HEM = SW["robe_hips"], SW["robe_mid"], SW["robe_hem"]
# Cape outline: (height, half-width), profile rows 302 to 502 of the window.
CAPE_PROFILE = [(0.787, 0.070), (0.780, 0.092), (0.772, 0.122), (0.762, 0.142), (0.750, 0.150), (0.707, 0.163),
                (0.673, 0.169), (0.638, 0.173), (F_CAPE_BOT, 0.172)]
# Fists, (x from the centre line toward the figure's left, height): the sickle's fist is the viewer's left one.
FIST_ROD = (0.053, 0.633)      # figure's right hand, the front arm, reaching to the figure's left
FIST_SICKLE = (-0.063, 0.647)  # figure's left hand, the back arm, reaching to the figure's right
ROD_TOP, ROD_BOT, ROD_DIAM = (0.075, 0.719), (0.040, 0.541), 0.045
SICKLE_HANDLE_TOP = (-0.101, 0.700)
SICKLE_C, SICKLE_R = (-0.103, 0.787), 0.082   # the blade's outer arc: centre and radius
# The horn's centre line on the sheet, front view: (|x| from the centre line, height), read from the sheet's right
# horn (measure_sheet_2.py gives its top 1.007, bottom 0.910, reach 0.164 to 0.172, tip at 0.942): out of the cap's
# upper corner, over the top, down the outer side, in at the bottom, then the tip sweeps up and outward again.
# Follow-up 6: the sweep leaves the curl lower (its top edge at 0.972 at x 0.150), runs nearly level and hooks down
# at its end (tip's lowest point 0.936); the radius at each point is half the sheet's thickness there
# (measure_sheet_4.py, horn_stations.py: 0.016 on the sweep, 0.008 at the hook, the first turn far thicker).
# The sheet's mask (measure_sheet_4.py) shows the space between the first turn and the cap open from 0.917 to 0.968
# of H, the turn at the bottom as one compact curl seen end-on (x 0.094 to 0.135), and the sweep rising out of that
# curl before the outer leg: so the horn comes toward the viewer as it turns at the bottom (HORN_FWD, fractions of H).
# Follow-up 8: the root. Read with a mask that keeps the horn's pale highlight (measure_sheet_5.py), the sheet's horn
# is 0.052 H thick at 0.086 H from the centre line and 0.047 at 0.090 (its top at 1.009, its lower end at 0.957 to
# 0.962), 0.045 over the top, 0.030 at the lower limb, 0.018 and 0.017 on the sweep; the mesh had 0.040 at the root.
HORN_PTS = [(0.045, 0.966), (0.066, 0.9755), (0.090, 0.9870), (0.1082, 0.9758), (0.1185, 0.962), (0.119, 0.946),
            (0.115, 0.932), (0.108, 0.9255), (0.106, 0.933), (0.115, 0.944), (0.129, 0.954), (0.145, 0.9635),
            (0.158, 0.9615), (0.1655, 0.951), (0.1685, 0.9365)]
HORN_RAD = [0.0200, 0.0310, 0.0222, 0.0190, 0.0150, 0.0135, 0.0138, 0.0138, 0.0110, 0.0104, 0.0090, 0.0084,
            0.0080, 0.0054, 0.0022]
HORN_RIDGE = 0.0067   # the ridges' pitch along the horn, part of H (measure_sheet_5.py: 11 to 12 on the first turn's 0.080 H)
HORN_FWD = [0.0, 0.0, 0.0, 0.002, 0.006, 0.012, 0.018, 0.028, 0.040, 0.050, 0.054, 0.054, 0.052, 0.050, 0.048]
# Scales round the robe: measure_sheet_3.py counts 8 across the front on the sheet (7 to 10 by row); 18 round puts 9 on
# the front half, the two at the sides edge-on. (22 round, 11 on the front half, until follow-up 5.)
ROBE_SCALES_ROUND = 18
LEGS_IN, ANKLE_THICK = 5.0, 2.25
EYE_LID, EYE_FOLD = 0.15, 0.5           # how far MPFB's lids are closed (its eye-height targets), and its fold over the lid
EYE_TARGETS = 1.0   # a working switch: all of MPFB's eye targets at this part of their weights (1.0: as written below)
LID_DROP = 0.03   # follow-up 12: 0.07 to 0.03 (open eyes) #  # how far the upper lid's edge is drawn down over the eyeball, part of the eyes' distance (follow-up 10)
                          # how far MPFB's lids are closed (its eye-height targets), follow-up 10
MOUTH_DOWN = 0.25   # follow-up 16: MPFB's mouth-angles-down, 0.6 until then (the mouth read open and turned down)
EYE_FULL = 0.065   # follow-up 12: 0.04 to 0.065 (the eyeball's dome stands fuller between the lids) #                        # the eyeball before its socket's push, part of the eyes' distance (follow-up 7)
# how much more the hands' and the feet's own small forms stand out (follow-up 8); the hands less than the feet: at
# 0.8 the finger joints read as knobs again
DETAIL_NAIL = 0.55   # follow-up 12: MPFB's own detail at the fingers' last parts (the nails)
NOSE_LIFT_GAIN = 1.65
NOSE_BASE_SHEET = 0.852   # the nose's base on the sheet, of H (sheet_table_6.json)
DETAIL_HAND, DETAIL = 0.26, 0.8   # follow-up 12: 0.26 (0.22 read as smooth rolls); follow-up 11: 0.22 (0.12 read as soft tubes, 0.30 as hard knuckles) #        # the hands: 0.30 until follow-up 10 (hard knuckles)
# The moustache by the sheet (follow-up 9): (x from the face's middle line, height, radius), parts of H, from the start
# under the nose's wings over the corner beside the mouth to the hanging end's tip; and the sheet's nose base.
# Follow-up 10: a full band over the whole upper lip, from the face's middle line (it started 0.008 H beside it), its
# radius half the height of the sheet's band (0.0104 H high at the lip, read on the sheet's rows), flat on the face (MOUSTACHE_DEEP of
# its height), its ends flat on the beard.
# follow-up 14: thinner, as the sheet's (measure_sheet_14.py: 25 blue pixels on its row at 0.850 H, the mesh's had 72)
# follow-up 17: fuller (radii 1.3 times) and drooping: from the nose it falls at once over the upper lip and the
# mouth's corners to the hanging ends, so the gold between it and the mouth is the sheet's (the gold run through the
# face's middle line, sheet against the maps still of follow-up 16: at 0.842 H 0.048 against 0.064 H, at 0.839 H
# 0.034 against 0.016, at 0.836 H 0.040 against 0.033); its top stays under 0.850 H from 0.011 H out (the sheet's row).
# Until then: (0.0015, 0.8495, 0.0034), (0.010, 0.8490, 0.0038), (0.020, 0.8470, 0.0040), (0.029, 0.8435, 0.0038),
# (0.0345, 0.8380, 0.0034), (0.0340, 0.8300, 0.0030), (0.0315, 0.8210, 0.0026), (0.0300, 0.8120, 0.0020), (0.0295, 0.8050, 0.0010)
MOUSTACHE_PATH = [(0.0015, 0.8480, 0.0044), (0.010, 0.8455, 0.0048), (0.020, 0.8410, 0.0052), (0.029, 0.8355, 0.0050),
                  (0.0338, 0.8290, 0.0044), (0.0332, 0.8220, 0.0039), (0.0312, 0.8150, 0.0034), (0.0300, 0.8090, 0.0027),
                  (0.0295, 0.8040, 0.0014)]
BEARD_GAP = (0.0275, 0.0355, 0.8420)   # follow-up 17: the beard's upper edge between the moustache's ends, as it stood: flat to 0.0275 H out, up to 0.842 H at 0.0355 H out (until then read from the moustache's path)
BEARD_UNDER_LIP = 0.023   # follow-up 17: the beard's upper edge in the middle, over F_CHIN (H): 0.020 until then; the gold under the mouth ended at 0.825 H on the maps still, the sheet's at 0.828 H
# Follow-up 17: the forehead's lines as form. Three level grooves cut into the mesh (bisect planes: each groove's
# foot and its two shoulders), FOREHEAD_LINE_DEEP m deep, 2 * FOREHEAD_LINE_HALF H wide, rising FOREHEAD_WAVE H over
# each brow. The sheet's lines: about four between the brows and the cap's edge, about 0.0043 H apart (STATED, by eye).
FOREHEAD_LINES = (0.9135, 0.9170, 0.9205, 0.9240)   # follow-up 18: four creases 0.0035 H apart, the highest fainter ((0.9135, 0.9180, 0.9225) in follow-up 17). Tried and left: a fourth under them (0.9090 H, then 0.9115 H) lay on the brow's slope and on the mesh's old row there and cut dark notches over the brows; so the four stand between 0.9126 H and the cap's edge
FOREHEAD_LINE_PART = (1.0, 1.0, 1.0, 0.6)   # each line's share of FOREHEAD_LINE_DEEP
FOREHEAD_REACH = 0.74   # follow-up 18: the cuts reach this far from the middle (parts of the eyes' distance; 1.15 until then: the lines fade out by 0.64, and the cuts beyond cost triangles for nothing)
FOREHEAD_LINE_HALF, FOREHEAD_LINE_DEEP, FOREHEAD_WAVE = 0.0009, 0.0075, 0.0012   # follow-up 18: half 0.0011 to 0.0009 H (four lines in the room of three)
FOREHEAD_W = []   # the lines' heights over the eyes, parts of the eyes' distance: for the bake's patina in them
MOUSTACHE_DEEP = 0.55
MOUSTACHE_NOSE_BASE = 0.852
FINGER_SHEET = 0.0146                   # the fingers' pitch down the fist on the rod, part of H (measure_sheet_7.py)
ANKLE_SMOOTH = 6                        # passes that even the ankle, where the calf's and the foot's scales meet (follow-up 9)
FINGER_PITCH = 0.018   # follow-up 14: the fingers' pitch down the fist, part of H (the sheet's, measure_sheet_13.py)
KNUCKLE = 0.0045   # follow-up 12 (0.003 read as smooth rolls); follow-up 11: 0.003 (0.002 read as soft tubes) #                        # 0.004 until follow-up 10 (hard knuckles)
SKULL_BACK = 0.55                       # the back half of the skull, drawn in under the cap (follow-up 7)
NOSE_LONG, BROW_OUT, EYE_IN, FOLD_IN = 0.0, 0.14, 0.030, 0.07   # follow-up 16: BROW_OUT 0.18 to 0.14, EYE_IN 0.045 to 0.030 (the eyes out of the brow's deep shadow) #   # follow-up 13: BROW_OUT 0.15 to 0.18 (the heavy brow; 0.22 read as a block), EYE_IN 0.035 to 0.045 (the eyes set deeper) #  # follow-up 12: BROW_OUT 0.10 to 0.15 (a heavier ridge), EYE_IN 0.06 to 0.035 (the eyes less deep in their hollows) #  # the nose is not made longer: on the sheet it ends 0.035 H under the eyes, on the mesh 0.041 H   # the face's large form, parts of the eyes' distance (follow-up 7)
LID_OUT, LID_CREASE = 0.095, 0.075   # LID_OUT 0.065 until follow-up 11 (the lids as form)
# Follow-up 14 (ruled: the sheet is the target from its own view): the eye's opening as the front, level view has it,
# the sheet's 0.094 d (measure_sheet_13.py); LID_LOW_SHARE of the closing is the lower lid's, the rest the upper's.
# LID_HOOD: the brow's skin hangs over the upper lid's plate (hooded), part of the eyes' distance.
# Follow-up 15: the sheet's opening measured again (measure_sheet_15.py): 0.164 d (0.172 and 0.156), not 0.094 d.
# The 0.094 d of follow-up 13 was the upper lid's plate (its crease to its edge), taken for the opening by mistake.
LID_OPEN, LID_LOW_SHARE, LID_HOOD = 0.164, 0.25, 0.05
LID_OPEN_TRIM = 0.010   # follow-up 15: with 0.0 the front view read 0.154 d (until follow-up 15: -0.005)  #   # by measure_eyes_14.py on the mesh after the lids' shaping and evening: with +0.012 the front view read 0.113 / 0.110 d
# Follow-up 14: the jaw. The sheet's face narrows under the ears (its outline 0.1117 H at 0.855 H, 0.1005 to 0.1057 H
# at 0.860 to 0.865 H; the mesh's cheeks 0.1176 H at 0.870 H): JAW_IN is the part the head's width loses there.
# The beard rises to the ears: on the sheet its upper edge runs from the moustache's corner (0.035 H out, 0.840 H)
# up to 0.855 H at 0.0468 H out and on to the face's outline at about 0.857 H (measure_sheet_14.py).
JAW_IN = 0.09   # 0.07 gave 0.1106 H at 0.855 H; 0.09 gives 0.1091 H
BEARD_LINE = ((0.0350, 0.8400), (0.0468, 0.8550))   # the upper edge's slant, (half width, height) in H
BEARD_LINE_TOP = 0.8575                             # and its level end toward the ear
BEARD_ON_JAW = 0.003   # follow-up 15: 6 mm to 3 mm (the blue's width at 0.850 H to the sheet's 0.112 H)
BEARD_JAW_OUT = 0.055   # follow-up 15: the jaw's beard ends this far out (H): until then it ran on over the ears' lobes (0.128 to 0.133 H wide)
BEARD_CROWN = 0.0015   # follow-up 16: m, the strand's crown before the beard's face
BEARD_GROOVE_DEEP = 0.0045   # follow-up 16: m, the groove's foot behind the beard's face, 0.0020 each way until then #  # follow-up 15: m, each way: the strands' grooves (0.010 until then: 20 mm deep at 20 mm from ridge to ridge;
#   measure_beard_15.py: of the rays from the beard's middle to the two flames 0.028 arrived, 0.425 were stopped by the next strand within 8.5 mm)
BEARD_LOCK_DEEP = 0.006      # the three rows of locks (0.012 until then)
JAW_STRAND, JAW_STRAND_PITCH = 0.0015, 0.020   # follow-up 15: the jaw's beard in strands: m each way, m from ridge to ridge (the beard's own)
EAR_END, EAR_WIDE = 0.869, 0.16   # follow-up 16: 0.866 to 0.869 #   # follow-up 15: the ears' lower end (H; the sheet's outline 0.865 to 0.870 H; the mesh's lobes hung to 0.845 H) and
#   how much wider the ears stand (the head with its ears 0.134 H; the sheet 0.138 H)
#                               # m the jaw's beard stands out of the gold
NECK_GOLD = 0.098   # follow-up 17: 0.104 to 0.098 (the maps still read 0.1117 H with 0.104; the sheet 0.1057) #   # follow-up 16: the gold's width under the ears at 0.865 H (H; the sheet 0.1057)
LID_PLATE = 0.094   # follow-up 13: the upper lid's plate from its edge to the crease (measure_sheet_13.py: the sheet's opening 0.094 d, its plate 0.094 d), part of the eyes' distance
CHEEK_WIDE, CHEEK_FULL = 0.03, 0.05   # follow-up 13: the cheeks broader and fuller, parts of the eyes' distance (the gold face at 0.870 H: sheet 0.1177 H, mesh before 0.1152 H; 0.13 gave 0.1258 H)
NAILS = []
NAIL_SINK = 0.10   # follow-up 13: the nail's plate lies this part of the finger's half thickness under the skin round it
LID_REACH = (0.50, 0.88)   # follow-up 12: the lids' rolls are whole to this part of the opening's half width and gone at that
EYES_MEASURE = {}
LID_LOW = 0.5   # follow-up 12: 0.9 to 0.5, so the lower rim hides less of the eye from below #  # the lower lid's rim, part of the upper lid's roll (0.6 until follow-up 11)
#       # lid rims and their creases, parts of the eyes' distance (follow-up 8)
HORN_DEEP, HORN_BACK, HORN_FWD_K = 1.45, 0.012, 1.6    # the horn's section front to back, its start behind the cap's middle, its way forward (follow-up 7)
F_CAP_EDGE, CAP_ARCH = 0.927, 0.009     # the cap's lower edge at its sides, and its rise in the middle (measure_sheet_2.py: 0.929 to 0.932, 0.937)


def _rot_world(rig, name, q):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[name]
    pb.rotation_mode = "QUATERNION"
    bq = (rig.matrix_world @ pb.matrix).to_3x3().normalized().to_quaternion()
    pb.rotation_quaternion = (pb.rotation_quaternion @ (bq.inverted() @ q @ bq)).normalized()
    bpy.context.view_layer.update()


def _aim(rig, name, target):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[name]
    h = rig.matrix_world @ pb.head
    t = rig.matrix_world @ pb.tail
    _rot_world(rig, name, (t - h).normalized().rotation_difference((Vector(target) - h).normalized()))


def _w(rig, name, tail=False):
    pb = rig.pose.bones[name]
    return (rig.matrix_world @ (pb.tail if tail else pb.head)).copy()


SHELL = []   # faces of closed shells, whose normals are set outward together at the end


def loft(bm, rings, mat=M_GOLD, cap0=False, cap1=False, closed=True):
    vr = [[bm.verts.new(p) for p in ring] for ring in rings]
    n = len(vr[0])
    out = []
    for a, b in zip(vr[:-1], vr[1:]):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            f = bm.faces.new((a[i], a[j], b[j], b[i]))
            f.material_index = mat
            out.append(f)
    if cap0:
        c = bm.verts.new(sum((v.co for v in vr[0]), Vector()) / n)
        for i in range(n):
            f = bm.faces.new((c, vr[0][(i + 1) % n], vr[0][i])); f.material_index = mat; out.append(f)
    if cap1:
        c = bm.verts.new(sum((v.co for v in vr[-1]), Vector()) / n)
        for i in range(n):
            f = bm.faces.new((c, vr[-1][i], vr[-1][(i + 1) % n])); f.material_index = mat; out.append(f)
    SHELL.extend(out)
    return out


def tube(bm, pts, radii, segs=10, mat=M_GOLD, cap=True, up=Vector((0, 1, 0)), deep=1.0):
    """A tube along a path, with parallel-transported rings; `deep` widens the section along `up` (1.0: round)."""
    rings = []
    n = len(pts)
    ref = None
    for i in range(n):
        d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        if ref is None:
            ref = up - d * up.dot(d)
            if ref.length < 1e-4:
                ref = Vector((1, 0, 0)) - d * d.x
            ref.normalize()
        else:
            ref = (ref - d * ref.dot(d)).normalized()
        side = d.cross(ref).normalized()
        if deep != 1.0:
            # the section's long axis is `up` itself (its part across the path), not a transported frame: seen along
            # `up` the tube is exactly as wide as its radii say, however deep it is
            q = up - d * up.dot(d)
            if q.length > 0.25:
                ref = q.normalized(); side = d.cross(ref).normalized()
        rings.append([pts[i] + (ref * (deep * math.cos(2 * math.pi * k / segs)) + side * math.sin(2 * math.pi * k / segs)) * radii[i] for k in range(segs)])
    return loft(bm, rings, mat=mat, cap0=cap, cap1=cap)


# ----------------------------------------------------------------------------------------------
# Step A. The body: MPFB base, shaped, posed, brought to the king's own space
# (metres, soles at z = 0, facing -Y, +X the figure's left).
# ----------------------------------------------------------------------------------------------
def make_body(H):
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.rigservice import RigService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    base = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=False, scale=0.1)
    # An old, heavy-set man: the sheet's king is stocky, deep-browed and lined. The likeness of no real person.
    for k, v in (("gender", 1.0), ("age", 0.86), ("muscle", 0.62), ("weight", 0.72), ("proportions", 0.45), ("height", 0.5),
                 ("african", 0.2), ("caucasian", 0.5), ("asian", 0.3)):
        HumanObjectProperties.set_value(k, v, entity_reference=base)
    TargetService.reapply_macro_details(base)
    tdir = LocationService.get_mpfb_data("targets")
    for rel, wt in (
        ("head/head-square.target.gz", 0.45), ("head/head-age-incr.target.gz", 0.6),
        ("eyebrows/eyebrows-trans-forward.target.gz", 1.0), ("eyebrows/eyebrows-angle-down.target.gz", 0.7),
        ("eyebrows/eyebrows-trans-down.target.gz", 0.7),
        ("eyes/l-eye-push1-in.target.gz", 0.6), ("eyes/r-eye-push1-in.target.gz", 0.6),      # deep-set under the brow
        ("eyes/l-eye-push2-in.target.gz", 0.6), ("eyes/r-eye-push2-in.target.gz", 0.6),
        # follow-up 10: lidded eyes, as the sheet's: narrow between heavy lids (until then height2-incr 0.6, open: from
        # the aisle they read as round balls in dark sockets)
        ("eyes/l-eye-height2-decr.target.gz", EYE_LID), ("eyes/r-eye-height2-decr.target.gz", EYE_LID),
        ("eyes/l-eye-height1-decr.target.gz", 0.6 * EYE_LID), ("eyes/r-eye-height1-decr.target.gz", 0.6 * EYE_LID),
        ("eyes/l-eye-height3-decr.target.gz", EYE_LID), ("eyes/r-eye-height3-decr.target.gz", EYE_LID),
        ("eyes/l-eye-scale-incr.target.gz", 0.8), ("eyes/r-eye-scale-incr.target.gz", 0.8),       # large, as the sheet's (follow-up 7)
        # the sheet's eyes stand 0.055 H apart (measured in its face, eye to eye), the mesh's stood 0.047 H apart
        ("eyes/l-eye-trans-out.target.gz", 1.0), ("eyes/r-eye-trans-out.target.gz", 1.0),
        ("forehead/forehead-bulge-incr.target.gz", 0.5),
        ("eyes/l-eye-bag-incr.target.gz", 0.7), ("eyes/r-eye-bag-incr.target.gz", 0.7),
        ("eyes/l-eye-eyefold-down.target.gz", EYE_FOLD), ("eyes/r-eye-eyefold-down.target.gz", EYE_FOLD),
        ("cheek/l-cheek-bones-incr.target.gz", 0.7), ("cheek/r-cheek-bones-incr.target.gz", 0.7),
        ("cheek/l-cheek-inner-incr.target.gz", 0.4), ("cheek/r-cheek-inner-incr.target.gz", 0.4),
        ("nose/nose-scale-horiz-incr.target.gz", 0.9), ("nose/nose-scale-vert-incr.target.gz", 0.3),
        ("nose/nose-volume-incr.target.gz", 0.8), ("nose/nose-scale-depth-incr.target.gz", 0.8),   # a broad, strong nose (follow-up 7)
        ("nose/nose-hump-incr.target.gz", 0.4), ("nose/nose-width3-incr.target.gz", 0.4),
        ("mouth/mouth-scale-horiz-incr.target.gz", 0.2), ("mouth/mouth-angles-down.target.gz", MOUTH_DOWN),
        # follow-up 16: the stern closed line of the sheet: the corners turn down less, the lips are thinner and lie closed
        ("mouth/mouth-lowerlip-volume-decr.target.gz", 0.6), ("mouth/mouth-upperlip-volume-decr.target.gz", 0.3),
        ("mouth/mouth-scale-vert-decr.target.gz", 0.35),
        ("ears/l-ear-scale-incr.target.gz", 0.5), ("ears/r-ear-scale-incr.target.gz", 0.5),
        # follow-up 7: the fingers keep their own thickness (0.6 thicker read as rolls) and stand a little apart, so each
        # finger, its knuckle and its nail read; the hand as a whole is scaled by its bone (HAND)
        ("hands/l-hand-fingers-diameter-incr.target.gz", 0.15), ("hands/r-hand-fingers-diameter-incr.target.gz", 0.15),
        ("hands/l-hand-fingers-distance-incr.target.gz", 0.25), ("hands/r-hand-fingers-distance-incr.target.gz", 0.25),   # 0.5 until follow-up 10
    ):
        p = os.path.join(tdir, rel)
        if os.path.exists(p):
            TargetService.load_target(base, p, weight=wt * (EYE_TARGETS if rel.startswith("eyes/") else 1.0))
        else:
            print("K2 target not bundled, skipped:", rel)
    rig = HumanService.add_builtin_rig(base, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, base)
    bpy.context.view_layer.update()

    # Legs together, feet large (the sheet's feet are 0.20 H across the pair).
    for side, sg in (("l", 1.0), ("r", -1.0)):
        _rot_world(rig, f"thigh_{side}", Quaternion((0, 1, 0), math.radians(sg * LEGS_IN)))
        _rot_world(rig, f"foot_{side}", Quaternion((0, 0, 1), math.radians(sg * 1.0)))
        rig.pose.bones[f"foot_{side}"].scale = (1.90, 1.95, 1.85)   # feet width to the sheet's 0.201 (follow-up 6)
        # the sheet shows no shin: the ankle is as broad as the foot's instep right under the hem
        rig.data.bones[f"foot_{side}"].inherit_scale = "NONE"
        rig.pose.bones[f"calf_{side}"].scale = (ANKLE_THICK, 1.0, ANKLE_THICK)
    # The soles are read after the feet were enlarged, so nothing above them is lifted afterwards.
    bpy.context.view_layer.update()
    _ev = base.evaluated_get(bpy.context.evaluated_depsgraph_get())
    z_sole0 = min(v.co.z for v in _ev.data.vertices if v.co.z < -0.5)
    z_neck0 = _w(rig, "neck_01").z
    s_b = F_NECK_BASE * H / (z_neck0 - z_sole0)          # body scale, metres per MPFB unit

    def nat(x_m, y_m, z_m):                               # a point of the king's space, back in MPFB's
        return Vector((x_m / s_b, y_m / s_b, z_m / s_b + z_sole0))

    # Arms: heavy, long forearms and large hands (the sheet's fist is 0.07 H high). The upper arm is as long as it
    # takes for the elbow to stand where the sheet has it; the forearm as long as it takes for the fist to reach its grip.
    # the grip's middle lies 0.012 H under the point the forearm is aimed at
    fist_r = Vector((FIST_ROD[0] * H, -0.57, (FIST_ROD[1] + 0.012) * H))
    fist_l = Vector((FIST_SICKLE[0] * H, -0.44, (FIST_SICKLE[1] + 0.012) * H))
    THICK, THICK_U, HAND = 2.30, 1.90, 1.95
    for side, sg, fist in (("l", 1.0, fist_l), ("r", -1.0, fist_r)):
        ua, la, ha = (rig.pose.bones[f"{n}_{side}"] for n in ("upperarm", "lowerarm", "hand"))
        rig.data.bones[la.name].inherit_scale = "NONE"
        rig.data.bones[ha.name].inherit_scale = "NONE"
        elbow = nat(sg * (0.5 * W_ELBOWS * H - 0.125), -0.07, F_ELBOW * H)
        s_u = (elbow - _w(rig, ua.name)).length / ua.bone.length
        ua.scale = (THICK_U, s_u, THICK_U)
        l_y = ((nat(*fist) - elbow).length - 0.150) / la.bone.length
        la.scale = (THICK, l_y, THICK)
        ha.scale = (HAND, HAND, HAND)
        _aim(rig, ua.name, elbow)
        print("K2 arm", side, "upper x%.2f forearm length x%.2f" % (s_u, l_y))
    rod_dir = Vector((ROD_TOP[0] - ROD_BOT[0], 0.0, ROD_TOP[1] - ROD_BOT[1])).normalized()
    han_dir = Vector((SICKLE_HANDLE_TOP[0] - FIST_SICKLE[0], 0.0, SICKLE_HANDLE_TOP[1] - FIST_SICKLE[1])).normalized()
    for side, fist, grip in (("r", fist_r, rod_dir), ("l", fist_l, han_dir)):
        _aim(rig, f"lowerarm_{side}", nat(*fist))
        bpy.context.view_layer.update()
        axis = (_w(rig, f"lowerarm_{side}", True) - _w(rig, f"lowerarm_{side}")).normalized()
        _aim(rig, f"hand_{side}", _w(rig, f"hand_{side}") + axis * 0.1)
        # Roll the forearm so the row of knuckles (index to little finger) runs down the thing it holds, thumb up.
        bpy.context.view_layer.update()
        across = _w(rig, f"pinky_01_{side}") - _w(rig, f"index_01_{side}")
        across = (across - axis * across.dot(axis)).normalized()
        want = (-grip - axis * (-grip).dot(axis)).normalized()
        ang = across.angle(want)
        if across.cross(want).dot(axis) < 0:
            ang = -ang
        _rot_world(rig, f"lowerarm_{side}", Quaternion(axis, ang * 0.6))
        _rot_world(rig, f"hand_{side}", Quaternion(axis, ang * 0.4))
        # Close the fingers round the grip line.
        bpy.context.view_layer.update()
        h_dir = (_w(rig, f"hand_{side}", True) - _w(rig, f"hand_{side}")).normalized()
        across = (_w(rig, f"pinky_01_{side}") - _w(rig, f"index_01_{side}")).normalized()
        knuck = 0.5 * (_w(rig, f"index_01_{side}") + _w(rig, f"pinky_01_{side}"))
        palm_n = across.cross(h_dir).normalized()
        # the palm's side is the one the thumb's root lies on
        if (_w(rig, f"thumb_02_{side}") - knuck).dot(palm_n) < 0:
            palm_n = -palm_n
        palm_c = _w(rig, f"hand_{side}") + (knuck - _w(rig, f"hand_{side}")) * 0.55 + palm_n * 0.045

        def curl(bname, deg, ax):
            pb = rig.pose.bones[bname]
            pb.rotation_mode = "QUATERNION"
            q0 = pb.rotation_quaternion.copy()
            best = None
            for sgn in (1.0, -1.0):
                pb.rotation_quaternion = q0.copy()
                _rot_world(rig, bname, Quaternion(ax, math.radians(sgn * deg)))
                dist = (_w(rig, bname, True) - palm_c).length
                if best is None or dist < best[0]:
                    best = (dist, pb.rotation_quaternion.copy())
            pb.rotation_quaternion = best[1]
            bpy.context.view_layer.update()

        for finger in ("index", "middle", "ring", "pinky"):
            for i, deg in enumerate((74.0, 94.0, 66.0), start=1):   # closed round the grip
                curl(f"{finger}_0{i}_{side}", deg, across)
        for i, deg in enumerate((36.0, 46.0, 50.0), start=1):
            pb = rig.pose.bones[f"thumb_0{i}_{side}"]
            td = (_w(rig, pb.name, True) - _w(rig, pb.name)).normalized()
            ax = td.cross((palm_c - _w(rig, pb.name)).normalized())
            curl(pb.name, deg, ax.normalized() if ax.length > 1e-4 else h_dir)
    bpy.context.view_layer.update()

    lm = {}
    for b in ("head", "neck_01", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r",
              "index_01_l", "index_01_r", "pinky_01_l", "pinky_01_r", "middle_01_l", "middle_01_r", "middle_02_l", "middle_02_r",
              "thumb_02_l", "thumb_02_r", "foot_l", "foot_r"):
        lm[b] = _w(rig, b)
        lm[b + "_tail"] = _w(rig, b, True)
    for side in ("l", "r"):          # the fingers' joints, for the knuckles (follow-up 7)
        for finger in ("index", "middle", "ring", "pinky", "thumb"):
            for i in (1, 2, 3):
                lm[f"kn{i}_{finger}_{side}"] = _w(rig, f"{finger}_0{i}_{side}")
            lm[f"kt_{finger}_{side}"] = _w(rig, f"{finger}_03_{side}", True)   # the finger's tip (follow-up 12)

    dg = bpy.context.evaluated_depsgraph_get()
    ev = base.evaluated_get(dg)
    me = ev.to_mesh()
    bm = bmesh.new()
    bm.from_mesh(me)
    ev.to_mesh_clear()
    dl = bm.verts.layers.deform.verify()
    gi = {g.name: g.index for g in base.vertex_groups}
    # The eyes: MPFB's own eye helpers give their centres and size.
    eyes = {}
    for side in ("l", "r"):
        pts = [v.co.copy() for v in bm.verts if gi.get(f"helper-{side}-eye") in v[dl]]
        c = sum(pts, Vector()) / len(pts)
        eyes[side] = (c, max((p - c).length for p in pts))
    lm["eye_l"], lm["eye_r"] = eyes["l"][0], eyes["r"][0]
    eye_rad = 0.5 * (eyes["l"][1] + eyes["r"][1])
    # Keep the body's own surface only; drop helpers, and the trunk and thighs the robe hides (the statue is hollow).
    names = {i: n for n, i in gi.items()}
    hidden = ("pelvis", "spine_01", "spine_02", "spine_03", "clavicle_l", "clavicle_r", "thigh_l", "thigh_r")
    kill = []
    for v in bm.verts:
        d = v[dl]
        if gi["body"] not in d or gi.get("HelperGeometry") in d or gi.get("JointCubes") in d:
            kill.append(v); continue
        bones = [(w, names[g]) for g, w in d.items() if names[g] in rig.pose.bones]
        if bones and max(bones)[1] in hidden:
            kill.append(v)
    bmesh.ops.delete(bm, geom=kill, context="VERTS")
    HIDE = {"calf": [], "upperarm": []}
    for v in bm.verts:
        d = v[dl]
        bones = [(w, names[g]) for g, w in d.items() if names[g] in rig.pose.bones]
        if bones:
            top = max(bones)[1]
            if top.startswith("calf"):
                HIDE["calf"].append(v)
            elif top.startswith("upperarm"):
                HIDE["upperarm"].append(v)

    # Into the king's space. The head is scaled on its own from a pivot in the neck, so the face keeps its form.
    z_chin0 = min(v.co.z for v in bm.verts if abs(v.co.x) < 0.012 and v.co.y < lm["head"].y - 0.055 and v.co.z > lm["neck_01"].z + 0.03)
    z_eye0 = lm["eye_l"].z
    s_h = (F_EYES - F_CHIN) * H / (z_eye0 - z_chin0)
    head_pts = [v.co for v in bm.verts if v.co.z > z_chin0 + 0.03 and abs(v.co.x) < 0.2]
    head_w0 = max(p.x for p in head_pts) - min(p.x for p in head_pts)
    s_hx = W_HEAD * H / head_w0
    z_piv0 = z_chin0 - 0.004
    piv = Vector((0.0, lm["head"].y, z_piv0))
    z_piv = F_CHIN * H - 0.004 * s_h
    z_neck = F_NECK_BASE * H

    def to_king(p):
        if p.z <= z_neck0:
            return Vector((p.x * s_b, p.y * s_b, (p.z - z_sole0) * s_b))
        if p.z >= z_piv0:
            return Vector((p.x * s_hx, piv.y * s_b + (p.y - piv.y) * s_hx, z_piv + (p.z - z_piv0) * s_h))
        t = (p.z - z_neck0) / (z_piv0 - z_neck0)
        ts = t * t * (3 - 2 * t)
        sx = s_b + (s_hx - s_b) * ts
        return Vector((p.x * sx, piv.y * s_b + (p.y - piv.y) * sx, z_neck + t * (z_piv - z_neck)))

    for v in bm.verts:
        v.co = to_king(v.co)
    lmk = {k: to_king(p) for k, p in lm.items()}
    # The skull is drawn in under the cap, whose base (0.125 H) is narrower than the head across the ears (0.138 H).
    zb0, zb1 = (F_BROW - 0.030) * H, (F_BROW - 0.004) * H
    half = max(abs(v.co.x) for v in bm.verts if v.co.z > zb1)
    k_in = min(1.0, (0.5 * W_CAP_BASE * H - 0.014) / half)
    for v in bm.verts:
        if v.co.z > zb0:
            t = min(1.0, (v.co.z - zb0) / (zb1 - zb0))
            v.co.x *= 1.0 + (k_in - 1.0) * t * t * (3 - 2 * t)
    # Follow-up 7: the skull's back is drawn in as well, so the cap round it is about as deep as it is wide (it was
    # 0.72 m deep at its top against 0.525 m across and read as a tall bucket from the aisle).
    hv = [v for v in bm.verts if v.co.z > F_CHIN * H]
    y_f, y_b = min(v.co.y for v in hv), max(v.co.y for v in hv)
    y_mid = 0.5 * (y_f + y_b)
    for v in hv:
        if v.co.y > y_mid:
            t = min(1.0, (v.co.z - F_CHIN * H) / (0.03 * H))
            v.co.y = y_mid + (v.co.y - y_mid) * (1.0 + (SKULL_BACK - 1.0) * t * t * (3 - 2 * t))
    lmk["eye_rad"] = eye_rad * s_hx
    sculpt_face(bm, lmk, H)
    del lmk["eye_rad"]
    # Follow-up 10: the fingers as thick as the sheet's. measure_sheet_7.py reads the pitch of the four fingers down the
    # fist on the rod: FINGER_SHEET of H. On the mesh a finger's thickness is twice the median distance of its middle
    # part's vertices (weighted to its second bone) from that bone's line; each finger is drawn in toward its bones'
    # lines by sheet / mesh (MPFB's own fingers, moved; nothing is made new).
    inv = {i: n for n, i in gi.items()}
    fing = {}
    for v in bm.verts:
        for gidx, wgt in v[dl].items():
            n = inv.get(gidx, "")
            if wgt > 0.0 and n[:-5] in ("index", "middle", "ring", "pinky") and n[-4:-2] in ("01", "02", "03"):
                fing.setdefault((n[:-5], n[-1]), []).append((v, n[-4:-2], wgt))
    def seg_foot(p, a, b):
        ab = b - a
        t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab))))
        return a + ab * t
    thick = {}
    for (finger, side), lst in fing.items():
        k1, k2, k3 = (lmk[f"kn{i}_{finger}_{side}"] for i in (1, 2, 3))
        tip = k3 + (k3 - k2) * 0.9
        dd = [(v.co - seg_foot(v.co, k2, k3)).length for v, bone, wgt in lst if bone == "02" and wgt > 0.6]
        if not dd:
            continue
        thick[(finger, side)] = 2.0 * sorted(dd)[len(dd) // 2]
    t_mean = sum(thick.values()) / max(1, len(thick))
    k_f = max(0.6, min(1.0, FINGER_SHEET * H / t_mean)) if thick else 1.0
    moved = {}
    for (finger, side), lst in fing.items():
        k1, k2, k3 = (lmk[f"kn{i}_{finger}_{side}"] for i in (1, 2, 3))
        tip = k3 + (k3 - k2) * 0.9
        for v, bone, wgt in lst:
            moved[v] = moved.get(v, 0.0) + wgt
        for v in {v for v, _, _ in lst}:
            w_all = min(1.0, moved[v])
            q = min((seg_foot(v.co, a, b2) for a, b2 in ((k1, k2), (k2, k3), (k3, tip))), key=lambda q: (v.co - q).length)
            v.co = q + (v.co - q) * (1.0 + (k_f - 1.0) * w_all)
        moved = {}
    print("K2 fingers: sheet %.4f H, mesh before %.4f H (%s), drawn in by %.3f" % (FINGER_SHEET, t_mean / H, ", ".join("%s_%s %.4f" % (k[0], k[1], t / H) for k, t in sorted(thick.items())), k_f))
    # Follow-up 14: the fingers' pitch. On the sheet the four fingers lie 0.018 H apart down the fist (the dark gaps
    # between them, measure_sheet_13.py); on the mesh their middle joints stood 0.026 H apart (0.0309, 0.0250,
    # 0.0222), the fingers thinner than their spacing. Each finger is drawn along the row of its middle joints to
    # an even pitch of FINGER_PITCH, round the row's middle; its root at the hand's knuckle stays. MPFB's own
    # fingers are moved, nothing is made new.
    for side in ("l", "r"):
        f4 = ("index", "middle", "ring", "pinky")
        if not all(f"kn2_{f}_{side}" in lmk and (f, side) in fing for f in f4):
            continue
        ks = [lmk[f"kn2_{f}_{side}"].copy() for f in f4]
        axis = (ks[3] - ks[0]).normalized()
        sp = [(k - ks[0]).dot(axis) for k in ks]
        mean, pitch0 = sum(sp) / 4.0, (sp[3] - sp[0]) / 3.0
        plane0 = sum(math.hypot(ks[i + 1].x - ks[i].x, ks[i + 1].z - ks[i].z) for i in range(3)) / 3.0
        tgt = FINGER_PITCH * H
        if pitch0 > tgt:
            for i, f in enumerate(f4):
                sh = mean + (i - 1.5) * tgt - sp[i]
                k1, k2 = lmk[f"kn1_{f}_{side}"], lmk[f"kn2_{f}_{side}"]
                ab = k2 - k1
                wsum = {}
                for v, bone, wgt in fing[(f, side)]:
                    wsum[v] = wsum.get(v, 0.0) + wgt
                for v, wv in wsum.items():
                    t = max(0.0, min(1.0, (v.co - k1).dot(ab) / max(1e-9, ab.dot(ab))))
                    v.co += axis * (sh * min(1.0, wv) * t * t * (3 - 2 * t))
                for key in (f"kn2_{f}_{side}", f"kn3_{f}_{side}", f"kt_{f}_{side}"):
                    if key in lmk:
                        lmk[key] = lmk[key] + axis * sh
        ks = [lmk[f"kn2_{f}_{side}"] for f in f4]
        plane1 = sum(math.hypot(ks[i + 1].x - ks[i].x, ks[i + 1].z - ks[i].z) for i in range(3)) / 3.0
        print("K2 fingers' pitch %s, drawn together: along the row before %.4f H, now %.4f H; in the front view's plane before %.4f H, now %.4f H (the sheet's 0.0180 H)"
              % (side, pitch0 / H, sum((ks[i + 1] - ks[i]).length for i in range(3)) / 3.0 / H, plane0 / H, plane1 / H))
    # Follow-up 7: knuckles. Each finger swells at its joints (most at the row of knuckles on the hand's back), so a
    # closed fist reads as fingers with joints and not as rolls. MPFB's own hand is moved along its own normals.
    bm.normal_update()
    joints = [(p, (0.042, KNUCKLE) if k.startswith("kn1") and "thumb" not in k else (0.028, 0.25 * KNUCKLE)) for k, p in lmk.items() if k.startswith("kn")]
    for v in bm.verts:
        if v.co.z < 0.5 * H or v.co.z > 0.75 * H or v.co.y > -0.25:
            continue
        push = 0.0
        for p, (rad, amp) in joints:
            q = (v.co - p).length / rad
            if q < 2.2:
                push = max(push, amp * math.exp(-q * q))
        if push:
            v.co += v.normal * push
    # Follow-up 13: the nails as form. On each finger's last part, on the side away from the palm (found from the
    # finger's own bend at its last joint), the nail's plate is laid flat and a little under the skin round it
    # (NAIL_SINK of the finger's half thickness there), so its root and its sides stand as a low step. MPFB's own
    # fingertip is moved; its place, its axes and its size go to the bake for the nail's groove in the normal map.
    nails = []
    for k in [k for k in lmk if k.startswith("kt_")]:
        rest = k[3:]
        kt, k3, k2 = lmk[k], lmk["kn3_" + rest], lmk["kn2_" + rest]
        u = (kt - k3).normalized(); L = (kt - k3).length
        bend = u - (k3 - k2).normalized()
        perp = bend - u * bend.dot(u)
        if perp.length < 0.03:
            continue
        dors = -perp.normalized(); side = u.cross(dors).normalized()
        loc = []
        for v in bm.verts:
            q = v.co - k3
            a = q.dot(u) / L
            if -0.2 < a < 1.25 and (q - u * q.dot(u)).length < 0.9 * L:
                loc.append((v, a, q.dot(side), q.dot(dors)))
        top = [c for _, a, b, c in loc if 0.35 < a < 1.0]
        if len(top) < 4:
            continue
        cmax = max(top); bmax = max(abs(b) for _, a, b, c in loc if 0.35 < a < 1.0)
        for v, a, b, c in loc:
            if 0.42 < a < 1.02 and c > 0.55 * cmax and abs(b) < 0.62 * bmax:
                v.co += dors * ((0.92 - NAIL_SINK) * cmax - c) * 0.85      # the plate: flat, under the skin's height
        nails += [*(k3 + u * (0.70 * L) + dors * (0.8 * cmax)), *u, *side, *dors, 0.30 * L, 0.62 * bmax]
    NAILS[:] = nails
    print(f"K2 nails: {len(nails) // 14} plates sunk by {NAIL_SINK} of the finger's half thickness")
    # Follow-up 8: nails, the creases at the joints and the toes' partings. MPFB's own hands and feet carry them, too
    # faintly to read at the statue's size: what stands out of the smoothed surface is made to stand out more
    # (each vertex is moved away from the mean of its neighbours, taken twice), on the hands and the feet only.
    tips = [(lmk[k], lmk["kn3_" + k[3:]]) for k in lmk if k.startswith("kt_")]
    zlo = min(v.co.z for v in bm.verts)
    sel = [v for v in bm.verts if (0.5 * H < v.co.z < 0.75 * H and v.co.y < -0.25) or v.co.z - zlo < 0.045 * H]
    idx = {v: i for i, v in enumerate(sel)}
    p0 = [v.co.copy() for v in sel]
    cur = list(p0)
    for _ in range(2):
        nxt = []
        for i, v in enumerate(sel):
            nb = [e.other_vert(v) for e in v.link_edges]
            acc = Vector((0, 0, 0))
            for w in nb:
                acc += cur[idx[w]] if w in idx else w.co
            nxt.append(acc / len(nb) if nb else cur[i])
        cur = nxt
    for i, v in enumerate(sel):
        dlt = p0[i] - cur[i]
        if dlt.length > 0.012:
            dlt *= 0.012 / dlt.length
        if p0[i].z > 0.3 * H:
            # follow-up 12: at the fingers' last parts (MPFB's own nails) more of it, so the nails read
            nail = any((p0[i] - tp).length < 0.8 * (tp - k3).length for tp, k3 in tips)
            v.co = p0[i] + dlt * (DETAIL_NAIL if nail else DETAIL_HAND)
        else:
            # follow-up 9: on the feet the toes and nails only; above them it fades out (it roughened the ankle)
            t = min(1.0, max(0.0, (p0[i].z - zlo - 0.020 * H) / (0.018 * H)))
            v.co = p0[i] + dlt * DETAIL * (1.0 - t * t * (3 - 2 * t))
    # Follow-up 9: the ankles. The calf is scaled broad and the foot on its own, and where their weights meet the
    # outline stepped in and out. The band from over the toes to under the hem is evened: each vertex goes part of
    # the way to the mean of its neighbours, a few times.
    band = []
    for v in bm.verts:
        zr = v.co.z - zlo
        if 0.018 * H < zr < F_HEM * H + 0.16:
            t = min(1.0, (zr - 0.018 * H) / (0.014 * H))
            band.append((v, t * t * (3 - 2 * t)))
    for _ in range(ANKLE_SMOOTH):
        new = []
        for v, wgt in band:
            nb = [e.other_vert(v).co for e in v.link_edges]
            new.append(v.co.lerp(sum(nb, Vector()) / len(nb), 0.5 * wgt) if nb else v.co.copy())
        for (v, _w8), c in zip(band, new):
            v.co = c
    # Soles exactly on z = 0 after the feet were enlarged.
    zmin = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= zmin
    for k in lmk:
        lmk[k].z -= zmin
    for i in range(2, len(NAILS), 14):
        NAILS[i] -= zmin
    # what the robe and the cape hide for good is not kept (the statue is hollow)
    gone = [v for v in HIDE["calf"] if v.co.z > F_HEM * H + 0.16] + [v for v in HIDE["upperarm"] if v.co.z > F_CAPE_BOT * H + 0.16]
    bmesh.ops.delete(bm, geom=gone, context="VERTS")
    for f in bm.faces:
        f.material_index = M_GOLD
        f.smooth = True
    bpy.data.objects.remove(base, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)
    info = {"s_b": s_b, "s_h": s_h, "s_hx": s_hx, "eye_rad": eye_rad * s_hx, "z_chin_built": F_CHIN * H - zmin}
    print("K2 body scales", info)
    return bm, lmk, info


def sculpt_face(bm, lmk, H):
    """Follow-up 7: the face's large form, by the sheet: a heavy brow over deep-set eyes, a long nose, lines beside
    the mouth, bags under the eyes. MPFB's own face is moved, nothing is made new; lengths are parts of the eyes'
    distance d. The figure faces -Y."""
    el, er = lmk["eye_l"], lmk["eye_r"]
    d = abs(el.x - er.x)
    ze = 0.5 * (el.z + er.z)
    front = [v for v in bm.verts if v.co.z > F_CHIN * H and v.co.y < lmk["head"].y]
    tip = min((v for v in front if abs(v.co.x) < 0.1 * d and ze - 1.3 * d < v.co.z < ze - 0.2 * d), key=lambda v: v.co.y).co.copy()
    z_base = tip.z - 0.14 * d
    g = lambda q: math.exp(-q * q)
    # Follow-up 13: broad cheeks. The head between the chin and the brow is made wider at the cheekbones' height
    # (most at 0.55 d under the eyes' line), the face's front fully, the ears and what lies behind them by 0.42 of it
    # (the sheet's head with its ears is 0.138 H wide, the mesh's 0.132 H); the cheeks' front also stands out fuller.
    y_ear0 = lmk["head"].y
    def cheek_w(zf):
        xs = [abs(v.co.x) for v in front if abs(v.co.z - zf * H) < 0.004 * H and v.co.y < y_ear0 - 0.3 * d]
        return 2.0 * max(xs) / H if xs else 0.0
    cw0 = cheek_w(0.870)
    for v in bm.verts:
        p = v.co
        if not (F_CHIN * H < p.z < ze + 0.6 * d) or abs(p.x) < 0.30 * d:
            continue
        wz = g((p.z - (ze - 0.55 * d)) / (0.42 * d))
        t = min(1.0, max(0.0, (abs(p.x) - 0.30 * d) / (0.55 * d)))
        wy = 1.0 if p.y < y_ear0 - 0.5 * d else max(0.42, 1.0 - 0.58 * (p.y - (y_ear0 - 0.5 * d)) / (0.5 * d))
        p.x += math.copysign(CHEEK_WIDE * d * wz * t * t * (3 - 2 * t) * wy, p.x)
        if p.y < y_ear0 - 0.5 * d:
            p.y -= CHEEK_FULL * d * wz * g((abs(p.x) - 0.62 * d) / (0.30 * d))
    print("K2 cheeks: the face's width at 0.870 H before %.4f H, now %.4f H (the sheet's gold face there 0.1177 H)" % (cw0, cheek_w(0.870)))
    for v in front:
        p = v.co
        ax = abs(p.x)
        dy = dz = 0.0
        # the nose: longer, its tip lower and further forward
        wn = g(ax / (0.30 * d)) * g((p.z - tip.z) / (0.34 * d)) * g((p.y - tip.y) / (0.45 * d))
        dz -= NOSE_LONG * d * wn; dy -= 0.10 * d * wn
        # the brow: a heavy ridge that overhangs the eyes, knitted over the nose
        wx = 1.0 if ax < 1.0 * d else max(0.0, 1.0 - (ax - 1.0 * d) / (0.45 * d))
        wb = g((p.z - (ze + 0.36 * d)) / (0.20 * d)) * wx
        dy -= BROW_OUT * d * wb * (1.0 + 0.35 * g(ax / (0.22 * d))); dz -= 0.06 * d * wb
        # the sockets: lids and eyes set back under the ridge
        for e in (el, er):
            ws = g(math.hypot((p.x - e.x) / (0.44 * d), (p.z - e.z) / (0.27 * d)))
            dy += EYE_IN * d * ws
            # the bag under the eye: a groove along its lower rim
            if p.z < e.z - 0.10 * d:
                r = math.hypot(p.x - e.x, (p.z - e.z) * 1.25)
                dy += 0.035 * d * g((r - 0.50 * d) / (0.08 * d))
        # the lines beside the mouth: from the nose's wing down and outward
        ax0, az0, ax1, az1 = 0.33 * d, z_base + 0.06 * d, 0.66 * d, z_base - 0.80 * d
        ux, uz = ax1 - ax0, az1 - az0
        t = max(0.0, min(1.0, ((ax - ax0) * ux + (p.z - az0) * uz) / (ux * ux + uz * uz)))
        dist = math.hypot(ax - (ax0 + ux * t), p.z - (az0 + uz * t))
        wf = g(dist / (0.085 * d))
        dy += FOLD_IN * d * wf
        # the cheek beside the line stands out a little, so the line reads as a fold
        dy -= 0.030 * d * g((dist - 0.20 * d) / (0.10 * d)) * (1.0 if ax > ax0 + ux * t else 0.0) * g((p.z - (az0 - 0.2 * d)) / (0.5 * d))
        p.y += dy; p.z += dz
    # Follow-up 12: the lids, shaped again from MPFB's own, by measure. Until then the upper lid's roll and the lower
    # lid's rim were two bands round the eye's centre that ran on over both corners: there they met, and the corner's
    # skin stood out before the eyeball as a small tongue (seen in the clay; with LID_OUT 0 it is gone). Now the
    # opening is measured on the mesh first (rays from the front that reach the eyeball's place between the lids): its corners
    # and, at each place across, its upper and lower edge. The rolls follow those edges and end before the corners, so
    # the corners' vertices stay where MPFB's base has them.
    r_eye = lmk["eye_rad"]
    bm.normal_update(); bm.faces.ensure_lookup_table()
    tree = BVHTree.FromBMesh(bm)
    step = 0.01 * d
    EYES_MEASURE.clear()
    for nm, e in (("l", el), ("r", er)):
        cy_ball = e.y + (EYE_IN * 0.93 - EYE_FULL) * d      # where the eyeball will stand (see the end of this function)
        cols = {}
        for ix in range(-40, 41):
            zs = []
            for iz in range(-40, 41):
                q = r_eye * r_eye - (ix * step) ** 2 - (iz * step) ** 2
                if q <= 0.0:
                    continue
                hit = tree.ray_cast(Vector((e.x + ix * step, e.y - 1.0, e.z + iz * step)), Vector((0, 1, 0)))[0]
                if hit is None or hit.y > cy_ball - math.sqrt(q):      # the eyeball shows here from the front
                    zs.append(iz)
            best, cur = [], []
            for iz in zs:
                if cur and iz != cur[-1] + 1:
                    cur = []
                cur.append(iz)
                if len(cur) > len(best):
                    best = list(cur)
            if len(best) >= 2:
                cols[ix] = (e.z + best[0] * step, e.z + best[-1] * step)
        if len(cols) < 8:
            print("K2 eye", nm, "opening not found, lids left as MPFB's"); continue
        # the widest unbroken run of open places across
        runs, cur = [], []
        for ix in sorted(cols):
            if cur and ix != cur[-1] + 1:
                runs.append(cur); cur = []
            cur.append(ix)
        runs.append(cur)
        run = max(runs, key=len)
        x0, x1 = e.x + run[0] * step, e.x + run[-1] * step
        xc, hw = 0.5 * (x0 + x1), 0.5 * (x1 - x0)
        h_open = max(cols[i][1] - cols[i][0] for i in run)
        EYES_MEASURE[nm] = {"width": x1 - x0, "height": h_open, "d": d}
        def edges(x):
            i = min(run[-1], max(run[0], int(round((x - e.x) / step))))
            return cols[i]
        sm = lambda t: t * t * (3 - 2 * t)
        # Follow-up 14: the opening to the sheet's, as the front, level view has it (these rays are that view). Both
        # edges are drawn together in height, the upper lid most; only the lids' outer skin is then laid before the
        # eyeball, the inner rims stay behind it (in follow-up 13 they were pushed out too and crumpled).
        tgt = (LID_OPEN + LID_OPEN_TRIM) * d      # trimmed by what measure_eyes_14.py reads on the mesh after the lids' shaping
        if LID_OPEN > 0.0 and h_open > tgt:
            newc = {}
            for i in run:                 # the opening keeps its width: only where it is higher than the sheet's it is drawn together
                zl, zu = cols[i]
                cut = max(0.0, (zu - zl) - tgt)
                newc[i] = (zl + LID_LOW_SHARE * cut, zu - (1 - LID_LOW_SHARE) * cut)
            for v in front:
                p = v.co
                if abs(p.x - xc) > hw or abs(p.z - e.z) > 0.5 * d:
                    continue
                i = min(run[-1], max(run[0], int(round((p.x - e.x) / step))))
                (zl, zu), (nl, nu) = cols[i], newc[i]
                if p.z >= 0.5 * (zl + zu):
                    dzv = -(zu - nu) * (1.0 if p.z <= zu else g((p.z - zu) / (0.16 * d)))
                else:
                    dzv = (nl - zl) * (1.0 if p.z >= zl else g((zl - p.z) / (0.10 * d)))
                q0 = r_eye * r_eye - (p.x - e.x) ** 2 - (p.z - e.z) ** 2
                outer_skin = v.normal.y < -0.15 and (q0 <= 0.0 or p.y <= cy_ball - math.sqrt(q0) + 0.003)   # not the rim, not the socket behind the ball
                p.z += dzv
                if outer_skin and abs(dzv) > 1e-5:
                    q = (r_eye + 0.003) ** 2 - (p.x - e.x) ** 2 - (p.z - e.z) ** 2
                    if q > 0.0:
                        p.y = min(p.y, cy_ball - math.sqrt(q))
            cols.update(newc)
            print("K2 eye %s: opening drawn from %.3f d to %.3f d high in the front view" % (nm, h_open / d, tgt / d))
        for v in front:
            p = v.co
            if abs(p.x - xc) > 2.2 * hw or abs(p.z - e.z) > 0.5 * d:
                continue
            u = abs(p.x - xc) / hw
            wx = 1.0 - sm(min(1.0, max(0.0, (u - LID_REACH[0]) / (LID_REACH[1] - LID_REACH[0]))))   # the rolls end before the corners
            wide = g((p.x - xc) / (0.34 * d))
            z_lo, z_up = edges(p.x)
            dy = dz = 0.0
            # Follow-up 13: the upper lid as a plate with its crease by the sheet's measure (LID_PLATE: 0.094 d from
            # the lid's edge to the dark line under the brow; until then the crease lay 0.16 d over the edge). A
            # first try drew both edges together to the sheet's opening and laid the lids on the eyeball's dome: at
            # 0.12 d the eyes read shut from the aisle, and the lids' inner rims came out before the eyeball as
            # crumpled patches; taken out. The opening stays as measured on the mesh.
            dy -= LID_OUT * d * wx * g((p.z - (z_up + 0.040 * d)) / (0.045 * d))            # the upper lid's plate, a roll
            wl = wx * g((p.z - (z_up + 0.030 * d)) / (0.075 * d))
            dz -= LID_DROP * d * wl; dy -= 0.35 * LID_DROP * d * wl                          # its edge a little down over the ball
            dy += LID_CREASE * d * wide * g((p.z - (z_up + (LID_PLATE + 0.03) * d)) / (0.045 * d))   # the crease over it, under the brow
            # follow-up 14: hooded: the brow's skin hangs as a fold over the lid's plate, heaviest at the outer half
            outer = min(1.0, max(0.0, 0.5 + 0.5 * (p.x - xc) / hw * (1.0 if e.x > 0 else -1.0)))
            wh = wide * (0.55 + 0.45 * outer) * g((p.z - (z_up + (LID_PLATE + 0.085) * d)) / (0.050 * d))
            dy -= LID_HOOD * d * wh
            dy -= LID_LOW * LID_OUT * d * wx * g((p.z - (z_lo - 0.035 * d)) / (0.040 * d))   # the lower lid's rim
            dy += 0.7 * LID_CREASE * d * wide * g((p.z - (z_lo - 0.120 * d)) / (0.045 * d))  # the crease under it
            p.y += dy; p.z += dz
        # Follow-up 14: the lids' outer skin is evened in depth only (each vertex toward the mean of its neighbours,
        # three times), so the drawn lids keep their outline in the front view and lose their small crumples.
        zone = [v for v in front if abs(v.co.x - xc) < 0.92 * hw and abs(v.co.z - e.z) < 0.34 * d and v.normal.y < -0.15]   # not the corners: they stay MPFB's
        zset = set(zone)
        for _ in range(3):
            ny = {}
            for v in zone:
                nb = [e2.other_vert(v) for e2 in v.link_edges]
                nb = [q for q in nb if q in zset]
                if len(nb) >= 3:
                    ny[v] = 0.5 * v.co.y + 0.5 * sum(q.co.y for q in nb) / len(nb)
            for v, y in ny.items():
                q = (r_eye + 0.003) ** 2 - (v.co.x - e.x) ** 2 - (v.co.z - e.z) ** 2
                z_lo, z_up = edges(v.co.x)
                inside = z_lo + 0.01 * d < v.co.z < z_up - 0.01 * d
                v.co.y = y if (q <= 0.0 or inside) else min(y, cy_ball - math.sqrt(q))
        print("K2 eye %s: opening %.3f of the eyes' distance wide, %.3f high (before the lids' shaping)" % (nm, (x1 - x0) / d, h_open / d))
    # Follow-up 12: the nose's base to the sheet's (NOSE_BASE_SHEET of H; on the mesh it lay 0.012 H lower). The face
    # between the eyes' line and the chin is moved in height only: the lower lids and the chin stay, the nose's base
    # goes to the sheet's, what lies between follows evenly; toward the ears it fades out. (A first try raised the
    # nose's tip alone, NOSE_LONG -0.22, which shortens the nose; this moves the lower face as one and keeps its length.)
    # NOSE_LIFT_GAIN: the base as the moustache's step measures it on the mesh rose by 0.0104 H for 0.0132 H moved (the band starts under the lower lids).
    z_eye, z_chin, z_b0 = ze - 0.35 * d, F_CHIN * H, z_base   # from under the lower lids and their bags, so the lids stay
    lift = (NOSE_BASE_SHEET * H - z_b0) * NOSE_LIFT_GAIN
    y_f = min(v.co.y for v in front); y_ear = lmk["head"].y
    for v in front:
        p = v.co
        if not (z_chin < p.z < z_eye):
            continue
        t = (z_eye - p.z) / (z_eye - z_b0) if p.z > z_b0 else (p.z - z_chin) / (z_b0 - z_chin)
        wy = min(1.0, max(0.0, (y_ear - p.y) / (0.45 * (y_ear - y_f))))
        p.z += lift * t * wy * wy * (3 - 2 * wy)
    print("K2 nose: base on the mesh %.4f H, the sheet's %.4f H, moved by %.4f H" % (z_b0 / H, NOSE_BASE_SHEET, lift / H))
    # Follow-up 14: the jaw narrows under the ears, as the sheet's (the head's width between the neck and the ears'
    # lower end, most at 0.845 H).
    def jaw_w(zf):
        xs = [abs(v.co.x) for v in bm.verts if abs(v.co.z - zf * H) < 0.004 * H and v.co.y < y_ear0 - 0.3 * d]
        return 2.0 * max(xs) / H if xs else 0.0
    jw0 = (jaw_w(0.855), jaw_w(0.862))
    for v in bm.verts:
        p = v.co
        if not (0.790 * H < p.z < 0.876 * H) or abs(p.x) > 1.25 * d:   # follow-up 15: 1.1 d to 1.25 d: the skin before the ears' roots too (it stood 0.120 H wide at 0.850 H)
            continue
        if p.z > 0.845 * H:
            t = (0.876 * H - p.z) / (0.031 * H)
        else:
            t = (p.z - 0.790 * H) / (0.055 * H)
        t = max(0.0, min(1.0, t)); t = t * t * (3 - 2 * t)
        side = min(1.0, abs(p.x) / (0.45 * d)); side = side * side * (3 - 2 * side)   # the face's middle stays
        p.x *= 1.0 - JAW_IN * t * side
    print("K2 jaw: the head's width before the ears at 0.855 / 0.862 H: before %.4f / %.4f H, now %.4f / %.4f H (the sheet's outline 0.1117 / 0.1005 to 0.1057 H)"
          % (jw0[0], jw0[1], jaw_w(0.855), jaw_w(0.862)))
    # Follow-up 15: the ears. Their lobes hung to 0.845 H (the sheet's ears end at 0.865 to 0.870 H, and the beard's
    # outline lies under them); the lower part of each ear is drawn up to EAR_END, and the ears stand EAR_WIDE wider.
    x_in, z_top = 0.0550 * H, 0.885 * H
    lo0 = min((v.co.z for v in bm.verts if abs(v.co.x) > x_in + 0.004 * H and 0.80 * H < v.co.z < z_top and v.co.y > y_ear0 - 0.5 * d), default=z_top)
    k_ear = min(1.0, (z_top - EAR_END * H) / max(1e-6, z_top - lo0))
    n_ear = 0
    for v in bm.verts:
        p = v.co
        if abs(p.x) <= x_in or not (0.80 * H < p.z < 0.93 * H) or p.y < y_ear0 - 0.5 * d:
            continue
        wgt = min(1.0, (abs(p.x) - x_in) / (0.004 * H)); wgt = wgt * wgt * (3 - 2 * wgt)
        if p.z < z_top:
            p.z += wgt * ((z_top - (z_top - p.z) * k_ear) - p.z)
        if p.z < EAR_END * H:      # what still lies under the ears' end beside the jaw is drawn in to the jaw's width
            kx = min(1.0, (EAR_END * H - p.z) / (0.008 * H))
            p.x = math.copysign(x_in + (abs(p.x) - x_in) * (1.0 - 0.85 * kx), p.x)
        else:
            p.x += math.copysign((abs(p.x) - x_in) * EAR_WIDE, p.x)
        n_ear += 1
    print("K2 ears: lower end from %.4f H to %.4f H (%d vertices); the head with its ears now %.4f H"
          % (lo0 / H, EAR_END, n_ear, 2.0 * max(abs(v.co.x) for v in bm.verts if 0.85 * H < v.co.z < 0.93 * H and v.co.y > y_ear0 - 0.5 * d) / H))
    # Follow-up 16: the gold between the beard's upper edge and the ears' lower end, to the sheet's 0.106 H at
    # 0.865 H (0.120 H until then): the head's sides are drawn in there, whole from 0.861 to 0.866 H, fading to
    # nothing at 0.856 H and at EAR_END.
    x_neck = 0.5 * NECK_GOLD * H
    for v in bm.verts:
        p = v.co
        if abs(p.x) <= x_neck or not (0.856 * H < p.z < EAR_END * H):
            continue
        if p.z < 0.861 * H:
            wz = (p.z - 0.856 * H) / (0.005 * H)
        elif p.z > 0.866 * H:
            wz = (EAR_END * H - p.z) / ((EAR_END - 0.866) * H)
        else:
            wz = 1.0
        wz = max(0.0, min(1.0, wz)); wz = wz * wz * (3 - 2 * wz)
        p.x = math.copysign(x_neck + (abs(p.x) - x_neck) * (1.0 - 0.92 * wz), p.x)
    print("K2 the gold at 0.865 H: %.4f H (the sheet 0.1057 H)" % (2.0 * max(abs(v.co.x) for v in bm.verts if abs(v.co.z - 0.865 * H) < 0.002 * H) / H))
    # Follow-up 17: the forehead's lines as form (see FOREHEAD_LINES).
    in_reg = lambda q: abs(q.x) < FOREHEAD_REACH * d and q.y < el.y + 0.5 * d
    for zf in FOREHEAD_LINES:
        for off in (-FOREHEAD_LINE_HALF, 0.0, FOREHEAD_LINE_HALF):
            reg = [f for f in bm.faces if all(in_reg(v.co) and ze + 0.15 * d < v.co.z < 0.96 * H for v in f.verts)]
            geom = list({v for f in reg for v in f.verts}) + list({e for f in reg for e in f.edges}) + reg
            bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=Vector((0.0, 0.0, (zf + off) * H)), plane_no=Vector((0.0, 0.0, 1.0)), clear_inner=False, clear_outer=False)
    cutv = []
    for v in bm.verts:
        if not in_reg(v.co):
            continue
        for zf, part in zip(FOREHEAD_LINES, FOREHEAD_LINE_PART):
            for off in (-FOREHEAD_LINE_HALF, 0.0, FOREHEAD_LINE_HALF):
                if abs(v.co.z - (zf + off) * H) < 2e-5:
                    cutv.append((v, part if off == 0.0 else 0.0))
    # Follow-up 18: every vertex of the cut region is moved by the grooves' own profile at its height (a triangle
    # over each line: full depth at the foot, none at the shoulders), not the cut vertices alone: an old vertex of
    # the mesh that lies inside a groove stood as a tick in the line when it stayed. The wave lifts the whole band.
    z_lo, z_hi = (FOREHEAD_LINES[0] - FOREHEAD_LINE_HALF) * H, (FOREHEAD_LINES[-1] + FOREHEAD_LINE_HALF) * H
    in_all = lambda v: all(in_reg(u.co) and ze + 0.15 * d < u.co.z < 0.96 * H for f in v.link_faces for u in f.verts)
    moves = []
    for v in bm.verts:
        if not (in_reg(v.co) and z_lo - 0.003 * H < v.co.z < z_hi + 0.003 * H) or not in_all(v):
            continue   # a vertex on the region's own border (a face beside it was not cut) stays
        q = abs(v.co.x) / d
        k = max(0.0, min(1.0, (q - 0.38) / 0.26)); fade = 1.0 - k * k * (3 - 2 * k)
        deep = sum(part * max(0.0, 1.0 - abs(v.co.z - zf * H) / (FOREHEAD_LINE_HALF * H)) for zf, part in zip(FOREHEAD_LINES, FOREHEAD_LINE_PART))
        e = max(0.0, min(1.0, min(v.co.z - (z_lo - 0.003 * H), (z_hi + 0.003 * H) - v.co.z) / (0.003 * H))); env = e * e * (3 - 2 * e)
        moves.append((v, FOREHEAD_LINE_DEEP * min(1.0, deep) * fade, FOREHEAD_WAVE * H * math.exp(-((q - 0.45) / 0.30) ** 2) * fade * env))
    for v, dy, dz in moves:
        v.co.y += dy; v.co.z += dz
    # a cut that passed beside a vertex left slivers without area, whose normals stood as dark notches at the lines'
    # ends: the vertices closer than 0.6 mm are welded and what has no area is dissolved
    n_cut, n_foot = len(cutv), sum(1 for _, f in cutv if f)
    near = [v for v in bm.verts if in_reg(v.co) and ze + 0.15 * d < v.co.z < 0.96 * H]
    del cutv
    bmesh.ops.remove_doubles(bm, verts=near, dist=0.0006)
    bmesh.ops.dissolve_degenerate(bm, dist=0.0002, edges=[e for e in bm.edges if all(in_reg(v.co) and ze + 0.15 * d < v.co.z < 0.96 * H for v in e.verts)])
    bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); bm.normal_update()
    del FOREHEAD_W[:]
    FOREHEAD_W.extend([(zf * H - ze) / d for zf in FOREHEAD_LINES] + [FOREHEAD_WAVE * H / d])
    print("K2 forehead lines: %d vertices on the cuts, %d at the grooves' feet" % (n_cut, n_foot))
    for k in ("eye_l", "eye_r"):
        # the eyeball goes back with its socket, a little less than the lids, so it stands full between them
        lmk[k] = lmk[k] + Vector((0.0, EYE_IN * d * 0.93 - EYE_FULL * d, 0.0))
    print("K2 face: eyes' distance %.3f m, nose tip z %.3f H" % (d, tip.z / H))


# ----------------------------------------------------------------------------------------------
# Step B. The head-dress: one closed cap, its rim cut as a band, two coiled ram's horns.
# ----------------------------------------------------------------------------------------------
def make_headdress(bm, H, body_bvh, lmk):
    head_c = Vector((0.0, 0.5 * (lmk["eye_l"].y + lmk["head"].y) + 0.03, 0.0))
    z0, z1 = F_CAP_EDGE * H, 1.0 * H
    # the head at brow height, measured on the mesh, so the cap stays outside it
    ring_r = []
    N = 40
    for k in range(N):
        a = 2 * math.pi * k / N
        d = Vector((math.sin(a), -math.cos(a), 0.0))
        hit = body_bvh.ray_cast(Vector((head_c.x, head_c.y, z0 + 0.02)) + d * 2.0, -d)
        ring_r.append((2.0 - hit[3]) if hit[0] is not None else 0.2)
    rx_s, rx_t = 0.5 * W_CAP_BASE * H, 0.5 * W_CAP_TOP * H
    r_front, r_back = ring_r[0], ring_r[N // 2]
    for dz in (-0.05, -0.02, 0.0, 0.05):                 # the brow ridge stays inside the cap's front
        for dx in (-0.08, 0.0, 0.08):
            hit = body_bvh.ray_cast(Vector((head_c.x + dx, head_c.y - 2.0, z0 + dz)), Vector((0, 1, 0)))
            if hit[0] is not None:
                r_front = max(r_front, 2.0 - hit[3] + 0.012)
    head_c.y += 0.5 * (r_back - r_front)                 # the cap sits round the skull, its front just before the brow
    depth = 0.5 * (r_front + r_back) + 0.022
    # (height above the lower edge / cap height, half-width as a part of the top's): a low drum that flares a little,
    # its upper edge rounded, closed by a low dome; no rim, no visor. The lower edge arches over the brow as on the
    # sheet (measure_sheet_2.py: 0.937 in the middle, 0.929 to 0.932 at the sides; the brow line is F_BROW).
    # Follow-up 7: the drum ends in a crisp edge at 0.982 H (measure_sheet_2.py: the width is full up to there), and
    # the dome over it is low: 0.994 to 0.997 at 0.034 H from the middle, 0.989 to 0.991 at 0.052 H (the sheet's
    # outline of the top). Until then the full width ran up to 0.988 and the top read as a tall, rounded block.
    prof = [(-0.05, None), (0.0, None), (0.30, None), (0.58, None), (0.715, 1.0), (0.745, 0.985), (0.80, 0.90),
            (0.86, 0.72), (0.935, 0.47), (0.98, 0.26), (1.0, 0.10)]
    arch = CAP_ARCH * H
    rings = []
    for hgt, fx in prof:
        if fx is None:
            rx = rx_s + (rx_t - rx_s) * max(0.0, hgt) / 0.715 - (0.02 if hgt < 0 else 0.0)
        else:
            rx = rx_t * fx
        rx = max(rx, 0.03)
        ry = depth * (rx / rx_s) ** 0.6
        ring = []
        for k in range(N):
            a = 2 * math.pi * k / N
            c, s = math.cos(a), math.sin(a)
            z_low = z0 + arch * max(0.0, c) ** 2            # the front of the lower edge stands a little higher
            z = z_low + hgt * (z1 - z_low) if hgt >= 0 else z_low + hgt * (z1 - z0)
            e = 2.25  # a soft square in plan, rounder than before (2.6), so its corners do not swell the cap seen from the aisle
            ring.append(Vector((head_c.x + rx * math.copysign(abs(s) ** (2 / e), s), head_c.y - ry * math.copysign(abs(c) ** (2 / e), c), z)))
        rings.append(ring)
    loft(bm, rings, cap0=True, cap1=True)
    global _CAP_PTS
    _CAP_PTS = [p.copy() for ring in rings for p in ring]     # for the table: the cap's own points
    global _CAP_EDGE
    _CAP_EDGE = {"middle": rings[1][0].z, "sides": rings[1][N // 4].z, "width": max(p.x for p in rings[1]) - min(p.x for p in rings[1])}
    # Horns: one open curve each, through the sheet's points, going back as it goes so the tip's sweep passes
    # behind the first turn; ribs run across it.
    def cr(p0, p1, p2, p3, t):
        return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
    ctrl = [Vector((x, 0.0, z)) for x, z in HORN_PTS]
    ctrl = [ctrl[0] * 2 - ctrl[1]] + ctrl + [ctrl[-1] * 2 - ctrl[-2]]
    line, line_r, line_f = [], [], []
    for i in range(1, len(ctrl) - 2):
        for j in range(24):
            line.append(cr(ctrl[i - 1], ctrl[i], ctrl[i + 1], ctrl[i + 2], j / 24))
            line_r.append(HORN_RAD[i - 1] + (HORN_RAD[i] - HORN_RAD[i - 1]) * j / 24)
            line_f.append(HORN_FWD[i - 1] + (HORN_FWD[i] - HORN_FWD[i - 1]) * j / 24)
    line.append(ctrl[-2]); line_r.append(HORN_RAD[-1]); line_f.append(HORN_FWD[-1])
    # Follow-up 8: the ridges at the sheet's pitch. The line is cut again by its length, three rings a ridge: two on
    # the ridge's broad back, one in the narrow groove behind it.
    acc = [0.0]
    for i in range(1, len(line)):
        acc.append(acc[-1] + (line[i] - line[i - 1]).length)
    step, u, k = HORN_RIDGE / 3.0, 0.0, 0
    l2, r2, f2 = [], [], []
    while u < acc[-1]:
        while acc[k + 1] < u:
            k += 1
        t = (u - acc[k]) / max(1e-9, acc[k + 1] - acc[k])
        l2.append(line[k].lerp(line[k + 1], t)); r2.append(line_r[k] + (line_r[k + 1] - line_r[k]) * t)
        f2.append(line_f[k] + (line_f[k + 1] - line_f[k]) * t)
        u += step
    line, line_r, line_f = l2 + [line[-1]], r2 + [line_r[-1]], f2 + [line_f[-1]]
    for sg in (1.0, -1.0):
        pts, rad = [], []
        n = len(line) - 1
        for i, q in enumerate(line):
            t = i / n
            y = head_c.y + HORN_BACK * H - HORN_FWD_K * line_f[i] * H     # the sweep passes before the first turn's outer leg, as on the sheet
            pts.append(Vector((sg * q.x * H, y, q.z * H)))
            rr = line_r[i] * H     # half the sheet's thickness at this point of the horn
            rad.append(rr * (0.915 if i % 3 == 2 else 1.03))   # the horn's ridges, each with a groove behind it
        tube(bm, pts, rad, segs=10, cap=True, deep=HORN_DEEP)   # a ram's horn is deeper than it is thick seen from the front
    return {"cap_centre": head_c, "cap_rx_base": rx_s, "cap_rx_top": rx_t, "cap_depth": depth}


# ----------------------------------------------------------------------------------------------
# Step C. The beard and moustache: a long squared beard with a cleft foot, outside the face.
# ----------------------------------------------------------------------------------------------
def beard_on_jaw(bm, H, lmk, part_layer, body_id):
    """Follow-up 14: the beard rises to the ears. The head's own skin on the jaw and the lower cheeks, under the
    sheet's line and before the ears, is cut along that line and becomes beard: the beard's stone, standing a little
    out of the gold. (Until then the beard was a block before the chin, and the gold jaw showed beside and behind it.)"""
    (x0, z0), (x1, z1) = BEARD_LINE
    y_ear = lmk["head"].y
    zmin, ztop = 0.790 * H, BEARD_LINE_TOP * H
    def head_geom():
        return [f for f in bm.faces if f[part_layer] == body_id and f.material_index == M_GOLD
                and zmin - 0.02 * H < f.calc_center_median().z < 0.90 * H and f.calc_center_median().y < y_ear + 0.02]
    for sg in (1.0, -1.0):
        n = Vector((sg * (z1 - z0), 0.0, -(x1 - x0))).normalized()
        fs = [f for f in head_geom() if sg * f.calc_center_median().x > 0.0]
        geom = fs + list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=Vector((sg * x0 * H, 0.0, z0 * H)), plane_no=n)
    fs = head_geom()
    geom = fs + list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts})
    bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=Vector((0.0, 0.0, ztop)), plane_no=Vector((0, 0, 1)))
    slope = (z1 - z0) / (x1 - x0)
    n_f = 0
    for f in head_geom():
        c = f.calc_center_median(); xa = abs(c.x) / H
        if xa < x0 - 0.004 or c.z < zmin or c.z > ztop or c.y > y_ear - 0.012 or xa > BEARD_JAW_OUT:
            continue
        if c.z / H > z0 + (xa - x0) * slope:
            continue
        f.material_index = M_BEARD; n_f += 1
    # Follow-up 15: the jaw's beard in strands, no smooth panel: its faces are cut finer (two cuts an edge) and
    # raised in upright ridges, JAW_STRAND_PITCH from ridge to ridge round the jaw, as the beard's own strands.
    panel = [f for f in bm.faces if f.material_index == M_BEARD and f[part_layer] == body_id]
    bmesh.ops.subdivide_edges(bm, edges=list({e for f in panel for e in f.edges}), cuts=1, use_grid_fill=True)
    bm.normal_update()
    for v in bm.verts:
        fl = v.link_faces
        if fl and all(f.material_index == M_BEARD and f[part_layer] == body_id for f in fl):
            arc = math.atan2(v.co.x, -(v.co.y - y_ear)) * 0.19      # the way round the jaw, m (the jaw's radius about 0.19 m)
            v.co += v.normal * (BEARD_ON_JAW + JAW_STRAND * math.sin(2 * math.pi * arc / JAW_STRAND_PITCH))
    n_f = sum(1 for f in bm.faces if f.material_index == M_BEARD and f[part_layer] == body_id)
    print("K2 beard on the jaw: %d faces of the head's own skin are beard now" % n_f)


def make_beard(bm, H, body_bvh, lmk):
    zt_side, zt_mid = F_BEARD_TOP * H, (F_CHIN + 0.020) * H
    zb = F_BEARD_BOT * H
    hw_top, hw_bot = 0.5 * 0.104 * H, 0.5 * SW["beard"] * H * 0.95   # the jaw's own beard (beard_on_jaw) makes the outline beside it   # follow-up 14: the sheet's blue is 0.110 to 0.1134 H wide at 0.830 to 0.855 H
    eye_y = lmk["eye_l"].y
    chin_hit = body_bvh.ray_cast(Vector((0, -3, F_CHIN * H + 0.03)), Vector((0, 1, 0)))
    y_chin = chin_hit[0].y if chin_hit[0] is not None else eye_y - 0.1
    prof = []
    for i in range(60):
        z = (0.870 - 0.001 * i) * H
        hit = body_bvh.ray_cast(Vector((0.0, -3.0, z)), Vector((0, 1, 0)))
        if hit[0] is not None:
            prof.append((hit[0].y, z))
    i_tip = min(range(len(prof)), key=lambda i: prof[i][0])
    # the nose's base: 0.14 of the eyes' distance under its tip, as sculpt_face takes it
    f_sub = (prof[i_tip][1] - 0.14 * abs(lmk["eye_l"].x - lmk["eye_r"].x)) / H
    dz = max(-0.015, min(0.004, f_sub - MOUSTACHE_NOSE_BASE))
    # Follow-up 10: the beard joins the moustache at both sides. Its upper edge lies low under the mouth, between
    # the moustache's hanging ends (the gold chin shows there), rises to the moustache's corner beside the mouth, and
    # runs on up to the ears, as on the sheet.
    xc0, xc1 = BEARD_GAP[0], BEARD_GAP[1]
    zt_mid = (F_CHIN + BEARD_UNDER_LIP + 0.5 * dz) * H
    z_corner = (BEARD_GAP[2] + dz) * H
    NU, NV = 73, 12     # follow-up 17: 14 rows to 12 (triangles for the forehead's lines)
    #    # follow-up 16: four columns a strand (two until then: a zigzag) #  # 18 strands across, each a ridge between two grooves (follow-up 7: 12 straight ones read as a board)
    grid = []
    for iv in range(NV + 1):
        v = iv / NV
        row = []
        for iu in range(NU):
            u = -1 + 2 * iu / (NU - 1)
            xa = abs(u) * hw_top / H
            if xa <= xc0:
                zt = zt_mid
            elif xa <= xc1:
                k = (xa - xc0) / (xc1 - xc0)
                zt = zt_mid + (z_corner - zt_mid) * k * k * (3 - 2 * k)
            else:   # follow-up 14: by the sheet's line, up to the ears' height
                zt = min(BEARD_LINE_TOP * H, z_corner + (xa - xc1) * H * (BEARD_LINE[1][1] - BEARD_LINE[0][1]) / (BEARD_LINE[1][0] - BEARD_LINE[0][0]))
            cleft = 0.003 * H * math.exp(-(u / 0.10) ** 2) - 0.003 * H * (1 - abs(u))
            z = zt + (zb + cleft - zt) * v
            hw = hw_top + (hw_bot - hw_top) * v ** 0.7
            # the strands wave from side to side as they fall, row after row, as on the sheet
            x = u * hw + 0.0028 * H * math.sin(2 * math.pi * 2.7 * v + 1.1 * math.pi * u) * min(1.0, v * 3.0) * (1 - abs(u) ** 6)
            # the upper rows lie on the face; lower rows hang as a block before the chest
            y_free = y_chin - 0.035 - 0.05 * (1 - abs(u) ** 2.2) + 0.10 * abs(u) ** 3 - 0.01 * math.sin(v * math.pi)
            hit = body_bvh.ray_cast(Vector((x, -3.0, z)), Vector((0, 1, 0)))
            y_face = hit[0].y - 0.008 if hit[0] is not None else 9.0
            # the beard is a block before the jaw; its top edge is tucked back into the face, so no shelf shows
            if v < 0.22:
                k = v / 0.22
                k = k * k * (3 - 2 * k)
                y_tuck = (hit[0].y + 0.02) if hit[0] is not None else (y_free + 0.10)
                y = y_tuck * (1 - k) + y_free * k
            else:
                y = y_free
            # follow-up 16: each strand a ridge with a flat crown between two narrow carved grooves (until then a zigzag,
            # 2 mm each way): the groove's foot BEARD_GROOVE_DEEP behind, the shoulders and the crown BEARD_CROWN before
            y += (BEARD_GROOVE_DEEP, -0.7 * BEARD_CROWN, -BEARD_CROWN, -0.7 * BEARD_CROWN)[iu % 4] * min(1.0, v * 4)
            y -= BEARD_LOCK_DEEP * (1.0 - abs(math.sin(math.pi * 3.0 * v))) * min(1.0, v * 4)   # three rows of locks, each standing out at its end
            row.append(Vector((x, y, z)))
        grid.append(row)
    vs = [[bm.verts.new(p) for p in row] for row in grid]
    for iv in range(NV):
        for iu in range(NU - 1):
            f = bm.faces.new((vs[iv][iu], vs[iv + 1][iu], vs[iv + 1][iu + 1], vs[iv][iu + 1])); f.material_index = M_BEARD; SHELL.append(f); f.smooth = True
    # sides, foot and back close the beard as one shape
    # follow-up 16: the back and the top, which nothing sees, in faces four columns wide
    back = [[(bm.verts.new(Vector((p.x * 0.9, max(p.y + 0.11, y_chin + 0.10), p.z))) if (iu % 4 == 0 or iv == NV) else None) for iu, p in enumerate(row)] for iv, row in enumerate(grid)]
    for iv in range(NV):
        for iu in range(0, NU - 1, 4):
            f = bm.faces.new((back[iv][iu], back[iv][iu + 4], back[iv + 1][iu + 4], back[iv + 1][iu])); f.material_index = M_BEARD; SHELL.append(f)
        for iu, flip in ((0, False), (NU - 1, True)):
            q = (vs[iv][iu], back[iv][iu], back[iv + 1][iu], vs[iv + 1][iu])
            f = bm.faces.new(q[::-1] if flip else q); f.material_index = M_BEARD; SHELL.append(f)
    for iu in range(NU - 1):
        f = bm.faces.new((vs[NV][iu], back[NV][iu], back[NV][iu + 1], vs[NV][iu + 1])); f.material_index = M_BEARD; SHELL.append(f)
    for iu in range(0, NU - 1, 4):
        f = bm.faces.new(tuple(vs[0][iu:iu + 5]) + (back[0][iu + 4], back[0][iu])); f.material_index = M_BEARD; SHELL.append(f)
    # the strands' shoulders and the grooves' feet are sharp edges, so each strand reads as carved
    for iv in range(NV):
        for iu in range(NU):
            if iu % 4 != 2:
                e = bm.edges.get((vs[iv][iu], vs[iv + 1][iu]))
                if e is not None:
                    e.smooth = False
    # Moustache (follow-up 9, by the sheet: measure_sheet_6.py and its rows). It starts under the nose's wings, sweeps
    # out and a little down over the upper lip to a corner beside the mouth, and from there its end hangs straight
    # down over the beard. (Until follow-up 9 it ran in one slant from the nose's tip to the jaw and stood 1.2 cm
    # proud of the face: from below it read as two bars beside the nose.) The sheet's heights are moved by what the
    # mesh's nose ends lower than the sheet's.
    from mathutils.bvhtree import BVHTree
    flat = [v.co.copy() for row in vs for v in row]
    beard_bvh = BVHTree.FromPolygons(flat, [(iv * NU + iu, (iv + 1) * NU + iu, (iv + 1) * NU + iu + 1, iv * NU + iu + 1)
                                            for iv in range(NV) for iu in range(NU - 1)])
    for sg in (1.0, -1.0):
        key = [(x, f + dz, r) for x, f, r in MOUSTACHE_PATH]
        pts, rad = [], []
        for i in range(len(key) * 2 - 1):                     # each span halved, so the roll bends evenly
            a, b2 = key[i // 2], key[min(len(key) - 1, (i + 1) // 2)]
            x, z, r = sg * 0.5 * (a[0] + b2[0]) * H, 0.5 * (a[1] + b2[1]) * H, 0.5 * (a[2] + b2[2]) * H
            hit = body_bvh.ray_cast(Vector((x, -3.0, z)), Vector((0, 1, 0)))
            y = (hit[0].y if hit[0] is not None else y_chin) - 0.10 * r      # sunk into the lip, not standing off it
            bh = beard_bvh.ray_cast(Vector((x, -3.0, z)), Vector((0, 1, 0)))
            if bh[0] is not None:
                y = min(y, bh[0].y - 0.10 * r)                               # the hanging end lies flat on the beard
            pts.append(Vector((x, y, z))); rad.append(r)
        for f in tube(bm, pts, rad, segs=9, mat=M_MOUSTACHE, deep=MOUSTACHE_DEEP) or []:   # follow-up 17: 12 to 9 round (triangles)
            f.smooth = True
    print("K2 moustache: nose's base on the mesh %.4f H, moved by %.4f H" % (f_sub, dz))
    return {"y_chin": y_chin}


# ----------------------------------------------------------------------------------------------
# Scales: plates laid like roof tiles on a surface given as a function (angle, row height) -> point.
# ----------------------------------------------------------------------------------------------
def lay_scales(bm, surf, rows, colour_of, lift=0.016, tag=None):
    """rows: list of (t_top, t_bot, count, phase). surf(a, t) -> (point, outward normal)."""
    prof = [(0.0, 1.0), (0.55, 1.0), (0.80, 0.90), (0.94, 0.62)]   # straight sides and a round lower end, as on the sheet
    edge_mid = [0.0, 0.0, 0.08, 0.30]            # how near the rim the middle vertex of each row lies (1 = on the rim)
    ed = bm.loops.layers.float.get("k2_edge") or bm.loops.layers.float.new("k2_edge")
    made = 0
    for r, (t0, t1, n, phase) in enumerate(rows):
        for c in range(n):
            a_c = 2 * math.pi * (c + phase) / n
            da = math.pi / n * 0.99
            p_mid, n_mid = surf(a_c, t0 + (t1 - t0) * 0.6)
            mat = colour_of(r, c, n, p_mid, n_mid)
            vrows = []
            for v, hwf in prof:
                t = t0 + (t1 - t0) * v
                line = []
                for u in (-1.0, 0.0, 1.0):
                    p, nrm = surf(a_c + u * da * hwf, t)
                    off = 0.003 + lift * v + 0.006 * (1 - u * u)
                    line.append(bm.verts.new(p + nrm * off))
                vrows.append(line)
            tip_p, tip_n = surf(a_c, t1)
            tip = bm.verts.new(tip_p + tip_n * (0.003 + lift))
            def setf(f):
                f.material_index = mat; f.smooth = True
                for lp in f.loops:
                    e = 1.0
                    for i, line in enumerate(vrows):
                        if lp.vert is line[1]:
                            e = edge_mid[i]
                    lp[ed] = e
            for i in range(len(vrows) - 1):
                for j in range(2):
                    setf(bm.faces.new((vrows[i][j], vrows[i + 1][j], vrows[i + 1][j + 1], vrows[i][j + 1])))
            for j in range(2):
                setf(bm.faces.new((vrows[-1][j], tip, vrows[-1][j + 1])))
            made += 1
    return made


_SHEET_PX = None
_CAP_PTS = []
_CAP_EDGE = {}


def _sheet_pixels():
    """The sheet T-D as an array (rows top to bottom), read once. Nothing is written to it."""
    global _SHEET_PX
    if _SHEET_PX is None:
        import numpy as np
        cfg = json.load(open(os.path.join(REPO_ROOT, "config", "showcase.json")))
        img = bpy.data.images.load(os.path.join(REPO_ROOT, cfg["keys"]["T-D"]["file"]))
        w, h = img.size
        arr = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(arr)
        _SHEET_PX = arr.reshape(h, w, 4)[::-1, :, :3] ** (1 / 2.2)   # Blender hands sRGB files over linear; back to display values
        bpy.data.images.remove(img)
    return _SHEET_PX


def inlay_colour(r, c, n, p=None, nrm=None, seed=0, H=3.5):
    """Each scale's colour is named from the sheet where the sheet shows that scale (the front);
    round the sides and back the sheet's order goes on: runs of red, green and blue, each row stepped."""
    import colorsys
    seq = (M_RED, M_GREEN, M_BLUE, M_RED, M_BLUE, M_GREEN)
    rule = seq[(c + 2 * r + seed + (c * 7 + r * 3) // 5) % len(seq)]
    if p is None or nrm is None or nrm.y > -0.45:
        return rule
    px = _sheet_pixels()
    X = int(round(SHEET["centre_x_px"] + p.x / H * SHEET["H_px"]))
    Y = int(round(SHEET["sole_y_px"] - p.z / H * SHEET["H_px"]))
    win = px[Y - 5:Y + 6, X - 5:X + 6].reshape(-1, 3)
    votes = {M_RED: 0, M_GREEN: 0, M_BLUE: 0}
    for rr, gg, bb in win[::3]:
        hh, ss, vv = colorsys.rgb_to_hsv(float(rr), float(gg), float(bb))
        hh *= 360
        if ss < 0.21 or vv < 0.12:
            continue
        if 195 < hh < 285:
            votes[M_BLUE] += 1
        elif 95 < hh < 190:
            votes[M_GREEN] += 1
        elif (hh > 335 or hh < 14) and ss > 0.5:
            votes[M_RED] += 1
    best = max(votes, key=votes.get)
    return best if votes[best] >= 8 else rule


# ----------------------------------------------------------------------------------------------
# Step D. The robe: one closed tube from the hem to under the cape, laid with scales.
# ----------------------------------------------------------------------------------------------
ROBE_YC = 0.02


def robe_half(H, z):
    f = z / H
    pts = [(F_HEM, 0.5 * W_HEM), (0.27, 0.5 * W_MID), (0.50, 0.5 * W_HIPS), (0.60, 0.5 * W_HIPS * 0.99), (0.70, 0.5 * W_HIPS * 0.97)]
    if f <= pts[0][0]:
        return pts[0][1] * H
    for (f0, w0), (f1, w1) in zip(pts[:-1], pts[1:]):
        if f <= f1:
            k = (f - f0) / (f1 - f0)
            return (w0 + (w1 - w0) * k) * H
    return pts[-1][1] * H


def make_robe(bm, H):
    z_bot, z_top = F_HEM * H, 0.66 * H

    def surf(a, t):
        z = z_top + (z_bot - z_top) * t
        rx = robe_half(H, z) - 0.014
        ry = rx * 0.70
        s, c = math.sin(a), math.cos(a)
        e = 2.3
        p = Vector((rx * math.copysign(abs(s) ** (2 / e), s), ROBE_YC - ry * math.copysign(abs(c) ** (2 / e), c), z))
        n = Vector((s / rx, -c / ry, 0.0)).normalized()
        return p, n

    N = 40
    rings = [[surf(2 * math.pi * k / N, t)[0] for k in range(N)] for t in [i / 6 for i in range(7)]]
    rings.append([Vector((p.x * 0.985, ROBE_YC + (p.y - ROBE_YC) * 0.985, p.z + 0.03)) for p in rings[-1]])  # the hem turned under
    loft(bm, rings, cap0=False, cap1=True)
    pitch = (SH["forearm_bottom"] - F_HEM) / 12.0 * H     # twelve rows show between the arms and the hem on the sheet
    n_rows = int(round((z_top - z_bot) / pitch))
    rows = []
    for r in range(n_rows + 1):
        zt = z_bot + pitch * (r + 1.42)
        zb = z_bot + pitch * r - 0.012
        rows.append(((z_top - min(zt, z_top + 0.05)) / (z_top - z_bot), (z_top - zb) / (z_top - z_bot), ROBE_SCALES_ROUND, 0.5 * (r % 2)))
    made = lay_scales(bm, surf, rows, lambda r, c, n, p, nr: inlay_colour(r, c, n, p, nr, H=H))
    return {"robe_rows": n_rows + 1, "robe_scales": made, "pitch": pitch}


# ----------------------------------------------------------------------------------------------
# Step E. The cape: one closed mantle over the shoulders and upper arms, kept outside the body
# by a measured offset, laid with scales in rows that fan from the neck.
# ----------------------------------------------------------------------------------------------
def make_cape(bm, H, body_bvh, arm_pts):
    prof = [(f * H, w * H) for f, w in CAPE_PROFILE]
    # arc length along the outline
    seg = [0.0]
    for (z0, w0), (z1, w1) in zip(prof[:-1], prof[1:]):
        seg.append(seg[-1] + math.hypot(z1 - z0, w1 - w0))
    L = seg[-1]
    # the upper arms under it, measured: the cape stays 0.03 m outside them
    def arm_reach(z):
        xs = [abs(p.x) for p in arm_pts if abs(p.z - z) < 0.06]
        return (max(xs) + 0.022) if xs else 0.0

    def outline(t):
        s = t * L
        for i in range(len(seg) - 1):
            if s <= seg[i + 1] or i == len(seg) - 2:
                k = (s - seg[i]) / max(1e-6, seg[i + 1] - seg[i])
                z = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * k
                w = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * k
                return z, max(w, arm_reach(z) if t > 0.45 else 0.0)
        return prof[-1]

    def surf(a, t):
        z, rx = outline(t)
        k = min(1.0, (rx - prof[0][1]) / (prof[4][1] - prof[0][1]))
        ry_f = 0.19 + (0.305 - 0.19) * k ** 0.8
        ry_b = 0.20 + (0.33 - 0.20) * k ** 0.8
        s, c = math.sin(a), math.cos(a)
        ry = ry_f if c > 0 else ry_b
        e = 2.0 + 0.8 * k
        p = Vector((rx * math.copysign(abs(s) ** (2 / e), s), ROBE_YC + 0.01 - ry * math.copysign(abs(c) ** (2 / e), c), z))
        return p

    def surf_n(a, t):
        p = surf(a, t)
        da, dt = 0.01, 0.01
        pa = surf(a + da, t) - surf(a - da, t)
        pt = surf(a, min(1.0, t + dt)) - surf(a, max(0.0, t - dt))
        n = pt.cross(pa)
        if n.length < 1e-9:
            n = Vector((math.sin(a), -math.cos(a), 0.3))
        n.normalize()
        if n.dot(Vector((p.x, p.y - ROBE_YC, 0.25))) < 0:
            n = -n
        return p, n

    N = 48
    ts = [i / 12 for i in range(13)]
    rings = [[surf(2 * math.pi * k / N, t) for k in range(N)] for t in ts]
    # the neck: the cape's top turns in and up against the neck, so no gap opens round it
    top = [Vector((p.x * 0.55, ROBE_YC + 0.01 + (p.y - ROBE_YC - 0.01) * 0.55, p.z + 0.05)) for p in rings[0]]
    # the lower edge turns under and closes
    under = [Vector((p.x * 0.97, ROBE_YC + (p.y - ROBE_YC) * 0.97, p.z + 0.015)) for p in rings[-1]]
    loft(bm, [top] + rings + [under], cap0=True, cap1=True)
    n_rows = 6
    rows = []
    for r in range(n_rows):
        t0 = max(0.0, (r - 0.42) / n_rows)
        t1 = (r + 1.0) / n_rows + (0.012 if r == n_rows - 1 else 0.0)
        z, rx = outline(0.5 * (r + 0.5) / n_rows + 0.5 * t1)
        per = 2 * math.pi * math.sqrt((rx * rx + 0.30 * 0.30) / 2) if rx > 0.3 else 2 * math.pi * rx * 1.1
        n = max(12, int(round(per / (0.019 * H))))   # the sheet's pitch across the cape: 0.0135 to 0.02 of H (measure_sheet_4.py); 0.031 until follow-up 6
        rows.append((t0, t1, n, 0.5 * (r % 2)))
    made = lay_scales(bm, surf_n, rows, lambda r, c, n, p, nr: inlay_colour(r, c, n, p, nr, seed=1, H=H), lift=0.018)
    return {"cape_rows": n_rows, "cape_scales": made}


# ----------------------------------------------------------------------------------------------
# Step F. What the hands hold: a short rod (figure's right fist) and a sickle (figure's left fist).
# ----------------------------------------------------------------------------------------------
def grip_point(lmk, side):
    hand, knuck = lmk[f"hand_{side}"], 0.5 * (lmk[f"index_01_{side}"] + lmk[f"pinky_01_{side}"])
    mid = 0.5 * (lmk[f"middle_01_{side}"] + lmk[f"middle_02_{side}_tail"] if f"middle_02_{side}_tail" in lmk else lmk[f"middle_01_{side}"])
    return hand + (knuck - hand) * 0.80 + (lmk[f"middle_02_{side}_tail"] - knuck) * 0.5


def make_held(bm, H, lmk):
    out = {}
    # The rod: through the right fist, along the sheet's line, ending where the sheet ends it.
    g = grip_point(lmk, "r")
    d = Vector((ROD_TOP[0] - ROD_BOT[0], 0.0, ROD_TOP[1] - ROD_BOT[1])).normalized()
    up_len = (ROD_TOP[1] * H - g.z) / d.z
    dn_len = (g.z - ROD_BOT[1] * H) / d.z
    a, b = g - d * dn_len, g + d * up_len
    r = 0.5 * ROD_DIAM * H
    stations = [(0.0, 0.0), (0.0, 0.92), (0.012, 1.0), (0.05, 1.0), (0.062, 0.86), (0.5, 0.84), (0.938, 0.86), (0.95, 1.0), (0.988, 1.0), (1.0, 0.92), (1.0, 0.0)]
    pts = [a + (b - a) * s for s, _ in stations]
    ref = Vector((0, 1, 0))
    side = d.cross(ref).normalized(); ref = side.cross(d).normalized()
    rings = [[p + (ref * math.cos(2 * math.pi * k / 20) + side * math.sin(2 * math.pi * k / 20)) * (r * f + 1e-4) for k in range(20)] for p, (_, f) in zip(pts, stations)]
    loft(bm, rings)
    out["rod"] = (a, b, r)
    # The sickle: a short grip in the left fist, then a crescent blade in the front plane.
    g = grip_point(lmk, "l")
    hd = Vector((SICKLE_HANDLE_TOP[0] - FIST_SICKLE[0], 0.0, SICKLE_HANDLE_TOP[1] - FIST_SICKLE[1])).normalized()
    h_top = g + hd * ((SICKLE_HANDLE_TOP[1] * H - g.z) / hd.z)
    h_bot = g - hd * 0.105
    tube(bm, [h_bot, g, h_top, h_top + hd * 0.02], [0.042, 0.042, 0.044, 0.050], segs=12)
    R = SICKLE_R * H
    # the arc starts at the grip's top and keeps the sheet's radius; its centre follows the built fist
    c = Vector((h_top.x - (SICKLE_HANDLE_TOP[0] - SICKLE_C[0]) * H, g.y, h_top.z + (SICKLE_C[1] - SICKLE_HANDLE_TOP[1]) * H))
    a0 = math.atan2(h_top.z - c.z, h_top.x - c.x)
    n = 40
    outer, inner = [], []
    for i in range(n + 1):
        t = i / n
        th = a0 - t * math.radians(196.0)
        wdt = 0.040 * H * min(1.0, 0.45 + t * 9.0) * (1 - t) ** 0.62 + 0.003   # broad at the handle, tapering to the point
        outer.append(c + Vector((math.cos(th), 0, math.sin(th))) * R)
        inner.append(c + Vector((math.cos(th), 0, math.sin(th))) * (R - wdt))
    th_y = 0.016
    for (ya, yb, flip) in ((-th_y, None, False), (th_y, None, True)):
        pass
    vo_f = [bm.verts.new(p + Vector((0, -0.002, 0))) for p in outer]
    vo_b = [bm.verts.new(p + Vector((0, 0.002, 0))) for p in outer]
    vm_f = [bm.verts.new(0.45 * o + 0.55 * i_ + Vector((0, -th_y, 0))) for o, i_ in zip(outer, inner)]
    vm_b = [bm.verts.new(0.45 * o + 0.55 * i_ + Vector((0, th_y, 0))) for o, i_ in zip(outer, inner)]
    vi_f = [bm.verts.new(p + Vector((0, -0.0015, 0))) for p in inner]
    vi_b = [bm.verts.new(p + Vector((0, 0.0015, 0))) for p in inner]
    strips = [(vo_f, vm_f), (vm_f, vi_f), (vi_f, vi_b), (vi_b, vm_b), (vm_b, vo_b), (vo_b, vo_f)]
    for s0, s1 in strips:
        for i in range(n):
            f = bm.faces.new((s0[i], s0[i + 1], s1[i + 1], s1[i])); f.material_index = M_STEEL; f.smooth = True; SHELL.append(f)
    ed = bm.loops.layers.float.get("k2_edge") or bm.loops.layers.float.new("k2_edge")
    edge_v = set(vi_f) | set(vi_b)
    for f in bm.faces:
        if f.material_index == M_STEEL:
            for l in f.loops:
                l[ed] = 1.0 if l.vert in edge_v else 0.0   # the blade's cutting edge (inner), for the maps: brighter
    for i in (0, n):
        ring = [vo_f[i], vm_f[i], vi_f[i], vi_b[i], vm_b[i], vo_b[i]]
        f = bm.faces.new(ring if i == n else ring[::-1]); f.material_index = M_STEEL; SHELL.append(f)
    out["sickle"] = (c, R, outer[-1], min(p.x for p in outer))
    return out


def make_eyes(bm, lmk, info):
    for side in ("l", "r"):
        c = lmk[f"eye_{side}"]
        r = info["eye_rad"]
        rings = []
        for iv in range(1, 10):
            ph = math.pi * iv / 10 - math.pi / 2
            rings.append([c + Vector((r * math.cos(ph) * math.cos(2 * math.pi * k / 16), r * math.cos(ph) * math.sin(2 * math.pi * k / 16), r * math.sin(ph))) for k in range(16)])
        loft(bm, rings, mat=M_EYE, cap0=True, cap1=True)


# ----------------------------------------------------------------------------------------------
def build():
    # working looks only: K2_SET="NAME=value,..." sets constants of this file for one run, K2_BLEND names the file
    # written; a still of a report is made without either.
    for kv in os.environ.get("K2_SET", "").split(","):
        if "=" in kv:
            globals()[kv.split("=")[0].strip()] = float(kv.split("=")[1])
    clear_scene()
    area = load_gallery_layout()
    solid = find_solid(area, "Gold king, right 2: King 2")
    plinth = find_solid(area, "Plinth, right 2")
    H = float(solid["size"][1])
    cx, cy, cz = solid["centre"]
    y_sole = cy - 0.5 * H
    assert abs(y_sole - (plinth["centre"][1] + 0.5 * plinth["size"][1])) < 1e-6, "soles are not on the plinth's top"
    print("K2 layout: H", H, "centre", solid["centre"], "soles y", y_sole)

    bm, lmk, info = make_body(H)
    parts = {}
    names = ["body", "eyes", "headdress", "beard", "robe", "cape", "held"]
    part_layer = bm.faces.layers.int.new("k2_part")   # 1 + index into names; kept for the later cut at the waist
    held = {}

    def mark(name):
        pid = names.index(name) + 1
        for f in bm.faces:
            if f[part_layer] == 0:
                f[part_layer] = pid

    mark("body")
    body_bvh = BVHTree.FromBMesh(bm)
    arm_pts = [v.co.copy() for v in bm.verts if abs(v.co.x) > 0.3 and v.co.z > 0.5 * H]
    make_eyes(bm, lmk, info); mark("eyes")
    parts.update(make_headdress(bm, H, body_bvh, lmk)); mark("headdress")
    beard_on_jaw(bm, H, lmk, part_layer, names.index("body") + 1)
    parts.update(make_beard(bm, H, body_bvh, lmk)); mark("beard")
    parts.update(make_robe(bm, H)); mark("robe")
    parts.update(make_cape(bm, H, body_bvh, arm_pts)); mark("cape")
    held = make_held(bm, H, lmk); mark("held")
    bmesh.ops.recalc_face_normals(bm, faces=[f for f in SHELL if f.is_valid])
    bmesh.ops.triangulate(bm, faces=bm.faces[:])

    me = bpy.data.meshes.new("king_right2")
    bm.to_mesh(me)
    ob = bpy.data.objects.new("king_right2", me)
    bpy.context.scene.collection.objects.link(ob)
    for n in MAT_NAMES:
        m = bpy.data.materials.new(n); m.use_nodes = True
        me.materials.append(m)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))

    table = measure_built(bm, H, lmk, held, parts, part_layer, names)
    bm.free()
    table["triangles"] = len(me.polygons)
    table["parts"] = {k: (v if isinstance(v, (int, float)) else str(v)) for k, v in parts.items()}

    # To its place: soles on the plinth's top, facing the aisle (-X of the world).
    base = three_to_blender(cx, y_sole, cz)
    ob.matrix_world = Matrix.Translation(base) @ Matrix.Rotation(math.radians(-90.0), 4, "Z")
    ob["k2_H"] = H
    # for the bake's fine lines of the face (follow-up 9): the eyes and the cap's edge, in the king's own space
    ob["k2_eye_l"] = list(lmk["eye_l"]); ob["k2_eye_r"] = list(lmk["eye_r"]); ob["k2_cap_edge_z"] = F_CAP_EDGE * H
    ob["k2_forehead_part"] = list(FOREHEAD_LINE_PART)   # follow-up 18: each groove's share of the depth, for the bake
    ob["k2_forehead_w"] = list(FOREHEAD_W)   # follow-up 17: the forehead's grooves, for the bake's patina in them
    # follow-up 12: the fingers' joints for the bake's fold marks: place, the fold's plane (the bisector of the two
    # parts that meet there) and the finger's reach, in the king's own space
    folds = []
    for k in lmk:
        if not k.startswith("kn") or k.startswith("kn1"):
            continue
        i, rest = int(k[2]), k[4:]
        a = lmk[k] - lmk[f"kn{i - 1}_{rest}"]
        b = (lmk[f"kn{i + 1}_{rest}"] if i < 3 else lmk[f"kt_{rest}"]) - lmk[k]
        ax = (a.normalized() + b.normalized()).normalized()
        folds += [*lmk[k], *ax, (0.040 if "thumb" in k else 0.034)]
    ob["k2_folds"] = [float(q) for q in folds]
    # follow-up 13: the fingers' pitch at their middle joints (sheet: 0.018 H between the fingers' dark gaps on the fist round the roll)
    for sd in ("l", "r"):
        ks = [f"kn2_{f}_{sd}" for f in ("index", "middle", "ring", "pinky")]
        if all(k in lmk for k in ks):
            gaps = [(lmk[ks[i + 1]] - lmk[ks[i]]).length / H for i in range(3)]
            print("K2 fingers' pitch %s: %.4f H (%s); the sheet's 0.0180 H" % (sd, sum(gaps) / 3, ", ".join("%.4f" % q for q in gaps)))
    ob["k2_nails"] = [float(q) for q in NAILS]   # follow-up 13: each nail's middle, its three axes, half length, half width
    ob["k2_eye_rad"] = float(info["eye_rad"])   # for the bake's iris line (follow-up 11)
    ob["k2_base_three"] = [cx, y_sole, cz]
    os.makedirs(WORK, exist_ok=True)
    json.dump(table, open(os.path.join(WORK, "built_table.json"), "w"), indent=1)
    write_table_md(table)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, os.environ.get("K2_BLEND", "king2_build.blend")))
    print("K2 triangles", len(me.polygons))


def measure_built(bm, H, lmk, held, parts, part_layer, names):
    """The same quantities as the sheet's table, read from the mesh in the king's space (front view: x, z)."""
    idx = {n: i for i, n in enumerate(names)}
    pv = {n: set() for n in names}
    for f in bm.faces:
        for v in f.verts:
            pv[names[f[part_layer] - 1]].add(v)
    allv = [v.co for v in bm.verts]

    def span(pts, z0, z1):
        xs = [p.x for p in pts if z0 <= p.z <= z1]
        return (max(xs) - min(xs)) if xs else 0.0

    def widest_row(pts, z0, z1, step=0.004 * 3.5):
        best, z = (0.0, z0), z0
        while z < z1:
            w_ = span(pts, z, z + step)
            if w_ > best[0]:
                best = (w_, z + 0.5 * step)
            z += step
        return best[1]

    body = [v.co for v in pv["body"]]
    head_dress = [v.co for v in pv["headdress"]]
    beard = [v.co for v in pv["beard"]]
    robe = [v.co for v in pv["robe"]]
    cape = [v.co for v in pv["cape"]]
    cap = [p for p in head_dress if abs(p.x) < 0.5 * W_CAP_TOP * H + 0.02]
    arms = [p for p in body if p.z > 0.45 * H and p.z < 0.72 * H]
    hgt = {
        "soles": min(p.z for p in allv) / H,
        "hem": min(p.z for p in robe) / H,
        "forearm_bottom": min(p.z for p in arms if abs(p.x) < 0.3) / H,
        "elbows": widest_row(body + cape, 0.50 * H, 0.66 * H) / H,   # the widest row, as the sheet's table has it
        "fists_top": max(p.z for p in arms if abs(p.x) < 0.35 and p.y < -0.3) / H,
        "cape_bottom_at_sides": min(p.z for p in cape if abs(p.x) > 0.45) / H,
        "shoulders": max(p.z for p in cape if abs(p.x) > 300.0 / 1164.0 * H * 0.5) / H,
        "cape_top_at_neck": max(p.z for p in cape if abs(p.x) > 0.5 * 190.0 / 1164.0 * H) / H,
        "beard_bottom": min(p.z for p in beard if abs(p.x) > 0.05) / H,
        "chin_under_lip_ESTIMATED": None,
        "beard_top": max(p.z for p in beard if abs(p.x) > 0.05 and p.z < F_EYES * H) / H,
        "eyes": lmk["eye_l"].z / H,
        "brow_crown_base": _CAP_EDGE["sides"] / H,   # the cap's lower edge at its sides; the first pass's row was the horns' lower end
        "horn_curl_bottom": min(p.z for p in head_dress if abs(p.x) > 0.5 * W_CAP_TOP * H + 0.05) / H,
        "crown_top": max(p.z for p in _CAP_PTS) / H,
        "horn_top": max(p.z for p in head_dress if abs(p.x) > 0.5 * W_CAP_TOP * H + 0.02) / H,
        "sickle_tip_top": held["sickle"][2].z / H,
    }
    wid = {
        "shoulders_cape": span(cape, 0.66 * H, 0.75 * H) / H,
        "elbows": span(body, 0.50 * H, 0.64 * H) / H,
        "head_with_ears": span(body, F_CHIN * H + 0.05, F_BROW * H) / H,
        "beard": span(beard, (F_BEARD_BOT + 0.02) * H, (F_BEARD_TOP - 0.035) * H) / H,
        "crown_base": _CAP_EDGE["width"] / H,
        "crown_top": (max(p.x for p in _CAP_PTS) - min(p.x for p in _CAP_PTS)) / H,   # the cap's own points
        "horn_span": span(head_dress, 0.9 * H, 1.02 * H) / H,
        "robe_hips": span(robe, 0.48 * H, 0.52 * H) / H,
        "robe_mid": span(robe, 0.26 * H, 0.29 * H) / H,
        "robe_hem": span(robe, F_HEM * H + 0.03, F_HEM * H + 0.07) / H,
        "feet": span(body, 0.0, 0.05 * H) / H,
        "sickle_outer_edge_from_centre": -held["sickle"][3] / H,
    }
    grip_r, grip_l = grip_point(lmk, "r"), grip_point(lmk, "l")
    extra = {"fist_rod_x": grip_r.x / H, "fist_rod_z": grip_r.z / H, "fist_sickle_x": grip_l.x / H, "fist_sickle_z": grip_l.z / H,
             "rod_top_z": held["rod"][1].z / H, "rod_bottom_z": held["rod"][0].z / H, "depth_y_min_m": min(p.y for p in allv), "depth_y_max_m": max(p.y for p in allv),
             "width_x_m": max(p.x for p in allv) - min(p.x for p in allv)}
    tris = {n: 0 for n in names}
    for f in bm.faces:
        tris[names[f[part_layer] - 1]] += 1
    print("K2 triangles by part", tris)
    extra["cap_lower_edge_middle"] = _CAP_EDGE["middle"] / H
    extra["cap_lower_edge_sides"] = _CAP_EDGE["sides"] / H
    low = [p for p in body if p.z < 0.045 * H]
    extra["feet_gap_fraction_of_H"] = (min(p.x for p in low if p.x > 0) - max(p.x for p in low if p.x < 0)) / H
    ank = [p for p in body if 0.062 * H < p.z < 0.074 * H]
    extra["ankle_width_each_fraction_of_H"] = (max(p.x for p in ank if p.x > 0) - min(p.x for p in ank if p.x > 0)) / H if ank else None
    print("K2 feet gap %.4f H, ankle width %s H" % (extra["feet_gap_fraction_of_H"], extra["ankle_width_each_fraction_of_H"]))
    return {"H_m": H, "heights": hgt, "widths": wid, "extra": extra, "triangles_by_part": tris}


def write_table_md(t):
    lines = ["# King 2: sheet against built (fractions of H; H = %.2f m), printed by build_king2.py" % t["H_m"], "",
             "| Height | sheet | built | built - sheet |", "|---|---|---|---|"]
    for k, v in SH.items():
        b = t["heights"].get(k)
        lines.append("| %s | %.3f | %s | %s |" % (k, v, "%.3f" % b if b is not None else "hidden", "%+.3f" % (b - v) if b is not None else ""))
    lines += ["", "| Width | sheet | built | built - sheet |", "|---|---|---|---|"]
    for k, v in SW.items():
        b = t["widths"].get(k)
        lines.append("| %s | %.3f | %s | %s |" % (k, v, "%.3f" % b if b is not None else "", "%+.3f" % (b - v) if b is not None else ""))
    lines += ["", "| Other | sheet | built |", "|---|---|---|",
              "| fist with the rod, x | %.3f | %.3f |" % (FIST_ROD[0], t["extra"]["fist_rod_x"]),
              "| fist with the rod, height | %.3f | %.3f |" % (FIST_ROD[1], t["extra"]["fist_rod_z"]),
              "| fist with the sickle, x | %.3f | %.3f |" % (FIST_SICKLE[0], t["extra"]["fist_sickle_x"]),
              "| fist with the sickle, height | %.3f | %.3f |" % (FIST_SICKLE[1], t["extra"]["fist_sickle_z"]),
              "| cap lower edge, middle (second pass) | 0.937 | %.3f |" % t["extra"]["cap_lower_edge_middle"],
              "| cap lower edge, sides (second pass) | 0.930 | %.3f |" % t["extra"]["cap_lower_edge_sides"],
              "| horn tip height (second pass) | 0.942 | %.3f |" % HORN_PTS[-1][1],
              "| rod top | %.3f | %.3f |" % (ROD_TOP[1], t["extra"]["rod_top_z"]),
              "| rod bottom | %.3f | %.3f |" % (ROD_BOT[1], t["extra"]["rod_bottom_z"]),
              "", "Triangles: %d. Whole width %.2f m, depth %.2f m." % (t["triangles"], t["extra"]["width_x_m"], t["extra"]["depth_y_max_m"] - t["extra"]["depth_y_min_m"])]
    txt = "\n".join(lines) + "\n"
    open(os.path.join(HERE, "built_table.md"), "w").write(txt)
    print(txt)


if __name__ == "__main__":
    build()

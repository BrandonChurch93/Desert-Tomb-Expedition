"""King 1 (left 1): shape his delivered model by code, from the model on main at 0e3b5d5 (numpy only, no Blender).

  python3 pipeline/kings/king1/shape_king1.py <base dir> <out dir>

<base dir> holds the files of public/assets/gallery/bay1/ as they are on main; <out dir> gets king_left1.glb and
geom.npz (what the map step needs). Figures marked T-D were read from the design sheet by code (measure_td.py).
"""
import os, sys
import numpy as np
from scipy.spatial import cKDTree
from k1lib import load_glb, save_glb, weld, components, smooth_normals, occupancy

BASE, OUT = sys.argv[1], sys.argv[2]
SOLE_Y, TOP_Y, HEIGHT = -2.8, 0.7, 3.5
CENTRE = np.array([-3.85, SOLE_Y, -75.4])          # layout box centre x, z; the soles
TD_CROWN_OVER_HEIGHT = 0.144                        # T-D: crown, bead band to tips, over the whole height
TD_DISC_OVER_HEIGHT = 0.0640                         # T-D: a fan's disc across, over the whole height, is 0.065 (0.63 of the head without the ears); round 11: a little smaller, the lead's eye found them as wide as the head
DISC_RIM, DISC_PLATE = 0.0045, 0.0030                 # metres: the radius of the round bead that is the disc's raised rim, and half the plate's thickness (round 11: the discs were flat sheets without thickness)
FIST_RADIUS, FIST_SHIFT_MAX = 0.075, 0.055           # metres: the ball that finds a fist's middle; the farthest a handle may be moved
GRIP_ALONG = 0.10                                    # where a hand holds its handle, as a share of the handle's length from its foot
HAND_REACH = 0.11                                    # metres round that point that count as the hand (he is twice life size)
HAND_FILL_MM, HAND_STEPS = 11.0, 6                   # how far the ribbons are filled out, and in how many eased steps
HANDLE_GROW = 0.92                                   # the fans' handles, thicker about their own line
TRIM_STANDOFF = 0.08                                 # how far the rim and the hem band stand off the cloth, of what they did
CHEST_DEEPER = 1.18                                  # round 10: the chest and arms, front to back (0.33 m deep under shoulders 1.0 m broad: from the hall's side he read slender)
ROBE_HEM_WIDER = 0.03                               # and how much wider across
ROBE_HEM_FULLER = 0.24                              # how much fuller front to back the robe is made at its hem than at its top
WRAP21_Y = (-2.50, -2.38, -2.275, -2.10, -1.925, -1.75, -1.575, -1.40, -1.225, -1.05)   # round 21: heights (metres; the tips at 0.7, the soles at -2.8) and
WRAP21_WIDER = (0.135, 0.135, 0.12, 0.08, 0.03, 0.015, 0.02, 0.03, -0.03, -0.04)         # the share the wrap is wider across there, to T-D's widths over his height (0.186 at 0.55 down, 0.199 at 0.60, 0.175 at 0.70, 0.160 at 0.80, 0.148 at 0.88)
ROBE_DEPTH = 0.92                                   # the robe's depth front to back, of what it was
NORMAL_EVEN_PASSES18 = 8                              # round 18: passes of evening on the moved skin's normals (half own, half the neighbours' mean each pass)
LEAVES_PER_ROW = 5                                   # T-D: five tips show across the front, about 36 degrees apart (round 10, by code): ten round, five broad ones in front and five behind them in the gaps
LEAF_HALF_WIDTH = 0.39                              # of a row's pitch: T-D's front leaf is about three quarters of the crown's foot across (48 degrees each side), so the front row's leaves lie over one another
LEAF_HALF_WIDTH_BEHIND, LEAF_ARCH = 0.52, 1.9           # the row behind is slimmer, and the arch closes faster than a round one: T-D's notches between the tips reach a quarter of the crown's height down
LEAF_STRAIGHT_TO = 0.36                              # T-D: a leaf's sides run straight to a little over half its height, then close as a pointed arch
LEAF_LAYER = 0.060                                   # each leaf of the front row stands this share of the ring inside the one that lies over it
TD_CROWN_FOOT_OVER_HEAD, TD_CROWN_TOP_OVER_HEAD = 1.04, 1.32   # T-D: the crown's width over the head's, at its foot (measure_td.py) and across its outer tips (round 10, read off the sheet by eye: 1.38 of the foot; measure_td.py's 1.26 was taken at the top rows, where the outer leaves' tips are not)
FEET_GROW = (1.10, 1.72, 1.58)                       # T-D: broad, deep feet that fill the hem's width (along his facing, up, across)
BEAD_GROW = 1.35
WRIST_AT, ELBOW_AT, ARM_REACH = 0.225, 0.575, 0.85   # metres along the skin from a fist: the wrist, the elbow, and where the arm ends at the shoulder
EAR_ROOT, EAR_KEEP = 0.200, 0.66                     # metres from the middle line where an ear begins; how much of its standing-out is kept
JAW_ROUNDER = 1.00                                   # the lower face, across
NECK_SHORTER, NECK_SLIMMER = 0.025, 1.04             # round 10: the head sat low on the shoulders (the chin 0.25 of the height down, the shoulders at 0.28); T-D: chin 0.236, the collar's top 0.268
SHOULDERS_SQUARER = 0.028                             # metres the shoulders' points rise: T-D's shoulder line is level (0.133 of the height each side at 0.295 down); his fell 0.045 of the height from the neck to the arm
# T-D's head by its outline (round 10): half widths of the skull without the ears, in metres, at heights of his own face (y); the jaw closes to the chin and the neck is 0.113 m each side
HEAD_Y = (0.154, 0.07, -0.0175, -0.0875, -0.1435, -0.175)
HEAD_HALF = (0.182, 0.178, 0.168, 0.146, 0.128, 0.136)   # round 11: T-D's head is 0.104 of the height across without the ears (his stood at 0.1006), the cheeks rounder
BROW_Z, BROW_DY = (-0.052, -0.030, 0.0, 0.030, 0.060, 0.092), (0.027, 0.033, 0.0375, 0.0375, 0.031, 0.019)   # the brow's lower edge over an eye: metres across from the eye's middle (toward the temple), metres over it
BROW_PROUD, BROW_CUT, LID_RIM = 0.0016, 0.0008, 0.0030   # metres: the brow stands proud as a band; the line cut under it; the lids' rim round the eye
LIPS_TALLER, MOUTH_CORNERS_UP = 0.42, 0.004                             # the lips' height about their own line, as a share; metres the mouth's corners are lifted
MOUTH_WIDER, LIP_FULLER, LIP_LINE_IN, CHEEK_ROUNDER = 0.78, (0.0095, 0.0105), 0.0035, 0.009   # the mouth across; metres the upper and the lower lip come forward; the line between them pressed in; the cheeks
NECK_HALF = 0.122                                    # round 17 (T-D: a longer, thinner neck): 0.147 before; 0.130 tried and measured thinner than T-D's (0.072 of the height against 0.082)
EAR_TALLER, EAR_FORWARD = 0.98, 0.030                # round 17 (T-D: larger ears, further forward, lying flat): the ears' height about their middle (0.75 before), metres they come forward
# round 17 (T-D: narrow, heavy-lidded, carved, calm eyes; his: wide open, with a drawn ring): the upper lid comes down over the ball, a crease is cut over it, the lower lid rises a little
UNDER_LIP_IN17, CHIN_FORWARD17 = 0.0050, 0.0080
MOUTH_TO_ROW17, LIP_CUT_FILL17 = 1.0, 0.0085    # round 17: how much of the way to T-D's row the mouth is raised; metres the cut between the lips is filled
EYE_BIG17, EYE_HOLD17, LIPS_TALL17 = (1.08, 1.14), 0.55, 1.45   # round 17: the eyes taller and longer about their middles; how far toward the nose the point held lies (of the half width); the lips taller about their parting
EYE_RING_EASE17 = 14                   # round 17: steps by which the ring under and beside each eye is eased away
LIP_EDGE_BEHIND17 = 0.019              # round 17: metres behind the lips' front within which the parting's edges are looked for
LID_DROP, LID_LOWER_UP, LID_HEAVY, LID_CREASE, LID_CREASE_OVER, BALL_FORWARD17 = 0.0020, 0.0010, 0.0020, 0.0040, 0.0190, 0.0010
FACE_NECK_ROW = -0.300                               # round 17: the face is longer (the chin lower); the neck under it takes that up, down to this row
FACE_SHORTER = 0.95                                  # the face from the band to the chin, of what it was (T-D: 0.083 of the height; his was 0.094)
HEAD_ROUNDER = 0.30                                  # the share of its depth the face's front falls back at the head's side (none on the middle line): an oval in plan, as T-D's, not a block
HEAD_BACK_IN = 0.80                                  # the back of the skull, of its depth behind the ears
HEAD_STANDS_BACK = 0.10                              # metres the head is set back over the shoulders: its middle stood 0.09 m before the body's (he read as leaning toward the aisle)
BAND_OVER_CROWN_FOOT = 0.008                         # metres the bead band stands outside the crown's foot each side (T-D: the leaves rise from inside the band)
LID_FILL, LID_FORWARD, LID_FLAT = 1.10, -0.0035, 0.90      # round 11: the eye's ball stands a little behind the lids' own rims and keeps its round (as a flat plate before the rims it read as a pale coin): almond eyes between modelled lids
HEM_TD_OVER_HEIGHT = 0.087                          # T-D (measured, round 13): the hem over the soles, of the whole height
HEM_CLEAR, HEM_LEAST = 0.012, 0.10                  # metres: the hem clears the instep by this much, and is never lower over the soles than this (round 11: the hem down to the instep; it ended 0.36 m over the soles, above the ankles)
LID_LINE_AT, LID_UPPER_PROUD, LID_LOWER_BACK = 0.28, 0.0040, 0.0   # the closed lids: where they meet (of the eye's half height under its middle), how far the upper lid stands over the lower, metres
SHOULDER_SOFT_FROM, SHOULDER_SOFT_STEPS = 0.36, 24    # metres from his middle line where the shoulders' easing begins; its steps
SHOULDERS_BROADER, ARMS_FULLER = 1.21, 1.28          # round 12 (T-D: slim, the arms slender): 1.14 and 1.24 before. T-D: 0.13 to 0.158 of the height each side from the shoulders to the elbows (he stood 0.118 to 0.139)
ARM_OVER, ARM_UNDER = 0.075, -0.022                  # round 17: metres the arm that lies over stands forward, and the one under it back, where they cross (0.035 and -0.01: the wrists stood inside each other)
ARM_FULL_WRIST19, ARM_FULL_UPPER_LESS19 = 0.80, 0.45   # round 19: the share of the arms' fullness kept at the wrist, and the share lost up the upper arm
ELBOW_IN = -0.030                                     # round 17 (T-D: wide round shoulders, the upper arms hanging near upright): metres the elbows come in toward the middle line
ELBOW_DOWN = 0.31                                    # round 13: metres the elbows come down (T-D: the forearms rise about 35 degrees from the elbows and cross in an X at mid-chest; his lay near level at the belly)
TD_FIST_OUT, FIST_DROP = 0.036, -0.13                # T-D: a fist's middle, of the height, from the middle line; and a little lower on the chest
FISTS_BACK = 0.05                                    # metres: the fists and the forearms lie this much closer on the chest (in profile they stood a third of a metre before it)
DISC_FORWARD = 0.21                                  # metres: both discs stand this far before the figure's middle, the shafts leaning back to the shoulders (they stood 0.11 m further forward, before the face, and one hid the mouth from the look view)
TD_DISC_OUT, TD_DISC_DOWN = 0.110, 0.266             # T-D: a disc's middle from the middle line, and down from the crown's tips, of the height
HAND_LENGTH, HAND_BEND, WAND_FOOT = 0.170, (0.10, 0.45, 0.0), 0.095   # metres from the wrist's end to the fist's middle; how the hand is bent from the forearm's line (forward, up); how far the wand's foot runs on under the fist's middle
HAND_CUT = 0.225                                     # metres along the skin from the grip: the old hand's triangles nearer than this go (the wrist is at 0.225)
BAND_LENGTH, BAND_OFF, BAND_NS = 0.056, 0.0004, 28      # round 12: the wrist band: its length along the forearm, how far it stands off the skin's farthest reach, its points round
BACK_PLATE = 0.120                    # round 16: metres, the length of the hand's back along the fingers' line
BACK_PAST_WAND = 0.030                # round 16: metres the back of the hand runs on past the wand to the knuckles
WRIST_IN_SLEEVE = 0.93                 # round 17: the hand's section at the wrist's end, of the wrist's radius
FIST_TURN_MAX = np.radians(44)        # round 13: how far the fingers' row turns at the wrist toward the wand's line
FINGER_SLIM17, KNUCKLE_ARC = 0.93, 0.006     # round 17: the fingers' radius, of round 16's; metres the middle knuckles stand over the outer ones
FINGER_R, FINGER_PITCH, FIST_THICK, WAND_R_IN_FIST = 0.0310, 0.0570, 0.162, 0.013   # metres (he is twice life size): a finger's radius, the fingers' spacing along the wand, the hand's thickness, the wand's radius in the fist
HAND_TURN_SHARE = 0.85                                # how much of the handle's turn the hand makes at the wrist (the rest the closed fist takes up)
# round 15 (addendum 007, Part B: the face starts from the human base's own face, shaped by script): the base figure's face is kept as it was
# delivered (its lids, nose, lips, cheeks and jaw); only its breadth by row, its rows down the head and the neck are set to T-D's measures. Rounds 11 to
# 14's modelling of the face by script is not applied.
BASE_FACE = True
FOREARM_STRAIGHT18, WRIST_RING18, FINGER_SLIM18, KNUCKLE18 = 0.85, 0.0004, 0.86, (0.34, 0.20, 0.14)   # round 18 (T-D: straight forearms, bare wrists, fingers apart with knuckles): the share of each forearm's bow taken out; metres the wrist's ring stands up (none); the fingers' radius, of round 17's; the swell at the knuckle and the two joints
# round 18 (the lead beside T-D: the face a broad heavy mask, a brow ledge, blank flat eyes, a short nose with broad wings, a down-turned mouth)
FACE_ROUND18, BROW_EASE18, NOSE_RIDGE18, NOSE_WINGS18, NOSE_TIP_DOWN18 = 0.030, 20, 0.016, 0.72, 0.022
MOUTH_SMALL18, MOUTH_CORNER_UP18, MOUTH_CORNER_EASE18, BALL_FORWARD18, BALL_DOME18, LID_EASE18 = 1.00, 0.0, 24, 0.0010, 0.0030, 0
LID_DROP18, LID_LOWER_UP18 = 0.0, 0.0
MOUTH_MID_UP18, LOWER_LIP_FORWARD18 = 0.0040, 0.0045
JAW_RISE18 = 0.030
FACE_BASE20, FACE_BASE20_NECK = True, (-0.23, -0.17)   # round 20: the base's own face is taken back; over these heights (base frame, metres) the neck keeps my rounds' form
BAND20_TALLER = 1.02                                  # round 20 (T-D: the band is narrow, about 0.28 of the face's height; his stood 0.39): 1.55 before
STONE_NORMAL_FLAT20 = 0.25                             # round 20: the stones' normals are those of a cushion this flat (of the bead's depth)
BAND20_STAND, STONE_FLAT20, STONE_IN20 = 0.85, 0.05, 0.0005   # round 20 (T-D: flat ovals set flush between two thin rails; his: large beads standing proud on a band that juts): the band's stand-off before the forehead, of what it was; the stones' depth, of the beads'; metres the stones are set in
EYE20_BIG, BROW20_EASE = 1.42, 44                       # round 20: the eyes with their lids, larger about their middles (T-D: large almonds); passes of easing on the knot between the brows
CHIN20_DOWN = 0.0     # round 20: tried 0.010 (the chin lower): the chin came under the collar's starting level and the collar lay on it; left at none
FACE20_WIDER, NECK20_WIDER = 1.07, 1.10
LIPS20_CORNER_UP = 0.004
NOSE_ROOT20_EASE = 36
LIPS20_WIDE = 0.90
LIPS20_TALL, LIPS20_FORWARD, DIP20_EASE, DIP20_FILL = 1.0, 0.0, 10, 0.004   # round 20: the lips' height about their line, metres forward; the fold under the lower lip: passes of easing, metres filled
CHEEK20_EASE, CHEEK20_FULL, CHIN20_NARROW = 30, 0.013, 0.80   # round 20: passes of easing on the cheeks' hard planes; metres the cheeks come forward; the chin's width, of what it was
FACE20_DOWN, FACE20_DOWN_FADE = 0.028, (0.125, 0.175)   # round 20: metres the restored face comes down under the band; the heights (base frame) over which the forehead's skin takes that up
EYE20_BACK, EYE20_DOME, EYE20_GROW = 0.0015, 0.9, (1.35, 1.12)   # round 20: metres the ball's front lies behind the lids' rims; its depth, of what it was; its height and width, of what they were
EYE20_HOOK_UP = 0.55
EYE20_UPPER_DOWN, EYE20_LOWER_UP, EYE20_LID_PROUD = 0.50, 0.14, 0.004   # round 20: the upper lid's edge down and the lower lid's up, in shares of the ball's half height; metres the upper lid stands forward
FACE_NORMALS20_ABOVE = -9.0                            # round 20: metres (final frame): above this the restored face keeps its own normals
LIP_LINE_NORMALS19 = False                           # round 19: the lips' line takes one normal, straight out of the face
MOUTH21_BOX = 0.066                  # round 21: metres each side of the middle line over which the mouth's pocket is shut (0.054 before: the corners stayed open as nicks)
MOUTH21_POCKET = (0.060, 0.070)      # round 21: metres from the middle line over which the mouth's pocket is let fall back (0.036 to 0.050 before: nicks at the corners)
EYE21_ALMOND, MOUTH21_SHUT_TO = 1.65, (0.058, 0.074)      # round 21: the lids' closing reaches this share of the ball's half width; metres from the middle line over which the lips' shutting fades (0.050 to 0.058 before: a nick stood at each corner)
MOUTH_SHUT_KEEP19 = 0.04                             # round 19: share of its height the opening between the lips keeps
MOUTH_SHUT_DEPTH19 = 0.0022                          # round 19: metres
LIP_PART_FILL19 = 0.0                                # round 19: metres the lips' parting is brought forward
LIP_EASE19 = 5                                       # round 19: passes of easing on the nose's foot and the lips
SOCKET_FILL19, FACE_EASE19, FOLD_EASE19 = 0.014, 3, 14   # round 19: metres the eyes' hollows come forward (ball and lids together); passes of easing on the face's front under the brow; passes more on the folds from the nose's wings to the mouth's corners
SLEEVE_REACH_PCT18 = 55                              # round 18 (T-D: wrists bare): the sleeve at the wrist lies at the skin's middling reach in each direction, not its farthest (it stood off the forearm as a cuff)
MOUTH_PIT_FILL18 = 0.010
LID_OUTER18 = 0.3                                    # round 18: the upper lid's fall grows by this share toward the temple (T-D: level almond eyes)
WRIST_SLIM, WRIST_SLIM_REACH = 0.0, 0.30           # round 15: how much slimmer the forearm is at the wrist, and over what length up the forearm that fades
SHOULDER_ROUND_STEPS = 14                            # round 15: pairs of easing and filling steps on the shoulders and upper arms (rounder, no hard edges; the breadth is kept)
BASE_HANDS = False                                   # round 15 trial: the MPFB base's own hands (filled out in 3c), no built fists
BASE_HEAD_W, BASE_JAW_W, BASE_JAW_Y = 0.920, 0.93, -0.10   # the head across, of the base's; the jaw across at the mouth's level over that; where (the base's own y)
EYE_SQUASH, EYE_WIDER, EYE_SQ_REACH, EYE_DOME_FROM, EYE_DOME_KEEP, EYE_BACK = 0.80, 1.50, (0.040, 0.075), 0.020, 0.55, -0.002
MOUTH_NARROW, NOSE_NARROW, LIPS_FULLER, LIPS_FORWARD = 0.86, 0.78, 0.45, 0.002
CHIN_ROUND, CHIN_FORWARD, MOUTH_CORNER_UP, JAW_CORNER_ROUND = 0.36, 0.017, 0.0045, 0.42   # the face's lower third: narrower toward a small round chin, the chin forward under the lips, the mouth's corners a little up, the jaw's lower corners eased (T-D: a small round chin, a mouth at rest with lifted corners)
# round 16 (T-D: a young smooth oval face, almond eyes with lids, a narrow nose, a small full mouth, a smooth neck; his: the eyes lay 38 mm behind the brow, the nose's root in a notch)
EYE_REGION_FORWARD, BROW_BACK, NOSE_ROOT_FORWARD, FACE_SMOOTH_STEPS, NECK_SMOOTH_STEPS = 0.012, 0.005, 0.011, 10, 40
BALL_FILL, LIPS_SHUT_REACH, LIP_UPPER_FULL, LIP_LOWER_FULL, LIP_LINE_IN16 = 1.17, 0.034, 0.0060, 0.0110, 0.0010
MUZZLE_BACK16 = 0.011                                # metres the mouth's region is set back
LIP_CORNER_UP16, LIP_BOW_DOWN16, CHIN_ARC16 = 0.0055, 0.0018, 0.026   # metres: the lips' corners up, the middle of their line down, the chin's sides up into an arc   # the eye's ball grown across and up so that it fills the lids' opening; metres over which the parted lips are brought together; the upper and the lower lip forward; the line between them pressed in   # metres the eyes with their lids come forward; the brow over them goes back; the nose's bridge comes forward at its root; pairs of easing and filling steps on the cheeks, the brow and the temples; on the neck
BASE_ROWS_TD = (0.300, 0.079, -0.002, -0.069, -0.125, -0.158, -0.214)        # T-D's rows (round 13, by code): under the crown, the brow's top, the lower lid's foot, the nose's foot, the lips' line, the crease, the chin's edge
COLLAR_TOP_DOWN = 0.470                              # metres under the bead band's top where the collar begins on the neck (T-D: 0.30 of the height down from the tips)
# round 13, T-D measured by code down three strips through the first figure's collar (rows 485 to 552 of the sheet at the middle, the figure 1294 rows
# high): it is 0.052 of the height from its top edge to its foot at the front (his was 0.066), its top edge lies 0.309 of the height under the tips at the
# front's middle (his 0.278) and it rises to the neck's foot at the sides; its bands, from the neck: lapis 0.0058 of the height, red 0.0077, turquoise
# 0.0077, lapis 0.0093, the gold between them 0.0035 to 0.006. The bands' edges as shares of its length:
COLLAR_BANDS_TD = (0.03, 0.177, 0.259, 0.373, 0.483, 0.621, 0.745, 0.94)   # round 14 (T-D: narrow, even bands between thin gold rims; his gold lines were 0.06 to 0.135 of the collar's length): the gold rims 0.03 to 0.06
COLLAR_FRONT_DOWN, COLLAR_FRONT_HALF_ANGLE, COLLAR_FRONT_FLAT = 0.050, 1.75, 0.0   # metres down its own slope the collar begins at the front's middle; and the angle to each side over which that fades to none
COLLAR_START_SINK = 0.05                              # metres the collar's inner edge may lie under that level where the shoulder's own skin is lower
COLLAR_STEEPER_BEHIND = 18.0                          # degrees more it may fall over the shoulders' edge and the back (it stood off the shoulder's fall as a lip)
COLLAR_EVEN_STEPS = 24                                 # steps the collar's lines are evened round the neck
COLLAR_TUCK = 0.007                                    # metres the skin lies under the collar's stones at the least
COLLAR_SHOULDER_FLAT17 = 0.92
COLLAR_GOLD_PROUD, COLLAR_STONE_RELIEF = 0.0045, 0.10    # round 12: metres the gold between the bands stands over the stones; how much of the stones' own relief is kept
COLLAR_RELIEF = 0.22                                  # round 11: how much of the bands' own relief is kept (it stood off the chest as a plate with a thick edge and tubes in the outer band)
COLLAR_LIFT, COLLAR_FLATTEST, COLLAR_STEEPEST = 0.010, 2.0, 68.0   # metres it clears the skin by; its slope's limits in degrees under the level
COLLAR_LENGTH, COLLAR_V_DEEPER, COLLAR_V_HALF_ANGLE = 0.255, 0.0, 0.75   # T-D (round 10): a round collar, the same breadth all round: to 0.11 of the height at the shoulders and 0.335 of the height down at the front; no V
# round 22: the face, part by part (see the round-22 block)
FACE22 = True
# round 23: the face as one smooth relief (see the round-23 block). Metres, the base's frame: y up, the lips' line near -0.117, the eyes at 0.058
FACE23 = not os.environ.get('K1_NO23')
JAW23_FROM, JAW23_TO, JAW23_IN, JAW23_POWER, JAW23_NECK = -0.06, -0.235, 0.20, 2.6, (-0.30, -0.225)   # the lower face drawn in to an oval: from this height to this, by this share at the most; faded out down the neck
JAW23_WIDTHS = ((-0.32, 1.0), (-0.29, 1.0), (-0.26, 0.93), (-0.24, 0.943), (-0.22, 0.95), (-0.20, 0.96), (-0.18, 1.02), (-0.16, 1.08), (-0.14, 1.12), (-0.12, 1.10), (-0.10, 1.12), (-0.085, 1.03), (-0.06, 1.0), (0.2, 1.0))   # height, and the factor on the head's width there (T-D's width over round 23's first)
GROUND23_SIGMA = 0.030                                # the reach over which the ground is evened
NOSE23_ROOT_Y, NOSE23_TIP_Y, NOSE23_ROOT_H, NOSE23_TIP_H, NOSE23_UNDER = 0.085, -0.042, 0.003, 0.046, 0.019
NOSE23_HALF, NOSE23_SQUARE, NOSE23_BALL, NOSE23_WING, NOSE23_WING_AT, NOSE23_NOSTRIL = (0.0115, 0.0240), 2.4, 0.004, 0.015, 0.034, 0.004
MOUTH23_Y, MOUTH23_HALF, MOUTH23_CORNER_UP, MOUTH23_MUZZLE, MOUTH23_UNDER = -0.115, 0.054, 0.008, 0.011, 0.0035
LIPS23, MOUTH23_LINE = (0.0090, 0.0120, 0.020, 0.027, 0.20, 0.75), (0.0030, 0.0030)   # the upper and lower lip: metres proud, their heights at the middle, the bow's dip, how round they swell; the line: its depth and half height
NECK23_WIDER = (0.40, -0.31, -0.185)                       # the neck's front part wider: by this share, from this height (rising over 0.05 m) up to this height (falling over 0.03 m)
ROUNDPLAN23 = (0.19, 0.045, -0.215, 0.060)                  # the head's section in plan as an ellipse: its depth in metres, the front's ground from front_x, the fill's lowest height (at the chin) and its rise by 0.15 m from the middle (the jaw's line)
LOWCHEEK23 = (0.0, -0.140, 0.120, 0.050, 0.045)          # the lower cheeks forward: metres, its height, metres from the middle line, its reach in height and across
JAWLINE23 = (0.030, -0.215, 0.028, 0.030)                  # the jaw's line: metres the front falls back under it, its height at the chin, its rise by 0.10 m from the middle, the fall's reach
CHEEK23_LOW = (0.010, -0.125, 0.105)                        # the lower cheeks' fullness: metres, its height, metres from the middle line
CHIN23, CHEEK23, SOCKET23, EYE23_RELIEF = (0.022, -0.180), (0.012, -0.05, 0.090), 0.004, 1.25
EYE23_ZONE = (0.010, 0.047, 0.060)                      # the eyes' fine relief is kept within this oval: metres over the eye's middle, its half height and half width
FACE23_EDGE_EASE = 60
FACE23_UNFOLD = 8
ROUND23, BALL23_WIDER, BALL23_OUT = 0.030, 1.10, 0.003   # metres the face's front falls back toward the temples and the jaw's sides (an oval in plan, not a block); the balls across, and metres outward
FACE23_TOP = (0.120, 0.146)
EYE23_ANALYTIC = not os.environ.get('K1_NOEYE23')
HAND24_CLOSE = None if os.environ.get('K1_NOHAND24') else (1.02, 0.10, 2.6)   # round 24: the fingers' width of their spacing; the end joints fuller by this share; how flat their sides lie
NORMALS25 = None if os.environ.get('K1_NONORMALS25') else (-0.33,)   # round 25 (the lead: a jagged split at the mouth; forehead, nose and fists stamped; one controlled local face-normal trial). MEASURED: the skin's shading normals were summed over the triangle list as it stood before the face was shaped (line 415), which still holds the mouth's and the nostrils' pockets and every triangle taken out since; the shipped upper lip's shading normals stood up to 83 degrees off their own triangles. On the head (above this height) each point's shading normal is now summed over the triangles that ship, weighted by area. No point moves
LIPS25 = None if os.environ.get('K1_NOLIPS25') else (0.0022, 0.0045, 0.25, 0.37, 0.7)   # round 25 (the lead: the mouth has a jagged split; a softer, closed parting). MEASURED on the shipped mesh: each lip's relief fell to nothing at the parting and the line lay 3 mm under the ground, so the lips stood as two ridges with a slot between them 10 to 12 mm deep within 4 mm of the line (one row of triangles each side, own normals up to 82 degrees apart across an edge). Now each lip stays full from its crest to the parting (it falls by this share of its height: the upper's, the lower's) and the two meet in one shallow crease: metres deep under the lower-standing lip, metres its reach each side; and toward the corners each lip's height runs out with this power (it ended in an upright edge at each corner of the lower lip)
CHEEK25 = None if os.environ.get('K1_NOCHEEK25') else tuple(float(v) for v in os.environ.get('K1_CHEEK25', '0.004,0.080,0.060').split(','))   # round 25 (the lead: the cheek's turn into the jaw). MEASURED in plan at -0.10: the skin's turn from straight ahead fell from 27 degrees at 40 mm to 9 at 60 to 70 mm (a flat front on the cheek) and then ran to 44 at 100 mm: a plate with an edge. The cheek's swell: metres (0.012 before), metres from the middle line (0.090), its reach across (0.040). K1_CHEEK25 and K1_ROUND25 are for trials only
ROUND25 = None if os.environ.get('K1_NOROUND25') else tuple(float(v) for v in os.environ.get('K1_ROUND25', '0.015,0.035,0.130').split(','))   # round 25 (the lead: the cheek's turn into the jaw). MEASURED in plan: the front lay nearly flat out to 80 mm from the middle line and then turned 12 degrees in each 10 mm (a plate with a rounded edge). The cheeks and jaw fall back sooner: metres at the most, from this far off the middle line to this far; nothing over the eyes' height, nothing down the neck
JAW25 = (0.014, 0.055) if os.environ.get('K1_JAW25') else None             # round 25, tried and NOT kept (off unless K1_JAW25 is set): the front's fall under the jaw's line begun this far over the line, with this reach (0 and 0.030 stand). MEASURED: it moved the neck by up to 3.7 mm and the shoulders under the collar by up to 13.8 mm, which the round does not allow; the cheek's turn is done by ROUND25 above the jaw's line instead
LIPS24_EVEN = 0.0                                          # round 24, tried and left off (0): at 4.8 mm from the parting each lip's first row folded more skin onto the line, and the parting ran in larger teeth
NECK24_LOW = None   # round 24, first try, left off: the low neck's width scaled by height, ((-0.290, 1.0), (-0.272, 0.88), (-0.256, 0.71), (-0.240, 0.70), (-0.226, 0.91), (-0.212, 1.0)). MEASURED by level cuts through the triangles: still 0.340 m at -0.24 (T-D 0.291), the widest point 0.23 m behind the face (the neck's sides running out to the shoulders), while the throat in front was drawn thin
NECK24_COLUMN = ((-0.205, 0.30), (-0.215, 0.150), (-0.25, 0.146), (-0.26, 0.150), (-0.27, 0.160), (-0.28, 0.175), (-0.29, 0.215), (-0.30, 0.30))   # round 24: the neck as a column: height, and the half width no point of the neck's skin passes (T-D: 0.289 m wide at -0.20, 0.291 at -0.24, 0.349 at -0.28); the throat in front keeps its own width
JAW24 = (0.036, 0.040, 0.005)                             # round 24 (the lead: the broad cheek-to-jaw transition): the chin's swell across (was 0.042), the jaw line's rise by 0.10 m from the middle (was 0.028: a wide U), the lower cheeks' added fullness (was 0.010)
NOSE24_RIDGE, NOSE24_UNDER, NOSE24_LIP = 0.6, 2.6, (0.010, 0.036, 0.018, 0.040)   # round 24 (the lead: the nose pointed in profile). MEASURED on the middle line: the ridge lay flat from the brow to 0.00 and then rose 26 mm in 30 mm to a ball set on its end (a hollow ridge, an upturned point), and the skin under it lay 47 mm behind the tip, 20 mm behind the lips. The ridge's rise by height now runs with this power (under 1: straight in profile, no hollow), the ball is nearly gone, the tip's underside falls with this roundness (2: a slope; more: a round end), and the skin between nose and lip is filled: metres, its height over the lips' line, its reach in height and across
NOSE24_DIMPLE = (0.0055, 0.0055, 0.0070)                  # each nostril as a soft dimple: metres deep, its half height and half width
NOSE24_SPREAD = 0 if os.environ.get('K1_NOSPREAD24') else 4   # round 24: the skin under the nose laid out evenly (rounds), in place of one pole at each nostril
EYE24_DOME = (0.0125, 0.058, 0.029, 0.003, 1.3)           # round 24: the ball under the lids as one low dome: metres proud, its half width and half height, metres its middle lies over the eye's line, its roundness
EYE24_EDGE, EYE24_STEP = (0.0030, 0.0022, 0.0042), 0.0040   # the lids' edges: the upper's and the lower's, metres proud, their half width; the ball lies this far behind the lids
EYE23_UPPER = 1.35                                        # the upper lid's edge stands this much prouder than the lower's
EYE23_AT = (0.003, 0.078)                                  # each eye's middle: metres over the old eyes' row, metres from the face's middle line
EYE23_ALMOND, EYE23_TILT_DEG = (0.044, 0.0098, 0.0068), 5.0   # each eye's opening as an almond: half its width, its height over and under the corners' line; the outer corner this much higher
EYE23_LID, EYE23_BALL = (0.0110, 0.0135), (0.0030, 0.0120)   # the lids' edge: metres proud, its half width; the ball: metres set back at the lids, its dome's height
EYE23_CREASE, EYE23_BROW = (0.0070, 0.0155, 0.0048), (0.0065, 0.047, 0.013, 0.0120)   # the upper lid's crease: depth, metres over the lid's edge, half width; the brow: proud, over the eye's middle, its fall toward the temple, half width
BAND22_SEAT, BAND22_SEAT_REACH, BAND22_OUTER = 0.972, 0.060, (-3.796, 0.273, 0.211)        # round 22: the skull under the band's rim, of the band's own half widths; metres under the rim over which that fades
WAIST22_OUT, WAIST22_UNDER, WAIST22_FALL = True, 0.002, 0.30   # round 22: the body runs out to the cloth's top edge: metres under the cloth it stays, and how fast it falls away above the edge (metres in per metre up)
RIM22_INSIDE = 0.035                                # round 22: metres the wrap's top rim lies inside the cloth (0: it stands on it as before)
WRIST23_RUN = (-0.036, -0.022, -0.012, -0.0055, -0.002, 0.0)   # round 23: the sleeve's rings toward the hand, metres under the forearm's own section
HAND23_LARGER = float(os.environ.get('K1_HAND23', 1.16))  # round 23: the fists, over round 22's
FOREARM22_FULLER = 1.55                              # round 22: the forearms about their own middle line, over the arms' fullness
CHIN22_SHORT, GROOVE22_FILL, CHIN22_NARROW, CHIN22_EASE = 0.78, 0.008, 0.86, 12     # the lower face's height under the lips, of what it was; metres the groove under the lower lip is filled; the chin across; passes of easing
LIP22_Y = -0.125
LOWER_LIP22_FORWARD, LOWER_LIP22_UP, LIPS22_FULL, INNER22_BACK, UPPER_LIP22_DOWN = 0.0055, 0.0055, 0.0160, 0.008, 0.0010
MOUTH22_NARROW, MOUTH22_UP, UPPER_LIP22_BACK, SLOT22_EASE, FOLD22_EASE = 0.85, 0.008, 0.007, 2, 24
NOSE22_NARROW, NOSE22_DOWN, NOSE22_ROOT, BRIDGE22_WIDER = 0.66, 0.010, 0.006, 1.08
SOCKET22_FILL, BALL22_DOME, BALL22_BACK = 0.007, 0.0045, 0.0005
EYE22_OPEN = (0.0125, 0.038)                          # round 23: 0.016 high before (T-D: the lids half lowered)
LID22_EDGE, LID22_TALL, LID22_PROUD, CREASE22_IN, LOWER_LID22_PROUD = 0.55, 1.25, 0.0050, 0.0035, 0.0012   # the lid's edge over the ball's middle, in half heights; the lid's height in half heights; metres proud; the crease; the lower rim
BROW22_OVER, BROW22_FALL, BROW22_HALF, BROW22_PROUD, BROW22_UNDER = 0.044, 0.012, 0.0055, 0.0050, 0.0025   # metres over the eye's middle; the arc's fall toward the temple; the band's half height; proud; the line cut under it
EAR22_ROOT, EAR22_TURN_DEG, EAR22_DEPTH, EAR22_TALL, EAR22_UP = 0.200, 16.0, 0.80, 0.62, 0.012   # round 23 (T-D: the ear stands about 0.034 m off the head, MEASURED on its sheet): turned 28 degrees before
HEAD21_NARROW = 0.90                                 # round 21: the head and its crown across, of what they were (T-D over the height: the face 0.096, the head with its ears 0.112, the band 0.117, the tips 0.159; his 0.104, 0.130, 0.127, 0.175)
HEAD21_JAW = (0.0, -0.13, 0.07)                       # round 21: the lower face narrower still by this share, about this height (the lips' line is at -0.11, the chin at -0.21), over this spread in metres
HEAD21_FROM_Y, HEAD21_NECK_Y, HEAD21_NEAR = -0.10, (-0.34, -0.20), (0.24, 0.27)   # metres: over this height all of it; the fade down the neck; under that height only what lies this near the middle line (the discs stand further out)
TD_ROBE_TOP_DOWN = 0.447                             # T-D: the robe's top edge, down from the crown's tips, of the height


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


j, prims = load_glb(BASE + '/king_left1.glb')
gold, robe = prims[0], prims[1]
log = {}

# ---- 1. the robe: one smooth tapering surface in place of the ribbed one (same triangles, same UVs) ----
P = robe['POSITION']
ytop, ybot = P[:, 1].max(), P[:, 1].min()
cz = CENTRE[2]
cx_fit = np.polyfit(P[:, 1], P[:, 0], 1)            # the robe's axis leans a little: centre x as a line in y


def robe_coords(Q):
    cx = np.polyval(cx_fit, Q[:, 1])
    return np.arctan2(Q[:, 2] - cz, Q[:, 0] - cx), np.hypot(Q[:, 0] - cx, Q[:, 2] - cz), cx


def robe_basis(th, y):
    yn = (y - ybot) / (ytop - ybot) * 2 - 1
    cols = []
    for k in range(5):
        pk = yn ** k
        cols.append(pk)
        for m in range(1, 5):
            cols += [pk * np.cos(m * th), pk * np.sin(m * th)]
    return np.stack(cols, 1)


th, r, cx = robe_coords(P)
coef, *_ = np.linalg.lstsq(robe_basis(th, P[:, 1]), r, rcond=None)
r_fit = robe_basis(th, P[:, 1]) @ coef
log['robe_rms_ripple_removed_mm'] = float(np.sqrt(((r - r_fit) ** 2).mean()) * 1000)
log['robe_max_ripple_removed_mm'] = float(np.abs(r - r_fit).max() * 1000)
P[:, 0] = cx + r_fit * np.cos(th)
P[:, 2] = cz + r_fit * np.sin(th)
# the robe is slimmer front to back than it stood (S08 shows him from the side: a slender wrap, not a barrel); the body it
# hides, its top rim and its hem band go with it, and the body above the rim stays as it is
# round 10: the robe grew slimmer front to back toward the hem by three tenths (0.59 m at the top, 0.42 m at the hem), so that from the look
# view he stood on a point and read slender; LOOK's robe is a straight column. The hem keeps more of the top's depth.
def robe_depth_at(y):
    return ROBE_DEPTH * (1 + ROBE_HEM_FULLER * np.clip((ytop - y) / (ytop - ybot), 0, 1))


def robe_wider_at(y):
    # round 21: and by T-D's own widths, row by row (build21.py): a little slimmer under the elbows, the hips kept, the hem wider
    return (robe_depth_at(y) / ROBE_DEPTH - 1) * (ROBE_HEM_WIDER / ROBE_HEM_FULLER) + np.interp(y, WRAP21_Y, WRAP21_WIDER)


P[:, 0] = cx + robe_depth_at(P[:, 1]) * (P[:, 0] - cx)
# and across: T-D's robe is 0.17 of the height across under the arms, 0.20 at the hips and 0.155 at the hem (STATED, read off the sheet by eye);
# his ran 0.21, 0.19, 0.14: a cone. It is made wider toward the hem.
P[:, 2] = cz + robe_wider_at(P[:, 1]) * (P[:, 2] - cz) + P[:, 2] - cz
G = gold['POSITION']
first0, wid0 = weld(G)
lab = components(wid0[gold['I']], len(first0))[wid0]
main = lab == np.bincount(lab).argmax()
cymin, cymax = np.zeros(lab.max() + 1) + 9, np.zeros(lab.max() + 1) - 9
np.minimum.at(cymin, lab, G[:, 1])
np.maximum.at(cymax, lab, G[:, 1])
trim = ~main & (cymin[lab] > ybot - 0.12) & (cymax[lab] < ytop + 0.06)       # the rim at the robe's top and the band at its hem
wg = np.where(trim, 1.0, main * np.clip((ytop - G[:, 1]) / 0.06, 0, 1) * np.clip((G[:, 1] - (ybot - 0.10)) / 0.08, 0, 1))
# the rim and the hem band lie close on the cloth (they stood off it as a ledge and a flare): T-D's hem is a thin flat band
thg, rg, gcx0 = robe_coords(G)
r_cloth = robe_basis(thg, np.clip(G[:, 1], ybot, ytop)) @ coef
r_new = r_cloth + 0.003 + TRIM_STANDOFF * np.maximum(rg - r_cloth, 0)
log['trim_standoff_before_mm'] = float((rg - r_cloth)[trim].max() * 1000)
G[trim, 0] = (gcx0 + r_new * np.cos(thg))[trim]
G[trim, 2] = (cz + r_new * np.sin(thg))[trim]
log['trim_standoff_after_mm'] = float((r_new - r_cloth)[trim].max() * 1000)
gcx = np.polyval(cx_fit, G[:, 1])
G[:, 0] = G[:, 0] + wg * (robe_depth_at(G[:, 1]) - 1) * (G[:, 0] - gcx)
G[:, 2] = G[:, 2] + wg * robe_wider_at(G[:, 1]) * (G[:, 2] - cz)
log['robe_depth'] = {'factor': ROBE_DEPTH, 'depth_m': float(np.ptp(P[:, 0])), 'width_m': float(np.ptp(P[:, 2])), 'trim_vertices': int(trim.sum()), 'body_vertices_moved': int((wg > 0).sum() - trim.sum())}
first, wid = weld(P)
robe['NORMAL'] = smooth_normals(P, robe['I'], wid, len(first))
up = np.array([0.0, 1.0, 0.0])
T = np.cross(up, robe['NORMAL'])
T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
robe['TANGENT'][:, 3] = 1.0
robe['TANGENT'][:, :3] = T                           # the robe's normal map is laid flat, so only the frame's being sound matters

# the gold figure under and round the robe: nothing of the body may stand through the smooth cloth
G = gold['POSITION']
thg, rg, cxg = robe_coords(G)
in_y = (G[:, 1] > ybot + 0.03) & (G[:, 1] < ytop - 0.03)
rf = robe_basis(thg, np.clip(G[:, 1], ybot, ytop)) @ coef
poke = in_y & (rg > rf - 0.006) & (rg < rf + 0.02)
log['body_vertices_through_the_robe'] = int(poke.sum())

# ---- 2. the crown: the old one out (ten flat panels), leaves in ----
ymax = np.zeros(lab.max() + 1) - 9
np.maximum.at(ymax, lab, G[:, 1])
crown_v = ymax[lab] > 0.5
crown_t = crown_v[gold['I']].all(1)
old_crown = {'P': G[crown_v].copy(), 'N': gold['NORMAL'][crown_v].copy(), 'UV1': gold['TEXCOORD_1'][crown_v].copy()}
C = G[crown_v]
ccx, ccz = (C[:, 0].min() + C[:, 0].max()) / 2, (C[:, 2].min() + C[:, 2].max()) / 2
base = C[:, 1] < C[:, 1].min() + 0.08
ax0, az0 = np.abs(C[base, 0] - ccx).max(), np.abs(C[base, 2] - ccz).max()
old_base_y, old_top_y = C[:, 1].min(), C[:, 1].max()
log['old_crown'] = {'triangles': int(crown_t.sum()), 'base_y': float(old_base_y), 'top_y': float(old_top_y), 'half_x': float(ax0), 'half_z': float(az0), 'centre': [float(ccx), float(ccz)]}
beads_top = max(d['POSITION'][:, 1].max() for d in prims[2:5])
log['bead_band_top_y'] = float(beads_top)
log['old_crown_over_height'] = float((old_top_y - beads_top) / HEIGHT)
gold['I'] = gold['I'][~crown_t]
# the lashes: thin strips of the base figure at the lids, which drew as dark specks on a gold face. T-D's face is plain metal
cnt = np.bincount(lab)
cpt = np.zeros(lab.max() + 1)
np.maximum.at(cpt, lab, G[:, 1])
lash = (cnt[lab] < 200) & ((cymax - cymin)[lab] < 0.02) & (G[:, 1] > beads_top - 0.17) & (G[:, 1] < beads_top - 0.06) & (G[:, 0] > G[main, 0].max() - 0.20)
lash_t = lash[gold['I']].all(1)
log['lash_strips_removed'] = {'components': int(len(np.unique(lab[lash]))), 'triangles': int(lash_t.sum())}
gold['I'] = gold['I'][~lash_t]
# the brow's beads: each grown about its own middle, toward the sheet's band (T-D: the band is 0.011 of the height)
for d in prims[1:]:
    Q = d['POSITION']
    f1, w1 = weld(Q)
    lb = components(w1[d['I']], len(f1))[w1]
    for c in np.unique(lb[Q[:, 1] > beads_top - 0.12]):
        m = lb == c
        if Q[m, 1].min() > beads_top - 0.12 and np.ptp(Q[m], axis=0).max() < 0.08:
            mid = (Q[m].min(0) + Q[m].max(0)) / 2
            Q[m] = mid + BEAD_GROW * (Q[m] - mid)
            log['beads_grown'] = log.get('beads_grown', 0) + 1
beads_top = max(d['POSITION'][:, 1].max() for d in prims[2:5])

# ---- 3. the sheet's ratio: crown over height. The figure under the crown grows about the soles to make room ----
crown_h = TD_CROWN_OVER_HEIGHT * HEIGHT
s = (TOP_Y - crown_h - SOLE_Y) / (beads_top - SOLE_Y)
log['figure_scale'] = float(s)
for d in prims:
    d['POSITION'] = CENTRE + s * (d['POSITION'] - CENTRE)
G = gold['POSITION']
# ---- 3a. the two fans: T-D's discs are 0.066 of the height across and their handles are stout ----
fans = {}
for c in np.unique(lab):
    m = lab == c
    if m.sum() < 30 or m.sum() > 400 or c == lab[main.argmax()]:
        continue
    Q = G[m]
    ext = np.ptp(Q, axis=0)
    if ext[0] < 0.03 and 0.1 < ext[1] < 0.25 and 0.1 < ext[2] < 0.25 and Q[:, 1].min() > -0.4:     # a thin disc facing forward
        fans.setdefault('disc', []).append(c)
    elif ext[1] > 0.4 and ext.max() < 0.7 and m.sum() < 80 and Q[:, 1].max() < 0.0:               # a long thin handle
        fans.setdefault('stick', []).append(c)
log['fans'] = {'discs': len(fans.get('disc', [])), 'handles': len(fans.get('stick', []))}
grips, fan_parts = [], []
for c in fans.get('stick', []):
    m = lab == c
    Q = G[m]
    mid = Q.mean(0)
    u_, s_, vt = np.linalg.svd(Q - mid, full_matrices=False)
    axis = vt[0] * np.sign(vt[0][1])
    along = (Q - mid) @ axis
    perp = (Q - mid) - along[:, None] * axis
    log['fans']['handle_radius_before_m'] = float(np.linalg.norm(perp, axis=1).max())
    G[m] = mid + along[:, None] * axis + HANDLE_GROW * perp
    tip = mid + along.max() * axis
    grip = mid + (along.min() + GRIP_ALONG * np.ptp(along)) * axis
    # the handle goes through the middle of its fist: the fist's middle is where the body's vertices crowd nearest the handle's
    # foot (found by stepping to the local mean), and the handle leans sideways onto it about its own head, never along its own line
    fist = grip.copy()
    Gm = G[main]
    for _ in range(6):
        near = np.linalg.norm(Gm - fist, axis=1) < FIST_RADIUS
        if near.sum() < 20:
            break
        fist = Gm[near].mean(0)
    off = fist - grip
    off -= (off @ axis) * axis
    if np.linalg.norm(off) > FIST_SHIFT_MAX:
        off *= FIST_SHIFT_MAX / np.linalg.norm(off)
    log['fans'].setdefault('handle_moved_into_fist_mm', []).append(float(np.linalg.norm(off) * 1000))
    lean = 1 - np.clip((along - (along.min() + GRIP_ALONG * np.ptp(along))) / ((1 - GRIP_ALONG) * np.ptp(along)), 0, 1)
    G[m] += lean[:, None] * off                                # the foot goes into the fist; the head, with its disc, stays where it stood
    grips.append(grip + off)
    # the disc that sits on this handle: the nearer one
    best = min(fans.get('disc', []), key=lambda dc: np.linalg.norm(G[lab == dc].mean(0) - tip))
    fan_parts.append((c, best, axis.copy()))
    md = lab == best
    D = G[md]
    foot = D[np.linalg.norm(D - tip, axis=1).argmin()]
    grow = TD_DISC_OVER_HEIGHT * HEIGHT / max(np.ptp(D[:, 1]), np.ptp(D[:, 2]))
    G[md] = foot + grow * (D - foot)
    log['fans']['disc_grow'] = float(grow)
    log['fans']['disc_across_m'] = float(max(np.ptp(G[md][:, 1]), np.ptp(G[md][:, 2])))
# ---- 3c. the hands: the fingers stood as thin flat ribbons round the handles; they are filled out into closed fists ----
Pw = G[first0].copy()
Wt = wid0[gold['I']]
ew = np.unique(np.concatenate([Wt[:, [0, 1]], Wt[:, [1, 2]], Wt[:, [2, 0]], Wt[:, [1, 0]], Wt[:, [2, 1]], Wt[:, [0, 2]]]), axis=0)
degw = np.maximum(np.bincount(ew[:, 0], minlength=len(Pw)), 1).astype(float)
mainw = main[first0]
dist = np.min([np.linalg.norm(Pw - gp, axis=1) for gp in grips], axis=0) if grips else np.full(len(Pw), 9.0)
wh = np.clip((HAND_REACH + 0.05 - dist) / 0.05, 0, 1) * mainw
wh = wh * wh * (3 - 2 * wh)


def wnormals(Q):
    fnw = np.cross(Q[Wt[:, 1]] - Q[Wt[:, 0]], Q[Wt[:, 2]] - Q[Wt[:, 0]])
    N_ = np.zeros_like(Q)
    for k_ in range(3):
        np.add.at(N_, Wt[:, k_], fnw)
    return N_ / np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-12)


def wavg(V):
    return np.stack([np.bincount(ew[:, 0], weights=V[ew[:, 1], k_], minlength=len(V)) for k_ in range(V.shape[1])], 1) / degw[:, None]


def fill_hands(Pw):
    for it in range(HAND_STEPS):
        Nn = wnormals(Pw)
        Nn = wavg(Nn)
        Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-12)
        Pw = Pw + (HAND_FILL_MM / 1000 / HAND_STEPS) * wh[:, None] * Nn
        Pw = Pw + 0.35 * wh[:, None] * (wavg(Pw) - Pw)             # and rounded: each step eases a vertex toward its neighbours
    return Pw


Pw = fill_hands(Pw)
moved = wh[wid0] > 0
log['hands'] = {'grips': [gp.tolist() for gp in grips], 'vertices_moved': int(moved.sum()), 'fill_mm': HAND_FILL_MM, 'reach_m': HAND_REACH,
                'largest_move_mm': float(np.linalg.norm(Pw[wid0] - G, axis=1).max() * 1000)}
G[moved] = Pw[wid0][moved]
gold['NORMAL'][moved] = wnormals(Pw)[wid0][moved]
tg = np.cross(up, gold['NORMAL'][moved])
tg /= np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-9)
gold['TANGENT'][moved, :3] = tg
# ---- 3d. the upper body after T-D: smaller ears, a shorter and slimmer neck, broad shoulders, full arms, the fists apart on the
# chest with short handles and the discs outside the shoulders, the robe's top at the elbows, the collar laid on the body ----
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
bt = float(SOLE_Y + s * (beads_top - SOLE_Y))
Pw = G[first0].copy()
nw_ = len(Pw)
A_ = coo_matrix((np.linalg.norm(Pw[ew[:, 0]] - Pw[ew[:, 1]], axis=1), (ew[:, 0], ew[:, 1])), shape=(nw_, nw_)).tocsr()
geo = []
for gp in grips:
    seeds = np.where(mainw & (np.linalg.norm(Pw - gp, axis=1) < 0.07))[0]
    # round 11: only the hand's own skin. The wrists are crossed, and the other arm's wrist lay inside that ball too: its forearm was then counted to this
    # hand, moved with it and cut with it. The seeds are the largest joined piece of skin in the ball.
    in_ball = np.zeros(nw_, bool)
    in_ball[seeds] = True
    eb = ew[in_ball[ew[:, 0]] & in_ball[ew[:, 1]]]
    lab_b = components(eb.reshape(-1, 2)[:, [0, 1, 1]], nw_)
    cnt_b = np.bincount(lab_b[seeds], minlength=nw_)
    seeds = seeds[lab_b[seeds] == cnt_b.argmax()]
    log.setdefault('hand_seeds', []).append({'in_ball': int(in_ball.sum()), 'own_piece': int(len(seeds))})
    geo.append(dijkstra(A_, indices=seeds, min_only=True))
geo = np.array(geo)
arm_of = np.where(geo.min(0) < ARM_REACH, geo.argmin(0), -1)          # which arm a welded vertex belongs to (-1: none)
dgeo = geo.min(0)


_tb = mainw & (arm_of < 0) & (Pw[:, 1] > bt - 0.95) & (Pw[:, 1] < bt - 0.62)
x_body = float((Pw[_tb, 0].min() + Pw[_tb, 0].max()) / 2)        # the trunk's middle, front to back


def lift_widen(Q, arm=False):
    """The shoulders, chest and arms rise (a shorter neck) and broaden about the middle line; below the elbows it fades out."""
    Q = Q.copy()
    fade = 1 - ss(-1.05, -1.5, Q[:, 1]) if not arm else 1.0
    Q[:, 1] += NECK_SHORTER * ss(bt - 0.36, bt - 0.52, Q[:, 1]) * fade
    wz = ss(bt - 0.47, bt - 0.60, Q[:, 1]) * fade
    Q[:, 2] = cz + (1 + (SHOULDERS_BROADER - 1) * wz) * (Q[:, 2] - cz)
    Q[:, 0] = x_body + (1 + (CHEST_DEEPER - 1) * wz * ss(-1.00, -0.85, Q[:, 1])) * (Q[:, 0] - x_body)      # and deepen about the body's own axis, down to the robe's top
    Q[:, 1] += SHOULDERS_SQUARER * ss(0.24, 0.45, np.abs(Q[:, 2] - cz)) * ss(bt - 0.95, bt - 0.62, Q[:, 1])      # the shoulders' points rise: a level line, not a fall
    return Q


# the ears lie closer to the head (they stood out beyond the skull's width above them)
headw = mainw & (Pw[:, 1] > bt - 0.30) & (Pw[:, 1] < bt - 0.03) & (np.abs(Pw[:, 2] - cz) < 0.30)
dz = Pw[:, 2] - cz
earm = headw & (np.abs(dz) > EAR_ROOT)
Pw[earm, 2] = cz + np.sign(dz[earm]) * (EAR_ROOT + EAR_KEEP * (np.abs(dz[earm]) - EAR_ROOT))
ear_mid_y = float(Pw[earm, 1].mean())
Pw[earm, 1] = ear_mid_y + (EAR_TALLER + (1 - EAR_TALLER) * np.clip(1 - (np.abs(dz[earm]) - EAR_ROOT) / 0.02, 0, 1)) * (Pw[earm, 1] - ear_mid_y)   # and are shorter
Pw[earm, 0] += EAR_FORWARD * np.clip((np.abs(dz[earm]) - EAR_ROOT) / 0.012, 0, 1)
# the jaw: rounder, fuller from the chin to the cheeks (T-D: a round, full lower face)
jw = mainw & (np.abs(dz) <= EAR_ROOT) & (Pw[:, 1] > bt - 0.40) * (Pw[:, 1] < bt - 0.10)
wj = ss(bt - 0.385, bt - 0.33, Pw[:, 1]) * (1 - ss(bt - 0.25, bt - 0.12, Pw[:, 1])) * jw * (1 - ss(0.75 * EAR_ROOT, EAR_ROOT, np.abs(dz)))
Pw[:, 2] = cz + (1 + (JAW_ROUNDER - 1) * wj) * (Pw[:, 2] - cz)
# the neck: slimmer about its own line
neckw = mainw & (np.abs(dz) < 0.27) & (Pw[:, 1] > bt - 0.60) & (Pw[:, 1] < bt - 0.33) & (arm_of < 0)
wn = ss(bt - 0.33, bt - 0.40, Pw[:, 1]) * (1 - ss(bt - 0.47, bt - 0.58, Pw[:, 1])) * neckw * (1 - ss(0.17, 0.27, np.abs(dz)))   # round 13: the neck thicker (T-D), fading into the shoulders (a hard edge at 0.22 m stood as a step at the neck's foot)
xn = float(Pw[neckw & (np.abs(dz) < 0.22) & (Pw[:, 1] > bt - 0.46), 0].mean())
Pw[:, 0] = xn + (1 - (1 - NECK_SLIMMER) * wn) * (Pw[:, 0] - xn)
Pw[:, 2] = cz + (1 - (1 - NECK_SLIMMER) * wn) * (Pw[:, 2] - cz)
# the body rises and broadens
Pw[mainw] = lift_widen(Pw[mainw])
grips2 = [lift_widen(gp[None], arm=True)[0] for gp in grips]
# the arms: fuller about their own middle line
for k in range(len(grips)):
    m = (arm_of == k) & (dgeo > WRIST_AT - 0.025)
    edges = np.arange(WRIST_AT - 0.025, ARM_REACH + 0.06, 0.05)
    mids, cen = [], []
    for lo in edges[:-1]:
        mm = m & (dgeo >= lo) & (dgeo < lo + 0.05)
        if mm.sum() > 3:
            mids.append(lo + 0.025)
            cen.append(Pw[mm].mean(0))
    cen = np.array(cen)
    c_ = np.stack([np.interp(dgeo[m], mids, cen[:, i]) for i in range(3)], 1)
    # round 19 (T-D at native size: heavy forearms about 0.16 m thick to the wrists, heavy upper arms; his forearms were 0.095 m): the fullness runs to the wrist and keeps more of itself up the upper arm
    wa = (ARM_FULL_WRIST19 + (1 - ARM_FULL_WRIST19) * ss(WRIST_AT + 0.06, ELBOW_AT, dgeo[m])) * (1 - ARM_FULL_UPPER_LESS19 * ss(ELBOW_AT + 0.04, ARM_REACH - 0.06, dgeo[m])) * (1 - ss(ARM_REACH - 0.20, ARM_REACH, dgeo[m]))   # (and the fullness fades toward the shoulder, which stood as a ball) round 11: the forearm swelled toward the wrist; it is slim at the wrist and fills toward the elbow
    wa = wa + (FOREARM22_FULLER - 1) / (ARMS_FULLER - 1) * (1 - ss(ELBOW_AT + 0.02, ELBOW_AT + 0.22, dgeo[m])) * (0.55 + 0.45 * ss(WRIST_AT, WRIST_AT + 0.12, dgeo[m]))     # round 22 (T-D: the forearms heavy to the wrists, the hands lying on them; his thin, the fists standing on them as knobs)
    Pw[m] = c_ + ((1 + (ARMS_FULLER - 1) * wa) * (1 - WRIST_SLIM * (1 - ss(WRIST_AT, WRIST_AT + WRIST_SLIM_REACH, dgeo[m]))))[:, None] * (Pw[m] - c_)      # round 15 (T-D: slender wrists): slimmer toward the wrist
    ua_ = (dgeo[m] > ELBOW_AT + 0.06) & (dgeo[m] < ELBOW_AT + 0.16)          # round 12: the upper arm's thickness about its own line, for the report
    log.setdefault('upper_arm_across_m', []).append(float(2 * np.percentile(np.linalg.norm((Pw[m] - c_)[ua_], axis=1), 90)) if ua_.sum() > 5 else None)
    fa_ = (dgeo[m] > WRIST_AT + 0.10) & (dgeo[m] < ELBOW_AT - 0.10)
    log.setdefault('forearm_across_m', []).append(float(2 * np.percentile(np.linalg.norm((Pw[m] - c_)[fa_], axis=1), 90)) if fa_.sum() > 5 else None)
# round 11: the shoulders soft, as T-D's (each stood as a ball with a crease under it where the upper arm began): the skin there eases toward its
# neighbours, step by step, from the shoulder's top to above the elbow, outside the collar's reach
w_sh = mainw * ss(SHOULDER_SOFT_FROM, SHOULDER_SOFT_FROM + 0.08, np.abs(Pw[:, 2] - cz)) * ss(bt - 1.02, bt - 0.90, Pw[:, 1]) * (1 - ss(bt - 0.50, bt - 0.43, Pw[:, 1]))
sh_before = Pw.copy()
for _ in range(SHOULDER_SOFT_STEPS):
    Pw = Pw + 0.5 * w_sh[:, None] * (wavg(Pw) - Pw)
# the easing draws the skin in; the breadth each row had is given back (T-D's shoulders stand 0.141 to 0.153 of the height each side, and so did his)
sh_m = w_sh > 0.01
yb_ = np.arange(bt - 1.04, bt - 0.40, 0.03)
r_sh = np.ones(len(yb_))
for i_, y_ in enumerate(yb_):
    mm = sh_m & (np.abs(sh_before[:, 1] - y_) < 0.03)
    mm2 = sh_m & (np.abs(Pw[:, 1] - y_) < 0.03)
    if mm.sum() > 3 and mm2.sum() > 3:
        r_sh[i_] = np.abs(sh_before[mm, 2] - cz).max() / np.abs(Pw[mm2, 2] - cz).max()
r_sh = np.convolve(np.pad(r_sh, 1, mode='edge'), [0.25, 0.5, 0.25], mode='valid')
Pw[:, 2] = cz + (Pw[:, 2] - cz) * (1 + (np.interp(Pw[:, 1], yb_, r_sh) - 1) * w_sh)
log['shoulders_soft'] = {'steps': SHOULDER_SOFT_STEPS, 'vertices': int((w_sh > 0.01).sum()), 'largest_move_m': float(np.linalg.norm(Pw - sh_before, axis=1).max()),
                         'half_before_m': float(np.abs(sh_before[w_sh > 0.01, 2] - cz).max()), 'half_after_m': float(np.abs(Pw[w_sh > 0.01, 2] - cz).max())}


def rot_to(a, b):
    v, c = np.cross(a, b), float(a @ b)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def rot_part(a, b, share):
    v = np.cross(a, b)
    ang = np.arctan2(np.linalg.norm(v), a @ b) * share
    v = v / np.linalg.norm(v)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K


# the fists apart, each on the chest toward the other shoulder; the handles short; the discs outside the shoulders at the chin's height
log['fans']['placed'] = []
new_discs, new_hands = [], []
front_arm = int(np.argmax([gp[0] for gp in grips2]))
for k, (stick_c, disc_c, a_old) in enumerate(fan_parts):
    F = grips2[k]
    sgn = np.sign(F[2] - cz)
    F2 = np.array([F[0] + (ARM_OVER if k == front_arm else ARM_UNDER) - FISTS_BACK, F[1] + FIST_DROP, cz + sgn * TD_FIST_OUT * HEIGHT])
    md = lab == disc_c
    Dc = (G[md].min(0) + G[md].max(0)) / 2
    Rd = max(np.ptp(G[md][:, 1]), np.ptp(G[md][:, 2])) / 2
    D2 = np.array([CENTRE[0] + DISC_FORWARD, TOP_Y - TD_DISC_DOWN * HEIGHT, cz + sgn * TD_DISC_OUT * HEIGHT])
    dirn = (D2 - F2) / np.linalg.norm(D2 - F2)
    Rf, Rh = rot_to(a_old, dirn), rot_part(a_old, dirn, HAND_TURN_SHARE)
    wr = (arm_of == k) & (dgeo > WRIST_AT - 0.03) & (dgeo < WRIST_AT + 0.04)
    Wp = Pw[wr].mean(0)
    Tv = F2 - Wp - Rh @ (F - Wp)
    m = arm_of == k
    wh_ = (1 - ss(WRIST_AT - 0.045, WRIST_AT + 0.055, dgeo[m]))[:, None]
    wf_ = (1 - ss(WRIST_AT + 0.055, ELBOW_AT, dgeo[m]))[:, None]
    Pw[m] = Pw[m] + wf_ * Tv + wh_ * ((Pw[m] - Wp) @ Rh.T - (Pw[m] - Wp))
    Pw[m, 1] -= ELBOW_DOWN * ss(WRIST_AT + 0.02, ELBOW_AT - 0.02, dgeo[m]) * (1 - ss(ELBOW_AT + 0.02, ARM_REACH + 0.02, dgeo[m]))   # round 13 (T-D): the elbows lower, so the forearms rise to the fists and cross at mid-chest
    _we = ss(WRIST_AT + 0.10, ELBOW_AT - 0.02, dgeo[m]) * (1 - ss(ELBOW_AT + 0.02, ARM_REACH - 0.05, dgeo[m]))
    _em = m & (dgeo > ELBOW_AT - 0.05) & (dgeo < ELBOW_AT + 0.05)
    Pw[m, 2] -= np.sign(Pw[_em, 2].mean() - cz) * ELBOW_IN * _we          # round 17: the elbows come in under the shoulders
    # round 18 (T-D: straight forearms; his bowed): the forearm's middles, taken in steps along the skin from the wrist to the elbow, are laid on the straight
    # line between the two ends, and each step's skin moves with its middle
    _de = np.linspace(WRIST_AT + 0.02, ELBOW_AT, 13)
    _cm = np.array([Pw[m & (dgeo > d0_ - 0.03) & (dgeo < d0_ + 0.03)].mean(0) for d0_ in _de])
    _al = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(_cm, axis=0), axis=1))]); _al /= _al[-1]
    _ln = _cm[0] + _al[:, None] * (_cm[-1] - _cm[0])
    _dl = (_ln - _cm) * FOREARM_STRAIGHT18
    log.setdefault('forearm_straight', []).append({'arm': int(k), 'largest_bow_m': float(np.linalg.norm(_ln - _cm, axis=1).max()), 'share_taken': FOREARM_STRAIGHT18})
    Pw[m] += np.stack([np.interp(dgeo[m], _de, _dl[:, j_], left=0.0, right=0.0) for j_ in range(3)], 1)
    ms = lab == stick_c
    q = G[ms] - grips[k]
    al = q @ a_old
    perp = q - al[:, None] * a_old
    Lnew = np.linalg.norm(D2 - F2) - 0.93 * Rd
    # round 11: the fist is set by the wrist, as T-D's: the hand runs on from the forearm, bent up a little at the wrist, its back to the front; the wand is laid
    # through the fist's middle to its disc and its foot comes out at the heel of the hand
    ring = mainw & (arm_of == k) & (dgeo > HAND_CUT - 0.01) & (dgeo < HAND_CUT + 0.04)
    S_ = Pw[ring].mean(0)
    E_ = Pw[mainw & (arm_of == k) & (dgeo > HAND_CUT + 0.12) & (dgeo < HAND_CUT + 0.18)].mean(0)
    f_ = (S_ - E_) / np.linalg.norm(S_ - E_)
    u_dir = f_ + np.array(HAND_BEND)
    u_dir /= np.linalg.norm(u_dir)
    C_ = S_ + HAND_LENGTH * u_dir
    dirn2 = (D2 - C_) / np.linalg.norm(D2 - C_)
    # round 12 (T-D: a band at each wrist): the forearm's own line and its skin's reach about that line, for a band laid round it above the wrist's end
    am_ = mainw & (arm_of == k) & (dgeo > HAND_CUT - 0.01) & (dgeo < HAND_CUT + 0.20)
    ta_ = -(Pw[am_] - S_) @ f_
    qa_ = (Pw[am_] - S_) + ta_[:, None] * f_
    b1_ = np.cross(f_, np.array([0.0, 1.0, 0.0]))
    b1_ /= np.linalg.norm(b1_)
    b2_ = np.cross(f_, b1_)
    th_b = np.arange(BAND_NS) / BAND_NS * 2 * np.pi
    r_st = []
    for t0_, t1_ in ((-0.010, 0.022), (0.5 * BAND_LENGTH - 0.030, 0.5 * BAND_LENGTH + 0.010), (BAND_LENGTH - 0.040, BAND_LENGTH - 0.008)):   # the skin's farthest reach in each direction about the forearm's line, at the band's two ends and its middle (one reach for the whole band stood off the wrist as a bangle)
        in_ = (ta_ > t0_) & (ta_ < t1_)
        q2_ = np.stack([qa_[in_] @ b1_, qa_[in_] @ b2_], 1)
        c2_ = 0.5 * (q2_.max(0) + q2_.min(0))                                # the section's own middle (the line from the elbow to the wrist's end runs near the skin's edge: about it the reach ran from 13 to 92 mm, and the band stood off the arm as a bangle)
        q2_ = q2_ - c2_
        ph_, rh_ = np.arctan2(q2_[:, 1], q2_[:, 0]), np.linalg.norm(q2_, axis=1)
        dph_ = np.abs((ph_[None, :] - th_b[:, None] + np.pi) % (2 * np.pi) - np.pi)
        r_ = np.array([np.percentile(rh_[dph_[j_] < np.radians(24)], SLEEVE_REACH_PCT18) if (dph_[j_] < np.radians(24)).any() else np.percentile(rh_, 90) for j_ in range(BAND_NS)])
        for _ in range(2):
            r_ = 0.25 * np.roll(r_, 1) + 0.5 * r_ + 0.25 * np.roll(r_, -1)
        r_st.append(np.concatenate([r_, c2_]))
    r_th = np.array(r_st)
    new_hands.append((k, C_, dirn2, S_, float(np.median(np.linalg.norm(Pw[ring] - S_, axis=1))), f_.copy(), (b1_, b2_), r_th))
    Lnew = np.linalg.norm(D2 - C_) - 0.93 * Rd
    al2 = np.where(al > 0, al * Lnew / al.max(), al * WAND_FOOT / max(-al.min(), 1e-6))
    G[ms] = C_ + al2[:, None] * dirn2 + perp @ rot_to(a_old, dirn2).T
    G[md] = D2 + (G[md] - Dc)
    new_discs.append((D2.copy(), float(Rd), gold['TEXCOORD_1'][md].copy(), disc_c))
    log['fans']['placed'].append({'fist': F2.tolist(), 'disc_centre': D2.tolist(), 'handle_m': float(Lnew), 'hand_turn_deg': float(np.degrees(np.arccos(np.clip(a_old @ dirn, -1, 1))) * HAND_TURN_SHARE),
                                  'disc_centre_down_over_height': float((TOP_Y - D2[1]) / HEIGHT), 'disc_centre_out_over_height': float(abs(D2[2] - cz) / HEIGHT)})
G[main] = Pw[wid0][main]
# round 11: the discs are built anew, each a plate with a raised round rim (the delivered ones were flat sheets without thickness); the old ones' triangles go
gold['I'] = gold['I'][~np.isin(lab[gold['I']], [dc for _, _, _, dc in new_discs]).any(1)]
extras = []                                                        # parts added to the gold figure beside the leaves: (points, triangles, u-t-profile for the sheets, the old part's places on the light sheets)
for D2, Rd, src_uv1, _ in new_discs:
    b_, h_ = DISC_RIM, DISC_PLATE
    rc_ = Rd - b_
    th0 = np.arcsin(h_ / b_)
    arc = np.linspace(np.pi - th0, -(np.pi - th0), 11)
    prof_r = np.concatenate([[0.0, 0.35 * rc_, 0.7 * rc_], rc_ + b_ * np.cos(arc), [0.7 * rc_, 0.35 * rc_, 0.0]])
    prof_x = np.concatenate([[h_, h_, h_], b_ * np.sin(arc), [-h_, -h_, -h_]])
    NA = 40
    ang = np.arange(NA) / NA * 2 * np.pi
    X = np.stack([D2[0] + prof_x[:, None] + 0 * ang[None], D2[1] + prof_r[:, None] * np.cos(ang)[None], D2[2] + prof_r[:, None] * np.sin(ang)[None]], -1)
    idx = np.arange(X.size // 3).reshape(len(prof_r), NA)
    a, b, c, d_ = idx[:-1], idx[1:], np.roll(idx[1:], -1, axis=1), np.roll(idx[:-1], -1, axis=1)
    tri = np.concatenate([np.stack([a.ravel(), b.ravel(), c.ravel()], 1), np.stack([a.ravel(), c.ravel(), d_.ravel()], 1)])
    Xf = X.reshape(-1, 3)
    rho = np.hypot(Xf[:, 1] - D2[1], Xf[:, 2] - D2[2])
    inner = np.stack([np.full(len(Xf), D2[0]), D2[1] + (Xf[:, 1] - D2[1]) * np.minimum(rho, rc_) / np.maximum(rho, 1e-9), D2[2] + (Xf[:, 2] - D2[2]) * np.minimum(rho, rc_) / np.maximum(rho, 1e-9)], 1)
    fn_ = np.cross(Xf[tri[:, 1]] - Xf[tri[:, 0]], Xf[tri[:, 2]] - Xf[tri[:, 0]])
    tri = tri[np.linalg.norm(fn_, axis=1) > 1e-12]
    fn_ = np.cross(Xf[tri[:, 1]] - Xf[tri[:, 0]], Xf[tri[:, 2]] - Xf[tri[:, 0]])
    bad = (fn_ * (Xf[tri].mean(1) - inner[tri].mean(1))).sum(1) < 0
    tri[bad] = tri[bad][:, [0, 2, 1]]
    uvw = np.stack([0.9 * (Xf[:, 2] - D2[2]) / Rd, 0.65 + 0.25 * (Xf[:, 1] - D2[1]) / Rd, np.ones(len(Xf))], 1)
    extras.append((Xf, tri, uvw, np.concatenate([src_uv1, np.tile([1.0, 0.0, 0.0], (len(src_uv1), 1))], 1)))
log['fans']['new_discs'] = {'count': len(new_discs), 'across_m': float(2 * new_discs[0][1]), 'rim_bead_radius_m': DISC_RIM, 'plate_thickness_m': 2 * DISC_PLATE, 'triangles_each': int(len(extras[0][1]))}
# round 11: the fists are built anew. The delivered hands' fingers lay nearly straight round the handles, as stacked rolls, and no filling closed them.
# Each fist is a closed hand by code: the back of the hand from the wrist to the knuckles, four fingers curled round the wand side by side, the thumb laid
# over the first finger. The old hand's triangles beyond the wrist go; the new hand stands over the wrist's end.
def _tube(cen, rad, helper, ns=10, caps=True, square=2.0, wide=None):
    """A round tube along a line of middles with rounded ends: points, triangles and the middle each point belongs to."""
    cen, rad = np.asarray(cen, float), np.asarray(rad, float)
    tg = np.gradient(cen, axis=0)
    tg /= np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-12)
    q = (0.55, 0.85, 0.999)
    c2 = [cen[0] - tg[0] * rad[0] * q_ for q_ in q[::-1]] + list(cen) + [cen[-1] + tg[-1] * rad[-1] * q_ for q_ in q]
    r2 = [rad[0] * np.sqrt(1 - q_ * q_) for q_ in q[::-1]] + list(rad) + [rad[-1] * np.sqrt(1 - q_ * q_) for q_ in q]
    t2 = [tg[0]] * 3 + list(tg) + [tg[-1]] * 3
    w2 = [1.0] * len(c2) if wide is None else [wide[0]] * 3 + list(wide) + [wide[-1]] * 3       # round 24: each ring's width along the helper's line, of its radius
    if not caps:
        c2, r2, t2 = list(cen), list(rad), list(tg)
        w2 = [1.0] * len(c2) if wide is None else list(wide)
    X, M = [], []
    for c_, r_, t_, w_ in zip(c2, r2, t2, w2):
        b1 = helper - (helper @ t_) * t_
        b1 /= np.linalg.norm(b1)
        b2 = np.cross(t_, b1)
        an = np.arange(ns) / ns * 2 * np.pi
        ca_, sa_ = np.sign(np.cos(an)) * np.abs(np.cos(an)) ** (2.0 / square), np.sign(np.sin(an)) * np.abs(np.sin(an)) ** (2.0 / square)   # square 2: round; above: flat sides with rounded edges
        X.append(c_ + r_ * (w_ * ca_[:, None] * b1 + sa_[:, None] * b2))
        M.append(np.tile(c_, (ns, 1)))
    X, M = np.concatenate(X), np.concatenate(M)
    idx = np.arange(len(X)).reshape(-1, ns)
    a_, b_, c_, d_ = idx[:-1], idx[1:], np.roll(idx[1:], -1, axis=1), np.roll(idx[:-1], -1, axis=1)
    tri = np.concatenate([np.stack([a_.ravel(), b_.ravel(), c_.ravel()], 1), np.stack([a_.ravel(), c_.ravel(), d_.ravel()], 1)])
    return X, tri, M


def _block(mid, axes, half, e1=0.55, e2=0.55, nu=20, nv=12, taper=(0.0, 0.0), one_end=False):
    """A rounded block (a superellipsoid) on three axes."""
    th = np.linspace(-np.pi / 2, np.pi / 2, nv + 1)[:, None]
    ph = (np.arange(nu) / nu * 2 * np.pi)[None, :]
    f = lambda v, e: np.sign(v) * np.abs(v) ** e
    L = np.stack([f(np.cos(th), e1) * f(np.cos(ph), e2), f(np.cos(th), e1) * f(np.sin(ph), e2), f(np.sin(th), e1) * np.ones_like(ph)], -1).reshape(-1, 3)
    l0_ = np.maximum(L[:, 0], 0.0) if one_end else L[:, 0]
    L[:, 1] *= 1 - taper[0] * l0_
    L[:, 2] *= 1 - taper[1] * l0_
    X = mid + (L * np.asarray(half)) @ np.asarray(axes)
    idx = np.arange(len(X)).reshape(nv + 1, nu)
    a_, b_, c_, d_ = idx[:-1], idx[1:], np.roll(idx[1:], -1, axis=1), np.roll(idx[:-1], -1, axis=1)
    tri = np.concatenate([np.stack([a_.ravel(), b_.ravel(), c_.ravel()], 1), np.stack([a_.ravel(), c_.ravel(), d_.ravel()], 1)])
    return X, tri, np.tile(mid, (len(X), 1))


def build_fist(F, a, S, stump_r, f_arm, tb_arm, rb_arm):
    """F: the fist's middle, where the wand passes; a: the wand's line (toward its disc); S: the middle of the wrist's end; stump_r: the wrist's radius there."""
    w = S - F
    Lw = float(np.linalg.norm(w))
    w /= Lw
    n = np.array([1.0, 0.25, 0.0]) - (np.array([1.0, 0.25, 0.0]) @ w) * w       # the back of the hand faces forward and a little up, as T-D's
    n /= np.linalg.norm(n)
    b = np.cross(n, w)
    if b @ a < 0:
        b = -b                                                     # along the knuckles, the first finger toward the disc
    e2 = -w                                                        # away from the wrist
    # round 13: the fingers curl round the wand's own line (they curled round the knuckles' line, square to the forearm, and after the arms were
    # raised the wand cut aslant through them)
    a0 = np.asarray(a, float) / np.linalg.norm(a)
    lean = float(np.arctan2(a0 @ w, a0 @ b))
    lean_c = float(np.clip(lean, -FIST_TURN_MAX, FIST_TURN_MAX))
    b, e2 = np.cos(lean_c) * b + np.sin(lean_c) * w, -np.cos(lean_c) * w + np.sin(lean_c) * b
    tip_ = float(np.clip(np.arcsin(np.clip(a0 @ n, -1, 1)), -FIST_TURN_MAX, FIST_TURN_MAX))     # and the hand tips with the wand, so that the wand does not leave the fist through the fingers
    b, n = np.cos(tip_) * b + np.sin(tip_) * n, np.cos(tip_) * n - np.sin(tip_) * b
    print('fist: the wand leans %.1f degrees from square to the forearm, the fingers turn %.1f with it; the wand stands %.1f degrees out of the hand\'s plane' % (np.degrees(lean), np.degrees(lean_c), np.degrees(np.arcsin(np.clip(a0 @ n, -1, 1)))))
    Fc = F + e2 * 0.035 - n * 0.004                                # the line the fingers curl round
    a = b
    parts = []
    half_n = FIST_THICK / 2
    # the back of the hand and the palm: from just past the wand to over the wrist's end, as thick there as the wrist
    # round 16 (T-D: a broad smooth back of the hand with the knuckles at its far edge; his: four bars, each finger lying the whole way across the hand's
    # back): the back of the hand runs on past the wand to the knuckles, and each finger leaves it there
    mid = F + w * (0.5 * (Lw + 0.014 + 0.004)) + n * 0.002
    parts.append(_block(mid, [w, a, n], [0.5 * (Lw + 0.014 - 0.004), 2.0 * FINGER_PITCH - 0.006, half_n * 1.02], 0.45, 0.62, one_end=True, taper=(1 - WRIST_IN_SLEEVE * stump_r / (2.0 * FINGER_PITCH - 0.006), 1 - WRIST_IN_SLEEVE * stump_r / (half_n * 1.02))))   # round 17: at the wrist its section lies inside the sleeve (its corners stood through the band as torn flaps)
    parts.append(_block(F + e2 * (BACK_PAST_WAND - BACK_PLATE / 2) + n * 0.002, [e2, a, n], [BACK_PLATE / 2, 2.0 * FINGER_PITCH + 0.004, half_n * 1.04], 0.62, 0.74, taper=(-0.10, 0.10)))   # the hand's back on the fingers' own line, as wide as their row, to the knuckles
    # the wrist: a short cuff over the forearm's cut end (T-D has a cuff line at the wrist)
    # round 12 (T-D: a band at each wrist): a flat band round the forearm above the wrist's end, on the forearm's own line and standing just off its skin,
    # with a raised edge at each end (as a cuff on the hand's line it cut through the forearm's skin in ragged patches)
    b1_, b2_ = tb_arm
    bx_ = np.array([-0.050, -0.042, -0.026, -0.010, 0.006, 0.014, 0.016, 0.023, 0.025, 0.033, 0.042, 0.052])                      # metres up the forearm from the wrist's end
    rise_ = BAND_OFF + np.array([-0.026, -0.012, -0.0055, -0.002, 0.0, 0.0002, WRIST_RING18, WRIST_RING18, -0.001, -0.004, -0.008, -0.016])   # round 18 (T-D: wrists bare): no ring, and the sleeve's end up the forearm runs into the skin over 15 mm (it ended in a 2 mm step, a cuff's edge)  #   # round 17: one thin ring; toward the hand the sleeve runs in under the hand's own shape   # round 14 (T-D: a thin band at the wrist): the sleeve lies on the skin and closes the forearm's cut end; only a ring 9 mm long stands up   # the edges stand up; the ends turn in under the skin
    if WRIST23_RUN:                                              # round 23 (the lead: no ragged cuff): the sleeve runs on over the hand's root in one long slope, no short step at the wrist's end
        bx_ = np.array([-0.100, -0.080, -0.060, -0.040, -0.022, -0.006, 0.006, 0.016, 0.025, 0.033, 0.042, 0.052])
        rise_ = BAND_OFF + np.array(WRIST23_RUN + (0.0, 0.0, -0.001, -0.004, -0.008, -0.016))
    th_b = np.arange(BAND_NS) / BAND_NS * 2 * np.pi
    rb_at = lambda x_: np.array([np.interp(x_ + 0.016, [0.0, 0.5 * BAND_LENGTH, BAND_LENGTH], rb_arm[:, j_]) for j_ in range(BAND_NS + 2)])
    mid_b = np.array([(S - f_arm * x_) + rb_at(x_)[BAND_NS] * b1_ + rb_at(x_)[BAND_NS + 1] * b2_ for x_ in bx_])      # each ring's middle: the forearm's own section there
    Xb_ = np.concatenate([m_ + (rb_at(x_)[:BAND_NS] + r_)[:, None] * (np.cos(th_b)[:, None] * b1_ + np.sin(th_b)[:, None] * b2_) for m_, x_, r_ in zip(mid_b, bx_, rise_)])
    ib_ = np.arange(len(Xb_)).reshape(-1, BAND_NS)
    qa_, qb_, qc_, qd_ = ib_[:-1], ib_[1:], np.roll(ib_[1:], -1, axis=1), np.roll(ib_[:-1], -1, axis=1)
    parts.append((Xb_, np.concatenate([np.stack([qa_.ravel(), qb_.ravel(), qc_.ravel()], 1), np.stack([qa_.ravel(), qc_.ravel(), qd_.ravel()], 1)]), np.repeat(mid_b, BAND_NS, axis=0)))
    # round 12 (T-D: fists with separate fingers round the wands): each finger leaves its knuckle at the hand's back, runs out past the wand, turns down
    # before it and comes back under it to the palm: three straight joints with rounded turns (each stood as a ring round the wand: a roll with a bead)
    for i_, (sz, ln) in enumerate(((0.95, 0.93), (1.0, 1.0), (0.95, 0.96), (0.82, 0.84))):
        rf = FINGER_R * sz * FINGER_SLIM17 * FINGER_SLIM18
        arc_ = KNUCKLE_ARC * (1 - ((i_ - 1.4) / 1.9) ** 2)            # round 17: the knuckles lie in a soft arc, the middle finger's the highest
        along = (1.5 - i_) * FINGER_PITCH
        # round 14 (T-D: fingers with knuckles that wrap the wand; his: four stacked rolls): a larger hand, each finger in three flat joints with a
        # raised knuckle, the fingers lying against one another with a shallow groove between
        pts = np.array([(-0.014, 0.026), (0.004 * ln, 0.036), (0.024 * ln, 0.041), (0.048 * ln, 0.036), (0.066 * ln, 0.022), (0.071 * ln, -0.002), (0.062 * ln, -0.028), (0.040 * ln, -0.041), (0.014, -0.036)])   # round 16: from inside the hand's back to the knuckle at its far edge, then round the wand   # (away from the wrist, toward the hand's back), metres from the wand
        cl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
        tt = np.linspace(0, cl[-1], 30)
        path = np.stack([np.interp(tt, cl, pts[:, 0]), np.interp(tt, cl, pts[:, 1])], 1)
        for _ in range(1):                                                    # round 13: the joints keep their turn (four passes rounded each finger to a roll)
            path[1:-1] = 0.25 * path[:-2] + 0.5 * path[1:-1] + 0.25 * path[2:]
        cen = F + a * along + path[:, :1] * e2 + (path[:, 1:] + arc_ * np.clip(path[:, 1:] / 0.036, 0, 1)) * n
        f_ = tt / cl[-1]
        kn_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])[[2, 4, 6]] / cl[-1]      # the knuckle and the two joints, as shares of the finger's length
        rad = rf * (1.00 - 0.30 * ss(0.12, 1.0, f_) + KNUCKLE18[0] * np.exp(-((f_ - kn_[0]) / 0.05) ** 2) + KNUCKLE18[1] * np.exp(-((f_ - kn_[1]) / 0.04) ** 2) + KNUCKLE18[2] * np.exp(-((f_ - kn_[2]) / 0.04) ** 2))   # round 16 (T-D: knuckles and tapering fingers; his: four bars): a higher knuckle, the finger slimmer toward its tip, rounder in section   # round 13 (T-D: clear knuckles and planes): a swell at each joint, flat between
        _wide24 = None
        if HAND24_CLOSE:                                             # round 24 (the lead: each hand closed visibly round its rod): the fingers stood apart as four rings on the rod, the rod showing between them;
            _wide24 = np.maximum(1.0, HAND24_CLOSE[0] * 0.5 * FINGER_PITCH / rad)   # each finger is now as wide as its place in the row the whole way round, so they lie against one another and shut the rod in
            rad = rad * (1 + HAND24_CLOSE[1] * ss(0.55, 0.95, f_))   # and the end joints are fuller where they come back under the rod to the palm
        parts.append(_tube(cen, rad, a, ns=14, square=2.05 if not HAND24_CLOSE else HAND24_CLOSE[2], wide=_wide24))
    # the palm inside the closed fingers (the wand passes through it): no light shows through the fist
    parts.append(_block(F + e2 * 0.012 - n * 0.004, [e2, a, n], [0.046, 2.0 * FINGER_PITCH + 0.004, 0.046], 0.45, 0.45))
    # the thumb: over the first finger, before the wand, pointing away from the wrist
    top = (2.0 * FINGER_PITCH + 0.006)
    # round 14 (T-D: the thumb closes over the fingers beside the wand; his: a lump): from the hand's back by the wrist it lies along the first finger's
    # side, before the wand, and its end joint turns down over the first finger's joint
    tp_ = np.array([(-0.078, 0.010, -0.034), (-0.046, 0.028, -0.010), (-0.010, 0.040, 0.000), (0.030, 0.044, -0.008), (0.062, 0.040, -0.026), (0.082, 0.022, -0.046)])   # (away from the wrist, toward the hand's back, along the knuckles from the first finger's outer side)
    ct_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(tp_, axis=0), axis=1))])
    tt_ = np.linspace(0, ct_[-1], 22)
    tq_ = np.stack([np.interp(tt_, ct_, tp_[:, j_]) for j_ in range(3)], 1)
    tq_[1:-1] = 0.25 * tq_[:-2] + 0.5 * tq_[1:-1] + 0.25 * tq_[2:]
    ft_ = tt_ / ct_[-1]
    tc = F + tq_[:, :1] * e2 + tq_[:, 1:2] * n + (top + tq_[:, 2:]) * a
    parts.append(_tube(tc, FINGER_R * (1.42 - 0.34 * ft_ + 0.10 * np.exp(-((ft_ - 0.42) / 0.07) ** 2) + 0.08 * np.exp(-((ft_ - 0.74) / 0.06) ** 2) - 0.22 * ss(0.86, 1.0, ft_)), a, ns=14, square=3.2))
    Xs, Ts, Ms, at_ = [], [], [], 0
    for X_, T_, M_ in parts:
        fn_ = np.cross(X_[T_[:, 1]] - X_[T_[:, 0]], X_[T_[:, 2]] - X_[T_[:, 0]])
        T_ = T_[np.linalg.norm(fn_, axis=1) > 1e-13]
        fn_ = np.cross(X_[T_[:, 1]] - X_[T_[:, 0]], X_[T_[:, 2]] - X_[T_[:, 0]])
        bad = (fn_ * (X_[T_].mean(1) - M_[T_].mean(1))).sum(1) < 0
        T_[bad] = T_[bad][:, [0, 2, 1]]
        Xs.append(X_), Ts.append(T_ + at_), Ms.append(M_)
        at_ += len(X_)
    Xa_, Ma_ = np.concatenate(Xs), np.concatenate(Ms)
    if HAND23_LARGER != 1.0:                                       # round 23 (the lead: hands larger): the fist grows about the wand's place; at the wrist's end nothing moves
        _w0 = (S - F) / Lw
        _kx = 1 + (HAND23_LARGER - 1) * ss(0.0, 0.65, np.clip(((S - Xa_) @ _w0) / Lw, 0, 1))
        _km = 1 + (HAND23_LARGER - 1) * ss(0.0, 0.65, np.clip(((S - Ma_) @ _w0) / Lw, 0, 1))
        Xa_, Ma_ = F + _kx[:, None] * (Xa_ - F), F + _km[:, None] * (Ma_ - F)
    return Xa_, np.concatenate(Ts), Ma_


Pw = G[first0].copy()
hand_cut = np.zeros(len(gold['I']), bool)
tw_ = wid0[gold['I']]
log['fists'] = []
for k, F2, dirn, S, stump_r, f_arm, tb_arm, rb_arm in ([] if BASE_HANDS else new_hands):
    hand_cut |= (mainw[tw_] & (arm_of[tw_] == k) & (dgeo[tw_] < HAND_CUT)).all(1)
    Xf, tri, Mf = build_fist(F2, dirn, S, stump_r, f_arm, tb_arm, rb_arm)
    nf_ = Xf - Mf
    nf_ /= np.maximum(np.linalg.norm(nf_, axis=1, keepdims=True), 1e-9)
    uvw = np.stack([np.arctan2(nf_[:, 2], nf_[:, 0]) / np.pi * 0.95, 0.38 + 0.5 * (0.5 + 0.5 * nf_[:, 1]), np.ones(len(Xf))], 1)
    hv = main & (arm_of[wid0] == k) & (dgeo[wid0] < HAND_CUT + 0.03)
    extras.append((Xf, tri, uvw, np.concatenate([gold['TEXCOORD_1'][hv], gold['NORMAL'][hv]], 1)))
    log['fists'].append({'arm': int(k), 'wand_through': F2.tolist(), 'wrist_end': S.tolist(), 'wrist_from_wand_m': float(np.linalg.norm(S - F2)), 'wrist_radius_m': stump_r, 'triangles': int(len(tri)), 'old_hand_triangles_removed': int((mainw[tw_] & (arm_of[tw_] == k) & (dgeo[tw_] < HAND_CUT)).all(1).sum())})
gold['I'] = gold['I'][~hand_cut]
# round 17: the forearm's skin ends in a ragged edge where the old hand was cut away, and that edge stood through the wrist's sleeve as torn flaps:
# every point of the skin past the wrist's end is laid back onto the end's own plane and drawn in toward the arm's line, inside the sleeve
log['wrist_edge_tucked'] = []
for k, F2, dirn, S, stump_r, f_arm, tb_arm, rb_arm in ([] if BASE_HANDS else new_hands):
    hv_ = np.where(main & (arm_of[wid0] == k) & (dgeo[wid0] < HAND_CUT + 0.08))[0]
    s_ = (G[hv_] - S) @ f_arm
    past_ = np.clip((s_ + 0.006) / 0.006, 0, 1)
    q_ = G[hv_] - f_arm[None] * (np.maximum(s_ + 0.004, 0.0) * 0.95)[:, None]
    rv_ = (q_ - S) - ((q_ - S) @ f_arm)[:, None] * f_arm[None]
    G[hv_] = q_ - rv_ * (0.16 * past_)[:, None]
    log['wrist_edge_tucked'].append({'arm': int(k), 'points': int((past_ > 0).sum()), 'farthest_past_end_m': float(s_.max())})
print('wrist_edge_tucked', log['wrist_edge_tucked'])
# round 17 (the brief: where the forearms cross, one lies over the other and no part of one stands inside the other; by code): every point of one arm
# (its skin from the wrist to the shoulder, its built hand and its wrist ring) is tried against the other arm's nearest point and that point's outward
# line; a point lying behind it, within 6 cm, stands inside
_Nw = wnormals(Pw)
_sets = {}
for (k, *_), (Xf_, _, _, src_) in zip(new_hands, extras[-len(new_hands):] if new_hands else []):
    _am = mainw & (arm_of == k) & (dgeo >= HAND_CUT) & (dgeo < ARM_REACH - 0.10)
    _mf = None
    _sets[k] = (Pw[_am], _Nw[_am], Xf_)
_fistN = {}
for k, F2, dirn, S, stump_r, f_arm, tb_arm, rb_arm in ([] if BASE_HANDS else new_hands):
    _X, _t, _M = build_fist(F2, dirn, S, stump_r, f_arm, tb_arm, rb_arm)
    _n = _X - _M
    _fistN[k] = _n / np.maximum(np.linalg.norm(_n, axis=1, keepdims=True), 1e-9)
log['arms_cross'] = []
for ka in _sets:
    for kb in _sets:
        if ka == kb: continue
        PA = np.concatenate([_sets[ka][0], _sets[ka][2]])
        PB, NB = np.concatenate([_sets[kb][0], _sets[kb][2]]), np.concatenate([_sets[kb][1], _fistN[kb]])
        d_, i_ = cKDTree(PB).query(PA)
        dep = -((PA - PB[i_]) * NB[i_]).sum(1)
        ins = (d_ < 0.06) & (dep > 0.0015)
        log['arms_cross'].append({'arm': int(ka), 'in_arm': int(kb), 'points_tried': int(len(PA)), 'points_inside': int(ins.sum()), 'deepest_m': float(dep[ins].max()) if ins.any() else 0.0, 'nearest_m': float(d_.min())})
print('arms_cross', log['arms_cross'])
# ---- 3d'. the head after T-D: a tall oval on a clear neck (it stood as a squat block: the skull 0.20 m each side where T-D's is 0.17, the jaw 0.19 m each side at the mouth where T-D's is 0.14) ----
skin_v = main & (arm_of[wid0] < 0)
ear_v = earm[wid0] & main
hb = skin_v & ~ear_v & (np.abs(G[:, 2] - cz) < 0.33) & (G[:, 1] > -0.34)
ybins = np.arange(-0.34, 0.30, 0.01)
Cy = np.array([np.abs(G[hb & (G[:, 1] >= y_ - 0.012) & (G[:, 1] < y_ + 0.012), 2] - cz).max() if (hb & (G[:, 1] >= y_ - 0.012) & (G[:, 1] < y_ + 0.012)).any() else np.nan for y_ in ybins])
ok_ = ~np.isnan(Cy)
Cy = np.interp(ybins, ybins[ok_], Cy[ok_])
Cy = np.convolve(np.pad(Cy, 1, mode='edge'), [0.25, 0.5, 0.25], mode='valid')
nk_rows = (ybins > -0.30) & (ybins < -0.195)
y_n = float(ybins[nk_rows][Cy[nk_rows].argmin()])                 # the neck's narrowest place
kT = np.interp(ybins, HEAD_Y[::-1], HEAD_HALF[::-1]) / Cy
kT[ybins > HEAD_Y[0]] = HEAD_HALF[0] / np.interp(HEAD_Y[0], ybins, Cy)
k_n = NECK_HALF / float(Cy[nk_rows].min())
low_ = ybins < HEAD_Y[-1]
kT[low_] = np.interp(ybins[low_], [y_n, HEAD_Y[-1]], [k_n, NECK_HALF / np.interp(HEAD_Y[-1], ybins, Cy)])
kT = 1 + (kT - 1) * ss(y_n - 0.07, y_n - 0.02, ybins)
if BASE_FACE:
    kT = BASE_HEAD_W * (1 + (BASE_JAW_W - 1) * np.exp(-0.5 * ((ybins - BASE_JAW_Y) / 0.05) ** 2))
    kT[low_] = np.interp(ybins[low_], [y_n, HEAD_Y[-1]], [k_n, float(np.interp(HEAD_Y[-1], ybins, kT))])
    kT = 1 + (kT - 1) * ss(y_n - 0.07, y_n - 0.02, ybins)
Ty = kT * Cy
x_piv = float((G[hb & (G[:, 1] > 0.0), 0].min() + G[hb & (G[:, 1] > 0.0), 0].max()) / 2)
log['head'] = {'half_before_m': {('%.3f' % y_): float(np.interp(y_, ybins, Cy)) for y_ in HEAD_Y}, 'half_after_m': {('%.3f' % y_): float(np.interp(y_, ybins, Ty)) for y_ in HEAD_Y},
               'neck_narrowest_y': y_n, 'neck_half_before_m': float(Cy[nk_rows].min()), 'neck_half_after_m': NECK_HALF, 'middle_x_before': x_piv}


def head_map(Q):
    Q = Q.copy()
    y, dz = Q[:, 1].copy(), Q[:, 2] - cz
    a = np.abs(dz)
    C, T = np.interp(y, ybins, Cy), np.interp(y, ybins, Ty)
    lat = 1 - ss(C + 0.03, C + 0.12, a)                                   # what stands well outside the head's own outline at that height stays
    m_ = 1 + (np.clip(0.95 * C / T, 1, 1.3) - 1) * (1 - ss(-0.02, 0.035, y))   # the nose and the mouth keep their breadth while the jaw closes
    if BASE_FACE: m_ = 1.0 + 0 * y                                       # round 15: the base's own face keeps its proportions across
    u = np.minimum(a / C, 1)
    inside = T * (m_ * u + (1 - m_) * u ** 3)
    new_a = np.where(a <= C, inside, a - (C - T) * lat)
    Q[:, 2] = cz + np.sign(dz) * new_a
    behind = np.minimum(Q[:, 0] - x_piv, 0)
    Q[:, 0] -= (1 - HEAD_BACK_IN) * behind * ss(-0.20, -0.08, y) * lat    # the back of the skull comes in
    ahead = np.maximum(Q[:, 0] - x_piv, 0)                                 # round 11: the face wraps round toward the ears (it stood as a flat front meeting flat sides at an edge from the temple to the jaw)
    Q[:, 0] -= (0.0 if BASE_FACE else HEAD_ROUNDER) * ahead * np.minimum(new_a / np.maximum(T, 1e-6), 1) ** 2 * ss(y_n, -0.12, y) * (1 - ss(0.09, 0.15, y)) * lat
    y_chin = HEAD_Y[-1]
    dy = np.where(y > y_chin, (0.0 if BASE_FACE else 1 - FACE_SHORTER) * (HEAD_Y[0] - y), (0.0 if BASE_FACE else 1 - FACE_SHORTER) * (HEAD_Y[0] - y_chin) * ss(y_n - 0.06, y_chin, y))
    Q[:, 1] = y + np.where(y < HEAD_Y[0], dy, 0) * lat
    Q[:, 0] -= HEAD_STANDS_BACK * ss(y_n - 0.06, y_n + 0.06, y) * lat      # and the whole head stands back over the shoulders
    return Q


cy_now = np.zeros(lab.max() + 1) - 9
np.maximum.at(cy_now, lab, G[:, 1])
fan_labs0 = [c for c, _, _ in fan_parts] + [b for _, b, _ in fan_parts]
used_v = np.zeros(len(G), bool)
used_v[gold['I'].ravel()] = True
head_sel = used_v & (G[:, 1] > y_n - 0.09) & ~np.isin(lab, fan_labs0) & ~(main & (arm_of[wid0] >= 0)) & (main | (cy_now[lab] > -0.20)) & ~trim & ~(~main & (cy_now[lab] > 0.12) & (cy_now[lab] < 0.26) & (G[:, 1] > 0.10) & (np.bincount(lab)[lab] > 300))
sk_band = hb & (G[:, 1] > 0.14) & (G[:, 1] < 0.20)
sx0 = (float(G[sk_band, 0].min()), float(G[sk_band, 0].max()))
G[head_sel] = head_map(G[head_sel])
G_SNAP20 = G.copy()                                  # round 20: the base's own head in its place, before any of my rounds' modelling of the face
sx1 = (float(G[sk_band, 0].min()), float(G[sk_band, 0].max()))
# the bead band goes with the skull: its rims are drawn in round it, and each bead is carried whole to its new place and made a little smaller (the ring is shorter round)
hm_ = main & (G[:, 1] < HEAD_Y[0] - 0.02) & (G[:, 1] > HEAD_Y[0] - 0.24) & (np.abs(G[:, 2] - cz) < 0.30)
head_half_now = float(np.abs(G[hm_, 2] - cz).max())
band_half = TD_CROWN_FOOT_OVER_HEAD * head_half_now + BAND_OVER_CROWN_FOOT
band_g = used_v & ~main & (cy_now[lab] > 0.12) & (cy_now[lab] < 0.26) & (G[:, 1] > 0.10)          # the band's gold rims
bandP = np.concatenate([d['POSITION'][np.unique(d['I'])][d['POSITION'][np.unique(d['I']), 1] > 0.10] for d in prims[2:5]] + [G[band_g]])
bz_old = float(np.abs(bandP[:, 2] - cz).max())
bx_old = (float(bandP[:, 0].min()), float(bandP[:, 0].max()))
stand_x = min(max((bx_old[1] - bx_old[0]) / 2 - (sx0[1] - sx0[0]) / 2, 0.01), band_half - HEAD_HALF[0])
bx_half = (sx1[1] - sx1[0]) / 2 + BAND20_STAND * stand_x   # round 20: the band stood out past the forehead like a cap's rim
bx_mid = (sx1[0] + sx1[1]) / 2
kbz, kbx, bx_mid_old = band_half / bz_old, bx_half / ((bx_old[1] - bx_old[0]) / 2), (bx_old[0] + bx_old[1]) / 2


def band_place(Q):
    return np.stack([bx_mid + kbx * (Q[:, 0] - bx_mid_old), Q[:, 1], cz + kbz * (Q[:, 2] - cz)], 1)


G[band_g] = band_place(G[band_g])
# round 14 (T-D: a wide gold band set with large oval turquoise stones; his: a string of small beads between two close rims): the rims stand further
# apart, downward from the band's top, every second bead goes inside the head, and each one that stays is laid flat as an oval stone on the band
BAND_TALLER, STONE_EVERY, STONE_WIDE, STONE_TALL, STONE_FLAT, STONE_IN = BAND20_TALLER, 2, 1.30, 0.80, STONE_FLAT20, STONE_IN20
_bt, _bb = float(G[band_g, 1].max()), float(G[band_g, 1].min())
G[band_g, 1] = _bt - BAND_TALLER * (_bt - G[band_g, 1])
band_stone_y = _bt - BAND_TALLER * (_bt - _bb) / 2
log['band_r14'] = {'rims_y_before': [_bb, _bt], 'rims_y_after': [float(G[band_g, 1].min()), _bt], 'stones_middle_y': band_stone_y}
n_beads = 0
for d in prims[2:5]:
    Q = d['POSITION']
    f1, w1 = weld(Q)
    lb = components(w1[d['I']], len(f1))[w1]
    ub = np.zeros(len(Q), bool)
    ub[d['I'].ravel()] = True
    for c in np.unique(lb[ub & (Q[:, 1] > 0.10)]):
        mb_ = lb == c
        mid = (Q[mb_].min(0) + Q[mb_].max(0)) / 2
        if np.ptp(Q[mb_], axis=0).max() < 0.10:                     # a bead: carried whole
            m2_ = band_place(mid[None])[0]
            ang_b = np.arctan2((m2_[2] - cz) / band_half, (m2_[0] - bx_mid) / bx_half)
            rad_b = np.array([np.cos(ang_b) * band_half, 0.0, np.sin(ang_b) * bx_half])          # the band's outward line there (an ellipse's)
            rad_b /= np.linalg.norm(rad_b)
            tan_b = np.array([-rad_b[2], 0.0, rad_b[0]])
            loc_ = (Q[mb_] - mid) * min(kbz, kbx) ** 0.5
            lr_, lt_, ly_ = loc_ @ rad_b, loc_ @ tan_b, loc_[:, 1]
            keep_ = int(np.round((ang_b + np.pi) / (2 * np.pi) * 44)) % STONE_EVERY == 0
            if keep_:
                Q[mb_] = (m2_ - rad_b * STONE_IN + np.array([0.0, band_stone_y - m2_[1], 0.0])) + (STONE_FLAT * lr_)[:, None] * rad_b + (STONE_WIDE * lt_)[:, None] * tan_b + (STONE_TALL * ly_)[:, None] * np.array([0.0, 1.0, 0.0])
                # round 20: the stones kept the beads' own normals and still shone as round beads though laid flat: the normals follow the flat oval
                _n20 = d['NORMAL'][mb_].astype(np.float64)
                _n20 = ((_n20 @ rad_b) / max(STONE_FLAT, STONE_NORMAL_FLAT20))[:, None] * rad_b + ((_n20 @ tan_b) / STONE_WIDE)[:, None] * tan_b + (_n20[:, 1] / STONE_TALL)[:, None] * np.array([0.0, 1.0, 0.0])
                d['NORMAL'][mb_] = (_n20 / np.maximum(np.linalg.norm(_n20, axis=1, keepdims=True), 1e-9)).astype(d['NORMAL'].dtype)
            else:
                Q[mb_] = (m2_ - rad_b * 0.07 + np.array([0.0, -0.03, 0.0])) + 0.05 * loc_
            log.setdefault('band_stones', []).append(bool(keep_))
            n_beads += 1
        else:
            Q[mb_] = band_place(Q[mb_])
log['head']['band'] = {'half_z_before': bz_old, 'half_z_after': band_half, 'half_x_before': (bx_old[1] - bx_old[0]) / 2, 'half_x_after': bx_half, 'middle_x_after': bx_mid, 'beads_carried': n_beads, 'gold_rim_vertices': int(band_g.sum())}
band_mid_x, band_half_x, BAND_HALF = bx_mid, bx_half, band_half
# the eyes: closed lids. Each eye was a ball in an open pair of lids with a disc (the old iris) before it, and read as an open eye.
# The disc goes behind the ball; the ball is the closed lids: the upper lid stands proud over the lower along one line
prims[5]['POSITION'] = head_map(prims[5]['POSITION'])
log['eyes'] = []
EYE_BALLS = []
for sgn in (-1, 1):
    me5 = np.sign(prims[5]['POSITION'][:, 2] - cz) == sgn
    ec_ = prims[5]['POSITION'][me5].mean(0)
    cand = [c for c in np.unique(lab[head_sel & ~main]) if 100 < (lab == c).sum() < 400 and np.linalg.norm(G[lab == c].mean(0) - ec_) < 0.04]
    for c in cand:
        mb_ = lab == c
        EYE_BALLS.append(mb_.copy())
        cyb, ryb = (G[mb_, 1].min() + G[mb_, 1].max()) / 2, np.ptp(G[mb_, 1]) / 2
        mid_b = (G[mb_].min(0) + G[mb_].max(0)) / 2
        if not BASE_FACE:
            G[mb_] = mid_b + (G[mb_] - mid_b) * np.array([1.0, LID_FILL, LID_FILL])      # the ball fills the opening
            # and is pressed flat into a closed lid that stands a little proud of the opening's rim (as a ball it stood in a hole: a hollow eye when set back, a bulging one when set forward)
            e_ = np.hypot((G[:, 1] - mid_b[1]) / (np.ptp(G[mb_, 1]) / 2), (G[:, 2] - mid_b[2]) / (np.ptp(G[mb_, 2]) / 2))
            rim_ = main & (e_ > 0.85) & (e_ < 1.25) & (G[:, 0] > mid_b[0] - 0.005)
            rim_x = float(np.median(G[rim_, 0])) if rim_.sum() > 8 else float(G[mb_, 0].max())
            x_front = float(G[mb_, 0].max())
            G[mb_, 0] = rim_x + LID_FORWARD - LID_FLAT * (x_front - G[mb_, 0])
            v_ = (G[mb_, 1] - cyb) / ryb
            st_l = ss(LID_LINE_AT - 0.10, LID_LINE_AT + 0.10, v_)
            G[mb_, 0] += LID_UPPER_PROUD * st_l * (1 - 0.6 * ss(0.55, 1.0, v_)) - LID_LOWER_BACK * (1 - st_l)
        else:
            rim_ = main & False
            rim_x = x_front = float(G[mb_, 0].max())
        log['eyes'].append({'side': int(sgn), 'ball_vertices': int(mb_.sum()), 'middle': G[mb_].mean(0).tolist(), 'half_height_m': float(ryb), 'half_width_m': float(np.ptp(G[mb_, 2]) / 2), 'rim_vertices': int(rim_.sum()), 'rim_x': rim_x, 'ball_front_before': x_front})
    d5 = prims[5]['POSITION']
    d5[me5] = ec_ + 0.5 * (d5[me5] - ec_) - np.array([0.035, 0, 0])
# ---- round 11: the face after T-D: a cut brow line over each eye, lids with a rim, fuller lips, rounder cheeks ----
face_v = main & head_sel & ~ear_v & (np.abs(G[:, 2] - cz) < 0.21)
front_x = float(np.percentile(G[face_v & (G[:, 1] > 0.05) & (G[:, 1] < 0.16), 0], 60))
face_v &= G[:, 0] > front_x - 0.07
log['face_form'] = {'brow': [], 'vertices': int(face_v.sum())}
if not BASE_FACE:
    for e_ in log['eyes']:
        sg, em = e_['side'], np.array(e_['middle'])
        zr = sg * (G[:, 2] - em[2])                                              # across, from the eye's middle toward the temple
        yb = em[1] + np.interp(zr, BROW_Z, BROW_DY)                              # the brow's lower edge
        dyb = G[:, 1] - yb
        ends = ss(BROW_Z[0] - 0.012, BROW_Z[0] + 0.004, zr) * (1 - ss(BROW_Z[-1] - 0.02, BROW_Z[-1] + 0.01, zr))
        ridge = ss(-0.0035, 0.0015, dyb) * (1 - ss(0.009, 0.024, dyb)) * ends
        cut = np.exp(-0.5 * ((dyb + 0.0065) / 0.0040) ** 2) * ends               # the cut under the brow: a clear dark line
        mv = face_v & ((ridge > 1e-3) | (cut > 1e-3))
        side_ = np.clip((np.abs(G[:, 2] - cz) - 0.08) / 0.08, 0, 1)
        dr = np.stack([np.ones(len(G)), 0 * side_, sg * 0.7 * side_], 1)
        dr /= np.linalg.norm(dr, axis=1, keepdims=True)
        G[mv] += ((BROW_PROUD * ridge - BROW_CUT * cut)[:, None] * dr)[mv]
        # the lids: a rim round the eye's opening, the upper lid heavier
        el_ = np.hypot((G[:, 1] - em[1]) / e_['half_height_m'], (G[:, 2] - em[2]) / e_['half_width_m'])
        rimw = np.exp(-0.5 * ((el_ - 1.22) / 0.16) ** 2) * face_v * (el_ > 0.98)
        upper = ss(-0.3, 0.3, (G[:, 1] - em[1]) / e_['half_height_m'])
        G[:, 0] += rimw * (LID_RIM * (0.55 + 0.45 * upper))
        log['face_form']['brow'].append({'side': int(sg), 'vertices_moved': int(mv.sum()), 'lid_rim_vertices': int((rimw > 0.3).sum())})
    # the mouth: wider, the lips fuller with the line between them pressed in (his centre line: upper lip at -0.059, the lips' line at -0.083, lower lip at -0.100)
    dzm = G[:, 2] - cz
    mw = face_v * (1 - ss(0.075, 0.12, np.abs(dzm))) * ss(-0.135, -0.118, G[:, 1]) * (1 - ss(-0.046, -0.034, G[:, 1]))
    G[:, 2] = cz + dzm * (1 + (MOUTH_WIDER - 1) * mw)
    dzm = G[:, 2] - cz
    lens = np.clip(1 - (dzm / 0.074) ** 2, 0, 1) * face_v
    lipf = LIP_FULLER[0] * np.exp(-0.5 * ((G[:, 1] + 0.062) / 0.0095) ** 2) + LIP_FULLER[1] * np.exp(-0.5 * ((G[:, 1] + 0.101) / 0.0105) ** 2) - LIP_LINE_IN * np.exp(-0.5 * ((G[:, 1] + 0.083) / 0.0035) ** 2)
    G[:, 0] += lens * lipf
    # round 12 (T-D: a small mouth of full lips close under the nose, its corners a little raised): the lips taller about their own line, the corners lifted
    lipw_ = face_v * (1 - ss(0.050, 0.090, np.abs(dzm)))
    G[:, 1] = -0.083 + (G[:, 1] + 0.083) * (1 + LIPS_TALLER * lipw_ * np.exp(-0.5 * ((G[:, 1] + 0.083) / 0.022) ** 2))
    G[:, 1] += MOUTH_CORNERS_UP * face_v * np.clip(np.abs(dzm) / 0.062, 0, 1) ** 2 * (1 - ss(0.062, 0.10, np.abs(dzm))) * np.exp(-0.5 * ((G[:, 1] + 0.083) / 0.016) ** 2)
    # the cheeks: rounder beside the nose and the mouth
    for sg in (-1, 1):
        chk = np.exp(-0.5 * (((G[:, 1] + 0.035) / 0.050) ** 2 + ((sg * dzm - 0.095) / 0.042) ** 2)) * face_v
        G[:, 0] += CHEEK_ROUNDER * chk * 0.8
        G[:, 2] += sg * CHEEK_ROUNDER * chk * 0.6
    # ---- round 12 (T-D: young, smooth and calm): larger eyes under their lids, the skin eased to round cheeks and a soft chin ----
    CHEEKS_FULL, CHIN_SOFT = 0.012, 0.004                                    # metres: the cheeks stand fuller beside the nose and the mouth, and the chin is fuller under the lower lip
    EYE_GROW, FACE_EASE_STEPS = (1.16, 1.14), 6                               # the eyes taller and longer about their own middles; the steps the face's skin eases toward its neighbours
    for e_ in log['eyes']:
        em, hh_, hw_ = np.array(e_['middle']), e_['half_height_m'], e_['half_width_m']
        el_ = np.hypot((G[:, 1] - em[1]) / hh_, (G[:, 2] - em[2]) / hw_)
        near_ = head_sel & (np.abs(G[:, 0] - em[0]) < 0.07) & (el_ < 2.6)
        fy_ = 1 + (EYE_GROW[0] - 1) * (1 - ss(1.0, 2.6, el_))
        fz_ = 1 + (EYE_GROW[1] - 1) * (1 - ss(1.0, 2.6, el_))
        G[near_, 1] = em[1] + (G[near_, 1] - em[1]) * fy_[near_]
        G[near_, 2] = em[2] + (G[near_, 2] - em[2]) * fz_[near_]
        e_['half_height_m'], e_['half_width_m'] = hh_ * EYE_GROW[0], hw_ * EYE_GROW[1]
    dzm = G[:, 2] - cz
    w_face = face_v * ss(front_x - 0.07, front_x - 0.035, G[:, 0])
    for e_ in log['eyes']:
        em = np.array(e_['middle'])
        el_ = np.hypot((G[:, 1] - em[1]) / e_['half_height_m'], (G[:, 2] - em[2]) / e_['half_width_m'])
        w_face = w_face * (0.12 + 0.88 * ss(1.25, 2.0, el_))                     # the lids and the brows' cut keep their edge
    w_face = w_face * (1 - 0.75 * (np.abs(dzm) < 0.085) * np.exp(-0.5 * ((G[:, 1] + 0.083) / 0.022) ** 2))     # the lips keep theirs
    w_face = w_face * (1 - 0.65 * (1 - ss(0.030, 0.050, np.abs(dzm))) * ss(-0.045, -0.030, G[:, 1]) * (1 - ss(0.07, 0.10, G[:, 1])))   # and the nose
    Pf_ = G[first0].copy()
    wf_ = np.zeros(len(Pf_))
    np.maximum.at(wf_, wid0, w_face)
    for _ in range(FACE_EASE_STEPS):
        Pf_ = Pf_ + 0.5 * wf_[:, None] * (wavg(Pf_) - Pf_)
    mvf_ = w_face > 1e-3
    log['face_form']['eased'] = {'steps': FACE_EASE_STEPS, 'vertices': int(mvf_.sum()), 'largest_move_m': float(np.linalg.norm(Pf_[wid0[mvf_]] - G[mvf_], axis=1).max()), 'eye_grow': list(EYE_GROW)}
    G[mvf_] = Pf_[wid0[mvf_]]
    # and the cheeks and the chin full after the easing (T-D: round cheeks, a soft chin)
    dzm = G[:, 2] - cz
    for sg in (-1, 1):
        chk = np.exp(-0.5 * (((G[:, 1] + 0.045) / 0.062) ** 2 + ((sg * dzm - 0.098) / 0.050) ** 2)) * face_v
        G[:, 0] += CHEEKS_FULL * chk * 0.8
        G[:, 2] += sg * CHEEKS_FULL * chk * 0.5
    chn = np.exp(-0.5 * (((G[:, 1] + 0.150) / 0.030) ** 2 + (dzm / 0.075) ** 2)) * face_v
    G[:, 0] += CHIN_SOFT * chn
    log['face_form']['cheeks_full_m'], log['face_form']['chin_soft_m'] = CHEEKS_FULL, CHIN_SOFT
    # ---- round 13 (T-D measured by code down the face's middle, as shares of the head from the band's top to the chin: the eyes' line 0.43, the nose's
    # foot 0.667, the lips' line 0.80, the crease under the lower lip 0.878; his stood at 0.27, 0.58, 0.71 and 0.78: the features sat high over a long chin).
    # Each eye first: longer toward the temple and half as open under a taller upper lid (T-D: 0.236 of the head long, 0.052 open; his 0.18 and 0.125).
    EYE_LONGER, EYE_LESS_OPEN = 1.27, 0.68
    for e_ in log['eyes']:
        em, hh_, hw_, sg_ = np.array(e_['middle']), e_['half_height_m'], e_['half_width_m'], float(e_['side'])
        sel_ = head_sel & (G[:, 0] > em[0] - 0.10)
        u_ = (G[:, 2] - em[2]) * sg_                                              # metres from the eye's middle toward the temple
        dy_ = G[:, 1] - em[1]
        u1_ = hw_ + 0.075
        un_ = np.interp(u_, [-hw_ - 0.5, -hw_, hw_, u1_, u1_ + 0.5], [-hw_ - 0.5, -hw_, hw_ * (2 * EYE_LONGER - 1), u1_, u1_ + 0.5])
        wy_ = 1 - ss(0.050, 0.100, np.abs(dy_))
        G[sel_, 2] += (sg_ * (un_ - u_) * wy_)[sel_]
        uc_, hwn_ = hw_ * (EYE_LONGER - 1), hw_ * EYE_LONGER
        u_ = (G[:, 2] - em[2]) * sg_
        hq_ = hh_ * EYE_LESS_OPEN
        dn_ = np.interp(dy_, [-0.5, -0.055, -hh_, hh_, 0.034, 0.5], [-0.5, -0.055, -hq_, hq_, 0.034, 0.5])
        wu_ = 1 - ss(hwn_ + 0.004, hwn_ + 0.034, np.abs(u_ - uc_))
        G[sel_, 1] += ((dn_ - dy_) * wu_)[sel_]
        e_['middle'] = [float(em[0]), float(em[1]), float(em[2] + sg_ * uc_)]
        e_['half_height_m'], e_['half_width_m'] = float(hq_), float(hwn_)
    # round 13 (T-D: calm, smooth cheeks): the cheeks between the lower lids and the mouth's corners are eased; a fold ran down each from the nose's wing
    CHEEK_EASE_STEPS = 12
    dzk_ = np.abs(G[:, 2] - cz)
    w_ck = (main & head_sel) * ss(0.030, 0.055, dzk_) * (1 - ss(0.150, 0.185, dzk_)) * ss(-0.112, -0.092, G[:, 1]) * (1 - ss(-0.030, -0.005, G[:, 1])) * (G[:, 0] > front_x - 0.20)
    Pk_ = G[first0].copy()
    wk_ = np.zeros(len(Pk_))
    np.maximum.at(wk_, wid0, w_ck)
    for _ in range(CHEEK_EASE_STEPS):
        Pk_ = Pk_ + 0.5 * wk_[:, None] * (wavg(Pk_) - Pk_)
    mvk_ = w_ck > 1e-3
    log['cheeks_eased'] = {'steps': CHEEK_EASE_STEPS, 'vertices': int(mvk_.sum()), 'largest_move_m': float(np.linalg.norm(Pk_[wid0[mvk_]] - G[mvk_], axis=1).max())}
    G[mvk_] = Pk_[wid0[mvk_]]
    # round 13 (T-D: a soft brow over large lidded eyes; his eyes lay deep under a ledge of brow that threw a hard shadow): the hollow between the upper
    # lid and the brow is filled forward, most over the eye's middle
    SOCKET_FILL = 0.011
    for e_ in log['eyes']:
        em, hh_, hw_, sg_ = np.array(e_['middle']), e_['half_height_m'], e_['half_width_m'], float(e_['side'])
        sel_ = head_sel & (G[:, 0] > em[0] - 0.06)
        u_ = (G[:, 2] - em[2]) * sg_
        dy_ = G[:, 1] - em[1]
        wf_ = np.exp(-0.5 * ((dy_ - (hh_ + 0.020)) / 0.014) ** 2) * (1 - ss(hw_ * 0.75, hw_ + 0.030, np.abs(u_)))
        G[sel_, 0] += (SOCKET_FILL * wf_)[sel_]
        wb_ = np.exp(-0.5 * ((dy_ + (hh_ + 0.014)) / 0.011) ** 2) * (1 - ss(hw_ * 0.75, hw_ + 0.025, np.abs(u_)))       # and a little under the lower lid
        G[sel_, 0] += (0.35 * SOCKET_FILL * wb_)[sel_]
    # then the rows: the whole head's skin is moved down its own height so that each feature lies at T-D's share (the eyes' rows move as one; the forehead
    # takes up the room under the band, the nose and the chin give it)
    FACE_ROWS_HIS = (0.300, 0.143, 0.062, -0.032, -0.084, -0.112, -0.199)      # under the crown, the brow's top, the lower lid's foot, the nose's foot, the lips' line, the crease, the chin's edge
    FACE_ROWS_TD = (0.300, 0.079, -0.002, -0.067, -0.120, -0.151, -0.199)
    rows_m = head_sel & (np.abs(G[:, 2] - cz) < 0.33) & (G[:, 1] > FACE_ROWS_HIS[-1]) & (G[:, 1] < FACE_ROWS_HIS[0])
    G[rows_m, 1] = np.interp(G[rows_m, 1], FACE_ROWS_HIS[::-1], FACE_ROWS_TD[::-1])
    for e_ in log['eyes']:
        e_['middle'][1] = float(np.interp(e_['middle'][1], FACE_ROWS_HIS[::-1], FACE_ROWS_TD[::-1]))
    # and the chin is round (T-D: an oval face on a full neck; his jaw's lower edge ran level from side to side as a box's)
    CHIN_ROUND = 0.034
    dzc_ = np.abs(G[:, 2] - cz)
    chin_m = head_sel & (G[:, 1] < -0.105) & (G[:, 1] > -0.225) & (dzc_ < 0.20) & (G[:, 0] > front_x - 0.16)
    G[chin_m, 1] += (CHIN_ROUND * np.clip(dzc_ / 0.13, 0, 1) ** 2 * ss(-0.105, -0.17, G[:, 1]) * (1 - ss(-0.205, -0.225, G[:, 1])) * ss(front_x - 0.16, front_x - 0.09, G[:, 0]))[chin_m]
    # ---- round 14 (T-D: almond eyes with full lids, small full closed lips, round cheeks; his: slots between sharp lids, an open slit of a mouth) ----
    # The eyes. The ball is laid as a low dome that rises through the opening from the sheet the lids' own edges lie in (fitted to the skin round the
    # opening), so no hollow stands behind the lids; over it the upper lid is a full band with a crease above, under it the lower lid a fine roll.
    EYE_LID_AT, EYE_LOW_LID_AT, EYE_LID_OVER = 0.42, -0.62, 0.0050
    EYE_DOME, EYE_DOME_HALF, EYE_SHEET_BACK = 0.0125, 0.0200, 0.0005        # metres: the dome's rise at its middle; its half height; how far its foot lies behind the lids' sheet
    LID_BAND, LID_CREASE, LID_LOWER_ROLL = 0.0060, 0.0090, 0.0035
    BROW_BAND, BROW_OVER_EYE = 0.0065, 0.050                               # metres: the brow's band in low relief; its height over the eye's middle           # metres: the upper lid's band forward, the crease over it pressed in, the lower lid's roll
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        em, hw_, sg_ = np.array(e_['middle']), e_['half_width_m'], float(e_['side'])
        u_, v_ = (G[:, 2] - em[2]) * sg_, G[:, 1] - em[1]
        el_ = np.hypot(v_ / e_['half_height_m'], u_ / hw_)
        ring = main & head_sel & (el_ > 0.85) & (el_ < 1.35) & (G[:, 0] > em[0] + 0.008) & (np.abs(u_) < hw_ * 1.05)
        A_ = np.stack([np.ones(ring.sum()), u_[ring], u_[ring] ** 2, v_[ring]], 1)
        cf_ = np.linalg.lstsq(A_, G[ring, 0], rcond=None)[0]
        sheet = lambda uu, vv: cf_[0] + cf_[1] * uu + cf_[2] * uu ** 2 + cf_[3] * np.clip(vv, -0.03, 0.03)
        r_ = np.hypot(u_[_mb] / (hw_ * 1.04), v_[_mb] / EYE_DOME_HALF)
        xb_ = G[_mb, 0]
        back_ = xb_ < (xb_.min() + xb_.max()) / 2 - 0.002                       # the ball's back half goes behind as a bowl (laid on the same sheet it would cancel the front's normals)
        G[_mb, 0] = np.where(back_, sheet(u_[_mb], v_[_mb]) - 0.016 - 0.008 * np.sqrt(np.clip(1 - r_ ** 2, 0, 1)),
                             sheet(u_[_mb], v_[_mb]) - EYE_SHEET_BACK + EYE_DOME * np.sqrt(np.clip(1 - r_ ** 2, 0, 1)) - 0.010 * np.clip(r_ - 1, 0, 1))
        # the eye is open (T-D: almond eyes under full lids): the upper lid's edge lies over the ball above EYE_LID_AT of its half height, the lower lid's
        # under EYE_LOW_LID_AT, each standing over the ball; between them the ball shows
        hh_ = e_['half_height_m']
        G[_mb, 0] += np.where(back_, 0, EYE_LID_OVER * ss(hh_ * (EYE_LID_AT - 0.09), hh_ * (EYE_LID_AT + 0.09), v_[_mb]) + 0.7 * EYE_LID_OVER * ss(hh_ * (EYE_LOW_LID_AT + 0.09), hh_ * (EYE_LOW_LID_AT - 0.09), v_[_mb]))
        y_up = e_['half_height_m'] * 0.95 * np.clip(1 - (u_ / (hw_ * 1.02)) ** 2, 0, 1) ** 0.6
        y_lo = -e_['half_height_m'] * 0.60 * np.clip(1 - (u_ / (hw_ * 1.02)) ** 2, 0, 1) ** 0.6
        span = (1 - ss(hw_ * 0.85, hw_ * 1.25, np.abs(u_))) * main * head_sel * (G[:, 0] > em[0] - 0.02)
        s_ = v_ - y_up
        G[:, 0] += span * (s_ > -0.002) * (LID_BAND * np.exp(-0.5 * ((s_ - 0.007) / 0.0055) ** 2) - LID_CREASE * np.exp(-0.5 * ((s_ - 0.020) / 0.0045) ** 2))
        q_ = y_lo - v_
        G[:, 0] += span * (q_ > -0.002) * LID_LOWER_ROLL * np.exp(-0.5 * ((q_ - 0.004) / 0.004) ** 2)
        yb_ = BROW_OVER_EYE - np.where(u_ > 0, 0.016, 0.007) * (u_ / 0.06) ** 2
        spb = (1 - ss(0.060, 0.085, u_)) * ss(-0.075, -0.055, u_) * main * head_sel * (G[:, 0] > em[0] - 0.03)
        G[:, 0] += spb * BROW_BAND * np.exp(-0.5 * ((v_ - yb_) / 0.0065) ** 2)
        G[_mb, 0] += np.where(back_, 0, 0.0045 * np.clip(-v_[_mb] / 0.012, 0, 1) * np.clip(1 - r_, 0, 1) ** 0.5)      # the dome's lower half comes up to the lower lid
        e_['sheet_fit'] = [float(c) for c in cf_]; e_['ring_vertices'] = int(ring.sum())
    # The nose: a straight bridge from between the brows to the tip (his began only under the eyes), a little broader at the wings
    NOSE_BRIDGE, NOSE_WINGS_WIDER, NOSE_TIP_Y = 0.024, 1.04, float(np.interp(-0.020, FACE_ROWS_HIS[::-1], FACE_ROWS_TD[::-1]))
    eye_y = log['eyes'][0]['middle'][1]
    dzn = G[:, 2] - cz
    tn_ = np.clip((eye_y + 0.045 - G[:, 1]) / (eye_y + 0.045 - NOSE_TIP_Y), 0, 1)             # 0 between the brows, 1 at the tip
    G[:, 0] += face_v * (G[:, 1] > NOSE_TIP_Y - 0.004) * NOSE_BRIDGE * (0.35 + 0.65 * np.sin(np.pi * np.clip(tn_, 0, 1) * 0.5 + 0.0) * (1 - 0.6 * ss(0.75, 1.0, tn_))) * ss(0.0, 0.12, tn_) * np.exp(-0.5 * (dzn / (0.014 + 0.007 * tn_)) ** 2)
    nose_foot_y = FACE_ROWS_TD[3]
    wn_ = face_v * (1 - ss(0.045, 0.075, np.abs(dzn))) * ss(nose_foot_y - 0.012, nose_foot_y - 0.002, G[:, 1]) * (1 - ss(nose_foot_y + 0.030, nose_foot_y + 0.060, G[:, 1]))
    G[:, 2] = cz + dzn * (1 + (NOSE_WINGS_WIDER - 1) * wn_)
    # the tip fuller, and the cheeks round under the eyes (T-D: round cheeks; his lay flat with a fold from the eye's outer corner)
    NOSE_TIP_FULL, CHEEK_ROUND_R14, CHEEK_BY_NOSE = 0.007, 0.019, 0.018
    G[:, 0] += face_v * NOSE_TIP_FULL * np.exp(-0.5 * (((G[:, 1] - NOSE_TIP_Y) / 0.016) ** 2 + (dzn / 0.030) ** 2))
    for sg in (-1, 1):
        ck_ = np.exp(-0.5 * (((G[:, 1] - (eye_y - 0.070)) / 0.048) ** 2 + ((sg * dzn - 0.090) / 0.045) ** 2)) * face_v
        G[:, 0] += CHEEK_ROUND_R14 * ck_
        G[:, 2] += sg * 0.4 * CHEEK_ROUND_R14 * ck_
        # and full beside the nose's wing down to the mouth's corner (his: a hollow there, the mouth standing out of it as a muzzle)
        G[:, 0] += CHEEK_BY_NOSE * face_v * np.exp(-0.5 * (((G[:, 1] - (FACE_ROWS_TD[3] - 0.045)) / 0.042) ** 2 + ((sg * dzn - 0.078) / 0.032) ** 2))
    # The mouth: closed. The lips had been made taller about their own line, which drew them apart into an open slit; the skin either side of the line
    # is brought back to it, then each lip is rounded forward and the corners are tucked in.
    LIP_LINE_Y = float(np.interp(-0.083, FACE_ROWS_HIS[::-1], FACE_ROWS_TD[::-1]))
    LIPS_CLOSE, LIP_UP_FULL, LIP_LOW_FULL, MOUTH_NARROWER, MOUTH_CORNER_IN, LIP_CREASE_IN = 0.0055, 0.0230, 0.0195, 0.78, 0.0040, 0.0060
    CHIN_BALL, CHIN_LOWER = 0.014, 0.013
    dzm = G[:, 2] - cz
    m_w = face_v * (1 - ss(0.070, 0.115, np.abs(dzm))) * (G[:, 0] > front_x - 0.08)
    d_ = G[:, 1] - LIP_LINE_Y
    d_new = np.sign(d_) * np.interp(np.abs(d_), [0, LIPS_CLOSE, 0.030, 1], [0, 0, 0.030, 1])
    G[:, 1] += m_w * (d_new - d_)
    G[:, 2] = cz + dzm * (1 + (MOUTH_NARROWER - 1) * m_w * np.exp(-0.5 * (d_ / 0.030) ** 2))
    dzm = G[:, 2] - cz; d_ = G[:, 1] - LIP_LINE_Y
    lens_ = np.clip(1 - (dzm / 0.058) ** 2, 0, 1) ** 0.7 * face_v
    lens_lo = np.clip(1 - (dzm / 0.046) ** 2, 0, 1) ** 0.8 * face_v                             # the lower lip is the shorter of the two
    bow_ = 1 - 0.30 * np.exp(-0.5 * (dzm / 0.008) ** 2) + 0.12 * np.exp(-0.5 * ((np.abs(dzm) - 0.017) / 0.009) ** 2)   # the upper lip's bow: a dip at the middle between two peaks
    G[:, 0] += lens_ * bow_ * LIP_UP_FULL * np.exp(-0.5 * ((d_ - 0.010) / 0.0080) ** 2) * (d_ > -0.001) + lens_lo * LIP_LOW_FULL * np.exp(-0.5 * ((d_ + 0.010) / 0.0075) ** 2) * (d_ < 0.001)
    G[:, 0] += face_v * CHIN_BALL * np.exp(-0.5 * (((d_ + 0.062) / 0.020) ** 2 + (dzm / 0.036) ** 2))
    G[:, 0] -= lens_lo * LIP_CREASE_IN * np.exp(-0.5 * ((d_ + 0.033) / 0.009) ** 2)                # the crease under the lower lip
    G[:, 0] -= MOUTH_CORNER_IN * face_v * np.exp(-0.5 * (((np.abs(dzm) - 0.062) / 0.012) ** 2 + (d_ / 0.012) ** 2))
    # the profile (measured down the middle line: his lips stood 35 mm before the forehead and the chin 38 mm behind the upper lip, a muzzle over a
    # falling chin): the mouth comes back under the nose and the chin comes forward under the lips
    PROFILE_Y = (-0.075, -0.090, -0.108, -0.120, -0.134, -0.151, -0.165, -0.180, -0.200, -0.240)
    PROFILE_DX = (0.0, -0.008, -0.013, -0.008, -0.002, 0.018, 0.031, 0.034, 0.026, 0.0)
    wp_ = (main & head_sel) * ss(front_x - 0.14, front_x - 0.07, G[:, 0]) * np.exp(-0.5 * ((G[:, 2] - cz) / 0.085) ** 2)
    G[:, 0] += wp_ * np.interp(G[:, 1], PROFILE_Y[::-1], PROFILE_DX[::-1])
    G[:, 1] -= wp_ * CHIN_LOWER * ss(-0.150, -0.182, G[:, 1]) * (1 - ss(-0.215, -0.26, G[:, 1]))        # the chin's foot stood at -0.185 (T-D's row: -0.199)
    # the lower face closes toward a round chin (T-D: an oval; his jaw stayed as wide as the cheeks down to a broad chin)
    JAW_TAPER = 0.29
    tj_ = np.clip((FACE_ROWS_TD[3] + 0.010 - G[:, 1]) / (FACE_ROWS_TD[3] + 0.010 - FACE_ROWS_TD[-1]), 0, 1)
    wj_ = (main & head_sel) * tj_ ** 1.4 * (1 - ss(-FACE_ROWS_TD[-1] + 0.005, -FACE_ROWS_TD[-1] + 0.060, -G[:, 1])) * ss(front_x - 0.30, front_x - 0.16, G[:, 0])
    G[:, 2] = cz + (G[:, 2] - cz) * (1 - JAW_TAPER * wj_)
    # and the cheeks, the temples and the jaw are eased last (the eyes, the nose and the lips keep their modelling)
    FACE_SOFT_STEPS = 30
    dzs_ = np.abs(G[:, 2] - cz)
    w_s = (main & head_sel) * ss(front_x - 0.22, front_x - 0.16, G[:, 0]) * (1 - ss(eye_y + 0.075, eye_y + 0.10, G[:, 1])) * ss(FACE_ROWS_TD[-1] - 0.03, FACE_ROWS_TD[-1] + 0.0, G[:, 1])
    for e_ in log['eyes']:
        em = np.array(e_['middle'])
        w_s = w_s * ss(1.7, 2.6, np.hypot((G[:, 1] - em[1] - 0.012) / (e_['half_height_m'] * 2.2), (G[:, 2] - em[2]) / e_['half_width_m']))
    w_s = w_s * (1 - (1 - ss(0.040, 0.065, dzs_)) * ss(FACE_ROWS_TD[3] - 0.016, FACE_ROWS_TD[3] - 0.004, G[:, 1]))                       # the nose
    w_s = w_s * (1 - (1 - ss(0.058, 0.080, dzs_)) * ss(LIP_LINE_Y - 0.050, LIP_LINE_Y - 0.040, G[:, 1]) * (1 - ss(LIP_LINE_Y + 0.030, LIP_LINE_Y + 0.040, G[:, 1])))   # the lips
    Ps_ = G[first0].copy()
    ws_ = np.zeros(len(Ps_))
    np.maximum.at(ws_, wid0, w_s)
    for _ in range(FACE_SOFT_STEPS):
        Ps_ = Ps_ + 0.5 * ws_[:, None] * (wavg(Ps_) - Ps_)
    mvs_ = w_s > 1e-3
    log['face_soft'] = {'steps': FACE_SOFT_STEPS, 'vertices': int(mvs_.sum()), 'largest_move_m': float(np.linalg.norm(Ps_[wid0[mvs_]] - G[mvs_], axis=1).max())}
    G[mvs_] = Ps_[wid0[mvs_]]
    # the nose's tip and its underside are rounded (the tip stood as a sharp beak with a jagged underside)
    NOSE_SOFT_STEPS = 5
    w_n = (main & head_sel) * (G[:, 0] > front_x - 0.10) * (1 - ss(0.040, 0.060, np.abs(G[:, 2] - cz))) * ss(FACE_ROWS_TD[3] - 0.030, FACE_ROWS_TD[3] - 0.018, G[:, 1]) * (1 - ss(FACE_ROWS_TD[3] + 0.030, FACE_ROWS_TD[3] + 0.050, G[:, 1]))
    Ps_ = G[first0].copy()
    ws_ = np.zeros(len(Ps_))
    np.maximum.at(ws_, wid0, w_n)
    for _ in range(NOSE_SOFT_STEPS):
        Ps_ = Ps_ + 0.5 * ws_[:, None] * (wavg(Ps_) - Ps_)
    mvs_ = w_n > 1e-3
    G[mvs_] = Ps_[wid0[mvs_]]
    log['face_r14'] = {'jaw_taper': JAW_TAPER, 'eye_dome_m': EYE_DOME, 'lid_band_m': LID_BAND, 'lid_crease_m': LID_CREASE, 'lips_line_y': LIP_LINE_Y, 'lips_closed_m': LIPS_CLOSE, 'mouth_narrower': MOUTH_NARROWER}
    log['face_rows'] = {'chin_round_m': CHIN_ROUND, 'his': list(FACE_ROWS_HIS), 'td': list(FACE_ROWS_TD), 'vertices': int(rows_m.sum()), 'eye_longer': EYE_LONGER, 'eye_less_open': EYE_LESS_OPEN}
    log['face_form'].update({'brow_proud_m': BROW_PROUD, 'brow_cut_m': BROW_CUT, 'lid_rim_m': LID_RIM, 'mouth_wider': MOUTH_WIDER, 'lips_fuller_m': list(LIP_FULLER), 'cheek_rounder_m': CHEEK_ROUNDER})
else:
    # round 15: the rows only. The base's own features are carried down the head to T-D's shares along one smooth curve (no kinks at the rows)
    from scipy.interpolate import PchipInterpolator
    FACE_ROWS_HIS = (0.300, 0.143, 0.062, -0.032, -0.084, -0.112, -0.199)      # under the crown, the brow's top, the lower lid's foot, the nose's foot, the lips' line, the crease, the chin's edge
    FACE_ROWS_TD = BASE_ROWS_TD
    _rows = PchipInterpolator((FACE_NECK_ROW,) + FACE_ROWS_HIS[::-1], (FACE_NECK_ROW,) + FACE_ROWS_TD[::-1])
    rows_m = head_sel & (np.abs(G[:, 2] - cz) < 0.33) & (G[:, 1] > FACE_NECK_ROW) & (G[:, 1] < FACE_ROWS_HIS[0])
    G[rows_m, 1] = _rows(G[rows_m, 1])
    _m5 = (prims[5]['POSITION'][:, 1] > FACE_NECK_ROW) & (prims[5]['POSITION'][:, 1] < FACE_ROWS_HIS[0])
    prims[5]['POSITION'][_m5, 1] = _rows(prims[5]['POSITION'][_m5, 1])
    for e_ in log['eyes']:
        e_['middle'][1] = float(_rows(e_['middle'][1]))
    LIP_LINE_Y = float(_rows(-0.083))
    log['face_rows'] = {'base_face': True, 'his': list(FACE_ROWS_HIS), 'td': list(FACE_ROWS_TD), 'vertices': int(rows_m.sum()), 'lips_line_y': LIP_LINE_Y}
    # the base's own features, brought to T-D's measures by smooth local scalings (nothing is built anew):
    # the eyes: the opening and the ball in it are lowered together to an almond (T-D: open height 0.30 of the width), and the ball's dome is flattened so that it does not stand out of the lids
    _fz = (main & head_sel & ~ear_v) * ss(front_x - 0.10, front_x - 0.05, G[:, 0])
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        em = np.array(e_['middle'])
        w_ = np.maximum(_fz, _mb) * np.exp(-0.5 * (((G[:, 1] - em[1]) / EYE_SQ_REACH[0]) ** 2 + ((G[:, 2] - em[2]) / EYE_SQ_REACH[1]) ** 2))
        G[:, 1] = em[1] + (G[:, 1] - em[1]) * (1 - (1 - EYE_SQUASH) * w_)
        G[:, 2] = em[2] + (G[:, 2] - em[2]) * (1 + (EYE_WIDER - 1) * w_)
        xf_ = float(G[_mb, 0].max()); xr_ = xf_ - EYE_DOME_FROM
        G[_mb, 0] = np.where(G[_mb, 0] > xr_, xr_ + EYE_DOME_KEEP * (G[_mb, 0] - xr_), G[_mb, 0]) - EYE_BACK
        e_['half_height_m'] = float(np.ptp(G[_mb, 1]) / 2); e_['middle'] = G[_mb].mean(0).tolist()
    # the mouth and the nose's wings: narrower across (T-D: the mouth 0.285 of the face's width; the wings 0.91 of the nose's length at his turn)
    def narrower(y0, sy, s_, a_, b_):
        dz_ = G[:, 2] - cz
        ad = np.abs(dz_)
        f_ = np.where(ad <= a_, s_ * ad, np.where(ad < b_, s_ * a_ + (ad - a_) * (b_ - s_ * a_) / (b_ - a_), ad))
        w_ = _fz * np.exp(-0.5 * ((G[:, 1] - y0) / sy) ** 2)
        G[:, 2] = cz + np.sign(dz_) * (ad + w_ * (f_ - ad))
    narrower(LIP_LINE_Y - 0.004, 0.030, MOUTH_NARROW, 0.075, 0.150)
    narrower(FACE_ROWS_TD[3] + 0.018, 0.028, NOSE_NARROW, 0.060, 0.115)
    # the lips: fuller and a little forward (T-D: full soft lips set apart from the chin)
    wl_ = _fz * np.exp(-0.5 * (((G[:, 1] - LIP_LINE_Y) / 0.022) ** 2 + ((G[:, 2] - cz) / 0.050) ** 2))
    G[:, 1] = LIP_LINE_Y + (G[:, 1] - LIP_LINE_Y) * (1 + LIPS_FULLER * wl_)
    G[:, 0] += LIPS_FORWARD * wl_
    # the chin: small and round, forward under the lips; the mouth's corners a little up (the base's mouth lay as a straight slit over a wide flat chin)
    _dz = G[:, 2] - cz
    _fz2 = (main & head_sel & ~ear_v) * ss(front_x - 0.22, front_x - 0.09, G[:, 0])
    _wc = _fz2 * np.exp(-0.5 * ((G[:, 1] - FACE_ROWS_TD[-1]) / 0.038) ** 2)
    G[:, 2] = cz + _dz * (1 - CHIN_ROUND * _wc * ss(0.02, 0.10, np.abs(_dz)) - JAW_CORNER_ROUND * _wc * ss(0.10, 0.17, np.abs(_dz)))
    G[:, 0] += CHIN_FORWARD * _fz * np.exp(-0.5 * (((G[:, 1] - (FACE_ROWS_TD[-1] + 0.030)) / 0.024) ** 2 + (_dz / 0.060) ** 2))
    G[:, 1] += MOUTH_CORNER_UP * _fz * np.exp(-0.5 * ((G[:, 1] - LIP_LINE_Y) / 0.014) ** 2) * ss(0.030, 0.062, np.abs(_dz)) * (1 - ss(0.075, 0.110, np.abs(_dz)))
    log['face_r15'] = {'chin_round': CHIN_ROUND, 'chin_forward_m': CHIN_FORWARD, 'mouth_corner_up_m': MOUTH_CORNER_UP, 'eye_squash': EYE_SQUASH, 'eye_dome_keep': EYE_DOME_KEEP, 'eye_back_m': EYE_BACK, 'mouth_narrow': MOUTH_NARROW, 'nose_narrow': NOSE_NARROW, 'lips_fuller': LIPS_FULLER, 'lips_forward_m': LIPS_FORWARD}
    # ---- round 16: the eyes with their lids come forward out of their sockets and the brow over them goes back; the nose's bridge rises from between
    # the brows; then the cheeks, the brow and the temples are eased and filled again (the eyes, the nose and the lips keep their modelling) ----
    _dz = G[:, 2] - cz
    _eye_y = float(np.mean([e_['middle'][1] for e_ in log['eyes']]))
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        em = np.array(e_['middle'])
        _w = np.maximum(_fz, _mb) * np.exp(-0.5 * (((G[:, 1] - em[1] - 0.004) / 0.032) ** 2 + ((G[:, 2] - em[2]) / 0.055) ** 2))
        G[:, 0] += EYE_REGION_FORWARD * _w
        G[:, 0] -= BROW_BACK * _fz * np.exp(-0.5 * (((G[:, 1] - em[1] - 0.052) / 0.013) ** 2 + ((G[:, 2] - em[2]) / 0.060) ** 2))
        e_['middle'] = G[_mb].mean(0).tolist()
        _mid = (G[_mb].min(0) + G[_mb].max(0)) / 2
        G[_mb, 1] = _mid[1] + (G[_mb, 1] - _mid[1]) * BALL_FILL
        G[_mb, 2] = _mid[2] + (G[_mb, 2] - _mid[2]) * BALL_FILL
    # ---- round 17: the eyes are carved half shut (nothing is drawn): the upper lid's skin comes down over the top of the ball and stands forward as a heavy lid,
    # a crease is cut over it along an arc, the lower lid rises a little, and the ball comes forward to lie close behind the lids ----
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        _mid = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _hw = float(np.ptp(G[_mb, 2]) / 2)
        _sk = _fz * ~_mb
        _v, _u = G[:, 1] - _mid[1], (G[:, 2] - _mid[2]) / _hw
        _wz = np.exp(-0.5 * (_u / 0.80) ** 2)
        _up = _sk * _wz * ss(-0.004, 0.006, _v) * (1 - ss(0.022, 0.058, _v))
        _lo = _sk * _wz * (1 - ss(-0.006, 0.004, _v)) * (1 - ss(0.016, 0.040, -_v))
        G[:, 1] += LID_LOWER_UP * _lo - LID_DROP * _up
        _v = G[:, 1] - _mid[1]
        _arc = LID_CREASE_OVER - 0.011 * np.clip(_u, -1.3, 1.3) ** 2
        G[:, 0] += _sk * np.clip(1 - (_u / 1.25) ** 2, 0, 1) * (LID_HEAVY * np.exp(-0.5 * ((_v - 0.45 * _arc) / 0.0065) ** 2) - LID_CREASE * np.exp(-0.5 * ((_v - _arc) / 0.0036) ** 2))
        G[_mb, 0] += BALL_FORWARD17
        e_['middle'] = G[_mb].mean(0).tolist()
    log['eyes_r17'] = {'lid_drop_m': LID_DROP, 'lower_up_m': LID_LOWER_UP, 'lid_heavy_m': LID_HEAVY, 'crease_m': LID_CREASE, 'ball_forward_m': BALL_FORWARD17}
    # the lips are shut (the base's mouth stood open as a slot): the parting's two edges, found on the middle line, are brought to one line
    _lipx = float(G[_fz.astype(bool) & (np.abs(_dz) < 0.02) & (np.abs(G[:, 1] - LIP_LINE_Y) < 0.03), 0].max())
    _yl = np.sort(G[(_fz > 0.5) & (np.abs(_dz) < 0.02) & (np.abs(G[:, 1] - LIP_LINE_Y) < 0.024) & (G[:, 0] > _lipx - LIP_EDGE_BEHIND17), 1])   # round 17: the lips' edges lay 13 to 15 mm behind the lips' front and were left out: another gap was shut and the mouth stayed open 4 mm
    _k = int(np.argmax(np.diff(_yl)))
    _gap_lo, _gap_up = float(_yl[_k]), float(_yl[_k + 1])
    # round 17: the parting is the widest step among the points that lie deep in the cut between the lips (the widest step of all was a row of the
    # mesh on the upper lip, 12 mm; the parting itself, 4.5 mm, stayed open)
    _yd = np.sort(G[(_fz > 0.5) & (np.abs(_dz) < 0.012) & (np.abs(G[:, 1] - LIP_LINE_Y) < 0.030) & (G[:, 0] > _lipx - LIP_EDGE_BEHIND17) & (G[:, 0] < _lipx - 0.009), 1])
    if len(_yd) >= 2:
        _k = int(np.argmax(np.diff(_yd)))
        _gap_lo, _gap_up = float(_yd[_k]), float(_yd[_k + 1])
    _yc, _gh = (_gap_lo + _gap_up) / 2, (_gap_up - _gap_lo) / 2
    _d = G[:, 1] - _yc
    _nd = np.where(np.abs(_d) < LIPS_SHUT_REACH, np.sign(_d) * np.interp(np.abs(_d), [0, _gh, LIPS_SHUT_REACH], [0, 0.0002, LIPS_SHUT_REACH]), _d)
    _wm = _fz * (1 - ss(0.075, 0.110, np.abs(_dz)))            # round 17: shut the whole way to the corners (it faded toward them and the slot stayed open there)
    G[:, 1] += _wm * (_nd - _d)
    # round 17: the shut mouth is raised to T-D's row (it lay 18 mm under it: a long upper lip, a muzzle), and the cut between the lips is filled
    _up17 = float(np.clip(LIP_LINE_Y - _yc, -0.004, 0.024)) * MOUTH_TO_ROW17
    G[:, 1] += _up17 * _fz * np.exp(-0.5 * ((G[:, 1] - _yc) / 0.030) ** 2) * (1 - ss(0.075, 0.125, np.abs(_dz)))
    log['mouth_r17'] = {'row_m': float(LIP_LINE_Y), 'parting_found_m': [_gap_lo, _gap_up], 'raised_m': _up17}
    print('mouth_r17', log['mouth_r17'])
    _yc += _up17
    _lens = _fz * np.clip(1 - (_dz / 0.068) ** 2, 0, 1)
    G[:, 0] += _lens * (LIP_CUT_FILL17 * np.exp(-0.5 * ((G[:, 1] - _yc) / 0.0075) ** 2) - UNDER_LIP_IN17 * np.exp(-0.5 * ((G[:, 1] - _yc + 0.036) / 0.0085) ** 2))
    G[:, 0] += CHIN_FORWARD17 * _fz * np.exp(-0.5 * (((G[:, 1] - (FACE_ROWS_TD[-1] + 0.028)) / 0.018) ** 2 + (_dz / 0.055) ** 2))   # the chin: a small firm chin under the lips (it lay 10 mm behind the upper lip)
   # and a soft hollow under the lower lip: it is a lip, not a slope
    G[:, 0] += _lens * (LIP_UPPER_FULL * np.exp(-0.5 * ((G[:, 1] - _yc - 0.013) / 0.0090) ** 2) + LIP_LOWER_FULL * np.exp(-0.5 * ((G[:, 1] - _yc + 0.015) / 0.0105) ** 2) - LIP_LINE_IN16 * np.exp(-0.5 * ((G[:, 1] - _yc) / 0.0036) ** 2))
    # the lips' line: its middle a little down under the upper lip's bow, its corners a little up (it lay as a straight slot)
    G[:, 1] += _fz * np.exp(-0.5 * ((G[:, 1] - _yc) / 0.018) ** 2) * (LIP_CORNER_UP16 * ss(0.022, 0.060, np.abs(_dz)) * (1 - ss(0.080, 0.115, np.abs(_dz))) - LIP_BOW_DOWN16 * np.exp(-0.5 * (_dz / 0.013) ** 2))
    # the chin's outline: a round arc (its underside lay flat and wide from side to side)
    G[:, 1] += CHIN_ARC16 * _fz * np.clip(np.abs(_dz) / 0.12, 0, 1) ** 2 * np.exp(-0.5 * ((G[:, 1] - FACE_ROWS_TD[-1]) / 0.034) ** 2)
    log['mouth_r16'] = {'parting_before_m': _gap_up - _gap_lo, 'line_y': _yc}
    LIP_LINE_Y = _yc
    # the mouth's whole region a little back (from the side the lips stood out ahead of the brow and the chin as a muzzle)
    G[:, 0] -= MUZZLE_BACK16 * _fz * np.exp(-0.5 * (((G[:, 1] - (_yc + 0.012)) / 0.036) ** 2 + (_dz / 0.085) ** 2))
    _tn = np.clip((_eye_y + 0.050 - G[:, 1]) / (_eye_y + 0.050 - FACE_ROWS_TD[3]), 0, 1)           # 0 between the brows, 1 at the nose's foot
    G[:, 0] += NOSE_ROOT_FORWARD * _fz * ss(0.0, 0.18, _tn) * (1 - ss(0.45, 0.95, _tn)) * np.exp(-0.5 * (_dz / (0.013 + 0.006 * _tn)) ** 2)
    _ws = (main & head_sel & ~ear_v) * ss(front_x - 0.24, front_x - 0.17, G[:, 0]) * ss(FACE_ROWS_TD[-1] - 0.03, FACE_ROWS_TD[-1], G[:, 1])
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        em = np.array(e_['middle'])
        _ws = _ws * ss(1.0, 1.7, np.hypot((G[:, 1] - em[1] - 0.006) / 0.034, (G[:, 2] - em[2]) / 0.058)) * ~_mb
    _ws = _ws * (1 - (1 - ss(0.034, 0.056, np.abs(_dz))) * ss(FACE_ROWS_TD[3] - 0.016, FACE_ROWS_TD[3] - 0.004, G[:, 1]) * (1 - ss(_eye_y + 0.045, _eye_y + 0.065, G[:, 1])))    # the nose
    _ws = _ws * (1 - (1 - ss(0.062, 0.085, np.abs(_dz))) * ss(LIP_LINE_Y - 0.050, LIP_LINE_Y - 0.038, G[:, 1]) * (1 - ss(LIP_LINE_Y + 0.030, LIP_LINE_Y + 0.040, G[:, 1])))   # the lips
    _Pf = G[first0].copy(); _wf = np.zeros(len(_Pf)); np.maximum.at(_wf, wid0, _ws); _bf = _Pf.copy()
    for _ in range(FACE_SMOOTH_STEPS):
        _Pf = _Pf + 0.50 * _wf[:, None] * (wavg(_Pf) - _Pf)
        _Pf = _Pf - 0.52 * _wf[:, None] * (wavg(_Pf) - _Pf)
    _mv = (_ws > 1e-3)
    G[_mv] = _Pf[wid0[_mv]]
    log['face_r16'] = {'eye_region_forward_m': EYE_REGION_FORWARD, 'brow_back_m': BROW_BACK, 'nose_root_forward_m': NOSE_ROOT_FORWARD, 'smooth_steps': FACE_SMOOTH_STEPS, 'smooth_vertices': int(_mv.sum()), 'smooth_largest_move_m': float(np.linalg.norm(_Pf - _bf, axis=1).max())}
    # round 17, measured beside T-D's head: his eyes are 0.26 of the face across and a fifth as open under the lid; mine stood 0.19 across and a ninth open; his lips take 0.19 of the face's height, mine 0.09.
    # Each eye and its lids grow about the eye's own middle (the inner corner near held), and the lips grow taller about their parting.
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        _mid = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _hw, _sg = float(np.ptp(G[_mb, 2]) / 2), float(np.sign(_mid[2] - cz))
        _r = np.hypot((G[:, 1] - _mid[1]) / 0.020, (G[:, 2] - _mid[2]) / max(_hw, 0.03))
        _w = head_sel * ss(front_x - 0.12, front_x - 0.08, G[:, 0]) * (1 - ss(1.10, 2.2, _r))
        _zc = _mid[2] - _sg * EYE_HOLD17 * _hw
        G[:, 1] += _w * (EYE_BIG17[0] - 1) * (G[:, 1] - _mid[1])
        G[:, 2] += _w * (EYE_BIG17[1] - 1) * (G[:, 2] - _zc)
        e_['middle'] = G[_mb].mean(0).tolist()
    # the ring the lower lid's roll and the rim left round each eye (it read as goggles): eased away under and beside the eye; the crease over the lid stays
    _wr = np.zeros(len(G))
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        _mid = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _hw = float(np.ptp(G[_mb, 2]) / 2)
        _r = np.hypot((G[:, 1] - _mid[1]) / 0.024, (G[:, 2] - _mid[2]) / max(_hw, 0.03))
        _wr = np.maximum(_wr, head_sel * ~_mb * ss(front_x - 0.12, front_x - 0.08, G[:, 0]) * ss(0.95, 1.25, _r) * (1 - ss(2.3, 3.0, _r)) * (1 - ss(0.002, 0.014, G[:, 1] - _mid[1])))
    for _mb in EYE_BALLS:
        _wr = _wr * ~_mb
    _Pf = G[first0].copy(); _wf = np.zeros(len(_Pf)); np.maximum.at(_wf, wid0, _wr)
    for _ in range(EYE_RING_EASE17):
        _Pf = _Pf + 0.5 * _wf[:, None] * (wavg(_Pf) - _Pf)
    _mv = (_wr > 1e-3)
    G[_mv] = _Pf[wid0[_mv]]
    _dz = G[:, 2] - cz
    _wl = _fz * np.clip(1 - (_dz / 0.075) ** 2, 0, 1) * (1 - ss(0.016, 0.040, np.abs(G[:, 1] - LIP_LINE_Y)))
    G[:, 1] += _wl * (LIPS_TALL17 - 1) * (G[:, 1] - LIP_LINE_Y)
    log['features_r17'] = {'eye_big': list(EYE_BIG17), 'eye_hold': EYE_HOLD17, 'lips_tall': LIPS_TALL17}
    # ---- round 18 (the lead, beside T-D: the face broad and heavy, a mask; the measure holds from the front, so the breadth lies in depth) ----
    _dz = G[:, 2] - cz
    _face18 = (main & head_sel & ~ear_v) * ss(front_x - 0.20, front_x - 0.10, G[:, 0])
    for _yy in (0.06, -0.03, -0.12):
        _rw = (_face18 > 0.5) & (np.abs(G[:, 1] - _yy) < 0.012)
        print('plan18 before y', _yy, [round(float(G[_rw & (np.abs(np.abs(_dz) - a_) < 0.012), 0].max()), 4) if (_rw & (np.abs(np.abs(_dz) - a_) < 0.012)).any() else None for a_ in (0.0, 0.05, 0.10, 0.14, 0.17)])
    # 1. the face's front falls back toward its sides (in plan it stood as a flat front with a hard turn at the cheeks)
    _wy = ss(FACE_ROWS_TD[-1] - 0.05, FACE_ROWS_TD[-1] + 0.01, G[:, 1]) * (1 - ss(0.20, 0.30, G[:, 1]))
    _fb18 = _face18.copy()
    for _mb in EYE_BALLS: _fb18 = np.maximum(_fb18, _mb)
    G[:, 0] -= FACE_ROUND18 * _fb18 * _wy * np.clip(np.abs(_dz) / 0.18, 0, 1.2) ** 2.4
    # 1b. the jaw's line rises from the chin toward the ear (it ran level back to the neck: a heavy jaw in the three-quarter view)
    _jw = (main & head_sel & ~ear_v) * np.clip((front_x - 0.03 - G[:, 0]) / 0.22, 0, 1) * np.exp(-0.5 * ((G[:, 1] - (FACE_ROWS_TD[-1] + 0.01)) / 0.045) ** 2)
    G[:, 1] += JAW_RISE18 * _jw
    # 2. the brow: the ledge over the eyes and the knot between the brows are eased to a soft arc
    _wb = (main & head_sel & ~ear_v) * ss(front_x - 0.12, front_x - 0.07, G[:, 0]) * ss(_eye_y + 0.040, _eye_y + 0.055, G[:, 1]) * (1 - ss(_eye_y + 0.11, _eye_y + 0.15, G[:, 1]))
    _wn = (main & head_sel & ~ear_v) * ss(front_x - 0.12, front_x - 0.07, G[:, 0]) * (1 - ss(0.016, 0.034, np.abs(_dz))) * ss(_eye_y - 0.03, _eye_y - 0.01, G[:, 1]) * (1 - ss(_eye_y + 0.11, _eye_y + 0.15, G[:, 1]))
    _wb = np.maximum(_wb, _wn)
    for _mb in EYE_BALLS: _wb = _wb * ~_mb
    _Pf = G[first0].copy(); _wf = np.zeros(len(_Pf)); np.maximum.at(_wf, wid0, _wb)
    for _ in range(BROW_EASE18):
        _Pf = _Pf + 0.5 * _wf[:, None] * (wavg(_Pf) - _Pf)
    _mv = (_wb > 1e-3)
    G[_mv] = _Pf[wid0[_mv]]
    # 3. the nose: a straight ridge from between the brows to the tip, the tip lower and its wings narrower (it stood short, turned up, with broad wings)
    _dz = G[:, 2] - cz
    _nf = (main & head_sel & ~ear_v) * ss(front_x - 0.03, front_x + 0.0, G[:, 0])
    _t = np.clip((_eye_y + 0.045 - G[:, 1]) / (_eye_y + 0.045 - (FACE_ROWS_TD[3] + 0.018)), 0, 1.25)
    _below = ss(FACE_ROWS_TD[3] - 0.006, FACE_ROWS_TD[3] + 0.016, G[:, 1])
    G[:, 0] += NOSE_RIDGE18 * _nf * _t * _below * np.exp(-0.5 * (_dz / (0.012 + 0.010 * _t)) ** 2)
    def narrower18(y0, sy, s_, a_, b_, w0):
        dz_ = G[:, 2] - cz
        ad = np.abs(dz_)
        f_ = np.where(ad <= a_, s_ * ad, np.where(ad < b_, s_ * a_ + (ad - a_) * (b_ - s_ * a_) / (b_ - a_), ad))
        w_ = w0 * np.exp(-0.5 * ((G[:, 1] - y0) / sy) ** 2)
        G[:, 2] = cz + np.sign(dz_) * (ad + w_ * (f_ - ad))
    narrower18(FACE_ROWS_TD[3] + 0.014, 0.022, NOSE_WINGS18, 0.045, 0.095, _fz)
    _tipw = _nf * (1 - ss(0.030, 0.048, np.abs(G[:, 2] - cz))) * ss(FACE_ROWS_TD[3] - 0.012, FACE_ROWS_TD[3] + 0.004, G[:, 1]) * (1 - ss(FACE_ROWS_TD[3] + 0.030, FACE_ROWS_TD[3] + 0.060, G[:, 1]))
    _xt = float(G[(_tipw > 0.5), 0].max())
    G[:, 1] -= NOSE_TIP_DOWN18 * _tipw * ss(_xt - 0.030, _xt - 0.004, G[:, 0])
    # 4. the mouth: smaller across, level, its corners' pits eased
    narrower18(LIP_LINE_Y, 0.022, MOUTH_SMALL18, 0.070, 0.130, _fz)
    _dz = G[:, 2] - cz
    G[:, 1] += MOUTH_CORNER_UP18 * _fz * np.exp(-0.5 * ((G[:, 1] - LIP_LINE_Y) / 0.016) ** 2) * ss(0.020, 0.055, np.abs(_dz)) * (1 - ss(0.070, 0.105, np.abs(_dz)))
    _lens18 = _fz * np.clip(1 - (_dz / 0.060) ** 2, 0, 1)
    G[:, 1] += MOUTH_MID_UP18 * _fz * np.exp(-0.5 * ((G[:, 1] - LIP_LINE_Y) / 0.016) ** 2) * np.exp(-0.5 * (_dz / 0.028) ** 2)
    G[:, 0] += LOWER_LIP_FORWARD18 * _lens18 * np.exp(-0.5 * ((G[:, 1] - (LIP_LINE_Y - 0.013)) / 0.0085) ** 2) * (G[:, 1] < LIP_LINE_Y + 0.002)
    G[:, 0] += MOUTH_PIT_FILL18 * _fz * np.exp(-0.5 * (((np.abs(_dz) - 0.028) / 0.007) ** 2 + ((G[:, 1] - LIP_LINE_Y) / 0.006) ** 2))   # the small pits at the mouth's corners are filled
    _wc = _fz * ss(0.036, 0.052, np.abs(_dz)) * (1 - ss(0.085, 0.110, np.abs(_dz))) * (1 - ss(0.022, 0.040, np.abs(G[:, 1] - LIP_LINE_Y)))
    _Pf = G[first0].copy(); _wf = np.zeros(len(_Pf)); np.maximum.at(_wf, wid0, _wc)
    for _ in range(MOUTH_CORNER_EASE18):
        _Pf = _Pf + 0.5 * _wf[:, None] * (wavg(_Pf) - _Pf)
    _mv = (_wc > 1e-3)
    G[_mv] = _Pf[wid0[_mv]]
    # 5. the eyes: the ball comes forward as a low dome close under the lids (it lay 8.5 mm behind their edges: a hollow), and the lids' hard rims are eased
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        _mid = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _hw, _hh = float(np.ptp(G[_mb, 2]) / 2), float(np.ptp(G[_mb, 1]) / 2)
        _sk = _fz * ~_mb
        _v, _u = G[:, 1] - _mid[1], (G[:, 2] - _mid[2]) / _hw
        _wz = np.clip(1 - (_u / 1.15) ** 2, 0, 1) ** 0.5
        _upl = _sk * _wz * ss(-0.002, 0.008, _v) * (1 - ss(0.026, 0.060, _v))
        _lol = _sk * _wz * (1 - ss(-0.008, 0.002, _v)) * (1 - ss(0.018, 0.040, -_v))
        _uo = _u * np.sign(_mid[2] - cz)                             # along the eye, toward the temple
        G[:, 1] += LID_LOWER_UP18 * _lol - LID_DROP18 * _upl * (1 + LID_OUTER18 * np.clip(_uo, 0, 1.2))   # the upper lid comes down more toward the temple (it stood open off the ball there, and the lid's line rose outward: a frown)
        _rb = np.hypot((G[_mb, 1] - _mid[1]) / _hh, (G[_mb, 2] - _mid[2]) / _hw)
        G[_mb, 0] += BALL_FORWARD18 + BALL_DOME18 * np.clip(1 - _rb ** 2, 0, 1)
        _r = np.hypot((G[:, 1] - _mid[1]) / 0.022, (G[:, 2] - _mid[2]) / _hw)
        _wr = (main & head_sel) * ~_mb * ss(front_x - 0.07, front_x - 0.04, G[:, 0]) * (1 - ss(1.3, 2.0, _r))
        _Pf = G[first0].copy(); _wf = np.zeros(len(_Pf)); np.maximum.at(_wf, wid0, _wr)
        for _ in range(LID_EASE18):
            _Pf = _Pf + 0.5 * _wf[:, None] * (wavg(_Pf) - _Pf)
        _mv = (_wr > 1e-3)
        G[_mv] = _Pf[wid0[_mv]]
        e_['middle'] = G[_mb].mean(0).tolist()
    # ---- round 19 (the lead beside T-D: an old heavy mask, eyes as slits in dark hollows, deep folds from nose to mouth; T-D: a calm oval, the eyes
    # lying near flush between brow and cheek, shallow closed lips): the eyes' hollows are filled forward, ball and lids together, and the face's small
    # folds are eased
    _all19 = np.zeros(len(G), bool)
    for _mb in EYE_BALLS: _all19 |= _mb
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        _mid = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _hw = float(np.ptp(G[_mb, 2]) / 2)
        _w19 = np.maximum(_fz, _mb) * np.exp(-0.5 * (((G[:, 2] - _mid[2]) / (1.25 * _hw)) ** 2 + ((G[:, 1] - _mid[1]) / 0.030) ** 2))
        G[:, 0] += SOCKET_FILL19 * _w19
        e_['middle'] = G[_mb].mean(0).tolist()
    _wf19 = _fz * ~_all19 * (1 - ss(_eye_y + 0.045, _eye_y + 0.075, G[:, 1]))
    _Pf = G[first0].copy(); _wf = np.zeros(len(_Pf)); np.maximum.at(_wf, wid0, _wf19)
    for _ in range(FACE_EASE19):
        _Pf = _Pf + 0.5 * _wf[:, None] * (wavg(_Pf) - _Pf)
    _mv = (_wf19 > 1e-3)
    G[_mv] = _Pf[wid0[_mv]]
    _dz = G[:, 2] - cz
    _wm19 = _fz * ss(0.030, 0.050, np.abs(_dz)) * (1 - ss(0.095, 0.125, np.abs(_dz))) * ss(LIP_LINE_Y - 0.045, LIP_LINE_Y - 0.025, G[:, 1]) * (1 - ss(FACE_ROWS_TD[3] + 0.005, FACE_ROWS_TD[3] + 0.030, G[:, 1]))   # the folds from the nose's wings to the mouth's corners
    _Pf = G[first0].copy(); _wf = np.zeros(len(_Pf)); np.maximum.at(_wf, wid0, _wm19)
    for _ in range(FOLD_EASE19):
        _Pf = _Pf + 0.5 * _wf[:, None] * (wavg(_Pf) - _Pf)
    _mv = (_wm19 > 1e-3)
    G[_mv] = _Pf[wid0[_mv]]
    G[:, 0] += LIP_PART_FILL19 * _fz * np.exp(-0.5 * ((G[:, 1] - LIP_LINE_Y) / 0.0045) ** 2) * (1 - ss(0.024, 0.036, np.abs(_dz)))   # the lips' parting is a fine line, not a slot (in film the slot showed the dark hall: an open mouth)
    _wl19 = _fz * (1 - ss(0.045, 0.070, np.abs(_dz))) * ss(LIP_LINE_Y - 0.050, LIP_LINE_Y - 0.032, G[:, 1]) * (1 - ss(FACE_ROWS_TD[3] + 0.006, FACE_ROWS_TD[3] + 0.022, G[:, 1]))   # the nose's foot and the lips: shallow (as a mirror each hollow showed the dark hall: an open mouth, dark nostrils)
    _Pf = G[first0].copy(); _wf = np.zeros(len(_Pf)); np.maximum.at(_wf, wid0, _wl19)
    for _ in range(LIP_EASE19):
        _Pf = _Pf + 0.5 * _wf[:, None] * (wavg(_Pf) - _Pf)
    _mv = (_wl19 > 1e-3)
    G[_mv] = _Pf[wid0[_mv]]
    _dz = G[:, 2] - cz
    # round 19: seen from below (the straight-ahead camera stands low) the upper lip's inner face showed between the lips: a dark open slot with a row
    # of facets like teeth. No point of the mouth lies more than MOUTH_SHUT_DEPTH19 behind the lips' own front at its place across the face.
    _mb19 = (np.abs(_dz) < MOUTH21_BOX) & (np.abs(G[:, 1] - LIP_LINE_Y) < 0.017) & (_fz > 0.5)
    _nb21 = int(round(2 * MOUTH21_BOX / 0.006))
    _zb19 = np.clip(((_dz[_mb19] + MOUTH21_BOX) / 0.006).astype(int), 0, _nb21 - 1)
    _xr19 = np.full(_nb21, -1e9); np.maximum.at(_xr19, _zb19, G[_mb19, 0])
    _xr19 = np.minimum(_xr19, np.convolve(np.pad(_xr19, 1, mode='edge'), np.ones(3) / 3, mode='valid') + 0.002)
    _x19 = np.interp(_dz[_mb19], -MOUTH21_BOX + 0.006 * (np.arange(_nb21) + 0.5), _xr19)
    log['mouth_shut_r19'] = {'vertices': int(_mb19.sum()), 'brought_forward': int((G[_mb19, 0] < _x19 - MOUTH_SHUT_DEPTH19).sum()), 'most_m': float((_x19 - MOUTH_SHUT_DEPTH19 - G[_mb19, 0]).max())}
    print('mouth_shut_r19', log['mouth_shut_r19'])
    G[_mb19, 0] = np.maximum(G[_mb19, 0], _x19 - MOUTH_SHUT_DEPTH19 - 0.03 * ss(0.006, 0.013, np.abs(G[_mb19, 1] - LIP_LINE_Y)) - 0.03 * ss(MOUTH21_POCKET[0], MOUTH21_POCKET[1], np.abs(_dz[_mb19])))   # only the pocket between the lips, not the lips' own fall nor the corners
    # the upper lip's lower edge stood 4 mm over the lips' line and the lower lip's top 6 mm under it, with a pocket between: the edges are drawn to the line
    _dy19 = G[:, 1] - (LIP_LINE_Y - 0.001)
    _wy19 = _fz * (1 - ss(MOUTH21_SHUT_TO[0], MOUTH21_SHUT_TO[1], np.abs(_dz)))
    _k19 = MOUTH_SHUT_KEEP19 + (1 - MOUTH_SHUT_KEEP19) * ss(0.0072, 0.0100, np.abs(_dy19))
    G[:, 1] = (LIP_LINE_Y - 0.001) + _dy19 * (1 - _wy19 * (1 - _k19))
    log['face_r19'] = {'lip_ease_passes': LIP_EASE19, 'socket_fill_m': SOCKET_FILL19, 'face_ease_passes': FACE_EASE19, 'fold_ease_passes': FOLD_EASE19}
    for _yy in (0.06, -0.03, -0.12):
        _rw = (_face18 > 0.5) & (np.abs(G[:, 1] - _yy) < 0.012)
        print('plan18 after y', _yy, [round(float(G[_rw & (np.abs(np.abs(G[:, 2] - cz) - a_) < 0.012), 0].max()), 4) if (_rw & (np.abs(np.abs(G[:, 2] - cz) - a_) < 0.012)).any() else None for a_ in (0.0, 0.05, 0.10, 0.14, 0.17)])
    log['face_r18'] = {'face_round_m': FACE_ROUND18, 'brow_ease_steps': BROW_EASE18, 'nose_ridge_m': NOSE_RIDGE18, 'nose_wings': NOSE_WINGS18, 'nose_tip_down_m': NOSE_TIP_DOWN18, 'mouth_small': MOUTH_SMALL18, 'ball_forward_m': BALL_FORWARD18, 'ball_dome_m': BALL_DOME18, 'lid_ease_steps': LID_EASE18}
# ---- round 20 (the lead beside T-D at native size: empty shallow slots for eyes, no lid, no brow; a small ragged mouth without lips; a thin short nose; a head
# widest at the brow). Cause, read from the mesh beside the base (MEASURED): the base has eyeballs between modelled lids, a nose with wings and full closed lips;
# rounds 11 to 19 eased and filled the face's skin pass after pass until the lids, the brow, the nose's wings and the lips were gone, and the balls stood as bare
# almonds in a smooth skin; the lips' parting had opened into a pocket that round 19 pressed to a ragged line. The base's own face is taken back whole, in the
# place the head has under the band; what follows models on it. ----
if FACE_BASE20:
    assert G.shape == G_SNAP20.shape
    _w20 = head_sel * ss(FACE_BASE20_NECK[0], FACE_BASE20_NECK[1], G_SNAP20[:, 1])
    log['face_base_r20'] = {'vertices': int((_w20 > 0.5).sum()), 'largest_move_back_m': float(np.linalg.norm((G - G_SNAP20)[_w20 > 0.5], axis=1).max())}
    G += _w20[:, None] * (G_SNAP20 - G)
    # the base's brows lay under the band's lower rim (the band was made taller downward in round 14): the face comes down under it, the skin of the
    # forehead behind the band stretching (T-D: the band sits just over the brows)
    G[:, 1] -= FACE20_DOWN * _w20 * (1 - ss(FACE20_DOWN_FADE[0], FACE20_DOWN_FADE[1], G_SNAP20[:, 1]))
    # the eyes (T-D: the sockets filled, a gold ball under a heavy upper lid half lowered, both lids raised rims): the base's ball stood forward of its lids
    # as a bare knob; it is set back under the lids' rims as a low dome that fills the opening, and the upper lid's edge comes down over it
    log['eyes_r20'] = []
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
        _mid = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _hy, _hz = np.ptp(G[_mb, 1]) / 2, np.ptp(G[_mb, 2]) / 2
        _el = np.hypot((G[:, 1] - _mid[1]) / _hy, (G[:, 2] - _mid[2]) / _hz)
        _rim = main & head_sel & (_el > 0.9) & (_el < 1.5) & (G[:, 0] > _mid[0] - 0.02)
        _rx = float(np.percentile(G[_rim, 0], 75))
        _front = float(G[_mb, 0].max())
        _loc = G[_mb] - _mid
        _loc[:, 0] = (_loc[:, 0] - (_front - _mid[0])) * EYE20_DOME            # flatter: a low dome
        G[_mb] = _mid + _loc * np.array([1.0, EYE20_GROW[0], EYE20_GROW[1]]) + np.array([_rx - EYE20_BACK - _mid[0], 0.0, 0.0])
        # the upper lid: the skin's rows over the ball's middle come down and a little forward (a heavy lid, half lowered); the lower lid rises a little
        _dy = G[:, 1] - _mid[1]
        _in = (main & head_sel) * (1 - ss(1.25, 1.9, np.abs(G[:, 2] - _mid[2]) / _hz)) * ss(_mid[0] - 0.03, _mid[0] - 0.01, G[:, 0])
        _up = _in * ss(-0.1 * _hy, 0.3 * _hy, _dy) * (1 - ss(1.6 * _hy, 3.2 * _hy, _dy))
        _lo = _in * ss(-0.1 * _hy, 0.3 * _hy, -_dy) * (1 - ss(1.4 * _hy, 2.6 * _hy, -_dy))
        _alm = np.clip(1 - (np.abs(G[:, 2] - _mid[2]) / (EYE21_ALMOND * _hz)) ** 2, 0, 1)      # round 21: the lids close as an almond, to nothing at the corners (the lid's rows passed under the corners there and hung as hooks)
        G[:, 1] -= EYE20_UPPER_DOWN * _hy * _up * _alm
        G[:, 0] += EYE20_LID_PROUD * _up
        G[:, 1] += EYE20_LOWER_UP * _hy * _lo * _alm
        # the inner corner's notch (the base's tear duct hung down as a hook once the eye was enlarged): raised to the corner's level
        _sn = np.sign(cz - _mid[2])
        _dzn = (G[:, 2] - _mid[2]) * _sn / _hz
        _hook = (main & head_sel) * ss(0.75, 1.05, _dzn) * (1 - ss(1.7, 2.2, _dzn)) * ss(-1.6 * _hy, -0.9 * _hy, _dy) * (1 - ss(-0.25 * _hy, 0.1 * _hy, _dy)) * ss(_mid[0] - 0.03, _mid[0] - 0.01, G[:, 0])
        G[:, 1] += EYE20_HOOK_UP * _hy * _hook
        # the whole eye, lids and ball, larger about its middle
        _mid2 = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _sel = (main & head_sel) | _mb
        _f = (1 - ss(1.1, 3.4, np.hypot((G[:, 1] - _mid2[1]) / _hy, (G[:, 2] - _mid2[2]) / _hz))) * _sel * (G[:, 0] > _mid2[0] - 0.04)
        G[:, 1] = _mid2[1] + (G[:, 1] - _mid2[1]) * (1 + (EYE20_BIG - 1) * _f)
        G[:, 2] = _mid2[2] + (G[:, 2] - _mid2[2]) * (1 + (EYE20_BIG - 1) * _f)
        log['eyes_r20'].append({'rim_x': _rx, 'ball_front_was': _front, 'ball_front_now': float(G[_mb, 0].max()), 'half_height_m': float(_hy), 'half_width_m': float(_hz), 'rim_vertices': int(_rim.sum())})
    # the knot between the brows is eased (T-D: calm, the brows soft arcs)
    _ey20 = float(np.mean([G[_mb, 1].mean() for _mb in EYE_BALLS]))
    _wb20 = (main & head_sel) * (1 - ss(0.045, 0.080, np.abs(G[:, 2] - cz))) * ss(_ey20 + 0.004, _ey20 + 0.020, G[:, 1]) * (1 - ss(_ey20 + 0.05, _ey20 + 0.075, G[:, 1])) * (G[:, 0] > front_x - 0.06)
    _Pb20 = G[first0].copy(); _wbw = np.zeros(len(_Pb20)); np.maximum.at(_wbw, wid0, _wb20)
    for _ in range(BROW20_EASE):
        _Pb20 = _Pb20 + 0.5 * _wbw[:, None] * (wavg(_Pb20) - _Pb20)
    _wr20 = (main & head_sel) * (1 - ss(0.018, 0.034, np.abs(G[:, 2] - cz))) * ss(_ey20 - 0.045, _ey20 - 0.025, G[:, 1]) * (1 - ss(_ey20 + 0.004, _ey20 + 0.020, G[:, 1])) * (G[:, 0] > front_x - 0.06)
    _wrw = np.zeros(len(_Pb20)); np.maximum.at(_wrw, wid0, _wr20)        # and the creases at the nose's root, between the eyes' inner corners
    for _ in range(NOSE_ROOT20_EASE):
        _Pb20 = _Pb20 + 0.5 * _wrw[:, None] * (wavg(_Pb20) - _Pb20)
    _wb20 = np.maximum(_wb20, _wr20)
    _mv20 = _wb20 > 1e-3
    G[_mv20] = _Pb20[wid0[_mv20]]
    # cheeks, jaw and chin (T-D: an oval, full cheeks, a rounded jaw and chin; his: hard planes from the nose's wings to square jaw corners, a broad flat chin)
    _lip20 = float(log['face_rows']['lips_line_y']) if False else -0.083 - FACE20_DOWN
    _az = np.abs(G[:, 2] - cz)
    _fr = (main & head_sel) * ss(front_x - 0.13, front_x - 0.09, G[:, 0])
    _mouth = np.exp(-0.5 * (((G[:, 1] - _lip20) / 0.020) ** 2 + (_az / 0.046) ** 2))
    _wc20 = _fr * ss(0.022, 0.050, _az) * ss(_lip20 - 0.085, _lip20 - 0.05, G[:, 1]) * (1 - ss(_ey20 - 0.050, _ey20 - 0.030, G[:, 1])) * np.clip(1 - 1.25 * _mouth, 0, 1)
    _Pc20 = G[first0].copy(); _wcw = np.zeros(len(_Pc20)); np.maximum.at(_wcw, wid0, _wc20)
    for _ in range(CHEEK20_EASE):
        _Pc20 = _Pc20 + 0.5 * _wcw[:, None] * (wavg(_Pc20) - _Pc20)
    _mc20 = _wc20 > 1e-3
    G[_mc20] = _Pc20[wid0[_mc20]]
    # the lips fuller (T-D: full modelled lips, level): taller about their line and a little forward; the fold under the lower lip filled to a soft dip
    _lw = _fr * np.exp(-0.5 * (((G[:, 1] - _lip20) / 0.020) ** 2 + (_az / 0.050) ** 2))
    G[:, 1] += np.sign(G[:, 1] - _lip20) * (LIPS20_TALL - 1) * np.maximum(np.abs(G[:, 1] - _lip20) - 0.006, 0) * _lw      # the edges at the parting stay where they meet
    _lww = _fr * np.exp(-0.5 * (((G[:, 1] - _lip20) / 0.024) ** 2 + (_az / 0.075) ** 2))
    G[:, 2] = cz + (G[:, 2] - cz) * (1 + (LIPS20_WIDE - 1) * _lww)          # the mouth wider (T-D: 0.32 of the face across)
    G[:, 0] += LIPS20_FORWARD * _lw
    G[:, 1] += LIPS20_CORNER_UP * _fr * np.exp(-0.5 * (((G[:, 1] - _lip20) / 0.016) ** 2 + ((_az - 0.058) / 0.016) ** 2))     # level corners (they turned down: stern)
    _wd20 = _fr * np.exp(-0.5 * (((G[:, 1] - (_lip20 - 0.038)) / 0.016) ** 2 + (_az / 0.055) ** 2)) * (1 - ss(_lip20 - 0.024, _lip20 - 0.014, G[:, 1]))
    _Pd20 = G[first0].copy(); _wdw = np.zeros(len(_Pd20)); np.maximum.at(_wdw, wid0, np.clip(1.3 * _wd20, 0, 1))
    for _ in range(DIP20_EASE):
        _Pd20 = _Pd20 + 0.5 * _wdw[:, None] * (wavg(_Pd20) - _Pd20)
    _md20 = _wd20 > 1e-3
    G[_md20] = _Pd20[wid0[_md20]]
    G[:, 0] += DIP20_FILL * _wd20
    # fuller cheeks: the skin beside the nose and the mouth comes forward and out a little
    _ck = _fr * np.exp(-0.5 * (((G[:, 1] - (_lip20 + 0.045)) / 0.045) ** 2 + ((_az - 0.085) / 0.04) ** 2))
    G[:, 0] += CHEEK20_FULL * _ck
    G[:, 2] += np.sign(G[:, 2] - cz) * 0.6 * CHEEK20_FULL * _ck
    # the chin and the jaw's front: narrower toward the bottom, so that the face ends in a round chin
    _wch = (main & head_sel) * ss(front_x - 0.24, front_x - 0.17, G[:, 0]) * np.clip((_lip20 - 0.012 - G[:, 1]) / 0.08, 0, 1) * ss(_lip20 - 0.135, _lip20 - 0.10, G[:, 1])
    # and the chin itself a little lower and forward, as a round boss under the lip's dip
    _cb = (main & head_sel) * np.exp(-0.5 * (((G[:, 1] - (_lip20 - 0.075)) / 0.03) ** 2 + (_az / 0.05) ** 2)) * ss(front_x - 0.10, front_x - 0.05, G[:, 0])
    G[:, 1] -= CHIN20_DOWN * _cb
    G[:, 0] += 0.4 * CHIN20_DOWN * _cb
    G[:, 2] = cz + (G[:, 2] - cz) * (1 - (1 - CHIN20_NARROW) * _wch)
    # the face and the neck across (MEASURED beside T-D by face_box.py: his face 0.100 of the height across against 0.112, his neck 0.67 of the face against 0.73):
    # wider under the band's rim, the neck more than the face; the band and the crown keep their size
    _rim20 = float(G[band_g, 1].min())
    _kw = 1 + (FACE20_WIDER - 1) * (1 - ss(_rim20 - 0.03, _rim20 + 0.01, G[:, 1])) + (NECK20_WIDER - FACE20_WIDER) * (1 - ss(_lip20 - 0.16, _lip20 - 0.10, G[:, 1]))
    _kw = 1 + (_kw - 1) * ss(y_n - 0.075, y_n - 0.035, G[:, 1]) * main * (np.abs(G[:, 2] - cz) < 0.30)
    G[:, 2] = cz + (G[:, 2] - cz) * _kw
    log['face_r20'] = {'face_wider': FACE20_WIDER, 'neck_wider': NECK20_WIDER, 'cheek_ease_passes': CHEEK20_EASE, 'cheek_full_m': CHEEK20_FULL, 'chin_narrow': CHIN20_NARROW, 'cheek_vertices': int(_mc20.sum()), 'lips_line_y': _lip20}
    print('eyes r20', log['eyes_r20'])
    for _mb, e_ in zip(EYE_BALLS, log['eyes']):
            e_['middle'] = G[_mb].mean(0).tolist(); e_['half_height_m'] = float(np.ptp(G[_mb, 1]) / 2); e_['half_width_m'] = float(np.ptp(G[_mb, 2]) / 2)
# ---- round 22 (the lead beside T-D: a hard mask; flat lenses in hollow sockets without lids or a brow line; a short stub of a nose, the bridge pinched, the
# nostrils wide; a wide slot of a mouth under a block of lips, deep folds beside it; a long heavy chin with a groove; small low ears half hidden.
# T-D: almond eyes under clear upper lids, an arched brow in low relief; a straight, narrow, longer nose; a small, closed, full mouth at rest; a soft round
# chin; ears plainly seen). All of it is modelled on the restored face, part by part ----
def ease22(w, passes, rate=0.5):
    _P = G[first0].copy(); _ww = np.zeros(len(_P)); np.maximum.at(_ww, wid0, np.clip(w, 0, 1))
    for _ in range(passes):
        _P = _P + rate * _ww[:, None] * (wavg(_P) - _P)
    _m = w > 1e-3
    G[_m] = _P[wid0[_m]]
if FACE22:
    _hs = main & head_sel
    _lip22 = LIP22_Y        # the lips' parting as it lies on the restored face (MEASURED on the mesh at the middle line: the upper lip's edge at -0.123, the lower lip's top at -0.127 and 8 mm behind it: an open slot; round 20 took the line 12 mm higher and worked on the upper lip)
    _fr22 = _hs * ss(front_x - 0.13, front_x - 0.09, G[:, 0])
    # the chin: shorter (the face under the lips is drawn up toward them), the groove under the lower lip filled, the jaw's front narrower: a soft round chin
    _top = _lip22 - 0.020
    _dn = np.clip(_top - G[:, 1], 0, None)
    _wc = _hs * ss(front_x - 0.30, front_x - 0.16, G[:, 0]) * (1 - ss(0.118, 0.19, _dn))
    G[:, 1] += (1 - CHIN22_SHORT) * np.minimum(_dn, 0.118) * _wc
    _az = np.abs(G[:, 2] - cz)
    _gr = _fr22 * np.exp(-0.5 * (((G[:, 1] - (_lip22 - 0.045)) / 0.014) ** 2 + (_az / 0.050) ** 2))
    G[:, 0] += GROOVE22_FILL * _gr
    _wn = _hs * ss(front_x - 0.24, front_x - 0.15, G[:, 0]) * np.clip((_lip22 - 0.005 - G[:, 1]) / 0.07, 0, 1) * ss(_lip22 - 0.150, _lip22 - 0.105, G[:, 1])
    G[:, 2] = cz + (G[:, 2] - cz) * (1 - (1 - CHIN22_NARROW) * _wn)
    ease22(_fr22 * np.exp(-0.5 * (((G[:, 1] - (_lip22 - 0.060)) / 0.030) ** 2 + (_az / 0.075) ** 2)) * (1 - ss(_lip22 - 0.030, _lip22 - 0.018, G[:, 1])) * 1.4, CHIN22_EASE)
    # the mouth: smaller across and a little higher under the nose; the block of the upper lip set back; the slot between the lips and the nicks at its
    # corners filled; the folds beside it eased away
    _az = np.abs(G[:, 2] - cz)
    _mw = _fr22 * np.exp(-0.5 * (((G[:, 1] - _lip22) / 0.026) ** 2 + (_az / 0.080) ** 2))
    G[:, 2] = cz + (G[:, 2] - cz) * (1 - (1 - MOUTH22_NARROW) * _mw)
    _az = np.abs(G[:, 2] - cz)
    G[:, 1] += MOUTH22_UP * _fr22 * np.exp(-0.5 * (((G[:, 1] - _lip22) / 0.024) ** 2 + (_az / 0.070) ** 2))
    _lipy = _lip22 + MOUTH22_UP
    # the slot: the lower lip stood under and behind the upper lip's edge with the mouth's inside open between them; it comes forward and up to meet it
    _N22 = wnormals(G[first0])[wid0]
    _N22 = _N22 / np.maximum(np.linalg.norm(_N22, axis=1, keepdims=True), 1e-12)
    _box = _fr22 * (1 - ss(0.040, 0.060, _az)) * ss(front_x + 0.016, front_x + 0.030, G[:, 0])
    _q = np.clip(_az / 0.04, 0, 1.6) ** 2
    _ys = _lipy + 0.003 + 0.001 * _q                                                  # the seam, where the two lips are to meet
    _box = _fr22 * (1 - ss(0.048, 0.066, _az)) * ss(front_x + 0.010, front_x + 0.024, G[:, 0])
    _outer = np.maximum(ss(0.10, 0.40, _N22[:, 0]), 0.0)
    _upper = _box * _outer * (G[:, 1] >= _ys - 0.0005) * (_N22[:, 1] < 0.6) * (1 - ss(_ys + 0.022, _ys + 0.034, G[:, 1]))
    _lower = _box * np.maximum(_outer, ss(0.4, 0.8, _N22[:, 1]) * ss(-0.3, 0.1, _N22[:, 0])) * (G[:, 1] < _ys - 0.0005) * ss(_ys - 0.040, _ys - 0.014, G[:, 1]) * (_N22[:, 1] > -0.6)
    _inner = _box * (np.abs(G[:, 1] - _ys) < 0.020) * (1 - np.clip(_upper + _lower, 0, 1)) * (1 - ss(-0.1, 0.3, _N22[:, 0]))   # the mouth's inside (the skin runs on behind the lips)
    log['mouth_r22'] = {'line_y': _lipy, 'inside_vertices': int((_inner > 0.5).sum()), 'lower_lip_vertices': int((_lower > 0.5).sum()), 'upper_lip_vertices': int((_upper > 0.5).sum())}
    print('mouth r22', log['mouth_r22'])
    if os.environ.get('K1_DBG22'):
        for _zc in (0.0, 0.015, 0.03, 0.04):
            _m = (_hs) & (np.abs(_az - _zc) < 0.003) & (np.abs(G[:, 1] - _lipy) < 0.03) & (G[:, 0] > front_x + 0.0)
            _o = np.argsort(-G[_m, 1])
            print('dbg22', _zc, ' '.join(sorted(set('%.3f/%.3f/%.1f/%.1f' % (a_, b_ - front_x, c_, d_) for a_, b_, c_, d_ in zip(G[_m, 1][_o], G[_m, 0][_o], _N22[_m, 0][_o], _N22[_m, 1][_o])))))
    G[:, 0] -= UPPER_LIP22_BACK * _upper * np.exp(-0.5 * ((G[:, 1] - (_ys + 0.010)) / 0.012) ** 2)
    G[:, 1] -= UPPER_LIP22_DOWN * _upper * (1 - ss(_ys, _ys + 0.010, G[:, 1]))
    G[:, 0] += (LOWER_LIP22_FORWARD + 0.004 * _q) * _lower
    G[:, 1] += (LOWER_LIP22_UP + 0.003 * np.minimum(_q, 1.3)) * _lower
    G[:, 0] -= INNER22_BACK * _inner
    _lat = np.exp(-0.5 * (_az / 0.032) ** 2) * ss(front_x + 0.024, front_x + 0.038, G[:, 0])                # both lips fuller, the lower one more (T-D: a small full mouth)
    G[:, 0] += LIPS22_FULL * _fr22 * _lat * (0.7 * np.exp(-0.5 * ((G[:, 1] - (_ys + 0.008)) / 0.0055) ** 2) + 1.0 * np.exp(-0.5 * ((G[:, 1] - (_ys - 0.009)) / 0.0065) ** 2))
    ease22(_fr22 * np.exp(-0.5 * ((G[:, 1] - _lipy) / 0.0040) ** 2) * (1 - ss(0.045, 0.070, _az)) * ss(front_x + 0.030, front_x + 0.044, G[:, 0]), SLOT22_EASE)
    ease22(_fr22 * np.exp(-0.5 * (((G[:, 1] - _lipy) / 0.020) ** 2 + ((_az - 0.062) / 0.022) ** 2)) * 1.3, FOLD22_EASE)
    # the nose: narrower at the wings, longer (the tip and the wings come down), the root between the eyes filled so that the ridge runs straight from the brow
    _az = np.abs(G[:, 2] - cz)
    _nx = ss(front_x - 0.005, front_x + 0.012, G[:, 0])
    _nw = _hs * _nx * np.exp(-0.5 * ((G[:, 1] - (-0.048)) / 0.028) ** 2) * (1 - ss(0.045, 0.075, _az))
    G[:, 2] = cz + (G[:, 2] - cz) * (1 - (1 - NOSE22_NARROW) * _nw)
    _az = np.abs(G[:, 2] - cz)
    _nd = _hs * _nx * np.exp(-0.5 * (((G[:, 1] - (-0.052)) / 0.022) ** 2 + (_az / 0.040) ** 2))
    G[:, 1] -= NOSE22_DOWN * _nd
    G[:, 0] += NOSE22_ROOT * _hs * np.exp(-0.5 * (((G[:, 1] - 0.052) / 0.024) ** 2 + (_az / 0.016) ** 2)) * ss(front_x - 0.02, front_x + 0.01, G[:, 0])
    G[:, 2] = cz + (G[:, 2] - cz) * (1 + (BRIDGE22_WIDER - 1) * _hs * ss(front_x + 0.01, front_x + 0.03, G[:, 0]) * np.exp(-0.5 * ((G[:, 1] - 0.030) / 0.030) ** 2) * (1 - ss(0.02, 0.04, _az)))
    # the eyes: the hollows filled (ball and lids come forward together), the ball a dome, a clear upper lid as a raised band over the ball with a crease
    # over it, and over that an arched brow in low relief
    log['eyes_r22'] = []
    for _mb in EYE_BALLS:
        _mid = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _by_, _bz_ = np.ptp(G[_mb, 1]) / 2, np.ptp(G[_mb, 2]) / 2
        _hy, _hz = EYE22_OPEN                                     # the opening between the lids, half its height and half its width (the ball itself is larger and lies under the lids)
        _sel = _hs | _mb
        _fx = ss(_mid[0] - 0.05, _mid[0] - 0.02, G[:, 0])
        G[:, 0] += SOCKET22_FILL * _sel * _fx * np.exp(-0.5 * (((G[:, 1] - _mid[1]) / 0.030) ** 2 + ((G[:, 2] - _mid[2]) / 0.048) ** 2))
        _u = (G[:, 2] - _mid[2]) / _hz; _v = (G[:, 1] - _mid[1]) / _hy
        G[_mb, 0] += BALL22_DOME * np.clip(1 - ((G[_mb, 2] - _mid[2]) / _bz_) ** 2 - ((G[_mb, 1] - _mid[1]) / _by_) ** 2, 0, 1) - BALL22_BACK
        _edge = LID22_EDGE * np.clip(1 - (_u / 1.25) ** 2, 0, 1)                      # the lid's lower edge over the ball, an arc
        _t = (_v - _edge) / LID22_TALL                                                # 0 at the lid's edge, 1 at the crease
        _span = (1 - ss(1.15, 1.45, np.abs(_u)))
        _lid = _hs * _fx * _span * ss(-0.12, 0.10, _t) * (1 - ss(0.55, 1.0, _t))
        G[:, 0] += LID22_PROUD * _lid
        _cr = _hs * _fx * (1 - ss(1.3, 1.7, np.abs(_u))) * np.exp(-0.5 * ((_t - 1.12) / 0.22) ** 2)
        G[:, 0] -= CREASE22_IN * _cr
        _lo = _hs * _fx * _span * np.exp(-0.5 * ((_v + 1.05) / 0.28) ** 2)             # the lower lid: a low rim
        G[:, 0] += LOWER_LID22_PROUD * _lo
        _sn = np.sign(_mid[2] - cz)
        _uo = (G[:, 2] - _mid[2]) * _sn                                               # metres toward the temple
        _by = _mid[1] + BROW22_OVER - BROW22_FALL * (np.clip(_uo, 0, None) / 0.06) ** 2 - 0.5 * BROW22_FALL * (np.clip(-_uo, 0, None) / 0.06) ** 2
        _bs = (1 - ss(0.060, 0.085, _uo)) * ss(-0.060, -0.040, _uo)
        _bw = _hs * _fx * _bs * np.exp(-0.5 * ((G[:, 1] - _by) / BROW22_HALF) ** 2)
        G[:, 0] += BROW22_PROUD * _bw
        G[:, 0] -= BROW22_UNDER * _hs * _fx * _bs * np.exp(-0.5 * ((G[:, 1] - (_by - 2.3 * BROW22_HALF)) / (0.9 * BROW22_HALF)) ** 2)
        log['eyes_r22'].append({'middle': _mid.tolist(), 'half_height_m': float(_hy), 'half_width_m': float(_hz), 'lid_vertices': int((_lid > 0.5).sum()), 'brow_vertices': int((_bw > 0.5).sum())})
    # the ears: higher (T-D: from the brow to the nose's foot), and turned outward about their front root so that they are plainly seen from the front
    _dz = G[:, 2] - cz
    _ear = _hs & (np.abs(_dz) > EAR22_ROOT) & (G[:, 1] > -0.13) & (G[:, 1] < 0.14) & (G[:, 0] < front_x - 0.12)
    if _ear.any():
        _out = np.abs(_dz) - EAR22_ROOT
        _xp = float(np.percentile(G[_ear, 0], 97))
        _d = _xp - G[:, 0]
        _a = np.radians(EAR22_TURN_DEG) * ss(0.0, 0.010, _out)
        _d2 = EAR22_DEPTH * _d
        _no = _out * np.cos(_a) + np.clip(_d2, 0, None) * np.sin(_a)
        _nd2 = _d2 * np.cos(_a) - _out * np.sin(_a) * (_d2 > 0)
        _em = float((G[_ear, 1].min() + G[_ear, 1].max()) / 2)
        _wy = ss(0.0, 0.012, _out)
        G[_ear, 2] = cz + np.sign(_dz[_ear]) * (EAR22_ROOT + _no[_ear])
        G[_ear, 0] = _xp - _nd2[_ear]
        G[_ear, 1] = (_em + EAR22_TALL * (G[_ear, 1] - _em) + EAR22_UP) * _wy[_ear] + G[_ear, 1] * (1 - _wy[_ear])
        log['ears_r22'] = {'vertices': int(_ear.sum()), 'front_root_x': _xp, 'middle_y_was': _em, 'out_most_m': float(_no[_ear].max())}
    # the band's seat (the lead: the band stands out like a hat's brim over a dark gap; T-D's sits close on the brow): the forehead and the skull under the
    # band's lower rim swell out to the band's own inner line, fading down to the brow
    _rimy = float(G[band_g, 1].min())
    _bmx, _bhx, _bhz = BAND22_OUTER
    _e = np.hypot((G[:, 0] - _bmx) / _bhx, (G[:, 2] - cz) / _bhz)
    print('band r22', band_mid_x, band_half_x, BAND_HALF)
    _eb = 1.0                                                  # the band's outer line at its lower rim, in these half widths (MEASURED on the built figure: the front at -3.523, the back at -4.069, 0.211 m each side before the head's narrowing)                     # the band's own lower rim, at its outer line
    _ws = (_hs & ~band_g) * ss(_rimy - BAND22_SEAT_REACH, _rimy - 0.004, G[:, 1]) * (1 - ss(_rimy + 0.030, _rimy + 0.050, G[:, 1]))        # the skin's rows are few here: those behind the band move too, so that the forehead's faces run out to the rim
    _e2 = np.maximum(_e, BAND22_SEAT * _eb * _ws)
    _k = np.where(_e > 1e-6, _e2 / np.maximum(_e, 1e-6), 1.0)
    log['band_seat_r22'] = {'rim_y': _rimy, 'skull_under_rim_over_band': float(np.percentile(_e[_hs & (np.abs(G[:, 1] - _rimy) < 0.01)], 90)), 'vertices_moved': int((_k > 1.001).sum()), 'band_rim_outer': _eb}
    G[:, 0] = _bmx + (G[:, 0] - _bmx) * _k
    G[:, 2] = cz + (G[:, 2] - cz) * _k
    print('face r22', log.get('eyes_r22'), log.get('ears_r22'), log['band_seat_r22'])
# round 23 (the lead: the face is a hard mask; T-D's is a full oval with a straight narrow nose, a small full closed mouth, almond eyes under clear lids):
# the face's front is laid as one smooth relief. Its ground is the face's own skin, evened across the nose, the eyes and the mouth from the skin around
# them (so no hollow, no fold and no slot of the old face is left in it); on that ground the nose, the lips, the chin and the cheeks are set as soft
# swells, and the eyes keep their own lids and brows as fine relief. The lower face is drawn in to an oval first.
if FACE23:
    _hs = main & head_sel
    _t23 = np.clip((JAW23_FROM - G[:, 1]) / (JAW23_FROM - JAW23_TO), 0, 1.15)
    _k23 = 1 - JAW23_IN * _t23 ** JAW23_POWER * ss(JAW23_NECK[0], JAW23_NECK[1], G[:, 1])
    if JAW23_WIDTHS:                                                       # the lead (round 23's note): the mass back to the lower cheeks. The head's width by height, set to T-D's own (MEASURED on its sheet by code)
        _k23 = np.interp(G[:, 1], [h_ for h_, _ in JAW23_WIDTHS], [f_ for _, f_ in JAW23_WIDTHS])
    G[:, 2] = np.where(_hs, cz + (G[:, 2] - cz) * _k23, G[:, 2])
    if NECK23_WIDER:                                                       # T-D's neck is a thick column, 0.29 m wide under a 0.29 m chin; his was 0.20 m wide in its front part (MEASURED), the head a block on a thin neck
        _k23n = 1 + NECK23_WIDER[0] * ss(NECK23_WIDER[1], NECK23_WIDER[1] + 0.05, G[:, 1]) * (1 - ss(NECK23_WIDER[2] - 0.03, NECK23_WIDER[2], G[:, 1])) * ss(-0.30, -0.22, G[:, 0] - front_x)
        G[:, 2] = np.where(_hs, cz + (G[:, 2] - cz) * _k23n, G[:, 2])
    if NECK24_LOW:                                                         # round 24 (the lead: narrow the low neck): MEASURED 0.395 m wide at -0.24 where T-D's is 0.291: the column runs on straight to the collar, the slope to the shoulders only under it
        G[:, 2] = np.where(_hs & ~ear_v, cz + (G[:, 2] - cz) * np.interp(G[:, 1], [h_ for h_, _ in NECK24_LOW], [f_ for _, f_ in NECK24_LOW]), G[:, 2])
    if NECK24_COLUMN:
        _hw24 = np.interp(G[:, 1], [h_ for h_, _ in NECK24_COLUMN][::-1], [f_ for _, f_ in NECK24_COLUMN][::-1])
        _a24 = np.abs(G[:, 2] - cz)
        _c24 = np.where(_a24 > 0.75 * _hw24, _hw24 * (0.75 + 0.25 * np.tanh((_a24 - 0.75 * _hw24) / (0.25 * _hw24))), _a24)
        G[:, 2] = np.where(_hs & ~ear_v & (G[:, 1] < -0.205) & (G[:, 1] > -0.30), cz + np.sign(G[:, 2] - cz) * _c24, G[:, 2])
    # the lower cheeks (the lead: bring the mass back to the lower cheeks): in plan the face ran back from the mouth to the jaw's corners as a wedge;
    # the skin between comes forward, so that the section there is a full round
    _lc = _hs & ~ear_v
    G[:, 0] += LOWCHEEK23[0] * _lc * np.exp(-0.5 * (((G[:, 1] - LOWCHEEK23[1]) / LOWCHEEK23[3]) ** 2 + ((np.abs(G[:, 2] - cz) - LOWCHEEK23[2]) / LOWCHEEK23[4]) ** 2)) * ss(-0.26, -0.12, G[:, 0] - front_x) * ss(-0.245, -0.205, G[:, 1])
    if ROUNDPLAN23:                                                        # the lead (round 23's note): the rounded oval, and the diagonal softened in three-quarter. MEASURED in plan: the front lay flat to 0.10 m
        _D, _xc, _ylo, _rise = ROUNDPLAN23                                 # from the middle and fell back at a corner, 0.06 m behind a round section at the sides; the side skin comes forward to an ellipse of the head's own width at each height
        _a23 = np.abs(G[:, 2] - cz)
        _yb = np.arange(-0.24, 0.08, 0.01)
        _wb = np.array([(_a23[_lc & (np.abs(G[:, 1] - _y) < 0.008)].max() if (_lc & (np.abs(G[:, 1] - _y) < 0.008)).any() else 0.16) for _y in _yb])
        _wb = np.convolve(np.pad(_wb, 2, mode='edge'), np.ones(5) / 5, mode='valid')
        _W = np.interp(G[:, 1], _yb, _wb)
        _xt = front_x + _xc - _D * (1 - np.sqrt(np.clip(1 - (_a23 / _W) ** 2, 0, 1)))
        _w = _lc * ss(-0.25, -0.17, G[:, 0] - front_x) * (1 - ss(-0.03, 0.04, G[:, 1])) * ss(-0.010, 0.030, G[:, 1] - (_ylo + _rise * (np.clip(_a23, 0, 0.16) / 0.15) ** 2)) * ss(0.05, 0.09, _a23)
        G[:, 0] += _w * np.clip(_xt - G[:, 0], 0, None)
    _f23 = _hs & ~ear_v & (G[:, 0] - front_x > -0.14)
    _i23 = np.nonzero(_f23)[0]
    Y_, S_, X_ = G[_i23, 1].copy(), G[_i23, 2] - cz, G[_i23, 0] - front_x
    A_ = np.abs(S_)
    _ey, _ea = float(np.mean([e_['middle'][1] for e_ in log['eyes_r22']])), float(np.mean([abs(e_['middle'][2] - cz) for e_ in log['eyes_r22']]))

    def _kreg(Yq, Sq, Ys, Ss, Vs, sig):
        Ys2, Ss2, Vs2 = np.concatenate([Ys, Ys]), np.concatenate([Ss, -Ss]), np.concatenate([Vs, Vs])     # both sides alike
        W_ = np.exp(-0.5 * ((Yq[:, None] - Ys2[None]) ** 2 + (Sq[:, None] - Ss2[None]) ** 2) / sig ** 2)
        return (W_ @ Vs2) / np.maximum(W_.sum(1), 1e-12)

    def _g(dy, sy, da, sa):
        return np.exp(-0.5 * ((dy / sy) ** 2 + (da / sa) ** 2))

    _K0 = _kreg(Y_, S_, Y_, S_, X_, 0.016)
    _deep = X_ < _K0 - 0.012                                               # the mouth's pocket, the sockets' backs, the nostrils' insides
    _zone = ((A_ < 0.050) & (Y_ > -0.090) & (Y_ < 0.090)) | (np.hypot((Y_ - _ey) / 0.045, (A_ - _ea) / 0.062) < 1) | ((A_ < 0.075) & (Y_ > -0.165) & (Y_ < -0.075))
    _src = ~_deep & ~_zone
    _yr, _yt, _ym = NOSE23_ROOT_Y, NOSE23_TIP_Y, MOUTH23_Y

    def _fine(Yq, Sq):                                                     # the outer skin as it was, evened finely (what the lids and brows stand on)
        return _kreg(Yq, Sq, Y_[~_deep], S_[~_deep], X_[~_deep], 0.016)

    def _line(Aq):                                                         # the lips' line: the corners a little up
        return _ym + MOUTH23_CORNER_UP * (np.minimum(Aq, 1.07 * MOUTH23_HALF) / MOUTH23_HALF) ** 2

    _nos24 = [NOSE23_TIP_Y - 0.011, 0.0165] if NOSE24_SPREAD else [None, None]                                                  # round 24: each nostril's dimple lies where its ring closes (set below)

    def _surf(Yq, Sq):                                                     # the new face without the eyes' fine relief
        Aq = np.abs(Sq)
        B_ = _kreg(Yq, Sq, Y_[_src], S_[_src], X_[_src], GROUND23_SIGMA)  # the ground: the face without its nose, eyes and mouth
        # the nose: a straight narrow ridge from between the brows to a round tip, its wings small
        t_ = np.clip((_yr - Yq) / (_yr - _yt), 0, 1)
        h_ = (NOSE23_ROOT_H + (NOSE23_TIP_H - NOSE23_ROOT_H) * t_ ** NOSE24_RIDGE) * np.where(Yq < _yt, np.exp(-0.5 * ((_yt - Yq) / NOSE23_UNDER) ** NOSE24_UNDER), 1.0) * np.where(Yq > _yr, np.exp(-0.5 * ((Yq - _yr) / 0.016) ** 2), 1.0)
        w_ = NOSE23_HALF[0] + (NOSE23_HALF[1] - NOSE23_HALF[0]) * t_
        F_ = h_ * np.exp(-0.5 * (Aq / w_) ** NOSE23_SQUARE)
        F_ += NOSE23_BALL * _g(Yq - (_yt + 0.004), 0.014, Aq, 0.017) + NOSE23_WING * _g(Yq - (_yt + 0.002), 0.011, Aq - NOSE23_WING_AT, 0.010)
        F_ -= NOSE23_NOSTRIL * _g(Yq - (_yt - 0.012), 0.005, Aq - 0.014, 0.007) if _nos24[0] is None else NOSE24_DIMPLE[0] * _g(Yq - _nos24[0], NOSE24_DIMPLE[1], Aq - _nos24[1], NOSE24_DIMPLE[2])
        # the mouth: small, closed and full
        yp_ = _line(Aq)
        F_ += MOUTH23_MUZZLE * _g(Yq - (_ym + 0.008), 0.036, Aq, 0.055) + NOSE24_LIP[0] * _g(Yq - (_ym + NOSE24_LIP[1]), NOSE24_LIP[2], Aq, NOSE24_LIP[3])
        hu_ = LIPS23[2] * np.clip(1 - (Aq / MOUTH23_HALF) ** 2, 0, 1) ** 0.6 * (1 - LIPS23[4] * np.exp(-(Aq / 0.009) ** 2))     # the upper lip's height, with its bow
        hl_ = LIPS23[3] * np.clip(1 - (Aq / (0.90 * MOUTH23_HALF)) ** 2, 0, 1) ** 0.6
        qu_, ql_ = np.clip((Yq - yp_) / np.maximum(hu_, 1e-6), 0, 1), np.clip((yp_ - Yq) / np.maximum(hl_, 1e-6), 0, 1)
        if LIPS25:
            _Lu, _Ll = LIPS23[0] * np.minimum(hu_ / LIPS23[2], 1) ** 0.5, LIPS23[1] * np.minimum(hl_ / LIPS23[3], 1) ** 0.5      # each lip's height over the ground at its crest
            _Lu, _Ll = _Lu * np.clip(1 - (Aq / MOUTH23_HALF) ** 2, 0, 1) ** LIPS25[4], _Ll * np.clip(1 - (Aq / (0.90 * MOUTH23_HALF)) ** 2, 0, 1) ** LIPS25[4]
            _qu0, _ql0 = 0.5 ** (1 / 0.8), 0.5 ** (1 / 0.9)                                                                    # where each crest lies, of the lip's height from the parting
            _pu = np.where(qu_ >= _qu0, np.sin(np.pi * qu_ ** 0.8) ** LIPS23[5], 1 - LIPS25[2] * (1 - qu_ / _qu0) ** 2)        # from the crest to the parting the lip stays full
            _pl = np.where(ql_ >= _ql0, np.sin(np.pi * ql_ ** 0.9) ** LIPS23[5], 1 - LIPS25[3] * (1 - ql_ / _ql0) ** 2)
            _hu0, _hl0 = _Lu * (1 - LIPS25[2]), _Ll * (1 - LIPS25[3])                                                           # each lip's height at the parting
            _bot = np.minimum(_hu0, _hl0) - LIPS25[0] * np.clip(1 - (Aq / (1.07 * MOUTH23_HALF)) ** 2, 0, 1) ** 0.5             # the crease's bottom
            _t = Yq - yp_
            _roll = np.clip(1 - np.abs(_t) / LIPS25[1], 0, 1) ** 2
            F_ += np.where(_t >= 0, _Lu * _pu - (_hu0 - _bot) * _roll, _Ll * _pl - (_hl0 - _bot) * _roll)
        else:
            F_ += LIPS23[0] * np.minimum(hu_ / LIPS23[2], 1) ** 0.5 * np.sin(np.pi * qu_ ** 0.8) ** LIPS23[5] + LIPS23[1] * np.minimum(hl_ / LIPS23[3], 1) ** 0.5 * np.sin(np.pi * ql_ ** 0.9) ** LIPS23[5]
            F_ -= MOUTH23_LINE[0] * np.clip(1 - (Aq / (1.07 * MOUTH23_HALF)) ** 2, 0, 1) ** 0.5 * np.exp(-0.5 * ((Yq - yp_) / MOUTH23_LINE[1]) ** 2)
        F_ -= 0.0018 * _g(Yq - (_ym + 0.030), 0.012, Aq, 0.007) + 0.0025 * _g(Yq - (_ym + 0.004), 0.008, Aq - 1.07 * MOUTH23_HALF, 0.008) + MOUTH23_UNDER * _g(Yq - (_ym - 0.034), 0.009, Aq, 0.030)
        F_ += CHIN23[0] * _g(Yq - CHIN23[1], 0.028, Aq, JAW24[0]) + (CHEEK25[0] * _g(Yq - CHEEK23[1], 0.045, Aq - CHEEK25[1], CHEEK25[2]) * ss(0.012, 0.045, Aq) + CHEEK23[0] * _g(Yq - CHEEK23[1], 0.045, Aq - CHEEK23[2], 0.040) * (1 - ss(0.012, 0.045, Aq)) if CHEEK25 else CHEEK23[0] * _g(Yq - CHEEK23[1], 0.045, Aq - CHEEK23[2], 0.040))   # round 25: within 12 mm of the middle line the old swell stands, so the nose's line does not move
        F_ -= SOCKET23 * _g(Yq - _ey, 0.028, Aq - _ea, 0.045)
        F_ += JAW24[2] * _g(Yq - CHEEK23_LOW[1], 0.050, Aq - CHEEK23_LOW[2], 0.042)
        F_ -= JAWLINE23[0] * ss(-JAW25[0] if JAW25 else 0.0, JAW25[1] if JAW25 else JAWLINE23[3], JAWLINE23[1] + JAW24[1] * (np.clip(Aq, 0, 0.17) / 0.10) ** 2 - Yq) * ss(0.025, 0.075, Aq)   # under the jaw's line (lowest at the chin, rising toward the ears) the front falls back to the neck: the chin a round U
        if ROUND25:
            _jl25 = JAWLINE23[1] + JAW24[1] * (np.clip(Aq, 0, 0.17) / 0.10) ** 2                                               # the jaw's line: the fall-back dies out on it, so the jaw's edge and the neck stay
            F_ -= ROUND25[0] * ss(ROUND25[1], ROUND25[2], Aq) * ss(0.0, -0.07, Yq) * ss(_jl25 - 0.005, _jl25 + 0.045, Yq)
        return B_ + F_ - ROUND23 * ss(0.06, 0.18, Aq) ** 2

    # the pockets: the mouth's is laid shut along the lips' line; each nostril's is drawn to one point of the skin; the sockets' backs keep their depth
    _pm = _deep & (A_ < 0.080) & (Y_ > _ym - 0.045) & (Y_ < _ym + 0.030)
    _dw = np.zeros(len(first0), bool); _dw[wid0[_i23[_pm]]] = True          # the pocket's rim: the lips' own edges, which meet on the line
    _tw = wid0[gold['I']]
    _rw = np.zeros(len(first0), bool); _rw[_tw[_dw[_tw].any(1)].ravel()] = True
    _rim = _rw[wid0[_i23]] & ~_pm & (A_ < 0.080) & (np.abs(Y_ - _ym) < 0.03)
    _pn = _deep & ~_pm & (A_ < 0.055) & (Y_ > _yt - 0.045) & (Y_ < _yt + 0.035)      # the nostrils' insides: each opening is drawn shut to one point under its wing
    _me = (1 - ss(0.75, 1.0, np.hypot((Y_ - (_ey + EYE23_ZONE[0])) / EYE23_ZONE[1], (A_ - (_ea + 0.006)) / EYE23_ZONE[2]))) * ss(0.020, 0.032, A_)
    _rel0 = np.where(_deep, 1.0, EYE23_RELIEF * _me) * (X_ - _fine(Y_, S_))
    Ye_, Se_ = Y_.copy(), S_.copy()
    _eyes23 = []

    def _dome24(u_, v_):                                                   # the ball under the lids: metres proud, by metres along and over the eye's own line
        return EYE24_DOME[0] * np.clip(1 - (u_ / EYE24_DOME[1]) ** 2 - ((v_ - EYE24_DOME[3]) / EYE24_DOME[2]) ** 2, 0, 1) ** EYE24_DOME[4]
    if EYE23_ANALYTIC:
        # the eyes anew (the lead: almond eyes under clear lids and an arched brow, not hollow lenses): each opening's rim is drawn in to an almond, the
        # skin about it following; the lids' edge stands as a fine raised line round it, a crease over the upper lid, an arched brow over that; the ball
        # is a low dome just behind the lids. The old lids' and brows' relief is not carried over
        _rel0 = np.where(_deep, X_ - _fine(Y_, S_), 0.0)
        _a, _hu, _hl = EYE23_ALMOND
        _P0 = np.stack([X_, Y_, S_], 1)
        _lo23 = -np.ones(len(G), np.int64); _lo23[_i23] = np.arange(len(_i23))
        _tl = _lo23[gold['I']]; _tl = _tl[(_tl >= 0).all(1)]
        _tn = np.cross(_P0[_tl[:, 1]] - _P0[_tl[:, 0]], _P0[_tl[:, 2]] - _P0[_tl[:, 0]])
        _tn /= np.maximum(np.linalg.norm(_tn, axis=1, keepdims=True), 1e-12)
        _wn = np.zeros((len(first0), 3)); [np.add.at(_wn, wid0[_i23[_tl[:, _k]]], _tn) for _k in range(3)]
        _vnx = (_wn / np.maximum(np.linalg.norm(_wn, axis=1, keepdims=True), 1e-12))[wid0[_i23], 0]
        _wt = wid0[_i23[_tl]]                                                # the sockets' bags and the lids' undersides (what turns away from the front, reached from the bags along the skin): all of it goes behind the ball
        _wlow = np.zeros(len(first0), bool); _wlow[wid0[_i23[(_vnx < 0.25) & (Y_ > 0.02) & (np.hypot((Y_ - _ey) / 0.075, (A_ - _ea) / 0.085) < 1)]]] = True
        _win = np.zeros(len(first0), bool); _win[wid0[_i23[_deep & (Y_ > 0.02) & (np.hypot((Y_ - _ey) / 0.075, (A_ - _ea) / 0.085) < 1)]]] = True
        for _k in range(40):
            _hit = _win[_wt].any(1)
            _new = np.zeros(len(first0), bool); _new[_wt[_hit].ravel()] = True
            _new &= _wlow & ~_win
            if not _new.any(): break
            _win |= _new
        _under = _win[wid0[_i23]]
        for _sg in (-1, 1):
            _m = (np.sign(S_) == _sg) & (np.hypot((Y_ - _ey) / 0.075, (A_ - _ea) / 0.085) < 1)
            _dz = _m & _deep & (np.hypot((Y_ - _ey) / 0.035, (A_ - _ea) / 0.05) < 1)
            _cy, _cs = _ey + EYE23_AT[0], _sg * EYE23_AT[1]
            for _pass in range(1):
                _dy, _ds = Y_ - _cy, (S_ - _cs) * _sg
                _th, _r = np.arctan2(_dy, _ds), np.hypot(_dy, _ds)
                _nb = 48
                _bin = np.floor((_th + np.pi) / (2 * np.pi) * _nb).astype(int) % _nb
                _rm = np.full(_nb, np.nan)
                _in = _m & _under
                _sk = _m & ~_in
                for _b in range(_nb):
                    _q = _sk & (_bin == _b)
                    if _q.any(): _rm[_b] = _r[_q].min()
                _ok = ~np.isnan(_rm)
                _rm = np.interp(np.arange(_nb), np.nonzero(_ok)[0], _rm[_ok], period=_nb)
                _rm = np.median(np.stack([np.roll(_rm, -1), _rm, np.roll(_rm, 1)]), 0)
                for _k in range(3): _rm = (np.roll(_rm, -1) + 2 * _rm + np.roll(_rm, 1)) / 4
                _tc = (np.arange(_nb) + 0.5) / _nb * 2 * np.pi - np.pi
                if _pass < 0:                                                # the eye's middle: the middle of its own rim
                    _py, _ps = _cy + _rm * np.sin(_tc), _cs + _sg * _rm * np.cos(_tc)
                    _cy, _cs = float((_py.min() + _py.max()) / 2), float((_ps.min() + _ps.max()) / 2)
            _rr = np.interp(_th, _tc, _rm, period=2 * np.pi)                 # the old rim's distance from the eye's middle, by direction
            _wi = np.zeros(len(first0), bool); _wi[wid0[_i23[_in]]] = True     # the rim's own points: the outer skin's that touch what goes behind the ball
            _wr = np.zeros(len(first0), bool); _wr[_wt[_wi[_wt].any(1)].ravel()] = True
            _rv = _sk & _wr[wid0[_i23]]
            if _rv.sum() > 12:
                _o = np.argsort(_th[_rv]); _tr, _rq = _th[_rv][_o], _r[_rv][_o]
                _rq = np.minimum(_rq, np.minimum(np.roll(_rq, 1), np.roll(_rq, -1)) * 1.6)
                _rr = np.interp(_th, _tr, _rq, period=2 * np.pi)

            def _alm(th):                                                    # the almond's rim, by direction
                t = th - np.radians(EYE23_TILT_DEG)
                c, sn = np.cos(t), np.sin(t)
                h = np.where(sn >= 0, _hu, _hl)
                k = h * c ** 2 / _a ** 2
                b = np.abs(sn)
                return np.where(k > 1e-9, (-b + np.sqrt(b ** 2 + 4 * k * h)) / np.maximum(2 * k, 1e-12), h / np.maximum(b, 1e-9))

            _R = _alm(_th)
            _ro = np.maximum(_rr, _R) + 0.030
            _rn = np.where(_r <= _rr, _r * _R / np.maximum(_rr, 1e-9), np.where(_r < _ro, _R + (_r - _rr) * (_ro - _R) / np.maximum(_ro - _rr, 1e-9), _r))
            if EYE24_DOME: _rn = np.where(_rv, _R, np.where(_sk, np.maximum(_rn, _R), _rn))   # round 24: the rim's own points lie on the almond, and no point of the outer skin falls inside it (the lower lid's edge was ragged)
            _rn = np.where(_in, 0.85 * _R * np.clip(_r / np.maximum(_rr, 1e-9), 0, 1), _rn)
            _rn = np.where(_m, _rn, _r)
            Ye_ = np.where(_m, _cy + _rn * np.sin(_th), Ye_)
            Se_ = np.where(_m, _cs + _sg * _rn * np.cos(_th), Se_)
            _d = _rn - _R                                                    # metres outside the almond's rim
            _t2 = _th - np.radians(EYE23_TILT_DEG)
            _u, _v = _rn * np.cos(_t2) / _a, _rn * np.sin(_t2)
            _lid = EYE23_LID[0] * np.where(_v > 0, EYE23_UPPER, 1.0) * np.exp(-0.5 * (np.clip(_d, 0, None) / EYE23_LID[1]) ** 2) - (EYE23_LID[0] + EYE23_BALL[0] + 0.003) * ss(0.0, 0.004, -_d)
            if EYE24_DOME:                                                   # round 24 (the lead: shape the heavy lid, a softer, calmer face; T-D's lid thickness and corner shape): the ball swells under the
                _lid = (_dome24(_rn * np.cos(_t2), _v)                       # lids as one low dome; the upper lid is that dome's upper half, its edge a little proud; the opening is a short step down onto the ball
                        + np.where(_v > 0, EYE24_EDGE[0], EYE24_EDGE[1]) * np.exp(-0.5 * (np.clip(_d, 0, None) / EYE24_EDGE[2]) ** 2) * (1 - ss(0.80, 1.15, np.abs(_u)))
                        - (EYE24_STEP + 0.004) * ss(0.0, 0.004, -_d))
            _over = _v - _hu * np.clip(1 - _u ** 2, 0, 1)                    # metres over the upper lid's edge
            _span = 1 - ss(1.05, 1.45, np.abs(_u))
            _cr = -EYE23_CREASE[0] * _span * np.exp(-0.5 * ((_over - EYE23_CREASE[1]) / EYE23_CREASE[2]) ** 2) * (_v > 0)
            _bu = np.clip(_u, -1.6, 1.9)
            _by = EYE23_BROW[1] - EYE23_BROW[2] * np.where(_bu > 0, (_bu / 1.5) ** 2, 0.6 * (_bu / 1.5) ** 2)
            _br = EYE23_BROW[0] * (1 - ss(1.5, 2.0, _u)) * ss(-1.75, -1.2, _u) * np.exp(-0.5 * ((_v - _by) / EYE23_BROW[3]) ** 2)
            _side = (np.sign(S_) == _sg) & ~_deep
            _rel0 = np.where(_side & _m, _lid + _cr, _rel0)
            _rel0 = np.where(_side, _rel0 + _br, _rel0)
            _rel0 = np.where(_in, np.minimum(_rel0, -(EYE23_BALL[0] + 0.004)), _rel0)
            if EYE24_DOME:
                _rel0 = np.where(_in, np.minimum(_rel0, -0.006), _rel0)
            _eyes23.append((_sg, _cy, _cs))
            log.setdefault('eyes_r23', []).append({'side': _sg, 'middle_y': _cy, 'middle_across': _cs, 'old_rim_m_min_max': [float(_rm.min()), float(_rm.max())], 'vertices_drawn_in': int((_m & (np.abs(_rn - _r) > 0.001)).sum()), 'behind_the_ball': int(_in.sum()), 'rim_points': int(_rv.sum())})
        print('eyes r23', log.get('eyes_r23'))
    _wf0 = ss(-0.14, -0.085, X_) * (1 - ss(0.150, 0.185, A_)) * (1 - ss(FACE23_TOP[0], FACE23_TOP[1], Y_)) * ss(-0.240, -0.212, Y_)
    _loc = -np.ones(len(G), np.int64); _loc[_i23] = np.arange(len(_i23))
    _T23 = _loc[gold['I']]; _T23 = _T23[(_T23 >= 0).all(1)]                # the triangles that lie wholly on the face's front
    _wl = wid0[_i23]
    _tol, _ton = _pm | _rim, np.zeros(len(Y_), bool)
    # the lips roll inward at their parting and the nostrils' walls turn inward: laid on one relief, that skin would lie folded over the lips and the
    # nose's foot. Whatever still faces backward there is drawn onto the lips' line (the mouth) or to the nostril's point, until nothing does
    for _it in range(FACE23_UNFOLD):
        Yn_, Sn_ = Ye_.copy(), Se_.copy()
        Sn_[_tol] = np.clip(S_[_tol], -1.05 * MOUTH23_HALF, 1.05 * MOUTH23_HALF); Yn_[_tol] = _line(np.abs(Sn_[_tol]))
        if LIPS24_EVEN:                                                    # round 24: the lips' own first row stands one even step from the parting (it lay at uneven steps, and the parting ran as a saw's edge)
            _dl = Yn_ - _line(np.abs(Sn_))
            _nl = ~_tol & ~_deep & (np.abs(Sn_) < 1.05 * MOUTH23_HALF) & (np.abs(_dl) < LIPS24_EVEN)
            Yn_ = np.where(_nl, _line(np.abs(Sn_)) + LIPS24_EVEN * np.where(_dl != 0, np.sign(_dl), np.where(Y_ >= _ym, 1.0, -1.0)), Yn_)
        for _sg in (-1, 1):
            _q = _ton & (np.sign(S_) == _sg)
            _qs = _q & ~_deep if (_q & ~_deep).any() else _q
            if _q.any(): Yn_[_q], Sn_[_q] = float(Y_[_qs].mean()), float(S_[_qs].mean())
        _rel = _rel0.copy(); _rel[_tol | _ton] = 0.0
        _wf = _wf0.copy(); _wf[_tol | _ton] = 1.0
        _Xn = _surf(Yn_, Sn_) + _rel
        _P = np.stack([X_ + _wf * (_Xn - X_), Y_ + _wf * (Yn_ - Y_), S_ + _wf * (Sn_ - S_)], 1)
        _n = np.cross(_P[_T23[:, 1]] - _P[_T23[:, 0]], _P[_T23[:, 2]] - _P[_T23[:, 0]])
        _c = _P[_T23].mean(1)
        _bad = (_n[:, 0] < -2e-8) & (np.abs(_c[:, 2]) < 0.090) & (_c[:, 1] > _ym - 0.050) & (_c[:, 1] < _yt + 0.030) & (_c[:, 0] > _surf(_c[:, 1], _c[:, 2]) - 0.006)
        if not _bad.any(): break
        _bv = np.isin(_wl, _wl[np.unique(_T23[_bad])])
        _tol |= _bv & (Y_ < _ym + 0.030) & (~_deep | _pm)
        _ton |= _bv & (Y_ >= _ym + 0.030) & ~_deep
    if NOSE24_SPREAD:
        # round 24 (the lead: round the planes under the nose): all that was drawn to each nostril's one point lay there as a pole, and long flat triangles
        # fanned from it over the nose's foot (MEASURED: edges to 36 mm). Those points and the nostril's pocket are now laid out evenly inside their own
        # outline, each at the middle of its neighbours, and stand on the face's smooth relief: a fine even skin under the nose, the nostril a soft dimple
        _uq24, _inv24 = np.unique(_wl, return_inverse=True)
        _Wt24, _nw24 = _inv24[_T23], len(_uq24)
        _Aw24 = np.zeros((_nw24, _nw24), bool)
        for _a24, _b24 in ((0, 1), (1, 2), (2, 0)):
            _Aw24[_Wt24[:, _a24], _Wt24[:, _b24]] = True; _Aw24[_Wt24[:, _b24], _Wt24[:, _a24]] = True
        _dw24 = np.zeros(_nw24, bool); _dw24[_inv24[_deep]] = True          # the nostril's pocket runs on into the head: it holds nothing of the skin, and what joined the skin to it goes (as before)
        _rg24 = _Aw24[:, _dw24].any(1) & ~_dw24                             # the skin's points that touched the pocket: each nostril's own ring, which closes to one point at the dimple's middle
        _Aw24[:, _dw24] = False
        _Uv = _ton.copy()
        for _round24 in range(NOSE24_SPREAD):
            _yw, _sw = np.zeros(_nw24), np.zeros(_nw24); _yw[_inv24] = Yn_; _sw[_inv24] = Sn_
            for _sg, _pass24 in ((-1, 0), (1, 0), (-1, 1), (1, 1)):
                _uw = np.unique(_inv24[_Uv & (np.sign(S_) == _sg)])
                if not len(_uw): continue
                if _pass24:                                                 # each ring to its own middle, the rest laid out again about it
                    _rw24 = _uw[_rg24[_uw]]
                    _left = set(_rw24.tolist())
                    while _left:                                            # ring by ring (the nostril's; and what hung from the mouth's pocket, which belongs on the lips' line)
                        _comp, _todo = [], [_left.pop()]
                        while _todo:
                            _w = _todo.pop(); _comp.append(_w)
                            for _x in np.nonzero(_Aw24[_w])[0].tolist():
                                if _x in _left: _left.discard(_x); _todo.append(_x)
                        _comp = np.array(_comp)
                        if _yw[_comp].mean() < _ym + 0.035:
                            _mv = np.isin(_inv24, _comp); _tol |= _mv; _Uv &= ~_mv
                            _sw[_comp] = np.clip(_sw[_comp], -1.05 * MOUTH23_HALF, 1.05 * MOUTH23_HALF); _yw[_comp] = _line(np.abs(_sw[_comp]))
                            Sn_ = np.where(_mv, _sw[_inv24], Sn_); Yn_ = np.where(_mv, _yw[_inv24], Yn_)
                        else:
                            _yw[_comp], _sw[_comp] = _yw[_comp].mean(), _sw[_comp].mean()
                            _nos24[0], _nos24[1] = float(_yw[_comp[0]]), float(abs(_sw[_comp[0]]))
                            if os.environ.get('K1_DBG24'): print('dbg24 ring', _sg, len(_comp), _nos24)
                    _uw = np.unique(_inv24[_Uv & (np.sign(S_) == _sg)])
                    _uw = _uw[~_rg24[_uw]]
                    if not len(_uw): continue
                _As = _Aw24[_uw].astype(float)
                _dg = _As.sum(1)
                _fx = np.ones(_nw24, bool); _fx[_uw] = False
                _L = np.diag(np.where(_dg > 0, _dg, 1.0) + 1e-4) - _As[:, _uw]            # (a trace of each point's own place: a piece that hangs from nothing fixed stays where it is)
                _yw[_uw] = np.linalg.solve(_L, np.where(_dg > 0, _As[:, _fx] @ _yw[_fx], _yw[_uw]) + 1e-4 * _yw[_uw])
                _sw[_uw] = np.linalg.solve(_L, np.where(_dg > 0, _As[:, _fx] @ _sw[_fx], _sw[_uw]) + 1e-4 * _sw[_uw])
            Yn_ = np.where(_Uv, _yw[_inv24], Yn_); Sn_ = np.where(_Uv, _sw[_inv24], Sn_)
            _rel = _rel0.copy(); _rel[_tol | _Uv] = 0.0
            _wf = _wf0.copy(); _wf[_tol | _Uv] = 1.0
            _Xn = _surf(Yn_, Sn_) + _rel
            _P = np.stack([X_ + _wf * (_Xn - X_), Y_ + _wf * (Yn_ - Y_), S_ + _wf * (Sn_ - S_)], 1)
            _n = np.cross(_P[_T23[:, 1]] - _P[_T23[:, 0]], _P[_T23[:, 2]] - _P[_T23[:, 0]])
            _c = _P[_T23].mean(1)
            _bad = (_n[:, 0] < -2e-8) & (np.abs(_c[:, 2]) < 0.090) & (_c[:, 1] > _ym + 0.030) & (_c[:, 1] < _yt + 0.030) & (_c[:, 0] > _surf(_c[:, 1], _c[:, 2]) - 0.006)
            _e24 = np.max(np.stack([np.linalg.norm(_P[_T23[:, _a24]] - _P[_T23[:, _b24]], axis=1) for _a24, _b24 in ((0, 1), (1, 2), (2, 0))]), 0)[_Uv[_T23].any(1) & ~_deep[_T23].any(1)]
            log.setdefault('nose_r24', []).append({'round': _round24, 'laid_out': int(_Uv.sum()), 'backward_under_nose': int(_bad.sum()), 'longest_edge_mm': float(1000 * _e24.max()) if len(_e24) else 0.0})
            if os.environ.get('K1_DBG24'):
                _tt = _T23[_Uv[_T23].any(1) & ~_deep[_T23].any(1)][np.argsort(-_e24)[:3]]
                for _t in _tt: print('dbg24', [(int(v), bool(_Uv[v]), bool(_pn[v]), bool(_deep[v]), round(float(Y_[v]), 3), round(float(S_[v]), 3), round(float(X_[v]), 3), '->', round(float(_P[v, 1]), 3), round(float(_P[v, 2]), 3), round(float(_P[v, 0]), 3), round(float(_wf[v]), 2)) for v in _t])
            if not _bad.any(): break
            _Uv |= np.isin(_wl, _wl[np.unique(_T23[_bad])]) & (Y_ >= _ym + 0.030) & ~_deep
        print('nose r24', log.get('nose_r24'))
        _ton = _Uv
    _ce = (np.hypot((_c[:, 1] - _ey) / 0.06, (np.abs(_c[:, 2]) - _ea) / 0.08) < 1) & (_n[:, 0] < -2e-8)
    log['eyes_r23_backward_triangles'] = [int(_ce.sum()), int((_ce & (_c[:, 0] > _surf(_c[:, 1], _c[:, 2]) - 0.003)).sum())]
    print('eyes r23 backward', log['eyes_r23_backward_triangles'])
    G[_i23, 0] = front_x + _P[:, 0]
    G[_i23, 1] = _P[:, 1]
    G[_i23, 2] = cz + _P[:, 2]
    for _mb in (EYE_BALLS if _eyes23 else []):                              # each ball: a low dome behind its almond, a thin lens
        _bm = (G[_mb].min(0) + G[_mb].max(0)) / 2
        _sg, _cy, _cs = min(_eyes23, key=lambda e_: abs(e_[2] - (_bm[2] - cz)))
        _ub, _vb = (G[_mb, 2] - _bm[2]) / (np.ptp(G[_mb, 2]) / 2), (G[_mb, 1] - _bm[1]) / (np.ptp(G[_mb, 1]) / 2)
        _fr = G[_mb, 0] > _bm[0]
        _a, _hu, _hl = EYE23_ALMOND
        _sb, _yb = _cs + 1.30 * _a * _ub, _cy + 0.5 * (_hu - _hl) + 1.9 * 0.5 * (_hu + _hl) * _vb
        _rho2 = ((_sb - _cs) / _a) ** 2 + ((_yb - _cy - 0.5 * (_hu - _hl)) / (0.5 * (_hu + _hl) * 1.25)) ** 2
        G[_mb, 0] = front_x + _surf(_yb, _sb) - EYE23_BALL[0] + EYE23_BALL[1] * np.clip(1 - _rho2, 0, 1) - np.where(_fr, 0.0, 0.015)
        if EYE24_DOME:                                                      # the ball: the same dome as the lids', the lid's thickness behind them
            _tb = np.radians(EYE23_TILT_DEG)
            _du, _dv = (_sb - _cs) * _sg, _yb - _cy
            G[_mb, 0] = front_x + _surf(_yb, _sb) + _dome24(_du * np.cos(_tb) + _dv * np.sin(_tb), -_du * np.sin(_tb) + _dv * np.cos(_tb)) - EYE24_STEP - np.where(_fr, 0.0, 0.015)
        G[_mb, 1], G[_mb, 2] = _yb, cz + _sb
    for _mb in ([] if _eyes23 else EYE_BALLS):                              # each ball goes with the skin about it, point by point
        _yb, _sb = G[_mb, 1], G[_mb, 2] - cz
        G[_mb, 0] += _surf(_yb, _sb) - _fine(_yb, _sb)
        _c = (G[_mb, 2].min() + G[_mb, 2].max()) / 2
        G[_mb, 2] = _c + BALL23_WIDER * (G[_mb, 2] - _c) + BALL23_OUT * np.sign(_c - cz)
    _line23 = _i23[_tol]
    if NOSE24_SPREAD:                                                      # what lies shut in each nostril's closed ring goes too
        _rv24 = np.zeros(len(G), bool); _rv24[_i23[_rg24[_inv24] & _ton]] = True
        gold['I'] = gold['I'][_rv24[gold['I']].sum(1) < 2]
    if NOSE24_SPREAD: gold['I'] = gold['I'][~(np.isin(gold['I'], _i23[_ton]).any(1) & np.isin(gold['I'], _i23[_deep]).any(1))]   # what joined the laid-out skin to a pocket
    _dead = np.isin(gold['I'], _i23[_tol | _ton | _deep]).all(1) & np.isin(gold['I'], _i23[_tol | (np.zeros(len(_ton), bool) if NOSE24_SPREAD else _ton)]).any(1)   # the slivers left on the lips' line and at the nostrils' points go, and the pocket's walls that hung from them
    gold['I'] = gold['I'][~_dead]
    _we = np.zeros(len(G)); _we[_i23] = np.clip(6 * _wf0 * (1 - _wf0), 0, 1) * ~(_tol | _ton)
    ease22(_we, FACE23_EDGE_EASE)                                          # where the new front meets the head's sides
    log['face_r23'] = {'vertices': int((_wf > 0.5).sum()), 'pocket_vertices': int(_deep.sum()), 'mouth_pocket': int(_pm.sum()), 'lip_edge_vertices': int(_rim.sum()), 'on_lips_line': int(_tol.sum()), 'at_nostril_points': int(_ton.sum()), 'unfold_rounds': _it + 1, 'slivers_taken_out': int(_dead.sum()), 'still_backward': int(_bad.sum()), 'ground_from': int(_src.sum()),
                       'largest_move_m': float(np.abs(_wf * (_Xn - X_))[~_deep].max()),
                       'nose_tip_before_after_m': [float(X_[(A_ < 0.01) & (np.abs(Y_ - _yt) < 0.02)].max()), float((G[_i23, 0] - front_x)[(A_ < 0.01) & (np.abs(Y_ - _yt) < 0.02)].max())]}
    print('face r23', log['face_r23'])
if os.environ.get('K1_DUMP23'):
    np.savez(os.environ['K1_DUMP23'], G=G, hs=main & head_sel, ear=ear_v, front_x=front_x, cz=cz, I=gold['I'], wid0=wid0, first0=first0, balls=np.array([m.astype(bool) if m.dtype == bool else np.isin(np.arange(len(G)), m) for m in EYE_BALLS]), face_v=face_v, **({'i23': _i23, 'deep': _deep, 'pm': _tol, 'pn': _ton, 'rim': _rim, 'dep': _K0 - X_, 'X0': X_, 'Y0': Y_, 'S0': S_, 'vnx': _vnx, 'under': _under, 'T': _tl} if FACE23 else {}))
if os.environ.get('K1_DBG20'):
    assert G.shape == G_SNAP20.shape
    _d20 = G - G_SNAP20
    for _y in np.arange(-0.40, 0.20, 0.03):
        _r = head_sel & main & (np.abs(G_SNAP20[:, 1] - _y) < 0.015)
        _f = _r & (G_SNAP20[:, 0] > front_x - 0.07)
        print('dbg20 y %.2f n %d all dx %.4f dy %.4f | front n %d dx %.4f dy %.4f | half %.3f -> %.3f' % (_y, _r.sum(), np.median(_d20[_r, 0]) if _r.any() else 0, np.median(_d20[_r, 1]) if _r.any() else 0, _f.sum(), np.median(_d20[_f, 0]) if _f.any() else 0, np.median(_d20[_f, 1]) if _f.any() else 0, np.abs(G_SNAP20[_r, 2] - cz).max() if _r.any() else 0, np.abs(G[_r, 2] - cz).max() if _r.any() else 0))
    print('dbg20 y_n', y_n, 'front_x', front_x, 'HEAD_Y', HEAD_Y, 'eyes', [e_['middle'] for e_ in log['eyes']], 'band rims y', float(G[band_g, 1].min()), float(G[band_g, 1].max()))
# the robe's top comes down to the elbows (T-D: the chest and the crossed arms are bare gold; the robe begins under them)
R_ = robe['POSITION']
robe_P_old = R_.copy()
yb_, yt_ = float(R_[:, 1].min()), float(R_[:, 1].max())
yt2 = TOP_Y - TD_ROBE_TOP_DOWN * HEIGHT
# round 11: and its hem comes down to the instep (T-D). The lowest it can go is where its front wall meets the foot's own top
low_ring = R_[:, 1] < yb_ + 0.03
foot_v = main & (G[:, 1] < yb_ - 0.02)
_wg = main * np.clip((yb_ + 0.06 - G[:, 1]) / 0.08, 0, 1)                 # the feet as they will stand once grown (section 3b, the same figures)
_wg = _wg * _wg * (3 - 2 * _wg)
_fx = float(G[main & (G[:, 1] < yb_ - 0.05) & (G[:, 1] > yb_ - 0.12), 0].mean())
Gf = G + _wg[:, None] * (np.stack([_fx + FEET_GROW[0] * (G[:, 0] - _fx), SOLE_Y + FEET_GROW[1] * (G[:, 1] - SOLE_Y), cz + FEET_GROW[2] * (G[:, 2] - cz)], 1) - G)
ft_tree = cKDTree(Gf[foot_v][:, [0, 2]])
# the leg stands inside the ring; only what stands under the ring's own line counts, so the foot's top is taken where the ring's front crosses it
front_ring = R_[low_ring][R_[low_ring][:, 0] > np.percentile(R_[low_ring][:, 0], 80)]
near_f = ft_tree.query_ball_point(front_ring[:, [0, 2]], 0.03)
foot_top_front = max([np.percentile(Gf[foot_v][n_, 1], 90) for n_ in near_f if len(n_)] + [SOLE_Y])
yb_new = max(SOLE_Y + HEM_LEAST, min(max(foot_top_front + HEM_CLEAR, SOLE_Y + HEM_TD_OVER_HEIGHT * HEIGHT), yb_))   # round 15: T-D's hem lies 0.087 of the height over the soles (it lay 0.059)
kq = (yt2 - yb_new) / (yt_ - yb_)
R_[:, 1] = yb_new + kq * (R_[:, 1] - yb_)
rim_top = trim & (G[:, 1] > (yb_ + yt_) / 2)
G[rim_top, 1] = yb_new + kq * (G[rim_top, 1] - yb_)
hem_band = trim & ~rim_top
G[hem_band, 1] += yb_new - yb_
log['hem'] = {'was_over_soles_m': float(yb_ - SOLE_Y), 'now_over_soles_m': float(yb_new - SOLE_Y), 'now_over_height': float((yb_new - SOLE_Y) / HEIGHT), 'foot_top_at_the_robes_front_m': float(foot_top_front - SOLE_Y), 'hem_band_vertices': int(hem_band.sum())}
yb_old, yb_ = yb_, yb_new
f_r, w_r = weld(R_)
robe['NORMAL'] = smooth_normals(R_, robe['I'], w_r, len(f_r))
T = np.cross(up, robe['NORMAL'])
T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
robe['TANGENT'][:, :3] = T
ytop_paint = SOLE_Y + (yt2 - SOLE_Y) / s
log['robe_top'] = {'was_y': yt_, 'now_y': yt2, 'down_over_height': TD_ROBE_TOP_DOWN}
# nothing of the body stands through the cloth, and the body just above its top edge runs into it without a ledge
ax_fit = np.polyfit(R_[:, 1], R_[:, 0], 1)


def cyl(Q):
    cx_ = np.polyval(ax_fit, Q[:, 1])
    return np.arctan2(Q[:, 2] - cz, Q[:, 0] - cx_), np.hypot(Q[:, 0] - cx_, Q[:, 2] - cz), cx_


th_r, r_r, _ = cyl(R_)
tree_r = cKDTree(np.stack([0.3 * np.cos(th_r), 0.3 * np.sin(th_r), R_[:, 1]], 1))
Pw = G[first0].copy()
body = mainw & (arm_of < 0) & (Pw[:, 1] < yt2 + 0.16) & (Pw[:, 1] > yb_ + 0.05)
th_b, r_b, cx_b = cyl(Pw[body])
_, nb_ = tree_r.query(np.stack([0.3 * np.cos(th_b), 0.3 * np.sin(th_b), np.minimum(Pw[body, 1], yt2)], 1))
lim = r_r[nb_] - 0.012 + 0.45 * np.maximum(Pw[body, 1] - yt2, 0)
r_new = np.minimum(r_b, lim)
if WAIST22_OUT:                                        # round 22 (the lead: a band like a belt under the arms at the wrap's top): where the body above the cloth's top edge is slimmer than the cloth, the edge stood off it as a shelf; the body runs out to the cloth there
    _yb22 = Pw[body, 1]
    _out22 = r_r[nb_] - WAIST22_UNDER - WAIST22_FALL * np.maximum(_yb22 - yt2, 0)
    r_new = np.where(_yb22 > yt2 - 0.03, np.maximum(r_new, _out22), r_new)
log['robe_top']['body_vertices_drawn_in'] = int((r_b > lim).sum())
Pw[body, 0] = cx_b + r_new * np.cos(th_b)
Pw[body, 2] = cz + r_new * np.sin(th_b)
G[main] = Pw[wid0][main]
# the rim lies on the cloth's new top edge
th_t, r_t, cx_t = cyl(G[rim_top])
_, nb_ = tree_r.query(np.stack([0.3 * np.cos(th_t), 0.3 * np.sin(th_t), np.minimum(G[rim_top, 1], yt2)], 1))
r_t2 = np.maximum(r_t, r_r[nb_] + 0.010)
if RIM22_INSIDE:                                       # round 22 (the lead: a pale band like a belt under the arms at the wrap's top; T-D has none, its chevrons run up under the forearms): the rim lies inside the cloth, out of sight
    r_t2 = r_r[nb_] - RIM22_INSIDE
G[rim_top, 0] = cx_t + r_t2 * np.cos(th_t)
G[rim_top, 2] = cz + r_t2 * np.sin(th_t)

# round 13: the skin of the neck's foot and the upper chest is eased (the old collar's seat stood in it as a ring round the neck and two knobs at its foot;
# T-D's collar lies lower at the front and leaves that skin in sight)
NECK_EASE_STEPS = 30
w_nk = (main & (arm_of[wid0] < 0)) * ss(-0.36, -0.31, G[:, 1]) * (1 - ss(-0.25, -0.215, G[:, 1])) * (1 - ss(0.20, 0.27, np.abs(G[:, 2] - cz)))
Pn_ = G[first0].copy()
wn_ = np.zeros(len(Pn_))
np.maximum.at(wn_, wid0, w_nk)
for _ in range(NECK_EASE_STEPS):
    Pn_ = Pn_ + 0.5 * wn_[:, None] * (wavg(Pn_) - Pn_)
mvn_ = w_nk > 1e-3
log['neck_eased'] = {'steps': NECK_EASE_STEPS, 'vertices': int(mvn_.sum()), 'largest_move_m': float(np.linalg.norm(Pn_[wid0[mvn_]] - G[mvn_], axis=1).max())}
G[mvn_] = Pn_[wid0[mvn_]]
# round 13 (T-D: an oval face whose cheeks run softly into a full neck): the jaw's lower edge is eased from ear to ear; it stood over the neck as a shelf
# with a hard level edge. The chin's own front keeps more of its form.
JAW_EASE_STEPS, JAW_EASE_FRONT = 14, 0.45
w_jw = (main & (arm_of[wid0] < 0)) * ss(-0.30, -0.255, G[:, 1]) * (1 - ss(-0.150, -0.115, G[:, 1])) * (1 - ss(0.21, 0.27, np.abs(G[:, 2] - cz)))
w_jw = w_jw * (1 - (1 - JAW_EASE_FRONT) * ss(front_x - 0.11, front_x - 0.05, G[:, 0]))
Pj_ = G[first0].copy()
wj_ = np.zeros(len(Pj_))
np.maximum.at(wj_, wid0, w_jw)
for _ in range(JAW_EASE_STEPS):
    Pj_ = Pj_ + 0.5 * wj_[:, None] * (wavg(Pj_) - Pj_)
mvj_ = w_jw > 1e-3
log['jaw_eased'] = {'steps': JAW_EASE_STEPS, 'vertices': int(mvj_.sum()), 'largest_move_m': float(np.linalg.norm(Pj_[wid0[mvj_]] - G[mvj_], axis=1).max())}
G[mvj_] = Pj_[wid0[mvj_]]
# round 16 (T-D: a smooth neck; his: knotted with lumps): the neck from under the jaw to the collar's seat is eased and filled again, step by step
if BASE_FACE:
    _Pn = G[first0].copy()
    _wn = mainw * (arm_of < 0) * ss(-0.50, -0.42, _Pn[:, 1]) * (1 - ss(-0.225, -0.185, _Pn[:, 1])) * (1 - ss(0.22, 0.30, np.abs(_Pn[:, 2] - cz)))
    _bn = _Pn.copy()
    for _ in range(NECK_SMOOTH_STEPS):
        _Pn = _Pn + 0.50 * _wn[:, None] * (wavg(_Pn) - _Pn)
        _Pn = _Pn - 0.52 * _wn[:, None] * (wavg(_Pn) - _Pn)
    _mv = (_wn[wid0] > 0) & main
    G[_mv] = _Pn[wid0][_mv]
    log['neck_r16'] = {'steps': NECK_SMOOTH_STEPS, 'vertices': int((_wn > 0).sum()), 'largest_move_m': float(np.linalg.norm(_Pn - _bn, axis=1).max())}
# ---- round 15 (T-D: shoulders and upper arms rounded and smooth; his: flat planes with hard edges): the skin there is eased toward its neighbours and
# filled out again, step by step (the form keeps its breadth; only the edges between neighbouring faces go) ----
_Ps = G[first0].copy()
_wr = mainw * ss(0.33, 0.40, np.abs(_Ps[:, 2] - cz)) * ss(-0.99, -0.92, _Ps[:, 1]) * (1 - ss(-0.46, -0.40, _Ps[:, 1]))
_before = _Ps.copy()
for _ in range(SHOULDER_ROUND_STEPS):
    _Ps = _Ps + 0.50 * _wr[:, None] * (wavg(_Ps) - _Ps)
    _Ps = _Ps - 0.52 * _wr[:, None] * (wavg(_Ps) - _Ps)
_mv = (_wr[wid0] > 0) & main
G[_mv] = _Ps[wid0][_mv]
log['shoulders_round'] = {'steps': SHOULDER_ROUND_STEPS, 'vertices': int((_wr > 0).sum()), 'largest_move_m': float(np.linalg.norm(_Ps - _before, axis=1).max())}
# ---- round 15: the head's ratios, by code, as they are taken from T-D's sheet (td_face in the round's notes): the outline row by row as seen from
# T-D's turn (his first figure stands turned about 14 degrees), the skull's edge carried straight across the ears' rows from the row above the
# ears to the row under the lobes; the features from the skin itself ----
def head_ratios(yaw_deg=14.0, top_y=0.196, chin_y=-0.199):
    cy_, sy_ = np.cos(np.radians(yaw_deg)), np.sin(np.radians(yaw_deg))
    hs = main & (arm_of[wid0] < 0) & (np.abs(G[:, 2] - cz) < 0.36) & (G[:, 1] > -0.40) & (G[:, 1] < 0.20)
    xm = float(np.median(G[hs & (G[:, 1] > -0.1), 0]))
    zp = (G[:, 2] - cz) * cy_ + (G[:, 0] - xm) * sy_
    ys_ = np.arange(-0.40, 0.19, 0.004)
    Lr = np.array([zp[hs & (np.abs(G[:, 1] - y_) < 0.004)].min() if (hs & (np.abs(G[:, 1] - y_) < 0.004)).any() else np.nan for y_ in ys_])
    Rr = np.array([zp[hs & (np.abs(G[:, 1] - y_) < 0.004)].max() if (hs & (np.abs(G[:, 1] - y_) < 0.004)).any() else np.nan for y_ in ys_])
    ev = hs & ear_v
    e_top, e_lobe = float(G[ev, 1].max()) + 0.006, float(G[ev, 1].min()) - 0.006
    def edge(arr, y_):
        if e_lobe < y_ < e_top:
            return float(np.interp(y_, [e_lobe, e_top], [np.interp(e_lobe, ys_, arr), np.interp(e_top, ys_, arr)]))
        return float(np.interp(y_, ys_, arr))
    head_h = top_y - chin_y
    y_ck = top_y - 0.545 * head_h
    w_ck = edge(Rr, y_ck) - edge(Lr, y_ck)
    w_jaw = edge(Rr, LIP_LINE_Y) - edge(Lr, LIP_LINE_Y)
    nk = (ys_ < chin_y - 0.01) & (ys_ > chin_y - 0.13)
    w_nk = float(np.nanmin((Rr - Lr)[nk]))
    w_ears = float(np.nanmax((Rr - Lr)[(ys_ > e_lobe) & (ys_ < e_top)]))
    fv = main & head_sel & ~ear_v & (G[:, 0] > front_x - 0.09)
    zb = np.arange(0.0, 0.10, 0.004)
    fv2 = main & head_sel & ~ear_v & (G[:, 0] > front_x - 0.16)
    def col_x(y_, hy, sg, f=np.max):
        m_ = fv2 & (np.abs(G[:, 1] - y_) < hy)
        xf = np.array([f(G[m_ & (np.abs(sg * (G[:, 2] - cz) - z_) < 0.004), 0]) if (m_ & (np.abs(sg * (G[:, 2] - cz) - z_) < 0.004)).any() else np.nan for z_ in zb])
        ok = ~np.isnan(xf)
        return np.interp(zb, zb[ok], xf[ok])
    mo, no = [], []
    for sg in (-1, 1):
        # the mouth: as far as the lips' own inner faces run (faces that look up or down along the lips' line)
        tm_ = wid0[gold['I']]
        fn_ = np.cross(G[tm_[:, 1]] - G[tm_[:, 0]], G[tm_[:, 2]] - G[tm_[:, 0]]); fn_ /= np.maximum(np.linalg.norm(fn_, axis=1, keepdims=True), 1e-12)
        cn_ = G[tm_].mean(1)
        lm_ = (np.abs(cn_[:, 1] - LIP_LINE_Y) < 0.012) & (cn_[:, 0] > front_x - 0.10) & (sg * (cn_[:, 2] - cz) > 0) & (sg * (cn_[:, 2] - cz) < 0.10) & (np.abs(fn_[:, 1]) > 0.70)
        mo.append(float(np.percentile(sg * (cn_[lm_, 2] - cz), 97)) if lm_.sum() > 3 else 0.0)
        # the nose: its wing ends where the front has fallen 35 mm behind the nose's ridge
        nw = []
        for y_ in (FACE_ROWS_TD[3] + 0.014, FACE_ROWS_TD[3] + 0.022):
            xw = col_x(y_, 0.005, sg)
            nw.append(next((float(zb[i_] - 0.002) for i_ in range(len(zb)) if xw[i_] < xw[0] - 0.035), float(zb[-1])))
        no.append(max(nw))
    eye_y = float(np.mean([e_['middle'][1] for e_ in log['eyes']]))
    nose_len = eye_y - FACE_ROWS_TD[3]
    # the eye's opening: the skin's own free edge round each eye
    eyes_ = []
    for e_, mb_ in zip(log['eyes'], EYE_BALLS):
        em = np.array(e_['middle'])
        xb = float(G[mb_, 0].max())
        zc_, hw_ = float((G[mb_, 2].min() + G[mb_, 2].max()) / 2), float(np.ptp(G[mb_, 2]) / 2)
        yc_ = float((G[mb_, 1].min() + G[mb_, 1].max()) / 2)
        lidv = main & ~ear_v & (G[:, 0] > xb - 0.034) & (np.abs(G[:, 2] - zc_) < 0.09) & (np.abs(G[:, 1] - yc_) < 0.06)
        col = lidv & (np.abs(G[:, 2] - zc_) < 0.35 * hw_)
        up_, lo_ = G[col & (G[:, 1] > yc_), 1], G[col & (G[:, 1] <= yc_), 1]
        if not (len(up_) and len(lo_)):
            eyes_.append(None); continue
        y_up, y_lo = float(up_.min()), float(lo_.max())
        row = lidv & (G[:, 1] > y_lo + 0.3 * (y_up - y_lo)) & (G[:, 1] < y_up - 0.3 * (y_up - y_lo))
        zi, zo = G[row & (G[:, 2] < zc_), 2], G[row & (G[:, 2] > zc_), 2]
        if not (len(zi) and len(zo)):
            eyes_.append(None); continue
        eyes_.append({'open_m': y_up - y_lo, 'wide_m': float(zo.min() - zi.max()), 'lid_rows_y': [y_lo, y_up], 'corners_z': [float(zi.max()), float(zo.min())]})
    res = {'yaw_deg': yaw_deg, 'head_h_m': head_h, 'cheek_w_m': w_ck, 'jaw_w_m': w_jaw, 'neck_w_m': w_nk, 'ears_w_m': w_ears, 'mouth_w_m': mo[0] + mo[1], 'nose_w_m': no[0] + no[1], 'nose_len_m': nose_len, 'eyes': eyes_,
           'cheek_over_head_h': w_ck / head_h, 'jaw_over_cheek': w_jaw / w_ck, 'mouth_over_cheek': (mo[0] + mo[1]) * cy_ / w_ck, 'nose_w_over_len': (no[0] + no[1]) * cy_ / nose_len, 'neck_over_cheek': w_nk / w_ck, 'ears_over_cheek': w_ears / w_ck,
           'eye_open_over_wide': [(e_['open_m'] / e_['wide_m'] if e_ else None) for e_ in eyes_], 'ear_rows_y': [e_lobe, e_top]}
    return res


if BASE_FACE:
    log['head_ratios'] = head_ratios()
    log['head_ratios_straight'] = head_ratios(0.0)
    print('head ratios', {k: (round(v, 3) if isinstance(v, float) else v) for k, v in log['head_ratios'].items() if k != 'eyes'})
    print('eyes', log['head_ratios']['eyes'])
# ---- 3e. the collar: laid on the neck's foot, the shoulders and the chest, with a V at the front (it stood off as a stiff cone) ----
fan_labs = [c for c, _, _ in fan_parts] + [b for _, b, _ in fan_parts]
gcoll = ~main & ~trim & ~np.isin(lab, fan_labs) & (cymax[lab] < beads_top - 0.15) & (cymin[lab] > beads_top - 0.75)     # the collar's gold bands (labels are from before the figure grew)
gcoll &= np.isin(np.arange(len(G)), gold['I'])
coll = [(d, d['POSITION'][:, 1] < bt - 0.25) for d in prims[2:5]] + [(gold, gcoll)]
CQ = np.concatenate([d['POSITION'][m] for d, m in coll])
xa = float((CQ[:, 0].min() + CQ[:, 0].max()) / 2)                 # the collar's own middle, front to back
y_start = bt - COLLAR_TOP_DOWN
# the skin the collar lies on: not the forearms and hands, and nothing of the head (the chin stands out over the chest and held the collar's front off it as a curtain)
tri_ok = mainw[Wt].all(1) & (Pw[Wt][:, :, 1].min(1) < y_start)
TP = Pw[Wt[tri_ok]]
rng_ = np.random.default_rng(3)
t_arm = ((arm_of[Wt[tri_ok]] >= 0) & (dgeo[Wt[tri_ok]] < ELBOW_AT + 0.03)).any(1)
t_area = 0.5 * np.linalg.norm(np.cross(TP[:, 1] - TP[:, 0], TP[:, 2] - TP[:, 0]), axis=1)
SP, s_arm = [], []
for lo_, hi_, n_ in ((0, 1e-4, 16), (1e-4, 1e-3, 120), (1e-3, 9, 1500)):       # samples by a triangle's size: the chest's are large (it stood under the cloth), and a thin sampling left holes the collar fell through
    mt = (t_area >= lo_) & (t_area < hi_)
    if mt.any():
        bw = rng_.dirichlet([1, 1, 1], size=(int(mt.sum()), n_))
        SP.append((bw[..., None] * TP[mt][:, None]).sum(2).reshape(-1, 3))
        s_arm.append(np.repeat(t_arm[mt], n_))
SP, s_arm = np.concatenate(SP), np.concatenate(s_arm)      # s_arm: samples on the forearms and hands
keep_ = SP[:, 1] < y_start + 0.005                                        # nothing of the head or the neck above the collar
SP, s_arm = SP[keep_], s_arm[keep_]
NTH, NR, DR = 72, 80, 0.01
s_th = np.arctan2(SP[:, 2] - cz, SP[:, 0] - xa)
s_ro = np.hypot(SP[:, 0] - xa, SP[:, 2] - cz)
ti = np.floor((s_th + np.pi) / (2 * np.pi) * NTH).astype(int) % NTH
ri_ = np.clip((s_ro / DR).astype(int), 0, NR - 1)
Yall = np.full((NTH, NR), -9.0)                                           # the highest skin at each place round the neck, arms and hands with it
np.maximum.at(Yall, (ti, ri_), SP[:, 1])
Yneck = np.full((NTH, NR), -9.0)                                          # the same without the forearms and hands: where the neck's own skin stands
np.maximum.at(Yneck, (ti[~s_arm], ri_[~s_arm]), SP[~s_arm, 1])
Yneck = np.maximum.accumulate(Yneck[:, ::-1], axis=1)[:, ::-1]
rho_ax = (np.arange(NR) + 0.5) * DR
# The collar is a stiff broad collar. From the neck's foot each of its lines runs straight out and down, as steep as the body
# under it lets it: it rests on the shoulders at the sides and on the chest and the fists at the front.
r0 = np.zeros(NTH)
nk_ = mainw & (arm_of < 0) & (Pw[:, 1] > y_start) & (Pw[:, 1] < y_start + 0.05)          # the neck's foot itself, just over the collar's level
nk_i = np.floor((np.arctan2(Pw[nk_, 2] - cz, Pw[nk_, 0] - xa) + np.pi) / (2 * np.pi) * NTH).astype(int) % NTH
r_neck = np.zeros(NTH)
np.maximum.at(r_neck, nk_i, np.hypot(Pw[nk_, 0] - xa, Pw[nk_, 2] - cz))
r_neck = np.max([np.roll(r_neck, k_) for k_ in (-1, 0, 1)], axis=0)
for i in range(NTH):
    below = Yneck[i] < y_start - 0.01
    r0[i] = max(rho_ax[int(np.argmax(below))] if below.any() else rho_ax[8], r_neck[i]) + COLLAR_LIFT     # outside the neck's own skin (it began inside the neck at the sides and came out of it ragged)
r0 = np.minimum(r0, np.percentile(r0, 90))                                # the chin's side has no neck to find: no further out than the neck's own ring
for _ in range(2):
    r0 = (np.roll(r0, 1) + 2 * r0 + np.roll(r0, -1)) / 4
thN = (np.arange(NTH) + 0.5) / NTH * 2 * np.pi - np.pi
lenN = COLLAR_LENGTH + COLLAR_V_DEEPER * np.clip(1 - np.abs(thN) / COLLAR_V_HALF_ANGLE, 0, 1)
s0N = COLLAR_FRONT_DOWN * np.cos(0.5 * np.pi * np.clip((np.abs(thN) - COLLAR_FRONT_FLAT) / (COLLAR_FRONT_HALF_ANGLE - COLLAR_FRONT_FLAT), 0, 1)) ** 2
Ybody = np.full((NTH, NR), -9.0)                                          # the skin without the forearms and hands: the collar lies on the chest and the shoulders, and the fists and the handles stand before it (round 10: it hung onto the fists as a triangle)
np.maximum.at(Ybody, (ti[~s_arm], ri_[~s_arm]), SP[~s_arm, 1])
Ywide = np.max([np.roll(Ybody, k_, axis=0) for k_ in (-1, 0, 1)], axis=0)    # no line cuts the skin beside it
NS, DS = 81, 0.005
s_ax = np.arange(NS) * DS
steep_ = np.tan(np.radians(COLLAR_STEEPEST))
flat_ = np.tan(np.radians(COLLAR_FLATTEST))
RHOs, Ys, yA = np.zeros((NTH, NS)), np.zeros((NTH, NS)), np.zeros(NTH)
# round 14 (T-D: the collar lies wide out over the shoulders, about three quarters of their breadth; his reached 0.68): longer toward each side
COLLAR_SIDE_LONGER = 0.025
lenN = lenN + COLLAR_SIDE_LONGER * np.sin(2 * np.pi * np.arange(NTH) / NTH) ** 2
len_fit = lenN.copy()
for i in range(NTH):
    jb = np.clip(((r0[i] + np.arange(NS) * DS) / DR).astype(int), 0, NR - 1)
    near_ = Ywide[i, jb[:7]].max()                                         # the skin at the neck's foot: the shoulder's top at the sides; under the chin there is none (the chest stands back under it)
    yA[i] = min(y_start, max(near_ + COLLAR_LIFT, y_start - COLLAR_START_SINK)) if near_ > y_start - 0.15 else y_start
for _ in range(4):
    yA = np.minimum(y_start, (np.roll(yA, 1) + 2 * yA + np.roll(yA, -1)) / 4)
for i in range(NTH):
    # a stiff cloth held at the neck's foot and resting on what stands under it: the upper hull of the skin along the line
    # (a straight line touched the shoulder at one place only and stood off it as a wing beyond)
    rk = r0[i] + np.arange(NS) * DS
    jb = np.clip((rk / DR).astype(int), 0, NR - 1)
    sk = np.where((rk - r0[i] > 0.03) & (rk - r0[i] < lenN[i] + s0N[i]), Ywide[i, jb] + COLLAR_LIFT, -9.0)
    st_ = np.tan(np.radians(COLLAR_STEEPEST + COLLAR_STEEPER_BEHIND * np.clip((abs(thN[i]) - 1.0) / 0.6, 0, 1)))    # over the shoulders' edge and the back it may fall steeper than at the front
    pk = np.maximum(sk, yA[i] - st_ * (rk - r0[i]))
    pk[0] = yA[i]
    hull = [0]
    for k_ in range(1, NS):
        while len(hull) >= 2 and (pk[hull[-1]] - pk[hull[-2]]) * (rk[k_] - rk[hull[-2]]) <= (pk[k_] - pk[hull[-2]]) * (rk[hull[-1]] - rk[hull[-2]]):
            hull.pop()
        hull.append(k_)
    fk = np.minimum(np.interp(rk, rk[hull], pk[hull]), yA[i] - flat_ * (rk - r0[i]))
    cum = np.concatenate([[0], np.cumsum(np.hypot(np.diff(rk), np.diff(fk)))])
    on_body = np.nonzero(Ywide[i] > y_start - 0.45)[0]                      # where the body's own outline ends that way: the collar ends a finger past it
    r_edge = (on_body.max() + 1) * DR + 0.015 if len(on_body) else r0[i] + 0.05   # (behind, it ran 0.25 m on past the back and stood off it as a flap)
    len_fit[i] = min(lenN[i], max(float(np.interp(r_edge, rk, cum)) - s0N[i], 0.05))
    RHOs[i], Ys[i] = np.interp(s_ax, cum, rk), np.interp(s_ax, cum, fk)
for _ in range(COLLAR_EVEN_STEPS):                                       # round 12: the bands run as even rings (they waved where the chest meets the shoulders)
    RHOs = (np.roll(RHOs, 1, axis=0) + 2 * RHOs + np.roll(RHOs, -1, axis=0)) / 4
    Ys = (np.roll(Ys, 1, axis=0) + 2 * Ys + np.roll(Ys, -1, axis=0)) / 4
dRs, dYs = np.gradient(RHOs, DS, axis=1), np.gradient(Ys, DS, axis=1)
c_th = np.arctan2(CQ[:, 2] - cz, CQ[:, 0] - xa)
c_ro = np.hypot(CQ[:, 0] - xa, CQ[:, 2] - cz)
NB = 90                                                                   # the collar's own inner and outer edge by direction (fine steps: its front changes fast, and coarse steps pinched it to points there)
cb = np.floor((c_th + np.pi) / (2 * np.pi) * NB).astype(int) % NB
rin, rout, yin, yout = np.full(NB, 9.0), np.zeros(NB), np.zeros(NB), np.zeros(NB)
for b in range(NB):
    mb = (cb == b) | (cb == (b - 1) % NB) | (cb == (b + 1) % NB)
    it_, ib_ = int(CQ[mb, 1].argmax()), int(CQ[mb, 1].argmin())           # its top and its lower edge (it is a steep shell: its height tells them apart, its radius hardly does)
    rin[b], rout[b] = c_ro[mb][it_], c_ro[mb][ib_]
    yin[b], yout[b] = CQ[mb][it_, 1], CQ[mb][ib_, 1]
fb = (c_th + np.pi) / (2 * np.pi) * NB - 0.5
b0 = np.floor(fb).astype(int)
fr = fb - b0


def circ(v):
    return v[b0 % NB] * (1 - fr) + v[(b0 + 1) % NB] * fr


c_rin, c_rout, c_yin, c_yout = circ(rin), circ(rout), circ(yin), circ(yout)
gl = np.hypot(c_rout - c_rin, c_yout - c_yin)
tau = np.clip(((c_ro - c_rin) * (c_rout - c_rin) + (CQ[:, 1] - c_yin) * (c_yout - c_yin)) / gl ** 2, 0, 1)      # how far down the collar's own slope a vertex lies
off = ((c_ro - c_rin) * -(c_yout - c_yin) + (CQ[:, 1] - c_yin) * (c_rout - c_rin)) / gl      # how far a vertex stands above the cone's own line
off = np.clip(off - np.percentile(off, 2), 0, 0.03)
vee = np.clip(1 - np.abs(c_th) / COLLAR_V_HALF_ANGLE, 0, 1)
ft = (c_th + np.pi) / (2 * np.pi) * NTH - 0.5
i0 = np.floor(ft).astype(int)
f1 = ft - i0
for _ in range(3):
    len_fit = np.minimum(len_fit, (np.roll(len_fit, 1) + 2 * len_fit + np.roll(len_fit, -1)) / 4 + 0.01)
length = len_fit[i0 % NTH] * (1 - f1) + len_fit[(i0 + 1) % NTH] * f1
# round 13: each band's edges are found by direction and set at T-D's shares of the collar's length
pid_ = np.concatenate([np.full(int(m.sum()), k_) for k_, (d, m) in enumerate(coll)])
edges_ = np.full((NB, 8), np.nan)
RIM_ = 0.032                                                             # of its length: each stone's edge lies this far under the gold beside it (the gold's own edges, measured)
for b in range(NB):
    mb = (cb == b) | (cb == (b - 1) % NB) | (cb == (b + 1) % NB)
    t1_, t0_, t2_ = tau[mb & (pid_ == 1)], tau[mb & (pid_ == 0)], tau[mb & (pid_ == 2)]
    if len(t1_) < 2 or len(t0_) < 2:
        continue
    ta_, tb_ = t2_[t2_ < np.median(t1_)], t2_[t2_ > np.median(t0_)]
    if len(ta_) < 2 or len(tb_) < 2:
        continue
    edges_[b] = [ta_.min() + RIM_, ta_.max() - RIM_, t1_.min() + RIM_, t1_.max() - RIM_, t0_.min() + RIM_, t0_.max() - RIM_, tb_.min() + RIM_, tb_.max() - RIM_]
okb_ = ~np.isnan(edges_[:, 0])
for j_ in range(8):
    edges_[:, j_] = np.interp(np.arange(NB), np.concatenate([np.nonzero(okb_)[0] - NB, np.nonzero(okb_)[0], np.nonzero(okb_)[0] + NB]), np.tile(edges_[okb_, j_], 3))
for _ in range(3):
    edges_ = (np.roll(edges_, 1, axis=0) + 2 * edges_ + np.roll(edges_, -1, axis=0)) / 4
edges_ = np.maximum.accumulate(np.concatenate([np.zeros((NB, 1)), edges_, np.ones((NB, 1))], 1) + 1e-4 * np.arange(10)[None], axis=1)
e_v = edges_[b0 % NB] * (1 - fr)[:, None] + edges_[(b0 + 1) % NB] * fr[:, None]
td_e = np.array((0.0,) + COLLAR_BANDS_TD + (1.0,))
seg_ = np.clip((tau[:, None] >= e_v[:, 1:-1]).sum(1), 0, 8)
ar_ = np.arange(len(tau))
tau_td = td_e[seg_] + (tau - e_v[ar_, seg_]) / np.maximum(e_v[ar_, seg_ + 1] - e_v[ar_, seg_], 1e-6) * (td_e[seg_ + 1] - td_e[seg_])
# round 14 (ripples by the neck): seen along the shoulder's ridge the bands stood apart as slits. Each stone band runs on under the gold rim either side
# of it (the gold stands over the stones), so no slit is left between a stone's edge and a rim's
_stone_v = np.arange(len(tau)) < len(tau) - int(coll[3][1].sum())
_in_st = _stone_v & (seg_ % 2 == 1)
_fst = (tau_td - td_e[seg_]) / np.maximum(td_e[seg_ + 1] - td_e[seg_], 1e-6)
_glo, _ghi = td_e[seg_] - td_e[np.maximum(seg_ - 1, 0)], td_e[np.minimum(seg_ + 2, 9)] - td_e[seg_ + 1]
STONE_UNDER_RIM = 0.0          # (0.45 was tried: the stones' coarse triangles then stood through the rims as ragged teeth over the shoulders)
tau_td = np.where(_in_st, td_e[seg_] - STONE_UNDER_RIM * _glo + _fst * (td_e[seg_ + 1] - td_e[seg_] + STONE_UNDER_RIM * (_glo + _ghi)), tau_td)
log['collar_bands'] = {'his_edges_front': [float(x_) for x_ in edges_[NB // 2]], 'his_edges_side': [float(x_) for x_ in edges_[NB * 3 // 4]], 'td_edges': [float(x_) for x_ in td_e], 'directions_found': int(okb_.sum())}
s0v = COLLAR_FRONT_DOWN * np.cos(0.5 * np.pi * np.clip((np.abs(c_th) - COLLAR_FRONT_FLAT) / (COLLAR_FRONT_HALF_ANGLE - COLLAR_FRONT_FLAT), 0, 1)) ** 2
sq = np.clip((s0v + tau_td * length) / DS, 0, NS - 1.001)
k0 = np.floor(sq).astype(int)
fs = sq - k0


def along(v):
    return ((v[i0 % NTH, k0] * (1 - fs) + v[i0 % NTH, k0 + 1] * fs) * (1 - f1) + (v[(i0 + 1) % NTH, k0] * (1 - fs) + v[(i0 + 1) % NTH, k0 + 1] * fs) * f1)


t_r, t_y = along(dRs), along(dYs)
t_n = np.maximum(np.hypot(t_r, t_y), 1e-9)
# round 12 (T-D: stones set in gold, each band's edge raised): the gold between the bands stands proud of the stones (they lay at one height and cut one
# another in a toothed line: the bands' edges read as knitted cloth)
n_cg_ = int(coll[3][1].sum())
is_g_ = np.zeros(len(CQ))
is_g_[len(CQ) - n_cg_:] = 1.0
# round 14 (ripples by the neck): the gold kept 22% of its old relief and the stones 10%; by the neck, where the old collar stood 30 mm off its own
# line, the gold rims then stood 5 mm clear of the stones as flaps with a dark slit under each. The gold stands 2 to 3 mm over the stones everywhere.
rel_ = (COLLAR_STONE_RELIEF * off + np.minimum((COLLAR_RELIEF - COLLAR_STONE_RELIEF) * off, 0.0010)) * is_g_ + COLLAR_GOLD_PROUD * is_g_ + (COLLAR_STONE_RELIEF * off) * (1 - is_g_)
rel_ = rel_ * (1 - COLLAR_SHOULDER_FLAT17 * ss(0.85, 1.30, np.abs(np.arctan2(np.sin(c_th), np.cos(c_th)))))   # round 17: over the shoulders' tops the raised rims stood off as torn flaps; there the collar lies flat
new_ro = along(RHOs) + rel_ * -t_y / t_n
new_y = along(Ys) + rel_ * t_r / t_n
log['collar_gold_proud'] = {'gold_vertices': n_cg_, 'proud_m': COLLAR_GOLD_PROUD, 'stone_relief': COLLAR_STONE_RELIEF}
CQ2 = np.stack([xa + new_ro * np.cos(c_th), new_y, cz + new_ro * np.sin(c_th)], 1)
at = 0
for d, m in coll:
    n_ = int(m.sum())
    d['POSITION'][m] = CQ2[at:at + n_]
    at += n_
    f_c, w_c = weld(d['POSITION'])
    Nc = smooth_normals(d['POSITION'], d['I'], w_c, len(f_c))
    d['NORMAL'][m] = Nc[m]
    tc = d['TANGENT'][m, :3] - (d['TANGENT'][m, :3] * Nc[m]).sum(1, keepdims=True) * Nc[m]
    d['TANGENT'][m, :3] = tc / np.maximum(np.linalg.norm(tc, axis=1, keepdims=True), 1e-9)
# round 11: no skin stands through the collar (at the neck's foot on his left a ridge of the skin came through it as a row of dark points)
_cP = np.concatenate([d['POSITION'][m] for d, m in coll[:3]]).astype(np.float64)
_cN = np.concatenate([d['NORMAL'][m] for d, m in coll[:3]]).astype(np.float64)
_dd, _ii = cKDTree(_cP).query(G.astype(np.float64), k=1)
_sd = ((G - _cP[_ii]) * _cN[_ii]).sum(1)
# round 13: only the skin that lies under the collar (the chest's skin just past its lower edge was drawn in with it and stood as dents under the edge)
_th2 = np.arctan2(CQ2[:, 2] - cz, CQ2[:, 0] - xa)
_b2 = np.floor((_th2 + np.pi) / (2 * np.pi) * NB).astype(int) % NB
_ro2 = np.hypot(CQ2[:, 0] - xa, CQ2[:, 2] - cz)
_rout2, _yout2 = np.zeros(NB), np.full(NB, 9.0)
np.maximum.at(_rout2, _b2, _ro2)
np.minimum.at(_yout2, _b2, CQ2[:, 1])
_rin2, _yin2 = np.full(NB, 9.0), np.full(NB, -9.0)
np.minimum.at(_rin2, _b2, _ro2)
np.maximum.at(_yin2, _b2, CQ2[:, 1])
_gb = np.floor((np.arctan2(G[:, 2] - cz, G[:, 0] - xa) + np.pi) / (2 * np.pi) * NB).astype(int) % NB
_under = (G[:, 1] > _yout2[_gb] + 0.004) & (np.hypot(G[:, 0] - xa, G[:, 2] - cz) < _rout2[_gb] - 0.004)
_above = (G[:, 1] > _yin2[_gb] - 0.02) & (np.hypot(G[:, 0] - xa, G[:, 2] - cz) < _rin2[_gb] + 0.002)       # the skin in sight inside the collar's top edge
_above |= G[:, 1] > _yin2[_gb] + 0.002                       # round 13: nor the skin that stands higher than the collar's top edge (drawn under, it stood as teeth along that edge at the sides)
_under &= ~_above
tuck = main & (arm_of[wid0] < 0) & (_dd < 0.050) & (_sd > -COLLAR_TUCK) & (_sd < 0.05) & _under
G[tuck] -= ((_sd[tuck] + COLLAR_TUCK)[:, None] * _cN[_ii[tuck]]).astype(G.dtype)
# round 13: and the skin beside what was drawn in is eased down to it (the shoulders' ridges beside the neck stood on above the collar's top edge as two knobs)
w_nk2 = (main & (arm_of[wid0] < 0)) * ss(-0.50, -0.42, G[:, 1]) * (1 - ss(-0.25, -0.215, G[:, 1])) * (1 - ss(0.26, 0.34, np.abs(G[:, 2] - cz))) * ~tuck * ~_under                                           # (what lies under the collar stays where it lies)
Pn_ = G[first0].copy()
wn_ = np.zeros(len(Pn_))
np.maximum.at(wn_, wid0, w_nk2)
np.minimum.at(wn_, wid0, np.where(tuck | _under, 0.0, 1.0))
for _ in range(NECK_EASE_STEPS):
    Pn_ = Pn_ + 0.5 * wn_[:, None] * (wavg(Pn_) - Pn_)
mvn_ = (w_nk2 > 1e-3) & (wn_[wid0] > 0)
G[mvn_] = Pn_[wid0[mvn_]]
_dd2, _ii2 = cKDTree(_cP).query(G.astype(np.float64), k=1)                # and none of the eased skin stands through the collar
_sd2 = ((G - _cP[_ii2]) * _cN[_ii2]).sum(1)
_under2 = (G[:, 1] > _yout2[_gb] + 0.004) & (np.hypot(G[:, 0] - xa, G[:, 2] - cz) < _rout2[_gb] - 0.004) & ~((G[:, 1] > _yin2[_gb] - 0.02) & (np.hypot(G[:, 0] - xa, G[:, 2] - cz) < _rin2[_gb] + 0.002)) & ~(G[:, 1] > _yin2[_gb] + 0.002)
tuck2 = main & (arm_of[wid0] < 0) & (_dd2 < 0.050) & (_sd2 > -COLLAR_TUCK) & (_sd2 < 0.05) & _under2 & ~tuck
G[tuck2] -= ((_sd2[tuck2] + COLLAR_TUCK)[:, None] * _cN[_ii2[tuck2]]).astype(G.dtype)
# round 13: and where the skin still stands over the collar (the neck's foot at the sides, thicker now, covered the collar's upper bands as ragged
# patches), the collar is raised onto it: each of its vertices clears the skin beside it
COLLAR_CLEAR = 0.006
_skin = main & (arm_of[wid0] < 0) & (G[:, 1] > -0.75) & (G[:, 1] < -0.15)
_sk = G[_skin].astype(np.float64)
_tsk = cKDTree(_sk)
_all_cp = np.concatenate([d['POSITION'][m] for d, m in coll]).astype(np.float64)
_all_cn = np.concatenate([d['NORMAL'][m] for d, m in coll]).astype(np.float64)
_all_cn /= np.maximum(np.linalg.norm(_all_cn, axis=1, keepdims=True), 1e-9)
# round 14: the collar rises along one evened line, up and outward (each vertex rose along its own normal: a band's upper face went up, its underside and
# its side walls did not, and the bands stood as slats with slits between them along the shoulder's ridge)
_ref = np.stack([0.6 * (_all_cp[:, 0] - xa), np.full(len(_all_cp), 1.0) * np.hypot(_all_cp[:, 0] - xa, _all_cp[:, 2] - cz), 0.6 * (_all_cp[:, 2] - cz)], 1)
_all_cn = np.where(((_all_cn * _ref).sum(1) < 0)[:, None], -_all_cn, _all_cn)
_nb0 = cKDTree(_all_cp).query(_all_cp, k=64, distance_upper_bound=0.050)[1]
_ok0 = _nb0 < len(_all_cp)
for _ in range(4):
    _all_cn = (np.where(_ok0[..., None], _all_cn[np.where(_ok0, _nb0, 0)], 0.0)).sum(1)
    _all_cn /= np.maximum(np.linalg.norm(_all_cn, axis=1, keepdims=True), 1e-9)
_dq, _iq = _tsk.query(_all_cp, k=8, distance_upper_bound=0.045)
_ok = np.isfinite(_dq)
_rel = _sk[np.where(_ok, _iq, 0)] - _all_cp[:, None, :]
_hn = (_rel * _all_cn[:, None, :]).sum(2)
_lat = np.linalg.norm(_rel - _hn[..., None] * _all_cn[:, None, :], axis=2)
_hn = np.where(_ok & (_lat < 0.020), _hn, -9.0).max(1)
# round 14 (ripples by the neck): the rise was taken vertex by vertex and capped, and the collar's bands stood over one another as shingles where the
# neck's foot came through. Each vertex takes the largest rise within reach, and that field is evened wide: one smooth sheet over the skin.
_lift = np.clip(_hn + COLLAR_CLEAR, 0, 0.045)
_tc = cKDTree(_all_cp)
_nb = _tc.query(_all_cp, k=48, distance_upper_bound=0.040)[1]
_okn = _nb < len(_all_cp)
_lift = np.where(_okn, _lift[np.where(_okn, _nb, 0)], 0.0).max(1)
_nb = _tc.query(_all_cp, k=64, distance_upper_bound=0.050)[1]
_okn = _nb < len(_all_cp)
for _ in range(8):
    _lift = np.where(_okn, _lift[np.where(_okn, _nb, 0)], 0.0).sum(1) / np.maximum(_okn.sum(1), 1)
_at = 0
for d, m in coll:
    k_ = int(m.sum())
    d['POSITION'][m] = (d['POSITION'][m] + (_lift[_at:_at + k_, None] * _all_cn[_at:_at + k_])).astype(d['POSITION'].dtype)
    _at += k_
log['collar_raised'] = {'vertices': int((_lift > 1e-4).sum()), 'of': int(len(_lift)), 'largest_m': float(_lift.max()), 'clear_m': COLLAR_CLEAR}
log['collar_tuck'] = {'skin_vertices_set_under_the_collar': int(tuck.sum()), 'deepest_m': float((_sd[tuck] + COLLAR_TUCK).max()) if tuck.any() else 0.0}
log['collar'] = {'length_by_direction_front_side_back': [float(len_fit[i_]) for i_ in (NTH // 2, NTH * 3 // 4, 0)], 'vertices': int(len(CQ)), 'gold_vertices': int(gcoll.sum()), 'length_m': COLLAR_LENGTH, 'v_deeper_m': COLLAR_V_DEEPER, 'lowest_y': float(new_y.min()), 'half_width_m': float(np.abs(CQ2[:, 2] - cz).max()),
                 'front_tip_down_over_height': float((TOP_Y - new_y.min()) / HEIGHT),
                 'slope_deg_front_side_back': [float(np.degrees(np.arctan2(Ys[i_, 0] - Ys[i_, 30], RHOs[i_, 30] - RHOs[i_, 0]))) for i_ in (NTH // 2, NTH * 3 // 4, 0)],
                 'inner_radius_front_side_back': [float(r0[i_]) for i_ in (NTH // 2, NTH * 3 // 4, 0)], 'inner_y_front_side_back': [float(yA[i_]) for i_ in (NTH // 2, NTH * 3 // 4, 0)]}
bare_lo, bare_hi = yt2 - 0.03, yt_ + 0.08
# how far each vertex of the torso was under the cloth and now stands bare (1: fully); its baked light was the dark under the robe
bare_w = np.where(main & (arm_of[wid0] < 0) & (G[:, 1] > bare_lo), 1 - ss(yt_ - 0.02, bare_hi, G[:, 1]), 0.0)
log['robe_top']['bared_vertices'] = int((bare_w > 0.5).sum())
# normals of the body that moved
moved = main | head_sel
_Nw18 = wnormals(G[first0])
if NORMALS25:                                          # round 25: the head's shading normals from the triangles that ship (see NORMALS25)
    _Wt25 = wid0[gold['I']]
    _Q25 = G[first0]
    _fn25 = np.cross(_Q25[_Wt25[:, 1]] - _Q25[_Wt25[:, 0]], _Q25[_Wt25[:, 2]] - _Q25[_Wt25[:, 0]])
    _N25 = np.zeros_like(_Q25)
    for _k25 in range(3):
        np.add.at(_N25, _Wt25[:, _k25], _fn25)
    _l25 = np.linalg.norm(_N25, axis=1)
    _hw25 = np.zeros(len(_Q25), bool); _hw25[wid0[head_sel & (G[:, 1] > NORMALS25[0])]] = True
    _use25 = _hw25 & (_l25 > 1e-12)
    log['normals_r25'] = {'head_points': int(_hw25.sum()), 'taken_from_shipped_triangles': int(_use25.sum()), 'triangles_then': int(len(Wt)), 'triangles_shipped': int(len(_Wt25)),
                          'turned_over_5_deg': int((np.degrees(np.arccos(np.clip((_N25[_use25] / _l25[_use25, None] * _Nw18[_use25]).sum(1), -1, 1))) > 5).sum()),
                          'turned_over_30_deg': int((np.degrees(np.arccos(np.clip((_N25[_use25] / _l25[_use25, None] * _Nw18[_use25]).sum(1), -1, 1))) > 30).sum())}
    print('normals r25', log['normals_r25'])
    _Nw18[_use25] = _N25[_use25] / _l25[_use25, None]
# round 18 (the polished gold mirrors every small wave of the skin: the face and the chest stood rippled): the moved skin's normals are evened with
# their neighbours' (the form itself stays)
_Ns18 = _Nw18.copy()
for _it18 in range(NORMAL_EVEN_PASSES18):
    _Ns18 = 0.5 * _Ns18 + 0.5 * wavg(_Ns18)
    _Ns18 /= np.maximum(np.linalg.norm(_Ns18, axis=1, keepdims=True), 1e-12)
if FACE_BASE20:                                        # round 20: the face keeps its own normals (evened, the lids, the nose's wings and the lips read as one soft swell)
    _wf20 = np.zeros(len(_Ns18)); np.maximum.at(_wf20, wid0, _w20 * (G[:, 1] > FACE_NORMALS20_ABOVE))
    _Ns18 = _Ns18 + _wf20[:, None] * (_Nw18 - _Ns18)
    _Ns18 /= np.maximum(np.linalg.norm(_Ns18, axis=1, keepdims=True), 1e-12)
gold['NORMAL'][moved] = _Ns18[wid0][moved]
log['normals_evened_r18'] = {'passes': NORMAL_EVEN_PASSES18, 'mean_turn_deg': float(np.degrees(np.arccos(np.clip((_Ns18 * _Nw18).sum(1), -1, 1)))[np.unique(wid0[moved])].mean())}
# round 14: along the closed lips' line the skin of both lips is drawn onto one line (slivers: their normals turned every way and the line drew as a row
# of bright teeth); there the normal looks straight out of the face
_ml = moved & (np.abs(G[:, 1] - LIP_LINE_Y) < 0.0040) & (np.abs(G[:, 2] - cz) < 0.075) & (G[:, 0] > front_x - 0.08)
if BASE_FACE and not LIP_LINE_NORMALS19: _ml = _ml & False      # round 19: on for the base face too (from the low camera straight ahead the lips' line drew as a dark slot with a row of bright teeth)
_nl = np.stack([np.full(_ml.sum(), 0.93), np.full(_ml.sum(), -0.12), 0.35 * (G[_ml, 2] - cz) / 0.075], 1)
gold['NORMAL'][_ml] = _nl / np.linalg.norm(_nl, axis=1, keepdims=True)
log['lip_line_normals'] = int(_ml.sum())
if FACE23 and not NORMALS25:                           # round 23: the lips' shut line looks straight out of the face (the shut pocket's slivers lie on it); round 25: not needed, the line takes its triangles' own normal
    _nl = np.stack([np.full(len(_line23), 0.93), np.full(len(_line23), -0.12), 0.35 * (G[_line23, 2] - cz) / 0.075], 1)
    gold['NORMAL'][_line23] = _nl / np.linalg.norm(_nl, axis=1, keepdims=True)
tg = np.cross(up, gold['NORMAL'][moved])
tg /= np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-9)
gold['TANGENT'][moved, :3] = tg
log['upper_body'] = {'neck_shorter_m': NECK_SHORTER, 'neck_slimmer': NECK_SLIMMER, 'shoulders_broader': SHOULDERS_BROADER, 'arms_fuller': ARMS_FULLER, 'ear_vertices': int(earm.sum()), 'jaw_rounder': JAW_ROUNDER,
                     'head_half_m': float(np.abs(G[main & (G[:, 1] > bt - 0.30) & (G[:, 1] < bt - 0.03) & (np.abs(G[:, 2] - cz) < 0.30), 2] - cz).max()),
                     'shoulders_half_m': float(np.abs(G[main & (G[:, 1] > bt - 0.75), 2] - cz).max()), 'elbows_half_m': float(np.abs(G[main & (G[:, 1] < bt - 0.75) & (G[:, 1] > bt - 1.15), 2] - cz).max())}
# ---- 3b. the feet: broader and deeper under the hem (the legs above are inside the robe) ----
hem_y = SOLE_Y + s * (ybot - SOLE_Y)
wgt = main * np.clip((hem_y + 0.06 - G[:, 1]) / 0.08, 0, 1)
wgt = wgt * wgt * (3 - 2 * wgt)
low = main & (G[:, 1] < hem_y - 0.05)
ankle = low & (G[:, 1] > hem_y - 0.12)
fx = float(G[ankle, 0].mean())
grown = np.stack([fx + FEET_GROW[0] * (G[:, 0] - fx), SOLE_Y + FEET_GROW[1] * (G[:, 1] - SOLE_Y), cz + FEET_GROW[2] * (G[:, 2] - cz)], 1)
before = [float(np.ptp(G[low, k])) for k in range(3)]
G[:] = G + wgt[:, None] * (grown - G)
log['feet'] = {'grow_x_y_z': list(FEET_GROW), 'about_x': fx, 'size_before_m': before, 'size_after_m': [float(np.ptp(G[low, k])) for k in range(3)], 'toe_x': float(G[low, 0].max()), 'heel_x': float(G[low, 0].min())}
band_top = float(SOLE_Y + s * (beads_top - SOLE_Y))
ccx = CENTRE[0] + s * (ccx - CENTRE[0])

# ---- 4. the leaves: slim, pointed leaves standing close as one bundle on the head's dome, the tips curling outward ----
# T-D (measure_td.py): the crown at its foot is 1.04 of the head across, and across its tips 1.26 of the head.
NU, NT = 16, 28
LEAF_RIB, LEAF_THICK = 0.0, 0.006                                   # metres: the rib down each leaf's middle, and the leaf's thickness at its edge (round 11: narrower leaves, a rib each, an edge with thickness)
LEAF_ROLL = 0.0050                                                 # metres: the rolled edge stands up along each leaf's rim (T-D: a bright line along every leaf's edge)
LEAF_ROUND22, LEAF22_BEHIND_H, LEAF22_SIDE_LOWER, LEAF22_BEHIND_FLARE = 0.78, 0.94, 0.10, 0.55    # round 22: the tip's roundness (1: the pointed arch); the row behind, of the front leaf's height; how much lower the front row's side leaves are; the row behind's flare, of the front row's reach
LEAF_HAMMER = 0.0                                                  # metres: each of three crossing waves of blows on a leaf
y0 = band_top - 0.035 * s
headm = main & (G[:, 1] < band_top - 0.02) & (G[:, 1] > band_top - 0.24) & (np.abs(G[:, 2] - cz) < 0.30)
head_half = float(np.abs(G[headm, 2] - cz).max())
CUP = 0.022 * s                                                    # each leaf swells out along its middle (T-D: every petal takes its own line of light)
ring_z = TD_CROWN_FOOT_OVER_HEAD * head_half - CUP                 # the ring the leaves stand on: across
ring_x = 1.10 * ring_z                                             # and front to back, a little longer, as the head is
tip_out = 1.21 * (TD_CROWN_TOP_OVER_HEAD * head_half - ring_z)     # how far the tips stand out from the ring (the tips are points: a little is lost to their sides)
ccx = band_mid_x                                                   # the crown stands on the band's own middle
for fit_ in range(4):                                              # the ring and the tips' reach are set until the crown's widths over the head's are T-D's
    ring_x = ring_z * band_half_x / BAND_HALF                          # and has the band's own shape in plan
    ax, az = ring_x, ring_z
    rows = [dict(rad=1.0, h=1.0, off=0.0), dict(rad=1.0, h=LEAF22_BEHIND_H, off=0.5)]   # round 12 (T-D holds): broad leaves that lie over one another into a closed cup, five in front and five behind them in the gaps; round 11 had: one ring of ten, every other leaf a little inside and lower, so each leaf's foot lies under its neighbours' and all ten tips stand apart     # the front row (one leaf faces forward), then the row behind it in the gaps
    leaf_P, leaf_N, leaf_uvw, leaf_I, leaf_id, leaf_mid = [], [], [], [], [], []
    rng_leaf = np.random.default_rng(17)
    nv = 0
    for ri, row in enumerate(rows):
        Hl = (TOP_Y - y0) * row['h']
        for k in range(LEAVES_PER_ROW):
            phi0 = 2 * np.pi * (k + row['off']) / LEAVES_PER_ROW
            w0 = 2 * np.pi / LEAVES_PER_ROW * (LEAF_HALF_WIDTH if ri == 0 else LEAF_HALF_WIDTH_BEHIND)          # half width at the foot, 48 degrees (T-D's front leaf); the row's leaves lie over one another
            layer = (min(k, LEAVES_PER_ROW - k) if ri == 0 else max(min(k, LEAVES_PER_ROW - k), min(k + 1, LEAVES_PER_ROW - k - 1)) + 1.2)   # a leaf of the row behind stands inside both leaves it shows between   # round 12: the front leaf lies over its two neighbours, and they over the two behind (T-D)
            layer_h = min(k, LEAVES_PER_ROW - k) if ri == 0 else 0       # the front leaf lies over its two neighbours, and they over the two behind
            Hl = (TOP_Y - y0) * row['h'] * (1 - LEAF22_SIDE_LOWER * min(layer_h, 1))        # T-D: the front leaf's tip is the highest (round 22: it stood lower than its neighbours; the middle one is the tallest, the two beside it a little lower, the outer two lower still)
            u = np.linspace(-1, 1, NU + 1)[None, :].repeat(NT + 1, 0)
            t = np.linspace(0, 1, NT + 1)[:, None].repeat(NU + 1, 1)
            prof = (1 + 0.13 * np.sin(np.pi * np.clip(t / 0.9, 0, 1)) ** 0.8 * (1 - 0.3 * t)) * (1 - np.clip((t - LEAF_STRAIGHT_TO) / (1 - LEAF_STRAIGHT_TO), 0, 1) ** LEAF_ARCH) ** LEAF_ROUND22   # straight sides, then an arch (round 22: a round tip, T-D's; it closed to a point)
            phi = phi0 + u * w0 * prof / (1 + 0.20 * t ** 1.5)         # (the ring grows as it rises, so the angle shrinks)
            flare = ((0.30 * (1 - (1 - t) ** 2.0) + 0.70 * t ** 2.6) * tip_out if ri == 0 else (0.30 * (1 - (1 - t) ** 2.0) + LEAF22_BEHIND_FLARE * t ** 2.4) * tip_out)   # round 17 (T-D): the outer row flares outward all the way up, the inner row stands upright;   # round 13 (T-D): a tulip's cup, out fast from the foot, near upright through the middle, the tips curling out #   # the leaves lean out and curve outward toward the tips (metres); the row behind a little more, so that all ten tips stand apart
            cup = CUP * (1.0 if ri == 0 else 0.5) * (1 - u ** 2) * prof + LEAF_ROLL * np.exp(-((1 - np.abs(u)) / 0.085) ** 2) * (1 - t ** 10) + LEAF_RIB * np.exp(-(u / 0.14) ** 2) * (1 - t ** 6)   # cupped, with a rolled edge and a rib down the middle
            twist = 0.012 * u * (1 if k == 2 else -1) * (1 - t) if (ri == 0 and layer_h == 2) else 0.0   # the two at the back lie one over the other
            # hammered by form (round 10): a leaf's place on the gold sheet is one small tile, so the sheet cannot carry the hammer's blows there; shallow
            # dishes are beaten into the leaf itself, about 7 cm apart and a millimetre and a half deep
            am, bm = u * w0 * prof * 0.27, t * Hl
            ph = rng_leaf.uniform(0, 2 * np.pi, 3)
            ham = LEAF_HAMMER * (np.sin(2 * np.pi * (am + 0.35 * bm) / 0.071 + ph[0]) + np.sin(2 * np.pi * (0.8 * bm - 0.5 * am) / 0.063 + ph[1]) + np.sin(2 * np.pi * (0.2 * am + bm) / 0.094 + ph[2])) * (1 - t ** 8) * np.clip(4 * (1 - np.abs(u)), 0, 1)
            droop = 0.045 * s * t ** 7                                 # the curled tip turns over a little
            for side in (0, 1):
                thick = LEAF_THICK * (1 - 0.75 * t ** 6)
                dirx, dirz = np.cos(phi), np.sin(phi)
                el = 1.0 / np.sqrt((dirx / ax) ** 2 + (dirz / az) ** 2)        # the ring's radius that way
                rad = el * (row['rad'] - LEAF_LAYER * layer * (1 - 0.6 * t)) + flare + cup + twist + ham - (thick if side else 0.0)
                X = np.stack([ccx + rad * dirx, y0 + Hl * t - droop + 0 * u, cz + rad * dirz], -1)
                idx = nv + np.arange((NT + 1) * (NU + 1)).reshape(NT + 1, NU + 1)
                a, b, c, d_ = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
                tri = np.concatenate([np.stack([a, c, b], 1), np.stack([a, d_, c], 1)]) if side == 0 else np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d_], 1)])
                leaf_P.append(X.reshape(-1, 3))
                leaf_uvw.append(np.stack([u.ravel(), t.ravel(), (prof * np.ones_like(u)).ravel()], 1))
                leaf_id.append(np.full(X.size // 3, (ri * LEAVES_PER_ROW + k) * 2 + side))
                leaf_I.append(tri)
                leaf_mid.append(np.full(len(tri), -1))
                if side == 1:                                          # the edge: the front's and the back's rims are joined, so a leaf has thickness where it is seen edge on
                    fi = idx - (NT + 1) * (NU + 1)
                    for col in (0, NU):
                        a, b, c, d_ = fi[:-1, col], fi[1:, col], idx[1:, col], idx[:-1, col]
                        leaf_I.append(np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d_], 1)]))
                        leaf_mid.append(np.concatenate([fi[:-1, NU // 2], fi[:-1, NU // 2]]))
                nv += X.size // 3
    LP = np.concatenate(leaf_P)
    LI = np.concatenate(leaf_I)
    Lmid = np.concatenate(leaf_mid)
    Luvw = np.concatenate(leaf_uvw)
    Lid = np.concatenate(leaf_id)
    lowm_, topm_ = LP[:, 1] < y0 + 0.12 * (TOP_Y - y0) + 0.06, LP[:, 1] > LP[:, 1].max() - 0.06
    foot_, tips_ = np.abs(LP[lowm_, 2] - cz).max(), np.abs(LP[topm_, 2] - cz).max()
    if fit_ < 3:
        ring_z *= TD_CROWN_FOOT_OVER_HEAD * head_half / foot_
        tip_out += 1.1 * (TD_CROWN_TOP_OVER_HEAD * head_half - tips_)
# face the triangles outward on the front faces (side 0) and inward on the backs
fn = np.cross(LP[LI[:, 1]] - LP[LI[:, 0]], LP[LI[:, 2]] - LP[LI[:, 0]])
cen = LP[LI].mean(1)
radial = np.stack([cen[:, 0] - ccx, 0 * cen[:, 0], cen[:, 2] - cz], 1)
want = np.where(Lid[LI[:, 0]] % 2 == 0, 1.0, -1.0)
flip = np.sign((fn * radial).sum(1)) != want
edge_t = Lmid >= 0                                                 # the edge strips face away from their leaf's middle line
flip[edge_t] = (fn[edge_t] * (cen[edge_t] - LP[Lmid[edge_t]])).sum(1) < 0
LI[flip] = LI[flip][:, [0, 2, 1]]
LN = np.zeros_like(LP)
fn = np.cross(LP[LI[:, 1]] - LP[LI[:, 0]], LP[LI[:, 2]] - LP[LI[:, 0]])
for k in range(3):
    np.add.at(LN, LI[:, k], fn)
LN /= np.maximum(np.linalg.norm(LN, axis=1, keepdims=True), 1e-12)
LT = np.cross(up, LN)
LT /= np.maximum(np.linalg.norm(LT, axis=1, keepdims=True), 1e-9)
LP[:, 1] += TOP_Y - LP[:, 1].max()                            # the tips' turn-over is taken back, so the highest point stands at the top
log['leaves'] = {'count': 2 * LEAVES_PER_ROW, 'triangles': int(len(LI)), 'thickness_mm': 5.0, 'height_m': float(TOP_Y - y0), 'top_y': float(LP[:, 1].max())}
log['crown_over_height'] = float((LP[:, 1].max() - band_top) / HEIGHT)
lowm, topm = LP[:, 1] < y0 + 0.12 * (TOP_Y - y0) + 0.06, LP[:, 1] > TOP_Y - 0.06
log['crown_width'] = {'head_half_m': head_half, 'foot_half_m': float(np.abs(LP[lowm, 2] - cz).max()), 'tips_half_m': float(np.abs(LP[topm, 2] - cz).max()),
                      'foot_over_head': float(np.abs(LP[lowm, 2] - cz).max() / head_half), 'tips_over_head': float(np.abs(LP[topm, 2] - cz).max() / head_half),
                      'ring_half_x_m': float(ax), 'ring_half_z_m': float(az), 'TD_foot_over_head': TD_CROWN_FOOT_OVER_HEAD, 'TD_tips_over_head': TD_CROWN_TOP_OVER_HEAD}

# ---- 4b. the added parts (discs, ...) go with the leaves: each takes the next free pair of places on the sheets ----
n_leaf_v = len(LP)
ex_src = []
for k_, (Xe, Ie, uvw_e, src_e) in enumerate(extras):
    eid = 2 * (2 * LEAVES_PER_ROW + k_)
    Ne = np.zeros_like(Xe)
    fe = np.cross(Xe[Ie[:, 1]] - Xe[Ie[:, 0]], Xe[Ie[:, 2]] - Xe[Ie[:, 0]])
    fw_, ww_ = weld(Xe, 1e-5)
    Nw_ = np.zeros((len(fw_), 3))
    for c_ in range(3):
        np.add.at(Nw_, ww_[Ie[:, c_]], fe)
    Ne = Nw_[ww_] / np.maximum(np.linalg.norm(Nw_[ww_], axis=1, keepdims=True), 1e-12)
    Te = np.cross(up, Ne)
    Te /= np.maximum(np.linalg.norm(Te, axis=1, keepdims=True), 1e-9)
    LI = np.concatenate([LI, Ie + len(LP)])
    LP, LN, LT = np.concatenate([LP, Xe]), np.concatenate([LN, Ne]), np.concatenate([LT, Te])
    Luvw, Lid = np.concatenate([Luvw, uvw_e]), np.concatenate([Lid, np.full(len(Xe), eid)])
    ex_src.append(np.concatenate([np.full((len(src_e), 1), eid), src_e], 1))
ex_src = np.concatenate(ex_src) if ex_src else np.zeros((0, 3))
log['added_parts'] = {'count': len(extras), 'triangles': int(sum(len(e_[1]) for e_ in extras))}
# ---- round 21 (the lead beside T-D: the head wide and square, the crown wider than the head, a bucket; T-D's a slim oval under a crown no wider than the
# head at its band): the head with its crown, band, ears and eyes is made narrower across, about the middle line; the change fades down the neck
# to nothing at the collar, and the discs and their shafts beside the head stay where they are. Normals go with the surface.
def head21(X, N=None):
    y_, d_ = X[:, 1], np.abs(X[:, 2] - cz)
    low_ = 1 - ss(HEAD21_FROM_Y - 0.02, HEAD21_FROM_Y + 0.02, y_)                      # under the discs' tops: only what lies near the middle line
    w_ = ss(HEAD21_NECK_Y[0], HEAD21_NECK_Y[1], y_) * (1 - low_ * ss(HEAD21_NEAR[0], HEAD21_NEAR[1], d_))
    k_ = (1 + (HEAD21_NARROW - 1) * w_) * (1 - HEAD21_JAW[0] * np.exp(-0.5 * ((y_ - HEAD21_JAW[1]) / HEAD21_JAW[2]) ** 2) * (1 - ss(HEAD21_NEAR[0], HEAD21_NEAR[1], d_)))   # and the jaw closes to the chin: a slim oval
    X[:, 2] = cz + k_ * (X[:, 2] - cz)
    if N is not None:
        N[:, 2] = N[:, 2] / k_
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


if HEAD21_NARROW != 1.0:
    for d_ in prims:
        head21(d_['POSITION'], d_['NORMAL'])
    head21(LP, LN)
    BROW_Z = [b_ * HEAD21_NARROW for b_ in BROW_Z]
log['head21'] = {'narrower_across': HEAD21_NARROW, 'from_y': HEAD21_FROM_Y, 'neck_fade_y': HEAD21_NECK_Y}
# ---- 5. normals and tangents of the gold figure stay (a uniform scale leaves them true) ----
np.savez(OUT + '/geom.npz', LP=LP, LN=LN, LT=LT, LI=LI, Luvw=Luvw, Lid=Lid, ex_src=ex_src, n_leaf_v=n_leaf_v, n_gold=len(G), crown_v=crown_v,
         brow_z=np.array(BROW_Z), brow_dy=np.array(BROW_DY), eye_half=np.array([log['eyes'][0]['half_height_m'], log['eyes'][0]['half_width_m']]),
         oc_P=old_crown['P'], oc_N=old_crown['N'], oc_UV1=old_crown['UV1'], scale=s, band_top=band_top, y0=y0,
         ccx=ccx, cz=cz, ax=ax, az=az, old_centre=np.array([log['old_crown']['centre'][0], cz]), old_ax=ax0, old_az=az0,
         old_base_y=old_base_y, old_top_y=old_top_y, robe_ybot=ybot, robe_ytop=ytop_paint, robe_P_old=robe_P_old, bare_lo=bare_lo, bare_hi=bare_hi, bare_w=bare_w, robe_coef=coef, robe_cx_fit=cx_fit)
import json
json.dump(log, open(OUT + '/geom_log.json', 'w'), indent=1)
print(json.dumps(log, indent=1))
# a model without the leaves' UVs yet, for a look at the form (the map step writes the one that ships)
gold2 = {k: (np.concatenate([gold[k], v]) if k != 'I' else None) for k, v in (('POSITION', LP), ('NORMAL', LN), ('TEXCOORD_0', np.zeros((len(LP), 2))), ('TEXCOORD_1', np.zeros((len(LP), 2))), ('TANGENT', np.concatenate([LT, np.ones((len(LP), 1))], 1)))}
gold2['I'] = np.concatenate([gold['I'], LI + len(G)])
print('triangles', save_glb(OUT + '/form_only.glb', j, [gold2] + prims[1:]))
np.savez(OUT + '/prims_after_geom.npz', **{f'{k}_{i}': v for i, d in enumerate(prims) for k, v in d.items()})

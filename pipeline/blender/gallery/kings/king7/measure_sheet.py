"""Measure King 7 on its sheet (key T-E in config/showcase.json) by code.

No line, grid or mark is drawn on any picture: this script only reads pixels and
prints / writes numbers. King 7 is the third figure from the left on the sheet
(skull cap with a horned ring, two crossed blades, robe of dark red drops).

Run:  python3 pipeline/blender/gallery/kings/king7/measure_sheet.py
Writes: pipeline/blender/gallery/kings/king7/sheet_measure.json and SHEET_TABLE.md
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
cfg = json.load(open(os.path.join(REPO, "config", "showcase.json")))
SHEET = os.path.join(REPO, cfg["keys"]["T-E"]["file"])

# The third figure's column range on the sheet: the sheet has four figures side by side,
# the range is found by code from the figure mask's column gaps (see figure_columns()).
im = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float32)
Hh, Ww, _ = im.shape
R, G, B = im[..., 0], im[..., 1], im[..., 2]
lum = 0.2126 * R + 0.7152 * G + 0.0722 * B
gold = (R - B > 45) & (R > G) & (R > 70)          # warm metal
red = (R > 110) & (R - G > 70) & (R - B > 60)      # red drops
dark = lum < 30                                    # black inlay (the wall is lum 32 to 85 beside this figure)


def figure_columns():
    """Column ranges of the four figures from the count of gold pixels per column."""
    col = gold[: int(Hh * 0.8)].sum(axis=0)
    on = col > 12
    lab, n = ndi.label(on)
    runs = [(np.where(lab == i)[0][0], np.where(lab == i)[0][-1]) for i in range(1, n + 1)]
    runs = [r for r in runs if r[1] - r[0] > 120]
    return runs


runs = figure_columns()
assert len(runs) == 4, runs
x0, x1 = runs[2]  # third from the left
pad = 12
cx0, cx1 = x0 - pad, x1 + pad
g = gold[:, cx0:cx1]
gl0, gn0 = ndi.label(g)
gs0 = ndi.sum(g, gl0, range(1, gn0 + 1))
gold_bottom = int(np.where((gl0 == 1 + int(np.argmax(gs0))).any(axis=1))[0][-1])  # soles: last row of the gold body
near_gold = ndi.binary_dilation(g, iterations=7)  # the black inlay lies between gold lines; the wall's shadow does not
seed = g | red[:, cx0:cx1] | (dark[:, cx0:cx1] & near_gold)
seed[gold_bottom + 1:] = False
seed = ndi.binary_closing(seed, iterations=3)
mask = ndi.binary_fill_holes(seed)
lab, n = ndi.label(mask)
sizes = ndi.sum(mask, lab, range(1, n + 1))
mask = lab == (1 + int(np.argmax(sizes)))
mask = ndi.binary_opening(mask, iterations=3)
rows = np.where(mask.any(axis=1))[0]
top, bot = int(rows[0]), int(rows[-1])
Hpx = bot - top + 1
left = np.array([np.where(mask[y])[0][0] if mask[y].any() else -1 for y in range(Hh)])
right = np.array([np.where(mask[y])[0][-1] if mask[y].any() else -1 for y in range(Hh)])
width = np.where(left >= 0, right - left + 1, 0)
sub_lum = lum[:, cx0:cx1]
sub_dark = dark[:, cx0:cx1] & mask
sub_red = red[:, cx0:cx1] & mask


def frac(y):  # height above the soles as a fraction of H
    return round((bot - y) / Hpx, 4)


def wfrac(px):
    return round(px / Hpx, 4)


def row_at(f):
    return int(round(bot - f * Hpx))


# Axis of the figure: median of mid points over the robe (0.15 to 0.45 H)
mid = [(left[y] + right[y]) / 2 for y in range(row_at(0.45), row_at(0.15))]
axis = float(np.median(mid))

# --- crown: horns (pincers), cap dome, ring ---
# ring = widest rows in the top 14 % of H
topband = range(top, row_at(0.885))
wtop = np.array([width[y] for y in topband])
ring_w = int(wtop.max())
ring_rows = [y for y in topband if width[y] >= 0.94 * ring_w]
ring_top, ring_bot = ring_rows[0], ring_rows[-1]
# dome top: first row whose width is over 30 % of the ring's width (the horns above are thinner)
dome_top = min(range(top + int(0.02 * Hpx), ring_top - int(0.02 * Hpx)), key=lambda y: width[y]) + 2  # the narrow row under the horns
horn_span = int(max(width[y] for y in range(top, dome_top)))
dome_mid_w = int(width[(dome_top + ring_top) // 2])

# --- head: ears (widest between ring and neck), neck (narrowest), chin ---
# width of the run of figure pixels that holds the axis (the blades beside the neck are left out)
def centre_run(y):
    c = int(axis)
    if not mask[y, c]:
        return 0
    l = c
    while l > 0 and mask[y, l - 1]:
        l -= 1
    r = c
    while r < mask.shape[1] - 1 and mask[y, r + 1]:
        r += 1
    return r - l + 1
cwidth = np.array([centre_run(y) if top <= y <= bot else 0 for y in range(Hh)])
search = range(ring_bot + 4, row_at(0.82))
ear_y = max(search, key=lambda y: cwidth[y])
head_w_ears = int(cwidth[ear_y])
neck_y = min(range(ear_y, row_at(0.74)), key=lambda y: cwidth[y])
neck_w = int(cwidth[neck_y])
temple_w = int(width[ring_bot + 6])
# face strip: centre +- 0.012 H ; chin = largest fall of brightness going down between ear row and neck
half = max(3, int(0.012 * Hpx))
strip = sub_lum[:, int(axis) - half:int(axis) + half].mean(axis=1)
sm = ndi.uniform_filter1d(strip, 5)
grad = sm[4:] - sm[:-4]  # brightness at y+4 minus at y
chin_from = next(y for y in range(ear_y + 10, neck_y) if cwidth[y] <= 1.25 * neck_w)
chin_y = min(range(chin_from, neck_y + 6), key=lambda y: grad[y]) + 2
# jaw width just above the chin
jaw_w = int(cwidth[chin_y - int(0.012 * Hpx)])
# eyes: darkest row of the two eye strips between the ring and the middle of the face
eo = int(0.022 * Hpx)
ew = int(0.012 * Hpx)
eye_strip = 0.5 * (sub_lum[:, int(axis) - eo - ew:int(axis) - eo + ew].mean(axis=1)
                   + sub_lum[:, int(axis) + eo - ew:int(axis) + eo + ew].mean(axis=1))
es = ndi.uniform_filter1d(eye_strip, 3)
face_top, face_bot = ring_bot + 3, chin_y
# under the ring the brow's shadow is the darkest row; the eyes' lid line is the next dark row below it
socket_y = min(range(face_top, face_top + int(0.35 * (face_bot - face_top))), key=lambda y: es[y])
brow_y = max(range(face_top, socket_y), key=lambda y: es[y] - es[min(y + 4, socket_y)]) + 2
eye_y = min(range(socket_y + 6, face_top + int(0.35 * (face_bot - face_top))), key=lambda y: es[y])
# mouth: darkest row of the centre strip in the lower 40 % of the face
mouth_y = min(range(face_top + int(0.62 * (face_bot - face_top)), face_top + int(0.80 * (face_bot - face_top))), key=lambda y: sm[y])
nose_y = min(range(eye_y + int(0.2 * (face_bot - eye_y)), mouth_y - 6), key=lambda y: sm[y])

# --- shoulders, arms ---
torso = range(neck_y, row_at(0.45))
lmin = int(min(left[y] for y in torso))
rmax = int(max(right[y] for y in torso))
arm_span = rmax - lmin + 1
# shoulder top: first mask row in the columns 6 % of the span inside each outer edge
def first_row(col):
    ys = np.where(mask[neck_y - 40:row_at(0.45), col])[0]
    return int(ys[0]) + neck_y - 40
sh_top_l = first_row(lmin + int(0.06 * arm_span))
sh_top_r = first_row(rmax - int(0.06 * arm_span))
sh_y = int(round((sh_top_l + sh_top_r) / 2))
sh_w = int(width[sh_y + int(0.03 * Hpx)])
# elbows: the row where the outline steps in from the arms to the robe (largest fall of width going down)
ws = ndi.uniform_filter1d(width.astype(float), 5)
el_rng = range(sh_y + int(0.08 * Hpx), row_at(0.40))
elbow_step_y = max(el_rng, key=lambda y: ws[y] - ws[y + 8]) + 4
elbow_wide_y = max(range(sh_y, elbow_step_y), key=lambda y: width[y])
elbow_w = int(width[elbow_wide_y])
# blade tips: the highest mask rows left and right of the neck, outside the neck
def blade_tip(side):
    cols = range(lmin, int(axis) - neck_w) if side < 0 else range(int(axis) + neck_w, rmax)
    best = None
    for c in cols:
        ys = np.where(mask[ear_y:sh_y + 5, c])[0]
        if len(ys):
            y = ys[0] + ear_y
            if best is None or y < best[0]:
                best = (y, c)
    return best
tipL, tipR = blade_tip(-1), blade_tip(+1)

# --- collar: gold below the neck; bottom = first dark row in columns beside the centre band ---
# centre band: gold run across the axis in the robe
ry = row_at(0.30)
c = int(axis)
bl = c
while not sub_dark[ry - 3:ry + 3, bl].any():
    bl -= 1
br = c
while not sub_dark[ry - 3:ry + 3, br].any():
    br += 1
band_w = br - bl - 1
off = band_w // 2 + int(0.012 * Hpx)
inlay = ((~g) & (sub_lum < 110) & mask) | sub_red
def first_dark(col, y_from, y_to):
    for y in range(y_from, y_to):
        if inlay[y:y + 3, col - 2:col + 3].sum() >= 6:
            return y
    return None
# collar top: where the neck starts to widen into the collar: first row below neck_y whose width > 1.25 neck
collar_top_y = next(y for y in range(neck_y, sh_y + 60) if cwidth[y] > 1.25 * neck_w)
collar_bot_side = [first_dark(int(axis) - off, collar_top_y + 8, sh_y + int(0.1 * Hpx)), first_dark(int(axis) + off, collar_top_y + 8, sh_y + int(0.1 * Hpx))]
collar_bot_y = int(min(v for v in collar_bot_side if v))  # the side with no highlight on the scales
# collar reach: gold run across the centre at the collar's mid row
cm = (collar_top_y + collar_bot_y) // 2
# width of collar = distance between first dark pixels left and right at row collar_bot_y - 4
def gold_reach(y):
    l = int(axis)
    while l > 0 and inlay[y - 2:y + 3, l].sum() < 3 and mask[y, l]:
        l -= 1
    r = int(axis)
    while r < mask.shape[1] - 1 and inlay[y - 2:y + 3, r].sum() < 3 and mask[y, r]:
        r += 1
    return r - l - 1
collar_w = max(gold_reach(y) for y in range(collar_top_y, collar_bot_y))

# --- wrists / hands: gold run of rows inside the dark chest, in the columns beside the centre band ---
def gold_run(col, y_from, y_to):
    isd = np.array([sub_dark[y, col - 3:col + 4].sum() >= 2 for y in range(y_from, y_to)])
    # longest non-dark run
    best = (0, 0)
    s = None
    for i, d in enumerate(isd):
        if not d and s is None:
            s = i
        if (d or i == len(isd) - 1) and s is not None:
            if i - s > best[1] - best[0]:
                best = (s, i)
            s = None
    return y_from + best[0], y_from + best[1]
gl = gold_run(int(axis) - off, collar_bot_y + 8, elbow_step_y + int(0.03 * Hpx))
gr = gold_run(int(axis) + off, collar_bot_y + 8, elbow_step_y + int(0.03 * Hpx))
wrist_top = min(gl[0], gr[0]); wrist_bot = max(gl[1], gr[1])
wrist_y = (wrist_top + wrist_bot) // 2

# --- robe: hem (last dark row), widths ---
dark_rows = np.where(sub_dark[:bot].sum(axis=1) > 0.2 * np.maximum(width[:bot], 1))[0]
hem_y = int(dark_rows[-1])
robe_top_w_y = elbow_step_y + int(0.02 * Hpx)
robe_w_hips = int(max(width[y] for y in range(robe_top_w_y, row_at(0.40))))
robe_w_mid = int(width[row_at(0.30)])
robe_w_hem = int(width[hem_y - 3])
feet_w = int(max(width[y] for y in range(hem_y + 5, bot - 3)))
arm_w_upper = None
# upper-arm thickness: at the row halfway between shoulder and elbow, the gold run from the outer edge to the first dark
ya = sh_y + int(0.045 * Hpx)
def arm_thick(y, side):
    c0 = left[y] if side < 0 else right[y]
    n = 0
    cc = c0
    while 0 <= cc < mask.shape[1] and inlay[y - 3:y + 4, cc].sum() < 4 and n < 200:
        cc -= side
        n += 1
    return n
arm_w_upper = int(round((arm_thick(ya, -1) + arm_thick(ya, +1)) / 2))

# --- the pattern: red drops counted by code ---
rl, rn = ndi.label(ndi.binary_opening(sub_red, iterations=1))
cms = ndi.center_of_mass(sub_red, rl, range(1, rn + 1))
areas = ndi.sum(sub_red, rl, range(1, rn + 1))
drops = [(cy, cxx) for (cy, cxx), a in zip(cms, areas) if a >= 12 and cy > collar_top_y]
ys = sorted(d[0] for d in drops)
row_groups = []
for y in ys:
    if row_groups and y - row_groups[-1][-1] < 0.011 * Hpx:
        row_groups[-1].append(y)
    else:
        row_groups.append([y])
below = [q for q in row_groups if np.mean(q) > elbow_step_y]
above = [q for q in row_groups if np.mean(q) <= elbow_step_y]
row_pitch = float(np.median(np.diff([np.mean(q) for q in below]))) if len(below) > 2 else None
per_row = [len(q) for q in below]
# scale pitch across: median gap between neighbours in the rows of one half
gaps = []
for q in below:
    yy = np.mean(q)
    xs = sorted(cxx for cy, cxx in drops if abs(cy - yy) < 0.006 * Hpx)
    gaps += [b - a for a, b in zip(xs, xs[1:]) if b - a < 0.05 * Hpx]
col_pitch = float(np.median(gaps)) if gaps else None

# colours named from the sheet (medians)
def med(m):
    return [int(v) for v in np.median(im[:, cx0:cx1][m], axis=0)]
col_gold = med(g & mask & (sub_lum > 110))
col_red = med(sub_red)
col_dark = med(sub_dark)

heights = {
    "soles": bot, "hem": hem_y, "elbows (outline steps in)": elbow_step_y, "elbows (widest row)": elbow_wide_y,
    "wrists (crossing, mid)": wrist_y, "hands top": wrist_top, "hands bottom": wrist_bot,
    "shoulders (top of the arm)": sh_y, "collar bottom (beside the band)": collar_bot_y, "collar top": collar_top_y,
    "neck (narrowest)": neck_y, "chin": chin_y, "mouth": mouth_y, "nose base": nose_y, "eyes": eye_y, "brow": brow_y,
    "crown base (ring bottom)": ring_bot, "ring top": ring_top, "cap dome top": dome_top, "crown top (horn tips)": top,
    "blade tip, sheet left": tipL[0], "blade tip, sheet right": tipR[0], "ears (widest head row)": ear_y,
}
widths = {
    "shoulders": sh_w, "elbows (widest)": elbow_w, "arm span (outer edges)": arm_span,
    "head at ears": head_w_ears, "head at temples": temple_w, "jaw": jaw_w, "neck": neck_w,
    "crown at base (ring)": ring_w, "cap dome at mid height": dome_mid_w, "crown at top (horn span)": horn_span,
    "collar reach": collar_w, "robe at hips (widest below elbows)": robe_w_hips, "robe at 0.30 H": robe_w_mid,
    "robe at hem": robe_w_hem, "feet block": feet_w, "centre gold band": band_w, "upper arm thickness": arm_w_upper,
    "blade tips apart": abs(tipR[1] - tipL[1]),
}
out = {
    "sheet": cfg["keys"]["T-E"]["file"], "figure_from_left": 3,
    "figure_columns_px": [int(x0), int(x1)], "soles_row_px": bot, "crown_top_row_px": top, "H_px": Hpx,
    "axis_col_px": round(axis + cx0, 1),
    "heights_frac_H": {k: frac(v) for k, v in heights.items()},
    "widths_frac_H": {k: wfrac(v) for k, v in widths.items()},
    "pattern": {
        "drop_rows_below_arms": len(below), "drop_rows_above_arms": len(above),
        "drops_per_row_below_arms_median": float(np.median(per_row)) if per_row else None,
        "drops_per_row_list": per_row, "drops_total": len(drops),
        "row_pitch_frac_H": round(row_pitch / Hpx, 4) if row_pitch else None,
        "col_pitch_frac_H": round(col_pitch / Hpx, 4) if col_pitch else None,
    },
    "colours_rgb_median": {"gold": col_gold, "red drop": col_red, "black inlay": col_dark},
}
# the outline, every 0.005 H: [fraction of H, left edge, right edge] as offsets from the axis in H
out["outline_frac_H"] = [[round(f, 3), round((left[row_at(f)] - axis) / Hpx, 4), round((right[row_at(f)] - axis) / Hpx, 4)]
                         for f in np.arange(0.005, 1.0, 0.005) if left[row_at(f)] >= 0]
out["fists"] = {"hands_rows_frac_H": [frac(wrist_bot), frac(wrist_top)]}
out["blade_tips_frac_H"] = {"sheet_left": [round((tipL[1] - axis) / Hpx, 4), frac(tipL[0])], "sheet_right": [round((tipR[1] - axis) / Hpx, 4), frac(tipR[0])]}
json.dump(out, open(os.path.join(HERE, "sheet_measure.json"), "w"), indent=1)
lines = ["# King 7 on its sheet, measured by code", "",
         f"Sheet: `{out['sheet']}` (key `T-E`). Figure taken: the third from the left.",
         f"H = soles to the crown's top (horn tips) = {Hpx} px (rows {top} to {bot}); columns {x0} to {x1}; axis at column {out['axis_col_px']}.",
         "Made by `measure_sheet.py`; no mark is drawn on any picture.", "",
         "| Height | fraction of H |", "|---|---|"]
for k, v in sorted(out["heights_frac_H"].items(), key=lambda kv: kv[1]):
    lines.append(f"| {k} | {v:.3f} |")
lines += ["", "| Width | fraction of H |", "|---|---|"]
for k, v in out["widths_frac_H"].items():
    lines.append(f"| {k} | {v:.3f} |")
lines += ["", "| Pattern and colour | value |", "|---|---|"]
for k, v in out["pattern"].items():
    lines.append(f"| {k} | {v} |")
for k, v in out["colours_rgb_median"].items():
    lines.append(f"| colour, {k} (sRGB median) | {v} |")
open(os.path.join(HERE, "SHEET_TABLE.md"), "w").write("\n".join(lines) + "\n")
print("\n".join(lines))

"""Measure King 3 on its sheet (T-D, third figure from the left) by code. No picture is drawn on.

Run:  python3 pipeline/blender/gallery/kings/king3/measure_sheet.py
Writes sheet_table.json and SHEET_TABLE.md beside this file.

Method: a colour mask (gold and teal are saturated, wall and plinth are grey) gives the figure's
silhouette; per-row and per-column runs of that mask give heights and widths. The search windows
below were chosen by eye from the plain, unmarked crop of the sheet; each number is then read by code.
All values are fractions of H = soles to the crown's top (the tallest ray tip).
"""
import json, os, colorsys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
X0, X1, Y0, Y1 = 1400, 2000, 30, 1400   # window round the third figure from the left

im = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float32) / 255.0
c = im[Y0:Y1, X0:X1]
r, g, b = c[..., 0], c[..., 1], c[..., 2]
mx, mn = c.max(-1), c.min(-1)
V = mx
S = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0)
d = np.maximum(mx - mn, 1e-6)
Hh = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6.0
lum = 0.2126 * r + 0.7152 * g + 0.0722 * b

fig = (S > 0.30) & (V > 0.16)
fig = ndi.binary_closing(fig, iterations=2)
fig = ndi.binary_fill_holes(fig)
lab, n = ndi.label(fig)
sizes = ndi.sum(fig, lab, range(1, n + 1))
fig = lab == (1 + int(np.argmax(sizes)))
fig = ndi.binary_fill_holes(fig)
teal = (Hh > 0.40) & (Hh < 0.58) & (S > 0.25) & (V > 0.2) & fig
red = ((Hh < 0.03) | (Hh > 0.95)) & (S > 0.55) & fig

rows = np.where(fig.any(1))[0]
top, bot = int(rows[0]), int(rows[-1])
H = float(bot - top)
cols_all = np.where(fig.any(0))[0]

def runs(line):
    """list of (start, end_exclusive) of True runs"""
    a = np.concatenate([[0], line.astype(np.int8), [0]])
    dd = np.diff(a)
    return list(zip(np.where(dd == 1)[0], np.where(dd == -1)[0]))

def fy(y):  # row -> fraction of H above the soles
    return round((bot - y) / H, 4)

def fw(w):
    return round(float(w) / H, 4)

def row_extent(y):
    xs = np.where(fig[y])[0]
    return (int(xs[0]), int(xs[-1])) if len(xs) else None

T = {}
T["_frame"] = {"window_px": [X0, X1, Y0, Y1], "crown_top_row_px": top + Y0, "soles_row_px": bot + Y0, "H_px": H}

# body centre line: mean of the teal robe's column extent
tc = np.where(teal.sum(0) > 20)[0]
robe_l, robe_r = int(tc[0]), int(tc[-1])
cx = 0.5 * (robe_l + robe_r)
T["_frame"]["centre_x_px"] = cx + X0

# --- robe: top (neckline), bottom of teal, hem band
tr = np.where(teal.sum(1) > 12)[0]
robe_top, teal_bot = int(tr[0]), int(tr[-1])
width_row = fig.sum(1)
# hem = first row below the teal where the figure splits into separate runs (ankles, spear): the band's lower edge
hem = teal_bot
for y in range(teal_bot + 2, bot):
    if len([1 for s_, e_ in runs(fig[y]) if e_ - s_ > 4]) >= 2:
        hem = y
        break
T["hem_bottom_y"] = fy(hem)
T["teal_bottom_y"] = fy(teal_bot)
T["hem_band_h"] = fw(hem - teal_bot)
T["robe_neckline_top_y(straps)"] = fy(robe_top)
# neckline at the centre: first teal row in the centre strip
cs = teal[:, int(cx) - 12:int(cx) + 12].sum(1)
neck_dip = int(np.where(cs > 6)[0][0])
T["robe_neckline_centre_y(collar_bottom)"] = fy(neck_dip)

def teal_w(yfrac):
    y = int(round(bot - yfrac * H))
    ws = []
    for yy in range(y - 6, y + 7):
        xs = np.where(teal[yy])[0]
        if len(xs):
            ws.append(xs[-1] - xs[0])
    return fw(np.median(ws)) if ws else None

for name, f in (("robe_w_at_0.10H", 0.10), ("robe_w_at_0.20H", 0.20), ("robe_w_at_0.30H", 0.30),
                ("robe_w_at_0.40H(hips)", 0.40), ("robe_w_at_0.46H", 0.46), ("robe_w_at_0.60H(chest)", 0.60)):
    T[name] = teal_w(f)
ys_hem = range(teal_bot - 14, teal_bot - 2)
T["robe_w_at_hem"] = fw(np.median([np.ptp(np.where(teal[y])[0]) for y in ys_hem]))

# the robe's outline (the lead's follow-up of 06:28: its width against the shoulders'): below the fists the figure's
# silhouette is the robe alone, so its width is the run of the figure's mask through the centre line. The teal extents
# above stop short of the outline where the robe turns away into shade.
def sil_w(yfrac):
    y = int(round(bot - yfrac * H))
    ws = []
    for yy in range(y - 6, y + 7):
        for s_, e_ in runs(fig[yy]):
            if s_ <= cx <= e_:
                ws.append(e_ - s_)
    return fw(np.median(ws)) if ws else None

for f in (0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.44):
    T["robe_outline_w_at_%.2fH" % f] = sil_w(f)

# --- feet
fe = [row_extent(y) for y in range(hem + 8, bot - 4)]
T["feet_w(both)"] = fw(max(e[1] for e in fe) - min(e[0] for e in fe))
T["feet_visible_h"] = fw(bot - hem)

# --- crown: rays
ray_rows = range(top, top + int(0.20 * H))
ext = [row_extent(y) for y in ray_rows]
wmax_i = int(np.argmax([e[1] - e[0] for e in ext]))
ray_l, ray_r = min(e[0] for e in ext), max(e[1] for e in ext)
T["crown_top_y"] = 1.0
T["ray_span_w"] = fw(ray_r - ray_l)
T["ray_widest_row_y(lowest_rays)"] = fy(top + wmax_i)
# end of the lowest (near level) rays: below the widest row, first row whose width falls under half the span
y = top + wmax_i
while (row_extent(y)[1] - row_extent(y)[0]) > 0.5 * (ray_r - ray_l):
    y += 1
rays_bot = y
T["ray_bottom_y"] = fy(rays_bot)
T["ray_centre_x_off"] = fw(0.5 * (ray_l + ray_r) - cx)
# count rays: runs along an arc of radius 0.8 * tip radius round the fan's centre
fan_cy = rays_bot - 4
R_tip = fan_cy - top
cnt_best, widths = 0, []
for rr in (0.72, 0.8, 0.88):
    ang = np.linspace(-0.08, np.pi + 0.08, 2400)
    px = np.clip((cx + R_tip * rr * np.cos(ang)).astype(int), 0, fig.shape[1] - 1)
    py = np.clip((fan_cy - R_tip * rr * np.sin(ang)).astype(int), 0, fig.shape[0] - 1)
    rn = runs(fig[py, px])
    if len(rn) > cnt_best:
        cnt_best = len(rn)
        widths = [(e - s) * (np.pi + 0.16) / 2400 * R_tip * rr for s, e in rn]
T["ray_count"] = cnt_best
T["ray_w_at_0.8R"] = fw(np.median(widths)) if widths else None
T["ray_tip_radius(from_fan_centre)"] = fw(R_tip)
# half disc behind the helmet: along the centre column the figure is solid, so read the disc radius
# from the 45 degree diagonal: where the solid part ends and separate rays begin (first background gap
# met walking outward along rays' mid-gap direction)
gaps = []
for a_deg in np.arange(20, 161, 1.0):
    a = np.radians(a_deg)
    for rad in range(10, int(R_tip)):
        x_ = int(cx + rad * np.cos(a)); y_ = int(fan_cy - rad * np.sin(a))
        if not fig[y_, x_]:
            gaps.append(rad); break
T["disc_radius(solid_part)"] = fw(np.percentile(gaps, 10)) if gaps else None

# --- head: helmet width, flaps, face landmarks from the centre strip's brightness
head_rows = range(rays_bot + 6, rays_bot + int(0.10 * H))
hw = []
for y in head_rows:
    rn = runs(fig[y])
    # the run that holds the centre line
    for s, e in rn:
        if s <= cx <= e:
            hw.append((y, s, e))
# the mace head and spear blade may touch the head's run: take the lower quartile width
ws = np.array([e - s for _, s, e in hw])
T["head_w(helmet_with_flaps)"] = fw(np.percentile(ws, 25))
cxi = int(cx)
ce = ndi.gaussian_filter1d(lum[:, cxi - 15:cxi + 15].mean(1), 1.5)          # centre strip (nose line)
ey = ndi.gaussian_filter1d(np.concatenate([lum[:, cxi - 62:cxi - 30], lum[:, cxi + 30:cxi + 62]], 1).mean(1), 1.5)  # both eyes
def darkest(prof, y_a, y_b):
    return int(y_a + np.argmin(prof[y_a:y_b]))
# windows (rows below the rays' lower end) chosen by eye on the plain crop; each landmark is the darkest row in its window
brow = darkest(ce, rays_bot + 18, rays_bot + 40)        # shadow under the helmet's brow band = the headgear's lower edge
T["crown_base_y(helmet_brow_edge)"] = fy(brow)
eyes = darkest(ey, brow + 18, brow + 45)
T["eyes_y"] = fy(eyes)
T["brow_ridge_y(bright row between helmet edge and eyes)"] = fy(int(brow + np.argmax(ce[brow:eyes])))
nose = darkest(ce, eyes + 25, eyes + 50)
T["nose_bottom_y"] = fy(nose)
mouth = darkest(ce, nose + 12, nose + 30)
T["mouth_y"] = fy(mouth)
chin_shadow = next(y for y in range(mouth + 20, mouth + 80) if ce[y] < 0.5)
T["chin_y"] = fy(chin_shadow)
collar_top = next(y for y in range(chin_shadow + 15, chin_shadow + 90) if ce[y] > 0.5)
T["collar_top_y(centre)"] = fy(collar_top)
T["collar_bottom_y(centre, first teal)"] = fy(neck_dip)
T["collar_band_h(centre)"] = fw(neck_dip - collar_top)
# helmet: the bright brow plate ends upward where the centre strip darkens (the dome's shadow line)
plate_top = next(y for y in range(brow - 12, top, -1) if ce[y] < 0.75)
T["helmet_brow_plate_top_y"] = fy(plate_top)
T["helmet_brow_plate_h"] = fw(brow - plate_top)
# face width between the flaps at the eye line: brightest-to-dark edges are weak, so read the gold run
# between the two darkest columns either side of the centre in the eye row band
band = lum[eyes - 6:eyes + 30].mean(0)
bs = ndi.gaussian_filter1d(band, 1.5)
l_edge = int(cx) - 110 + int(np.argmin(bs[int(cx) - 110:int(cx) - 45]))
r_edge = int(cx) + 45 + int(np.argmin(bs[int(cx) + 45:int(cx) + 110]))
T["face_w(between_flaps)"] = fw(r_edge - l_edge)
T["neck_w"] = None  # the mace head touches the neck's outline: not separable by code. By eye on the plain crop: about the head's width.
# --- shoulders, arms
body_ext = [row_extent(y) for y in range(neck_dip, hem)]
out_l = min(e[0] for e in body_ext); out_r = max(e[1] for e in body_ext)
T["elbow_span_w(widest)"] = fw(out_r - out_l)
yl = neck_dip + int(np.argmin([e[0] for e in body_ext])); yr = neck_dip + int(np.argmax([e[1] for e in body_ext]))
T["elbow_y(widest_row, viewer_left/right)"] = [fy(yl), fy(yr)]
# shoulder top: first row whose rightmost pixel passes 85 % of the half span on the viewer's right
# (the spear blade lies inside that line) and likewise on the left (the mace head lies inside it)
half_r = out_r - cx; half_l = cx - out_l
sh_r = next(y for y in range(rays_bot, hem) if row_extent(y)[1] > cx + 0.80 * half_r)
sh_l = next(y for y in range(rays_bot, hem) if row_extent(y)[0] < cx - 0.80 * half_l)
T["shoulder_top_y(viewer_left/right)"] = [fy(sh_l), fy(sh_r)]
ysh = max(sh_l, sh_r) + int(0.02 * H)
e = row_extent(ysh)
T["shoulder_w(at 0.02H below shoulder top)"] = fw(e[1] - e[0])
# upper arm width: gold run from the outer edge to the first teal, mid upper arm (viewer's right arm: no mace in front)
def arm_w(y, side):
    xs = np.where(teal[y])[0]
    e = row_extent(y)
    return (e[1] - xs[-1]) if side == "r" else (xs[0] - e[0])
ymid = int(0.5 * (sh_r + yr))
T["upper_arm_w(viewer_right, mid)"] = fw(np.median([arm_w(y, "r") for y in range(ymid - 15, ymid + 15)]))
T["upper_arm_w(viewer_left, mid)"] = fw(np.median([arm_w(y, "l") for y in range(ymid - 15, ymid + 15)]))
T["upper_arm_w(viewer_right, at elbow row)"] = fw(np.median([arm_w(y, "r") for y in range(yr - 25, yr - 10)]))
# forearm and fist: vertical gold runs (figure minus teal) with teal above and below, by column
gold = fig & ~teal & ~red
gold = ndi.binary_opening(gold, iterations=2)
def vert_gold_run(x, y_a, y_b):
    best = 0, 0, 0
    for s, e_ in runs(gold[y_a:y_b, x]):
        if e_ - s > best[0]:
            best = (e_ - s, s + y_a, e_ + y_a)
    return best
y_a, y_b = sh_r + int(0.05 * H), yr + int(0.08 * H)
fore_r = [vert_gold_run(x, y_a, y_b) for x in range(int(cx + 0.55 * half_r), int(cx + 0.72 * half_r))]
fore_l = [vert_gold_run(x, y_a, y_b) for x in range(int(cx - 0.72 * half_l), int(cx - 0.55 * half_l))]
T["forearm_h(viewer_right)"] = fw(np.median([t[0] for t in fore_r]))
T["forearm_h(viewer_left)"] = fw(np.median([t[0] for t in fore_l]))
fist_r = [vert_gold_run(x, y_a, y_b) for x in range(int(cx + 0.18 * half_r), int(cx + 0.40 * half_r))]
fist_l = [vert_gold_run(x, y_a, y_b) for x in range(int(cx - 0.50 * half_l), int(cx - 0.22 * half_l))]
T["fist_h(viewer_right)"] = fw(np.median([t[0] for t in fist_r]))
T["fist_h(viewer_left)"] = fw(np.median([t[0] for t in fist_l]))
T["fist_top_y(viewer_right)"] = fy(np.median([t[1] for t in fist_r]))
T["fist_bottom_y(viewer_right)"] = fy(np.median([t[2] for t in fist_r]))
T["fist_top_y(viewer_left)"] = fy(np.median([t[1] for t in fist_l]))
T["fist_bottom_y(viewer_left)"] = fy(np.median([t[2] for t in fist_l]))
# inner ends of the fists (towards the centre): horizontal gold run on the fist's mid row
ymf = int(np.median([0.5 * (t[1] + t[2]) for t in fist_r]))
rn = [(s, e_) for s, e_ in runs(gold[ymf]) if e_ - s > 25]
T["fists_inner_gap_w"] = None
inner = [ (s, e_) for s, e_ in rn ]
if len(inner) >= 2:
    lefts = [t for t in inner if t[1] <= cx + 5]; rights = [t for t in inner if t[0] >= cx - 5]
    if lefts and rights:
        T["fists_inner_gap_w"] = fw(min(t[0] for t in rights) - max(t[1] for t in lefts))
        T["fist_inner_x_off(viewer_left/right)"] = [fw(max(t[1] for t in lefts) - cx), fw(min(t[0] for t in rights) - cx)]

# --- mace (viewer's left): head = leftmost run in the rows between the ray bottom and the shoulder
mh = []
for y in range(rays_bot + 20, sh_l + 5):
    rn = runs(fig[y])
    if rn and rn[0][1] < cx - 0.25 * half_l:
        mh.append((y, rn[0][0], rn[0][1]))
if mh:
    T["mace_head_w"] = fw(max(e_ - s for _, s, e_ in mh))
    T["mace_head_top_y(with_knob)"] = fy(mh[0][0])
    wide = [t for t in mh if (t[2] - t[1]) > 0.5 * max(e_ - s for _, s, e_ in mh)]
    T["mace_ball_top_y"] = fy(wide[0][0]); T["mace_ball_bottom_y"] = fy(wide[-1][0])
    T["mace_head_centre_x_off"] = fw(np.mean([0.5 * (t[1] + t[2]) for t in wide]) - cx)
# mace shaft width and its lower end: gold run on teal below the viewer-left fist
fl_bot = int(np.median([t[2] for t in fist_l]))
sh_runs = []
for y in range(fl_bot + 6, fl_bot + int(0.06 * H)):
    for s, e_ in runs(gold[y, int(cx - 0.6 * half_l):int(cx)]):
        if 8 < e_ - s < 60:
            sh_runs.append((y, s + int(cx - 0.6 * half_l), e_ + int(cx - 0.6 * half_l)))
if sh_runs:
    T["mace_shaft_w(horizontal run below fist)"] = fw(np.median([e_ - s for _, s, e_ in sh_runs]))
# read by eye from the plain crop (the lattice's gold lines defeat the run test): pommel under the fist
T["mace_lower_end_y(by eye)"] = fy(725 )
T["mace_lower_end_x_off(by eye)"] = fw(281 - cx)
T["mace_shaft_lean_deg(by eye ends; top toward viewer left)"] = round(float(np.degrees(np.arctan((281 - 178) / (725 - 388.0)))), 1)

# --- spear (viewer's right): blade = rightmost run above the shoulder
bl = []
for y in range(rays_bot + 3, sh_r + 2):
    rn = runs(fig[y])
    if rn and rn[-1][0] > cx + 0.3 * half_r and rn[-1][1] - rn[-1][0] < 0.08 * H:
        bl.append((y, rn[-1][0], rn[-1][1]))
if bl:
    T["spear_tip_y"] = fy(bl[0][0])
    T["spear_tip_x_off"] = fw(0.5 * (bl[0][1] + bl[0][2]) - cx)
    T["spear_blade_w(max)"] = fw(max(e_ - s for _, s, e_ in bl))
    wr = max(bl, key=lambda t: t[2] - t[1])
    T["spear_blade_widest_y"] = fy(wr[0])
# shaft on the robe: gold run, 6..40 px wide, on rows well below the fists; fit a line through its centres
pts = []
fr_bot = int(np.median([t[2] for t in fist_r]))
for y in range(fr_bot + int(0.05 * H), teal_bot - 10, 3):
    cand = [(s, e_) for s, e_ in runs(gold[y, robe_l + 6:robe_r - 6]) if 9 <= e_ - s <= 40]
    if cand:
        s, e_ = max(cand, key=lambda t: t[1] - t[0])
        pts.append((y, s + robe_l + 6, e_ + robe_l + 6))
if len(pts) > 20:
    yy = np.array([p[0] for p in pts]); xc = np.array([0.5 * (p[1] + p[2]) for p in pts]); ww = np.array([p[2] - p[1] for p in pts])
    A = np.polyfit(yy, xc, 1)
    res = np.abs(np.polyval(A, yy) - xc); keep = res < 8
    A = np.polyfit(yy[keep], xc[keep], 1)
    ang = np.degrees(np.arctan(A[0]))
    T["spear_lean_deg(from vertical, top toward viewer right)"] = round(-ang, 2)
    T["spear_shaft_w(perpendicular)"] = fw(np.percentile(ww[keep], 25) * np.cos(np.radians(ang)))
    T["spear_shaft_x_off_at_0.30H"] = fw(np.polyval(A, bot - 0.30 * H) - cx)
    T["spear_shaft_x_off_at_hem"] = fw(np.polyval(A, hem) - cx)
T["spear_lower_end_y(by eye)"] = fy(1300)   # tapered butt in front of the feet, read by eye from the plain crop

# --- pattern: count the diamonds. Red studs sit at the lattice crossings.
labr, nr = ndi.label(ndi.binary_opening(red, iterations=1))
cms = ndi.center_of_mass(red, labr, range(1, nr + 1)) if nr else []
szs = ndi.sum(red, labr, range(1, nr + 1)) if nr else []
studs = np.array([cm for cm, s in zip(cms, szs) if 8 <= s <= 400])
T["red_stud_count_visible"] = int(len(studs))
if len(studs) > 30:
    # nearest neighbour spacing between studs = the lattice's diagonal pitch
    from scipy.spatial import cKDTree
    kd = cKDTree(studs)
    dd, ii = kd.query(studs, k=5)
    nn = dd[:, 1:].ravel()
    pitch = np.median(nn)
    T["stud_pitch_nearest(diagonal)"] = fw(pitch)
    # direction of nearest neighbours gives the lattice angle
    vec = studs[ii[:, 1]] - studs
    a = np.degrees(np.arctan2(np.abs(vec[:, 0]), np.abs(vec[:, 1])))  # 0 = level, 90 = upright
    T["lattice_angle_deg(from level, median)"] = round(float(np.median(a)), 1)
    T["diamond_w(level diagonal)"] = fw(2 * pitch * np.cos(np.radians(np.median(a))))
    T["diamond_h(upright diagonal)"] = fw(2 * pitch * np.sin(np.radians(np.median(a))))
    T["diamonds_across_at_hips"] = round(T["robe_w_at_0.40H(hips)"] / T["diamond_w(level diagonal)"], 1)
    T["diamond_rows_neck_to_hem"] = round((fy(neck_dip) - fy(teal_bot)) / T["diamond_h(upright diagonal)"], 1)

# --- colours named from the sheet (median sRGB of each mask)
def med_rgb(m):
    px = (c[m] * 255).round()
    return [int(v) for v in np.median(px, 0)]
T["_colours_srgb"] = {
    "teal_inlay": med_rgb(teal & (V > 0.45)),
    "teal_inlay_dark": med_rgb(teal & (V <= 0.45)),
    "red_stud": med_rgb(red),
    "gold_mid": med_rgb(gold & (V > 0.45) & (V < 0.8)),
    "gold_light": med_rgb(gold & (V >= 0.8)),
    "gold_shadow": med_rgb(gold & (V <= 0.45)),
}

with open(os.path.join(HERE, "sheet_table.json"), "w") as f:
    json.dump(T, f, indent=1, default=float)
lines = ["# King 3 on its sheet, measured by code", "",
         "Sheet: `references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png` (`keys` picture `T-D`), the third figure from the left.",
         "Made by `measure_sheet.py`. All lengths are fractions of H, soles to the crown's top (%d px on the sheet). Heights (`_y`) are measured up from the soles. `x_off` is measured from the robe's centre line, positive to the viewer's right." % H, "",
         "| what | sheet |", "|---|---|"]
for k, v in T.items():
    if k.startswith("_"):
        continue
    lines.append("| %s | %s |" % (k, v))
lines += ["", "Colours (median sRGB): " + json.dumps(T["_colours_srgb"]), ""]
open(os.path.join(HERE, "SHEET_TABLE.md"), "w").write("\n".join(lines))
print("\n".join(lines))

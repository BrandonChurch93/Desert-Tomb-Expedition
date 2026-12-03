"""Measure King 2 (second figure from the left) on the sheet T-D by code.

No line, grid or mark is drawn on any picture: the sheet is read, never written.
Run:  python3 pipeline/blender/gallery/kings/king2/measure_sheet.py
Writes pipeline/blender/gallery/kings/king2/sheet_table.json and sheet_table.md
"""
import colorsys, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
cfg = json.load(open(os.path.join(REPO, "config", "showcase.json")))
SHEET = os.path.join(REPO, cfg["keys"]["T-D"]["file"])

# Window of the second figure from the left (pixels of the 2720x1530 sheet).
X0, X1, Y0, Y1 = 800, 1320, 150, 1420

im = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float32) / 255.0
win = im[Y0:Y1, X0:X1]
r, g, b = win[..., 0], win[..., 1], win[..., 2]
mx = win.max(-1); mn = win.min(-1)
V = mx; S = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0)
d = np.maximum(mx - mn, 1e-6)
Hh = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60.0

warm = (Hh < 62) | (Hh > 335)
fig = (warm & (S > 0.42) & (V > 0.17)) | (~warm & (S > 0.21) & (V > 0.14))
fig = ndimage.binary_opening(fig, iterations=2)
fig = ndimage.binary_closing(fig, iterations=3)
lab, n = ndimage.label(fig)
sizes = ndimage.sum(fig, lab, range(1, n + 1))
keep = [i + 1 for i, sz in enumerate(sizes) if sz > 600]
main = np.isin(lab, keep)
# The floor in front of the block is warm too: cut the mask at the soles, the last row
# above the block where the feet's gold still stands in the figure's columns.
gcount = (main[:, 130:400] & (Hh[:, 130:400] > 18) & (Hh[:, 130:400] < 58)).sum(1)
y_cut = int(np.where(gcount[:1245] > 12)[0].max())
main[y_cut + 1:] = False
gold = main & (Hh > 18) & (Hh < 58) & (S > 0.45)
blue = main & (Hh > 195) & (Hh < 285) & (S > 0.21)
red = main & ((Hh > 335) | (Hh < 14)) & (S > 0.5)
green = main & (Hh > 95) & (Hh < 190)
inlay = blue | red | green
# The sickle's blade is steel: pale and unsaturated, left of the body.
steel = (S < 0.30) & (V > 0.42)
steel[:, 260:] = False
steel = ndimage.binary_opening(steel, iterations=2)
lab2, n2 = ndimage.label(steel)
if n2:
    sz = ndimage.sum(steel, lab2, range(1, n2 + 1)); steel = lab2 == (1 + int(np.argmax(sz)))

def rows(m):
    ys = np.where(m.any(1))[0]; return int(ys.min()), int(ys.max())
def ext(m, y0, y1):
    xs = np.where(m[y0:y1 + 1].any(0))[0]; return int(xs.min()), int(xs.max())
def width_at(m, y, band=4):
    a, b_ = ext(m, y - band, y + band); return a, b_, b_ - a + 1

cx_cols = slice(215, 320)  # the head's columns, about the figure's centre line
y_top_all, y_bot = rows(main)
y_cap_top = int(np.where(main[:, cx_cols].any(1))[0].min())
y_sole = y_bot
Hpx = y_sole - y_cap_top
def f(y): return round((y_sole - y) / Hpx, 4)
def w(px): return round(px / Hpx, 4)

# Below the arms the wall's orange glow at the far left is not the figure.
main[600:, :110] = False; main[600:, 432:] = False
gold &= main; blue &= main; red &= main; green &= main; inlay &= main
y_top_all, y_bot = rows(main); y_sole = y_bot; Hpx = y_sole - y_cap_top
def span(y):
    xs = np.where(main[y])[0]; return (int(xs.min()), int(xs.max())) if len(xs) else (0, -1)
def wd(y0, y1):
    return int(np.median([span(y)[1] - span(y)[0] + 1 for y in range(y0, y1 + 1)]))
def crun(y, c=268):
    a = c
    while a > 0 and main[y, a - 1]: a -= 1
    b_ = c
    while b_ < main.shape[1] - 1 and main[y, b_ + 1]: b_ += 1
    return a, b_
CX = int(round(np.mean([np.mean(span(y)) for y in range(640, 1100)])))
# Cap: brow = first row under the cap where the whole width falls under 170 px (horn tips gone, forehead begins).
y_brow = next(y for y in range(y_cap_top + 40, y_cap_top + 160) if span(y)[1] - span(y)[0] + 1 < 170)
cap_w_base = int(np.median([max(crun(y, c)[1] - crun(y, c)[0] + 1 for c in (240, 268, 296)) for y in range(y_brow - 14, y_brow - 3)]))
cap_w_top = max(max(crun(y, c)[1] - crun(y, c)[0] + 1 for c in (240, 268, 296)) for y in range(y_brow - 45, y_brow - 20))
horn_span = max(span(y)[1] - span(y)[0] + 1 for y in range(y_top_all, y_brow))
horn_bot = max(y for y in range(y_top_all, y_brow) if span(y)[1] - span(y)[0] + 1 > cap_w_top + 60)
# Eyes: darkest row of the face's middle columns under the brow.
y_eyes = y_brow + 6 + int(np.argmin([V[y, 228:308].min() for y in range(y_brow + 6, y_brow + 45)]))
head_w = max(span(y)[1] - span(y)[0] + 1 for y in range(y_eyes, y_eyes + 30))
beard = blue.copy(); beard[:, :195] = False; beard[:, 345:] = False
cb = beard.sum(1); yb = np.where(cb[:420] > 25)[0]
y_beard_top, y_beard_bot = int(yb.min()), int(yb.max())
beard_w = int(np.median([np.where(beard[y])[0].max() - np.where(beard[y])[0].min() + 1 for y in range(y_beard_top + 40, y_beard_bot - 20)]))
# Chin: the beard hides it. Last row where the face's gold shows in the middle columns (under the lower lip).
y_chin = max(y for y in range(y_eyes, y_beard_bot) if gold[y, 228:308].sum() > 10)
# Shoulders: first row where the cape is over 300 px wide; widest row of the cape above the arms.
y_sh = next(y for y in range(y_beard_top, 480) if span(y)[1] - span(y)[0] + 1 >= 300)
y_cape_top = next(y for y in range(y_beard_top, 480) if span(y)[1] - span(y)[0] + 1 >= 190)
sh_w = max(span(y)[1] - span(y)[0] + 1 for y in range(y_sh, y_sh + 110))
outer = inlay.copy(); outer[:, 135:405] = False
y_cape_bot = max(y for y in range(380, 600) if outer[y].sum() > 6)
# Forearms: rows where gold fills over 300 px; elbows: the widest row there.
band = [y for y in range(430, 620) if gold[y].sum() > 300]
y_arm_top, y_arm_bot_core = band[0], band[-1]
y_elb = max(range(480, 600), key=lambda y: span(y)[1] - span(y)[0])
elb_w = span(y_elb)[1] - span(y_elb)[0] + 1
y_arm_bot = next(y for y in range(y_elb, 640) if span(y)[1] - span(y)[0] + 1 < 300)
# Hands: the gold of the fists above the forearm band, in the middle columns.
fist = gold.copy(); fist[:, :150] = False; fist[:, 390:] = False
y_fist_top = next(y for y in range(400, y_arm_top) if fist[y].sum() > 60)
# Robe
hip_w = wd(y_arm_bot + 30, y_arm_bot + 110); mid_w = wd(880, 920)
y_hem = max(y for y in range(900, y_sole) if inlay[y, 130:410].sum() > 20)
hem_w = int(2 * np.median([span(y)[1] - CX for y in range(y_hem - 20, y_hem - 8)]))
feet_w = int(2 * max(span(y)[1] - CX for y in range(y_hem + 20, y_sole)))
# Rod (bright gold cylinder right of centre) and sickle (steel, left)
st = (S < 0.30) & (V > 0.40); st[:, 205:] = False; st[430:] = False; st = ndimage.binary_opening(st, iterations=2)
l3, n3 = ndimage.label(st); s3 = ndimage.sum(st, l3, range(1, n3 + 1)); st = np.isin(l3, [i + 1 for i, z in enumerate(s3) if z > 150])
sy = np.where(st.any(1))[0]; sx = np.where(st.any(0))[0]
def f(y): return round((y_sole - y) / Hpx, 4)
def w(px): return round(px / Hpx, 4)
T = {
 "figure": "second from the left on T-D", "H_px": int(Hpx), "centre_x_px": CX + X0, "sole_y_px": y_sole + Y0,
 "heights_fraction_of_H": {
  "soles": 0.0, "hem": f(y_hem), "forearm_bottom": f(y_arm_bot), "elbows": f(y_elb), "wrists_forearm_band_top": f(y_arm_top),
  "fists_top": f(y_fist_top), "cape_bottom_at_sides": f(y_cape_bot), "shoulders": f(y_sh), "cape_top_at_neck": f(y_cape_top),
  "beard_bottom": f(y_beard_bot), "chin_under_lip_ESTIMATED": f(y_chin), "beard_top": f(y_beard_top), "eyes": f(y_eyes),
  "brow_crown_base": f(y_brow), "horn_curl_bottom": f(horn_bot), "crown_top": 1.0, "horn_top": f(y_top_all),
  "sickle_tip_top": f(int(sy.min())), "sickle_blade_bottom": f(int(sy.max()))},
 "widths_fraction_of_H": {
  "shoulders_cape": w(sh_w), "elbows": w(elb_w), "head_with_ears": w(head_w), "beard": w(beard_w), "crown_base": w(cap_w_base),
  "crown_top": w(cap_w_top), "horn_span": w(horn_span), "robe_hips": w(hip_w), "robe_mid": w(mid_w), "robe_hem": w(hem_w), "feet": w(feet_w),
  "sickle_outer_edge_from_centre": w(CX - int(sx.min()))},
}
json.dump(T, open(os.path.join(HERE, "sheet_table.json"), "w"), indent=1)
with open(os.path.join(HERE, "sheet_table.md"), "w") as fh:
    fh.write("# King 2 on the sheet T-D, measured by code (measure_sheet.py)\n\nFigure: second from the left. H = soles to the cap's top = %d px of the 2720x1530 sheet. No mark is drawn on any picture.\n\n| Height | fraction of H |\n|---|---|\n" % Hpx)
    for k, v in T["heights_fraction_of_H"].items(): fh.write("| %s | %.3f |\n" % (k, v))
    fh.write("\n| Width | fraction of H |\n|---|---|\n")
    for k, v in T["widths_fraction_of_H"].items(): fh.write("| %s | %.3f |\n" % (k, v))
print(open(os.path.join(HERE, "sheet_table.md")).read())

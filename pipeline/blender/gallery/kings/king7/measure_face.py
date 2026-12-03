"""King 7: the face on the sheet, measured by code. No line is drawn on any picture.

  python3 measure_face.py      -> sheet_face.json, FACE.md (the sheet's column; measure_built.py adds the mesh's)

All numbers are fractions of H (soles to the crown's top), from sheet_measure.json's frame. How each is read:
- face width at the cheekbones: between the two creases where the ears join the cheeks (the darkest column between cheek and
  ear on each side), in the rows 0.858 to 0.866 H.
- brow to chin, nose length (brow to nose base): from the heights measure_sheet.py found (brow, nose base, chin).
- ears: the rows where the head's outer edge steps out (ear top) and steps in again (ear bottom).
- eyes, nose, mouth: small dark shapes against their surround (log luminance, a narrow blur taken from a wide one, over 0.18):
  the two lid lines (rows 0.866 to 0.876), the shadow under the nose (rows 0.842 to 0.852), the line of the mouth (rows 0.822 to 0.832).
  Eye spacing is centre to centre of the lid lines; eye width and nose width are those shapes' widths. The left half of the
  face lies in shade on the sheet, so its lid line reads shorter than the right one: both are given.
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
S = json.load(open(os.path.join(HERE, "sheet_measure.json")))
im = np.asarray(Image.open(os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")).convert("RGB")).astype(float)
lum = im @ np.array([0.2126, 0.7152, 0.0722])
Hp, bot, ax = S["H_px"], S["soles_row_px"], S["axis_col_px"]
TH = S["heights_frac_H"]
row = lambda f: int(round(bot - f * Hp))
fr = lambda y: (bot - y) / Hp
xf = lambda x: (x - ax) / Hp

# --- the head's outer edge, row by row (gold is warm, the wall is grey) ---
warm = (im[..., 0] - im[..., 2]) > 28
edge = {}
for y in range(row(0.897), row(0.818)):
    xs = np.where(warm[y, int(ax - 110):int(ax + 110)])[0]
    edge[y] = ((xs.min() - 110) / Hp, (xs.max() - 110) / Hp)
ys = sorted(edge)
half = np.array([0.5 * (edge[y][1] - edge[y][0]) for y in ys])
half = ndi.uniform_filter1d(half, 3)
step = half[4:] - half[:-4]  # over 4 rows, going down
top_i = max((i for i in range(len(step)) if 0.868 < fr(ys[i]) < 0.895), key=lambda i: step[i])
bot_i = min((i for i in range(len(step)) if 0.822 < fr(ys[i]) < 0.862), key=lambda i: step[i])
ear_top, ear_bot = fr(ys[top_i + 2]), fr(ys[bot_i + 2])

# --- the creases where the ears join the cheeks ---
band = ndi.gaussian_filter(lum, 0.8)[row(0.866):row(0.858) + 1].mean(axis=0)
def crease(sign):
    cols = [int(round(ax + sign * f * Hp)) for f in np.arange(0.045, 0.0645, 1.0 / Hp)]
    return xf(min(cols, key=lambda c: band[c]))
cl, cr = crease(-1), crease(+1)

# --- small dark shapes ---
ll = np.log(lum + 8)
d = ndi.gaussian_filter(ll, 6) - ndi.gaussian_filter(ll, 1.0)
y0, y1, x0, x1 = row(0.895), row(0.80), int(ax - 0.075 * Hp), int(ax + 0.075 * Hp)
lab, n = ndi.label(d[y0:y1, x0:x1] > 0.18)
shapes = []
for i, sl in enumerate(ndi.find_objects(lab), 1):
    a = int((lab[sl] == i).sum())
    if a >= 12:
        shapes.append({"area": a, "z0": fr(y0 + sl[0].stop - 1), "z1": fr(y0 + sl[0].start), "x0": xf(x0 + sl[1].start), "x1": xf(x0 + sl[1].stop - 1)})
zc = lambda s: 0.5 * (s["z0"] + s["z1"])
w = lambda s: s["x1"] - s["x0"]
mouth = max((s for s in shapes if 0.822 < zc(s) < 0.832), key=w)
fc = 0.5 * (mouth["x0"] + mouth["x1"])  # the face's own middle (the head sits a little off the figure's axis)
nose = max((s for s in shapes if 0.842 < zc(s) < 0.852 and abs(0.5 * (s["x0"] + s["x1"]) - fc) < 0.012), key=lambda s: s["area"])
lids = [s for s in shapes if 0.866 < zc(s) < 0.876 and w(s) > 0.010 and (s["z1"] - s["z0"]) < 0.007]
lid_l = max((s for s in lids if s["x1"] < fc), key=w)
lid_r = max((s for s in lids if s["x0"] > fc), key=w)
mid = lambda s: 0.5 * (s["x0"] + s["x1"])
out = {
    "face_middle_from_axis": round(fc, 4),
    "face width at the cheekbones": round(cr - cl, 4),
    "brow to chin": round(TH["brow"] - TH["chin"], 4),
    "eye spacing (centre to centre)": round(mid(lid_r) - mid(lid_l), 4),
    "eye width (lit side)": round(w(lid_r), 4), "eye width (shaded side)": round(w(lid_l), 4),
    "lid line height": round(0.5 * (zc(lid_l) + zc(lid_r)), 4),
    "nose length (brow to nose base)": round(TH["brow"] - TH["nose base"], 4),
    "nose width": round(w(nose), 4),
    "mouth width": round(w(mouth), 4),
    "ear height": round(ear_top - ear_bot, 4), "ear top": round(ear_top, 4), "ear bottom": round(ear_bot, 4),
    "head width at the ears": S["widths_frac_H"]["head at ears"], "jaw": S["widths_frac_H"]["jaw"],
}
json.dump(out, open(os.path.join(HERE, "sheet_face.json"), "w"), indent=1)
print(json.dumps(out, indent=1))

"""King 7, round 9: the brow, the cheek hollows and the jaw on the sheet, measured by code. No line is drawn on any picture.

python3 measure_face_r9.py  ->  sheet_face_r9.json

  1. brow: on the eye's column (the sheet's eye spacing), the light going down from the forehead: the row where the light
     falls most sharply (the ridge's edge), the darkest row under it, and the band's height (rows under 70 % of the forehead's light);
  2. cheek hollow: on a column 0.036 H off the mid line, between 0.862 and 0.812 H: the brightest row (the cheekbone), the
     darkest row under it (the hollow) and their ratio;
  3. the face's outline width under the ears, at four rows from the chin up (the jaw's taper).
A flat picture gives no depth: rows, heights and light only. Depth is measured on the mesh (build_king7.py, face_measure).
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as ms  # noqa: E402

Hpx, bot, axis = ms.Hpx, ms.bot, ms.axis
mask, lum = ms.mask, ms.sub_lum.astype(float)
row = lambda f: int(round(bot - f * Hpx))
F = json.load(open(os.path.join(HERE, "sheet_face.json")))
T = json.load(open(os.path.join(HERE, "sheet_measure.json")))
res = {"brow": [], "cheek": [], "outline": []}
for sg in (-1, 1):
    c = int(round(axis + sg * 0.0255 * Hpx))
    strip = lum[:, c - 3:c + 4].mean(axis=1)
    ys = np.arange(row(0.905), row(0.868))
    fore = float(np.median(strip[row(0.908):row(0.894)]))
    g = strip[ys + 2] - strip[ys - 2]
    k = int(np.argmin(g))
    dark = [int(y) for y in ys if strip[y] < 0.70 * fore]
    yd = int(ys[int(np.argmin(strip[ys]))])
    res["brow"].append({"side": sg, "forehead_light": round(fore, 1), "ridge_edge": round((bot - ys[k]) / Hpx, 4),
                        "darkest": round((bot - yd) / Hpx, 4), "darkest_light": round(float(strip[yd]), 1),
                        "band_top": round((bot - min(dark)) / Hpx, 4) if dark else None, "band_bottom": round((bot - max(dark)) / Hpx, 4) if dark else None,
                        "band_height": round((max(dark) - min(dark) + 1) / Hpx, 4) if dark else 0.0})
    c = int(round(axis + sg * 0.036 * Hpx))
    strip = lum[:, c - 3:c + 4].mean(axis=1)
    ys = np.arange(row(0.862), row(0.812))
    kb = int(np.argmax(strip[ys]))
    kd = kb + int(np.argmin(strip[ys[kb:]]))
    res["cheek"].append({"side": sg, "cheekbone_row": round((bot - ys[kb]) / Hpx, 4), "cheekbone_light": round(float(strip[ys[kb]]), 1),
                         "hollow_row": round((bot - ys[kd]) / Hpx, 4), "hollow_light": round(float(strip[ys[kd]]), 1),
                         "hollow_over_cheekbone": round(float(strip[ys[kd]] / max(1.0, strip[ys[kb]])), 3)})
chin = None
for k_, v_ in T.get("heights_frac_H", T).items() if isinstance(T.get("heights_frac_H", T), dict) else []:
    if k_ == "chin":
        chin = v_
res["chin"] = chin
for d in (0.006, 0.012, 0.020, 0.028, 0.036):
    if chin is None:
        break
    y = row(chin + d)
    xs = np.where(mask[y, int(axis - 0.08 * Hpx):int(axis + 0.08 * Hpx)])[0]
    # the run that holds the axis
    a0 = int(0.08 * Hpx)
    l = a0
    while l > 0 and mask[y, int(axis - 0.08 * Hpx) + l - 1]:
        l -= 1
    r = a0
    while r < 2 * a0 - 1 and mask[y, int(axis - 0.08 * Hpx) + r + 1]:
        r += 1
    res["outline"].append([round(chin + d, 4), round((r - l + 1) / Hpx, 4)])
json.dump(res, open(os.path.join(HERE, "sheet_face_r9.json"), "w"), indent=1)
print(json.dumps(res, indent=1))

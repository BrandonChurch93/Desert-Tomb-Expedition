"""King 7, in work: the sheet's scales measured by code (no line is drawn on any picture).

Finds the red drops on King 7's robe on the sheet, and from their centres takes the width of one scale
(drop to drop along a row, near the figure's axis where the robe faces the viewer) and the pitch of the rows.
Writes SCALES.md beside this file.  Run:  python3 pipeline/blender/gallery/kings/king7/measure_scales.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
M = json.load(open(os.path.join(HERE, "sheet_measure.json")))
im = np.asarray(Image.open(os.path.join(ROOT, M["sheet"])).convert("RGB")).astype(np.float32)
Hpx, ax, soles = M["H_px"], M["axis_col_px"], M["soles_row_px"]
x0, x1 = M["figure_columns_px"]
r, g, b = im[..., 0], im[..., 1], im[..., 2]
red = (r > 120) & (g < 0.55 * r) & (b < 0.5 * r)
lab, n = ndimage.label(red)
drops = []
for i, sl in enumerate(ndimage.find_objects(lab), 1):
    hh, ww = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
    area = int((lab[sl] == i).sum())
    if 12 <= area <= 400 and 0.5 < hh / max(ww, 1) < 2.0:
        cy, cx = ndimage.center_of_mass(lab[sl] == i)
        X, Y = sl[1].start + cx, sl[0].start + cy
        f = (soles - Y) / Hpx
        if x0 <= X <= x1 and 0.10 < f < 0.76:
            drops.append(((X - ax) / Hpx, f, area))
drops = np.array(drops)
out = {"drops_found": int(len(drops))}
for name, lo, hi in (("lower robe (0.12 to 0.50 H)", 0.12, 0.50), ("chest (0.60 to 0.76 H)", 0.60, 0.76)):
    d = drops[(drops[:, 1] > lo) & (drops[:, 1] < hi)]
    near = d[np.abs(d[:, 0]) < 0.075]  # near the axis: little foreshortening
    widths, pitches = [], []
    for x, f, _ in near:
        same = near[(np.abs(near[:, 1] - f) < 0.006) & (near[:, 0] > x + 0.008)]
        if len(same):
            widths.append(float((same[:, 0] - x).min()))
        nxt = near[(near[:, 1] > f + 0.008) & (np.abs(near[:, 0] - x) < 0.022)]  # the row above, half a scale aside
        if len(nxt):
            pitches.append(float((nxt[:, 1] - f).min()))
    out[name] = {"drops": int(len(d)), "scale_width_frac_H_median": round(float(np.median(widths)), 4) if widths else None,
                 "row_pitch_frac_H_median": round(float(np.median(pitches)), 4) if pitches else None,
                 "drop_diameter_frac_H_median": round(float(np.median(np.sqrt(d[:, 2] * 4 / np.pi)) / Hpx), 4) if len(d) else None}
json.dump(out, open(os.path.join(HERE, "sheet_scales.json"), "w"), indent=1)
with open(os.path.join(HERE, "SCALES.md"), "w") as fh:
    fh.write("# King 7, in work: the sheet's scales, measured by code\n\n")
    fh.write("Sheet `T-E`, third figure from the left. Fractions of H. MEASURED from the red drops' centres; no line was drawn.\n\n")
    fh.write("| where | drops found | one scale's width | row pitch | width over pitch | drop's diameter |\n|---|---|---|---|---|---|\n")
    for k, v in out.items():
        if isinstance(v, dict):
            w, p = v["scale_width_frac_H_median"], v["row_pitch_frac_H_median"]
            fh.write(f"| {k} | {v['drops']} | {w} | {p} | {round(w / p, 2) if w and p else 'n/a'} | {v['drop_diameter_frac_H_median']} |\n")
print(json.dumps(out, indent=1))

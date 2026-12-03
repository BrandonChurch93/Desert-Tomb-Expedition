"""King 7, round 10: the seam between the scales and the foot block on the sheet, by colour. No line is drawn on any picture.

python3 measure_seam.py  ->  prints JSON and writes sheet_seam.json

In each column of the scale fields the seam is the lowest pixel that is black inlay or red drop (not gold) between 0.085 and
0.135 H, read by colour: red by measure_sheet's own rule, black as light under 45 with the gold's warmth gone (R - B under 35).
Columns of the centre band (and one scale beside it, where the band's edge line confuses the reading) and the last 0.006 H at
each side are left out. The seam is given for four stretches, each one scale wide, at 0.048 and 0.072 H off the mid line.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as ms  # noqa: E402

Hpx, bot, axis, mask = ms.Hpx, ms.bot, ms.axis, ms.mask
im = ms.im[:, ms.cx0:ms.cx1]
R, G, B = im[..., 0], im[..., 1], im[..., 2]
lum = 0.2126 * R + 0.7152 * G + 0.0722 * B
inlay = ((R > 110) & (R - G > 70) & (R - B > 60)) | ((lum < 45) & (R - B < 35))
y0, y1 = int(round(bot - 0.135 * Hpx)), int(round(bot - 0.085 * Hpx))
pts = []
for a in np.arange(-0.082, 0.0825, 0.002):
    if abs(a) < 0.024:
        continue
    x = int(round(axis + a * Hpx))
    if not mask[y0:y1, x - 8:x + 8].all():
        continue
    col = inlay[y0:y1, x - 1:x + 2].any(axis=1)
    if col.any():
        pts.append((a, (bot - (y0 + int(np.where(col)[0].max()))) / Hpx))
pts = np.array(pts)
# a scale's lower arc ends higher between two scales than under one: over each stretch one scale wide (0.0245 H) the seam is the
# lowest tenth of the columns' readings
wins = []
for c in (-0.072, -0.048, 0.048, 0.072):
    sel = pts[np.abs(pts[:, 0] - c) <= 0.01225, 1]
    if len(sel) >= 6:
        wins.append((c, float(np.percentile(sel, 10))))
wins = np.array(wins)
inner, outer = wins[np.abs(wins[:, 0]) < 0.06, 1].mean(), wins[np.abs(wins[:, 0]) > 0.06, 1].mean()
out = {"columns": int(len(pts)), "seam_by_stretch": [[round(float(c), 3), round(float(h), 4)] for c, h in wins],
       "seam_0.048_off_the_middle": round(float(inner), 4), "seam_0.072_off_the_middle": round(float(outer), 4),
       "rise_from_0.048_to_0.072": round(float(outer - inner), 4), "left_to_right": round(float(wins[wins[:, 0] > 0, 1].mean() - wins[wins[:, 0] < 0, 1].mean()), 4)}
json.dump(out, open(os.path.join(HERE, "sheet_seam.json"), "w"), indent=1)
print(json.dumps(out))

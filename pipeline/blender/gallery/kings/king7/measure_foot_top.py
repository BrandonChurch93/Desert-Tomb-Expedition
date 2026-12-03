"""King 7, round 9: the foot form's top on the sheet, measured by code. No line is drawn on any picture.

python3 measure_foot_top.py  ->  sheet_foot_top.json and FOOT_TOP.md

Three things the outline's rows (measure_feet.py) do not give:
  1. the seam between the robe's scales and the foot form, column by column (the height of the lowest dark pixel of the
     scale field in that column), so the seam's curve across the front;
  2. the ridge where the form's sloped front meets the upright band at the floor, column by column (the row at which the
     light rises most sharply going down, between 0.012 and 0.055 H), so the ridge's curve across the front;
  3. the light down the form on four columns, every 0.004 H (where the form turns, the light changes).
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
cols = [-0.075, -0.06, -0.045, -0.03, 0.03, 0.045, 0.06, 0.075]
res = {"seam": [], "ridge": [], "light_down": []}
for a in cols:
    c = int(round(axis + a * Hpx))
    strip = lum[:, c - 2:c + 3].mean(axis=1)
    # seam: going up from 0.06 H, the first row darker than 45 % of the gold just below it
    gold = float(np.median(strip[row(0.085):row(0.055)]))
    seam = None
    for y in range(row(0.07), row(0.16), -1):
        if strip[y] < 0.45 * gold:
            seam = (bot - y) / Hpx
            break
    res["seam"].append([a, None if seam is None else round(seam, 4), round(gold, 1)])
    # ridge: the sharpest rise of light going down, between 0.055 and 0.012 H (smoothed over 3 rows)
    ys = np.arange(row(0.055), row(0.012))
    sm = np.convolve(strip, np.ones(3) / 3, mode="same")
    g = sm[ys + 2] - sm[ys - 2]
    k = int(np.argmax(g))
    res["ridge"].append([a, round((bot - ys[k]) / Hpx, 4), round(float(g[k]), 1)])
for a in (-0.06, -0.03, 0.03, 0.06):
    c = int(round(axis + a * Hpx))
    strip = lum[:, c - 3:c + 4].mean(axis=1)
    res["light_down"].append([a, [[round(float(f), 3), round(float(strip[row(float(f))]), 0)] for f in np.arange(0.004, 0.1041, 0.004)]])
json.dump(res, open(os.path.join(HERE, "sheet_foot_top.json"), "w"), indent=1)
md = ["# King 7: the foot form's top on the sheet, measured by code (round 9)", "",
      "Fractions of H; across is from the figure's axis (sheet left is negative).", "",
      "| across | seam (lowest dark of the scale field) | ridge (sharpest rise of light, 0.012 to 0.055 H) | rise |", "|---|---|---|---|"]
for (a, s, _), (_, r, g) in zip(res["seam"], res["ridge"]):
    md.append(f"| {a:+.3f} | {'none' if s is None else f'{s:.4f}'} | {r:.4f} | {g:.0f} |")
md += ["", "Light down the form (luminance 0 to 255) on four columns:", ""]
for a, rows in res["light_down"]:
    md.append(f"- {a:+.3f}: " + ", ".join(f"{f:.3f}: {l:.0f}" for f, l in rows))
open(os.path.join(HERE, "FOOT_TOP.md"), "w").write("\n".join(md) + "\n")
print("\n".join(md))

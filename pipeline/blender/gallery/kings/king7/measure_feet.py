"""King 7: the foot block on the sheet, measured by code. No line is drawn on any picture.

python3 measure_feet.py   ->  sheet_feet.json, FEET.md (the sheet's part; measure_built.py adds the mesh beside it)

From the figure's mask of measure_sheet.py: both edges row by row below the hem, the lower edge column by column
(where it is worn or chipped), and the light across the block (two masses under one skin show as two bright
runs with a darker run between them).
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as ms  # noqa: E402  (measures the sheet again, the same numbers)

hem = ms.out["heights_frac_H"]["hem"] if hasattr(ms, "out") else json.load(open(os.path.join(HERE, "sheet_measure.json")))["heights_frac_H"]["hem"]
Hpx, bot, axis = ms.Hpx, ms.bot, ms.axis
mask, lum = ms.mask, ms.sub_lum
res = {"hem_frac_H": hem, "rows": [], "lower_edge": [], "light_across": []}
for f in [0.003, 0.006, 0.010, 0.015, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.10, round(hem, 3)]:
    y = ms.row_at(f)
    xs = np.where(mask[y])[0]
    res["rows"].append([f, round((xs[0] - axis) / Hpx, 4), round((xs[-1] - axis) / Hpx, 4), round((xs[-1] - xs[0] + 1) / Hpx, 4)])
# the lower edge: the last row of the figure in each column, as height above the soles
for a in np.arange(-0.085, 0.1051, 0.01):
    c = int(round(axis + a * Hpx))
    ys = np.where(mask[:, c])[0]
    res["lower_edge"].append([round(float(a), 3), round((bot - ys[-1]) / Hpx, 4) if len(ys) else None])
# light across the block at five heights, in nine runs from the left edge to the right
for f in (0.015, 0.03, 0.05, 0.07, 0.09):
    y = ms.row_at(f)
    xs = np.where(mask[y])[0]
    band = lum[y - 2:y + 3, xs[0]:xs[-1] + 1].mean(axis=0)
    runs = [round(float(r.mean()), 1) for r in np.array_split(band, 9)]
    res["light_across"].append([f, runs])
# light down the block: mean of each row between the edges, every 0.005 H
res["light_down"] = []
for f in np.arange(0.005, hem + 0.011, 0.005):
    y = ms.row_at(float(f))
    xs = np.where(mask[y])[0]
    res["light_down"].append([round(float(f), 3), round(float(lum[y, xs[0] + 4:xs[-1] - 3].mean()), 1)])
json.dump(res, open(os.path.join(HERE, "sheet_feet.json"), "w"), indent=1)
md = ["# King 7: the foot block on the sheet, measured by code", "",
      f"Fractions of H; across is from the figure's axis (sheet left is negative). The hem lies at {hem:.3f} H.", "",
      "| height | left edge | right edge | width |", "|---|---|---|---|"]
md += [f"| {f:.3f} | {a:+.4f} | {b:+.4f} | {w:.4f} |" for f, a, b, w in res["rows"]]
md += ["", "Lower edge, column by column (height of the last row of the figure above the soles):", "",
       "| across | " + " | ".join(f"{a:+.3f}" for a, _ in res["lower_edge"]) + " |", "|---|" + "---|" * len(res["lower_edge"]),
       "| height | " + " | ".join("none" if h is None else f"{h:.4f}" for _, h in res["lower_edge"]) + " |", "",
       "Light across the block (mean luminance 0 to 255, nine runs from the left edge to the right):", "",
       "| height | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |", "|---|---|---|---|---|---|---|---|---|---|"]
md += [f"| {f:.3f} | " + " | ".join(f"{r:.0f}" for r in runs) + " |" for f, runs in res["light_across"]]
md += ["", "Light down the block (mean luminance of each row): " + ", ".join(f"{f:.3f}: {l:.0f}" for f, l in res["light_down"]), ""]
open(os.path.join(HERE, "FEET.md"), "w").write("\n".join(md))
print("\n".join(md))

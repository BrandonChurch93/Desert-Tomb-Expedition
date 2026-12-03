"""King 2: the scales across the robe's front on the sheet T-D, third pass, by code (no picture is opened for the eye).

Between each pair of gold rim rows a few pixel rows are read across the robe. Each pixel is named gold, red, green
or blue by its hue; a scale is a run of one stone colour at least MIN_RUN pixels long, parted from the next by gold
or by a change of colour (the sheet's colours go in even turn). Writes sheet_table_3.json.

  python3 pipeline/blender/gallery/kings/king2/measure_sheet_3.py
"""
import json, os, sys
import numpy as np
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as M   # the first pass: masks and the figure's frame

MIN_RUN = 9
inlay, gold, CX, Hpx = M.inlay, M.gold, M.CX, M.Hpx
hue, sat, val = M.Hh, M.S, M.V
cls = np.zeros(hue.shape, dtype=np.int8)                 # 0 none, 1 red, 2 green, 3 blue
stone = M.main & ~gold & (val > 0.10)
cls[stone & ((hue < 22) | (hue > 335)) & (sat > 0.35)] = 1
cls[stone & (hue > 75) & (hue < 185)] = 2
cls[stone & (hue >= 185) & (hue < 290)] = 3

# the gold rim rows down the robe's centre strip, as in the second pass
strip = (inlay[:, CX - 40:CX + 40] & ~gold[:, CX - 40:CX + 40]).mean(1)
sm = ndimage.uniform_filter1d(strip, 5)
ys = range(M.y_arm_bot + 5, M.y_hem + 1)
dips = [y for y in ys if sm[y] < sm[y - 1] and sm[y] <= sm[y + 1] and sm[y] < 0.8 * np.median(sm[M.y_arm_bot:M.y_hem])]
rims = [d for i, d in enumerate(dips) if i == 0 or d - dips[i - 1] > 14]


def scales_on(y):
    a, b = M.span(y)
    line = ndimage.median_filter(cls[y, a:b + 1], size=5)
    runs, cur, n = [], 0, 0
    for c in list(line) + [0]:
        if c == cur and c != 0:
            n += 1
        else:
            if cur != 0 and n >= MIN_RUN:
                runs.append(n)
            cur, n = c, (1 if c != 0 else 0)
    return len(runs), (b - a + 1), runs


rows = []
for y0, y1 in zip(rims[:-1], rims[1:]):
    counts, widths, lens = [], [], []
    for t in (0.35, 0.45, 0.55, 0.65):
        n, wd, runs = scales_on(int(round(y0 + t * (y1 - y0))))
        counts.append(n); widths.append(wd); lens += runs
    rows.append({"height": M.f(0.5 * (y0 + y1)), "scales_across": float(np.median(counts)), "counts": counts,
                 "robe_width_px": float(np.median(widths)), "scale_run_px_median": float(np.median(lens)) if lens else None})
across = [r["scales_across"] for r in rows]
pitch_across = [r["robe_width_px"] / r["scales_across"] for r in rows if r["scales_across"] > 0]
out = {"rim_rows": len(rims), "rows": rows, "scales_across_median": float(np.median(across)), "scales_across_min": float(min(across)),
       "scales_across_max": float(max(across)), "scale_pitch_across_px_median": float(np.median(pitch_across)),
       "scale_pitch_across_fraction_of_H": round(float(np.median(pitch_across)) / Hpx, 4),
       "row_pitch_fraction_of_H": round(float(np.median(np.diff(rims))) / Hpx, 4), "min_run_px": MIN_RUN}
json.dump(out, open(os.path.join(HERE, "sheet_table_3.json"), "w"), indent=2)
print(json.dumps({k: v for k, v in out.items() if k != "rows"}))
print([(r["height"], r["counts"], r["robe_width_px"], r["scale_run_px_median"]) for r in rows])

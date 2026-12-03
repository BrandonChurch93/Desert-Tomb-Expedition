"""King 3: the upper arm's width measured on the maps still as it is measured on the sheet (measure_sheet.py):
the gold run from the figure's outer edge to the first teal, at the middle row of the upper arm, in fractions
of H. The mesh table's number (build_king3.py) takes the robe's farthest vertex at that row, which also counts
robe that lies hidden under the arm; this one counts only what the front view shows. Nothing is drawn.

  python3 pipeline/blender/gallery/kings/king3/measure_still_arm.py <maps still, front> [z_mid as a fraction of H]
"""
import json
import sys

import numpy as np
from PIL import Image

im = np.asarray(Image.open(sys.argv[1]).convert("RGB"), dtype=np.float64)
zmid = float(sys.argv[2]) if len(sys.argv) > 2 else 0.596
r, g, b = im[..., 0], im[..., 1], im[..., 2]
gold = (r > 90) & (r > 1.15 * b) & (r >= g)
teal = (g > 1.12 * r) & (b > 1.02 * r) & (g > 60)
fig = gold | teal
cols = np.where(fig.sum(axis=0) > 3)[0]
cx0, cx1 = cols.min(), cols.max()
rows = np.where(fig[:, cx0:cx1 + 1].sum(axis=1) > 3)[0]
top = rows.min()
# the soles: the last row of the figure above the pedestal (the pedestal is grey, not gold)
bot = rows.max()
Hpx = bot - top
y = int(round(bot - zmid * Hpx))
out = {"H_px": int(Hpx), "row": y}
res = {"r": [], "l": []}
for yy in range(y - 12, y + 13):
    xs = np.where(fig[yy])[0]
    ts = np.where(teal[yy])[0]
    if len(xs) and len(ts):
        res["r"].append((xs.max() - ts.max()) / Hpx)
        res["l"].append((ts.min() - xs.min()) / Hpx)
        out["outer_half_w_r"] = round(float((xs.max() - 0.5 * (cx0 + cx1)) / Hpx), 4)
out["upper_arm_w(viewer_right, mid), on the still"] = round(float(np.median(res["r"])), 4)
out["upper_arm_w(viewer_left, mid), on the still"] = round(float(np.median(res["l"])), 4)
print(json.dumps(out))

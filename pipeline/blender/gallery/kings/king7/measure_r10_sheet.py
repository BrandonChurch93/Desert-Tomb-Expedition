"""King 7, round 10: the scorpion against the cap, and the daggers' colour, sheet against mesh. No line is drawn on any picture.

python3 measure_r10_sheet.py [build folder]  ->  prints JSON; with no folder it reads out/work/king7 and writes sheet_r10.json

  scorpion: the sheet's figure mask, row by row from the dome's top to the pincer tips (0.960 to 0.998 H): the span from the
            leftmost to the rightmost pixel of the figure, and how many pixels of that row are figure (its filled breadth).
            The mesh the same way: its triangles are filled into an empty mask of the sheet's own scale (1223 px to H), seen
            from the front. Against the cap: the cap's breadth at the ring (the outline at 0.915 H) and its height (ring's lower
            edge to dome top, from the build's landmarks).
  daggers:  along each blade's own line (from the fist to the sheet's tip), the sRGB median of the sheet's pixels on the blade
            (35 to 90 % of the way, within 0.004 H of the line) and just over the fist (the hilt's end, 12 to 24 %).
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
sys.path.insert(0, HERE)
import measure_sheet as ms  # noqa: E402

Hpx, bot, axis, mask = ms.Hpx, ms.bot, ms.axis, ms.mask
folder = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, "out", "work", "king7")
g = np.load(os.path.join(folder, "geom.npz"))
lmk = json.load(open(os.path.join(folder, "built_landmarks.json")))
v, tr, H = g["verts"], g["tris"], 3.5
S = Hpx / H
im = Image.new("1", (int(1.2 * Hpx), int(1.1 * Hpx)), 0)
dr = ImageDraw.Draw(im)  # an empty mask of the mesh's own front view, for counting only
cx, by = im.size[0] // 2, im.size[1] - 20
for t in tr:
    dr.polygon([(cx + v[i, 0] * S, by - v[i, 2] * S) for i in t], fill=1)
mm = np.asarray(im)
rows = []
for f in np.arange(0.960, 0.9985, 0.004):
    ys, ym = int(round(bot - f * Hpx)), int(round(by - f * Hpx))
    a = np.where(mask[ys, int(axis - 0.1 * Hpx):int(axis + 0.1 * Hpx)])[0]
    b = np.where(mm[ym, int(cx - 0.1 * Hpx):int(cx + 0.1 * Hpx)])[0]
    rows.append({"height": round(float(f), 3), "sheet_span": round((a.max() - a.min() + 1) / Hpx, 4) if len(a) else 0, "sheet_filled": round(len(a) / Hpx, 4),
                 "mesh_span": round((b.max() - b.min() + 1) / Hpx, 4) if len(b) else 0, "mesh_filled": round(len(b) / Hpx, 4)})
cap_row = int(round(bot - 0.915 * Hpx))
a = np.where(mask[cap_row, int(axis - 0.15 * Hpx):int(axis + 0.15 * Hpx)])[0]
b = np.where(mm[int(round(by - 0.915 * Hpx)), int(cx - 0.15 * Hpx):int(cx + 0.15 * Hpx)])[0]
top_s = min(r for r in range(int(bot - 1.02 * Hpx), int(bot - 0.9 * Hpx)) if mask[r, int(axis - 0.1 * Hpx):int(axis + 0.1 * Hpx)].any())
top_m = min(r for r in range(mm.shape[0]) if mm[r].any())
out = {"scorpion_rows": rows,
       "cap_breadth_at_ring": {"sheet": round((a.max() - a.min() + 1) / Hpx, 4), "mesh": round((b.max() - b.min() + 1) / Hpx, 4)},
       "cap_height_ring_to_dome_top_mesh": round((lmk["dome_top"] - lmk["ring_b"]) / H, 4),
       "pincer_tips": {"sheet": round((bot - top_s) / Hpx, 4), "mesh": round((by - top_m) / Hpx, 4)},
       "filled_sum_above_dome": {"sheet": round(sum(r["sheet_filled"] for r in rows), 4), "mesh": round(sum(r["mesh_filled"] for r in rows), 4)}}
img = ms.im[:, ms.cx0:ms.cx1]  # the figure's own columns, as the mask has them
out["daggers_sheet"] = {}
if img is not None:
    for side, key in (("r", "sheet_right"), ("l", "sheet_left")):
        fist, tip = np.array(lmk["fists"][side]), np.array(lmk["blade_tips"][side])
        p0, p1 = np.array([fist[0], fist[2]]) / H, np.array([tip[0], tip[2]]) / H
        d = p1 - p0
        n = np.array([-d[1], d[0]]) / np.linalg.norm(d)
        for name, s0, s1 in (("blade", 0.35, 0.90), ("over_the_fist", 0.12, 0.24)):
            px = []
            for s in np.linspace(s0, s1, 60):
                for o in np.linspace(-0.004, 0.004, 9):
                    q = p0 + d * s + n * o
                    px.append(img[int(round(bot - q[1] * Hpx)), int(round(axis + q[0] * Hpx))])
            out["daggers_sheet"][f"{name}_{side}"] = [int(c) for c in np.median(np.array(px), axis=0)]
print(json.dumps(out))
if len(sys.argv) < 2:
    json.dump(out, open(os.path.join(HERE, "sheet_r10.json"), "w"), indent=1)

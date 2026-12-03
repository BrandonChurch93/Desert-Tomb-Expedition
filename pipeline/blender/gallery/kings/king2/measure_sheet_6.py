"""King 2, sixth measuring pass on the sheet T-D (the lead's follow-up 9), by code; no mark is drawn.

  a  the moustache: its shape and place (where it starts under the nose, its outer corner, its hanging ends)
  b  the sickle's blade: its median colour

  python3 pipeline/blender/gallery/kings/king2/measure_sheet_6.py     -> sheet_table_6.json

The moustache on the sheet is pale blue stone flecked with gold: it is neither the face's gold (strong colour,
red about 100 of 255 over blue) nor the beard's blue (blue over red). Its pixels are taken, after a 7 px mean, as:
of the figure, red over blue by less than 72, red not under blue, not dark (value over 0.30); in the face's rows between the nose and
the beard's upper middle. Per row of the picture the runs of such pixels at least 4 px long are read to either
side of the face's middle line. Lengths are parts of H; x is from the face's middle line.
"""
import json, os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as M

rgb = np.asarray(Image.open(M.SHEET).convert("RGB"))[M.Y0:M.Y1, M.X0:M.X1].astype(float)
sm = ndimage.uniform_filter(rgb, size=(7, 7, 1))     # the gold flecks in the stone are averaged in
r, g, b = sm[..., 0], sm[..., 1], sm[..., 2]
mx, mn = sm.max(2), sm.min(2)
sat = (mx - mn) / np.maximum(mx, 1e-6)
Hpx, y_sole = M.Hpx, M.y_sole
row = lambda fz: int(round(y_sole - fz * Hpx))
# the face's middle line: the middle of the head's width between the eyes and the nose
ys = slice(row(0.90), row(0.86))
cols = np.where(M.main[ys].all(axis=0))[0]
cols = cols[np.abs(cols - M.CX) < 0.09 * Hpx]
cx = 0.5 * (cols.min() + cols.max())
mo = M.main & (r - b < 72) & (r >= b - 4) & (mx > 0.30 * 255)
out = {"face_middle_px_from_figure_centre": round(float(cx - M.CX), 1), "rows": []}
half = {}
for fz in np.arange(0.856, 0.798, -0.002):
    y = row(fz)
    rec = {"f": round(float(fz), 3)}
    for name, sg in (("left", -1), ("right", 1)):
        xs = [x for x in range(4, int(0.05 * Hpx)) if mo[y, int(round(cx + sg * x))]]
        runs, s, p = [], None, None
        for x in xs + [10 ** 6]:
            if s is None:
                s = x
            elif x != p + 1:
                if p - s + 1 >= 4:
                    runs.append((s, p))
                s = x
            p = x
        if runs:
            a = max(runs, key=lambda q: q[1] - q[0])
            rec[name] = [round(a[0] / Hpx, 4), round(a[1] / Hpx, 4)]
            half.setdefault(name, []).append((float(fz), a[0] / Hpx, a[1] / Hpx))
    out["rows"].append(rec)
# the rows' colours themselves, a 5 px mean every 6 px across the face, for reading the path by hand
s5 = ndimage.uniform_filter(rgb, size=(5, 5, 1))
out["row_samples_srgb"] = {"%.3f" % fz: {str(x): [int(v) for v in s5[row(fz), int(round(cx)) + x]] for x in range(-48, 49, 6)}
                           for fz in (0.852, 0.848, 0.844, 0.840, 0.836, 0.832, 0.826, 0.815, 0.805)}
# Read from those rows (px from the middle line; 1 px = 0.00086 H): 0.848: 12 to 30; 0.844: 24 to 42; 0.840: 30 to 42;
# 0.836 and 0.832: 24 to 36; the hanging end's dark tip at 0.805: 30 to 36. The nostrils' shadow: 0.855 to 0.850.
out["moustache_path_read_from_rows"] = {"start": [0.008, 0.850], "corner": [0.034, 0.840], "end_tip": [0.029, 0.805],
                                        "nose_base": 0.852, "note": "read by hand from row_samples_srgb; the runs in rows are noisy"}
mm = np.zeros_like(mo); mm[row(0.856):row(0.798), int(cx - 0.05 * Hpx):int(cx + 0.05 * Hpx)] = True
out["moustache_median_srgb"] = [int(v) for v in np.median(rgb[mo & mm], axis=0)]

# b. the blade: left of the cape, between the blade's bottom and the tip's top. It is not in the figure's own mask
# (it is pale against the backdrop), so: far from the backdrop's colour and weak in colour.
t = json.load(open(os.path.join(HERE, "sheet_table.json")))
hf = t["heights_fraction_of_H"]
back = np.median(rgb[row(0.86):row(0.80), int(M.CX - 0.15 * Hpx):int(M.CX - 0.10 * Hpx)].reshape(-1, 3), axis=0)
bl = np.zeros_like(mo)
bl[row(hf["sickle_tip_top"]):row(hf["sickle_blade_bottom"]), int(M.CX - 0.20 * Hpx):int(M.CX - 0.125 * Hpx)] = True
s3 = ndimage.uniform_filter(rgb, size=(3, 3, 1))
sat3 = (s3.max(2) - s3.min(2)) / np.maximum(s3.max(2), 1e-6)
blade = bl & (np.abs(s3 - back).sum(axis=2) > 60) & (sat3 < 0.25)
blade = ndimage.binary_erosion(blade, iterations=1)
out["backdrop_by_the_blade_srgb"] = [int(v) for v in back]
sat = sat3
px = rgb[blade]
out["blade"] = {"pixels": int(blade.sum()), "median_srgb": [int(v) for v in np.median(px, axis=0)],
                "p10_srgb": [int(v) for v in np.percentile(px, 10, axis=0)], "p90_srgb": [int(v) for v in np.percentile(px, 90, axis=0)],
                "saturation_median": round(float(np.median(sat[blade])), 3)}
json.dump(out, open(os.path.join(HERE, "sheet_table_6.json"), "w"), indent=1)
print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1))
for q in out["rows"]:
    print(q)

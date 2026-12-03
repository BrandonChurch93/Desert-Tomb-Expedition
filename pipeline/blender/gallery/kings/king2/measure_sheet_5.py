"""King 2, fifth measuring pass on the sheet T-D (the lead's follow-up 8), by code; no mark is drawn.

  a  the right horn at its root: the mask's run down from its top edge in the columns just outside the cap
     (horn_root.py reads the mesh's mask the same way, through measure_horn_mesh.py)
  b  the ridges across the horn: the sheet's brightness along the first turn's centre line (HORN_PTS of
     build_king2.py, its first six points), the slow change taken off, the ridges counted as its peaks
  c  the eyes: what share of the eyes' box is gold, blue, pale or dark (is there an inlay of another colour?)

  python3 pipeline/blender/gallery/kings/king2/measure_sheet_5.py     -> sheet_table_5.json
"""
import json, os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as M
import horn_root as HR
import horn_stations as HS

main, gold, CX, Hpx, y_sole = M.main, M.gold, M.CX, M.Hpx, M.y_sole
rgb = np.asarray(Image.open(M.SHEET).convert("RGB"))[M.Y0:M.Y1, M.X0:M.X1].astype(np.float32)
out = {}

half_cap = int(0.5 * M.cap_w_top) + 3
# The figure's own mask (measure_sheet.py) leaves out the horn's brightest pixels (its pale highlight at the root), so
# the root is read from a mask of all that is not the backdrop: more than 40 levels from the backdrop's median colour.
bg = np.median(rgb[int(y_sole - 1.0 * Hpx) - 10:int(y_sole - 0.98 * Hpx), CX + int(0.19 * Hpx):CX + int(0.21 * Hpx)].reshape(-1, 3), axis=0)
notbg = np.abs(rgb - bg).max(axis=2) > 40
m = np.zeros_like(main); m[:M.y_brow + 12, CX + half_cap:] = (main | notbg)[:M.y_brow + 12, CX + half_cap:]
out["backdrop_srgb"] = [int(v) for v in bg]
out["horn_root"] = HR.root(m, CX, Hpx, y_sole)
st = HS.stations(ndimage.binary_fill_holes(m), CX, Hpx, y_sole)
out["horn_stations_with_this_mask"] = {k: v for k, v in st.items() if k[0] in "12345" or k in ("top", "bottom", "reach", "area_front_H2")}

# b. ridges
PTS = [(0.045, 0.968), (0.066, 0.980), (0.090, 0.9865), (0.109, 0.977), (0.1185, 0.962), (0.119, 0.946)]
def cr(p0, p1, p2, p3, t):
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
c = [np.array(p) for p in PTS]; c = [c[0] * 2 - c[1]] + c + [c[-1] * 2 - c[-2]]
line = np.array([cr(c[i - 1], c[i], c[i + 1], c[i + 2], j / 60) for i in range(2, len(c) - 2) for j in range(60)])   # from the cap's side on
seg = np.hypot(*np.diff(line, axis=0).T); s = np.concatenate([[0], np.cumsum(seg)])
u = np.arange(0, s[-1], 0.25 / Hpx)                      # a sample every quarter pixel along the line
xs = np.interp(u, s, line[:, 0]); zs = np.interp(u, s, line[:, 1])
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
res = {}
for name, off in (("centre", 0.0), ("outer third", 0.007), ("inner third", -0.007)):
    # offset across the horn: away from the first turn's middle (0.094, 0.955)
    dx, dz = xs - 0.094, zs - 0.955; n = np.hypot(dx, dz)
    px = CX + (xs + off * dx / n) * Hpx; py = y_sole - (zs + off * dz / n) * Hpx
    v = ndimage.map_coordinates(lum, [py, px], order=1)
    hi = v - ndimage.gaussian_filter1d(v, 14.0)          # the slow change (3.5 px) taken off
    hi = ndimage.gaussian_filter1d(hi, 1.6)
    pk = [i for i in range(1, len(hi) - 1) if hi[i] > hi[i - 1] and hi[i] >= hi[i + 1] and hi[i] > 0.25 * hi.std()]
    res[name] = {"ridges": len(pk), "length_H": round(float(u[-1]), 4), "pitch_H": round(float(u[-1]) / max(1, len(pk)), 5),
                 "pitch_px": round(float(u[-1]) * Hpx / max(1, len(pk)), 2)}
out["horn_ridges_first_turn"] = res
out["horn_ridge_pitch_H_median"] = float(np.median([r["pitch_H"] for r in res.values()]))

# c. the eyes' box
hue, sat, val = M.Hh, M.S, M.V
for name, sg in (("right_eye_of_picture", 1), ("left_eye_of_picture", -1)):
    x0, x1 = sorted((CX + sg * int(0.012 * Hpx), CX + sg * int(0.042 * Hpx)))
    y0, y1 = M.y_eyes - int(0.006 * Hpx), M.y_eyes + int(0.006 * Hpx)
    box = np.zeros_like(main); box[y0:y1 + 1, x0:x1 + 1] = True
    n = box.sum()
    out["eye_box_" + name] = {"gold": round(float((gold & box).sum() / n), 3), "blue": round(float((M.blue & box).sum() / n), 3),
                              "pale (sat < 0.2, val > 0.6)": round(float((box & (sat < 0.2) & (val > 0.6)).sum() / n), 3),
                              "dark (val < 0.2)": round(float((box & (val < 0.2)).sum() / n), 3),
                              "median_srgb": [int(q) for q in np.median(rgb[box], axis=0)]}
json.dump(out, open(os.path.join(HERE, "sheet_table_5.json"), "w"), indent=2)
print(json.dumps(out, indent=1))

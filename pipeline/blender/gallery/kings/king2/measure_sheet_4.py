"""King 2, fourth measuring pass on the sheet T-D (the lead's follow-up 6), by code; no mark is drawn.

  a  the right horn's thickness at five stations (horn_stations.py; the mesh is read the same way by measure_horn_mesh.py)
  b  the sheet's blue (beard, blue scales) and the moustache's colour, as median sRGB, beside the albedo map's
  c  the cape's scales: rows down the shoulder, scales across, the pitch across

  python3 pipeline/blender/gallery/kings/king2/measure_sheet_4.py     -> sheet_table_4.json
"""
import json, os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as M
import horn_stations as HS

main, gold, CX, Hpx, y_sole = M.main, M.gold, M.CX, M.Hpx, M.y_sole
rgb = np.asarray(Image.open(M.SHEET).convert("RGB"))[M.Y0:M.Y1, M.X0:M.X1]
out = {}

# a. the right horn
half_cap = int(0.5 * M.cap_w_top) + 3
m = np.zeros_like(main); m[:M.y_brow + 12, CX + half_cap:] = main[:M.y_brow + 12, CX + half_cap:]
m = ndimage.binary_fill_holes(m)          # a dark groove on the horn's top is not background
out["horn_right"] = HS.stations(m, CX, Hpx, y_sole)

# b. colours
def med(mask):
    px = rgb[mask]
    return [int(v) for v in np.median(px, axis=0)] if len(px) else None
hue, sat, val = M.Hh, M.S, M.V
beard = M.beard.copy(); beard[M.y_beard_bot + 1:] = False
core = ndimage.binary_erosion(beard, iterations=3)
out["sheet_beard_blue_srgb"] = med(core)
blue_sc = M.blue.copy(); blue_sc[:M.y_arm_bot + 5] = False
out["sheet_blue_scales_srgb"] = med(ndimage.binary_erosion(blue_sc, iterations=3))
# the moustache: the face's rows between the nose and the beard's upper middle, the middle columns
y0, y1 = M.y_eyes + 22, M.y_beard_top + 34
box = np.zeros_like(main); box[y0:y1, CX - 40:CX + 40] = True
out["moustache_box_rows"] = [M.f(y0), M.f(y1)]
out["moustache_box_share"] = {"gold": round(float((gold & box).sum() / box.sum()), 3), "blue": round(float((M.blue & box).sum() / box.sum()), 3)}
out["moustache_box_gold_srgb"] = med(gold & box); out["moustache_box_blue_srgb"] = med(M.blue & box)
grey = main & box & (sat < 0.25) & (val > 0.45)
out["moustache_box_pale_grey_share"] = round(float(grey.sum() / box.sum()), 3)
alb = os.path.join(M.REPO, "public/assets/gallery/kings/king2/king2_albedo.png")
if os.path.exists(alb):
    import colorsys
    a = np.asarray(Image.open(alb).convert("RGB")).reshape(-1, 3)
    f = a.astype(float) / 255
    mx, mn = f.max(1), f.min(1)
    bl = a[(f[:, 2] == mx) & (mx - mn > 0.12) & (f[:, 2] > f[:, 0] * 1.25)]
    cols, counts = np.unique(bl // 8, axis=0, return_counts=True)
    order = np.argsort(-counts)[:400]
    v = bl.sum(1)
    cut = 0.5 * (np.percentile(v, 10) + np.percentile(v, 95))
    out["albedo_blue_dark_group_srgb"] = [int(x) for x in np.median(bl[v < cut], axis=0)]
    out["albedo_blue_light_group_srgb"] = [int(x) for x in np.median(bl[v >= cut], axis=0)]
    out["albedo_blue_texels"] = [int((v < cut).sum()), int((v >= cut).sum())]

# c. the cape's scales. On the cape a row is of one colour, so neighbours are parted by their gold rims only:
# along a pixel row a scale is a run of stone (not gold) 6 to 45 px long between two rims. Rows of the picture are
# read between the shoulders' top and the fists' top, where the arms do not cover the cape; the beard's columns are
# left out and named. The pitch across is the median run plus the median rim between runs.
stone = main & ~gold & (val > 0.10)
stone[M.beard] = False
bx = np.where(M.beard.any(0))[0]
def runs(line, v=True):
    lab, n = ndimage.label(line == v)
    return [int((lab == k).sum()) for k in range(1, n + 1)]
across = {}
y_a, y_b = y_sole - int(0.760 * Hpx), y_sole - int(0.705 * Hpx)
for y in range(y_a, y_b, 3):
    a, b = M.span(y)
    line = stone[y, a:b + 1]
    r = [n for n in runs(line) if 6 <= n <= 45]
    inner = main[y, a:b + 1] & ~stone[y, a:b + 1]
    rim = [n for n in runs(inner) if n <= 6]
    if r:
        across[M.f(y)] = {"scales_seen": len(r), "run_px_median": float(np.median(r)), "rim_px_median": float(np.median(rim)) if rim else 0.0,
                          "cape_width": M.w(b - a + 1), "beard_width": M.w(int(bx.max() - bx.min() + 1))}
out["cape_across_by_height"] = across
pitch = [v["run_px_median"] + v["rim_px_median"] for v in across.values()]
out["cape_scale_pitch_across_fraction_of_H"] = round(float(np.median(pitch)) / Hpx, 4)
out["cape_scales_seen_across_median"] = float(np.median([v["scales_seen"] for v in across.values()]))
out["cape_scales_seen_across_max"] = max(v["scales_seen"] for v in across.values())
wd = float(np.median([v["cape_width"] for v in across.values()]))
out["cape_width_there_fraction_of_H"] = round(wd, 4)
out["cape_scales_across_if_no_beard_or_arm"] = round(wd / out["cape_scale_pitch_across_fraction_of_H"], 1)
# rows: down a column of each shoulder, the stone runs 8 px or longer between rims
rows = {}
for name, c0 in (("left_shoulder", CX - int(0.115 * Hpx)), ("right_shoulder", CX + int(0.115 * Hpx))):
    cnt, ln = [], []
    for c in range(c0 - 8, c0 + 9, 4):
        col = stone[M.y_cape_top:M.y_cape_bot + 1, c]
        r = [n for n in runs(col) if n >= 8]
        cnt.append(len(r)); ln += r
    rows[name] = {"rows_counted": cnt, "run_px_median": float(np.median(ln)) if ln else None}
out["cape_rows_down"] = rows
out["cape_height_fraction_of_H"] = [M.f(M.y_cape_top), M.f(M.y_cape_bot)]
json.dump(out, open(os.path.join(HERE, "sheet_table_4.json"), "w"), indent=2)
print(json.dumps({k: v for k, v in out.items() if k != "cape_across_by_height"}, indent=1))
print([(k, v["scales_seen"], v["run_px_median"], v["rim_px_median"]) for k, v in across.items()])

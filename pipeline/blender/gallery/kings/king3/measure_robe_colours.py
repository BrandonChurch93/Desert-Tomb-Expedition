"""King 3: the robe's colours on the sheet and in the albedo map, by code (the lead's mail of Dec 3, 2026, 10:18 MST, point 5).

Sheet: three patches of the robe that nothing crosses (chest, the viewer's left below the fists, the viewer's right
below the fists); each pixel is sorted by hue into field (turquoise), red, or line (gold and its shadow), as
measure_lattice.py sorts them; the median sRGB of each class, by patch and over all three together.
Albedo: finish_king3.py writes the median sRGB of the map's texels by its own masks (stone, red stud, gold cord) to
robe_albedo.json. Nothing is drawn on the sheet.

  python3 measure_robe_colours.py   ->  robe_colours.json
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[4]
S = json.loads((HERE / "sheet_table.json").read_text())
fr = S["_frame"]
PATCHES = {"chest": (0.585, 0.655, -0.015, 0.045), "low_left": (0.22, 0.42, -0.070, -0.012), "low_right": (0.30, 0.44, 0.02, 0.07)}   # y0, y1, x0, x1 in H

im = np.asarray(Image.open(REPO / "references" / "approved" / "Desert Tomb Expedition - DS K1 - 2720x1530.png").convert("RGB")).astype(np.float64) / 255.0
cx, soles, hp = fr["centre_x_px"], fr["soles_row_px"], fr["H_px"]


def sort(p):
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    mx, mn = p.max(axis=-1), p.min(axis=-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    d = np.maximum(mx - mn, 1e-6)
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60.0
    field = (hue > 120) & (hue < 220) & (sat > 0.12)
    red = ((hue < 14) | (hue > 335)) & (sat > 0.45)
    line = ~field & ~red
    lum = p @ np.array([0.2126, 0.7152, 0.0722])
    face = line & (lum > np.median(lum[line]))      # the cord's lit face: the brighter half of the line's pixels (the other half is its shadow)
    return {"field": field, "red": red, "line": line, "line_face(brighter half)": face}


med = lambda a: [int(round(float(v) * 255)) for v in np.median(a, axis=0)] if len(a) else None
sheet, pool = {}, {"field": [], "red": [], "line": [], "line_face(brighter half)": []}
for name, (y0, y1, x0, x1) in PATCHES.items():
    p = im[int(round(soles - y1 * hp)):int(round(soles - y0 * hp)), int(round(cx + x0 * hp)):int(round(cx + x1 * hp))]
    m = sort(p)
    sheet[name] = {k: med(p[v]) for k, v in m.items()}
    for k, v in m.items():
        pool[k].append(p[v])
sheet["all_three"] = {k: med(np.concatenate(v)) for k, v in pool.items()}
out = {"patches_H(y0, y1, x0, x1)": PATCHES, "sheet_median_srgb": sheet, "sheet_table_colours": S.get("_colours_srgb")}
ap = HERE / "robe_albedo.json"
if ap.exists():
    A = json.loads(ap.read_text())
    out["albedo_median_srgb"] = A
    out["difference_srgb(albedo - sheet, all three patches)"] = {k: [a - s for a, s in zip(A[k], sheet["all_three"][k])] for k in ("field", "red") if A.get(k)}
    out["difference_srgb(albedo - sheet, all three patches)"]["line(albedo) - line_face(sheet)"] = [a - s for a, s in zip(A["line"], sheet["all_three"]["line_face(brighter half)"])]
# the world: stills of the view gallery.king3.close (2720x1530), each named on the command line as name=path. The robe's part
# of the frame (rows 560 to 1100, columns 1380 to 1600) is sorted by hue: field = yellow-green to blue (60 to 220 deg), the rest = lines.
import sys
for arg in sys.argv[1:]:
    name, path = arg.split("=", 1)
    w = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)[560:1100, 1380:1600] / 255.0
    mx, mn = w.max(axis=-1), w.min(axis=-1)
    d = np.maximum(mx - mn, 1e-6)
    hue = np.where(mx == w[..., 0], ((w[..., 1] - w[..., 2]) / d) % 6, np.where(mx == w[..., 1], (w[..., 2] - w[..., 0]) / d + 2, (w[..., 0] - w[..., 1]) / d + 4)) * 60.0
    f = (hue > 60) & (hue < 220) & ((mx - mn) / np.maximum(mx, 1e-6) > 0.12)
    out.setdefault("world_close_still", {})[name] = {"field": med(w[f]), "field_hue_deg": round(float(np.median(hue[f])), 1), "field_share": round(float(f.mean()), 3), "not_field": med(w[~f])}
hue_of = lambda c: round(float((np.arctan2(np.sqrt(3) * (c[1] - c[2]), 2 * c[0] - c[1] - c[2]) * 180 / np.pi) % 360), 1)
out["hue_deg"] = {"sheet_field": hue_of(sheet["all_three"]["field"])}
(HERE / "robe_colours.json").write_text(json.dumps(out, indent=1) + "\n")
print(json.dumps(out)[:1600])

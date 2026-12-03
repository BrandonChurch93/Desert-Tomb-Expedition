"""King 2, seventh measuring pass on the sheet T-D (the lead's follow-up 10), by code; no mark is drawn.

  a  the blues alone: of the beard, the moustache's box and the blue scales, the pixels whose hue lies between 200
     and 260 degrees: their median sRGB and their median saturation (HSV: 1 - min / max)
  b  the fingers' thickness: down the fist that holds the rod, the dark partings between the four fingers

  python3 pipeline/blender/gallery/kings/king2/measure_sheet_7.py     -> sheet_table_7.json
"""
import json, os, sys
import numpy as np
from scipy import ndimage
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as M

rgb = np.asarray(Image.open(M.SHEET).convert("RGB"))[M.Y0:M.Y1, M.X0:M.X1].astype(float)
mx, mn = rgb.max(2), rgb.min(2)
sat = (mx - mn) / np.maximum(mx, 1e-6)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
dl = np.maximum(mx - mn, 1e-6)
hue = np.where(mx == r, ((g - b) / dl) % 6, np.where(mx == g, (b - r) / dl + 2, (r - g) / dl + 4)) * 60.0
blue_hue = (hue >= 200) & (hue <= 260) & (mx - mn > 8)
out = {}

def blue_of(mask, name):
    m = mask & blue_hue
    px = rgb[m]
    out[name] = {"pixels_in_part": int(mask.sum()), "pixels_blue_hue": int(m.sum()),
                 "median_srgb": [int(v) for v in np.median(px, axis=0)] if len(px) else None,
                 "median_saturation": round(float(np.median(sat[m])), 3) if len(px) else None,
                 "median_hue_deg": round(float(np.median(hue[m])), 1) if len(px) else None}

beard = M.beard.copy(); beard[M.y_beard_bot + 1:] = False
blue_of(ndimage.binary_erosion(beard, iterations=3), "beard")
blue_sc = M.blue.copy(); blue_sc[:M.y_arm_bot + 5] = False
blue_of(ndimage.binary_erosion(blue_sc, iterations=3), "blue_scales")
y0, y1 = M.y_eyes + 22, M.y_beard_top + 34
box = np.zeros_like(M.main); box[y0:y1, M.CX - 40:M.CX + 40] = True
blue_of(M.main & box & ~beard, "moustache_box")

# b. the fingers. The fist on the rod: the gold columns right of the figure's middle, between the heights 0.60 and
# 0.68; down each column the luminance's partings (a local minimum at least 6 % under the mean of its neighbours
# 4 px up and down) are counted, and the pitch between partings is the fingers' thickness.
lum = ndimage.uniform_filter(0.2126 * r + 0.7152 * g + 0.0722 * b, size=(1, 5))
row = lambda fz: int(round(M.y_sole - fz * M.Hpx))
ya, yb = row(0.690), row(0.590)
pitches, counts = [], []
for c in range(M.CX + int(0.045 * M.Hpx), M.CX + int(0.100 * M.Hpx), 2):
    col = lum[ya:yb, c]
    if not M.gold[ya:yb, c].mean() > 0.6:
        continue
    mins = [i for i in range(4, len(col) - 4) if col[i] == col[i - 3:i + 4].min() and col[i] < 0.94 * 0.5 * (col[i - 4] + col[i + 4])]
    gaps = [b2 - a for a, b2 in zip(mins[:-1], mins[1:]) if 8 <= b2 - a <= 30]
    if len(gaps) >= 2:
        pitches += gaps; counts.append(len(gaps) + 1)
out["fingers_rod_fist"] = {"columns_read": len(counts), "partings_per_column_median": float(np.median(counts)) if counts else None,
                           "pitch_px_median": float(np.median(pitches)) if pitches else None,
                           "pitch_fraction_of_H": round(float(np.median(pitches)) / M.Hpx, 4) if pitches else None}
json.dump(out, open(os.path.join(HERE, "sheet_table_7.json"), "w"), indent=2)
print(json.dumps(out, indent=1))

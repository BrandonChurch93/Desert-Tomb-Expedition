"""King 2, eighth measuring pass on the sheet T-D (the lead's follow-up 11), by code; no mark is drawn.

  the beard's lit ridges: of the beard's pixels (hue 200 to 260 degrees, as pass 7), the upper quarter by lightness
  (luminance at or above the 75th percentile): their median sRGB, saturation (HSV: 1 - min / max) and hue; and the
  lower quarter (the grooves) beside it.

  python3 pipeline/blender/gallery/kings/king2/measure_sheet_8.py     -> sheet_table_8.json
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
lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
beard = M.beard.copy(); beard[M.y_beard_bot + 1:] = False
m = ndimage.binary_erosion(beard, iterations=3) & blue_hue
q25, q75 = np.percentile(lum[m], [25, 75])

def rec(sel):
    px = rgb[sel]
    return {"pixels": int(sel.sum()), "median_srgb": [int(v) for v in np.median(px, axis=0)],
            "median_saturation": round(float(np.median(sat[sel])), 3), "median_hue_deg": round(float(np.median(hue[sel])), 1)}

out = {"beard_all_blue_hued": rec(m), "beard_ridges_upper_quarter_by_lightness": rec(m & (lum >= q75)),
       "beard_grooves_lower_quarter_by_lightness": rec(m & (lum <= q25)),
       "beard_top_tenth_by_lightness": rec(m & (lum >= np.percentile(lum[m], 90)))}
json.dump(out, open(os.path.join(HERE, "sheet_table_8.json"), "w"), indent=2)
print(json.dumps(out, indent=1))

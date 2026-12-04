"""King 2, follow-up 16: the beard's blue in the same kind of picture, the sheet against the maps still.

    python3 pipeline/blender/gallery/kings/king2/measure_sheet_16.py out/work/k2/maps_f16.png [the still before]

The maps still stands as the figure stands on its sheet (front, level, white light, 2720x1530), so one box holds
the beard in both: (1020, 400, 1105, 455) in pixels. Only the pixels whose hue lies between 200 and 280 degrees
are read (the blue alone). No line is drawn on any picture; the numbers go to sheet_table_16.json.
"""
import colorsys, json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(ROOT, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
BOX = (1020, 400, 1105, 455)


def blue(path):
    a = np.asarray(Image.open(path).convert("RGB").crop(BOX), dtype=np.float64).reshape(-1, 3) / 255.0
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in a])
    m = (hsv[:, 0] * 360 >= 200) & (hsv[:, 0] * 360 <= 280) & (hsv[:, 1] > 0.08)
    b = a[m]; h = hsv[m]
    lum = b @ np.array([0.2126, 0.7152, 0.0722])
    top = b[lum >= np.quantile(lum, 0.75)]
    return {
        "share_of_box_blue": round(float(m.mean()), 3),
        "median_srgb": [int(round(v * 255)) for v in np.median(b, 0)],
        "hue_deg": round(float(np.median(h[:, 0]) * 360), 1),
        "hue_p10_p90": [round(float(np.quantile(h[:, 0], q) * 360), 1) for q in (0.1, 0.9)],
        "saturation": round(float(np.median(h[:, 1])), 3),
        "value": round(float(np.median(h[:, 2])), 3),
        "upper_quarter_srgb": [int(round(v * 255)) for v in np.median(top, 0)],
    }


out = {"box_px": BOX, "sheet": blue(SHEET)}
for i, p in enumerate(sys.argv[1:3]):
    out["maps_still" if i == 0 else "maps_still_before"] = blue(p)
json.dump(out, open(os.path.join(HERE, "sheet_table_16.json"), "w"), indent=1)
for k, v in out.items():
    print("K2", k, v)

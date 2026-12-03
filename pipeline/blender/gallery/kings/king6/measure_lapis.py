"""King 6: the lapis of the sheet beside the lapis of the albedo map, by code. No picture is opened by eye and no
line is drawn on one.

Sheet: the blue pixels of the zigzag on King 6's robe (the second figure from the left), the dark blue ones
(green under 0.55 of blue) taken as lapis, the ones with green over 0.8 of blue as turquoise. Median and mean, sRGB.
Map: the texels of `king6_albedo.png` by the same two rules. Written to `lapis_table.json`.

    python3 pipeline/blender/gallery/kings/king6/measure_lapis.py
"""
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(ROOT, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")
ALBEDO = os.path.join(ROOT, "public", "assets", "gallery", "kings", "king6", "king6_albedo.png")
TOP, SOLE, CX = 71, 1356, 1060.5          # King 6 on the sheet: crown's top row, soles' row, middle column
H = SOLE - TOP


def classes(im, lap=0.55, turq=0.8):
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    blue = (b > r + 25) & (b > 80) & (g > r - 10)
    return blue & (g < b * lap), blue & (g > b * turq)


def stats(px):
    if len(px) == 0:
        return {"pixels": 0}
    return {"pixels": int(len(px)), "median_srgb": [int(round(v)) for v in np.median(px, axis=0)],
            "mean_srgb": [round(float(v), 1) for v in px.mean(axis=0)]}


sheet = np.asarray(Image.open(SHEET).convert("RGB")).astype(float)
y0, y1 = int(SOLE - 0.70 * H), int(SOLE - 0.10 * H)
x0, x1 = int(CX - 0.10 * H), int(CX + 0.10 * H)
crop = sheet[y0:y1, x0:x1]
s_lapis, s_turq = classes(crop)
alb = np.asarray(Image.open(ALBEDO).convert("RGB")).astype(float)
a_lapis, a_turq = classes(alb, 0.50, 0.50)  # the map's turquoise is the sheet's with the hall's flame colour taken out
out = {
    "sheet": {"lapis": stats(crop[s_lapis]), "turquoise": stats(crop[s_turq])},
    "albedo_map": {"lapis": stats(alb[a_lapis]), "turquoise": stats(alb[a_turq])},
    "rule": "blue: b > r + 25, b > 80, g > r - 10; lapis: g < 0.55 b; turquoise: g > 0.8 b on the sheet, in the map lapis g < 0.50 b and turquoise g > 0.50 b",
}
with open(os.path.join(HERE, "lapis_table.json"), "w") as f:
    json.dump(out, f, indent=1)
print(json.dumps(out))

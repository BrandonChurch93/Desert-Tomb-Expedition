"""King 3: the stone's albedo against the sheet's teal, by code (the lead's word of Dec 3, 07:19 MST).

Sheet: the median sRGB of the robe's teal pixels as measure_sheet.py took it (sheet_table.json, _colours_srgb).
Mesh: the median sRGB of the albedo map's stone texels: not metal (ORM blue < 0.25), not a red stud, and
inside the map's used texels (alpha or non-black). No picture is opened by eye and nothing is drawn.

  python3 pipeline/blender/gallery/kings/king3/measure_teal.py
"""
import colorsys
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
MAPS = os.path.join(REPO, "public", "assets", "gallery", "kings", "king3", "maps")
S = json.load(open(os.path.join(HERE, "sheet_table.json")))["_colours_srgb"]
alb = np.asarray(Image.open(os.path.join(MAPS, "king3_albedo.png")).convert("RGB"), dtype=np.float64)
orm = np.asarray(Image.open(os.path.join(MAPS, "king3_orm.png")).convert("RGB"), dtype=np.float64)
r, g, b = alb[..., 0], alb[..., 1], alb[..., 2]
stone = (orm[..., 2] < 0.25 * 255) & (g > 1.15 * r) & (b > 1.05 * r) & (alb.max(axis=2) > 20)
px = alb[stone]
v = px.max(axis=1) / 255.0
light = px[v > 0.45]
dark = px[v <= 0.45]


def hue(c):
    return round(colorsys.rgb_to_hsv(*(np.asarray(c) / 255.0))[0] * 360.0, 1)


def sat(c):
    return round(colorsys.rgb_to_hsv(*(np.asarray(c) / 255.0))[1], 3)


out = {
    "sheet_teal_srgb": S["teal_inlay"], "sheet_teal_hue_deg": hue(S["teal_inlay"]), "sheet_teal_saturation": sat(S["teal_inlay"]),
    "albedo_stone_texels": int(stone.sum()),
    "albedo_teal_srgb_median": [int(round(x)) for x in np.median(light, axis=0)],
    "albedo_all_stone_srgb_median": [int(round(x)) for x in np.median(px, axis=0)],
    "sheet_teal_dark_srgb": S["teal_inlay_dark"],
    "albedo_teal_dark_srgb_median": [int(round(x)) for x in np.median(dark, axis=0)] if len(dark) else None,
    "share_of_stone_texels_dark": round(float(len(dark) / max(1, len(px))), 3),
}
out["albedo_teal_hue_deg"] = hue(out["albedo_teal_srgb_median"])
out["albedo_teal_saturation"] = sat(out["albedo_teal_srgb_median"])
out["difference_srgb(albedo - sheet)"] = [int(a - s) for a, s in zip(out["albedo_teal_srgb_median"], S["teal_inlay"])]
json.dump(out, open(os.path.join(HERE, "teal_check.json"), "w"), indent=1)
print(json.dumps(out, indent=1))

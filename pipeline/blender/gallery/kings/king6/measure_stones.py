"""King 6: the metalness and the roughness that the maps give the zigzag's stones, by code (the lead, Dec 3, 9:52 AM MT).

  python3 pipeline/blender/gallery/kings/king6/measure_stones.py [a folder with king6_albedo.png and king6_orm.png]
      -> stones_table.json (the folder's name is written in it; default: public/assets/gallery/kings/king6)

The stones are found in the albedo by the rule of measure_lapis.py (blue: b > r + 25, b > 80, g > r - 10; lapis:
g < 0.50 b; turquoise: g >= 0.50 b, since
follow-up 10, when the map's turquoise became bluer: the sheet's colour with the hall's flame colour taken out). In the ORM map green is the roughness and blue the metalness (glTF). "inner" leaves
out the texels that touch another stone or the gold, where a drawn texel mixes two.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
folder = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, "public", "assets", "gallery", "kings", "king6")
alb = np.asarray(Image.open(os.path.join(folder, "king6_albedo.png")).convert("RGB")).astype(np.float64)
orm = np.asarray(Image.open(os.path.join(folder, "king6_orm.png")).convert("RGB")).astype(np.float64) / 255.0
r, g, b = alb[..., 0], alb[..., 1], alb[..., 2]
blue = (b > r + 25) & (b > 80) & (g > r - 10)
masks = {"lapis": blue & (g < 0.50 * b), "turquoise": blue & (g >= 0.50 * b),
         "gold": (r > 200) & (g > 120) & (b < 140) & (r > b + 80)}
out = {"folder": os.path.relpath(folder, REPO)}
for name, m in masks.items():
    row = {}
    for label, mm in (("all", m), ("inner", binary_erosion(m, iterations=2))):
        if mm.sum() == 0:
            continue
        me, ro = orm[..., 2][mm], orm[..., 1][mm]
        row[label] = {"texels": int(mm.sum()), "metal_mean": round(float(me.mean()), 3), "metal_max": round(float(me.max()), 3),
                      "rough_mean": round(float(ro.mean()), 3), "rough_p10": round(float(np.percentile(ro, 10)), 3),
                      "rough_p90": round(float(np.percentile(ro, 90)), 3)}
    out[name] = row
if __name__ == "__main__":
    json.dump(out, open(os.path.join(HERE, "stones_table.json"), "w"), indent=1)
    for k, v in out.items():
        print(k, v)

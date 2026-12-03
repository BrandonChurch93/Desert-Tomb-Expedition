"""King 6: the gold's surface in the baked maps, measured as King 1's builder gave it (the lead, Dec 3, 8:03 AM MT):
the normal map's tilt (the length of the tangent normal's x and y after normalising) and the roughness, over the
gold texels (metal over 0.8 in the ORM map's blue channel). No picture is drawn and none is opened for the eye.

  python3 pipeline/blender/gallery/kings/king6/measure_surface.py [normal.png orm.png]

Without arguments it measures King 6's own maps and writes surface_table.json beside this file. With two paths it
prints the same numbers for another king's maps (King 1's at c677056, taken with `git show` into out/work/).
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
KING1 = {"commit": "c677056", "tilt_mean": 0.0402, "tilt_p90": 0.0620, "tilt_p99": 0.1969,
         "rough_mean": 0.433, "rough_p10": 0.392, "rough_p90": 0.471}


def measure(normal_path, orm_path):
    n = np.asarray(Image.open(normal_path).convert("RGB")).astype(np.float64) / 255.0 * 2.0 - 1.0
    o = np.asarray(Image.open(orm_path).convert("RGB")).astype(np.float64) / 255.0
    ln = np.maximum(np.linalg.norm(n, axis=2), 1e-6)
    tilt = np.hypot(n[..., 0], n[..., 1]) / ln
    gold = o[..., 2] > 0.8
    t, r = tilt[gold], o[..., 1][gold]
    return {"gold_texels": int(gold.sum()),
            "tilt_mean": round(float(t.mean()), 4), "tilt_p90": round(float(np.percentile(t, 90)), 4),
            "tilt_p99": round(float(np.percentile(t, 99)), 4),
            "rough_mean": round(float(r.mean()), 3), "rough_p10": round(float(np.percentile(r, 10)), 3),
            "rough_p90": round(float(np.percentile(r, 90)), 3)}


if __name__ == "__main__":
    if len(sys.argv) == 3:
        print(json.dumps(measure(sys.argv[1], sys.argv[2]), indent=1))
    else:
        d = os.path.join(ROOT, "public", "assets", "gallery", "kings", "king6")
        out = {"king6": measure(os.path.join(d, "king6_normal.png"), os.path.join(d, "king6_orm.png")),
               "king1_stated_by_the_lead": KING1}
        json.dump(out, open(os.path.join(HERE, "surface_table.json"), "w"), indent=1)
        print(json.dumps(out, indent=1))

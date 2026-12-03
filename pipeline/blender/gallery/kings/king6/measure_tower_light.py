"""Why the tower reads dark in the hall, by measure (the lead, follow-up 11, item 3).

The figure's surface is sampled evenly by area (measure_against_king1.py). For the tower (over 0.899 H), the cap under
it (0.845 to 0.899 H) and the chest (0.60 to 0.70 H), and for the faces that look each way, it prints the fire sheets'
light (both fires added up, linear luminance, and its colour: a bake without the surface's colour), the occlusion and
their product, and the roughness. No picture is drawn.

  python3 measure_tower_light.py [<folder with king6.glb, king6_orm.png, king6_fires_left2/3.png and .json>]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from measure_against_king1 import read, surface2  # noqa: E402

D = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[5] / "public/assets/gallery/kings/king6"
p, q, q2, nrm, tris, area = surface2(str(D / "king6.glb"), 1_500_000)
O = np.asarray(Image.open(D / "king6_orm.png").convert("RGB")).astype(np.float64) / 255.0
o_ = read(O, q)
fires = []
rgb = np.zeros((len(p), 3))
for n in ("left2", "left3"):
    j = json.loads((D / f"king6_fires_{n}.json").read_text())
    px = np.asarray(Image.open(D / f"king6_fires_{n}.png").convert("RGBA")).astype(np.float64) / 255.0
    l_ = px[..., :3] * (px[..., 3:4] ** 4) * j["range"]
    fires.append(read(0.2126 * l_[..., 0] + 0.7152 * l_[..., 1] + 0.0722 * l_[..., 2], q2))
    rgb += read(l_, q2)
fire = fires[0] + fires[1]
hgt = (p[:, 1] - p[:, 1].min()) / (p[:, 1].max() - p[:, 1].min())
ways = {"+x": nrm[:, 0] > 0.7, "-x": nrm[:, 0] < -0.7, "+z": nrm[:, 2] > 0.7, "-z": nrm[:, 2] < -0.7, "up": nrm[:, 1] > 0.7, "all": np.ones(len(p), bool)}
out = {}
for name, lo, hi in (("tower", 0.899, 1.01), ("cap", 0.845, 0.899), ("chest", 0.60, 0.70)):
    out[name] = {}
    for w, m in ways.items():
        m = m & (hgt >= lo) & (hgt < hi)
        if m.sum() > 500:
            out[name][w] = {"share": round(float(m.mean()), 4), "fire": round(float(fire[m].mean()), 3), "left2": round(float(fires[0][m].mean()), 3),
                            "left3": round(float(fires[1][m].mean()), 3), "occlusion": round(float(o_[m, 0].mean()), 3),
                            "fire_x_occlusion": round(float((fire * o_[:, 0])[m].mean()), 3), "roughness": round(float(o_[m, 1].mean()), 3),
                            "fire_rgb": [round(float(v), 3) for v in rgb[m].mean(axis=0)],
                            "green_over_red": round(float(rgb[m, 1].mean() / max(1e-9, rgb[m, 0].mean())), 3)}
print(json.dumps(out))

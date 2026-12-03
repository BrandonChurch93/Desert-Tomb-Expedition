"""King 6 beside King 1, by measure (the lead, follow-up 11, item 6): what in the maps and in the fire sheets differs.

Each figure's surface is sampled evenly by area (2,000,000 points on its triangles, every primitive of its file).
At each point the maps are read through `TEXCOORD_0` and the fire sheets through `TEXCOORD_1` (RGBM with the
multiplier to the power 4: linear = rgb * a^4 * range, the sheets of one figure added up). Gold is every point whose
metal is over 0.8. No picture is drawn and nothing is written but the table on stdout.

  python3 measure_against_king1.py <name> <glb> <albedo> <orm> <normal> <sheet.png,sheet.json> [<sheet.png,sheet.json> ...]
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from measure_hall_colours import accessor  # noqa: E402

Image.MAX_IMAGE_PIXELS = None


def surface2(glb, count=2_000_000):
    data = Path(glb).read_bytes()
    n = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + n].decode("utf8"))
    bin0 = 20 + n + 8
    pos, uv, uv2, tri, base = [], [], [], [], 0
    for mesh in doc["meshes"]:
        for prim in mesh["primitives"]:
            pos.append(accessor(data, doc, bin0, prim["attributes"]["POSITION"]).astype(np.float64))
            uv.append(accessor(data, doc, bin0, prim["attributes"]["TEXCOORD_0"]).astype(np.float64))
            uv2.append(accessor(data, doc, bin0, prim["attributes"]["TEXCOORD_1"]).astype(np.float64))
            tri.append(accessor(data, doc, bin0, prim["indices"]).reshape(-1, 3).astype(np.int64) + base)
            base += len(pos[-1])
    pos, uv, uv2, tri = np.concatenate(pos), np.concatenate(uv), np.concatenate(uv2), np.concatenate(tri)
    a, b, c = pos[tri[:, 0]], pos[tri[:, 1]], pos[tri[:, 2]]
    nrm = np.cross(b - a, c - a)
    area = np.linalg.norm(nrm, axis=1)
    nrm /= np.maximum(area, 1e-12)[:, None]
    rng = np.random.default_rng(6)
    t = rng.choice(len(tri), size=count, p=area / area.sum())
    u, v = rng.random(count), rng.random(count)
    flip = u + v > 1
    u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    w = 1 - u - v

    def mix(arr):
        return arr[tri[t, 0]] * w[:, None] + arr[tri[t, 1]] * u[:, None] + arr[tri[t, 2]] * v[:, None]

    return mix(pos), mix(uv), mix(uv2), nrm[t], len(tri), 0.5 * float(area.sum())


def read(img, q):
    h, w_ = img.shape[:2]
    return img[np.clip((q[:, 1] * h).astype(np.int64), 0, h - 1), np.clip((q[:, 0] * w_).astype(np.int64), 0, w_ - 1)]


def r4(v):
    return round(float(v), 4)


def main(name, glb, albedo, orm, normal, *sheets):
    p, q, q2, nrm, tris, area = surface2(glb)
    A = np.asarray(Image.open(albedo).convert("RGB")).astype(np.float64)
    O = np.asarray(Image.open(orm).convert("RGB")).astype(np.float64) / 255.0
    N = np.asarray(Image.open(normal).convert("RGB")).astype(np.float64) / 255.0 * 2.0 - 1.0
    a_, o_, n_ = read(A, q), read(O, q), read(N, q)
    gold = o_[:, 2] > 0.8
    lin = np.where(a_ / 255 <= 0.04045, a_ / 255 / 12.92, ((a_ / 255 + 0.055) / 1.055) ** 2.4)
    tilt = np.hypot(n_[:, 0], n_[:, 1]) / np.maximum(np.linalg.norm(n_, axis=1), 1e-6)
    fire = np.zeros(len(p))
    per = []
    for s in sheets:
        png, js = s.split(",")
        j = json.loads(Path(js).read_text())
        px = np.asarray(Image.open(png).convert("RGBA")).astype(np.float64) / 255.0
        l_ = px[..., :3] * (px[..., 3:4] ** 4) * j["range"]
        lum = read(0.2126 * l_[..., 0] + 0.7152 * l_[..., 1] + 0.0722 * l_[..., 2], q2)
        per.append({"sheet": Path(png).name, "range": r4(j["range"]), "emitter": j.get("emitter"), "watts": j.get("watts", j.get("lightWatts")),
                    "distance_m": j.get("distanceToKingM"), "samples": j.get("cyclesSamples"), "mean_on_gold": r4(lum[gold].mean())})
        fire += lum
    hgt = (p[:, 1] - p[:, 1].min()) / (p[:, 1].max() - p[:, 1].min())
    out = {"figure": name, "triangles": tris, "surface_m2": round(area, 3), "height_m": r4(p[:, 1].max() - p[:, 1].min()),
           "gold_share_of_surface": r4(gold.mean()),
           "albedo_srgb_median_gold": [int(v) for v in np.median(a_[gold], axis=0)],
           "albedo_linear_mean_gold": [r4(v) for v in lin[gold].mean(axis=0)],
           "occlusion_gold": {"mean": r4(o_[gold, 0].mean()), "median": r4(np.median(o_[gold, 0])), "p10": r4(np.percentile(o_[gold, 0], 10))},
           "roughness_gold": {"mean": r4(o_[gold, 1].mean()), "median": r4(np.median(o_[gold, 1]))},
           "metal_gold_mean": r4(o_[gold, 2].mean()),
           "tilt_gold": {"mean": r4(tilt[gold].mean()), "p99": r4(np.percentile(tilt[gold], 99))},
           "fire_sheets": per,
           "fire_light_on_gold": {"mean": r4(fire[gold].mean()), "median": r4(np.median(fire[gold])), "p90": r4(np.percentile(fire[gold], 90)),
                                  "share_unlit": r4((fire[gold] <= 0).mean())},
           "fire_light_times_occlusion_on_gold_mean": r4((fire * o_[:, 0])[gold].mean()),
           "by_height_gold": []}
    for lo, hi in ((0.0, 0.2), (0.2, 0.4), (0.4, 0.6), (0.6, 0.75), (0.75, 0.86), (0.86, 1.0)):
        m = gold & (hgt >= lo) & (hgt < hi)
        if m.any():
            out["by_height_gold"].append({"from": lo, "to": hi, "fire_mean": r4(fire[m].mean()), "occlusion_mean": r4(o_[m, 0].mean()),
                                          "fire_times_occlusion_mean": r4((fire * o_[:, 0])[m].mean()), "roughness_mean": r4(o_[m, 1].mean())})
    print(json.dumps(out))


if __name__ == "__main__":
    main(*sys.argv[1:])

"""Step 4b: how far each fire's stored light reaches, measured on its baked sheet.

Run:  blender -b --factory-startup --python analyse_fires.py -- --size 2048 --samples 16 --form dn
Reads out/work/bake/runs/f<NN>_<size>_s<samples>.json and the kept half-float sheets,
and out/work/bake/position_<size>.exr. Writes out/work/bake/fires_<size>_s<samples>.json.
"""
import argparse
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--size", type=int, default=2048)
ap.add_argument("--samples", type=int, default=16)
ap.add_argument("--form", default="dn")
ap.add_argument("--tile", type=int, default=64)
a = ap.parse_args(C.script_args())
n = a.size
pos = encode._read(os.path.join(C.OUT, "position_%d.exr" % n), "float")[..., :3]
mask = np.abs(pos).sum(axis=2) > 0
surface_points = int(mask.sum())
area = C.gallery_area()
T = a.tile
tiles_with_surface = mask.reshape(n // T, T, n // T, T).any(axis=(1, 3))
out = {"size": n, "samples": a.samples, "form": "denoised" if a.form == "dn" else "raw",
       "surface_points": surface_points, "tile_px": T, "tiles_with_surface": int(tiles_with_surface.sum()),
       "note": ("fractions are of the lightmap points that lie on a surface. 'white' is the 99.9th "
                "percentile of the fire's own lit points: a stand-in for the exposure's white, since "
                "the true peak sits on a few points at the torch head."),
       "fires": []}
total = None
for i, f in enumerate(area["fires"]):
    tag = "f%02d_%d_s%d" % (i, n, a.samples)
    jpath = os.path.join(C.RUNS, tag + ".json")
    if not os.path.exists(jpath):
        continue
    rec = json.load(open(jpath))
    grp = rec["denoised"] if a.form == "dn" else rec["raw"]
    rgb = encode._read(os.path.join(C.RUNS, grp["files_kept"]["half_zip"]), "float")[..., :3]
    lit = rgb.max(axis=2)
    lit_s = lit[mask]
    peak = float(lit_s.max())
    white = float(np.percentile(lit_s, 99.9))
    fp = np.array(C.to_blender(f["p"]), dtype=np.float32)
    dist = np.linalg.norm(pos - fp, axis=2)
    row = {"index": i, "name": f["name"], "peak": peak, "white_p99_9": white,
           "bake_seconds": rec["bake_seconds"], "denoise_seconds": rec["denoise_seconds"],
           "bytes": {k: v for k, v in grp.items() if k.endswith("_bytes")}, "thresholds": {}}
    for label, thr in (("peak/100", peak / 100), ("peak/1000", peak / 1000), ("peak/10000", peak / 1e4),
                       ("peak/100000", peak / 1e5), ("white/10", white / 10), ("white/100", white / 100),
                       ("white/1000", white / 1000)):
        m = (lit > thr) & mask
        cnt = int(m.sum())
        entry = {"value": thr, "points": cnt, "fraction_of_surface_points": cnt / surface_points}
        if cnt:
            along = pos[..., 1][m]          # Blender y = distance into the hall (layout -z)
            entry["reach_along_hall_m"] = [float(-along.max()), float(-along.min())]  # layout z, far to near
            entry["length_of_hall_lit_m"] = float(along.max() - along.min())
            # a few far points that the denoiser left bright stretch that figure; this is the run holding 98% of the points
            entry["length_of_hall_holding_98pct_m"] = float(np.percentile(along, 99) - np.percentile(along, 1))
            entry["distance_from_fire_98pct_m"] = float(np.percentile(dist[m], 98))
            entry["farthest_point_m"] = float(dist[m].max())
            tl = m.reshape(n // T, T, n // T, T).any(axis=(1, 3))
            entry["tiles_touched"] = int(tl.sum())
            entry["fraction_of_surface_tiles"] = float(tl.sum() / tiles_with_surface.sum())
            # light kept if the sheet were cut to these points only
            entry["share_of_all_light_kept"] = float(lit[m].sum() / lit_s.sum())
        row["thresholds"][label] = entry
    out["fires"].append(row)
    total = rgb.astype(np.float64) if total is None else total + rgb
if out["fires"]:
    out["total_bake_seconds"] = sum(r["bake_seconds"] for r in out["fires"])
    out["total_denoise_seconds"] = sum((r["denoise_seconds"] or 0) for r in out["fires"])
    keys = out["fires"][0]["bytes"].keys()
    out["total_bytes"] = {k: sum(r["bytes"][k] for r in out["fires"]) for k in keys}
    out["count"] = len(out["fires"])
with open(os.path.join(C.OUT, "fires_%d_s%d.json" % (n, a.samples)), "w") as fh:
    json.dump(out, fh, indent=1)
for r in out["fires"][:3]:
    print("FIRE", r["index"], {k: (round(v["fraction_of_surface_points"], 4), round(v.get("length_of_hall_lit_m", 0), 1),
                                    round(v.get("fraction_of_surface_tiles", 0), 3)) for k, v in r["thresholds"].items()})
print("SIXTEEN", json.dumps({k: out.get(k) for k in ("count", "total_bake_seconds", "total_denoise_seconds", "total_bytes")}))

"""How close a cheap bake is to a dear one: each sheet of a size against the sheet with the
most samples (denoised), over the lit points. Decides the best trade of samples by number.

Run:  blender -b --factory-startup --python compare_quality.py -- --size 1024
Writes out/work/bake/quality_<size>.json
"""
import argparse
import glob
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--size", type=int, default=1024)
a = ap.parse_args(C.script_args())
runs = [json.load(open(p)) for p in glob.glob(os.path.join(C.RUNS, "t%d_s*.json" % a.size)) if ".partial." not in p]
runs.sort(key=lambda r: r["samples"])
ref_run = runs[-1]


def sheet(run, form):
    return encode._read(os.path.join(C.RUNS, run[form]["files_kept"]["half_zip"]), "float")[..., :3].astype(np.float64)


pos = encode._read(os.path.join(C.OUT, "position_%d.exr" % a.size), "float")[..., :3]
on_surface = np.abs(pos).sum(axis=2) > 0
# points of a surface that touch a gap between islands (4 neighbours)
pad = np.pad(on_surface, 1, constant_values=False)
all_nb = pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
edge = on_surface & ~all_nb
inner = on_surface & all_nb
ref = sheet(ref_run, "denoised")
ref_raw = sheet(ref_run, "raw")
lum = ref.max(axis=2)
raw_lum = ref_raw.max(axis=2)
white = np.percentile(lum[on_surface], 99.9)
out = {"size": a.size, "reference": "%d samples, denoised" % ref_run["samples"], "white_p99_9": float(white),
       "note": "error = |sheet - reference| / reference, brightest channel, over points inside islands that the reference lights above white/1000. "
               "The reference is itself denoised, so 'raw' rows show the grain a raw bake keeps.", "rows": []}
m = (lum > white / 1000.0) & inner
out["points_on_surface"] = int(on_surface.sum())
out["points_on_island_edges"] = int(edge.sum())
out["note_edges"] = ("light_over_raw: all light of the sheet on those points, over the same sum in the raw bake of the same run. "
                     "The raw bake has grain but no bias, so a ratio away from 1 is light the denoiser moved: it runs over the "
                     "whole sheet and mixes the dark gaps between islands into the island edges.")
for run in runs:
    for form in ("raw", "denoised"):
        if run is ref_run and form == "denoised":
            continue
        x = sheet(run, form).max(axis=2)
        own_raw = sheet(run, "raw").max(axis=2) if form == "denoised" else x
        rel = np.abs(x[m] - lum[m]) / lum[m]
        extra = {"light_over_raw_on_surface": float(x[on_surface].sum() / own_raw[on_surface].sum()),
                 "light_over_raw_on_island_edges": float(x[edge].sum() / own_raw[edge].sum()),
                 "light_over_raw_inside_islands": float(x[inner].sum() / own_raw[inner].sum())}
        out["rows"].append({"samples": run["samples"], "form": form, "seconds": run["bake_seconds"] + (run["denoise_seconds"] if form == "denoised" else 0),
                            "mean_error": float(rel.mean()), "median_error": float(np.median(rel)),
                            "p95_error": float(np.percentile(rel, 95)), "p99_error": float(np.percentile(rel, 99)),
                            "points_compared": int(m.sum()), **extra})
with open(os.path.join(C.OUT, "quality_%d.json" % a.size), "w") as f:
    json.dump(out, f, indent=1)
for r in out["rows"]:
    print("QUALITY %d  s%-4d %-8s %6.1fs  mean %.3f  median %.3f  p95 %.3f  p99 %.3f" % (a.size, r["samples"], r["form"], r["seconds"],
          r["mean_error"], r["median_error"], r["p95_error"], r["p99_error"]),
          " light/raw surface %.3f edges %.3f inside %.3f" % (r["light_over_raw_on_surface"], r["light_over_raw_on_island_edges"], r["light_over_raw_inside_islands"]))

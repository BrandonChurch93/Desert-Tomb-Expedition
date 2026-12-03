"""Bakes the stored light of ONE fire of the test hall and stores it several ways.

Run:  blender -b out/work/bake/hall.blend --python bake_fire.py -- \
          --fire 0 --size 1024 --samples 64 --denoise 0 --threads 4 --tag t1024_s64_d0
Writes out/work/bake/runs/<tag>.json and the kept pictures beside it (git-ignored).
"""
import argparse
import hashlib
import json
import os
import resource
import sys
import time

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--fire", type=int, default=0)
ap.add_argument("--size", type=int, default=1024)
ap.add_argument("--samples", type=int, default=64)
ap.add_argument("--denoise", type=int, default=0)
ap.add_argument("--threads", type=int, default=4)
ap.add_argument("--tag", default=None)
ap.add_argument("--keep", default="half_zip")
ap.add_argument("--png-level", type=int, default=9)
a = ap.parse_args(C.script_args())
tag = a.tag or "f%02d_%d_s%d_d%d" % (a.fire, a.size, a.samples, a.denoise)
os.makedirs(C.RUNS, exist_ok=True)
cfg = C.load_config()
t_proc = time.perf_counter()

scene = bpy.context.scene
scene.render.engine = "CYCLES"
cy = scene.cycles
cy.device = "CPU"
cy.samples = a.samples
cy.use_adaptive_sampling = False
cy.seed = int(cfg["seed"])
cy.use_animated_seed = False
cy.max_bounces = C.DIFFUSE_BOUNCES
cy.diffuse_bounces = C.DIFFUSE_BOUNCES
cy.glossy_bounces = 0
cy.transmission_bounces = 0
cy.volume_bounces = 0
cy.transparent_max_bounces = 0
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.sample_clamp_direct = 0.0
cy.sample_clamp_indirect = 0.0
cy.use_denoising = bool(a.denoise)
denoiser = None
if a.denoise:
    cy.denoiser = "OPENIMAGEDENOISE"
    denoiser = cy.denoiser
scene.render.threads_mode = "FIXED"
scene.render.threads = a.threads

ob = bpy.data.objects["HallFixed"]
n = a.size
img = bpy.data.images.new("bake", n, n, alpha=False, float_buffer=True, is_data=True)
for slot in ob.material_slots:
    nt = slot.material.node_tree
    node = nt.nodes["BakeTarget"]
    node.image = img
    nt.nodes.active = node
fires = sorted([o for o in bpy.data.objects if o.type == "LIGHT"], key=lambda o: o.name)
for i, o in enumerate(fires):
    o.hide_render = (i != a.fire)
    o.hide_viewport = (i != a.fire)
for o in bpy.context.selected_objects:
    o.select_set(False)
ob.select_set(True)
bpy.context.view_layer.objects.active = ob
ob.data.uv_layers.active = ob.data.uv_layers["Lightmap"]
margin = max(1, n // 512)

t0 = time.perf_counter()
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=margin,
                    margin_type="EXTEND", use_clear=True, target="IMAGE_TEXTURES")
bake_seconds = time.perf_counter() - t0
peak_rss_kb = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss

buf = np.empty(n * n * 4, dtype=np.float32)
img.pixels.foreach_get(buf)
rgb = buf.reshape(n, n, 4)[::-1, :, :3].copy()   # top row first
del buf
pix_hash = hashlib.sha256(rgb.tobytes()).hexdigest()
lit = rgb.max(axis=2)
peak = float(lit.max())
stats = {"peak": peak, "mean": float(lit.mean()), "nonzero_points": int((lit > 0).sum()),
         "non_finite_points": int((~np.isfinite(rgb)).any(axis=2).sum())}
for q in (50, 90, 99, 99.9):
    nz = lit[lit > 0]
    stats["p%s_of_nonzero" % q] = float(np.percentile(nz, q)) if nz.size else 0.0
reach = {}
for frac in (0.1, 0.01, 0.001, 0.0001):
    reach["points_above_%g_of_peak" % frac] = int((lit > peak * frac).sum())

keep = tuple(k for k in a.keep.split(",") if k)
enc = encode.encode_all(rgb, os.path.join(C.RUNS, tag), keep=keep, png_level=a.png_level)
file_hashes = {}
for k, name in enc["files_kept"].items():
    with open(os.path.join(C.RUNS, name), "rb") as f:
        file_hashes[k] = hashlib.sha256(f.read()).hexdigest()

rec = {
    "tag": tag, "fire": a.fire, "fire_name": fires[a.fire].name, "size": n, "samples": a.samples,
    "denoise": bool(a.denoise), "denoiser": denoiser, "threads": a.threads, "seed": int(cfg["seed"]),
    "bake_type": "DIFFUSE, direct + indirect, colour left out", "bounces": C.DIFFUSE_BOUNCES,
    "margin_px": margin, "bake_seconds": bake_seconds, "peak_rss_mb_after_bake": peak_rss_kb / 1024.0,
    "process_seconds_total": time.perf_counter() - t_proc,
    "pixel_sha256_float32": pix_hash, "file_sha256": file_hashes, "stats": stats, "reach": reach,
    "encode": enc, "blender": bpy.app.version_string,
}
with open(os.path.join(C.RUNS, tag + ".json"), "w") as f:
    json.dump(rec, f, indent=1)
print("BAKE_RESULT", json.dumps({k: rec[k] for k in ("tag", "size", "samples", "denoise", "threads",
      "bake_seconds", "peak_rss_mb_after_bake", "pixel_sha256_float32")}))
print("BAKE_BYTES", json.dumps({k: v for k, v in enc.items() if k.endswith("_bytes")}))

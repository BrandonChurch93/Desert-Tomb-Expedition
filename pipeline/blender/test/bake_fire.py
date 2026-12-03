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
ap.add_argument("--clamp-indirect", type=float, default=0.0,
                help="Cycles' cap on one bounce sample; 0 = none (the table's setting). A cap removes bright specks and loses a little light")
ap.add_argument("--denoise", type=int, default=1,
                help="1: also run the OpenImageDenoise denoiser on the baked sheet and store that too")
ap.add_argument("--threads", type=int, default=4)
ap.add_argument("--tag", default=None)
ap.add_argument("--keep", default="half_zip")
ap.add_argument("--png-level", type=int, default=9)
a = ap.parse_args(C.script_args())
tag = a.tag or "f%02d_%d_s%d" % (a.fire, a.size, a.samples)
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
cy.sample_clamp_indirect = a.clamp_indirect
# MEASURED in this test: Cycles' bake ignores the render denoiser switch in Blender 4.5.17
# (the baked sheet is bit-for-bit the same with it on or off). So the denoiser is run
# on the baked sheet afterwards, as its own step, and timed on its own.
cy.use_denoising = False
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
enc = encode.encode_all(rgb, os.path.join(C.RUNS, tag + ".raw"), keep=keep + ("f32_zip",), png_level=a.png_level)
raw_f32 = os.path.join(C.RUNS, enc["files_kept"]["f32_zip"])


def set_opt(node, attr, sock, value):
    if hasattr(node, attr):
        try:
            setattr(node, attr, value)
            return
        except Exception:
            pass
    if sock in node.inputs:
        node.inputs[sock].default_value = value


def denoise_sheet(src_path, dst_path):
    """OpenImageDenoise on the sheet, through Blender's compositor, no guide passes."""
    src = bpy.data.images.load(src_path)
    src.colorspace_settings.name = "Non-Color"
    sc = bpy.data.scenes.new("denoise")
    sc.render.resolution_x = n
    sc.render.resolution_y = n
    sc.render.resolution_percentage = 100
    sc.render.threads_mode = "FIXED"
    sc.render.threads = a.threads
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.use_nodes = True
    nt = sc.node_tree
    nt.nodes.clear()
    im = nt.nodes.new("CompositorNodeImage")
    im.image = src
    dn = nt.nodes.new("CompositorNodeDenoise")
    set_opt(dn, "use_hdr", "HDR", True)
    set_opt(dn, "prefilter", "Prefilter", "NONE")
    comp = nt.nodes.new("CompositorNodeComposite")
    nt.links.new(im.outputs["Image"], dn.inputs["Image"])
    nt.links.new(dn.outputs["Image"], comp.inputs["Image"])
    st = sc.render.image_settings
    st.file_format = "OPEN_EXR"
    st.color_mode = "RGB"
    st.color_depth = "32"
    st.exr_codec = "ZIP"
    sc.render.filepath = dst_path
    sc.render.use_file_extension = False
    bpy.ops.render.render(write_still=True, scene=sc.name)


# The bake's own numbers go to disk before the denoiser starts: the denoiser needs far more
# memory than the bake, and a process the machine kills leaves nothing behind otherwise.
with open(os.path.join(C.RUNS, tag + ".partial.json"), "w") as f:
    json.dump({"tag": tag, "fire": a.fire, "size": n, "samples": a.samples, "threads": a.threads,
               "bake_seconds": bake_seconds, "peak_rss_mb_after_bake": peak_rss_kb / 1024.0,
               "pixel_sha256_float32": pix_hash, "stats": stats, "reach": reach, "raw": enc,
               "note": "written before the denoiser step; if no <tag>.json follows, the process died in or after the denoiser"}, f, indent=1)

den = None
denoise_seconds = None
peak_rss_after_denoise = None
if a.denoise:
    dn_path = os.path.join(C.RUNS, tag + ".dn.tmp.exr")
    t1 = time.perf_counter()
    denoise_sheet(raw_f32, dn_path)
    denoise_seconds = time.perf_counter() - t1
    peak_rss_after_denoise = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024.0
    dn_rgb = encode._read(dn_path, "float")[..., :3].astype(np.float32)
    os.remove(dn_path)
    den = encode.encode_all(dn_rgb, os.path.join(C.RUNS, tag + ".dn"), keep=keep, png_level=a.png_level)
    den["pixel_sha256_float32"] = hashlib.sha256(np.ascontiguousarray(dn_rgb).tobytes()).hexdigest()
    den["mean_over_raw_mean"] = float(dn_rgb.max(axis=2).mean() / max(lit.mean(), 1e-30))
    den["negative_points"] = int((dn_rgb < 0).any(axis=2).sum())
    d = np.abs(dn_rgb - rgb).max(axis=2)
    den["changed_points"] = int((d > 0).sum())
if "f32_zip" not in keep:
    os.remove(raw_f32)
    enc["files_kept"].pop("f32_zip")
file_hashes = {}
for group, e in (("raw", enc), ("denoised", den)):
    if not e:
        continue
    for k, name in e["files_kept"].items():
        with open(os.path.join(C.RUNS, name), "rb") as f:
            file_hashes[group + "." + k] = hashlib.sha256(f.read()).hexdigest()

rec = {
    "tag": tag, "fire": a.fire, "clamp_indirect": a.clamp_indirect, "fire_name": fires[a.fire].name, "size": n, "samples": a.samples,
    "denoise": bool(a.denoise), "denoiser": "OpenImageDenoise on the baked sheet, compositor node, no guide passes" if a.denoise else None,
    "denoise_seconds": denoise_seconds, "peak_rss_mb_after_denoise": peak_rss_after_denoise, "threads": a.threads, "seed": int(cfg["seed"]),
    "bake_type": "DIFFUSE, direct + indirect, colour left out", "bounces": C.DIFFUSE_BOUNCES,
    "margin_px": margin, "bake_seconds": bake_seconds, "peak_rss_mb_after_bake": peak_rss_kb / 1024.0,
    "process_seconds_total": time.perf_counter() - t_proc,
    "pixel_sha256_float32": pix_hash, "file_sha256": file_hashes, "stats": stats, "reach": reach,
    "raw": enc, "denoised": den, "blender": bpy.app.version_string,
}
with open(os.path.join(C.RUNS, tag + ".json"), "w") as f:
    json.dump(rec, f, indent=1)
print("BAKE_RESULT", json.dumps({k: rec[k] for k in ("tag", "size", "samples", "threads", "bake_seconds",
      "denoise_seconds", "peak_rss_mb_after_bake", "peak_rss_mb_after_denoise", "pixel_sha256_float32")}))
print("BAKE_BYTES raw", json.dumps({k: v for k, v in enc.items() if k.endswith("_bytes")}))
if den:
    print("BAKE_BYTES denoised", json.dumps({k: v for k, v in den.items() if k.endswith("_bytes")}))

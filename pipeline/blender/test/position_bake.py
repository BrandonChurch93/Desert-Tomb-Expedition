"""Bakes where each lightmap point lies in the world (no light, one sample).

Run:  blender -b out/work/bake/hall.blend --python position_bake.py -- --size 2048
Writes out/work/bake/position_<size>.exr (float32, top row first) and a small JSON.
Used only to measure a fire's reach in metres and which points of the sheet lie on a surface.
"""
import argparse
import json
import os
import sys
import time

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--size", type=int, default=1024)
a = ap.parse_args(C.script_args())
n = a.size
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 1
ob = bpy.data.objects["HallFixed"]
img = bpy.data.images.new("pos", n, n, alpha=False, float_buffer=True, is_data=True)
for slot in ob.material_slots:
    nt = slot.material.node_tree
    nt.nodes["BakeTarget"].image = img
    nt.nodes.active = nt.nodes["BakeTarget"]
for o in bpy.context.selected_objects:
    o.select_set(False)
ob.select_set(True)
bpy.context.view_layer.objects.active = ob
ob.data.uv_layers.active = ob.data.uv_layers["Lightmap"]
t0 = time.perf_counter()
bpy.ops.object.bake(type="POSITION", margin=0, use_clear=True, target="IMAGE_TEXTURES")
secs = time.perf_counter() - t0
buf = np.empty(n * n * 4, dtype=np.float32)
img.pixels.foreach_get(buf)
pos = buf.reshape(n, n, 4)[::-1, :, :3].copy()
mask = np.abs(pos).sum(axis=2) > 0
path = os.path.join(C.OUT, "position_%d.exr" % n)
encode._write(path, pos, "float", {"compression": "zip"})
inside = pos[mask]
info = {"size": n, "seconds": secs, "points_on_surfaces": int(mask.sum()),
        "fraction_of_sheet": float(mask.mean()),
        "blender_xyz_min": inside.min(axis=0).tolist(), "blender_xyz_max": inside.max(axis=0).tolist()}
with open(os.path.join(C.OUT, "position_%d.json" % n), "w") as f:
    json.dump(info, f, indent=1)
print("POSITION", json.dumps(info))

"""King 7: what lights the foot block. Reads the two baked fire sheets at the block's own texels (second UV set) and
prints their mean value by height band and by the way the face looks, beside the chest's. No picture is written.

Run: blender -b out/work/king7/king7_baked.blend --python pipeline/blender/gallery/kings/king7/diag_block_light.py -- <fires_left.png> <fires_right.png> <out.json>
"""
import json
import sys

import bpy
import numpy as np

a = sys.argv[sys.argv.index("--") + 1:]
ob = next(o for o in bpy.data.objects if o.type == "MESH" and len(o.data.polygons) > 5000)
me = ob.data
uv2 = me.uv_layers[1].data
zs = np.array([(ob.matrix_world @ v.co).z for v in me.vertices])
z0 = zs.min()
H = 3.5
out = {"uv_layer": me.uv_layers[1].name}
for name, path in (("left", a[0]), ("right", a[1])):
    img = bpy.data.images.load(path)
    img.colorspace_settings.name = "Non-Color"
    img.alpha_mode = "CHANNEL_PACKED"
    w, h = img.size
    meta = json.load(open(path[:-4] + ".json"))  # the sheet's own note: encoding rgbm_pow4, its range
    raw = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    px = raw[:, :, :3].mean(axis=2) * raw[:, :, 3] ** meta["power"] * meta["range"]  # decoded light, linear
    bands = {}
    nrm = ob.matrix_world.to_3x3()
    fwd = None
    for p in me.polygons:
        c = ob.matrix_world @ p.center
        f = (c.z - z0) / H
        n = (nrm @ p.normal).normalized()
        u = np.mean([uv2[li].uv[0] for li in p.loop_indices])
        v = np.mean([uv2[li].uv[1] for li in p.loop_indices])
        val = float(px[min(h - 1, int(v * h)), min(w - 1, int(u * w))])
        if f < 0.012:
            key = "block 0.000-0.012"
        elif f < 0.030:
            key = "block 0.012-0.030"
        elif f < 0.060:
            key = "block 0.030-0.060"
        elif f < 0.106:
            key = "block 0.060-0.106"
        elif 0.30 < f < 0.50:
            key = "robe 0.30-0.50"
        elif 0.60 < f < 0.70:
            key = "chest and arms 0.60-0.70"
        else:
            continue
        side = "up" if n.z > 0.5 else "down" if n.z < -0.5 else "aisle side" if n.x < -0.5 else "other sides"
        bands.setdefault(key + ", " + side, []).append((val, p.area))
    out[name] = {k: round(float(sum(v * ar for v, ar in vs) / max(1e-9, sum(ar for v, ar in vs))), 3) for k, vs in sorted(bands.items())}
    out[name + " sheet mean"] = round(float(px.mean()), 3)
    out[name + " sheet max"] = round(float(px.max()), 3)
json.dump(out, open(a[2], "w"), indent=1)
print("[king7] BLOCK LIGHT", json.dumps(out))

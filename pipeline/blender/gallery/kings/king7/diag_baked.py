"""King 7: the baked state, measured. No picture.

Run on the baked .blend with its maps:
  blender -b out/work/king7/king7_baked.blend --python diag_baked.py -- <orm.png> <out.json>

Reads the bake's own UVMap (nothing is unwrapped again): the texels under two or more faces, and, seen from the aisle in the
band of the forearms (0.52 to 0.70 H), the occlusion the maps hold on gold (metal over 0.5), on a 4 mm grid of rays.
"""
import json
import math
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

H = 3.5


def main():
    orm_p, out_path = sys.argv[sys.argv.index("--") + 1:][:2]
    obj = bpy.data.objects["king7"]
    me = obj.data
    img = bpy.data.images.load(orm_p)
    res = img.size[0]
    a = np.empty(res * res * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    orm = a.reshape(res, res, 4)
    me.calc_loop_triangles()
    uvd = me.uv_layers["UVMap"].data
    mw = obj.matrix_world
    vs = [mw @ v.co for v in me.vertices]
    T = me.loop_triangles
    tri_uv = np.array([[uvd[l].uv[:] for l in t.loops] for t in T])
    cnt = np.zeros((res, res), dtype=np.uint8)
    for a_, b_, c_ in tri_uv * res:
        x0, x1 = max(0, int(math.floor(min(a_[0], b_[0], c_[0])))), min(res, int(math.ceil(max(a_[0], b_[0], c_[0]))))
        y0, y1 = max(0, int(math.floor(min(a_[1], b_[1], c_[1])))), min(res, int(math.ceil(max(a_[1], b_[1], c_[1]))))
        d = (b_[0] - a_[0]) * (c_[1] - a_[1]) - (c_[0] - a_[0]) * (b_[1] - a_[1])
        if x1 <= x0 or y1 <= y0 or abs(d) < 1e-12:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        w1 = ((xs - a_[0]) * (c_[1] - a_[1]) - (c_[0] - a_[0]) * (ys - a_[1])) / d
        w2 = ((b_[0] - a_[0]) * (ys - a_[1]) - (xs - a_[0]) * (b_[1] - a_[1])) / d
        cnt[y0:y1, x0:x1] += ((w1 > 1e-4) & (w2 > 1e-4) & (w1 + w2 < 1 - 1e-4)).astype(np.uint8)
    out = {"res": res, "texels_two_or_more_faces": int((cnt > 1).sum())}
    zs = [v.z for v in vs]
    z0 = min(zs)
    ys_ = [v.y for v in vs]
    xs_ = [v.x for v in vs]
    bvh = BVHTree.FromPolygons([v[:] for v in vs], [t.vertices[:] for t in T])
    step = 0.004
    best = None
    for sign in (1.0, -1.0):  # the aisle's side is the one the figure faces: the side with more gold in the band (the bare forearms)
        ao, sh, n = [], [], 0
        x_from = (min(xs_) - 1.0) if sign > 0 else (max(xs_) + 1.0)
        y = min(ys_)
        while y < max(ys_):
            z = z0 + 0.52 * H
            while z < z0 + 0.70 * H:
                hit, nor, idx, _ = bvh.ray_cast(Vector((x_from, y, z)), Vector((sign, 0, 0)))
                if hit is not None:
                    n += 1
                    t = T[idx]
                    p = [vs[i] for i in t.vertices]
                    v0, v1, v2 = p[1] - p[0], p[2] - p[0], hit - p[0]
                    d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
                    den = d00 * d11 - d01 * d01
                    if abs(den) > 1e-18:
                        b1, b2 = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
                        uv = tri_uv[idx][0] * (1 - b1 - b2) + tri_uv[idx][1] * b1 + tri_uv[idx][2] * b2
                        px, py = min(res - 1, int(uv[0] * res)), min(res - 1, int(uv[1] * res))
                        if orm[py, px, 2] > 0.5:
                            ao.append(float(orm[py, px, 0]))
                            sh.append(bool(cnt[py, px] > 1))
                z += step
            y += step
        ao, sh = np.array(ao), np.array(sh)
        r = {"rays_toward": "+X" if sign > 0 else "-X", "rays_that_hit": n, "gold_rays": int(len(ao)),
             "gold_area_cm2": round(len(ao) * step * step * 1e4, 1), "gold_ao_mean": round(float(ao.mean()), 3) if len(ao) else None,
             "gold_ao_under_0.3_cm2": round(float((ao < 0.3).sum()) * step * step * 1e4, 1),
             "gold_on_shared_texels_cm2": round(float(sh.sum()) * step * step * 1e4, 1)}
        if best is None or r["gold_rays"] > best["gold_rays"]:
            best = r
    out["forearm_band_0.52_to_0.70_H_seen_from_the_aisle"] = best
    json.dump(out, open(out_path, "w"), indent=1)
    print("[king7 diag baked]", json.dumps(out))


main()

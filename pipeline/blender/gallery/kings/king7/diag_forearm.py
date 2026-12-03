"""King 7: why did the robe's pattern come onto the forearms? A measure, no picture.

Run on a build's .blend:  blender -b <king7.blend> --python diag_forearm.py -- <out.json>

It makes the maps' unwrap as bake_king7.py makes it (smart_project, the same numbers), and then measures:
 1. UV: texels of the maps (2048) that a robe face and a gold face both cover in `UVMap`, and texels any two faces share.
 2. Material: how many faces carry each slot.
 3. Space: rays from the aisle's side (the front) through the chest and the arms. Where the first surface is the robe
    and a gold surface (an arm, a fist) lies close behind it, the robe stands in front of the arm: the arm is sunk into the robe.
The bake itself takes no ray from another surface for colour, metal and roughness: `bake_king7.py` bakes EMIT with
`use_selected_to_active=False`, each texel from its own face.
"""
import json
import math
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

RES = 2048
H = 3.5


def raster(uvs, res):
    """Counts, per texel, the triangles that cover its centre. uvs: (n, 3, 2) in 0..1."""
    cnt = np.zeros((res, res), dtype=np.uint16)
    p = uvs * res
    for a, b, c in p:
        x0, x1 = int(math.floor(min(a[0], b[0], c[0]))), int(math.ceil(max(a[0], b[0], c[0])))
        y0, y1 = int(math.floor(min(a[1], b[1], c[1]))), int(math.ceil(max(a[1], b[1], c[1])))
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(res, x1), min(res, y1)
        if x1 <= x0 or y1 <= y0:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-12:
            continue
        w1 = ((xs - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (ys - a[1])) / d
        w2 = ((b[0] - a[0]) * (ys - a[1]) - (xs - a[0]) * (b[1] - a[1])) / d
        inside = (w1 > 1e-4) & (w2 > 1e-4) & (w1 + w2 < 1 - 1e-4)
        cnt[y0:y1, x0:x1] += inside.astype(np.uint16)
    return cnt


def main():
    out_path = sys.argv[sys.argv.index("--") + 1]
    obj = bpy.data.objects["king7"]
    me = obj.data
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    me.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    names = [s.material.name for s in obj.material_slots]
    robe = names.index("king7_robe")
    gold = names.index("king7_gold")
    me.calc_loop_triangles()
    uvd = me.uv_layers["UVMap"].data
    tri_uv = np.array([[uvd[l].uv[:] for l in t.loops] for t in me.loop_triangles], dtype=np.float64)
    tri_mat = np.array([t.material_index for t in me.loop_triangles])
    res = {"triangles": int(len(tri_mat)), "faces_by_slot": {n: int((tri_mat == i).sum()) for i, n in enumerate(names)}}
    c_robe = raster(tri_uv[tri_mat == robe], RES)
    c_gold = raster(tri_uv[tri_mat == gold], RES)
    c_all = raster(tri_uv, RES)
    res["uv"] = {
        "texels_robe": int((c_robe > 0).sum()), "texels_gold": int((c_gold > 0).sum()),
        "texels_robe_and_gold": int(((c_robe > 0) & (c_gold > 0)).sum()),
        "texels_two_or_more_faces": int((c_all > 1).sum()),
        "uv_out_of_0_1": int(((tri_uv < 0) | (tri_uv > 1)).any(axis=(1, 2)).sum()),
    }
    # space: the figure faces -X in the blend; rays run along +X from before it
    base = Vector(obj["king7_base_blender"])
    vs = [obj.matrix_world @ v.co for v in me.vertices]
    tris = [tuple(t.vertices) for t in me.loop_triangles]
    def tree(slot):
        idx = [i for i, m in enumerate(tri_mat) if m == slot]
        return BVHTree.FromPolygons(vs, [tris[i] for i in idx]), idx
    t_robe, _ = tree(robe)
    t_gold, _ = tree(gold)
    x0 = min(v.x for v in vs) - 0.5
    step = 0.004
    ys = np.arange(base.y - 0.16 * H, base.y + 0.16 * H, step)
    zs = np.arange(base.z + 0.48 * H, base.z + 0.76 * H, step)
    sunk = []
    n_arm_front = 0
    for z in zs:
        for y in ys:
            o = Vector((x0, y, z))
            hr = t_robe.ray_cast(o, Vector((1, 0, 0)))
            hg = t_gold.ray_cast(o, Vector((1, 0, 0)))
            if hr[0] is None or hg[0] is None:
                continue
            dr, dg = hr[3], hg[3]
            if dg < dr:
                n_arm_front += 1
            elif dg - dr < 0.10:  # the robe is the first surface, and gold lies close behind it
                sunk.append(((y - base.y) / H, (z - base.z) / H, dg - dr))
    res["space"] = {"step_m": step, "rays_gold_before_robe": n_arm_front, "rays_robe_before_gold_within_0.10m": len(sunk)}
    if sunk:
        a = np.array(sunk)
        for nm, sel in (("y_negative_side", a[:, 0] < 0), ("y_positive_side", a[:, 0] >= 0)):
            s = a[sel]
            if len(s):
                res["space"][nm] = {"rays": int(len(s)), "area_cm2": round(len(s) * step * step * 1e4, 1),
                                    "across_frac_H": [round(float(s[:, 0].min()), 3), round(float(s[:, 0].max()), 3)],
                                    "height_frac_H": [round(float(s[:, 1].min()), 3), round(float(s[:, 1].max()), 3)],
                                    "depth_m_median_max": [round(float(np.median(s[:, 2])), 4), round(float(s[:, 2].max()), 4)]}
    json.dump(res, open(out_path, "w"), indent=1)
    print("[king7 diag]", json.dumps(res))


main()

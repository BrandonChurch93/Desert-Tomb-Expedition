"""King 7, round 14: is the lid line in sight? Read from the built mesh, no picture.

blender -b out/work/king7/king7.blend --python measure_lid_line_mesh.py

Rays are sent from the aisle (the figure's front) level into each eye, at the eye's middle and at a third of its breadth to each
side, every 0.0005 H from 0.862 to 0.884 H. For each ray: is the first face hit a lid (its vertices carry the weight k7_lw) or
the skin; and the lid's own measure there (k7_ld: half heights above the lid line; 0 = on the line). Given: the lowest height at
which the lid is the first thing hit, and the lid line's height (where k7_ld crosses 0 on the lid's own faces, hit or hidden).
"""
import json

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

H = 3.5
obj = next(o for o in bpy.data.objects if o.type == "MESH" and o.data.attributes.get("k7_lw"))
bm = bmesh.new()
bm.from_mesh(obj.data)
bm.faces.ensure_lookup_table()
lw, ld = bm.verts.layers.float["k7_lw"], bm.verts.layers.float["k7_ld"]
M = obj.matrix_world
zs = [M @ v.co for v in bm.verts]
z0 = min(p.z for p in zs)
axis_x = 0.5 * (min(p.x for p in zs) + max(p.x for p in zs))
front_sign = None
lidv = [v for v in bm.verts if v[lw] > 0.0]
cy = sum((M @ v.co).y for v in lidv) / len(lidv)
cxm = sum((M @ v.co).x for v in lidv) / len(lidv)
allc = sum((p for p in zs), Vector()) / len(zs)
# the front: the side of the figure's middle on which the lids lie
d_front = Vector((cxm - allc.x, cy - allc.y, 0.0))
d_front = Vector((1.0 if abs(d_front.x) > abs(d_front.y) and d_front.x > 0 else -1.0 if abs(d_front.x) > abs(d_front.y) else 0.0,
                  0.0 if abs(d_front.x) > abs(d_front.y) else (1.0 if d_front.y > 0 else -1.0), 0.0))
side = Vector((-d_front.y, d_front.x, 0.0))
bvh = BVHTree.FromBMesh(bm)
Mi = M.inverted()
out = {"object": obj.name, "front": [d_front.x, d_front.y], "lid_vertices": len(lidv)}
eyes = {}
for v in lidv:
    p = M @ v.co
    s = (p - allc).dot(side)
    eyes.setdefault("a" if s < 0 else "b", []).append(p)
for name, pts in eyes.items():
    c = sum(pts, Vector()) / len(pts)
    half = 0.5 * (max((p - allc).dot(side) for p in pts) - min((p - allc).dot(side) for p in pts))
    res = {"centre_height_H": round((c.z - z0) / H, 4), "from_axis_H": round((c - allc).dot(side) / H, 4)}
    for label, off in (("inner or outer third -", -0.33), ("middle", 0.0), ("inner or outer third +", 0.33)):
        lowest_lid, line_seen, line_at = None, None, None
        prev = None
        f = 0.862
        while f < 0.8841:
            o = Vector((c.x, c.y, z0 + f * H)) + side * (off * half) + d_front * 1.0
            hit, nrm, idx, dist = bvh.ray_cast(Mi @ o, (Mi.to_3x3() @ (-d_front)).normalized())
            if hit is not None:
                face = bm.faces[idx]
                is_lid = min(v[lw] for v in face.verts) > 0.0 or sum(v[lw] for v in face.verts) / len(face.verts) > 0.2
                if is_lid:
                    val = sum(v[ld] for v in face.verts) / len(face.verts)
                    if lowest_lid is None:
                        lowest_lid = (round(f, 4), round(val, 2))
                    if prev is not None and prev < 0.0 <= val and line_seen is None:
                        line_seen = round(f, 4)
                    prev = val
            f += 0.0005
        # the line on the lid's own faces, seen or not
        best = None
        for v in lidv:
            p = M @ v.co
            if abs((p - c).dot(side) - off * half) < 0.12 * half and (best is None or abs(v[ld]) < best[0]):
                best = (abs(v[ld]), round((p.z - z0) / H, 4))
        res[label] = {"lowest height where the lid is in sight (H, its k7_ld there)": lowest_lid, "the line crosses in sight at H": line_seen, "the line on the lid's own faces at H": best[1] if best else None}
    out[name] = res
print("[king7] LID_LINE_SIGHT " + json.dumps(out))

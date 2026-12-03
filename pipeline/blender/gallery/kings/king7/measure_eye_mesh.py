"""King 7, round 15: the eye's rows read from the built mesh, as the front still's camera sees them. No picture, no line.

blender -b out/work/king7/king7.blend --python measure_eye_mesh.py

The front still's camera stands 16 m before the figure at half its height (render_king7.py), so a row of the still at the height
f (fraction of H, read on the figure's middle plane) shows the mesh a little under f at the face. Here a ray is sent from that
camera through each row from 0.856 to 0.904 H (every 0.002 H) at each eye's middle. For each row: what is hit first (the lid or
the skin), how far behind the column's foremost hit it lies (mm), and how the face hit leans (degrees from upright: above 0 it
looks up, under 0 it looks down). Given for each eye: the rows where the lid is in sight, and the rows where the face hit looks
down by more than 10 degrees (an overhang: the dark under the brow). measure_eye_profile.py reads the same rows on the sheet and
on the still.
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
lw = bm.verts.layers.float["k7_lw"]
M = obj.matrix_world
ps = [M @ v.co for v in bm.verts]
z0 = min(p.z for p in ps)
allc = sum(ps, Vector()) / len(ps)
lidv = [v for v in bm.verts if v[lw] > 0.0]
cy, cxm = sum((M @ v.co).y for v in lidv) / len(lidv), sum((M @ v.co).x for v in lidv) / len(lidv)
dfr = Vector((cxm - allc.x, cy - allc.y, 0.0))
d_front = Vector((1.0 if dfr.x > 0 else -1.0, 0.0, 0.0)) if abs(dfr.x) > abs(dfr.y) else Vector((0.0, 1.0 if dfr.y > 0 else -1.0, 0.0))
side = Vector((-d_front.y, d_front.x, 0.0))
bvh = BVHTree.FromBMesh(bm)
Mi = M.inverted()
eyes = {}
for v in lidv:
    p = M @ v.co
    eyes.setdefault("a" if (p - allc).dot(side) < 0 else "b", []).append(p)
out = {"front": [d_front.x, d_front.y]}
for name, pts in sorted(eyes.items()):
    c = sum(pts, Vector()) / len(pts)
    s_off = (c - allc).dot(side)
    rows = []
    f = 0.856
    while f < 0.9041:
        mid = Vector((allc.x, allc.y, z0 + f * H)) + side * s_off  # the row on the figure's middle plane
        cam = Vector((allc.x, allc.y, z0 + 0.5 * H)) + side * s_off + d_front * 16.0
        d = (mid - cam).normalized()
        hit, nrm, idx, dist = bvh.ray_cast(Mi @ cam, (Mi.to_3x3() @ d).normalized())
        if hit is not None:
            face = bm.faces[idx]
            n = (M.to_3x3() @ face.normal).normalized()
            if n.dot(d_front) < 0:
                n = -n
            rows.append({"f": round(f, 3), "lid": sum(v[lw] for v in face.verts) / len(face.verts) > 0.2, "front": (M @ hit).dot(d_front),
                         "lean": round(__import__("math").degrees(__import__("math").asin(max(-1.0, min(1.0, n.z)))), 1)})
        f += 0.002
    fm = max(r["front"] for r in rows)
    for r in rows:
        r["behind_mm"] = round((fm - r.pop("front")) * 1000.0, 1)
    lid_rows = [r["f"] for r in rows if r["lid"]]
    down = [r["f"] for r in rows if r["lean"] < -10.0]
    out[name] = {"from_axis_H": round(s_off / H, 4), "lid_in_sight_H": [min(lid_rows), max(lid_rows)] if lid_rows else None,
                 "looks_down_over_10_deg_H": [min(down), max(down)] if down else None,
                 "rows (f, lid, lean, behind mm)": [(r["f"], int(r["lid"]), r["lean"], r["behind_mm"]) for r in rows]}
print("[king7] EYE_MESH " + json.dumps(out))

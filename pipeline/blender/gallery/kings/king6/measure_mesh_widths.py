"""King 6: the mesh's width seen from the front, by height, beside the sheet's (widths_table.json). Measured by code.

Run: blender --background out/work/king6/king6.blend --python measure_mesh_widths.py   (after build_king6.py)
"""
import json
import os

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
H = 3.5
sheet = json.load(open(os.path.join(HERE, "widths_table.json")))
ob = max((o for o in bpy.data.objects if o.type == "MESH"), key=lambda o: len(o.data.vertices))
me = ob.data
co = [ob.matrix_world @ v.co for v in me.vertices]
z0 = min(c.z for c in co)
ext = [max(c.x for c in co) - min(c.x for c in co), max(c.y for c in co) - min(c.y for c in co)]
ax = 0 if False else None
# the width runs across the aisle's view: the king faces +X in the world, so his width lies along Blender's Y
# Dec 3, 9:52 AM MT: over 0.727 H the staff's top stands free beside the neck (to 0.755 H, its outer edge 0.075 H from
# the middle line). The sheet's rows there are the neck's and the shoulders' own run; the mesh's rows counted the staff
# and stood 0.027 H wider at 0.740 and 0.735. The staff is left out of the rows over 0.727 H.
pf = me.attributes["partf"].data if "partf" in me.attributes else None
STAFF = 9       # PARTS.index("staff") in build_king6.py
is_staff = [pf is not None and int(round(pf[i].value)) == STAFF for i in range(len(me.vertices))]
edges = [(co[e.vertices[0]], co[e.vertices[1]], is_staff[e.vertices[0]] or is_staff[e.vertices[1]]) for e in me.edges]
rows = {}
for f in [round(0.74 - 0.005 * i, 3) for i in range(0, 148)]:      # to 0.005 H: the foot block's rows too (measure_foot.py)
    z = z0 + f * H
    ys = []
    for a, b, st in edges:
        if st and f > 0.727:
            continue
        if (a.z - z) * (b.z - z) <= 0 and a.z != b.z:
            t = (z - a.z) / (b.z - a.z)
            ys.append(a.y + (b.y - a.y) * t)
    if ys:
        rows[f] = (max(ys) - min(ys)) / H
out = {}
print(f"[king6] object {ob.name}; soles z {z0:.3f}")
for k, v in sheet["named"].items():
    b = rows[v["height"]]
    out[k] = {"height": v["height"], "sheet": v["width"], "built": round(b, 4), "diff": round(b - v["width"], 4)}
    print(f"  {k:14s} at {v['height']:.3f}H  sheet {v['width']:.4f}  built {b:.4f}  diff {b - v['width']:+.4f}")
worst = sorted(((abs(rows[float(k)] - v["width"]), float(k), v["width"], rows[float(k)]) for k, v in sheet["profile"].items() if float(k) in rows), reverse=True)[:8]
print("  largest differences (height, sheet, built):", [(round(w[1], 3), w[2], round(w[3], 4)) for w in worst])
json.dump({"named": out, "profile_built": {f"{k:.3f}": round(v, 4) for k, v in rows.items()}}, open(os.path.join(HERE, "widths_built.json"), "w"), indent=1)

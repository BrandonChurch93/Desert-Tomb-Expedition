"""King 2: the scales across the robe's front on the mesh, by code. A scale is one connected piece of the robe's
faces that carries a stone material; it counts for the front when its mean normal looks to the front (-Y in the
build's space). Rows are told apart by the height of the scale's centre.

  .tools/blender-4.5.17-linux-x64/blender --background out/work/k2/king2_build.blend --python pipeline/blender/gallery/kings/king2/count_scales.py
Writes pipeline/blender/gallery/kings/king2/mesh_scales.json.
"""
import json, os
import bpy, bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ob = bpy.data.objects["king_right2"]
bm = bmesh.new(); bm.from_mesh(ob.data)
part = bm.faces.layers.int["k2_part"]
zs = [v.co.z for v in bm.verts]
z0, H = min(zs), 3.5
seen, scales = set(), []
for f in bm.faces:
    if f in seen or f[part] != 5 or f.material_index == 0:
        continue
    stack, comp = [f], []
    seen.add(f)
    while stack:
        g = stack.pop(); comp.append(g)
        for e in g.edges:
            for h in e.link_faces:
                if h not in seen and h[part] == 5 and h.material_index != 0:
                    seen.add(h); stack.append(h)
    area = sum(g.calc_area() for g in comp)
    c = sum((g.calc_center_median() * g.calc_area() for g in comp), comp[0].calc_center_median() * 0) / area
    n = sum((g.normal * g.calc_area() for g in comp), comp[0].normal * 0) / area
    scales.append(((c.z - z0) / H, n.y, max(v.co.x for g in comp for v in g.verts) - min(v.co.x for g in comp for v in g.verts)))
scales.sort()
rows, cur = [], [scales[0]]
for s in scales[1:]:
    if s[0] - cur[-1][0] > 0.012:
        rows.append(cur); cur = [s]
    else:
        cur.append(s)
rows.append(cur)
table = [{"height": round(float(np.mean([s[0] for s in r])), 4), "round": len(r), "front": sum(1 for s in r if s[1] < -0.15),
          "width_fraction_of_H_median": round(float(np.median([s[2] for s in r if s[1] < -0.6] or [0])) / H, 4)} for r in rows]
out = {"scales": len(scales), "rows": len(rows), "round_median": float(np.median([t["round"] for t in table])),
       "front_median": float(np.median([t["front"] for t in table])), "table": table}
json.dump(out, open(os.path.join(HERE, "mesh_scales.json"), "w"), indent=2)
print("K2 scales:", json.dumps({k: v for k, v in out.items() if k != "table"}), [(t["round"], t["front"]) for t in table])

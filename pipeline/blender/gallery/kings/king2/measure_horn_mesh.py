"""King 2: the mesh's horn read as the sheet's is (horn_stations.py), and the cape's scales counted on the mesh.

The head-dress's faces are drawn by code into a mask, seen from the front, at the sheet's scale (1164 px for H), cut
as the sheet's mask is cut (outside the cap's top width, above the brow). No picture is written or opened.

  .tools/blender-4.5.17-linux-x64/blender --background out/work/k2/king2_build.blend --python pipeline/blender/gallery/kings/king2/measure_horn_mesh.py
Writes mesh_horn.json (horn stations, cape scales).
"""
import json, os, sys
import bpy, bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import horn_stations as HS
import horn_root as HR

ob = bpy.data.objects["king_right2"]
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.triangulate(bm, faces=bm.faces[:])
part = bm.faces.layers.int["k2_part"]
z0, H, HPX = min(v.co.z for v in bm.verts), 3.5, 1164
W, Hh = 700, 1300
cx, y_sole = 350, 1250
mask = np.zeros((Hh, W), dtype=bool)
for f in bm.faces:
    if f[part] != 3:
        continue
    p = [(cx + v.co.x / H * HPX, y_sole - (v.co.z - z0) / H * HPX) for v in f.verts]
    xs = [q[0] for q in p]; ys = [q[1] for q in p]
    if max(xs) < cx:
        continue
    x0, x1 = max(0, int(min(xs))), min(W - 1, int(max(xs)) + 1)
    y0, y1 = max(0, int(min(ys))), min(Hh - 1, int(max(ys)) + 1)
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.0, np.arange(y0, y1 + 1) + 0.0)
    (ax, ay), (bx, by), (cx_, cy_) = p
    d = (by - cy_) * (ax - cx_) + (cx_ - bx) * (ay - cy_)
    if abs(d) < 1e-9:
        continue
    l1 = ((by - cy_) * (gx - cx_) + (cx_ - bx) * (gy - cy_)) / d
    l2 = ((cy_ - ay) * (gx - cx_) + (ax - cx_) * (gy - cy_)) / d
    inside = (l1 >= -0.02) & (l2 >= -0.02) & (1 - l1 - l2 >= -0.02)
    mask[y0:y1 + 1, x0:x1 + 1] |= inside
mask[:, :int(round(cx + HS.CUT_X * HPX))] = False
mask[int(round(y_sole - HS.CUT_F * HPX)):, :] = False
out = {"horn_right": HS.stations(mask, cx, HPX, y_sole), "horn_root": HR.root(mask, cx, HPX, y_sole)}

# the cape's scales: one connected piece of the cape's faces that carries a stone material
seen, scales = set(), []
for f in bm.faces:
    if f in seen or f[part] != 6 or f.material_index == 0:
        continue
    stack, comp = [f], []
    seen.add(f)
    while stack:
        g = stack.pop(); comp.append(g)
        for e in g.edges:
            for h in e.link_faces:
                if h not in seen and h[part] == 6 and h.material_index != 0:
                    seen.add(h); stack.append(h)
    area = sum(g.calc_area() for g in comp)
    c = sum((g.calc_center_median() * g.calc_area() for g in comp), comp[0].calc_center_median() * 0) / area
    n = sum((g.normal * g.calc_area() for g in comp), comp[0].normal * 0) / area
    xs = [v.co.x for g in comp for v in g.verts]
    scales.append((round((c.z - z0) / H, 4), n.y, (max(xs) - min(xs)) / H, c.x / H))
out["cape_scales"] = len(scales)
scales.sort()
rows, cur = [], [scales[0]]
for sc in scales[1:]:
    if sc[0] - cur[-1][0] > 0.003:      # a row is a ring of scales at one height
        rows.append(cur); cur = [sc]
    else:
        cur.append(sc)
rows.append(cur)
out["cape_rows"] = [{"height": round(float(np.mean([q[0] for q in r])), 4), "round": len(r), "front_half": sum(1 for q in r if q[1] < 0.0),
                     "pitch_across_front_fraction_of_H": round(float(np.median(np.diff(sorted(q[3] for q in r if q[1] < -0.5)))), 4) if sum(1 for q in r if q[1] < -0.5) > 2 else None}
                    for r in reversed(rows)]
out["cape_scales_front"] = sum(1 for s in scales if s[1] < -0.15)
fw = [s[2] for s in scales if s[1] < -0.5]
out["cape_scale_width_front_fraction_of_H_median"] = round(float(np.median(fw)), 4) if fw else None
json.dump(out, open(os.path.join(HERE, "mesh_horn.json"), "w"), indent=2)
print("K2 horn and cape on the mesh:", json.dumps(out))

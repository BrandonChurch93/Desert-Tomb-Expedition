"""pass M: which parts make the ledge at the shoulder cap. Reads a built blend; prints objects, materials and, in a window
(lat 0.11-0.16 H, 0.62-0.74 H), each object's/material's vertex count and its z range."""
import bpy, sys
from collections import defaultdict
H = 3.5
for o in bpy.data.objects:
    if o.type != 'MESH':
        continue
    me = o.data
    ys = [ (o.matrix_world @ v.co) for v in me.vertices]
    cy = 0.5 * (max(p.y for p in ys) + min(p.y for p in ys))
    print("OBJ", o.name, len(me.vertices), "mats", [m.name if m else None for m in me.materials], "z", round(min(p.z for p in ys), 3), round(max(p.z for p in ys), 3), "y mid", round(cy, 3), "x", round(min(p.x for p in ys), 3), round(max(p.x for p in ys), 3))
    d = defaultdict(list)
    for poly in me.polygons:
        c = o.matrix_world @ poly.center
        zl = (c.z + 2.8) / H
        lat = abs(c.y - cy) / H
        if 0.105 < lat < 0.16 and 0.60 < zl < 0.76:
            d[poly.material_index].append((zl, lat, c.x))
    for k, a in sorted(d.items()):
        print("   mat", k, me.materials[k].name if k < len(me.materials) and me.materials[k] else None, "faces", len(a), "zl", round(min(t[0] for t in a), 3), round(max(t[0] for t in a), 3), "lat", round(min(t[1] for t in a), 3), round(max(t[1] for t in a), 3))
    vg = [g.name for g in o.vertex_groups][:60]
    print("   groups", len(o.vertex_groups), vg[:40])

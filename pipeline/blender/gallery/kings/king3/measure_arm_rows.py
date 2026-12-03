"""The upper arm itself on the viewer's right, row by row, on the mesh (the lead's mail of Dec 3, 2026, 15:31 MST, point 3).

  blender -b out/work/king3/king3_form.blend --python pipeline/blender/gallery/kings/king3/measure_arm_rows.py

On a picture the gold between the robe's edge and the figure's outer edge holds the spear's shaft as well as the arm where
the shaft lies against the arm (measure_arm_inner.py). Here rays go from the front, level, along the rows 0.65, 0.60 and
0.55 H, every 0.0005 H from the middle line outward on the viewer's right (+x), and each ray names the part it meets first.
For each row: the runs of parts in order, the spear's shaft's run, and the arm's own run: the body's skin from the figure's
outer edge inward to where another part, or a step in depth of more than 0.005 H between two neighbouring rays (the arm before the chest), ends it.
Writes arm_rows.json beside this file. No picture is made or opened.
"""
import json, os
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
H = 3.5
NAMES = ["body", "robe", "collar", "hem", "helmet", "crown", "mace", "spear", "eyes"]
ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))
me = ob.data
part = [d.value for d in me.attributes["part"].data]
bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
out = {"sheet_arm_at_row_0.60(picture: from the dark line beside the robe to the outer edge)": [0.099, 0.170, 0.071]}
STEP = 0.0005
for row in (0.65, 0.60, 0.55):
    xs = np.arange(0.05, 0.21, STEP)
    hits = [bvh.ray_cast(Vector((x * H, -2.0, row * H)), Vector((0, 1, 0))) for x in xs]
    ps = [None if h[0] is None else part[h[2]] for h in hits]
    ys = [None if h[0] is None else h[0].y / H for h in hits]
    runs = []
    for i, p in enumerate(ps):
        if runs and runs[-1][0] == p:
            runs[-1][2] = round(float(xs[i]) + STEP, 4)
        else:
            runs.append([p, round(float(xs[i]), 4), round(float(xs[i]) + STEP, 4)])
    last = max(i for i, p in enumerate(ps) if p is not None)
    i = last
    while i > 0 and ps[i - 1] == 0 and abs(ys[i - 1] - ys[i]) < 0.005:
        i -= 1
    spear = [r for r in runs if r[0] == 7]
    out["row_%.2f" % row] = {
        "runs(part, from, to)": [[("none" if r[0] is None else NAMES[r[0]]), r[1], r[2]] for r in runs],
        "outer_edge": round(float(xs[last]) + STEP, 4),
        "arm_from": round(float(xs[i]), 4),
        "arm_breadth": round(float(xs[last] - xs[i]) + STEP, 4),
        "spear_shaft(from, to)": [spear[0][1], spear[-1][2]] if spear else None,
    }
    print("[king3] arm row %.2f: arm %.4f to %.4f (%.4f); spear %s; runs %s" % (row, xs[i], xs[last] + STEP, xs[last] - xs[i] + STEP, out["row_%.2f" % row]["spear_shaft(from, to)"], out["row_%.2f" % row]["runs(part, from, to)"]))
json.dump(out, open(os.path.join(HERE, "arm_rows.json"), "w"), indent=1)

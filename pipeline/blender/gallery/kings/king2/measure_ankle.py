"""King 2, follow-up 9: how stepped the ankles' outline is, read from an exported model (no picture is used).

  blender --background --python measure_ankle.py -- <king2.glb> [<king2.glb> ...]

For each model, from over the toes (0.022 H above the soles) to 3 cm under the hem, every 1 cm of height: the mesh's
edges that cross that height are cut there and the outermost cut to either side (across the figure) is the
outline. The measure is the root mean square of the outline's second difference (how far each height's edge lies
from the mean of those over and under it), in millimetres, and the greatest single step. A smooth outline gives
a small number.
"""
import json, math, os, sys
import bpy
import numpy as np

H = 3.5
F_HEM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sheet_table.json")))["heights_fraction_of_H"]["hem"]


def outline(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    P, E = [], []
    for ob in bpy.data.objects:
        if ob.type == "MESH":
            mw, base = ob.matrix_world, len(P)
            P += [tuple(mw @ v.co) for v in ob.data.vertices]
            E += [(base + e.vertices[0], base + e.vertices[1]) for e in ob.data.edges]
    P, E = np.array(P), np.array(E)
    z0 = P[:, 2].min()
    low = P[P[:, 2] - z0 < 0.04 * H]
    # across the figure: the horizontal axis along which the feet lie side by side. The pair is 0.70 m across and
    # a foot 0.85 m long, so it is the shorter of the two low down.
    ax = 0 if np.ptp(low[:, 0]) < np.ptp(low[:, 1]) else 1
    mid = 0.5 * (low[:, ax].max() + low[:, ax].min())
    lo, hi, step = 0.022 * H, F_HEM * H - 0.03, 0.01     # 3 cm under the hem: the robe's lowest scales stay out
    a, b = P[E[:, 0]], P[E[:, 1]]
    res = {"hem_fraction": F_HEM, "from_to_m": [round(lo, 3), round(hi, 3)]}
    for name, sg in (("one side", 1.0), ("other side", -1.0)):
        edge = []
        z = lo
        while z <= hi:
            zz = z0 + z
            cr = (a[:, 2] - zz) * (b[:, 2] - zz) < 0          # the edges that cross this height
            t = (zz - a[cr, 2]) / (b[cr, 2] - a[cr, 2])
            x = a[cr, ax] + t * (b[cr, ax] - a[cr, ax])
            edge.append(float((sg * (x - mid)).max()))
            z += step
        d2 = [edge[i] - 0.5 * (edge[i - 1] + edge[i + 1]) for i in range(1, len(edge) - 1)]
        res[name] = {"heights": len(edge), "rms_mm": round(1000 * math.sqrt(sum(d * d for d in d2) / len(d2)), 2),
                     "max_step_mm": round(1000 * max(abs(d) for d in d2), 2),
                     "half_width_m": [round(e, 3) for e in edge]}
    return res


out = {}
for path in sys.argv[sys.argv.index("--") + 1:]:
    out[os.path.basename(path)] = outline(path)
    print("K2 ankle outline", path, json.dumps(out[os.path.basename(path)]))
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mesh_ankle.json"), "w"), indent=1)

"""King 3: where both soles and the spear's butt lie against the plinth's top and the floor (metres), by code.

The king is placed as the loader places him: the layout's placing plus lean_contact.json (tilt and offset).
Measured against (a) the layout's box "Plinth, left 3" (its top), (b) the gallery's floor, and (c) the broken plinth
as the staging scene draws it at left 3 (src/world/gallery/architecture.ts, "7. 16 Stone plinths": a lower half
and a tilted upper slab; that drawing is the hall's architecture and is not King 3's). Writes contact_check.json.

  .tools/blender-4.5.17-linux-x64/blender -b out/work/king3/king3_maps.blend \
      --python pipeline/blender/gallery/kings/king3/measure_contact.py
"""
import json
import math
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..")))
from common import load_gallery_layout  # noqa: E402

BODY, SPEAR = 0, 7     # finish_king3.py's part numbers
H = 3.5
area = load_gallery_layout()
solids = area["solids"]
king = next(s for s in solids if s["name"].startswith("Gold king, left 3"))
plinth = next(s for s in solids if s["name"] == "Plinth, left 3")
floor = next(s for s in solids if s["name"] == "Gallery floor")
plinth_top = plinth["centre"][1] + plinth["size"][1] / 2
floor_top = floor["centre"][1] + floor["size"][1] / 2
contact = json.load(open(os.path.join(HERE, "lean_contact.json")))["contact"]

ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))
me = ob.data
n = len(me.vertices)
co = np.empty(n * 3)
me.vertices.foreach_get("co", co)
co = co.reshape(n, 3)
loc = np.stack([co[:, 0], co[:, 2], -co[:, 1]], axis=1)     # the figure's own space in three.js axes
part_of_vertex = np.full(n, -1)
pa = me.attributes["part"].data
for p in me.polygons:
    for vi in p.vertices:
        part_of_vertex[vi] = pa[p.index].value

f, t = math.pi / 2, math.radians(contact["tilt_z_deg"])
ry = np.array([[math.cos(f), 0, math.sin(f)], [0, 1, 0], [-math.sin(f), 0, math.cos(f)]])
rz = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
base = np.array([king["centre"][0], king["centre"][1] - king["size"][1] / 2, king["centre"][2]])
W = loc @ (ry @ rz).T + base + np.array(contact["offset_m"])

# the broken plinth as the staging scene draws it (architecture.ts): px, floorLevel, pz and the plinth's size are the layout's
plW, plH, plD = plinth["size"]
px, pz = plinth["centre"][0], plinth["centre"][2]
lower_top = floor_top + plH * 0.52
slab_c = np.array([px - 0.12, floor_top + plH * 0.66, pz + 0.08])
slab_half = 0.5 * np.array([plW * 0.65, plH * 0.42, plD * 0.72])
rx_, ry_, rz_ = 0.08, 0.12, 0.22                             # Euler 'YXZ': R = Ry * Rx * Rz


def r_x(a): return np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
def r_y(a): return np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
def r_z(a): return np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])


R_slab = r_y(ry_) @ r_x(rx_) @ r_z(rz_)


def slab_surface_y_below(p):
    """Height of the drawn slab's top face straight below the point p, or None when the slab is not below it."""
    nrm = R_slab[:, 1]
    top_c = slab_c + nrm * slab_half[1]
    y = top_c[1] - (nrm[0] * (p[0] - top_c[0]) + nrm[2] * (p[2] - top_c[2])) / nrm[1]
    q = R_slab.T @ (np.array([p[0], y, p[2]]) - slab_c)
    return float(y) if abs(q[0]) <= slab_half[0] and abs(q[2]) <= slab_half[2] else None


def inside_box_xz(p, s):
    c, z = s["centre"], s["size"]
    return bool(abs(p[0] - c[0]) <= z[0] / 2 and abs(p[2] - c[2]) <= z[2] / 2)


def report(name, idx):
    P = W[idx]
    lo = P[np.argmin(P[:, 1])]
    hi_of_sole = float(P[:, 1].max())
    sy = slab_surface_y_below(lo)
    return {
        "what": name,
        "lowest_point_three": [round(float(v), 3) for v in lo],
        "above_layout_plinth_top_m": round(float(lo[1] - plinth_top), 4),
        "above_floor_m": round(float(lo[1] - floor_top), 4),
        "over_layout_plinth(in x and z)": inside_box_xz(lo, plinth),
        "highest_point_of_this_part_above_layout_plinth_top_m": round(hi_of_sole - plinth_top, 4),
        "above_drawn_lower_half_top_m": round(float(lo[1] - lower_top), 4),
        "above_drawn_tilted_slab_m": None if sy is None else round(float(lo[1] - sy), 4),
        "points_within_0.005_m_of_layout_plinth_top": int((P[:, 1] - plinth_top < 0.005).sum()),
    }


sole = (part_of_vertex == BODY) & (loc[:, 1] < 0.004 * H)
out = {
    "placing": {"tilt_z_deg": contact["tilt_z_deg"], "offset_m": contact["offset_m"]},
    "layout_plinth_top_y": plinth_top, "floor_y": floor_top,
    "drawn_broken_plinth(architecture.ts)": {"lower_half_top_y": round(lower_top, 3), "tilted_slab_centre": [round(float(v), 3) for v in slab_c],
                                             "tilted_slab_size": [round(float(2 * v), 3) for v in slab_half], "euler_YXZ_rad": [rx_, ry_, rz_]},
    "sole_toward_the_pillar(+z in the world)": report("sole on the pillar's side", sole & (W[:, 2] > np.median(W[sole, 2]))),
    "sole_away_from_the_pillar(-z in the world)": report("sole away from the pillar", sole & (W[:, 2] <= np.median(W[sole, 2]))),
    "spear_butt": report("spear, lowest point", part_of_vertex == SPEAR),
}
json.dump(out, open(os.path.join(HERE, "contact_check.json"), "w"), indent=1)
print(json.dumps(out, indent=1))

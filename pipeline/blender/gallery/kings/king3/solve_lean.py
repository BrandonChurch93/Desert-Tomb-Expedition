"""King 3: the lean as contact (the lead's ruling of Dec 3, 07:19 MST).

"Contact, never a body inside another. No vertex deeper than 0.005 m inside pillar left 3 or the plinth's top.
Find by code the smallest change of the lean's angle and offset from the placing in world/layout.json that
brings the deepest point to the pillar's surface and sets the soles' edge on the plinth's top."

world/layout.json is not changed. The answer is written to lean_contact.json beside this file; the loader
holds the same numbers in one constant (KING3_LEAN_CONTACT) and a test compares the two.

How "smallest" is measured: the largest distance any vertex of the figure moves from where the layout's
placing puts it (metres). Searched: the tilt (deg) and an offset along z, with x kept (he leans straight at the
pillar); the offset along y follows from the soles (the lowest vertex is set on the plinth's top). For each tilt
the z offset is the one that brings the deepest vertex to the pillar's surface. Also written for the lead's
choice: the angle alone (x and z kept), and what a free x would give (not taken).

Run after finish_king3.py:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/king3/king3_maps.blend \
      --python pipeline/blender/gallery/kings/king3/solve_lean.py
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

TOUCH = 0.001          # the deepest vertex ends this far inside the surface (metres): contact, under the 0.005 allowed
area = load_gallery_layout()
solids = area["solids"]
king = next(s for s in solids if s["name"].startswith("Gold king, left 3"))
pillar = next(s for s in solids if s["name"] == "Painted gilded pillar, left 3")
plinth = next(s for s in solids if s["name"] == "Plinth, left 3")
plinth_top = plinth["centre"][1] + plinth["size"][1] / 2

ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))
me = ob.data
n = len(me.vertices)
co = np.empty(n * 3, dtype=np.float64)
me.vertices.foreach_get("co", co)
co = co.reshape(n, 3)
# the figure's own space in three.js axes (x, y up, z): Blender (x, y, z) -> (x, z, -y)
loc = np.stack([co[:, 0], co[:, 2], -co[:, 1]], axis=1)


def rot(tilt_deg):
    """Ry(+90 deg) * Rz(tilt): as src/world/gallery/kings.ts turns and tilts the staging king."""
    f = math.pi / 2
    t = math.radians(tilt_deg)
    ry = np.array([[math.cos(f), 0, math.sin(f)], [0, 1, 0], [-math.sin(f), 0, math.cos(f)]])
    rz = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
    return ry @ rz


base = np.array([king["centre"][0], king["centre"][1] - king["size"][1] / 2, king["centre"][2]])


def place(tilt_deg, off=(0.0, 0.0, 0.0)):
    return loc @ rot(tilt_deg).T + base + np.array(off)


def depth(solid, pts):
    c = np.array(solid["centre"], dtype=float)
    s = np.array(solid["size"], dtype=float)
    d = pts - c
    if solid.get("shape") == "cylinder":
        return np.minimum(s[0] / 2 - np.hypot(d[:, 0], d[:, 2]), s[1] / 2 - np.abs(d[:, 1]))
    return np.min(s / 2 - np.abs(d), axis=1)


P0 = place(king["tilt_z_deg"])
before = {"pillar_deepest_m": round(float(depth(pillar, P0).max()), 4), "plinth_deepest_m": round(float(depth(plinth, P0).max()), 4),
          "pillar_vertices_inside": int((depth(pillar, P0) > 0).sum()), "plinth_vertices_inside": int((depth(plinth, P0) > 0).sum())}


def solve(tilt_deg, dx):
    """dy from the soles, dz from the pillar. Returns (cost, dy, dz) or None if the pillar cannot be reached."""
    R = loc @ rot(tilt_deg).T + base
    dy = (plinth_top - TOUCH) - R[:, 1].min()
    R = R + np.array([dx, dy, 0.0])
    lo, hi = -0.6, 0.6                      # dz: more is toward the pillar
    if depth(pillar, R + np.array([0, 0, hi])).max() < TOUCH:
        return None
    for _ in range(40):
        mid = (lo + hi) / 2
        if depth(pillar, R + np.array([0, 0, mid])).max() > TOUCH:
            hi = mid
        else:
            lo = mid
    dz = (lo + hi) / 2
    P = R + np.array([0, 0, dz])
    return float(np.linalg.norm(P - P0, axis=1).max()), float(dy), float(dz)


# 1. x kept (he leans straight at the pillar, in the plane of the layout's tilt): the tilt is searched, z follows
best = None
rows = []
for tilt100 in range(1000, 2001, 5):
    t = tilt100 / 100.0
    r = solve(t, 0.0)
    if r is None:
        continue
    if tilt100 % 100 == 0:
        rows.append({"tilt_deg": t, "dx": 0.0, "dy": round(r[1], 4), "dz": round(r[2], 4), "largest_move_m": round(r[0], 4)})
    if best is None or r[0] < best[0] - 1e-9:
        best = (r[0], t, 0.0, r[1], r[2])
cost, tilt, dx, dy, dz = best
tilt, dx, dy, dz = round(tilt, 2), 0.0, round(dy, 4), round(dz, 4)
# 2. for the lead's choice: the angle alone (x and z kept), by bisection on the tilt
lo_t, hi_t = 5.0, king["tilt_z_deg"]
for _ in range(40):
    mid = (lo_t + hi_t) / 2
    R = loc @ rot(mid).T + base
    R[:, 1] += (plinth_top - TOUCH) - R[:, 1].min()
    if depth(pillar, R).max() > TOUCH:
        hi_t = mid
    else:
        lo_t = mid
ra = solve(lo_t, 0.0)
angle_only = {"tilt_deg": round(lo_t, 2), "dy": round(ra[1], 4), "dz": 0.0, "largest_move_m": round(ra[0], 4)}
# 3. not taken: with x free the search runs to its bound (he slides sideways round the pillar's curve toward the aisle,
#    which is no rest); named here with the bound it reached
free = None
for dxi in range(-30, 31):
    r = solve(king["tilt_z_deg"], dxi / 100.0)
    if r is not None and (free is None or r[0] < free[0]):
        free = (r[0], dxi / 100.0, r[1], r[2])
free_x = None if free is None else {"tilt_deg": king["tilt_z_deg"], "dx": free[1], "dy": round(free[2], 4), "dz": round(free[3], 4),
                                    "largest_move_m": round(free[0], 4), "dx_searched": [-0.30, 0.30]}
P = place(tilt, (dx, dy, dz))
r18 = solve(king["tilt_z_deg"], 0.0)
after = {"against": []}
for s in solids:
    if s is king or s.get("shape") not in ("box", "cylinder") or s.get("kind") not in ("floor", "wall", "pillar", "plinth", "ceiling", "statue", "prop"):
        continue
    if abs(s["centre"][2] - king["centre"][2]) > 6.0 and s.get("kind") in ("statue", "prop", "pillar", "plinth"):
        continue
    d = depth(s, P)
    if d.max() > -1.0:
        after["against"].append({"solid": s["name"], "vertices_deeper_than_0.005": int((d > 0.005).sum()), "deepest_m": round(float(d.max()), 4)})
dp = depth(pillar, P)
i = int(np.argmax(dp))
soles = P[P[:, 1] < plinth_top + 0.004]
out = {
    "ruling": "contact, never a body inside another: no vertex deeper than 0.005 m inside pillar left 3 or the plinth's top",
    "layout_placing": {"centre": king["centre"], "size": king["size"], "tilt_z_deg": king["tilt_z_deg"]},
    "before": before,
    "contact": {"tilt_z_deg": tilt, "offset_m": [dx, dy, dz],
                "change_from_layout": {"tilt_deg": round(tilt - king["tilt_z_deg"], 2), "offset_m": [dx, dy, dz]},
                "largest_move_of_any_vertex_m": round(cost, 4)},
    "measure_of_smallest": "the largest distance any vertex moves from the layout's placing",
    "touch_point_on_pillar_three": [round(float(v), 3) for v in P[i]],
    "touch_height_on_figure_m": round(float(co[i, 2]), 3),
    "pillar_deepest_m": round(float(dp.max()), 4),
    "plinth_deepest_m": round(float(depth(plinth, P).max()), 4),
    "soles_on_plinth_top": {"vertices_within_0.004_m": int(len(soles)),
                            "x_range": [round(float(soles[:, 0].min()), 3), round(float(soles[:, 0].max()), 3)],
                            "z_range": [round(float(soles[:, 2].min()), 3), round(float(soles[:, 2].max()), 3)],
                            "plinth_x_range": [plinth["centre"][0] - plinth["size"][0] / 2, plinth["centre"][0] + plinth["size"][0] / 2],
                            "plinth_z_range": [plinth["centre"][2] - plinth["size"][2] / 2, plinth["centre"][2] + plinth["size"][2] / 2]},
    "feet_z_range_three": [round(float(P[co[:, 2] < 0.2][:, 2].min()), 3), round(float(P[co[:, 2] < 0.2][:, 2].max()), 3)],
    "other_ways_with_x_kept": rows,
    "offset_only_at_layout_tilt": None if r18 is None else {"dy": round(r18[1], 4), "dz": round(r18[2], 4), "largest_move_m": round(r18[0], 4)},
    "angle_only_x_and_z_kept": angle_only,
    "not_taken_x_free": free_x,
    "after": after["against"],
}
json.dump(out, open(os.path.join(HERE, "lean_contact.json"), "w"), indent=1)
print("[king3] lean contact", json.dumps({k: out[k] for k in ("before", "contact", "touch_point_on_pillar_three", "touch_height_on_figure_m", "pillar_deepest_m", "plinth_deepest_m", "soles_on_plinth_top", "feet_z_range_three", "offset_only_at_layout_tilt", "angle_only_x_and_z_kept", "not_taken_x_free", "after")}, indent=1))
print("[king3] rows", json.dumps(rows))

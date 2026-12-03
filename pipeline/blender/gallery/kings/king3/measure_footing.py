"""King 3: his footing, by code, written into his manifest (the lead's mail of Dec 3, 2026, 10:18 MST, point 2).

The plane of both soles and the point of the spear's butt, in the model's own frame (the glTF file's axes: x to his
left, y up, +z his front, origin at the soles) and in the world, placed as the layout places him: the layout's box,
turned to the aisle, tilted by `tilt_z_deg` and moved by `lean_offset_m` (the same numbers as lean_contact.json).
The lean is not changed. A broken top for the plinth can be laid under the soles' plane and the butt's point.

  blender -b out/work/king3/king3_maps.blend --python measure_footing.py   ->  footing.json, and "footing" in manifest.json
"""
import json, math, os, sys
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(os.path.dirname(HERE)))
from common import load_gallery_layout  # noqa: E402

BODY, SPEAR = 0, 7     # finish_king3.py's part numbers
SOLE_BAND = 0.006      # metres above a foot's lowest point: the vertices that make its sole
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(HERE))))), "public", "assets", "gallery", "kings", "king3")

area = load_gallery_layout()
king = next(s for s in area["solids"] if s["name"].startswith("Gold king, left 3"))
plinth = next(s for s in area["solids"] if s["name"] == "Plinth, left 3")
contact = json.load(open(os.path.join(HERE, "lean_contact.json")))["contact"]
tilt_deg, offset = contact["tilt_z_deg"], contact["offset_m"]
if "lean_offset_m" in king:      # the layout holds the ruled lean since the landing: both must be one placing
    assert abs(king["tilt_z_deg"] - tilt_deg) < 1e-6 and np.allclose(king["lean_offset_m"], offset, atol=1e-6), "layout and lean_contact.json differ"

ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))
me = ob.data
n = len(me.vertices)
co = np.empty(n * 3)
me.vertices.foreach_get("co", co)
co = co.reshape(n, 3)
loc = np.stack([co[:, 0], co[:, 2], -co[:, 1]], axis=1)     # the model's frame, in the glTF file's axes
part_of_vertex = np.full(n, -1)
pa = me.attributes["part"].data
for p in me.polygons:
    for vi in p.vertices:
        part_of_vertex[vi] = pa[p.index].value

f, t = math.pi / 2, math.radians(tilt_deg)
ry = np.array([[math.cos(f), 0, math.sin(f)], [0, 1, 0], [-math.sin(f), 0, math.cos(f)]])
rz = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
ROT = ry @ rz
base = np.array([king["centre"][0], king["centre"][1] - king["size"][1] / 2, king["centre"][2]])
to_world = lambda P: np.atleast_2d(P) @ ROT.T + base + np.array(offset)
r4 = lambda v: [round(float(x), 4) for x in np.ravel(v)]


def plane(P):
    """Least squares plane through the points: its middle, its unit normal (pointing down, out of the sole), the spread."""
    c = P.mean(axis=0)
    _, sv, vt = np.linalg.svd(P - c, full_matrices=False)
    nrm = vt[2] if vt[2][1] < 0 else -vt[2]
    return c, nrm, float(np.abs((P - c) @ nrm).max())


body = part_of_vertex == BODY
feet = body & (loc[:, 1] < 0.12)
soles = {}
allpts = []
for name, m in (("sole_left(his own left, +x)", feet & (loc[:, 0] > 0)), ("sole_right(his own right, -x)", feet & (loc[:, 0] < 0))):
    lo = loc[m, 1].min()
    P = loc[m & (loc[:, 1] <= lo + SOLE_BAND)]
    allpts.append(P)
    c, nrm, dev = plane(P)
    Pw = to_world(P)
    cw, nw, _ = plane(Pw)
    ext = lambda Q, ax, fn: Q[fn(Q[:, ax])]
    soles[name] = {
        "vertices": int(len(P)),
        "model": {"middle": r4(c), "normal": r4(nrm), "largest_distance_from_plane_m": round(dev, 4),
                  "toe(most +z)": r4(ext(P, 2, np.argmax)), "heel(most -z)": r4(ext(P, 2, np.argmin)),
                  "x_min_max": r4([P[:, 0].min(), P[:, 0].max()]), "z_min_max": r4([P[:, 2].min(), P[:, 2].max()])},
        "world": {"middle": r4(cw), "normal": r4(ROT @ nrm), "lowest_point": r4(Pw[np.argmin(Pw[:, 1])]), "highest_point": r4(Pw[np.argmax(Pw[:, 1])]),
                  "toe": r4(to_world(ext(P, 2, np.argmax))), "heel": r4(to_world(ext(P, 2, np.argmin)))},
    }
P = np.concatenate(allpts)
c, nrm, dev = plane(P)
cw = to_world(c)[0]
nw = ROT @ nrm
sp = part_of_vertex == SPEAR
lo = loc[sp, 1].min()
butt = loc[sp & (loc[:, 1] <= lo + 0.003)]
bc = butt.mean(axis=0)
bw = to_world(bc)[0]
plinth_top = plinth["centre"][1] + plinth["size"][1] / 2
out = {
    "what": "the plane of both soles and the point of the spear's butt, so that the plinth's broken top can be laid under them; the lean is the layout's and is not changed",
    "frames": {"model": "the glTF file's axes, metres: x to his own left, y up, +z his front, origin at the soles",
               "world": "three.js axes, metres: world = Ry(90 deg) * Rz(tilt_z_deg) * model + [box centre x, box bottom y, box centre z] + lean_offset_m"},
    "placing": {"layout_box_centre": king["centre"], "layout_box_size": king["size"], "turn_to_the_aisle_deg": 90.0, "tilt_z_deg": tilt_deg, "lean_offset_m": offset},
    "plane_of_both_soles": {
        "model": {"point": r4(c), "normal": r4(nrm), "d(normal . p = d)": round(float(nrm @ c), 4), "largest_distance_from_plane_m": round(dev, 4)},
        "world": {"point": r4(cw), "normal": r4(nw), "d(normal . p = d)": round(float(nw @ cw), 4),
                  "tilt_from_level_deg": round(math.degrees(math.acos(min(1.0, abs(float(nw[1]))))), 2)},
    },
    "soles": soles,
    "spear_butt": {"model": {"point": r4(bc), "lowest_y": round(float(lo), 4)},
                   "world": {"point": r4(bw), "above_layout_plinth_top_m": round(float(bw[1] - plinth_top), 4)}},
    "layout_plinth_top_y": plinth_top,
}
# the butt against the plane of both soles (the lead's ruling of 11:03 MST: within 0.003 m), the same in both frames
out["spear_butt"]["off_the_plane_of_both_soles_m(+ toward his head)"] = round(float((c - bc) @ nrm), 4)
out["spear_butt"]["lowest_vertex_off_the_plane_m"] = round(float(((c - loc[sp]) @ nrm).min()), 4)
if os.environ.get("KING3_FOOTING_DRY"):          # a dry run (a trial build) writes only into the work folder, which git ignores
    json.dump(out, open(os.path.join(os.path.dirname(bpy.data.filepath), "footing_trial.json"), "w"), indent=1)
else:
    json.dump(out, open(os.path.join(HERE, "footing.json"), "w"), indent=1)
    mpath = os.path.join(OUT, "manifest.json")
    man = json.load(open(mpath))
    man["footing"] = out
    json.dump(man, open(mpath, "w"), indent=1)
print("[king3] footing", json.dumps({"plane_model": out["plane_of_both_soles"]["model"], "plane_world": out["plane_of_both_soles"]["world"], "butt": out["spear_butt"]}))

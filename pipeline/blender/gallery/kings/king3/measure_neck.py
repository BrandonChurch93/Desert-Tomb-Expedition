"""King 3: the dark smudges at the neck's base in the world, looked for by code (the lead's follow-up of Dec 3, 2026, 09:12 MST).

For every face of the neck's skin that lies open (no hit along its normal within 0.25 m) this prints, at the face's place in
the light sheet (UVLightmap): each fire layer's value, read back from the packed PNG as the loader decodes it; whether that
fire is seen from the face by a ray through the king's own mesh; the face's normal against the mesh's smooth normal; the
occlusion map's value; and the darkest and brightest texel of each layer in a window round the face's middle.

Run:  blender -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/measure_neck.py
Writes neck_check.json beside this file. No picture is opened by eye and none is drawn on.
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..")))
from common import load_gallery_layout  # noqa: E402

OUT = os.path.join(REPO, "public", "assets", "gallery", "kings", "king3")
H = 3.5
BODY = 0
FIRES = [("left_3", "Wall torch on pillar, left 3"), ("left_4", "Wall torch on pillar, left 4"),
         ("right_3", "Wall torch on pillar, right 3"), ("right_4", "Wall torch on pillar, right 4")]
Z0, Z1 = 0.675, 0.730          # the neck's band, in H
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
CI = C.inverted()

area = load_gallery_layout()
king_solid = next(s for s in area["solids"] if s["name"].startswith("Gold king, left 3"))
CONTACT = json.load(open(os.path.join(HERE, "lean_contact.json")))["contact"]
cx, cy, cz = king_solid["centre"]
M3 = (Matrix.Translation(CONTACT["offset_m"]) @ Matrix.Translation((cx, cy - king_solid["size"][1] / 2, cz))
      @ Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Rotation(math.radians(CONTACT["tilt_z_deg"]), 4, "Z"))
ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))
me = ob.data
MWI = (C @ M3 @ CI).inverted()           # Blender world, as he stands in the hall -> the mesh's own space
me.calc_loop_triangles()
bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
part = me.attributes["part"].data
uv2 = me.uv_layers["UVLightmap"].data
uv1 = me.uv_layers["UVMap"].data


def load(path):
    im = bpy.data.images.load(path, check_existing=False)
    im.colorspace_settings.name = "Non-Color"
    w, h = im.size
    a = np.empty(w * h * 4, dtype=np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(h, w, 4)          # row 0 is the picture's bottom row: v runs up, as the UVs do


layers = {}
fire_local = {}
for fid, fname in FIRES:
    meta = json.load(open(os.path.join(OUT, "fires_%s.json" % fid)))
    px = load(os.path.join(OUT, "fires_%s.png" % fid))
    layers[fid] = px[..., :3].max(axis=2) * px[..., 3] ** meta["power"] * meta["range"]
    f = next(x for x in area["fires"] if x["name"] == fname)
    fire_local[fid] = MWI @ Vector((f["p"][0], -f["p"][2], f["p"][1] + 0.08))
orm = load(os.path.join(OUT, "maps", "king3_orm.png"))
LW = layers["left_3"].shape[0]

rows = []
for p in me.polygons:
    if part[p.index].value != BODY or not (Z0 * H < p.center.z < Z1 * H):
        continue
    n = p.normal
    hit = bvh.ray_cast(p.center + n * 0.002, n, 0.25)
    if hit[0] is not None:
        continue                      # under the collar or the chin: not open
    u2 = np.mean([uv2[li].uv[:] for li in p.loop_indices], axis=0)
    u1 = np.mean([uv1[li].uv[:] for li in p.loop_indices], axis=0)
    ix, iy = min(LW - 1, int(u2[0] * LW)), min(LW - 1, int(u2[1] * LW))
    e = np.array([uv2[li].uv[:] for li in p.loop_indices])
    a_uv = 0.5 * abs((e[1, 0] - e[0, 0]) * (e[2, 1] - e[0, 1]) - (e[2, 0] - e[0, 0]) * (e[1, 1] - e[0, 1])) * LW * LW
    smooth = sum((me.vertices[vi].normal for vi in p.vertices), Vector()).normalized()
    row = {"face": p.index, "x_H": round(p.center.x / H, 4), "y_H": round(p.center.y / H, 4), "z_H": round(p.center.z / H, 4),
           "area_cm2": round(p.area * 1e4, 2), "texels_in_light_sheet": round(float(a_uv), 2),
           "normal_dot_smooth": round(float(n.dot(smooth)), 3),
           "occlusion_map": round(float(orm[min(orm.shape[0] - 1, int(u1[1] * orm.shape[0])), min(orm.shape[1] - 1, int(u1[0] * orm.shape[1])), 0]), 3),
           "layer": {}, "fire_seen": {}, "cos_to_fire": {}, "window_min_max": {}}
    for fid, _ in FIRES:
        L = layers[fid]
        row["layer"][fid] = round(float(L[iy, ix]), 4)
        d = fire_local[fid] - p.center
        dist = d.length
        d.normalize()
        row["cos_to_fire"][fid] = round(float(n.dot(d)), 3)
        row["fire_seen"][fid] = bool(n.dot(d) > 0 and bvh.ray_cast(p.center + n * 0.002, d, dist)[0] is None)
        win = L[max(0, iy - 4):iy + 5, max(0, ix - 4):ix + 5]
        row["window_min_max"][fid] = [round(float(win.min()), 4), round(float(win.max()), 4)]
    row["sum"] = round(sum(row["layer"].values()), 4)
    # inside the face: the sum of the four layers at points spread over it (weights of its three corners), darkest and middle
    pts = []
    for i_ in range(1, 8):
        for j_ in range(1, 8 - i_):
            wa, wb = i_ / 8.0, j_ / 8.0
            q = e[0] * wa + e[1] * wb + e[2] * (1.0 - wa - wb)
            qx, qy = min(LW - 1, int(q[0] * LW)), min(LW - 1, int(q[1] * LW))
            pts.append(sum(float(layers[fid][qy, qx]) for fid, _ in FIRES))
    row["inside_min"], row["inside_median"], row["inside_max"] = round(min(pts), 4), round(float(np.median(pts)), 4), round(max(pts), 4)
    row["front"] = bool(n.y < -0.2)
    # what the layers should hold at least: each fire that is seen gives light
    row["seen_but_dark"] = [fid for fid, _ in FIRES if row["fire_seen"][fid] and row["cos_to_fire"][fid] > 0.25 and row["layer"][fid] < 0.02]
    rows.append(row)

front = [r for r in rows if r["front"]]
med = float(np.median([r["inside_median"] for r in front]))
dark = [r for r in front if r["inside_min"] < 0.45 * med]
bad = [r for r in rows if r["seen_but_dark"]]
out = {"open_neck_faces": len(rows), "open_front_faces": len(front), "median_sum_of_layers_front": round(med, 4),
       "front_faces_with_a_point_below_0.45_of_median": len(dark), "faces_with_a_seen_fire_and_a_dark_layer": len(bad),
       "fires_in_the_mesh_space": {k: [round(c, 3) for c in v] for k, v in fire_local.items()},
       "dark": sorted(dark, key=lambda r: r["inside_min"])[:60], "seen_but_dark": bad[:40]}
json.dump(out, open(os.path.join(HERE, "neck_check.json"), "w"), indent=1)
print("[king3] neck: open faces %d, front %d, median sum %.3f, front faces with a point below 0.45 of it: %d, a seen fire with a dark layer: %d" % (len(rows), len(front), med, len(dark), len(bad)))
for r in sorted(dark, key=lambda r: r["inside_min"])[:30]:
    print("[king3]  face %d x %.3f y %.3f z %.3f H  in min/med/max %.2f %.2f %.2f  layers %s  seen %s  cos %s  ao %.2f  texels %.1f  n.s %.2f  win %s" % (
        r["face"], r["x_H"], r["y_H"], r["z_H"], r["inside_min"], r["inside_median"], r["inside_max"], [round(v, 2) for v in r["layer"].values()], [int(v) for v in r["fire_seen"].values()],
        list(r["cos_to_fire"].values()), r["occlusion_map"], r["texels_in_light_sheet"], r["normal_dot_smooth"], [[round(c, 2) for c in v] for v in r["window_min_max"].values()]))

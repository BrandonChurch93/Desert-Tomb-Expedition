"""King 3: what lies under given pixels of the world close still (gallery.king3.close), by code: the ray of each pixel from the
view's camera is cast onto the king's mesh as he stands in the hall, and the face it meets is named with its part, its place,
its normal, and the texels of every map and every fire layer there. Written to find the two smudges at the neck's base
(the lead's follow-up of Dec 3, 2026, 09:12 MST). No picture is drawn on.

Run:  blender -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/measure_neck_seen.py -- 1331,457 1402,432 1366,440
Writes neck_seen.json beside this file.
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
PARTS = ["BODY", "ROBE", "COLLAR", "HEM", "HELMET", "CROWN", "MACE", "SPEAR", "EYES"]
FIRES = [("left_3", "Wall torch on pillar, left 3"), ("left_4", "Wall torch on pillar, left 4"),
         ("right_3", "Wall torch on pillar, right 3"), ("right_4", "Wall torch on pillar, right 4")]
CAM_P, CAM_T, VFOV, SIZE = Vector((1.9, -1.85, -81.9)), Vector((-3.85, -1.35, -81.9)), 44.0, (2720, 1530)   # src/core/engine.ts, gallery.king3.close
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
TO_MESH = (M3 @ CI).inverted()           # three.js world -> the mesh's own space (the glb is the mesh turned by CI)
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
    return a.reshape(h, w, 4)


layers, fire_local = {}, {}
for fid, fname in FIRES:
    meta = json.load(open(os.path.join(OUT, "fires_%s.json" % fid)))
    px = load(os.path.join(OUT, "fires_%s.png" % fid))
    layers[fid] = px[..., :3].max(axis=2) * px[..., 3] ** meta["power"] * meta["range"]
    f = next(x for x in area["fires"] if x["name"] == fname)
    fire_local[fid] = TO_MESH @ Vector((f["p"][0], f["p"][1] + 0.08, f["p"][2]))
maps = {k: load(os.path.join(OUT, "maps", "king3_%s.png" % k)) for k in ("albedo", "normal", "orm")}

fwd = (CAM_T - CAM_P).normalized()
right = fwd.cross(Vector((0, 1, 0))).normalized()
up = right.cross(fwd)
t = math.tan(math.radians(VFOV) / 2)
o_mesh = TO_MESH @ CAM_P


def bary(p, a, b, c):
    v0, v1, v2 = b - a, c - a, p - a
    d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
    den = d00 * d11 - d01 * d01
    v = (d11 * d20 - d01 * d21) / den
    w = (d00 * d21 - d01 * d20) / den
    return 1 - v - w, v, w


def at(px, py):
    nx = (px + 0.5) / SIZE[0] * 2 - 1
    ny = 1 - (py + 0.5) / SIZE[1] * 2
    d3 = (fwd + right * nx * t * SIZE[0] / SIZE[1] + up * ny * t).normalized()
    d = (TO_MESH.to_3x3() @ d3).normalized()
    loc, nor, fi, dist = bvh.ray_cast(o_mesh, d)
    if loc is None:
        return {"pixel": [px, py], "hit": None}
    p = me.polygons[fi]
    vs = [me.vertices[i].co for i in p.vertices]
    w = bary(loc, vs[0], vs[1], vs[2]) if len(vs) == 3 else None
    li = list(p.loop_indices)
    if w is None:
        w = [1.0 / len(li)] * len(li)
    q1 = sum((Vector(uv1[l].uv) * wi for l, wi in zip(li, w)), Vector((0, 0)))
    q2 = sum((Vector(uv2[l].uv) * wi for l, wi in zip(li, w)), Vector((0, 0)))
    r = {"pixel": [px, py], "face": fi, "part": PARTS[part[fi].value], "at_H": [round(c / H, 4) for c in loc],
         "normal": [round(c, 3) for c in p.normal], "facing_camera": round(float(-p.normal.dot(d)), 3),
         "uv1": [round(q1.x, 4), round(q1.y, 4)], "uv2": [round(q2.x, 4), round(q2.y, 4)]}
    # a second hit close behind the first: two skins lying on each other
    loc2, _, fi2, dist2 = bvh.ray_cast(loc + d * 1e-4, d)
    if loc2 is not None:
        r["next_behind"] = {"face": fi2, "part": PARTS[part[fi2].value], "mm": round(dist2 * 1000, 2)}
    for k, a in maps.items():
        n = a.shape[0]
        r[k] = [round(float(c), 3) for c in a[min(n - 1, int(q1.y * n)), min(n - 1, int(q1.x * n)), :3]]
    r["layer"], r["fire"] = {}, {}
    for fid, _ in FIRES:
        L = layers[fid]
        n = L.shape[0]
        r["layer"][fid] = round(float(L[min(n - 1, int(q2.y * n)), min(n - 1, int(q2.x * n))]), 3)
        dd = fire_local[fid] - loc
        dist_f = dd.length
        dd.normalize()
        h = bvh.ray_cast(loc + p.normal * 0.002, dd, dist_f)
        r["fire"][fid] = {"cos": round(float(p.normal.dot(dd)), 3),
                          "blocked_by": None if h[0] is None else "%s at %.3f m" % (PARTS[part[h[2]].value], h[3])}
    r["layers_sum"] = round(sum(r["layer"].values()), 3)
    return r


args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
res = []
for a in args:
    px, py = (int(v) for v in a.split(","))
    r = at(px, py)
    res.append(r)
    print("[king3] " + json.dumps(r))
json.dump({"view": "gallery.king3.close", "pixels": res}, open(os.path.join(HERE, "neck_seen.json"), "w"), indent=1)

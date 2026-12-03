"""King 7, round 11: the gash as it lies in the baked maps, measured on the figure's own mesh by code.

blender -b out/work/king7/king7_baked.blend --python pipeline/blender/gallery/kings/king7/measure_gash_maps.py -- [out.json]

  texel: on the faces the build numbers 3 (k7_part: round the gash), the size of one texel of the 2048 maps on the face, in
         millimetres: sqrt(face area / its area in the UV square) / 2048; smallest, mean, largest;
  across: points are strewn over those faces (by a fixed seed); each knows its metres along the gash's line and across it
         (k7_ga, k7_gp) and its place in the maps. Along the middle 60 % of the line, in bands 1 mm broad across it:
         the albedo (sRGB), the metalness, the roughness, the occlusion and the normal's tilt from the face (degrees);
  breadth: where the tilt first falls under 1 degree on both sides, across;
  depth:  the tilts summed across one side (tan(tilt) x 1 mm): how deep the carved groove is, as the normal map tells it.
"""
import json
import math
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
ASSET = os.path.join(REPO, "public", "assets", "gallery", "kings", "king7")
H = 3.5
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out_path = args[0] if args else os.path.join(REPO, "out", "work", "king7", "gash_maps.json")


def load(name):
    img = bpy.data.images.load(os.path.join(ASSET, name))
    w, h = img.size
    a = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(h, w, 4)[..., :3]


obj = bpy.data.objects["king7"]
me = obj.data
part = np.array([d.value for d in me.attributes["k7_part"].data])
ga = np.array([d.value for d in me.attributes["k7_ga"].data])
gp = np.array([d.value for d in me.attributes["k7_gp"].data])
uvl = me.uv_layers["UVMap"].data
glen, gbreadth = float(obj["king7_gash"][0]), float(obj["king7_gash"][1])
alb, nrm, orm = load("king7_albedo.png"), load("king7_normal.png"), load("king7_orm.png")
RES = alb.shape[0]
rng = np.random.default_rng(7)
tex, S_ga, S_gp, S_uv = [], [], [], []
me.calc_loop_triangles()
for lt in me.loop_triangles:
    if part[lt.polygon_index] != 3.0:
        continue
    vi = list(lt.vertices)
    p = np.array([me.vertices[i].co[:] for i in vi])
    uv = np.array([uvl[l].uv[:] for l in lt.loops])
    a3 = 0.5 * np.linalg.norm(np.cross(p[1] - p[0], p[2] - p[0]))
    e1, e2 = uv[1] - uv[0], uv[2] - uv[0]
    a2 = 0.5 * abs(e1[0] * e2[1] - e1[1] * e2[0])
    if a2 > 1e-12:
        tex.append(math.sqrt(a3 / a2) / RES * 1000.0)
    n = max(30, int(a3 * 4e6))                      # four points to the square millimetre
    r1, r2 = rng.random(n), rng.random(n)
    f = r1 + r2 > 1
    r1[f], r2[f] = 1 - r1[f], 1 - r2[f]
    w = np.stack([1 - r1 - r2, r1, r2], axis=1)
    S_ga.append(w @ ga[vi])
    S_gp.append(w @ gp[vi])
    S_uv.append(w @ uv)
S_ga, S_gp, S_uv = np.concatenate(S_ga), np.concatenate(S_gp), np.concatenate(S_uv)
px = np.clip((S_uv[:, 0] * RES).astype(int), 0, RES - 1)
py = np.clip((S_uv[:, 1] * RES).astype(int), 0, RES - 1)
A, N, O = alb[py, px], nrm[py, px] * 2 - 1, orm[py, px]
tilt = np.degrees(np.arccos(np.clip(N[:, 2] / np.maximum(np.linalg.norm(N, axis=1), 1e-6), -1, 1)))
mid = (S_ga > 0.2 * glen) & (S_ga < 0.8 * glen)
rows = []
for k in range(-14, 14):
    s = mid & (S_gp * 1000 >= k) & (S_gp * 1000 < k + 1)
    if s.sum() < 20:
        continue
    rows.append({"across_mm": k + 0.5, "points": int(s.sum()), "albedo_srgb": [int(round(float(x) * 255)) for x in A[s].mean(axis=0)],
                 "occlusion": round(float(O[s, 0].mean()), 3), "roughness": round(float(O[s, 1].mean()), 3), "metal": round(float(O[s, 2].mean()), 3),
                 "tilt_deg": round(float(tilt[s].mean()), 2)})
far = [r for r in rows if abs(r["across_mm"]) > 11]
base_tilt = float(np.mean([r["tilt_deg"] for r in far])) if far else 0.0
inside = [r for r in rows if r["tilt_deg"] - base_tilt > 1.0 and abs(r["across_mm"]) < 11]
res = {"texel_mm": {"smallest": round(min(tex), 3), "mean": round(float(np.mean(tex)), 3), "largest": round(max(tex), 3), "faces_triangles": len(tex)},
       "gash_as_built": {"length_m": round(glen, 4), "breadth_m": round(gbreadth, 5), "breadth_H": round(gbreadth / H, 5)},
       "tilt_far_from_the_gash_deg": round(base_tilt, 2),
       "breadth_in_the_normal_map_mm": (round(max(r["across_mm"] for r in inside) - min(r["across_mm"] for r in inside) + 1.0, 1) if inside else 0.0),
       "depth_from_the_tilts_mm": {"left": round(sum(math.tan(math.radians(max(0.0, r["tilt_deg"] - base_tilt))) for r in rows if -11 < r["across_mm"] < 0), 2),
                                   "right": round(sum(math.tan(math.radians(max(0.0, r["tilt_deg"] - base_tilt))) for r in rows if 0 < r["across_mm"] < 11), 2)},
       "across": rows}
res["breadth_in_the_normal_map_H"] = round(res["breadth_in_the_normal_map_mm"] / 1000.0 / H, 5)
json.dump(res, open(out_path, "w"), indent=1)
print("GASH_MAPS", json.dumps({k: v for k, v in res.items() if k != "across"}))
for r in rows:
    print("GASH_ROW", json.dumps(r))

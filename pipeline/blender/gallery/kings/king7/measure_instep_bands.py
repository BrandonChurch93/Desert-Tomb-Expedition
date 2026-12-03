"""King 7, in work, round 12: the level bands on the instep. Where do they come from: the mesh's shading normals, the normal
map, or the fire sheets? Read by code; nothing is drawn on a picture.

  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/gallery/kings/king7/measure_instep_bands.py -- [out.json]

Up the middle of the foot's front (a strip 0.03 m to each side of a column clear of the gash), from the floor to the hem, in
steps of 2 mm of height: the face hit by a ray from the front, its smooth normal's tilt from level, the normal map's tilt there
(first UV set), and the fire sheets' light there (second UV set). A band shows as a step from one height to the next.
"""
import json, math, os, sys
import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
PUB = os.path.join(REPO, "public", "assets", "gallery", "kings", "king7")
H = 3.5
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(PUB, "king7.glb"))
obs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]
if len(obs) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data
me.calc_loop_triangles()
vs = np.array([v.co[:] for v in me.vertices])
print("bounds", vs.min(0).round(3), vs.max(0).round(3), "uv", [u.name for u in me.uv_layers])
zmin = vs[:, 2].min()
low = vs[(vs[:, 2] - zmin) < 0.10 * H]
# the front: the side of the two level axes on which the foot block reaches furthest from the figure's axis
cx, cy = np.median(vs[:, 0]), np.median(vs[:, 1])
ext = {"+x": low[:, 0].max() - cx, "-x": cx - low[:, 0].min(), "+y": low[:, 1].max() - cy, "-y": cy - low[:, 1].min()}
front = max(ext, key=ext.get)
print("reach of the foot block from the axis", {k: round(float(v), 3) for k, v in ext.items()}, "front", front)
ax = 0 if "x" in front else 1; sg = 1.0 if front[0] == "+" else -1.0; lat = 1 - ax
bvh = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
def img(path):
    im = bpy.data.images.load(path); im.colorspace_settings.name = "Non-Color"
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)
nrm = img(os.path.join(PUB, "king7_normal.png"))
fires = {}
for lid in ("right2", "left2"):
    a = img(os.path.join(PUB, f"king7_fires_{lid}.png")); rng = json.load(open(os.path.join(PUB, f"king7_fires_{lid}.json")))["range"]
    fires[lid] = (a, rng)
uv0 = me.uv_layers[0].data; uv1 = me.uv_layers[1].data
def bary(p, a, b, c):
    v0, v1, v2 = b - a, c - a, p - a
    d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
    den = d00 * d11 - d01 * d01
    v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den
    return 1 - v - w, v, w
def samp(a, uv):
    h, w = a.shape[:2]; x = min(w - 1, max(0, int(uv[0] * w))); y = min(h - 1, max(0, int(uv[1] * h))); return a[y, x]
tris = me.loop_triangles
rows = []
for side in (float(os.environ.get("K7_BAND_LAT", "-0.10")),):
    for k in range(4, int(0.105 * H / 0.002)):
        z = zmin + k * 0.002
        o = [0.0, 0.0, z]; o[ax] = (cx if ax == 0 else cy) + sg * 2.0; o[lat] = (cy if ax == 0 else cx) + side
        d = [0.0, 0.0, 0.0]; d[ax] = -sg
        loc, n, fi, dist = bvh.ray_cast(Vector(o), Vector(d))
        if loc is None: continue
        poly = me.polygons[fi]
        # the triangle of that polygon that holds the point
        best = None
        for t in tris:
            if t.polygon_index != fi: continue
            a, b, c = (me.vertices[i].co for i in t.vertices)
            wa, wb, wc = bary(loc, a, b, c)
            if min(wa, wb, wc) > -1e-4: best = (t, (wa, wb, wc)); break
        if best is None: continue
        t, wts = best
        sn = sum((Vector(t.split_normals[i]) * wts[i] for i in range(3)), Vector()).normalized()
        u0 = sum((Vector(uv0[t.loops[i]].uv) * wts[i] for i in range(3)), Vector((0, 0)))
        u1 = sum((Vector(uv1[t.loops[i]].uv) * wts[i] for i in range(3)), Vector((0, 0)))
        nm = samp(nrm, u0)[:3] * 2 - 1
        lights = {lid: float(np.dot((samp(a, u1)[:3] * (samp(a, u1)[3] ** 4) * rng), (0.2126, 0.7152, 0.0722))) for lid, (a, rng) in fires.items()}
        rows.append({"h_mm": round((z - zmin) * 1000, 1), "depth_mm": round(float(sg * (loc[ax] - (cx if ax == 0 else cy))) * 1000, 2), "face": fi,
                     "face_tilt_deg": round(math.degrees(math.asin(max(-1, min(1, n[2])))), 2), "smooth_tilt_deg": round(math.degrees(math.asin(max(-1, min(1, sn[2])))), 2),
                     "map_tilt_deg": round(math.degrees(math.atan2(math.hypot(nm[0], nm[1]), nm[2])), 2), "map_xy": [round(float(nm[0]), 3), round(float(nm[1]), 3)],
                     "uv1": [round(u1[0] * 1024, 1), round(u1[1] * 1024, 1)], **{f"light_{k}": round(v, 4) for k, v in lights.items()}})
for r in rows: print(r["h_mm"], r["depth_mm"], r["face"], r["face_tilt_deg"], r["smooth_tilt_deg"], r["map_tilt_deg"], r["map_xy"], r["uv1"], r["light_right2"], r["light_left2"])
def steps(key, tol):
    v = np.array([r[key] for r in rows]); d = np.abs(np.diff(v)); hh = np.array([r["h_mm"] for r in rows])[1:]
    return {"largest_step": round(float(d.max()), 4), "steps_over_tol": int((d > tol).sum()), "at_mm": [float(x) for x in hh[d > tol][:12]]}
out = {"front": front, "rows": len(rows), "faces_crossed": len({r["face"] for r in rows}),
       "smooth_normal_tilt": steps("smooth_tilt_deg", 0.5), "face_normal_tilt": steps("face_tilt_deg", 0.5), "map_tilt": steps("map_tilt_deg", 0.5),
       "light_right2": steps("light_right2", 0.0), "light_left2": steps("light_left2", 0.0)}
print(json.dumps(out))
if argv: json.dump({"summary": out, "rows": rows}, open(argv[0], "w"), indent=1)

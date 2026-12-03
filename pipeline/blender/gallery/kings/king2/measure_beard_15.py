"""Follow-up 15, item 4: what takes the fire's light from the beard's middle, measured in the scene by code
(no picture is opened, nothing is drawn).

Run:  blender --background out/work/k2/king2_baked.blend --python measure_beard_15.py

For the front faces of the beard's middle (within 0.02 H of the middle line, 0.755 to 0.820 H high), of its sides
(0.03 to 0.05 H out) and of the cape's scales just under the beard (within 0.03 H of the middle line, 0.700 to
0.745 H high), a ray is sent from each face to each of the flame's four spheres of the two torches the fire sheets
hold (right 2, right 3; places from world/layout.json, heights as bake_king2_light.py has them). Printed: the part
of the rays that reach the flame; of the stopped ones, which part of the king stops them (the build's parts) and
how far from the face; and the mean cosine between the face and the ray (how flat the light falls).
The faces' places in the second UV set, their own share of the direct light and their area are written too, so
that `python3 measure_beard_15.py` (outside Blender) can set the fire sheets' light there against the rays.
"""
import os, re, sys, json
try:
    import bpy
except ImportError:
    bpy = None
if bpy is None:
    import numpy as np
    from PIL import Image
    A = "public/assets/gallery/kings/king2/"
    d = json.load(open("out/work/k2/beard_light_15.json"))
    fires = []
    for nm in ("right2", "right3"):
        f = np.asarray(Image.open(A + "king2_fire_%s.png" % nm).convert("RGBA")).astype(float) / 255.0
        fires.append(f[..., :3] * (f[..., 3:4] ** 4) * float(json.load(open(A + "king2_fire_%s.json" % nm))["range"]))
    tot = fires[0] + fires[1]; n2 = tot.shape[0]
    for k, g in d.items():
        q = np.array(g["per_face_uv2_direct_area"])
        v = tot[np.clip(((1 - q[:, 1]) * n2).astype(int), 0, n2 - 1), np.clip((q[:, 0] * n2).astype(int), 0, n2 - 1)]
        lum = v.mean(axis=1); lit = q[:, 2] > 0.0
        w = q[:, 3] / q[:, 3].sum()
        print("K2 %s: fire sheets' light (mean of RGB, linear): all %.3f (by area %.3f); faces a ray reaches (%d): %.3f; faces no ray reaches (%d): %.3f; RGB all %s"
              % (k, lum.mean(), float((lum * w).sum()), int(lit.sum()), lum[lit].mean() if lit.any() else 0.0, int((~lit).sum()), lum[~lit].mean() if (~lit).any() else 0.0,
                 [round(float(x), 3) for x in v.mean(axis=0)]))
    sys.exit(0)
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..")))
from common import load_gallery_layout, three_to_blender  # noqa: E402

NAMES = ["body", "eyes", "headdress", "beard", "robe", "cape", "held"]
FLAME_DZ = [-0.03, 0.14, 0.31, 0.47]
ob = next(o for o in bpy.data.objects if "k2_H" in o.keys())
H = float(ob["k2_H"]); me = ob.data
part = me.attributes["k2_part"].data
mw = ob.matrix_world; rot = mw.to_3x3()
verts = [mw @ v.co for v in me.vertices]
polys = [tuple(p.vertices) for p in me.polygons]
bvh = BVHTree.FromPolygons(verts, polys)
area = load_gallery_layout()
flames = []
for f in area["fires"]:
    if re.match(r"Wall torch on pillar, right [23]$", f["name"]):
        b = three_to_blender(*f["p"])
        flames += [Vector((b.x, b.y, b.z + dz)) for dz in FLAME_DZ]
groups = {"the beard's middle": [], "the beard's sides": [], "the cape's scales under the beard": []}
for p in me.polygons:
    if p.normal.y > -0.3:
        continue
    c = p.center; pid = part[p.index].value
    if pid == 4 and 0.755 * H < c.z < 0.820 * H:
        if abs(c.x) < 0.02 * H: groups["the beard's middle"].append(p)
        elif 0.03 * H < abs(c.x) < 0.05 * H: groups["the beard's sides"].append(p)
    elif pid == 6 and 0.700 * H < c.z < 0.745 * H and abs(c.x) < 0.03 * H:
        groups["the cape's scales under the beard"].append(p)
out = {}
for name, ps in groups.items():
    reach, stopped, cosr, coss, near = 0, {}, [], [], []
    uv2 = me.uv_layers["UVLightmap"].data; per_face = []
    for p in ps:
        c = mw @ p.center; n = (rot @ p.normal).normalized()
        k = len(p.loop_indices); r0 = len(cosr)
        per_face.append([sum(uv2[li].uv[0] for li in p.loop_indices) / k, sum(uv2[li].uv[1] for li in p.loop_indices) / k, 0.0, p.area])
        for fl in flames:
            d = fl - c; L = d.length; d.normalize()
            cs = n.dot(d)
            coss.append(max(cs, 0.0))
            if cs <= 0.0:
                stopped["faces away"] = stopped.get("faces away", 0) + 1
                continue
            hit = bvh.ray_cast(c + n * 0.0015, d, L)
            if hit[0] is None:
                reach += 1; cosr.append(cs)
            else:
                k = NAMES[part[hit[2]].value - 1]
                stopped[k] = stopped.get(k, 0) + 1
                if k == "beard": near.append(hit[3])
        per_face[-1][2] = float(sum(cosr[r0:])) / len(flames)      # this face's own share of the direct light
    tot = len(ps) * len(flames)
    out[name] = {"faces": len(ps), "rays": tot, "reach_share": round(reach / max(tot, 1), 3),
                 "stopped_by_share": {k: round(v / max(tot, 1), 3) for k, v in sorted(stopped.items(), key=lambda t: -t[1])},
                 "mean_cos_all": round(float(np.mean(coss)), 3) if coss else None,
                 "light_share_cos_times_reach": round(float(np.sum(cosr)) / max(tot, 1), 4),
                 "beard_stops_within_m_median": round(float(np.median(near)), 4) if near else None,
                 "per_face_uv2_direct_area": per_face}
    print("K2 %s: %s" % (name, json.dumps({k: v for k, v in out[name].items() if k != "per_face_uv2_direct_area"})))
dst = os.path.normpath(os.path.join(HERE, "../../../../../out/work/k2/beard_light_15.json"))
json.dump(out, open(dst, "w"), indent=1)

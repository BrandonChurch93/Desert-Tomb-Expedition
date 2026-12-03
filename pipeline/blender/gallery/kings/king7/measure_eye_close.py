"""King 7, round 16: the eyes in the close view's own angle, read from the built mesh by rays. No picture, no line.

blender -b out/work/king7/king7.blend --python measure_eye_close.py [-- front]

The close view (`gallery.king7.close`, src/core/engine.ts) looks from [-0.55, -1.85, -73.95] in the aisle up at the king: seen from
the soles' middle that is 4.40 m before him, 1.45 m to his side and 0.95 m over his soles (the eyes stand 3.05 m over them), so
the eyes are seen from 25 degrees below and 18 degrees from the side. Rays go from that point to each eye's window (the almond
and a third of it round it): 33 rows by 25 columns. For each ray: what is hit first (k7_eye: 1 the ball, 2 the upper lid, 3 the
lower lid; else the skin), how the face hit is turned to the camera, and whether the two torches that light this king ("Wall
torch on pillar, left 2" and "right 2", world/layout.json) see that point (the face is turned to the flame and nothing of the
figure stands between). Given for each eye:
  ball_share      the share of the almond's rays that hit the ball (the open eye in sight)
  ball_rows_H     the lowest and highest height (fraction of H) at which the ball is hit
  ball_to_camera  the mean cosine between the ball's faces and the ray (1 = square on)
  ball_lit        the share of the ball's hits that a torch sees (left 2, right 2)
  ball_proud_mm   how far the ball's foremost hit stands before (+) or behind (-) the skin's hits round the almond, along the front
  dark_share      the share of the window's rays whose face is turned away from both torches or hidden from both (it stays dark)
With `-- front` the rays come level from the front (the sheet's and the front still's angle).
"""
import json
import os
import math
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

H = 3.5
FRONT = "front" in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else False
obj = next(o for o in bpy.data.objects if o.type == "MESH" and o.data.attributes.get("k7_lw"))
bm = bmesh.new()
bm.from_mesh(obj.data)
bm.faces.ensure_lookup_table()
le = bm.verts.layers.float.get("k7_eye")
lw = bm.verts.layers.float["k7_lw"]
M = obj.matrix_world
R = M.to_3x3()
ps = [M @ v.co for v in bm.verts]
z0 = min(p.z for p in ps)
mid = Vector((0.5 * (min(p.x for p in ps) + max(p.x for p in ps)), 0.5 * (min(p.y for p in ps) + max(p.y for p in ps)), z0))
eyev = [v for v in bm.verts if (le is not None and v[le] > 0.0) or v[lw] > 0.0]
c_all = sum((M @ v.co for v in eyev), Vector()) / len(eyev)
dfr = Vector((c_all.x - mid.x, c_all.y - mid.y, 0.0))
front = Vector((1.0 if dfr.x > 0 else -1.0, 0.0, 0.0)) if abs(dfr.x) > abs(dfr.y) else Vector((0.0, 1.0 if dfr.y > 0 else -1.0, 0.0))
up = Vector((0.0, 0.0, 1.0))
side = up.cross(front)  # with the front at -X (Blender) this is -Y, which is the world's +Z: the side the close camera stands on
# the world (three.js: x, y up, z) seen from the soles' middle [3.85, -2.80, -75.4]: front = -x
# the model's own box in the world (king7.glb holds the world's coordinates): its middle is not the solid's centre 3.85 but 3.672
# (the plinth's side of the king is the narrower one), so the camera stands 4.22 m before the box's middle, not 4.40
GX, GY, GZ = float(os.environ.get("K7_BOX_X", "3.672")), -2.80, float(os.environ.get("K7_BOX_Z", "-75.39"))
def rel(world_xyz):
    dx, dy, dz = world_xyz[0] - GX, world_xyz[1] - GY, world_xyz[2] - GZ
    return mid + front * (-dx) + up * dy + side * dz
cam = rel((-0.55, -1.85, -73.95))
torches = {"left 2": rel((-3.4, -1.05, -77.35)), "right 2": rel((3.4, -1.05, -77.35))}  # the torch's top (centre y -1.5, 0.9 tall)
bvh = BVHTree.FromBMesh(bm)
Mi = M.inverted()
Ri = Mi.to_3x3()

def cast(o, d, dist=1e9):
    hit, nrm, idx, dd = bvh.ray_cast(Mi @ o, (Ri @ d).normalized(), dist)
    if hit is None:
        return None
    f = bm.faces[idx]
    n = (R @ f.normal).normalized()
    k = 0
    if le is not None:
        vals = [v[le] for v in f.verts]
        k = int(round(max(set(vals), key=vals.count)))
    elif sum(v[lw] for v in f.verts) / len(f.verts) > 0.2:
        k = 2
    return M @ hit, n, k

eyes = {}
dump = {}
for v in eyev:
    p = M @ v.co
    eyes.setdefault("near the camera" if (p - mid).dot(side) > 0 else "far from the camera", []).append(p)
out = {"angle": "front, level" if FRONT else "the close view's", "front": [front.x, front.y], "camera_from_soles_m": [round((cam - mid).dot(front), 2), round((cam - mid).dot(side), 2), round((cam - mid).dot(up), 2)]}
for name, pts in sorted(eyes.items()):
    c = sum(pts, Vector()) / len(pts)
    hs = 0.5 * (max((p - mid).dot(side) for p in pts) - min((p - mid).dot(side) for p in pts))
    hz = 0.5 * (max(p.z for p in pts) - min(p.z for p in pts))
    fr = max((p - mid).dot(front) for p in pts)
    c = Vector((c.x, c.y, 0.5 * (max(p.z for p in pts) + min(p.z for p in pts))))
    c = c + front * (fr - (c - mid).dot(front))  # the almond's middle, at its foremost
    n_all = n_alm = n_ball = n_dark = 0
    ball_rows, cosines, lit, kinds, ball_front, skin_front = [], [], {k: 0 for k in torches}, {0: 0, 1: 0, 2: 0, 3: 0}, [], []
    for iz in range(33):
        for ix in range(25):
            a, b = (ix / 12.0 - 1.0) * 1.33, (iz / 16.0 - 1.0) * 1.33
            tgt = c + side * (a * hs) + up * (b * hz)
            o = (tgt + front * 16.0) if FRONT else cam
            d = (tgt - o).normalized()
            h = cast(o, d)
            if h is None:
                continue
            p, n, k = h
            if n.dot(d) > 0:
                n = -n
            n_all += 1
            kinds[k if k in kinds else 0] += 1
            seen = {}
            for tn, tp in torches.items():
                tl = tp - p
                ok = n.dot(tl.normalized()) > 0.05
                if ok:
                    blk = cast(p + n * 0.0015, tl.normalized(), tl.length)
                    ok = blk is None
                seen[tn] = ok
            if not any(seen.values()):
                n_dark += 1
            if abs(a) <= 1.0 and abs(b) <= 1.0:
                n_alm += 1
            if os.environ.get("K7_EYE_DUMP") and k in (0, 1):
                q = p - mid  # back to the world's (three.js) frame, for measure_eye_close_still.py
                dump.setdefault(name, {"ball": [], "skin": []})["ball" if k == 1 else "skin"].append(
                    [GX - q.dot(front), GY + q.dot(up), GZ + q.dot(side)])
            if k == 1:
                n_ball += 1
                ball_rows.append((p.z - z0) / H)
                cosines.append(-n.dot(d))
                ball_front.append((p - mid).dot(front))
                for tn in torches:
                    lit[tn] += 1 if seen[tn] else 0
            elif k == 0:
                skin_front.append((p - mid).dot(front))
    res = {"rays": n_all, "hit": {"skin": kinds[0], "ball": kinds[1], "upper lid": kinds[2], "lower lid": kinds[3]},
           "ball_share": round(n_ball / max(1, n_alm), 3), "dark_share": round(n_dark / max(1, n_all), 3)}
    if n_ball:
        skin_front.sort()
        res.update({"ball_rows_H": [round(min(ball_rows), 4), round(max(ball_rows), 4)], "ball_to_camera": round(sum(cosines) / n_ball, 3),
                    "ball_lit": {tn: round(lit[tn] / n_ball, 3) for tn in torches},
                    "ball_proud_mm": round((max(ball_front) - skin_front[len(skin_front) // 2]) * 1000.0, 1) if skin_front else None})
    out[name] = res
print("[king7] EYE_CLOSE " + json.dumps(out))
if os.environ.get("K7_EYE_DUMP"):
    # the whole mesh's box in the same frame, so that the reader can lay it on the model's own box (king7.glb)
    qs = [p - mid for p in ps]
    w3 = [[GX - q.dot(front), GY + q.dot(up), GZ + q.dot(side)] for q in qs]
    dump["box"] = [[min(c[i] for c in w3) for i in range(3)], [max(c[i] for c in w3) for i in range(3)]]
    json.dump(dump, open(os.environ["K7_EYE_DUMP"], "w"))

"""King 7, round 17: what the baked maps hold where the close view's camera sees the eyes. No picture is made, no line drawn.

Step 1 (Blender, on the baked .blend):
  blender -b out/work/king7/king7_baked.blend --python diag_eye_maps.py -- <hits.json>
  Rays from the close view's camera (as measure_eye_close.py) through each eye's window, 49 x 65; for every hit: its kind
  (0 skin, 1 ball, 2 upper lid, 3 lower lid, from the vertex attribute k7_eye), both UVs (UVMap, UVLightmap), the face's normal
  and the place, in the world's frame.
Step 2 (plain Python):
  python3 diag_eye_maps.py <hits.json> [<assets folder>]
  Reads the baked maps at those UVs and gives, for each eye and kind: the occlusion (ORM red), the roughness (green), the
  metalness (blue), the normal map's tilt (0 = the face's own normal), the albedo's light, the two fire sheets' light (decoded),
  and the cosine between the face's normal and the way to each torch. `ring`: the hits whose neighbour ray struck another kind
  (where the ball meets the lids and the lids meet the skin).
Step 3 (plain Python):
  python3 diag_eye_maps.py --still <hits.json> <world close still> ...
  The still's light where each ray strikes: the ball's, the skin's (all of the window; and only the skin that faces as the ball
  does, within 25 degrees: the far eye's window also holds the temple, which torch right 2 lights from the side), the lids',
  and the ring's (mean and darkest tenth) over the ball's.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def step1(out_path):
    import bmesh
    import bpy
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from mathutils.interpolate import poly_3d_calc
    obj = next(o for o in bpy.data.objects if o.type == "MESH" and o.data.attributes.get("k7_eye"))
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.faces.ensure_lookup_table()
    le = bm.verts.layers.float["k7_eye"]
    uv0, uv1 = bm.loops.layers.uv["UVMap"], bm.loops.layers.uv["UVLightmap"]
    M = obj.matrix_world
    R = M.to_3x3()
    ps = [M @ v.co for v in bm.verts]
    z0 = min(p.z for p in ps)
    mid = Vector((0.5 * (min(p.x for p in ps) + max(p.x for p in ps)), 0.5 * (min(p.y for p in ps) + max(p.y for p in ps)), z0))
    eyev = [v for v in bm.verts if v[le] > 0.0]
    c_all = sum((M @ v.co for v in eyev), Vector()) / len(eyev)
    dfr = Vector((c_all.x - mid.x, c_all.y - mid.y, 0.0))
    front = Vector((1.0 if dfr.x > 0 else -1.0, 0.0, 0.0)) if abs(dfr.x) > abs(dfr.y) else Vector((0.0, 1.0 if dfr.y > 0 else -1.0, 0.0))
    up = Vector((0.0, 0.0, 1.0))
    side = up.cross(front)
    GX, GY, GZ = 3.672, -2.80, -75.39  # the model's own box in the world (measure_eye_close.py)
    rel = lambda w: mid + front * (-(w[0] - GX)) + up * (w[1] - GY) + side * (w[2] - GZ)
    world = lambda p: [GX - (p - mid).dot(front), GY + (p - mid).dot(up), GZ + (p - mid).dot(side)]
    wdir = lambda n: [-n.dot(front), n.dot(up), n.dot(side)]
    cam = rel((-0.55, -1.85, -73.95))
    bvh = BVHTree.FromBMesh(bm)
    Mi = M.inverted()
    Ri = Mi.to_3x3()
    eyes = {}
    for v in eyev:
        p = M @ v.co
        eyes.setdefault("near" if (p - mid).dot(side) > 0 else "far", []).append(p)
    out = {}
    for name, pts in sorted(eyes.items()):
        c = sum(pts, Vector()) / len(pts)
        hs = 0.5 * (max((p - mid).dot(side) for p in pts) - min((p - mid).dot(side) for p in pts))
        hz = 0.5 * (max(p.z for p in pts) - min(p.z for p in pts))
        fr = max((p - mid).dot(front) for p in pts)
        c = Vector((c.x, c.y, 0.5 * (max(p.z for p in pts) + min(p.z for p in pts))))
        c = c + front * (fr - (c - mid).dot(front))
        rows = []
        for iz in range(65):
            row = []
            for ix in range(49):
                a, b = (ix / 24.0 - 1.0) * 1.5, (iz / 32.0 - 1.0) * 1.5
                tgt = c + side * (a * hs) + up * (b * hz)
                d = (tgt - cam).normalized()
                hit, nrm, idx, dist = bvh.ray_cast(Mi @ cam, (Ri @ d).normalized(), 1e9)
                if hit is None:
                    row.append(None)
                    continue
                f = bm.faces[idx]
                w = poly_3d_calc([v.co for v in f.verts], hit)
                vals = [v[le] for v in f.verts]
                k = int(round(max(set(vals), key=vals.count)))
                u0 = sum((l[uv0].uv * wi for l, wi in zip(f.loops, w)), Vector((0.0, 0.0)))
                u1 = sum((l[uv1].uv * wi for l, wi in zip(f.loops, w)), Vector((0.0, 0.0)))
                n = (R @ f.normal).normalized()
                if n.dot(d) > 0:
                    n = -n
                row.append({"k": k, "uv0": [u0.x, u0.y], "uv1": [u1.x, u1.y], "n": wdir(n), "p": world(M @ hit), "a": a, "b": b})
            rows.append(row)
        out[name] = rows
    json.dump(out, open(out_path, "w"))
    print("[king7] EYE_HITS", {k: sum(1 for r in v for h in r if h) for k, v in out.items()})


def step2(hits_path, folder):
    import numpy as np
    from PIL import Image
    L = np.array([0.2126, 0.7152, 0.0722])
    load = lambda n: np.asarray(Image.open(os.path.join(folder, n))).astype(np.float64) / 255.0
    orm, nrm, alb = load("king7_orm.png"), load("king7_normal.png"), load("king7_albedo.png")
    fires = {}
    for fid in ("left2", "right2"):
        meta = json.load(open(os.path.join(folder, f"king7_fires_{fid}.json")))
        a = load(f"king7_fires_{fid}.png")
        fires[fid] = ((a[..., :3] * (a[..., 3:4] ** meta["power"]) * meta["range"]) @ L, np.array(meta["firePosition"]))

    def at(img, uv):
        h, w = img.shape[:2]
        return img[min(h - 1, max(0, int((1.0 - uv[1]) * h))), min(w - 1, max(0, int(uv[0] * w)))]

    hits = json.load(open(hits_path))
    names = {0: "skin", 1: "ball", 2: "upper lid", 3: "lower lid"}
    for eye, rows in sorted(hits.items()):
        acc = {}
        for iz, row in enumerate(rows):
            for ix, h in enumerate(row):
                if not h:
                    continue
                nb = [rows[j][i] for j, i in ((iz - 1, ix), (iz + 1, ix), (iz, ix - 1), (iz, ix + 1)) if 0 <= j < len(rows) and 0 <= i < len(row)]
                ring = any(x and x["k"] != h["k"] for x in nb)
                o, n_, al = at(orm, h["uv0"]), at(nrm, h["uv0"]), at(alb, h["uv0"])
                tilt = float(np.hypot(n_[0] * 2 - 1, n_[1] * 2 - 1))
                v = [o[0], o[1], o[2], tilt, float(al[:3] @ L)]
                for fid, (lm, fp) in fires.items():
                    t = fp - np.array(h["p"])
                    v += [float(at(lm, h["uv1"])), float(np.dot(h["n"], t / np.linalg.norm(t)))]
                for key in ([names[h["k"]]] + (["ring"] if ring else [])):
                    acc.setdefault(key, []).append(v)
        print(eye, "eye   kind: rays | occlusion, roughness, metal, normal tilt, albedo light | fire left2: sheet, cosine | fire right2: sheet, cosine | sheet's darkest tenth left2")
        for key in ("skin", "ball", "upper lid", "lower lid", "ring"):
            if key in acc:
                m = np.array(acc[key])
                l2 = np.sort(m[:, 5])
                print(f"  {key:10s} {len(m):5d} | " + ", ".join(f"{x:.3f}" for x in m[:, :5].mean(axis=0)) + " | " + ", ".join(f"{x:.3f}" for x in m[:, 5:7].mean(axis=0))
                      + " | " + ", ".join(f"{x:.3f}" for x in m[:, 7:9].mean(axis=0)) + f" | {l2[:max(1, len(l2) // 10)].mean():.3f}")


def step3(hits_path, stills):
    """The same hits in a world close still: the light (Rec. 709 on the sRGB values) where each ray strikes."""
    import numpy as np
    from PIL import Image
    sys.path.insert(0, HERE)
    import measure_world_face as mw
    f = (mw.CAM_AT - mw.CAM_POS) / np.linalg.norm(mw.CAM_AT - mw.CAM_POS)
    r = np.cross(f, [0.0, 1.0, 0.0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    t = np.tan(np.radians(mw.FOV_DEG) / 2)
    hits = json.load(open(hits_path))
    for path in stills:
        im = np.asarray(Image.open(path).convert("RGB")).astype(float) / 255.0 @ np.array([0.2126, 0.7152, 0.0722])
        h, w = im.shape
        out = {"still": os.path.basename(path)}
        for eye, rows in sorted(hits.items()):
            hs = [(iz, ix, x) for iz, row in enumerate(rows) for ix, x in enumerate(row) if x]
            d = np.array([x["p"] for _, _, x in hs]) - mw.CAM_POS
            z = d @ f
            px = np.clip(np.round((0.5 + 0.5 * (d @ r) / (z * t * w / h)) * w).astype(int), 0, w - 1)
            py = np.clip(np.round((0.5 - 0.5 * (d @ u) / (z * t)) * h).astype(int), 0, h - 1)
            lt = im[py, px]
            k = np.array([x["k"] for _, _, x in hs])
            n = np.array([x["n"] for _, _, x in hs])
            ring = np.array([any(rows[j][i] and rows[j][i]["k"] != x["k"] for j, i in ((iz - 1, ix), (iz + 1, ix), (iz, ix - 1), (iz, ix + 1))
                                 if 0 <= j < len(rows) and 0 <= i < len(rows[0])) for iz, ix, x in hs])
            nb = n[k == 1].mean(axis=0); nb /= np.linalg.norm(nb)
            like = (k == 0) & (n @ nb > np.cos(np.radians(25.0)))
            ball = float(lt[k == 1].mean())
            rl = np.sort(lt[ring])
            out[eye] = {"ball": round(ball, 3), "skin_all": round(float(lt[k == 0].mean()), 3), "skin_facing_as_the_ball": round(float(lt[like].mean()), 3),
                        "ball_over_skin_all": round(ball / float(lt[k == 0].mean()), 3), "ball_over_like_skin": round(ball / float(lt[like].mean()), 3),
                        "lids": round(float(lt[(k == 2) | (k == 3)].mean()), 3),
                        "ring_over_ball": round(float(rl.mean()) / ball, 3), "ring_darkest_tenth_over_ball": round(float(rl[:max(1, len(rl) // 10)].mean()) / ball, 3)}
        print(json.dumps(out))


if __name__ == "__main__":
    if "--still" in sys.argv:
        i = sys.argv.index("--still")
        step3(sys.argv[i + 1], sys.argv[i + 2:])
    elif "--" in sys.argv:
        step1(sys.argv[sys.argv.index("--") + 1])
    else:
        step2(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", "..", "public/assets/gallery/kings/king7")))

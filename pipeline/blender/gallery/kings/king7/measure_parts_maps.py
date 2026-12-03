"""King 7, round 10: what the maps and the baked fire sheets hold on the daggers, on the neck band and on the upper arms.

blender -b out/work/king7/king7_baked.blend --python measure_parts_maps.py -- <build folder with built_landmarks.json> <out.json>

Reads the exported maps (king7_albedo.png, king7_orm.png) through the mesh's own UVMap and the two fire sheets through
UVLightmap, at the centre of every face of a part, and gives the medians: albedo as sRGB, metalness (blue), roughness (green),
how far the faces look up (the normal's z), and the fire sheets' light (rgb times alpha to the sheet's power, the two sheets
added, each times its range), which is given against the upper arms' so the unit drops out. Parts, all gold material:
  blades      faces within 0.07 m of a blade's line (fist to tip), 35 to 100 % of the way, and within 0.03 m of it in depth;
  neck band   faces between the collar's lower and upper edge, before the body's middle, 0.05 to 0.30 m from the neck's axis;
  upper arms  faces at 0.62 to 0.70 H, more than 0.115 H off the middle;
  face        faces at 0.815 to 0.885 H, before the head's middle, within 0.05 H of the middle.
"""
import json
import os
import sys

import bpy
import numpy as np

H = 3.5
folder, out_path = sys.argv[sys.argv.index("--") + 1:][:2]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "..", ".."))
PUB = os.path.join(REPO, "public", "assets", "gallery", "kings", "king7")
lmk = json.load(open(os.path.join(folder, "built_landmarks.json")))
obj = bpy.data.objects["king7"]
me = obj.data


def load(name, cs):
    img = bpy.data.images.load(os.path.join(PUB, name))
    img.colorspace_settings.name = cs
    a = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(img.size[1], img.size[0], 4)


alb, orm = load("king7_albedo.png", "Non-Color"), load("king7_orm.png", "Non-Color")
fires = []
for lid in ("left2", "right2"):
    j = json.load(open(os.path.join(PUB, f"king7_fires_{lid}.json")))
    fires.append((load(f"king7_fires_{lid}.png", "Non-Color"), j["power"], j["range"]))
uv1, uv2 = me.uv_layers["UVMap"].data, me.uv_layers["UVLightmap"].data
# the baked mesh stands at its place in the hall; the build's own frame (x across, y depth with the front negative, z up from the
# soles) is found again by fitting the baked vertices to the build's (geom.npz holds them in the same order)
gv = np.load(os.path.join(folder, "geom.npz"))["verts"].astype(np.float64)
bv = np.array([v.co[:] for v in me.vertices], dtype=np.float64)
assert len(gv) == len(bv), (len(gv), len(bv))
A, res_, _, _ = np.linalg.lstsq(np.hstack([bv, np.ones((len(bv), 1))]), gv, rcond=None)
fit_err = float(np.abs(np.hstack([bv, np.ones((len(bv), 1))]) @ A - gv).max())
z0 = 0.0
cy = float(np.median(gv[(gv[:, 2] > 0.2 * H) & (gv[:, 2] < 0.4 * H), 1]))
print("materials", [m.name for m in me.materials])
gold_i = [0] if len(me.materials) > 1 else [0]
MATS = np.load(os.path.join(folder, "geom.npz"))["mats"]
segs = {}
for side in ("r", "l"):
    segs[side] = (np.array(lmk["fists"][side]), np.array(lmk["blade_tips"][side]))


def part_of(c, n):
    z = c[2] - z0
    for side, (p0, p1) in segs.items():
        d = p1 - p0
        s = float(np.dot(c - p0 - np.array([0, 0, 0]), d) / np.dot(d, d))
        q = c - (p0 + d * s)
        if 0.35 <= s <= 1.0 and np.linalg.norm(q) < 0.07 and abs(q[1]) < 0.03:
            return "blades"
    if lmk["collar_bot_z"] <= z <= lmk["collar_top_z"] + 0.02 and c[1] < cy and 0.05 < np.hypot(c[0], c[1] - cy) < 0.30 and n[2] > 0.2:
        return "neck band"
    if 0.62 * H < z < 0.70 * H and abs(c[0]) > 0.115 * H:
        return "upper arms"
    if 0.815 * H < z < 0.885 * H and c[1] < cy and abs(c[0]) < 0.05 * H:
        return "face"
    return None


def px(a, uv):
    h, w = a.shape[:2]
    return a[min(h - 1, max(0, int(uv[1] * h))), min(w - 1, max(0, int(uv[0] * w)))]


rows = {}
PART = me.attributes["k7_part"].data if "k7_part" in me.attributes else None


def add(part, p, nrm):
    u1 = np.mean([uv1[l].uv[:] for l in p.loop_indices], axis=0)
    u2 = np.mean([uv2[l].uv[:] for l in p.loop_indices], axis=0)
    a_, o_ = px(alb, u1), px(orm, u1)
    light = 0.0
    for f, power, rng in fires:
        t = px(f, u2)
        light += float(np.mean(t[:3]) * (t[3] ** power) * rng)
    rows.setdefault(part, []).append(list(a_[:3] * 255) + [o_[2], o_[1], nrm[2], light, nrm[1]])


print("frame check: fit error %.5f m, cy %.3f" % (fit_err, cy))
for p in me.polygons:
    if p.material_index not in gold_i:
        continue
    c = np.append(np.array(p.center), 1.0) @ A
    nrm = np.array(p.normal) @ A[:3]
    part = part_of(c, nrm)
    if PART is not None:  # from round 10 the build numbers the band's own faces (2), the blades (1) and the gash (3)
        k_ = int(round(PART[p.index].value))
        own = {1: "blades, their own faces", 2: "neck band, its own faces", 3: "gash, its own faces"}.get(k_)
        if own is not None:
            add(own, p, nrm)
    if part is None:
        continue
    add(part, p, nrm)
out = {}
arm = float(np.median(np.array(rows["upper arms"])[:, 6])) if "upper arms" in rows else 1.0
for k, r in rows.items():
    r = np.array(r)
    m = np.median(r, axis=0)
    out[k] = {"faces": int(len(r)), "albedo_srgb": [int(round(x)) for x in m[:3]], "metalness": round(float(m[3]), 3), "roughness": round(float(m[4]), 3),
              "normal_up": round(float(m[5]), 3), "faces_looking_up_over_0.45": round(float((r[:, 5] > 0.45).mean()), 3),
              "fire_light_over_upper_arms": round(float(m[6] / arm), 3), "metal_under_0.5_share": round(float((r[:, 3] < 0.5).mean()), 3)}
json.dump(out, open(out_path, "w"), indent=1)
print("PARTS " + json.dumps(out))

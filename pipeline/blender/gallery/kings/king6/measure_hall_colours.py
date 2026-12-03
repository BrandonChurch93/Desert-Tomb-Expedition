"""King 6: the colour that the stones, the gold and the eyeballs show in a world still, by code (the lead, follow-up 10,
item 2: "the sheet, your albedo, the colour in the hall"). King 1's blue stripes are read the same way, for the
comparison. Nothing is drawn on a picture and no picture is opened by eye.

    python3 pipeline/blender/gallery/kings/king6/measure_hall_colours.py <still.png> <close|face|look> <king6|king1> [<glb> <albedo.png>]

Points are spread evenly over the figure's surface (by the triangles' areas, a fixed seed). Each point looks up its
class in the figure's own albedo map through `TEXCOORD_0` (rule of measure_stones.py: blue: b > r + 25, b > 80,
g > r - 10; lapis: g < 0.50 b; turquoise: g >= 0.50 b; gold: r > 200, g > 120, b < 140, r > b + 80). The points are
carried through the view's camera (read from src/core/engine.ts) onto the still; a point counts if it faces the camera
and no other point of the figure lies before it. The still's pixels under the points of a class are read: median sRGB,
mean linear colour, mean linear luminance, and the share of the pixels that are blue (b > r). The eyeballs (King 6) are
the points inside the two ellipses that bake_king6.py marks: |x| 0.0214 H, z 0.8118 H, half axes 0.0105 x 0.0040 H.
What stands before the figure in the hall (a pillar, a cobweb) is not known to this measure.
"""
import json
import re
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[5]
H, SOLES, KZ = 3.5, -2.80, -78.9
FIG = {"king6": ("public/assets/gallery/kings/king6/king6.glb", "public/assets/gallery/kings/king6/king6_albedo.png"),
       "king1": ("public/assets/gallery/bay1/king_left1.glb", "public/assets/gallery/bay1/maps/king_left1_albedo.png")}


def camera(view):
    src = (REPO / "src/core/engine.ts").read_text()
    if view == "look":
        m = re.search(r"'gallery\.look': \{\s*p: \[([^\]]+)\][^\n]*\n\s*lookAt: \[([^\]]+)\][^\n]*\n\s*vfovDeg: ([0-9.]+)", src)
    else:
        m = re.search(r"gallery\.king6\.%s'\) \{.*?setCamera\(\[([^\]]+)\], \[([^\]]+)\], ([0-9.]+)\)" % view, src, re.S)
    return (np.array([float(v) for v in m.group(1).split(",")]), np.array([float(v) for v in m.group(2).split(",")]),
            float(m.group(3)))


def accessor(data, doc, bin0, idx):
    acc = doc["accessors"][idx]
    bv = doc["bufferViews"][acc["bufferView"]]
    off = bin0 + bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    comp = {5126: ("<f4", 4), 5125: ("<u4", 4), 5123: ("<u2", 2), 5121: ("u1", 1)}[acc["componentType"]]
    n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    stride = bv.get("byteStride", comp[1] * n)
    raw = np.frombuffer(data, dtype=np.uint8, count=stride * (acc["count"] - 1) + comp[1] * n, offset=off)
    rows = np.lib.stride_tricks.as_strided(raw, shape=(acc["count"], comp[1] * n), strides=(stride, 1))
    return np.ascontiguousarray(rows).view(comp[0]).reshape(acc["count"], n)


def surface(glb, count=3_000_000):
    data = Path(glb).read_bytes()
    n = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + n].decode("utf8"))
    bin0 = 20 + n + 8
    pos, uv, tri, base = [], [], [], 0
    for mesh in doc["meshes"]:                       # King 1's file holds six primitives, King 6's one
        for prim in mesh["primitives"]:
            pos.append(accessor(data, doc, bin0, prim["attributes"]["POSITION"]).astype(np.float64))
            uv.append(accessor(data, doc, bin0, prim["attributes"]["TEXCOORD_0"]).astype(np.float64))
            tri.append(accessor(data, doc, bin0, prim["indices"]).reshape(-1, 3).astype(np.int64) + base)
            base += len(pos[-1])
    pos, uv, tri = np.concatenate(pos), np.concatenate(uv), np.concatenate(tri)
    a, b, c = pos[tri[:, 0]], pos[tri[:, 1]], pos[tri[:, 2]]
    nrm = np.cross(b - a, c - a)
    area = np.linalg.norm(nrm, axis=1)
    nrm /= np.maximum(area, 1e-12)[:, None]
    rng = np.random.default_rng(6)
    t = rng.choice(len(tri), size=count, p=area / area.sum())
    u, v = rng.random(count), rng.random(count)
    flip = u + v > 1
    u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    w = 1 - u - v
    p = a[t] * w[:, None] + b[t] * u[:, None] + c[t] * v[:, None]
    q = uv[tri[t, 0]] * w[:, None] + uv[tri[t, 1]] * u[:, None] + uv[tri[t, 2]] * v[:, None]
    return p, q, nrm[t]


def main(still, view, figure, glb=None, albedo=None):
    glb = glb or REPO / FIG[figure][0]
    albedo = albedo or REPO / FIG[figure][1]
    img = np.asarray(Image.open(still).convert("RGB")).astype(np.float64)
    hh, ww = img.shape[:2]
    alb = np.asarray(Image.open(albedo).convert("RGB")).astype(np.float64)
    p, q, nrm = surface(glb)
    ax = np.clip((q[:, 0] * alb.shape[1]).astype(int), 0, alb.shape[1] - 1)
    ay = np.clip((q[:, 1] * alb.shape[0]).astype(int), 0, alb.shape[0] - 1)
    col = alb[ay, ax]
    r, g, b = col[:, 0], col[:, 1], col[:, 2]
    blue = (b > r + 25) & (b > 80) & (g > r - 10)
    classes = {"lapis": blue & (g < 0.50 * b), "turquoise": blue & (g >= 0.50 * b),
               "gold": (r > 200) & (g > 120) & (b < 140) & (r > b + 80)}
    if figure == "king1":
        classes = {"blue_stripes": blue, "gold": classes["gold"]}
    else:
        ey = SOLES + 0.8118 * H
        e = np.zeros(len(p), dtype=bool)
        for s in (-1, 1):
            e |= ((p[:, 2] - KZ - s * 0.0214 * H) / (0.0105 * H)) ** 2 + ((p[:, 1] - ey) / (0.0040 * H)) ** 2 < 1
        classes["eyeballs"] = e & (nrm[:, 0] > 0.3)
        ch = (p[:, 1] > SOLES + 0.787 * H) & (p[:, 1] < SOLES + 0.797 * H) & (np.abs(p[:, 2] - KZ) > 0.012 * H) \
            & (np.abs(p[:, 2] - KZ) < 0.028 * H) & (nrm[:, 0] > 0.3)
        classes["cheeks_under_the_eyes"] = ch & classes["gold"]
    eye, tgt, fov = camera(view)
    f = tgt - eye
    f /= np.linalg.norm(f)
    rt = np.cross(f, [0.0, 1.0, 0.0])
    rt /= np.linalg.norm(rt)
    up = np.cross(rt, f)
    d = p - eye
    zc = d @ f
    t = np.tan(np.radians(fov) / 2)
    px = (0.5 + 0.5 * (d @ rt) / (zc * t * ww / hh)) * ww
    py = (0.5 - 0.5 * (d @ up) / (zc * t)) * hh
    inside = (zc > 0.1) & (px >= 0) & (px < ww - 1) & (py >= 0) & (py < hh - 1)
    ix, iy = np.clip(np.rint(px).astype(int), 0, ww - 1), np.clip(np.rint(py).astype(int), 0, hh - 1)
    cell = (iy // 3) * (ww // 3 + 1) + ix // 3
    zmin = np.full((hh // 3 + 1) * (ww // 3 + 1), np.inf)
    np.minimum.at(zmin, cell[inside], zc[inside])
    seen = inside & (zc < zmin[cell] + 0.04) & ((nrm * d).sum(axis=1) < 0)
    lin = np.where(img / 255 <= 0.04045, img / 255 / 12.92, ((img / 255 + 0.055) / 1.055) ** 2.4)
    out = {"still": str(still), "view": view, "figure": figure, "albedo": str(Path(albedo).resolve().relative_to(REPO)),
           "figure_box_px": [int(px[seen].min()), int(py[seen].min()), int(px[seen].max()), int(py[seen].max())]}
    for name, m in classes.items():
        sel = seen & m
        pix = np.unique(iy[sel] * ww + ix[sel])
        if len(pix) < 20:
            out[name] = {"pixels": int(len(pix))}
            continue
        c = img.reshape(-1, 3)[pix]
        l = lin.reshape(-1, 3)[pix]
        out[name] = {"pixels": int(len(pix)), "albedo_srgb_median": [int(v) for v in np.median(col[sel], axis=0)],
                     "hall_srgb_median": [int(v) for v in np.median(c, axis=0)],
                     "hall_linear_mean": [round(float(v), 4) for v in l.mean(axis=0)],
                     "hall_linear_luminance_mean": round(float((l @ np.array([0.2126, 0.7152, 0.0722])).mean()), 4),
                     "share_blue_over_red": round(float((c[:, 2] > c[:, 0]).mean()), 3)}
    return out


if __name__ == "__main__":
    print(json.dumps(main(*sys.argv[1:])))

# Measures on unmarked stills by code: median sRGB and saturation of boxes; King 1's blue stripes at the look view.
import sys, json, colorsys, math
import numpy as np
from PIL import Image
def box(path, b):
    a = np.asarray(Image.open(path).convert("RGB"))[b[1]:b[3], b[0]:b[2]].reshape(-1, 3)
    m = np.median(a, axis=0)
    h, s, v = colorsys.rgb_to_hsv(*(m / 255.0))
    return [int(x) for x in m], round(s, 3), round(h * 360, 1)
def blue_pixels(a):
    f = a.reshape(-1, 3).astype(float) / 255.0
    mx, mn = f.max(1), f.min(1)
    d = mx - mn
    r, g, b = f[:, 0], f[:, 1], f[:, 2]
    h = np.zeros(len(f))
    k = (d > 1e-6)
    hb = k & (mx == b); hg = k & (mx == g) & ~hb; hr = k & ~hb & ~hg
    h[hb] = 240 + 60 * (r[hb] - g[hb]) / d[hb]
    h[hg] = 120 + 60 * (b[hg] - r[hg]) / d[hg]
    h[hr] = (60 * (g[hr] - b[hr]) / d[hr]) % 360
    sel = (h >= 200) & (h <= 260) & (d / np.maximum(mx, 1e-6) > 0.12) & (mx > 0.04)
    return f[sel] * 255.0
out = {}
face, world, look = sys.argv[1:4]
out["face_beard"] = box(face, (1200, 720, 1460, 920)); out["face_blade"] = box(face, (770, 640, 860, 900)); out["face_cap_gold"] = box(face, (1200, 260, 1500, 400))
out["world_beard"] = box(world, (1265, 330, 1345, 410)); out["world_blade"] = box(world, (1130, 330, 1160, 470))
# beard ridges in the hall: upper quarter by lightness in the face view's beard box
a = np.asarray(Image.open(face).convert("RGB"))[720:920, 1200:1460].reshape(-1, 3).astype(float)
l = a.sum(1); q = a[l >= np.quantile(l, 0.75)]
out["face_beard_ridges"] = [int(x) for x in np.median(q, axis=0)]
out["face_beard_blue_share"] = round(len(blue_pixels(a.astype(np.uint8))) / len(a), 4)
# King 1 at the look view: project its box from world/layout.json
lay = json.load(open("world/layout.json"))
def find(o, name):
    if isinstance(o, dict):
        if str(o.get("name", "")).startswith(name): return o
        for v in o.values():
            r = find(v, name)
            if r: return r
    elif isinstance(o, list):
        for v in o:
            r = find(v, name)
            if r: return r
k1 = find(lay, "Gold king, left 1")
k2 = find(lay, "Gold king, right 2")
im = Image.open(look).convert("RGB"); W, H = im.size
p = np.array([-0.023, -1.479, -70.308]); la = np.array([0.052, -1.542, -80.307]); vfov = math.radians(57.59)
fw = la - p; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
def proj(pt):
    d = np.array(pt) - p; z = d @ fw; t = math.tan(vfov / 2)
    return (W / 2 + (d @ rt) / (z * t) * (H / 2), H / 2 - (d @ up) / (z * t) * (H / 2))
def kbox(k):
    c = k.get("center") or k.get("centre") or k.get("c"); s = k.get("size") or k.get("s")
    pts = [proj([c[0] + sx * s[0] / 2, c[1] + sy * s[1] / 2, c[2] + sz * s[2] / 2]) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    xs = [q[0] for q in pts]; ys = [q[1] for q in pts]
    return [max(0, int(min(xs))), max(0, int(min(ys))), min(W, int(max(xs))), min(H, int(max(ys)))]
for nm, k in (("king1", k1), ("king2", k2)):
    if not k: out[nm + "_look"] = "not found in layout"; continue
    b = kbox(k); a = np.asarray(im)[b[1]:b[3], b[0]:b[2]]
    bp = blue_pixels(a); allp = a.reshape(-1, 3).astype(float)
    out[nm + "_look_box"] = b
    out[nm + "_look_blue_share"] = round(len(bp) / max(1, len(allp)), 4)
    out[nm + "_look_blue_median"] = [int(x) for x in np.median(bp, axis=0)] if len(bp) else None
    out[nm + "_look_all_median"] = [int(x) for x in np.median(allp, axis=0)]
# albedo of King 1's blue stripes
try:
    a1 = np.asarray(Image.open("public/assets/gallery/bay1/maps/king_left1_albedo.png").convert("RGB"))
    bp = blue_pixels(a1); out["king1_albedo_blue_median"] = [int(x) for x in np.median(bp, axis=0)]; out["king1_albedo_blue_share"] = round(len(bp) / (a1.shape[0] * a1.shape[1]), 4)
except Exception as ex:
    out["king1_albedo"] = str(ex)
print(json.dumps(out, indent=1))

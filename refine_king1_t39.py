#!/usr/bin/env python3
"""Trial 39 (Re-Judge 125 Gap 1): Refine ONLY King 1's lotus crown (comp 20067, Y=[0.043, 0.700])
in public/assets/gallery/bay1/maps/king_left1_{albedo,normal,orm}.png:
1. Subtle hammered-gold micro-grain and fine micro-pitting on the crown body to match King 1's face.
2. Faint antique dark-bronze tarnish, AO, and roughness breakup strictly inside the vertical flute
   valleys, chevron frieze grooves, and inner crown point notches.
Leaves turquoise headband, face, collar, rods, torso, wrap, and feet bit-exact untouched.
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

REPO = "/dev/shm/q3-kings"
GLB = f"{REPO}/public/assets/gallery/bay1/king_left1.glb"
OUT_DIR = f"{REPO}/public/assets/gallery/bay1/maps"
MANIFEST_PATH = f"{REPO}/public/assets/gallery/bay1/manifest.json"

print("1. Loading king_left1.glb and isolating lotus crown component...")
with open(GLB, "rb") as f:
    raw = f.read()
jlen = struct.unpack_from("<I", raw, 12)[0]
gltf = json.loads(raw[20 : 20 + jlen])
bin_data = raw[20 + jlen + 8 :]

def read_acc(idx):
    acc = gltf["accessors"][idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    ctype = {
        5120: np.int8, 5121: np.uint8, 5122: np.int16,
        5123: np.uint16, 5125: np.uint32, 5126: np.float32,
    }[acc["componentType"]]
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    arr = np.frombuffer(bin_data, dtype=ctype, count=acc["count"] * ncomp, offset=off)
    return arr.reshape(-1, ncomp) if ncomp > 1 else arr

prim = gltf["meshes"][0]["primitives"][0]
pos = read_acc(prim["attributes"]["POSITION"]).astype(np.float32)
nrm_v = read_acc(prim["attributes"]["NORMAL"]).astype(np.float32)
uv = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
tris = read_acc(prim["indices"]).astype(np.int32).reshape(-1, 3)

q = np.round(pos * 10000.0).astype(np.int64)
_, inv, counts = np.unique(q, axis=0, return_inverse=True, return_counts=True)
nv = len(counts)

parent = list(range(nv))
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

w_tris = inv[tris]
for a, b, c in w_tris:
    ra, rb, rc = find(a), find(b), find(c)
    if ra != rb: parent[rb] = ra
    if ra != rc: parent[rc] = ra
roots = np.array([find(i) for i in range(nv)])
v_root = roots[inv]

# Find lotus crown component (max Y > 0.60)
crown_root = None
for r in np.unique(v_root):
    m = v_root == r
    if pos[m, 1].max() > 0.60:
        crown_root = r
        break
assert crown_root is not None, "Lotus crown component not found"
is_crown_v = v_root == crown_root
print(f"   Lotus crown root={crown_root}, verts={is_crown_v.sum()}, Y=[{pos[is_crown_v,1].min():.4f}, {pos[is_crown_v,1].max():.4f}]")

w_pos = np.zeros((nv, 3), dtype=np.float64)
w_nrm = np.zeros((nv, 3), dtype=np.float64)
np.add.at(w_pos, inv, pos)
np.add.at(w_nrm, inv, nrm_v)
w_pos /= counts[:, None]
w_nrm /= np.maximum(np.linalg.norm(w_nrm, axis=1, keepdims=True), 1e-8)

e0 = np.concatenate([w_tris[:, 0], w_tris[:, 1], w_tris[:, 2]])
e1 = np.concatenate([w_tris[:, 1], w_tris[:, 2], w_tris[:, 0]])
u_e = np.concatenate([e0, e1])
v_e = np.concatenate([e1, e0])
deg_safe = np.maximum(np.bincount(u_e, minlength=nv).astype(np.float64), 1.0)

def lap_smooth(arr, iters):
    cur = arr.copy()
    for _ in range(iters):
        acc = np.zeros_like(cur)
        np.add.at(acc, u_e, cur[v_e])
        cur = acc / deg_safe[:, None]
    return cur

sm1 = lap_smooth(w_pos, 1)
sm3 = lap_smooth(w_pos, 3)
sm7 = lap_smooth(w_pos, 7)

crown_w_mask = np.zeros(nv, dtype=bool)
crown_w_mask[inv[is_crown_v]] = True

curv1 = np.sum((sm1 - w_pos) * w_nrm, axis=1)
curv3 = np.sum((sm3 - w_pos) * w_nrm, axis=1)
curv7 = np.sum((sm7 - w_pos) * w_nrm, axis=1)

def norm_crown_pos(x, p_hi=95.0):
    p = np.maximum(x, 0.0)
    vals = p[crown_w_mask & (p > 0)]
    s = np.percentile(vals, p_hi) if len(vals) > 0 else 1.0
    return np.clip(p / max(s, 1e-6), 0.0, 1.0)

# Flute valleys, chevron grooves, and inner crown point notches
w_concav = 0.40 * norm_crown_pos(curv1, 95.0) + 0.35 * norm_crown_pos(curv3, 95.0) + 0.25 * norm_crown_pos(curv7, 94.0)
w_convex = norm_crown_pos(-curv3, 95.5)

v_concav = w_concav[inv].astype(np.float32)
v_convex = w_convex[inv].astype(np.float32)
# Upper crown rim / lotus point notch weighting (Y in [0.44, 0.70])
v_upper = np.clip((pos[:, 1] - 0.42) / 0.24, 0.0, 1.0).astype(np.float32)
v_crown_mask = is_crown_v.astype(np.float32)

tri_crown = is_crown_v[tris[:, 0]] & is_crown_v[tris[:, 1]] & is_crown_v[tris[:, 2]]
c_tris = tris[tri_crown]
print(f"   Crown triangles: {len(c_tris)}")

S = 1024
uv_px = np.empty_like(uv)
uv_px[:, 0] = np.clip(uv[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv[:, 1], 0.0, 1.0) * (S - 1)

p0, p1, p2 = uv_px[c_tris[:, 0]], uv_px[c_tris[:, 1]], uv_px[c_tris[:, 2]]
pts = np.concatenate([
    p0, p1, p2,
    (p0 + p1) * 0.5, (p1 + p2) * 0.5, (p2 + p0) * 0.5,
    (p0 + p1 + p2) / 3.0,
    (2*p0 + p1 + p2) * 0.25, (p0 + 2*p1 + p2) * 0.25, (p0 + p1 + 2*p2) * 0.25,
], axis=0)
ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)

w_map = np.zeros((S, S), dtype=np.float32)
np.add.at(w_map, (iy, ix), 1.0)

def rasterize(v_arr, sigma=1.4, out_size=4096):
    a0, a1, a2 = v_arr[c_tris[:, 0]], v_arr[c_tris[:, 1]], v_arr[c_tris[:, 2]]
    vals = np.concatenate([
        a0, a1, a2,
        (a0 + a1) * 0.5, (a1 + a2) * 0.5, (a2 + a0) * 0.5,
        (a0 + a1 + a2) / 3.0,
        (2*a0 + a1 + a2) * 0.25, (a0 + 2*a1 + a2) * 0.25, (a0 + a1 + 2*a2) * 0.25,
    ], axis=0)
    m = np.zeros((S, S), dtype=np.float32)
    np.add.at(m, (iy, ix), vals)
    valid = w_map > 0
    m_avg = np.where(valid, m / np.maximum(w_map, 1e-6), 0.0)
    bm = np.array(Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    bw = np.array(Image.fromarray((valid.astype(np.uint8) * 255)).filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.7)).resize((out_size, out_size), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

crown_mask = rasterize(v_crown_mask, sigma=1.6)
valid_dil = Image.fromarray(((w_map > 0).astype(np.uint8) * 255)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(radius=0.8)).resize((4096, 4096), Image.Resampling.BILINEAR)
crown_mask *= (np.array(valid_dil, dtype=np.float32) / 255.0)

concav = rasterize(v_concav, sigma=1.2)
convex = rasterize(v_convex, sigma=1.3)
upper = rasterize(v_upper, sigma=1.5)

# Thresholded flute-valley & notch tarnish (clean raised petals, crisp tarnish in flute valleys & notches)
valley = np.clip((concav - 0.22) / 0.78, 0.0, 1.0) ** 1.25
notch_boost = valley * (1.0 + upper * 0.35)

print(f"2. Loading 4096x4096 maps (crown UV coverage={(crown_mask > 0.5).mean():.4f})...")
alb = np.asarray(Image.open(f"{OUT_DIR}/king_left1_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
nrm = np.asarray(Image.open(f"{OUT_DIR}/king_left1_normal.png").convert("RGB"), dtype=np.float32) / 255.0 * 2.0 - 1.0
orm = np.asarray(Image.open(f"{OUT_DIR}/king_left1_orm.png").convert("RGB"), dtype=np.float32) / 255.0

# 3. Delicate satin hammered-gold micro-grain + sparse fine chased micro-pits (matched to face!)
rng = np.random.default_rng(1039)
def value_noise(size, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_satin = value_noise(4096, 1024)
n_micro = value_noise(4096, 2048)

# Very subtle fine hammered micro-pits (restrained, NOT craters!)
pit_raw = rng.random((2048, 2048), dtype=np.float32)
pits = np.where(pit_raw > 0.994, (pit_raw - 0.994) / 0.006, 0.0).astype(np.float32)
pits_4k = np.array(
    Image.fromarray((np.clip(pits, 0, 1) * 255).astype(np.uint8))
    .filter(ImageFilter.GaussianBlur(radius=0.7))
    .resize((4096, 4096), Image.Resampling.BILINEAR),
    dtype=np.float32,
) / 255.0

height_c = (n_satin - 0.5) * 0.22 + (n_micro - 0.5) * 0.14 - pits_4k * 0.35 - valley * 0.22
gx = np.roll(height_c, -1, axis=1) - np.roll(height_c, 1, axis=1)
gy = np.roll(height_c, -1, axis=0) - np.roll(height_c, 1, axis=0)

nrm_new = nrm.copy()
nrm_new[:, :, 0] -= gx * 0.58 * crown_mask
nrm_new[:, :, 1] -= gy * 0.58 * crown_mask
nrm_new /= np.maximum(np.linalg.norm(nrm_new, axis=2, keepdims=True), 1e-6)

# 4. Albedo: faint antique bronze tarnish in vertical flute valleys, chevron grooves & upper crown point notches
alb_new = alb.copy()
tarnish_col = np.array([0.20, 0.13, 0.055], dtype=np.float32)
t_blend = np.clip((notch_boost * 0.42 + pits_4k * 0.18) * crown_mask, 0.0, 0.52)
alb_new = alb_new * (1.0 - t_blend[:, :, None]) + tarnish_col[None, None, :] * t_blend[:, :, None]
# Keep raised lotus petal faces warm gleaming gold
alb_new = np.clip(
    alb_new * (1.0 + (((n_satin - 0.5) * 0.025 + convex * 0.04) * crown_mask)[:, :, None]),
    0.0, 1.0,
)

# 5. ORM: deepen AO & roughness slightly inside flute valleys/notches + subtle satin micro-breakup on crown body
orm_new = orm.copy()
ao_fac = 1.0 - (notch_boost * 0.36 + pits_4k * 0.14) * crown_mask
orm_new[:, :, 0] = np.clip(orm[:, :, 0] * ao_fac, 0.12, 1.0)

r_delta = (
    (n_satin - 0.5) * 0.036
    + (n_micro - 0.5) * 0.022
    + pits_4k * 0.10
    + notch_boost * 0.14
    - convex * 0.035
) * crown_mask
# Only modify pixels inside crown_mask (leave non-crown pixels bit-exact)
orm_new[:, :, 1] = np.where(crown_mask > 1e-3, np.clip(orm[:, :, 1] + r_delta, 0.20, 0.62), orm[:, :, 1])
m_drop = (notch_boost * 0.12 + pits_4k * 0.08) * crown_mask
orm_new[:, :, 2] = np.where(crown_mask > 1e-3, np.clip(orm[:, :, 2] - m_drop, 0.68, 1.0), orm[:, :, 2])

print("3. Saving updated 4096x4096 PNGs and updating manifest.json...")
def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

orig_sizes = {fn: os.path.getsize(f"{OUT_DIR}/{fn}") for fn in ["king_left1_albedo.png", "king_left1_normal.png", "king_left1_orm.png"]}
save_rgb(alb_new, f"{OUT_DIR}/king_left1_albedo.png")
save_rgb(nrm_new * 0.5 + 0.5, f"{OUT_DIR}/king_left1_normal.png")
save_rgb(orm_new, f"{OUT_DIR}/king_left1_orm.png")

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

for fname in ["king_left1_albedo.png", "king_left1_normal.png", "king_left1_orm.png"]:
    fpath = f"{OUT_DIR}/{fname}"
    sz = os.path.getsize(fpath)
    dig = sha256_file(fpath)
    print(f"   {fname}: {orig_sizes[fname]:,} B -> {sz:,} B ({sz - orig_sizes[fname]:+,} B), sha256={dig[:12]}...")
    rel = f"public/assets/gallery/bay1/maps/{fname}"
    for entry in manifest.get("files", []):
        if entry.get("path") == rel:
            entry["bytes"] = sz
            entry["sha256"] = dig

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("Done!")

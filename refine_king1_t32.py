#!/usr/bin/env python3
"""Trial 32 (Re-Judge 113 Gap 1): Refine King 1's close-up face & head (comp 4055, Y >= -0.42)
in public/assets/gallery/bay1/maps/king_left1_{albedo,normal,orm}.png:
1. Fine hammered-gold micro-pitting & chased dimple normal/roughness detail across cheeks, brow, nose & jaw.
2. Deeper multi-scale 3D Laplacian facial crease patina around eyes, nostrils, mouth corners & ears.
3. Tight 3D crown-to-forehead contact shadow computed from actual 3D proximity to the turquoise headband (comp 19860).
Leaves crown, turquoise headband, polychrome collar, rods, torso, wrap, and feet untouched.
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

GLB = "/dev/shm/q3-kings/public/assets/gallery/bay1/king_left1.glb"
ORIG_DIR = "/dev/shm/tmp-q3/king1-t32-orig"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/bay1/maps"
MANIFEST_PATH = "/dev/shm/q3-kings/public/assets/gallery/bay1/manifest.json"

print("1. Loading king_left1.glb...")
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

# Weld vertices spatially (0.1 mm) for connected components & 3D Laplacian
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

# Identify main gold body/head component (largest) and turquoise headband (Y in [-0.02, 0.06], ~488 verts)
uniq, cnts = np.unique(v_root, return_counts=True)
body_root = uniq[np.argmax(cnts)]
headband_pts = []
for r in uniq:
    m = v_root == r
    if 200 <= m.sum() <= 900:
        ymin, ymax = pos[m, 1].min(), pos[m, 1].max()
        if -0.03 <= ymin <= 0.03 and 0.02 <= ymax <= 0.08:
            headband_pts.append(pos[m])
headband_pts = np.concatenate(headband_pts, axis=0)
print(f"Body root={body_root}, headband verts={len(headband_pts)}, headband Y=[{headband_pts[:,1].min():.4f}, {headband_pts[:,1].max():.4f}]")

# Welded positions & normals
w_pos = np.zeros((nv, 3), dtype=np.float64)
w_nrm = np.zeros((nv, 3), dtype=np.float64)
np.add.at(w_pos, inv, pos)
np.add.at(w_nrm, inv, nrm_v)
w_pos /= counts[:, None]
w_nrm /= np.maximum(np.linalg.norm(w_nrm, axis=1, keepdims=True), 1e-8)

# Welded edges for fine & medium 3D Laplacian concavity (eyes, nostrils, mouth corners, ears)
e0 = np.concatenate([w_tris[:, 0], w_tris[:, 1], w_tris[:, 2]])
e1 = np.concatenate([w_tris[:, 1], w_tris[:, 2], w_tris[:, 0]])
u_e = np.concatenate([e0, e1])
v_e = np.concatenate([e1, e0])
deg_safe = np.maximum(np.bincount(u_e, minlength=nv).astype(np.float64), 1.0)

def laplacian_smooth(arr, iters=1):
    cur = arr.copy()
    for _ in range(iters):
        acc = np.zeros_like(cur)
        np.add.at(acc, u_e, cur[v_e])
        cur = acc / deg_safe[:, None]
    return cur

sm1 = laplacian_smooth(w_pos, 1)
sm3 = laplacian_smooth(w_pos, 3)
sm7 = laplacian_smooth(w_pos, 7)

# Isolate face/head vertices for robust facial-feature normalization
is_head_v = (v_root == body_root) & (pos[:, 1] >= -0.42)
head_w_mask = np.zeros(nv, dtype=bool)
head_w_mask[inv[is_head_v]] = True

curv1 = np.sum((sm1 - w_pos) * w_nrm, axis=1)
curv3 = np.sum((sm3 - w_pos) * w_nrm, axis=1)
curv7 = np.sum((sm7 - w_pos) * w_nrm, axis=1)

def norm_head_pos(x, p_hi=96.5):
    pos_only = np.maximum(x, 0.0)
    vals = pos_only[head_w_mask & (pos_only > 0)]
    scale = np.percentile(vals, p_hi) if len(vals) > 0 else 1.0
    return np.clip(pos_only / max(scale, 1e-6), 0.0, 1.0)

# Fine (eyelids, nostril rims, mouth corners) + medium (eye sockets, nasolabial, ear concha)
w_concav = 0.45 * norm_head_pos(curv1, 96.5) + 0.35 * norm_head_pos(curv3, 96.5) + 0.20 * norm_head_pos(curv7, 96.0)
w_convex = norm_head_pos(-curv3, 96.5)

v_concav = w_concav[inv].astype(np.float32)
v_convex = w_convex[inv].astype(np.float32)

# Exact 3D distance from each head vertex to nearest headband vertex for tight crown-to-forehead contact shadow
v_crown_shadow = np.zeros(len(pos), dtype=np.float32)
head_idx = np.where(is_head_v)[0]
hb_min_y = float(headband_pts[:, 1].min())
# Compute distance only for vertices near upper head (Y >= hb_min_y - 0.10)
near_crown = head_idx[pos[head_idx, 1] >= hb_min_y - 0.10]
if len(near_crown) > 0:
    diffs = pos[near_crown, None, :] - headband_pts[None, :, :]
    dists = np.sqrt(np.min(np.sum(diffs * diffs, axis=2), axis=1))
    # Tight dark contact shadow within ~3.8 cm of the turquoise headband bottom, strongest right under it
    shadow = np.exp(-((dists / 0.026) ** 1.65))
    # Slight boost where vertex is actually below or right at the headband rim
    below_w = np.clip((hb_min_y + 0.015 - pos[near_crown, 1]) / 0.025, 0.25, 1.0)
    v_crown_shadow[near_crown] = np.clip(shadow * below_w, 0.0, 1.0)

# Smooth head mask (1.0 on face/head Y >= -0.34, tapering smoothly to 0 at Y = -0.44)
v_head_mask = np.where(
    v_root == body_root,
    np.clip((pos[:, 1] - (-0.44)) / 0.10, 0.0, 1.0),
    0.0,
).astype(np.float32)

# Keep only triangles touching the head component for UV rasterization
tri_head = (v_head_mask[tris[:, 0]] > 0) | (v_head_mask[tris[:, 1]] > 0) | (v_head_mask[tris[:, 2]] > 0)
h_tris = tris[tri_head]
print(f"Head triangles: {len(h_tris)}")

# Rasterize per-vertex fields into 1024x1024 UV space then upsample to 4096x4096
S = 1024
uv_px = np.empty_like(uv)
uv_px[:, 0] = np.clip(uv[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv[:, 1], 0.0, 1.0) * (S - 1)

p0, p1, p2 = uv_px[h_tris[:, 0]], uv_px[h_tris[:, 1]], uv_px[h_tris[:, 2]]
pts = np.concatenate([
    p0, p1, p2,
    (p0 + p1) * 0.5, (p1 + p2) * 0.5, (p2 + p0) * 0.5,
    (p0 + p1 + p2) / 3.0,
    (2*p0 + p1 + p2) * 0.25, (p0 + 2*p1 + p2) * 0.25, (p0 + p1 + 2*p2) * 0.25
], axis=0)
ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)

w_map = np.zeros((S, S), dtype=np.float32)
np.add.at(w_map, (iy, ix), 1.0)

def rasterize_field(v_arr, sigma=1.4, out_size=4096):
    a0, a1, a2 = v_arr[h_tris[:, 0]], v_arr[h_tris[:, 1]], v_arr[h_tris[:, 2]]
    vals = np.concatenate([
        a0, a1, a2,
        (a0 + a1) * 0.5, (a1 + a2) * 0.5, (a2 + a0) * 0.5,
        (a0 + a1 + a2) / 3.0,
        (2*a0 + a1 + a2) * 0.25, (a0 + 2*a1 + a2) * 0.25, (a0 + a1 + 2*a2) * 0.25
    ], axis=0)
    m = np.zeros((S, S), dtype=np.float32)
    np.add.at(m, (iy, ix), vals)
    valid = w_map > 0
    m_avg = np.where(valid, m / np.maximum(w_map, 1e-6), 0.0)
    img_m = Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8))
    img_w = Image.fromarray((valid.astype(np.uint8) * 255))
    bm = np.array(img_m.filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    bw = np.array(img_w.filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8))
    out = out.filter(ImageFilter.GaussianBlur(radius=0.7)).resize((out_size, out_size), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

head_mask = rasterize_field(v_head_mask, sigma=1.8)
# Gate strictly to actual head UV island (zero bleed onto crown/collar/torso)
valid_dil = Image.fromarray(((w_map > 0).astype(np.uint8) * 255)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(radius=1.0)).resize((4096, 4096), Image.Resampling.BILINEAR)
head_mask *= (np.array(valid_dil, dtype=np.float32) / 255.0)

concav = rasterize_field(v_concav, sigma=1.2)
convex = rasterize_field(v_convex, sigma=1.4)
crown_sh = rasterize_field(v_crown_shadow, sigma=1.4)

print(f"2. Loading 4096x4096 maps (head UV coverage={(head_mask > 0.5).mean():.4f})...")
alb = np.array(Image.open(f"{ORIG_DIR}/king_left1_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
nrm = np.array(Image.open(f"{ORIG_DIR}/king_left1_normal.png").convert("RGB"), dtype=np.float32) / 255.0 * 2.0 - 1.0
orm = np.array(Image.open(f"{ORIG_DIR}/king_left1_orm.png").convert("RGB"), dtype=np.float32) / 255.0

# 3. Deterministic fine hammered-gold micro-pitting & hand-chased dimples (4096x4096)
rng = np.random.default_rng(1032)
def value_noise(size, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_mid = value_noise(4096, 160)
n_hammer = value_noise(4096, 512)
n_fine = value_noise(4096, 1400)

# Sparse fine micro-pits (genuine chased gold pores/pits, subtle and crisp)
pit_raw = rng.random((2048, 2048), dtype=np.float32)
pits = np.where(pit_raw > 0.992, (pit_raw - 0.992) / 0.008, 0.0).astype(np.float32)
pits_img = Image.fromarray((np.clip(pits, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.8)).resize((4096, 4096), Image.Resampling.BILINEAR)
pits_4k = np.array(pits_img, dtype=np.float32) / 255.0

# Hammered heightfield on head/face: soft chased dimples + crisp fine pits + slight recess in facial creases
height_h = (n_hammer - 0.5) * 0.45 + (n_fine - 0.5) * 0.30 + (n_mid - 0.5) * 0.20 - pits_4k * 0.85 - concav * 0.25
gx = np.roll(height_h, -1, axis=1) - np.roll(height_h, 1, axis=1)
gy = np.roll(height_h, -1, axis=0) - np.roll(height_h, 1, axis=0)

nrm_new = nrm.copy()
nrm_str = 1.45 * head_mask
nrm_new[:, :, 0] -= gx * nrm_str
nrm_new[:, :, 1] -= gy * nrm_str
nrm_new /= np.maximum(np.linalg.norm(nrm_new, axis=2, keepdims=True), 1e-6)

# 4. Albedo refinement:
# - Deeper dark-bronze facial crease patina (eyes, nostrils, mouth corners, ear concha)
# - Tight dark-bronze crown-to-forehead contact shadow under turquoise headband
# - Subtle micro-pit darkening + burnished cheek/nose-bridge gold warmth
alb_new = alb.copy()
crease_patina = np.clip(concav * 0.78 + pits_4k * 0.35, 0.0, 0.88)
crown_dark = np.clip(crown_sh * 0.72, 0.0, 0.75)

bronze_tarnish = np.array([0.16, 0.10, 0.045], dtype=np.float32)
# First blend facial crease patina
t_blend = crease_patina * 0.50 * head_mask
alb_new = alb_new * (1.0 - t_blend[:, :, None]) + bronze_tarnish[None, None, :] * t_blend[:, :, None]
# Second apply tight crown-to-forehead contact shadow
c_blend = crown_dark * 0.68 * head_mask
alb_new = alb_new * (1.0 - c_blend[:, :, None]) + np.array([0.09, 0.055, 0.025], dtype=np.float32)[None, None, :] * c_blend[:, :, None]
# Subtle hammered micro-tone & convex burnish
alb_new = np.clip(
    alb_new * (1.0 + (((n_hammer - 0.5) * 0.055 + convex * 0.04) * head_mask)[:, :, None]),
    0.0, 1.0
)

# 5. ORM refinement (R=AO, G=Roughness, B=Metalness):
orm_new = orm.copy()
# Deepen AO in facial creases & tight crown-to-forehead contact shadow
ao_factor = 1.0 - (concav * 0.42 + crown_sh * 0.58 + pits_4k * 0.22) * head_mask
orm_new[:, :, 0] = np.clip(orm[:, :, 0] * ao_factor, 0.08, 1.0)

# Micro-pitting & crease patina roughness variation (breaks up smooth skin-like sheen on close-up)
r_delta = (
    (n_hammer - 0.5) * 0.095
    + (n_fine - 0.5) * 0.065
    + pits_4k * 0.20
    + concav * 0.16
    + crown_sh * 0.14
    - convex * 0.065
) * head_mask
orm_new[:, :, 1] = np.clip(orm[:, :, 1] + r_delta, 0.22, 0.76)

# Slight metalness tarnish in deepest facial creases, micro-pits & crown contact shadow
m_drop = (concav * 0.16 + crown_sh * 0.14 + pits_4k * 0.12) * head_mask
orm_new[:, :, 2] = np.clip(orm[:, :, 2] - m_drop, 0.58, 1.0)

print("3. Saving updated 4096x4096 PNGs and updating manifest.json...")
def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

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
    orig_sz = os.path.getsize(f"{ORIG_DIR}/{fname}")
    print(f"   {fname}: {orig_sz:,} B -> {sz:,} B ({sz - orig_sz:+,} B), sha256={dig[:12]}...")
    rel = f"public/assets/gallery/bay1/maps/{fname}"
    for entry in manifest.get("files", []):
        if entry.get("path") == rel:
            entry["bytes"] = sz
            entry["sha256"] = dig

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("Done!")

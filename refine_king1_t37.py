#!/usr/bin/env python3
"""Trial 37 (Lead-queued): Remove blotchy mottling on King 1's face & head (body comp, Y >= -0.38)
in public/assets/gallery/bay1/maps/king_left1_{albedo,normal,orm}.png.
Replaces piled-on T23/T32 low-frequency normal lumps and mottled roughness/AO patches with:
1. Smooth, cohesive royal burnished antique-gold planes across cheeks, brow, nose & chin (zero blotches).
2. Ultra-fine satin hammered-gold normal micro-grain (~0.025 amplitude) instead of chunky craters.
3. Surgical, thresholded 3D Laplacian crease patina strictly inside eyes, nostrils, mouth corners & ears.
4. Tight 3D crown-to-forehead contact shadow under the turquoise headband.
Leaves crown, turquoise headband, polychrome collar, rods, torso, wrap, and feet bit-exact from pre-T32.
"""
import hashlib
import io
import json
import os
import struct
import subprocess
import numpy as np
from PIL import Image, ImageFilter

REPO = "/dev/shm/q3-kings"
GLB = f"{REPO}/public/assets/gallery/bay1/king_left1.glb"
OUT_DIR = f"{REPO}/public/assets/gallery/bay1/maps"
MANIFEST_PATH = f"{REPO}/public/assets/gallery/bay1/manifest.json"

def load_git_rgb(rev, fname):
    data = subprocess.check_output(
        ["git", "-C", REPO, "show", f"{rev}:public/assets/gallery/bay1/maps/{fname}"]
    )
    return np.asarray(Image.open(io.BytesIO(data)).convert("RGB"), dtype=np.float32) / 255.0

print("1. Loading king_left1.glb and computing 3D facial creases + crown contact shadow...")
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

# Weld vertices spatially (0.1 mm)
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

is_head_v = (v_root == body_root) & (pos[:, 1] >= -0.40)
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

w_concav = 0.45 * norm_head_pos(curv1, 96.5) + 0.35 * norm_head_pos(curv3, 96.5) + 0.20 * norm_head_pos(curv7, 96.0)
w_convex = norm_head_pos(-curv3, 96.5)

v_concav = w_concav[inv].astype(np.float32)
v_convex = w_convex[inv].astype(np.float32)

# Exact 3D proximity to turquoise headband for tight crown-to-forehead contact shadow
v_crown_shadow = np.zeros(len(pos), dtype=np.float32)
head_idx = np.where(is_head_v)[0]
hb_min_y = float(headband_pts[:, 1].min())
near_crown = head_idx[pos[head_idx, 1] >= hb_min_y - 0.09]
if len(near_crown) > 0:
    diffs = pos[near_crown, None, :] - headband_pts[None, :, :]
    dists = np.sqrt(np.min(np.sum(diffs * diffs, axis=2), axis=1))
    shadow = np.exp(-((dists / 0.025) ** 1.75))
    below_w = np.clip((hb_min_y + 0.015 - pos[near_crown, 1]) / 0.025, 0.25, 1.0)
    v_crown_shadow[near_crown] = np.clip(shadow * below_w, 0.0, 1.0)

# Smooth head mask (1.0 on face/head Y >= -0.32, tapering smoothly to 0 at Y = -0.42)
v_head_mask = np.where(
    v_root == body_root,
    np.clip((pos[:, 1] - (-0.42)) / 0.10, 0.0, 1.0),
    0.0,
).astype(np.float32)

tri_head = (v_head_mask[tris[:, 0]] > 0) | (v_head_mask[tris[:, 1]] > 0) | (v_head_mask[tris[:, 2]] > 0)
h_tris = tris[tri_head]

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
valid_dil = Image.fromarray(((w_map > 0).astype(np.uint8) * 255)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(radius=1.0)).resize((4096, 4096), Image.Resampling.BILINEAR)
head_mask *= (np.array(valid_dil, dtype=np.float32) / 255.0)

concav = rasterize_field(v_concav, sigma=1.1)
convex = rasterize_field(v_convex, sigma=1.4)
crown_sh = rasterize_field(v_crown_shadow, sigma=1.3)

# Thresholded facial crease patina: ZERO activation on flat cheeks/brow/jaw, crisp inside eyes/nostrils/mouth/ears!
crease = np.clip((concav - 0.30) / 0.70, 0.0, 1.0) ** 1.35

print("2. Loading pre-T32 (a6198c1d) base + pre-T23 (b8e068e9) clean face maps...")
# Keep non-head regions bit-exact from pre-T32 (a6198c1d)
alb_base = load_git_rgb("a6198c1d", "king_left1_albedo.png")
nrm_base = load_git_rgb("a6198c1d", "king_left1_normal.png") * 2.0 - 1.0
orm_base = load_git_rgb("a6198c1d", "king_left1_orm.png")

# Use clean pre-T23 (b8e068e9) maps on the head UV island so BOTH T23 & T32 cheek blotches are completely removed
alb_clean = load_git_rgb("b8e068e9", "king_left1_albedo.png")
nrm_clean = load_git_rgb("b8e068e9", "king_left1_normal.png") * 2.0 - 1.0
orm_clean = load_git_rgb("b8e068e9", "king_left1_orm.png")

# 3. Ultra-fine satin hammered-gold micro-grain (NO low-freq lumps, NO dark craters!)
rng = np.random.default_rng(1037)
def value_noise(size, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_satin = value_noise(4096, 1024)
n_micro = value_noise(4096, 2048)

# Gentle, refined normal micro-grain (10x smoother than T32's craters)
height_h = (n_satin - 0.5) * 0.14 + (n_micro - 0.5) * 0.10 - crease * 0.12
gx = np.roll(height_h, -1, axis=1) - np.roll(height_h, 1, axis=1)
gy = np.roll(height_h, -1, axis=0) - np.roll(height_h, 1, axis=0)

nrm_face = nrm_clean.copy()
nrm_face[:, :, 0] -= gx * 0.42
nrm_face[:, :, 1] -= gy * 0.42
nrm_face /= np.maximum(np.linalg.norm(nrm_face, axis=2, keepdims=True), 1e-6)

nrm_new = nrm_base * (1.0 - head_mask[:, :, None]) + nrm_face * head_mask[:, :, None]
nrm_new /= np.maximum(np.linalg.norm(nrm_new, axis=2, keepdims=True), 1e-6)

# 4. Cohesive royal burnished antique-gold albedo on face (even out baked cheek mottling, keep crisp creases & crown shadow)
# Compute smooth warm royal gold tone by gently unifying clean albedo toward royal antique gold [0.76, 0.57, 0.30]
royal_gold = np.array([0.76, 0.57, 0.30], dtype=np.float32)
alb_face = alb_clean * 0.62 + royal_gold[None, None, :] * 0.38
# Subtle convex highlight warmth on nose bridge, brow ridge & cheekbones
alb_face = np.clip(alb_face * (1.0 + (convex * 0.045 + (n_satin - 0.5) * 0.018)[:, :, None]), 0.0, 1.0)
# Surgical dark-bronze patina ONLY in real facial creases (eyes, nostrils, mouth corners, ear concha)
bronze_crease = np.array([0.17, 0.105, 0.048], dtype=np.float32)
t_blend = np.clip(crease * 0.58, 0.0, 0.62)
alb_face = alb_face * (1.0 - t_blend[:, :, None]) + bronze_crease[None, None, :] * t_blend[:, :, None]
# Tight crown-to-forehead contact shadow under turquoise headband
crown_col = np.array([0.10, 0.06, 0.028], dtype=np.float32)
c_blend = np.clip(crown_sh * 0.66, 0.0, 0.68)
alb_face = alb_face * (1.0 - c_blend[:, :, None]) + crown_col[None, None, :] * c_blend[:, :, None]

alb_new = alb_base * (1.0 - head_mask[:, :, None]) + alb_face * head_mask[:, :, None]

# 5. Cohesive ORM on face (R=AO, G=Roughness, B=Metalness)
orm_face = orm_clean.copy()
# Smooth out any blotchy baked AO on flat cheek planes (lift low non-crease cheek AO cleanly, preserve real socket/crease AO)
ao_smooth = np.clip(orm_clean[:, :, 0] * 0.45 + 0.88 * 0.55, 0.68, 0.98)
ao_factor = 1.0 - (crease * 0.48 + crown_sh * 0.56)
orm_face[:, :, 0] = np.clip(ao_smooth * ao_factor, 0.20, 0.98)

# Refined, cohesive satin-burnished gold roughness (ZERO shiny-vs-matte cheek blotches!)
# Smooth burnished cheeks/nose ~0.29-0.33, creases/crown shadow ~0.46-0.52
r_target = (
    0.315
    + (n_satin - 0.5) * 0.024
    + (n_micro - 0.5) * 0.016
    - convex * 0.032
    + crease * 0.16
    + crown_sh * 0.15
)
orm_face[:, :, 1] = np.clip(r_target, 0.26, 0.56)

# Cohesive royal gold metalness (0.90 on burnished planes, slight antique tarnish to ~0.72 in deep creases/crown shadow)
orm_face[:, :, 2] = np.clip(0.90 - crease * 0.16 - crown_sh * 0.14, 0.68, 0.92)

orm_new = orm_base * (1.0 - head_mask[:, :, None]) + orm_face * head_mask[:, :, None]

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

#!/usr/bin/env python3
"""Trial 23: Refine ONLY King 1's face, ears, neck, collarbone, and upper shoulders/chest
(connected component 4055, Y >= -1.05) in king_left1_{albedo,normal,orm}.png.
Adds subtle hammered-gold micro-scratches, 3D-concavity crease darkening around eyes/lips/
nostrils/ears/collarbone, and richer warm specular variation across cheeks and collarbones.
Leaves lotus crown (T20), turquoise headband, polychrome collar, rods, wrap (T19), and feet untouched.
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, gaussian_filter

GLB = "/dev/shm/q3-kings/public/assets/gallery/bay1/king_left1.glb"
ORIG_DIR = "/dev/shm/tmp-q3/king1-t23-orig"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/bay1/maps"
MANIFEST_PATH = "/dev/shm/q3-kings/public/assets/gallery/bay1/manifest.json"

print("1. Loading king_left1.glb and isolating gold body/head component (Y >= -1.05)...")
with open(GLB, "rb") as f:
    raw = f.read()
json_len = struct.unpack_from("<I", raw, 12)[0]
gltf = json.loads(raw[20 : 20 + json_len])
bin_data = raw[20 + json_len + 8 :]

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
idx = read_acc(prim["indices"]).reshape(-1, 3)

# Weld vertices by quantized position to find connected components & 1-ring adjacency
q = np.round(pos * 10000).astype(np.int64)
_, inv = np.unique(q, axis=0, return_inverse=True)
nv = int(inv.max()) + 1

parent = list(range(nv))
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

w_idx = inv[idx]
for a, b, c in w_idx:
    ra, rb, rc = find(a), find(b), find(c)
    if ra != rb:
        parent[rb] = ra
    if ra != rc:
        parent[rc] = ra

comp_tris = {}
for ti, (a, b, c) in enumerate(w_idx):
    comp_tris.setdefault(find(a), []).append(ti)

# Largest connected component is the gold body/head/face/shoulders/chest
body_root = max(comp_tris.items(), key=lambda kv: len(kv[1]))[0]
body_tri_indices = np.array(comp_tris[body_root], dtype=np.int32)
body_tris = idx[body_tri_indices]
body_w_tris = w_idx[body_tri_indices]

# Select head, face, ears, neck, collarbone, shoulders, upper chest (Y >= -1.05, and below headband top)
tri_y_mean = pos[body_tris, 1].mean(axis=1)
sel_mask = tri_y_mean >= -1.05
sel_tris = body_tris[sel_mask]
print(f"   Gold body component: {len(body_tris)} tris; upper body/face (Y >= -1.05): {len(sel_tris)} tris")

print("2. Computing 3D mesh concavity & convexity on welded vertices...")
# Average position and normal per welded vertex
w_pos = np.zeros((nv, 3), dtype=np.float32)
w_nrm = np.zeros((nv, 3), dtype=np.float32)
w_cnt = np.zeros(nv, dtype=np.float32)
np.add.at(w_pos, inv, pos)
np.add.at(w_nrm, inv, nrm_v)
np.add.at(w_cnt, inv, 1.0)
w_pos /= np.maximum(w_cnt[:, None], 1.0)
w_nrm /= np.maximum(np.linalg.norm(w_nrm, axis=1, keepdims=True), 1e-8)

# 1-ring neighbor average for Laplacian mean curvature
nbr_sum = np.zeros((nv, 3), dtype=np.float32)
nbr_cnt = np.zeros(nv, dtype=np.float32)
for u_col, v_col in [(0, 1), (1, 2), (2, 0)]:
    a = body_w_tris[:, u_col]
    b = body_w_tris[:, v_col]
    np.add.at(nbr_sum, a, w_pos[b])
    np.add.at(nbr_cnt, a, 1.0)
    np.add.at(nbr_sum, b, w_pos[a])
    np.add.at(nbr_cnt, b, 1.0)
nbr_avg = nbr_sum / np.maximum(nbr_cnt[:, None], 1.0)
lap = nbr_avg - w_pos
# Positive = concave crease (eyes/nostrils/lips/ears/collarbone hollow), negative = convex ridge
curv_fine = np.sum(lap * w_nrm, axis=1)

# Smooth 2 iterations for medium-scale socket/hollow concavity
def smooth_scalar(arr, iters=3):
    out = arr.copy()
    for _ in range(iters):
        s = np.zeros(nv, dtype=np.float32)
        c = np.zeros(nv, dtype=np.float32)
        for u_col, v_col in [(0, 1), (1, 2), (2, 0)]:
            a = body_w_tris[:, u_col]
            b = body_w_tris[:, v_col]
            np.add.at(s, a, out[b])
            np.add.at(c, a, 1.0)
            np.add.at(s, b, out[a])
            np.add.at(c, b, 1.0)
        out = 0.4 * out + 0.6 * (s / np.maximum(c, 1.0))
    return out

curv_med = smooth_scalar(curv_fine, iters=4)
# Map per-original-vertex concavity [0..1] and convexity [0..1]
c_fine_v = curv_fine[inv]
c_med_v = curv_med[inv]
conc_v = np.clip(c_fine_v * 180.0, 0.0, 1.0) * 0.65 + np.clip(c_med_v * 260.0, 0.0, 1.0) * 0.35
conc_v = np.clip(conc_v, 0.0, 1.0)
conv_v = np.clip(-c_med_v * 220.0, 0.0, 1.0)

print(f"   Concavity p50={np.percentile(conc_v[sel_tris], 50):.3f}, p90={np.percentile(conc_v[sel_tris], 90):.3f}, p98={np.percentile(conc_v[sel_tris], 98):.3f}")
print(f"   Convexity p50={np.percentile(conv_v[sel_tris], 50):.3f}, p90={np.percentile(conv_v[sel_tris], 90):.3f}")

print("3. Loading 4096x4096 King 1 PBR maps (post-T20)...")
alb = np.asarray(Image.open(f"{ORIG_DIR}/king_left1_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{ORIG_DIR}/king_left1_orm.png").convert("RGB"), dtype=np.float32) / 255.0
nrm = np.asarray(Image.open(f"{ORIG_DIR}/king_left1_normal.png").convert("RGB"), dtype=np.float32) / 255.0 * 2.0 - 1.0
H, W, _ = alb.shape

print("4. Rasterizing upper-body/face UV mask, concavity, convexity, and world Y...")
mask = np.zeros((H, W), dtype=bool)
conc_map = np.zeros((H, W), dtype=np.float32)
conv_map = np.zeros((H, W), dtype=np.float32)
wy_map = np.zeros((H, W), dtype=np.float32)

for a, b, c in sel_tris:
    u0, v0 = uv[a, 0] * W, uv[a, 1] * H
    u1, v1 = uv[b, 0] * W, uv[b, 1] * H
    u2, v2 = uv[c, 0] * W, uv[c, 1] * H
    xmin = max(0, int(np.floor(min(u0, u1, u2))))
    xmax = min(W - 1, int(np.ceil(max(u0, u1, u2))))
    ymin = max(0, int(np.floor(min(v0, v1, v2))))
    ymax = min(H - 1, int(np.ceil(max(v0, v1, v2))))
    if xmin > xmax or ymin > ymax:
        continue
    det = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2)
    if abs(det) < 1e-8:
        continue
    xs = np.arange(xmin, xmax + 1, dtype=np.float32) + 0.5
    ys = np.arange(ymin, ymax + 1, dtype=np.float32) + 0.5
    gx, gy = np.meshgrid(xs, ys)
    w0 = ((v1 - v2) * (gx - u2) + (u2 - u1) * (gy - v2)) / det
    w1 = ((v2 - v0) * (gx - u2) + (u0 - u2) * (gy - v2)) / det
    w2 = 1.0 - w0 - w1
    inside = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
    if not np.any(inside):
        continue
    sub_m = mask[ymin : ymax + 1, xmin : xmax + 1]
    sub_c = conc_map[ymin : ymax + 1, xmin : xmax + 1]
    sub_v = conv_map[ymin : ymax + 1, xmin : xmax + 1]
    sub_y = wy_map[ymin : ymax + 1, xmin : xmax + 1]
    sub_m[inside] = True
    sub_c[inside] = np.clip(w0[inside] * conc_v[a] + w1[inside] * conc_v[b] + w2[inside] * conc_v[c], 0.0, 1.0)
    sub_v[inside] = np.clip(w0[inside] * conv_v[a] + w1[inside] * conv_v[b] + w2[inside] * conv_v[c], 0.0, 1.0)
    sub_y[inside] = w0[inside] * pos[a, 1] + w1[inside] * pos[b, 1] + w2[inside] * pos[c, 1]

# Smoothly bleed 2px for clean UV seams, and smooth concavity/convexity slightly
mask_dil = binary_dilation(mask, iterations=2)
# Soft weight so lower border around Y = -1.05 fades out seamlessly
y_fade = np.clip((wy_map - (-1.05)) / 0.12, 0.0, 1.0)
# Propagate values into dilated border
conc_s = gaussian_filter(conc_map, sigma=2.2)
conv_s = gaussian_filter(conv_map, sigma=3.5)
y_fade_s = gaussian_filter(y_fade, sigma=3.0)
w_mask = np.where(mask_dil, np.where(mask, y_fade, np.maximum(y_fade_s, 0.5)), 0.0)
w_mask = np.clip(w_mask, 0.0, 1.0)
print(f"   Active face/collarbone texels: {int((w_mask > 0.05).sum())} ({100.0*(w_mask>0.05).mean():.2f}% of 4096x4096)")

print("5. Synthesizing hammered-gold patina, directional micro-scratches, and specular breakup...")
rng = np.random.default_rng(20261223)

def smooth_noise(sigma_y, sigma_x):
    n = rng.standard_normal((H, W)).astype(np.float32)
    f = gaussian_filter(n, sigma=(sigma_y, sigma_x), mode="wrap")
    return f / (f.std() + 1e-8)

# Broad warm specular mottling (hand-burnished cheek/collarbone luster variation)
patina_broad = smooth_noise(14.0, 14.0)
# Hammered planishing dimples (subtle artisan gold-beating facets)
hammer_med = smooth_noise(4.5, 4.5)
hammer_fine = smooth_noise(1.8, 1.8)
# Directional artisan burnishing micro-scratches (two subtle crossed polishing directions)
scratch_a = smooth_noise(0.75, 9.0)
scratch_b = smooth_noise(8.5, 0.8)
# Emphasize only the sharpest thin scratch lines (nonlinear threshold)
scratch_lines = (
    np.sign(scratch_a) * np.maximum(0.0, np.abs(scratch_a) - 1.2) ** 1.3
    + 0.75 * np.sign(scratch_b) * np.maximum(0.0, np.abs(scratch_b) - 1.3) ** 1.3
)
scratch_lines = np.clip(scratch_lines, -2.6, 2.6)

# Combine subtle height field for tangent-space normal perturbation
# Keep face slightly finer than collarbone/shoulders
is_face = np.clip((wy_map - (-0.42)) / 0.10, 0.0, 1.0)
relief_scale = 0.90 * is_face + 1.20 * (1.0 - is_face)
height = relief_scale * (0.34 * hammer_med + 0.22 * hammer_fine + 0.20 * scratch_lines)

# Tangent-space normal perturbation
gy, gx = np.gradient(height)
nrm_new = nrm.copy()
nrm_new[..., 0] -= gx * 0.44 * w_mask
nrm_new[..., 1] -= gy * 0.44 * w_mask
nlen = np.linalg.norm(nrm_new, axis=2, keepdims=True)
nrm_new = nrm_new / np.maximum(nlen, 1e-8)

# 6. Refine ORM (R = AO, G = Roughness, B = Metalness)
orm_new = orm.copy()

# AO: deepen fine crevices (eyes, eyelids, nostrils, lip corners, ear folds, collarbone hollow)
ao_orig = orm[..., 0]
ao_target = ao_orig * (1.0 - 0.70 * conc_s) * (1.0 - 0.07 * np.clip(-hammer_med, 0.0, 1.5))
ao_target = np.clip(ao_target, 0.10, 1.0)
orm_new[..., 0] = ao_orig * (1.0 - w_mask) + ao_target * w_mask

# Roughness: richer warm specular variation across cheeks/brow/nose/collarbone
# Note: surface.ts applies roughnessFloor = 0.31, so lift flats into 0.36..0.46 while keeping
# burnished convex cheekbones/brow/nose/clavicles near 0.30..0.33 for genuine specular breakup!
r_orig = orm[..., 1]
r_base = np.maximum(r_orig, 0.365)
r_target = (
    r_base
    - 0.075 * conv_s
    + 0.16 * conc_s
    + 0.068 * patina_broad
    + 0.036 * hammer_med
    + 0.045 * np.abs(scratch_lines)
)
r_target = np.clip(r_target, 0.295, 0.64)
orm_new[..., 1] = r_orig * (1.0 - w_mask) + r_target * w_mask

# Metalness: stay richly metallic on gold skin, slight tarnish drop in deepest creases
m_orig = orm[..., 2]
m_target = np.clip(m_orig - 0.14 * conc_s - 0.025 * np.abs(scratch_lines), 0.68, 1.0)
orm_new[..., 2] = m_orig * (1.0 - w_mask) + m_target * w_mask

# 7. Refine Albedo: subtle antique bronze crease darkening + rich warm cheek/collarbone luster
alb_new = alb.copy()
crease_dark = 1.0 - 0.36 * conc_s
warm_shift_r = 1.0 + 0.055 * conv_s + 0.036 * patina_broad - 0.022 * np.abs(scratch_lines)
warm_shift_g = 1.0 + 0.038 * conv_s + 0.024 * patina_broad - 0.030 * conc_s - 0.022 * np.abs(scratch_lines)
warm_shift_b = 1.0 + 0.015 * conv_s + 0.010 * patina_broad - 0.060 * conc_s - 0.015 * np.abs(scratch_lines)

alb_target = np.empty_like(alb)
alb_target[..., 0] = np.clip(alb[..., 0] * crease_dark * warm_shift_r, 0.0, 1.0)
alb_target[..., 1] = np.clip(alb[..., 1] * crease_dark * warm_shift_g, 0.0, 1.0)
alb_target[..., 2] = np.clip(alb[..., 2] * crease_dark * warm_shift_b, 0.0, 1.0)
alb_new = alb * (1.0 - w_mask[..., None]) + alb_target * w_mask[..., None]

# Print stats on modified texels
m_bool = w_mask > 0.5
print(f"   AO before/after:        {ao_orig[m_bool].mean():.3f} -> {orm_new[...,0][m_bool].mean():.3f} (p10 {np.percentile(ao_orig[m_bool],10):.3f} -> {np.percentile(orm_new[...,0][m_bool],10):.3f})")
print(f"   Roughness before/after: {r_orig[m_bool].mean():.3f} -> {orm_new[...,1][m_bool].mean():.3f} (p10..p90 {np.percentile(orm_new[...,1][m_bool],10):.3f}..{np.percentile(orm_new[...,1][m_bool],90):.3f})")
print(f"   Metalness before/after: {m_orig[m_bool].mean():.3f} -> {orm_new[...,2][m_bool].mean():.3f}")

print("6. Saving updated 4096x4096 PNGs and updating manifest.json...")
def save_rgb(arr, path):
    img = Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB")
    img.save(path, format="PNG", optimize=True)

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

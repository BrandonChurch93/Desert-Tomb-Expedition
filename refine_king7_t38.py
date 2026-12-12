#!/usr/bin/env python3
"""Trial 38: Refine King 7 (right_1, front-right Scorpion King) exposed gold metalwork
(crossed forearms, hands, twin daggers, face, scorpion diadem, center sash & base)
in public/assets/gallery/kings/king7/king7_{albedo,normal,orm}.png.
Replaces flat pale-yellow matte arms/daggers and patchy cheek AO with cohesive royal
burnished antique bronze-gold, surgical 3D Laplacian finger/wrist/hilt/eye/scorpion
crease patina, and fine satin hammered micro-grain. Preserves black/red scale robe & gems.
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

REPO = "/dev/shm/q3-kings"
KDIR = f"{REPO}/public/assets/gallery/kings/king7"
GLB = f"{KDIR}/king7.glb"
MANIFEST = f"{KDIR}/manifest.json"

print("1. Loading king7.glb and computing multi-scale 3D Laplacian concavity & convexity...")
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

all_pos, all_nrm, all_uv, all_tris = [], [], [], []
v_off = 0
for mesh in gltf["meshes"]:
    for prim in mesh["primitives"]:
        p = read_acc(prim["attributes"]["POSITION"]).astype(np.float32)
        n = read_acc(prim["attributes"]["NORMAL"]).astype(np.float32)
        u = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
        t = read_acc(prim["indices"]).astype(np.int32).reshape(-1, 3) + v_off
        all_pos.append(p)
        all_nrm.append(n)
        all_uv.append(u)
        all_tris.append(t)
        v_off += len(p)

pos = np.concatenate(all_pos, axis=0)
nrm_v = np.concatenate(all_nrm, axis=0)
uv = np.concatenate(all_uv, axis=0)
tris = np.concatenate(all_tris, axis=0)

q = np.round(pos * 10000.0).astype(np.int64)
_, inv, counts = np.unique(q, axis=0, return_inverse=True, return_counts=True)
nv = len(counts)

w_pos = np.zeros((nv, 3), dtype=np.float64)
w_nrm = np.zeros((nv, 3), dtype=np.float64)
np.add.at(w_pos, inv, pos)
np.add.at(w_nrm, inv, nrm_v)
w_pos /= counts[:, None]
w_nrm /= np.maximum(np.linalg.norm(w_nrm, axis=1, keepdims=True), 1e-8)

w_tris = inv[tris]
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

curv1 = np.sum((sm1 - w_pos) * w_nrm, axis=1)
curv3 = np.sum((sm3 - w_pos) * w_nrm, axis=1)
curv7 = np.sum((sm7 - w_pos) * w_nrm, axis=1)

def norm_pos(x, p_hi=96.0):
    p = np.maximum(x, 0.0)
    nz = p[p > 0]
    s = np.percentile(nz, p_hi) if len(nz) > 0 else 1.0
    return np.clip(p / max(s, 1e-6), 0.0, 1.0)

w_concav = 0.45 * norm_pos(curv1, 96.5) + 0.35 * norm_pos(curv3, 96.5) + 0.20 * norm_pos(curv7, 96.0)
w_convex = norm_pos(-curv3, 96.5)

v_concav = w_concav[inv].astype(np.float32)
v_convex = w_convex[inv].astype(np.float32)

# Rasterize per-vertex 3D concavity & convexity into 1024 -> 2048 UV space
S = 1024
uv_px = np.empty_like(uv)
uv_px[:, 0] = np.clip(uv[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv[:, 1], 0.0, 1.0) * (S - 1)

p0, p1, p2 = uv_px[tris[:, 0]], uv_px[tris[:, 1]], uv_px[tris[:, 2]]
pts = np.concatenate([
    p0, p1, p2,
    (p0 + p1) * 0.5, (p1 + p2) * 0.5, (p2 + p0) * 0.5,
    (p0 + p1 + p2) / 3.0,
], axis=0)
ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)

w_map = np.zeros((S, S), dtype=np.float32)
np.add.at(w_map, (iy, ix), 1.0)

def rasterize(v_arr, sigma=1.2, out_size=2048):
    a0, a1, a2 = v_arr[tris[:, 0]], v_arr[tris[:, 1]], v_arr[tris[:, 2]]
    vals = np.concatenate([
        a0, a1, a2,
        (a0 + a1) * 0.5, (a1 + a2) * 0.5, (a2 + a0) * 0.5,
        (a0 + a1 + a2) / 3.0,
    ], axis=0)
    m = np.zeros((S, S), dtype=np.float32)
    np.add.at(m, (iy, ix), vals)
    valid = w_map > 0
    m_avg = np.where(valid, m / np.maximum(w_map, 1e-6), 0.0)
    bm = np.array(Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    bw = np.array(Image.fromarray((valid.astype(np.uint8) * 255)).filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.6)).resize((out_size, out_size), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

concav = rasterize(v_concav, sigma=1.1, out_size=2048)
convex = rasterize(v_convex, sigma=1.3, out_size=2048)
# Thresholded crease mask: zero on flat planes, crisp inside finger gaps, crossed wrists, hilts, eyelids, scorpion segments
crease = np.clip((concav - 0.28) / 0.72, 0.0, 1.0) ** 1.30

print("2. Loading 2048x2048 King 7 PBR maps...")
alb = np.asarray(Image.open(f"{KDIR}/king7_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
nrm = np.asarray(Image.open(f"{KDIR}/king7_normal.png").convert("RGB"), dtype=np.float32) / 255.0 * 2.0 - 1.0
orm = np.asarray(Image.open(f"{KDIR}/king7_orm.png").convert("RGB"), dtype=np.float32) / 255.0

R, G, B = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]
# Smooth soft mask for exposed gold metal (strictly excluding dark black scale robe & red carnelian gems/dots)
is_gold = (
    np.clip((R - 0.36) / 0.14, 0.0, 1.0)
    * np.clip((G - 0.24) / 0.12, 0.0, 1.0)
    * np.clip(((R - B) - 0.12) / 0.12, 0.0, 1.0)
    * np.clip((G / np.maximum(R, 1e-4) - 0.56) / 0.10, 0.0, 1.0)
)
gold_mask = np.array(
    Image.fromarray((np.clip(is_gold, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.8)),
    dtype=np.float32,
) / 255.0
print(f"   Gold metal coverage: {(gold_mask > 0.5).mean():.3f}")

# 3. Ultra-fine satin chased-gold micro-grain (smooth, cohesive, zero blotchy noise)
rng = np.random.default_rng(1038)
def value_noise(size, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_satin = value_noise(2048, 512)
n_micro = value_noise(2048, 1024)

# Albedo: deepen overly bright flat pale-yellow gold (p90=0.961) into warm royal antique bronze-gold
# Preserve tonal modeling while pulling blown-out yellow highlights down into rich warm royal gold
warm_gold = np.stack([
    np.clip(R * 0.84 + 0.03, 0.0, 0.86),
    np.clip(G * 0.80 + 0.015, 0.0, 0.65),
    np.clip(B * 0.78 + 0.01, 0.0, 0.34),
], axis=-1)
# Subtle convex burnish along nose bridge, knuckles, dagger ridges & scorpion crown
warm_gold = np.clip(warm_gold * (1.0 + (convex * 0.07 + (n_satin - 0.5) * 0.022)[:, :, None]), 0.0, 1.0)
# Surgical dark-bronze antique tarnish strictly in 3D creases (fingers, crossed wrists, hilts, eyes, scorpion legs)
bronze_crevice = np.array([0.16, 0.10, 0.045], dtype=np.float32)
t_blend = np.clip(crease * 0.58, 0.0, 0.62)
warm_gold = warm_gold * (1.0 - t_blend[:, :, None]) + bronze_crevice[None, None, :] * t_blend[:, :, None]

alb_new = alb * (1.0 - gold_mask[:, :, None]) + warm_gold * gold_mask[:, :, None]

# ORM: lift blotchy low non-crease AO (e.g. dark left cheek patch), deepen true 3D creases,
# unify flat matte arms/daggers into gleaming satin-burnished antique gold (0.26..0.35 on planes, 0.48..0.56 in crevices)
orm_new = orm.copy()
ao_clean = np.clip(orm[:, :, 0] * 0.55 + 0.86 * 0.45, 0.58, 0.98)
ao_gold = np.clip(ao_clean * (1.0 - crease * 0.50), 0.18, 0.98)
orm_new[:, :, 0] = orm[:, :, 0] * (1.0 - gold_mask) + ao_gold * gold_mask

r_gold = np.clip(
    0.305
    + (n_satin - 0.5) * 0.030
    + (n_micro - 0.5) * 0.018
    - convex * 0.045
    + crease * 0.20,
    0.23,
    0.58,
)
orm_new[:, :, 1] = orm[:, :, 1] * (1.0 - gold_mask) + r_gold * gold_mask

m_gold = np.clip(0.92 - crease * 0.18, 0.68, 0.95)
orm_new[:, :, 2] = orm[:, :, 2] * (1.0 - gold_mask) + m_gold * gold_mask

# Normal: subtle satin chased-gold micro-grain + crisp crevice accent on gold only (dampen harsh pre-existing noise slightly)
height_h = (n_satin - 0.5) * 0.14 + (n_micro - 0.5) * 0.10 - crease * 0.14
gx = np.roll(height_h, -1, axis=1) - np.roll(height_h, 1, axis=1)
gy = np.roll(height_h, -1, axis=0) - np.roll(height_h, 1, axis=0)

nrm_new = nrm.copy()
# Soften high-frequency pre-existing normal chatter slightly on gold planes while adding clean satin grain
nrm_new[:, :, 0] = nrm[:, :, 0] * (1.0 - 0.25 * gold_mask) - gx * 0.38 * gold_mask
nrm_new[:, :, 1] = nrm[:, :, 1] * (1.0 - 0.25 * gold_mask) - gy * 0.38 * gold_mask
nrm_new /= np.maximum(np.linalg.norm(nrm_new, axis=2, keepdims=True), 1e-6)

print("3. Saving updated 2048x2048 PNGs and updating manifest.json...")
def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

orig_sizes = {fn: os.path.getsize(f"{KDIR}/{fn}") for fn in ["king7_albedo.png", "king7_normal.png", "king7_orm.png"]}
save_rgb(alb_new, f"{KDIR}/king7_albedo.png")
save_rgb(nrm_new * 0.5 + 0.5, f"{KDIR}/king7_normal.png")
save_rgb(orm_new, f"{KDIR}/king7_orm.png")

with open(MANIFEST, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

for fname in ["king7_albedo.png", "king7_normal.png", "king7_orm.png"]:
    fpath = f"{KDIR}/{fname}"
    sz = os.path.getsize(fpath)
    dig = sha256_file(fpath)
    print(f"   {fname}: {orig_sizes[fname]:,} B -> {sz:,} B ({sz - orig_sizes[fname]:+,} B), sha256={dig[:12]}...")
    rel = f"public/assets/gallery/kings/king7/{fname}"
    for entry in manifest.get("files", []):
        if entry.get("path") == rel or entry.get("file") == fname:
            entry["bytes"] = sz
            entry["sha256"] = dig

with open(MANIFEST, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("Done!")

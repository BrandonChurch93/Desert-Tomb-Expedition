#!/usr/bin/env python3
"""Trial 40 (Re-Judge 125 Gap 2): Refine King 6 (left_2, second left bay beside bay-2 torch)
torso, shoulders, arms & robe flanks in public/assets/gallery/kings/king6/king6_{albedo,orm}.png.
Breaks up the broad uniform orange-gold specular band facing the bay-2 torch with:
1. Multi-tone antique hammered-gold albedo patina (rich bronze-gold tonal variation across shoulders/arms/robe).
2. Crisp 3D Laplacian collar, arm, shoulder-seam, wrist & chevron-bezel crevice tarnish + contact AO.
3. Subtle hammered-gold roughness breakup (0.28..0.52) to shatter the uniform specular sheen while keeping
   vivid lapis/turquoise chevron inlays untouched.
Leaves king6_normal.png untouched to preserve /dev/shm headroom.
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

REPO = "/dev/shm/q3-kings"
KDIR = f"{REPO}/public/assets/gallery/kings/king6"
GLB = f"{KDIR}/king6.glb"
MANIFEST = f"{KDIR}/manifest.json"

print("1. Loading king6.glb and computing multi-scale 3D Laplacian concavity & convexity...")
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

w_concav = 0.40 * norm_pos(curv1, 96.0) + 0.35 * norm_pos(curv3, 96.0) + 0.25 * norm_pos(curv7, 95.5)
w_convex = norm_pos(-curv3, 96.0)

v_concav = w_concav[inv].astype(np.float32)
v_convex = w_convex[inv].astype(np.float32)

# Torso/shoulders/arms/robe height mask (exclude head/crown above shoulder line so face & crown stay crisp)
ymin, ymax = float(pos[:, 1].min()), float(pos[:, 1].max())
y_norm = (pos[:, 1] - ymin) / max(ymax - ymin, 1e-5)
# Torso + arms + shoulders + robe lie in y_norm [0.05, 0.78]
v_torso = np.clip((0.80 - y_norm) / 0.06, 0.0, 1.0).astype(np.float32)

print("2. Loading King 6 albedo & ORM maps...")
alb = np.asarray(Image.open(f"{KDIR}/king6_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{KDIR}/king6_orm.png").convert("RGB"), dtype=np.float32) / 255.0
H, W, _ = alb.shape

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

def rasterize(v_arr, sigma=1.2):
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
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.7)).resize((W, H), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

concav = rasterize(v_concav, sigma=1.1)
convex = rasterize(v_convex, sigma=1.3)
torso_h = rasterize(v_torso, sigma=1.5)
crease = np.clip((concav - 0.22) / 0.78, 0.0, 1.0) ** 1.25

# Smooth gold mask strictly excluding blue/turquoise lapis chevron inlays
R, G, B = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]
is_blue = np.clip((B - R * 0.85) / 0.12, 0.0, 1.0)
is_gold = (
    np.clip((R - 0.30) / 0.14, 0.0, 1.0)
    * np.clip((R - B - 0.10) / 0.12, 0.0, 1.0)
    * (1.0 - is_blue)
)
mask = np.array(
    Image.fromarray((np.clip(is_gold * torso_h, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.8)),
    dtype=np.float32,
) / 255.0
print(f"   Torso/arm gold mask coverage: {(mask > 0.5).mean():.3f}")

# 3. Rich multi-scale hammered antique-gold patina & specular breakup (breaks up broad uniform orange-gold band!)
rng = np.random.default_rng(1040)
def value_noise(size_w, size_h, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size_w, size_h), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_broad = value_noise(W, H, 48)
n_med = value_noise(W, H, 192)
n_dimple = value_noise(W, H, 448)
n_fine = value_noise(W, H, 896)

# Multi-tone antique hammered patina variation (rich aged bronze-gold mottling + hammered dimples)
patina_field = (n_broad - 0.5) * 0.42 + (n_med - 0.5) * 0.34 + (n_dimple - 0.5) * 0.16 + (n_fine - 0.5) * 0.08
aged_patch = np.clip(0.32 - patina_field * 1.6, 0.0, 1.0)
hammer_var = (n_dimple - 0.5) * 0.65 + (n_fine - 0.5) * 0.35

# Albedo: tame the overly bright uniform orange-gold flank/arm into rich aged royal antique bronze-gold
# with multi-tone hammered patina + deep 3D collar/arm/shoulder crevice tarnish
bronze_aged = np.array([0.30, 0.19, 0.075], dtype=np.float32)
crevice_dark = np.array([0.11, 0.065, 0.028], dtype=np.float32)

alb_gold = alb.copy()
# Pull down uniform bright yellow-orange on flat gold torso/arm/flank by ~16% base + strong patina variation
bright_gold = np.clip((R - 0.48) / 0.28, 0.0, 1.0)
p_blend = np.clip(0.16 + aged_patch * 0.36 + bright_gold * 0.14, 0.0, 0.62)
alb_gold = alb_gold * (1.0 - p_blend[:, :, None]) + bronze_aged[None, None, :] * p_blend[:, :, None]
# Crisp 3D crevice tarnish around collar, shoulder seam, crossed arms, wrists & chevron borders
c_blend = np.clip(crease * 0.68, 0.0, 0.72)
alb_gold = alb_gold * (1.0 - c_blend[:, :, None]) + crevice_dark[None, None, :] * c_blend[:, :, None]
# Subtle burnished hammered highlights on convex ridges & dimple rims
alb_gold = np.clip(alb_gold * (1.0 + (convex * 0.07 + hammer_var * 0.08)[:, :, None]), 0.0, 1.0)

alb_new = alb * (1.0 - mask[:, :, None]) + alb_gold * mask[:, :, None]

# ORM: deepen contact AO + decisive satin hammered-gold roughness breakup to shatter flat specular band!
orm_new = orm.copy()
ao_gold = np.clip(orm[:, :, 0] * (1.0 - crease * 0.52 - aged_patch * 0.18), 0.12, 1.0)
orm_new[:, :, 0] = orm[:, :, 0] * (1.0 - mask) + ao_gold * mask

# Raise roughness on the torch-facing flat torso/arm/flank into satin hammered antique gold (0.40..0.72)
r_gold = np.clip(
    orm[:, :, 1] + 0.16 + aged_patch * 0.18 + (n_med - 0.5) * 0.12 + hammer_var * 0.08 + crease * 0.20 - convex * 0.06,
    0.36,
    0.76,
)
orm_new[:, :, 1] = orm[:, :, 1] * (1.0 - mask) + r_gold * mask

m_gold = np.clip(orm[:, :, 2] - 0.08 - crease * 0.18 - aged_patch * 0.14, 0.54, 0.90)
orm_new[:, :, 2] = orm[:, :, 2] * (1.0 - mask) + m_gold * mask

print("3. Saving king6_albedo.png & king6_orm.png (leaving king6_normal.png untouched) and updating manifest.json...")
def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

orig_sizes = {fn: os.path.getsize(f"{KDIR}/{fn}") for fn in ["king6_albedo.png", "king6_orm.png"]}
save_rgb(alb_new, f"{KDIR}/king6_albedo.png")
save_rgb(orm_new, f"{KDIR}/king6_orm.png")

with open(MANIFEST, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

for fname in ["king6_albedo.png", "king6_orm.png"]:
    fpath = f"{KDIR}/{fname}"
    sz = os.path.getsize(fpath)
    dig = sha256_file(fpath)
    print(f"   {fname}: {orig_sizes[fname]:,} B -> {sz:,} B ({sz - orig_sizes[fname]:+,} B), sha256={dig[:12]}...")
    rel = f"public/assets/gallery/kings/king6/{fname}"
    for entry in manifest.get("files", []):
        if entry.get("path") == rel or entry.get("file") == fname:
            entry["bytes"] = sz
            entry["sha256"] = dig

with open(MANIFEST, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("Done!")

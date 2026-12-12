#!/usr/bin/env python3
"""Trial 44 (Re-Judge 132 Gap 1): King 1 (king_left1) upper shoulders, chest & upper arms
Unify the smooth bright specular patch on King 1's right shoulder & upper arm under the collar rim
with the satin-burnished face and hammered lotus crown:
1. Subtle hammered-gold micro-grain across shoulders, upper chest & upper arms (y_norm 0.48..0.65, gold skin only).
2. Soft, realistic collar-cast AO & warm bronze overhang shadow right under the beaded collar rim (y_norm 0.58..0.645).
3. Satin-hammered roughness breakup (0.38..0.50) + subtle 3D Laplacian deltoid/armpit/clavicle crevice AO.
Edits only king_left1_albedo.png & king_left1_orm.png (leaves king_left1_normal.png & king_left1.glb untouched).
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

REPO = "/dev/shm/q3-kings"
KDIR = f"{REPO}/public/assets/gallery/bay1"
GLB = f"{KDIR}/king_left1.glb"
MAPS = f"{KDIR}/maps"
MANIFEST = f"{KDIR}/manifest.json"

print("1. Loading king_left1.glb & computing 3D height + Laplacian concavity...")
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

sm2 = lap_smooth(w_pos, 2)
sm5 = lap_smooth(w_pos, 5)
curv2 = np.sum((sm2 - w_pos) * w_nrm, axis=1)
curv5 = np.sum((sm5 - w_pos) * w_nrm, axis=1)

def norm_pos(x, p_hi=96.0):
    p = np.maximum(x, 0.0)
    nz = p[p > 0]
    s = np.percentile(nz, p_hi) if len(nz) > 0 else 1.0
    return np.clip(p / max(s, 1e-6), 0.0, 1.0)

v_concav = (0.50 * norm_pos(curv2, 96.0) + 0.50 * norm_pos(curv5, 96.0))[inv].astype(np.float32)

ymin, ymax = float(pos[:, 1].min()), float(pos[:, 1].max())
y_norm = (pos[:, 1] - ymin) / max(ymax - ymin, 1e-5)

# Shoulders + upper chest + upper arms: y_norm in [0.47, 0.648]
v_sh_lo = np.clip((y_norm - 0.46) / 0.04, 0.0, 1.0)
v_sh_hi = np.clip((0.652 - y_norm) / 0.015, 0.0, 1.0)
v_shoulders = (v_sh_lo * v_sh_hi).astype(np.float32)

# Collar-cast overhang AO band right under the collar rim: peaks at y_norm 0.625..0.645, fades smoothly down to 0.57
v_collar_ao = (np.clip((y_norm - 0.565) / 0.075, 0.0, 1.0) ** 1.4 * v_sh_hi).astype(np.float32)

print("2. Loading king_left1_albedo.png & king_left1_orm.png...")
alb = np.asarray(Image.open(f"{MAPS}/king_left1_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{MAPS}/king_left1_orm.png").convert("RGB"), dtype=np.float32) / 255.0
H, W, _ = alb.shape

S = 1024
uv_px = np.empty_like(uv)
uv_px[:, 0] = np.clip(uv[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv[:, 1], 0.0, 1.0) * (S - 1)
p0, p1, p2 = uv_px[tris[:, 0]], uv_px[tris[:, 1]], uv_px[tris[:, 2]]
pts = np.concatenate([p0, p1, p2, (p0+p1)*0.5, (p1+p2)*0.5, (p2+p0)*0.5, (p0+p1+p2)/3.0], axis=0)
ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)
w_map = np.zeros((S, S), dtype=np.float32)
np.add.at(w_map, (iy, ix), 1.0)

def rasterize(v_arr, sigma=1.2):
    a0, a1, a2 = v_arr[tris[:, 0]], v_arr[tris[:, 1]], v_arr[tris[:, 2]]
    vals = np.concatenate([a0, a1, a2, (a0+a1)*0.5, (a1+a2)*0.5, (a2+a0)*0.5, (a0+a1+a2)/3.0], axis=0)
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
m_sh = rasterize(v_shoulders, sigma=1.2)
m_collar_ao = rasterize(v_collar_ao, sigma=1.4)
crease = np.clip((concav - 0.24) / 0.76, 0.0, 1.0) ** 1.3

# Strictly select gold skin pixels (exclude blue/turquoise/dark collar beads & blue kilt stripes)
R, G, B = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]
is_blue = np.clip((B - R * 0.78) / 0.10, 0.0, 1.0)
is_gold = np.clip((R - 0.42) / 0.12, 0.0, 1.0) * np.clip((R - B - 0.12) / 0.10, 0.0, 1.0) * (1.0 - is_blue)
mask = np.array(
    Image.fromarray((np.clip(m_sh * is_gold, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.8)),
    dtype=np.float32,
) / 255.0
collar_shadow = m_collar_ao * mask
print(f"   Shoulder/upper-arm gold mask coverage: {(mask > 0.5).mean():.4f}")

# Multi-scale hammered-gold micro-grain matching King 1's crown & satin-burnished face
rng = np.random.default_rng(1044)
def value_noise(size_w, size_h, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size_w, size_h), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_broad = value_noise(W, H, 96)
n_med = value_noise(W, H, 288)
n_dimple = value_noise(W, H, 576)
n_fine = value_noise(W, H, 1024)
grain = (n_broad - 0.5) * 0.30 + (n_med - 0.5) * 0.32 + (n_dimple - 0.5) * 0.24 + (n_fine - 0.5) * 0.14

# Albedo: subtle antique hammered-gold micro-variation + soft warm bronze collar-cast overhang tint
bronze_tint = np.array([0.46, 0.32, 0.15], dtype=np.float32)
alb_mod = alb.copy()
# Gentle tonal taming (-5%) + hammered micro-grain (+/- 6.5%)
alb_mod = np.clip(alb_mod * (0.95 + grain * 0.13)[:, :, None], 0.0, 1.0)
# Soft collar-cast shadow tint right under collar rim + subtle clavicle/deltoid crease patina
sh_blend = np.clip(collar_shadow * 0.34 + crease * mask * 0.28, 0.0, 0.48)
alb_mod = alb_mod * (1.0 - sh_blend[:, :, None]) + bronze_tint[None, None, :] * sh_blend[:, :, None]
alb_new = alb * (1.0 - mask[:, :, None]) + alb_mod * mask[:, :, None]

# ORM:
# - AO: add realistic collar-cast overhang AO (-32% right under collar rim) + deltoid/armpit crevice AO
# - Roughness: raise smooth 0.30 shoulder patch to satin-hammered 0.38..0.52 with multi-scale micro-grain breakup!
# - Metallic: subtle dimple/crevice softening (0.87 -> 0.80..0.85) to unify with face & crown
orm_new = orm.copy()
ao_mod = np.clip(orm[:, :, 0] * (1.0 - collar_shadow * 0.34 - crease * 0.22 + grain * 0.06), 0.28, 0.96)
r_mod = np.clip(orm[:, :, 1] + 0.10 + grain * 0.14 + collar_shadow * 0.08 + crease * 0.08, 0.36, 0.56)
m_mod = np.clip(orm[:, :, 2] - 0.04 - collar_shadow * 0.05 - crease * 0.06 + grain * 0.04, 0.74, 0.88)

orm_new[:, :, 0] = orm[:, :, 0] * (1.0 - mask) + ao_mod * mask
orm_new[:, :, 1] = orm[:, :, 1] * (1.0 - mask) + r_mod * mask
orm_new[:, :, 2] = orm[:, :, 2] * (1.0 - mask) + m_mod * mask

print("3. Saving king_left1_albedo.png & king_left1_orm.png and updating manifest.json...")
def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

orig_sizes = {fn: os.path.getsize(f"{MAPS}/{fn}") for fn in ["king_left1_albedo.png", "king_left1_orm.png"]}
save_rgb(alb_new, f"{MAPS}/king_left1_albedo.png")
save_rgb(orm_new, f"{MAPS}/king_left1_orm.png")

with open(MANIFEST, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

for fname in ["king_left1_albedo.png", "king_left1_orm.png"]:
    fpath = f"{MAPS}/{fname}"
    sz = os.path.getsize(fpath)
    dig = sha256_file(fpath)
    print(f"   {fname}: {orig_sizes[fname]:,} B -> {sz:,} B ({sz - orig_sizes[fname]:+,} B), sha256={dig[:12]}...")
    rel = f"public/assets/gallery/bay1/maps/{fname}"
    for entry in manifest.get("files", []):
        if entry.get("path") == rel or entry.get("file") == fname:
            entry["bytes"] = sz
            entry["sha256"] = dig

with open(MANIFEST, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("Done!")

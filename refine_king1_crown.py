#!/usr/bin/env python3
"""Trial 20: Refine ONLY King 1's lotus crown petals (Y >= 0.078, strictly above
the turquoise bead headband) in king_left1_{albedo,normal,orm}.png to bright
gleaming specular gold matching SR3 08. Leaves turquoise headband, face, collar,
wrap (Trial 19), hands, rods, and feet 100% untouched.
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, gaussian_filter

GLB = "/dev/shm/q3-kings/public/assets/gallery/bay1/king_left1.glb"
ORIG_DIR = "/dev/shm/tmp-q3/king1-t20-orig"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/bay1/maps"
MANIFEST_PATH = "/dev/shm/q3-kings/public/assets/gallery/bay1/manifest.json"

print("1. Loading king_left1.glb and isolating lotus crown petal triangles (Y >= 0.078)...")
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
uv = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
idx = read_acc(prim["indices"]).reshape(-1, 3)

# Strictly select triangles above the turquoise bead headband (Y >= 0.078)
tri_y_min = pos[idx, 1].min(axis=1)
crown_tris = idx[tri_y_min >= 0.078]
print(f"   Crown petal triangles: {len(crown_tris)} (Y range [{pos[crown_tris,1].min():.3f}..{pos[crown_tris,1].max():.3f}])")

print("2. Loading 4096x4096 King 1 PBR maps (post-T19)...")
alb = np.asarray(Image.open(f"{ORIG_DIR}/king_left1_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{ORIG_DIR}/king_left1_orm.png").convert("RGB"), dtype=np.float32) / 255.0
nrm = np.asarray(Image.open(f"{ORIG_DIR}/king_left1_normal.png").convert("RGB"), dtype=np.float32) / 255.0 * 2.0 - 1.0
H, W, _ = alb.shape

print("3. Rasterizing crown petal UV mask + world Y...")
mask = np.zeros((H, W), dtype=bool)
world_y = np.zeros((H, W), dtype=np.float32)

for a, b, c in crown_tris:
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
    inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
    if not inside.any():
        continue
    yy, xx = np.where(inside)
    py = ymin + yy
    px = xmin + xx
    mask[py, px] = True
    world_y[py, px] = w0[yy, xx] * pos[a, 1] + w1[yy, xx] * pos[b, 1] + w2[yy, xx] * pos[c, 1]

# 4-pixel UV bleed dilation to avoid mip seam halos
cur_mask = mask.copy()
for _ in range(4):
    dil = binary_dilation(cur_mask)
    ring = dil & (~cur_mask)
    if not ring.any():
        break
    ry, rx = np.where(ring)
    acc = np.zeros(len(ry), dtype=np.float32)
    cnt = np.zeros(len(ry), dtype=np.float32)
    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        ny = np.clip(ry + dy, 0, H - 1)
        nx = np.clip(rx + dx, 0, W - 1)
        v = cur_mask[ny, nx]
        acc[v] += world_y[ny[v], nx[v]]
        cnt[v] += 1.0
    ok = cnt > 0
    world_y[ry[ok], rx[ok]] = acc[ok] / cnt[ok]
    cur_mask[ry[ok], rx[ok]] = True

ys, xs = np.where(cur_mask)
wy = world_y[ys, xs]
print(f"   Crown petal pixels (incl. bleed): {len(ys)} ({len(ys)/(H*W)*100:.2f}% of atlas)")

print("4. Upgrading lotus crown petals to bright gleaming specular gold (SR3 08)...")
# Extract existing sculpted crevice/ridge detail from original AO and luminance
orig_ao = orm[ys, xs, 0]
orig_rgh = orm[ys, xs, 1]
orig_lum = 0.299 * alb[ys, xs, 0] + 0.587 * alb[ys, xs, 1] + 0.114 * alb[ys, xs, 2]

# Normalize local relief detail [0 = deep sculpted seam/recess, 1 = proud petal face]
p10, p90 = np.percentile(orig_ao, [10, 90])
relief = np.clip((orig_ao - p10) / max(p90 - p10, 0.08), 0.0, 1.0)
lum_p10, lum_p90 = np.percentile(orig_lum, [10, 90])
lum_rel = np.clip((orig_lum - lum_p10) / max(lum_p90 - lum_p10, 0.08), 0.0, 1.0)
detail = np.clip(0.65 * relief + 0.35 * lum_rel, 0.0, 1.0)

# Gentle height brightness lift toward upper petal tips (Y=0.08 -> 0.70) matching SR3 08
height_t = np.clip((wy - 0.08) / 0.62, 0.0, 1.0)
tip_boost = 0.94 + 0.08 * height_t

# Bright gleaming royal gold albedo (warm bright specular gold on proud petals, burnished gold in sculpted seams)
gold_gleam = np.array([0.965, 0.805, 0.435], dtype=np.float32)
gold_seam  = np.array([0.660, 0.475, 0.195], dtype=np.float32)
new_alb = (
    gold_seam[None, :] * (1.0 - detail[:, None])
    + gold_gleam[None, :] * detail[:, None]
) * tip_boost[:, None]
alb[ys, xs] = np.clip(new_alb, 0.05, 0.99)

# ORM: bright gleaming polished gold!
# - AO: lifted to 0.92..1.00 on proud petal faces, 0.68..0.82 in deep embossed seams
# - Roughness: mirror-gleaming 0.14..0.21 on proud petal faces, 0.28..0.34 in seams
# - Metalness: pure gleaming gold 0.97..0.99
new_ao = 0.70 + 0.29 * detail
new_rgh = 0.31 - 0.16 * detail - 0.02 * height_t
new_met = 0.95 + 0.04 * detail
orm[ys, xs, 0] = np.clip(new_ao, 0.65, 1.00)
orm[ys, xs, 1] = np.clip(new_rgh, 0.13, 0.36)
orm[ys, xs, 2] = np.clip(new_met, 0.94, 0.99)

# Keep normal map untouched (preserves all existing sculpted lotus ribs & embossed band cleanly, zero extra bytes)

print("5. Saving updated 4096x4096 King 1 maps and updating manifest.json...")
alb_out = np.clip(alb * 255.0 + 0.5, 0, 255).astype(np.uint8)
orm_out = np.clip(orm * 255.0 + 0.5, 0, 255).astype(np.uint8)

paths = {
    "maps/king_left1_albedo.png": (f"{OUT_DIR}/king_left1_albedo.png", alb_out),
    "maps/king_left1_orm.png": (f"{OUT_DIR}/king_left1_orm.png", orm_out),
}
for rel, (fullp, arr) in paths.items():
    Image.fromarray(arr, mode="RGB").save(fullp, format="PNG", optimize=True)
    old_sz = os.path.getsize(f"{ORIG_DIR}/{os.path.basename(fullp)}")
    new_sz = os.path.getsize(fullp)
    print(f"   {rel}: {W}x{H}, {old_sz:,} B -> {new_sz:,} B ({new_sz - old_sz:+,} B)")

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def update_entry(obj):
    if isinstance(obj, dict):
        p = obj.get("path", "")
        for rel, (fullp, _) in paths.items():
            if p.endswith(rel):
                data = open(fullp, "rb").read()
                obj["bytes"] = len(data)
                obj["sha256"] = hashlib.sha256(data).hexdigest()
                break
        for v in obj.values():
            update_entry(v)
    elif isinstance(obj, list):
        for v in obj:
            update_entry(v)

update_entry(manifest)
with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("DONE! Crown petal stats:")
print(f"   Albedo mean RGB: {alb[ys, xs].mean(0).round(3)}")
print(f"   ORM mean (AO,R,M): {orm[ys, xs].mean(0).round(3)}")

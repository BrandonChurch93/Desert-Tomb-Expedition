#!/usr/bin/env python3
"""Trial 41 (Re-Judge 125 Gap 3): King 1 (bay1 / left_1) plinth foot contact sand granules.
1. Adds ~95 natural 3D desert sand granules & tiny wind-drifted limestone-sand grains
   (3 mm - 13 mm, ~760 tris, ~30 KB) resting cleanly on the plinth top (y = -2.8000)
   around King 1's toes, inter-toe gaps, outer foot edges, inner arch, and heels inside
   public/assets/gallery/bay1/king_left1.glb (zero extra draw calls, TEXCOORD_1 copied
   from nearest sole vertex for exact baked torchlight).
2. Paints the unused 128x128 UV0 patch u=[0.4531,0.5156], v=[0.0469,0.1094] in
   king_left1_albedo.png & king_left1_orm.png with granular matte desert limestone-sand
   (roughness 0.90-0.96, metallic 0.02), and adds crisp sole-to-plinth contact grounding
   shadow & settled pale sand dust along King 1's toes, sole rim, and inter-toe crevices.
Leaves king_left1_normal.png untouched to conserve /dev/shm headroom.
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

REPO = "/dev/shm/q3-kings"
BDIR = f"{REPO}/public/assets/gallery/bay1"
MDIR = f"{BDIR}/maps"
GLB = f"{BDIR}/king_left1.glb"
MANIFEST = f"{BDIR}/manifest.json"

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
    return arr.reshape(-1, ncomp).copy() if ncomp > 1 else arr.copy()

prim = gltf["meshes"][0]["primitives"][0]
pos = read_acc(prim["attributes"]["POSITION"]).astype(np.float32)
nrm = read_acc(prim["attributes"]["NORMAL"]).astype(np.float32)
uv0 = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
uv1 = read_acc(prim["attributes"]["TEXCOORD_1"]).astype(np.float32)
tris = read_acc(prim["indices"]).astype(np.uint32).reshape(-1, 3)

ymin = float(pos[:, 1].min())  # -2.8000 (plinth top)
sole_mask = pos[:, 1] <= ymin + 0.020
sole_pos = pos[sole_mask]
sole_uv1 = uv1[sole_mask]
sole_xz = sole_pos[:, [0, 2]]

# 2. Generate natural 3D sand granules & drifted micro-clumps around King 1's foot perimeter
print("2. Generating 3D plinth-contact sand granules & drifted fillets...")
rng = np.random.default_rng(1041)

# Base octahedron-like pebble/granule geometry (6 verts, 8 tris, flattened bottom)
oct_v = np.array([
    [ 0.0,  1.0,  0.0],
    [ 1.0,  0.15, 0.0],
    [ 0.0,  0.15, 1.0],
    [-1.0,  0.15, 0.0],
    [ 0.0,  0.15,-1.0],
    [ 0.0,  0.0,  0.0],
], dtype=np.float32)
oct_t = np.array([
    [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
    [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1],
], dtype=np.uint32)

# Find outer foot perimeter samples in XZ (distance to nearest sole vertex in [0.002, 0.042] m)
xmin, xmax = float(sole_xz[:, 0].min()), float(sole_xz[:, 0].max())
zmin, zmax = float(sole_xz[:, 1].min()), float(sole_xz[:, 1].max())
cx_foot = 0.5 * (xmin + xmax)
cz_foot = 0.5 * (zmin + zmax)

cand_x = rng.uniform(xmin - 0.06, xmax + 0.08, 6000)
cand_z = rng.uniform(zmin - 0.06, zmax + 0.06, 6000)
cands = np.stack([cand_x, cand_z], axis=-1)

# Compute distance from each candidate to nearest sole vertex
diff = cands[:, None, :] - sole_xz[None, :, :]
dists = np.sqrt(np.sum(diff * diff, axis=-1))
min_idx = np.argmin(dists, axis=1)
min_d = dists[np.arange(len(cands)), min_idx]

# Keep candidates right around the foot contact perimeter (0.002 m .. 0.055 m from sole),
# denser near toes (larger x = front of feet facing the gallery aisle) and sides
valid = (min_d >= 0.001) & (min_d <= 0.058)
# Weight closer to feet and front toes
prob = np.where(valid, np.exp(-min_d / 0.022) * np.where(cand_x > cx_foot, 1.4, 0.85), 0.0)
prob_sum = prob.sum()
prob /= prob_sum

N_GRANULES = 95
chosen = rng.choice(len(cands), size=N_GRANULES, replace=False, p=prob)

# Also add 18 slightly flatter, broader micro-sand-drift mounds (22-45 mm wide, 4-10 mm tall)
# hugging right against the toe tips, inter-toe gaps, and sides of the feet
valid_drift = (min_d >= 0.0005) & (min_d <= 0.024)
prob_d = np.where(valid_drift, np.where(cand_x > cx_foot - 0.05, 1.5, 0.7), 0.0)
prob_d /= prob_d.sum()
chosen_drifts = rng.choice(len(cands), size=22, replace=False, p=prob_d)

add_pos, add_nrm, add_uv0, add_uv1, add_tris = [], [], [], [], []
v_cursor = len(pos)

def append_grain(gx, gz, rx, ry, rz, yaw, nearest_sole_idx, uv_patch_u, uv_patch_v):
    global v_cursor
    cy, sy = np.cos(yaw), np.sin(yaw)
    rot = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], dtype=np.float32)
    # Slight organic asymmetry per vertex
    jitter = rng.uniform(0.82, 1.18, size=(len(oct_v), 3)).astype(np.float32)
    jitter[5] = [1.0, 1.0, 1.0]
    lv = oct_v * np.array([rx, ry, rz], dtype=np.float32) * jitter
    lv = lv @ rot.T
    # Seat cleanly on plinth top y = ymin (slightly sunk by 0.5 mm so zero floating gap)
    lv[:, 0] += gx
    lv[:, 1] += ymin - 0.0005
    lv[:, 2] += gz
    # Smooth outward vertex normals
    ln = oct_v.copy()
    ln[5] = [0.0, -1.0, 0.0]
    ln = ln @ rot.T
    ln /= np.maximum(np.linalg.norm(ln, axis=1, keepdims=True), 1e-6)
    # UV0 inside the free 128x128 sand patch u=[0.460, 0.508], v=[0.054, 0.102]
    du = rng.uniform(0.463, 0.503)
    dv = rng.uniform(0.057, 0.097)
    u0 = np.stack([
        np.clip(du + oct_v[:, 0] * 0.006, 0.458, 0.510),
        np.clip(dv + oct_v[:, 2] * 0.006, 0.052, 0.104),
    ], axis=-1).astype(np.float32)
    # UV1 copied from nearest sole vertex for exact baked torchlight
    u1 = np.repeat(sole_uv1[nearest_sole_idx : nearest_sole_idx + 1], len(oct_v), axis=0).astype(np.float32)

    add_pos.append(lv)
    add_nrm.append(ln.astype(np.float32))
    add_uv0.append(u0)
    add_uv1.append(u1)
    add_tris.append(oct_t + v_cursor)
    v_cursor += len(oct_v)

for idx in chosen:
    gx, gz = float(cands[idx, 0]), float(cands[idx, 1])
    # Mix of fine granules (4-8 mm) and occasional larger limestone-sand grains (9-15 mm)
    if rng.random() < 0.72:
        r = float(rng.uniform(0.0045, 0.0090))
    else:
        r = float(rng.uniform(0.0095, 0.0155))
    rx = r * float(rng.uniform(0.85, 1.30))
    rz = r * float(rng.uniform(0.85, 1.30))
    ry = r * float(rng.uniform(0.42, 0.72))
    append_grain(gx, gz, rx, ry, rz, float(rng.uniform(0, 2 * np.pi)), int(min_idx[idx]), 0.48, 0.08)

for idx in chosen_drifts:
    gx, gz = float(cands[idx, 0]), float(cands[idx, 1])
    rx = float(rng.uniform(0.018, 0.036))
    rz = float(rng.uniform(0.016, 0.032))
    ry = float(rng.uniform(0.005, 0.011))
    append_grain(gx, gz, rx, ry, rz, float(rng.uniform(0, 2 * np.pi)), int(min_idx[idx]), 0.48, 0.08)

new_pos = np.concatenate([pos] + add_pos, axis=0).astype(np.float32)
new_nrm = np.concatenate([nrm] + add_nrm, axis=0).astype(np.float32)
new_uv0 = np.concatenate([uv0] + add_uv0, axis=0).astype(np.float32)
new_uv1 = np.concatenate([uv1] + add_uv1, axis=0).astype(np.float32)
new_tris = np.concatenate([tris] + add_tris, axis=0).astype(np.uint32).reshape(-1)

print(f"   Mesh verts: {len(pos)} -> {len(new_pos)} (+{len(new_pos)-len(pos)}), tris: {len(tris)} -> {len(new_tris)//3} (+{len(new_tris)//3 - len(tris)})")

# Rebuild clean single-buffer GLB
chunks = []
def add_buf(arr):
    b = arr.tobytes()
    off = sum(len(c) for c in chunks)
    pad = (4 - (len(b) % 4)) % 4
    chunks.append(b + b"\x00" * pad)
    return off, len(b)

pos_off, pos_len = add_buf(new_pos)
nrm_off, nrm_len = add_buf(new_nrm)
uv0_off, uv0_len = add_buf(new_uv0)
uv1_off, uv1_len = add_buf(new_uv1)
idx_off, idx_len = add_buf(new_tris)
new_bin = b"".join(chunks)

new_gltf = {
    "asset": gltf.get("asset", {"version": "2.0"}),
    "scene": gltf.get("scene", 0),
    "scenes": gltf.get("scenes", [{"nodes": [0]}]),
    "nodes": gltf["nodes"],
    "meshes": [
        {
            "name": gltf["meshes"][0].get("name", "king_left1"),
            "primitives": [
                {
                    "attributes": {
                        "POSITION": 0,
                        "NORMAL": 1,
                        "TEXCOORD_0": 2,
                        "TEXCOORD_1": 3,
                    },
                    "indices": 4,
                    "mode": 4,
                }
            ],
        }
    ],
    "buffers": [{"byteLength": len(new_bin)}],
    "bufferViews": [
        {"buffer": 0, "byteOffset": pos_off, "byteLength": pos_len, "target": 34962},
        {"buffer": 0, "byteOffset": nrm_off, "byteLength": nrm_len, "target": 34962},
        {"buffer": 0, "byteOffset": uv0_off, "byteLength": uv0_len, "target": 34962},
        {"buffer": 0, "byteOffset": uv1_off, "byteLength": uv1_len, "target": 34962},
        {"buffer": 0, "byteOffset": idx_off, "byteLength": idx_len, "target": 34963},
    ],
    "accessors": [
        {
            "bufferView": 0, "componentType": 5126, "count": len(new_pos), "type": "VEC3",
            "min": [float(x) for x in new_pos.min(axis=0)],
            "max": [float(x) for x in new_pos.max(axis=0)],
        },
        {"bufferView": 1, "componentType": 5126, "count": len(new_nrm), "type": "VEC3"},
        {"bufferView": 2, "componentType": 5126, "count": len(new_uv0), "type": "VEC2"},
        {"bufferView": 3, "componentType": 5126, "count": len(new_uv1), "type": "VEC2"},
        {"bufferView": 4, "componentType": 5125, "count": len(new_tris), "type": "SCALAR"},
    ],
}

jbytes = json.dumps(new_gltf, separators=(",", ":")).encode("utf-8")
jpad = (4 - (len(jbytes) % 4)) % 4
jbytes += b" " * jpad
bpad = (4 - (len(new_bin) % 4)) % 4
new_bin_padded = new_bin + b"\x00" * bpad

total_len = 12 + 8 + len(jbytes) + 8 + len(new_bin_padded)
glb_out = (
    struct.pack("<III", 0x46546C67, 2, total_len)
    + struct.pack("<II", len(jbytes), 0x4E4F534A) + jbytes
    + struct.pack("<II", len(new_bin_padded), 0x004E4942) + new_bin_padded
)
orig_glb_sz = os.path.getsize(GLB)
with open(GLB, "wb") as f:
    f.write(glb_out)
print(f"   Saved king_left1.glb: {orig_glb_sz:,} B -> {len(glb_out):,} B ({len(glb_out)-orig_glb_sz:+,} B)")

# 3. Paint the unused 128x128 sand patch + crisp foot-contact sand dust & shadow in albedo & ORM
print("3. Updating king_left1_albedo.png & king_left1_orm.png (leaving king_left1_normal.png untouched)...")
alb = np.asarray(Image.open(f"{MDIR}/king_left1_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{MDIR}/king_left1_orm.png").convert("RGB"), dtype=np.float32) / 255.0
H, W, _ = alb.shape

# Fill the free UV patch u=[0.4531, 0.5156], v=[0.0469, 0.1094] with warm granular desert limestone-sand
x0, x1 = int(0.4531 * W), int(0.5156 * W)
y0, y1 = int(0.0469 * H), int(0.1094 * H)
ph, pw = y1 - y0, x1 - x0
gn = rng.random((ph, pw), dtype=np.float32)
gn_med = np.array(
    Image.fromarray((rng.random((32, 32)) * 255).astype(np.uint8)).resize((pw, ph), Image.Resampling.BICUBIC),
    dtype=np.float32,
) / 255.0
sand_patch = np.zeros((ph, pw, 3), dtype=np.float32)
# Warm sunlit limestone-sand color matching the gallery plinth & floor sand
sand_base = np.array([0.74, 0.60, 0.40], dtype=np.float32)
sand_var = (gn_med - 0.5) * 0.22 + (gn - 0.5) * 0.14
sand_patch = np.clip(sand_base[None, None, :] * (1.0 + sand_var[:, :, None]), 0.0, 1.0)
alb[y0:y1, x0:x1] = sand_patch
orm[y0:y1, x0:x1, 0] = np.clip(0.84 + (gn_med - 0.5) * 0.20, 0.68, 0.96)  # AO
orm[y0:y1, x0:x1, 1] = np.clip(0.92 + (gn - 0.5) * 0.08, 0.86, 0.98)      # Roughness (matte sand)
orm[y0:y1, x0:x1, 2] = 0.02                                               # Metallic (dielectric sand)

# Also add crisp sole-to-plinth contact grounding shadow + pale sand dust rim on the actual foot UV island
h_above = pos[:, 1] - ymin
v_foot = np.clip((0.12 - h_above) / 0.04, 0.0, 1.0).astype(np.float32)
v_contact = np.clip((0.016 - h_above) / 0.014, 0.0, 1.0).astype(np.float32)
v_rim = np.clip((0.042 - h_above) / 0.028, 0.0, 1.0).astype(np.float32)

S = 1024
uv_px = np.empty_like(uv0)
uv_px[:, 0] = np.clip(uv0[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv0[:, 1], 0.0, 1.0) * (S - 1)
p0, p1, p2 = uv_px[tris[:, 0]], uv_px[tris[:, 1]], uv_px[tris[:, 2]]
pts = np.concatenate([p0, p1, p2, (p0 + p1) * 0.5, (p1 + p2) * 0.5, (p2 + p0) * 0.5, (p0 + p1 + p2) / 3.0], axis=0)
ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)
w_map = np.zeros((S, S), dtype=np.float32)
np.add.at(w_map, (iy, ix), 1.0)

def rasterize(v_arr, sigma=1.1):
    a0, a1, a2 = v_arr[tris[:, 0]], v_arr[tris[:, 1]], v_arr[tris[:, 2]]
    vals = np.concatenate([a0, a1, a2, (a0 + a1) * 0.5, (a1 + a2) * 0.5, (a2 + a0) * 0.5, (a0 + a1 + a2) / 3.0], axis=0)
    m = np.zeros((S, S), dtype=np.float32)
    np.add.at(m, (iy, ix), vals)
    valid = w_map > 0
    m_avg = np.where(valid, m / np.maximum(w_map, 1e-6), 0.0)
    bm = np.array(Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    bw = np.array(Image.fromarray((valid.astype(np.uint8) * 255)).filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.6)).resize((W, H), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

foot_m = rasterize(v_foot, 1.1)
contact_m = rasterize(v_contact, 0.9) * foot_m
rim_m = rasterize(v_rim, 1.0) * foot_m

# Dust & grounding contact on King 1's actual feet
sand_dust = np.array([0.74, 0.60, 0.40], dtype=np.float32)
n_dust = np.array(
    Image.fromarray((rng.random((256, 256)) * 255).astype(np.uint8)).resize((W, H), Image.Resampling.BICUBIC),
    dtype=np.float32,
) / 255.0
dust_cov = np.clip(rim_m * (0.35 + 0.35 * n_dust), 0.0, 0.65)
alb = alb * (1.0 - dust_cov[:, :, None]) + sand_dust[None, None, :] * dust_cov[:, :, None]
alb = np.clip(alb * (1.0 - contact_m[:, :, None] * 0.42), 0.0, 1.0)

orm[:, :, 0] = np.clip(orm[:, :, 0] * (1.0 - contact_m * 0.55), 0.14, 1.0)
orm[:, :, 1] = orm[:, :, 1] * (1.0 - dust_cov) + 0.92 * dust_cov
orm[:, :, 2] = orm[:, :, 2] * (1.0 - dust_cov) + 0.06 * dust_cov

# Re-assert the clean sand patch so nothing bled into it
alb[y0:y1, x0:x1] = sand_patch
orm[y0:y1, x0:x1, 0] = np.clip(0.84 + (gn_med - 0.5) * 0.20, 0.68, 0.96)
orm[y0:y1, x0:x1, 1] = np.clip(0.92 + (gn - 0.5) * 0.08, 0.86, 0.98)
orm[y0:y1, x0:x1, 2] = 0.02

def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

orig_alb = os.path.getsize(f"{MDIR}/king_left1_albedo.png")
orig_orm = os.path.getsize(f"{MDIR}/king_left1_orm.png")
save_rgb(alb, f"{MDIR}/king_left1_albedo.png")
save_rgb(orm, f"{MDIR}/king_left1_orm.png")

with open(MANIFEST, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

for rel, fpath, orig in [
    ("public/assets/gallery/bay1/king_left1.glb", GLB, orig_glb_sz),
    ("public/assets/gallery/bay1/maps/king_left1_albedo.png", f"{MDIR}/king_left1_albedo.png", orig_alb),
    ("public/assets/gallery/bay1/maps/king_left1_orm.png", f"{MDIR}/king_left1_orm.png", orig_orm),
]:
    sz = os.path.getsize(fpath)
    dig = sha256_file(fpath)
    print(f"   {os.path.basename(fpath)}: {orig:,} B -> {sz:,} B ({sz - orig:+,} B), sha256={dig[:12]}...")
    for entry in manifest.get("files", []):
        if entry.get("path") == rel:
            entry["bytes"] = sz
            entry["sha256"] = dig

with open(MANIFEST, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("Done!")

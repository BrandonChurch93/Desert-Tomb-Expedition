#!/usr/bin/env python3
"""Trial 43: King 6 (left_2, Architect King with ziggurat tower crown & zigzag inlay robe)
Surgical polish preserving Trial 40's bay-2 torch flank breakup while fixing 4 close-view gaps vs SR1 Anchor Kings 5 to 8:
1. Lift crushed near-black face & beard shadows (y_norm 0.72..0.86) into crisp carved champagne-gold (matching King 1 gold hue).
2. Brighten stepped ziggurat tower crown (y_norm > 0.875) to pale carved desert limestone (matte dielectric stone).
3. Restore vivid turquoise & royal lapis-lazuli stone zigzag inlays on the front robe panel (dielectric stone, crisp contrast).
4. Harmonize torso/robe gold slightly cooler & cleaner toward King 1's royal antique gold (~[0.72, 0.56, 0.29]) while keeping
   Trial 40's grounded AO & hammered satin roughness breakup on flanks so gallery.look has zero flat orange specular band.
Edits only king6_albedo.png & king6_orm.png (leaves king6_normal.png 7.0 MB untouched).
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

print("1. Loading king6.glb & computing height/normal masks...")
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

ymin, ymax = float(pos[:, 1].min()), float(pos[:, 1].max())
y_norm = (pos[:, 1] - ymin) / max(ymax - ymin, 1e-5)
v_tower = np.clip((y_norm - 0.875) / 0.025, 0.0, 1.0).astype(np.float32)
v_head = (np.clip((y_norm - 0.71) / 0.035, 0.0, 1.0) * (1.0 - v_tower)).astype(np.float32)
v_body = np.clip((0.74 - y_norm) / 0.035, 0.0, 1.0).astype(np.float32)
# Detect front-facing (+Z) vs side-flank (|X|) so side flank facing bay-2 torch stays deeper antique hammered bronze-gold!
v_side = np.clip((np.abs(nrm_v[:, 0]) - 0.45) / 0.40, 0.0, 1.0).astype(np.float32)

print("2. Loading HEAD king6_albedo.png & king6_orm.png...")
alb = np.asarray(Image.open(f"{KDIR}/king6_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{KDIR}/king6_orm.png").convert("RGB"), dtype=np.float32) / 255.0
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

m_tower = rasterize(v_tower, sigma=1.3)
m_head = rasterize(v_head, sigma=1.3)
m_body = rasterize(v_body, sigma=1.3)
m_side = rasterize(v_side, sigma=1.6)

R, G, B = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]

# 1. Identify blue/turquoise zigzag inlays
is_inlay = np.clip((B - R * 0.72) / 0.10, 0.0, 1.0) * np.clip((np.maximum(G, B) - 0.13) / 0.10, 0.0, 1.0)
is_inlay = np.array(
    Image.fromarray((np.clip(is_inlay, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.6)),
    dtype=np.float32,
) / 255.0
is_turq = np.clip((G - B * 0.62) / 0.18, 0.0, 1.0)

# 2. Identify stepped limestone ziggurat tower crown
is_stone_tower = m_tower * np.clip((0.65 - orm[:, :, 2]) / 0.25, 0.0, 1.0)

# 3. Gold mask (everything else)
gold_mask = np.clip((1.0 - is_inlay) * (1.0 - is_stone_tower), 0.0, 1.0)

alb_new = alb.copy()
orm_new = orm.copy()

# A. Head / face / beard: lift crushed charred darks & warm-cool balance toward King 1 champagne-gold [0.75, 0.58, 0.31]
lum = 0.299 * R + 0.587 * G + 0.114 * B
champagne_gold = np.array([0.78, 0.61, 0.33], dtype=np.float32)
# Lift dark beard/eye shadow floor gently (from 0.05..0.25 -> 0.34..0.55) while preserving sculptural micro-contrast
head_lum = np.clip(0.36 + 0.72 * (np.clip(lum / 0.52, 0.0, 1.35) ** 0.75), 0.32, 1.08)
alb_head_gold = np.clip(champagne_gold[None, None, :] * head_lum[:, :, None], 0.0, 1.0)
h_blend = m_head * gold_mask * 0.85
alb_new = alb_new * (1.0 - h_blend[:, :, None]) + alb_head_gold * h_blend[:, :, None]

# B. Body / front torso & robe: gentle champagne-gold lift on FRONT (m_side=0), preserve Trial 40 antique bronze on SIDE flanks (m_side=1)!
front_factor = (1.0 - 0.65 * m_side) * m_body * gold_mask
# Cool/brighten muddy reddish-brown gold slightly toward King 1's royal champagne-gold without washing out hammered patina
body_target = np.stack([
    np.clip(R * 1.18 + 0.04, 0.0, 0.90),
    np.clip(G * 1.24 + 0.04, 0.0, 0.76),
    np.clip(B * 1.30 + 0.03, 0.0, 0.44),
], axis=-1)
alb_new = alb_new * (1.0 - front_factor[:, :, None] * 0.80) + body_target * (front_factor[:, :, None] * 0.80)

# C. Pale carved desert limestone ziggurat tower crown
limestone = np.array([0.80, 0.72, 0.56], dtype=np.float32)
stone_lum = np.clip(0.62 + 0.48 * (lum / 0.48), 0.50, 1.06)
alb_stone = np.clip(limestone[None, None, :] * stone_lum[:, :, None], 0.0, 1.0)
alb_new = alb_new * (1.0 - is_stone_tower[:, :, None]) + alb_stone * is_stone_tower[:, :, None]

# D. Vivid turquoise & royal lapis-lazuli zigzag stone inlays
turq_col = np.array([0.14, 0.74, 0.82], dtype=np.float32)
lapis_col = np.array([0.10, 0.28, 0.80], dtype=np.float32)
inlay_base = lapis_col[None, None, :] * (1.0 - is_turq[:, :, None]) + turq_col[None, None, :] * is_turq[:, :, None]
alb_inlay = np.clip(inlay_base * (0.76 + 0.28 * np.clip(np.maximum(G, B) / 0.42, 0.0, 1.2))[:, :, None], 0.0, 1.0)
alb_new = alb_new * (1.0 - is_inlay[:, :, None]) + alb_inlay * is_inlay[:, :, None]

# ORM updates:
# - Head/face/beard: lift AO floor so beard/eyes aren't charred black (0.68..0.94), crisp metallic satin (R ~0.32..0.44, M ~0.85)
ao_head = np.clip(0.66 + 0.30 * orm[:, :, 0], 0.64, 0.96)
r_head = np.clip(orm[:, :, 1] * 0.85, 0.28, 0.44)
m_head_val = np.clip(orm[:, :, 2] * 0.92, 0.78, 0.88)
orm_new[:, :, 0] = orm_new[:, :, 0] * (1.0 - h_blend) + ao_head * h_blend
orm_new[:, :, 1] = orm_new[:, :, 1] * (1.0 - h_blend) + r_head * h_blend
orm_new[:, :, 2] = orm_new[:, :, 2] * (1.0 - h_blend) + m_head_val * h_blend

# - Front body: lift crushed AO gently (from ~0.48 -> ~0.66) while keeping Trial 40's hammered roughness breakup & side-flank grounding!
ao_body = np.clip(orm[:, :, 0] * 1.18 + 0.12, 0.46, 0.92)
r_body = np.clip(orm[:, :, 1] * 0.92, 0.34, 0.68)
orm_new[:, :, 0] = orm_new[:, :, 0] * (1.0 - front_factor * 0.75) + ao_body * (front_factor * 0.75)
orm_new[:, :, 1] = orm_new[:, :, 1] * (1.0 - front_factor * 0.50) + r_body * (front_factor * 0.50)

# - Limestone tower crown: matte dielectric stone
orm_new[:, :, 0] = orm_new[:, :, 0] * (1.0 - is_stone_tower) + np.clip(orm[:, :, 0] * 0.4 + 0.54, 0.66, 0.95) * is_stone_tower
orm_new[:, :, 1] = orm_new[:, :, 1] * (1.0 - is_stone_tower) + 0.74 * is_stone_tower
orm_new[:, :, 2] = orm_new[:, :, 2] * (1.0 - is_stone_tower) + 0.05 * is_stone_tower

# - Turquoise & lapis zigzag inlays: semi-polished dielectric stone
orm_new[:, :, 0] = orm_new[:, :, 0] * (1.0 - is_inlay) + 0.88 * is_inlay
orm_new[:, :, 1] = orm_new[:, :, 1] * (1.0 - is_inlay) + 0.36 * is_inlay
orm_new[:, :, 2] = orm_new[:, :, 2] * (1.0 - is_inlay) + 0.08 * is_inlay

print("3. Saving king6_albedo.png & king6_orm.png and updating manifest.json...")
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

print(f"   New albedo mean RGB: {alb_new.mean(axis=(0,1)).round(3)}")
print(f"   New ORM AO/R/M p50:  {np.percentile(orm_new, 50, axis=(0,1)).round(3)}")
print("Done!")

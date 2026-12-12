#!/usr/bin/env python3
"""Trial 46 (Re-Judge 132 Gap 3): Foreground right King 7 (right_1, Twin-Daggers Scorpion-Crown King)
Give the lower patterned fish-scale skirt sculpted dimensionality near the plinth:
1. Subtle vertical fabric-drape fold shading (multi-harmonic cylindrical drape pleats strengthening toward the lower skirt
   y_norm 0.08..0.52) modulating albedo, AO valley depth, and satin crest roughness.
2. Crisp woven antique-gold hem trim border & specular glint near the hem (y_norm 0.082..0.118, right above the gold foot base)
   plus enhanced metallic gold-rim glint on existing gold scale rings & vertical sash in the lower skirt.
3. Subtle warm gold base pedestal burnish & plinth-contact hem grounding shadow at y_norm 0.075..0.088.
Edits only king7_albedo.png & king7_orm.png (leaves king7_normal.png 4.7 MB & king7.glb 4.2 MB untouched).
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

print("1. Loading king7.glb & computing vertical skirt drape harmonics + hem band...")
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

all_pos, all_uv, all_tris = [], [], []
v_off = 0
for mesh in gltf["meshes"]:
    for prim in mesh["primitives"]:
        p = read_acc(prim["attributes"]["POSITION"]).astype(np.float32)
        u = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
        t = read_acc(prim["indices"]).astype(np.int32).reshape(-1, 3) + v_off
        all_pos.append(p)
        all_uv.append(u)
        all_tris.append(t)
        v_off += len(p)

pos = np.concatenate(all_pos, axis=0)
uv = np.concatenate(all_uv, axis=0)
tris = np.concatenate(all_tris, axis=0)

ymin, ymax = float(pos[:, 1].min()), float(pos[:, 1].max())
y_norm = (pos[:, 1] - ymin) / max(ymax - ymin, 1e-5)

cx = float(pos[:, 0].mean())
cz = float(pos[:, 2].mean())
theta = np.arctan2(pos[:, 0] - cx, pos[:, 2] - cz)

# Multi-harmonic vertical fabric-drape fold field in [0, 1] (0.5 = neutral, >0.5 = sunlit fold crest, <0.5 = valley)
drape_raw = (
    0.45 * np.cos(6.0 * theta + 0.35 + 1.8 * y_norm)
    + 0.35 * np.cos(10.0 * theta - 0.80 - 1.2 * y_norm)
    + 0.20 * np.cos(15.0 * theta + 1.15)
)
v_drape = np.clip(0.5 + 0.45 * drape_raw, 0.0, 1.0).astype(np.float32)

# Skirt mask: y_norm in [0.082, 0.56], strongest near lower skirt [0.085, 0.38]
v_skirt_lo = np.clip((y_norm - 0.078) / 0.012, 0.0, 1.0)
v_skirt_hi = np.clip((0.58 - y_norm) / 0.06, 0.0, 1.0)
# Lower-skirt emphasis (strongest near hem & lower third)
v_lower_bias = np.clip(0.45 + 0.55 * np.clip((0.40 - y_norm) / 0.28, 0.0, 1.0), 0.45, 1.0)
v_skirt = (v_skirt_lo * v_skirt_hi * v_lower_bias).astype(np.float32)

# Woven gold hem trim border right above the gold foot pedestal: twin gold bands at y_norm [0.084, 0.114]
v_hem_band = (
    np.clip((y_norm - 0.084) / 0.004, 0.0, 1.0)
    * np.clip((0.114 - y_norm) / 0.004, 0.0, 1.0)
).astype(np.float32)
# Fine woven gold piping stripe at top & bottom of hem band
v_hem_pipe = (
    np.exp(-((y_norm - 0.089) / 0.0032) ** 2)
    + np.exp(-((y_norm - 0.109) / 0.0032) ** 2)
)
v_hem_pipe = np.clip(v_hem_pipe, 0.0, 1.0).astype(np.float32)

# Soft under-hem overhang shadow at the top of the gold foot pedestal (y_norm 0.070..0.084)
v_hem_shadow = np.exp(-((y_norm - 0.079) / 0.0065) ** 2).astype(np.float32)

print("2. Loading king7_albedo.png & king7_orm.png...")
alb = np.asarray(Image.open(f"{KDIR}/king7_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{KDIR}/king7_orm.png").convert("RGB"), dtype=np.float32) / 255.0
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

drape = rasterize(v_drape, sigma=1.4)
m_skirt = rasterize(v_skirt, sigma=1.3)
m_hem_band = rasterize(v_hem_band, sigma=0.9)
m_hem_pipe = rasterize(v_hem_pipe, sigma=0.8)
m_hem_shadow = rasterize(v_hem_shadow, sigma=1.0)

# Centered drape signal in [-1, +1]
drape_c = (drape - 0.5) * 2.0
fold_crest = np.clip(drape_c, 0.0, 1.0)
fold_valley = np.clip(-drape_c, 0.0, 1.0)

R, G, B = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]
# Existing gold thread / gold scale outlines & center vertical gold sash on the skirt
is_gold_trim = np.clip((R - 0.24) / 0.16, 0.0, 1.0) * np.clip((R - B - 0.10) / 0.10, 0.0, 1.0)

alb_new = alb.copy()
orm_new = orm.copy()

# 1. Vertical fabric-drape shading across lower patterned skirt:
# Lift fold crests slightly (+24%) & deepen fold valleys (-28%) for unmistakable sculpted vertical pleats!
drape_mul = 1.0 + m_skirt * (fold_crest * 0.26 - fold_valley * 0.30)
alb_new = np.clip(alb_new * drape_mul[:, :, None], 0.0, 1.0)

# Boost warm royal-gold thread glint on existing gold scale rings & vertical sash on fold crests
gold_boost = m_skirt * is_gold_trim * (0.25 + 0.55 * fold_crest)
royal_gold = np.array([0.84, 0.62, 0.24], dtype=np.float32)
alb_new = alb_new * (1.0 - gold_boost[:, :, None] * 0.45) + royal_gold[None, None, :] * (gold_boost[:, :, None] * 0.45)

# 2. Crisp antique-gold hem trim border & twin piping glints near the hem (y_norm 0.084..0.114)
# Subtle antique gold hem border modulated by drape folds so it wraps naturally around the sculpted pleats!
hem_gold = np.array([0.82, 0.59, 0.23], dtype=np.float32) * (0.78 + 0.32 * fold_crest - 0.20 * fold_valley)[:, :, None]
hem_w = np.clip(m_hem_pipe * 0.78 + m_hem_band * 0.28, 0.0, 0.85)
alb_new = alb_new * (1.0 - hem_w[:, :, None]) + np.clip(hem_gold, 0.0, 1.0) * hem_w[:, :, None]

# 3. Soft under-hem overhang shadow right above the gold foot pedestal
alb_new = np.clip(alb_new * (1.0 - m_hem_shadow[:, :, None] * 0.32), 0.0, 1.0)

# ORM updates:
# - AO: deepen drape fold valleys (-30%) + under-hem overhang shadow (-35%), lift fold crests (+12%) & gold hem trim
ao_mod = np.clip(
    orm[:, :, 0] * (1.0 + m_skirt * (fold_crest * 0.14 - fold_valley * 0.34))
    * (1.0 - m_hem_shadow * 0.35),
    0.22,
    0.98,
)
ao_mod = ao_mod * (1.0 - hem_w * 0.6) + 0.86 * (hem_w * 0.6)
orm_new[:, :, 0] = ao_mod

# - Roughness:
#   * Skirt fabric crests catch soft satin sheen (R -0.14), valleys stay matte obsidian (R +0.10)
#   * Gold scale outlines & woven gold hem trim get crisp specular glint (R ~0.24..0.32)!
r_mod = np.clip(orm[:, :, 1] + m_skirt * (fold_valley * 0.10 - fold_crest * 0.14) - gold_boost * 0.14, 0.24, 0.84)
r_mod = r_mod * (1.0 - hem_w) + np.clip(0.27 - fold_crest * 0.05 + fold_valley * 0.08, 0.22, 0.38) * hem_w
orm_new[:, :, 1] = r_mod

# - Metallic:
#   * Enhance gold trim & hem piping to bright metallic gold (0.86..0.92) so torchlight glints cleanly near the hem!
m_mod = np.clip(orm[:, :, 2] + gold_boost * 0.28, 0.08, 0.92)
m_mod = m_mod * (1.0 - hem_w) + 0.88 * hem_w
orm_new[:, :, 2] = m_mod

print("3. Saving king7_albedo.png & king7_orm.png and updating manifest.json...")
def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

orig_sizes = {fn: os.path.getsize(f"{KDIR}/{fn}") for fn in ["king7_albedo.png", "king7_orm.png"]}
save_rgb(alb_new, f"{KDIR}/king7_albedo.png")
save_rgb(orm_new, f"{KDIR}/king7_orm.png")

with open(MANIFEST, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

for fname in ["king7_albedo.png", "king7_orm.png"]:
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

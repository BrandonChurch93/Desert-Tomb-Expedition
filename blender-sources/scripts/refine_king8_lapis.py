#!/usr/bin/env python3
"""Trial 21: Add authentic Afghan lapis-lazuli mineral veining, subtle calcite wisps,
pinpoint gold pyrite flecks, and spatial roughness breakup (0.18..0.48, strictly
below surface.ts's right_3 enamelRoughnessCap of 0.49) across ONLY the blue lapis
stone pixels of king8_{albedo,normal,orm}.png + king8/manifest.json.
Preserves all golden constellation lines, central polychrome band, gold face/hands/
mirror/bird, and existing carved stone cracks.
"""
import hashlib
import json
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, sobel

ORIG_DIR = "/dev/shm/tmp-q3/king8-t21-orig"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king8"
MANIFEST_PATH = f"{OUT_DIR}/manifest.json"

print("1. Loading 2048x2048 King 8 PBR maps...")
alb = np.asarray(Image.open(f"{ORIG_DIR}/king8_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{ORIG_DIR}/king8_orm.png").convert("RGB"), dtype=np.float32) / 255.0
nrm = np.asarray(Image.open(f"{ORIG_DIR}/king8_normal.png").convert("RGB"), dtype=np.float32) / 255.0 * 2.0 - 1.0
H, W, _ = alb.shape

# Soft, clean mask for blue lapis stone ONLY (excludes gold constellations, red/green stripe, gold skin)
# Blue dominant, low metalness, not bright yellow/red/green
r, g, b = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]
met = orm[:, :, 2]
blue_dom = np.clip((b - np.maximum(r, g * 0.92) - 0.08) / 0.14, 0.0, 1.0)
non_metal = np.clip((0.25 - met) / 0.15, 0.0, 1.0)
not_black = np.clip((b - 0.06) / 0.08, 0.0, 1.0)
lapis_w = gaussian_filter(blue_dom * non_metal * not_black, sigma=0.8)
lapis_w = np.clip(lapis_w, 0.0, 1.0)
print(f"   Lapis weighted coverage: {(lapis_w > 0.5).mean()*100:.1f}% of atlas")

print("2. Synthesizing deterministic multi-scale lapis-lazuli mineral veining & roughness breakup...")
rng = np.random.default_rng(20261211)

def tileable_noise(freq, seed_offset=0):
    # Smooth deterministic value noise on (H, W) via upsampled random grid
    r_local = np.random.default_rng(8801 + seed_offset)
    grid = r_local.random((freq, freq), dtype=np.float32)
    img = Image.fromarray((grid * 255.0).astype(np.uint8), mode="L").resize((W, H), Image.BICUBIC)
    arr = np.asarray(img, dtype=np.float32) / 255.0
    return arr

# Multi-scale domain-warped mineral veining
n_warp_x = tileable_noise(24, 1) * 0.65 + tileable_noise(56, 2) * 0.35
n_warp_y = tileable_noise(24, 3) * 0.65 + tileable_noise(56, 4) * 0.35

yy, xx = np.meshgrid(np.linspace(0, 1, H, dtype=np.float32), np.linspace(0, 1, W, dtype=np.float32), indexing="ij")
# Domain-warped coordinates for organic geological marble/lapis bands
wx = (xx * 11.0 + (n_warp_x - 0.5) * 2.8)
wy = (yy * 11.0 + (n_warp_y - 0.5) * 2.8)
vein_wave = np.sin(wx * 2.1 + wy * 1.4 + (n_warp_x * 4.5))
# Sharp thin calcite/mineral vein ridges
vein_ridge = np.exp(-((np.abs(vein_wave) / 0.14) ** 2))
# Deep royal indigo pockets
n_macro = tileable_noise(18, 5) * 0.55 + tileable_noise(42, 6) * 0.45
n_med   = tileable_noise(96, 7) * 0.60 + tileable_noise(192, 8) * 0.40
n_fine  = tileable_noise(384, 9) * 0.60 + tileable_noise(640, 10) * 0.40

# Existing carved crack/crevice factor from original AO & luminance (keep existing cracks dark & matte!)
orig_ao = orm[:, :, 0]
crack_mask = np.clip((0.76 - orig_ao) / 0.24, 0.0, 1.0)

# Sparse tiny golden pyrite flecks inside lapis stone (authentic Afghan lapis)
pyrite_raw = tileable_noise(512, 11) * tileable_noise(768, 12)
pyrite = np.clip((pyrite_raw - 0.72) / 0.16, 0.0, 1.0) * (1.0 - crack_mask) * (lapis_w > 0.75)

# 1) Albedo mineral veining:
#    - Deepen overly uniform bright cyan-blue slightly into rich royal indigo-cobalt marbling
#    - Subtle lighter mineral calcite wisps along vein_ridge
#    - Tiny warm gold pyrite crystal flecks
marble_mod = 0.76 + 0.34 * n_macro + 0.14 * (n_med - 0.5) - 0.18 * crack_mask
new_r = r * (0.84 * marble_mod)
new_g = g * (0.86 * marble_mod)
new_b = b * (0.94 * marble_mod)

# Subtle calcite mineral wisps (cool pale sky-blue/white streaks, kept tasteful so lapis stays deep regal blue)
calcite_w = np.clip(vein_ridge * (0.35 + 0.65 * n_med) * 0.22, 0.0, 0.24) * (1.0 - crack_mask)
calcite_col = np.array([0.48, 0.62, 0.88], dtype=np.float32)
new_r = new_r * (1.0 - calcite_w) + calcite_col[0] * calcite_w
new_g = new_g * (1.0 - calcite_w) + calcite_col[1] * calcite_w
new_b = new_b * (1.0 - calcite_w) + calcite_col[2] * calcite_w

# Tiny pyrite flecks
pyrite_w = pyrite * 0.70
new_r = new_r * (1.0 - pyrite_w) + 0.82 * pyrite_w
new_g = new_g * (1.0 - pyrite_w) + 0.65 * pyrite_w
new_b = new_b * (1.0 - pyrite_w) + 0.26 * pyrite_w

alb[:, :, 0] = np.clip(r * (1.0 - lapis_w) + new_r * lapis_w, 0.01, 0.98)
alb[:, :, 1] = np.clip(g * (1.0 - lapis_w) + new_g * lapis_w, 0.01, 0.98)
alb[:, :, 2] = np.clip(b * (1.0 - lapis_w) + new_b * lapis_w, 0.01, 0.98)

# 2) ORM spatial roughness breakup STRICTLY BELOW right_3's enamelRoughnessCap (0.49)!
#    - Polished mineral faces: 0.20..0.28 (breaks up the flat uniform wash into natural stone glints)
#    - Carved stone body:      0.32..0.40
#    - Calcite veins / cracks: 0.44..0.485 (matte mineral pockets)
#    - Pyrite flecks:          0.18 roughness, 0.80 metalness
rgh_field = (
    0.21
    + 0.17 * (1.0 - n_macro)
    + 0.09 * (n_med - 0.5)
    + 0.05 * (n_fine - 0.5)
    + 0.11 * vein_ridge
    + 0.14 * crack_mask
)
rgh_field = np.clip(rgh_field, 0.18, 0.485)
rgh_field = rgh_field * (1.0 - pyrite_w) + 0.18 * pyrite_w

# Subtle AO mineral micro-depth
ao_field = np.clip(orig_ao * (0.94 + 0.10 * n_macro - 0.06 * vein_ridge), 0.25, 0.98)
met_field = np.clip(met * (1.0 - pyrite_w) + 0.82 * pyrite_w, 0.0, 0.95)

orm[:, :, 0] = orm[:, :, 0] * (1.0 - lapis_w) + ao_field * lapis_w
orm[:, :, 1] = orm[:, :, 1] * (1.0 - lapis_w) + rgh_field * lapis_w
orm[:, :, 2] = orm[:, :, 2] * (1.0 - lapis_w) + met_field * lapis_w

# 3) Subtle mineral micro-relief in normal map along veining & carved stone grain
h_field = (0.35 * n_macro + 0.35 * n_med + 0.30 * n_fine - 0.35 * vein_ridge) * lapis_w
h_field = gaussian_filter(h_field, sigma=0.9)
gx = sobel(h_field, axis=1) * 0.25
gy = sobel(h_field, axis=0) * 0.25
strength = 0.55
nx = nrm[:, :, 0] - gx * strength * lapis_w
ny = nrm[:, :, 1] + gy * strength * lapis_w
nz = np.maximum(nrm[:, :, 2], 0.25)
inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
nrm[:, :, 0] = nx * inv_len
nrm[:, :, 1] = ny * inv_len
nrm[:, :, 2] = nz * inv_len

print("3. Saving updated 2048x2048 King 8 maps and updating manifest.json...")
alb_out = np.clip(alb * 255.0 + 0.5, 0, 255).astype(np.uint8)
orm_out = np.clip(orm * 255.0 + 0.5, 0, 255).astype(np.uint8)
nrm_out = np.clip((nrm * 0.5 + 0.5) * 255.0 + 0.5, 0, 255).astype(np.uint8)

paths = {
    "king8_albedo.png": (f"{OUT_DIR}/king8_albedo.png", alb_out),
    "king8_normal.png": (f"{OUT_DIR}/king8_normal.png", nrm_out),
    "king8_orm.png": (f"{OUT_DIR}/king8_orm.png", orm_out),
}
for rel, (fullp, arr) in paths.items():
    Image.fromarray(arr, mode="RGB").save(fullp, format="PNG", optimize=True)
    old_sz = os.path.getsize(f"{ORIG_DIR}/{rel}")
    new_sz = os.path.getsize(fullp)
    print(f"   {rel}: {W}x{H}, {old_sz:,} B -> {new_sz:,} B ({new_sz - old_sz:+,} B)")

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def update_entry(obj):
    if isinstance(obj, dict):
        p = obj.get("path", "") or obj.get("file", "")
        for rel, (fullp, _) in paths.items():
            if p.endswith(rel):
                data = open(fullp, "rb").read()
                if "bytes" in obj:
                    obj["bytes"] = len(data)
                if "sha256" in obj:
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

m = lapis_w > 0.7
print("DONE! Lapis stats after T21:")
print(f"   Albedo mean RGB: {alb[m].mean(0).round(3)}, std: {alb[m].std(0).round(3)}")
print(f"   ORM mean (AO,R,M): {orm[m].mean(0).round(3)}")
print(f"   Roughness percentiles [5,25,50,75,95]: {np.percentile(orm[m, 1], [5, 25, 50, 75, 95]).round(3)}")

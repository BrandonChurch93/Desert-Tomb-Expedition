import hashlib, json, os
import numpy as np
from PIL import Image

BASE = "public/assets/gallery/architecture"
ORIG = "pipeline/blender/gallery_hall/inputs/t32_orig"

alb_orig = np.array(Image.open(f"{ORIG}/ceiling_albedo.png"), dtype=np.float32) / 255.0
nrm_orig = np.array(Image.open(f"{ORIG}/ceiling_normal.png"), dtype=np.float32) / 255.0
orm_orig = np.array(Image.open(f"{BASE}/maps/ceiling_orm.png"), dtype=np.float32) / 255.0
H, W, _ = alb_orig.shape

def tileable_noise(H, W, freq, seed):
    rng = np.random.default_rng(seed)
    g = rng.standard_normal((freq, freq)).astype(np.float32)
    # Bilinear periodic upsampling with smoothstep
    ys = np.linspace(0, freq, H, endpoint=False)
    xs = np.linspace(0, freq, W, endpoint=False)
    y0 = np.floor(ys).astype(int) % freq
    x0 = np.floor(xs).astype(int) % freq
    y1 = (y0 + 1) % freq
    x1 = (x0 + 1) % freq
    fy = ys - np.floor(ys)
    fx = xs - np.floor(xs)
    fy = fy * fy * (3.0 - 2.0 * fy)
    fx = fx * fx * (3.0 - 2.0 * fx)
    c00 = g[np.ix_(y0, x0)]
    c10 = g[np.ix_(y0, x1)]
    c01 = g[np.ix_(y1, x0)]
    c11 = g[np.ix_(y1, x1)]
    top = c00 * (1 - fx[None, :]) + c10 * fx[None, :]
    bot = c01 * (1 - fx[None, :]) + c11 * fx[None, :]
    return top * (1 - fy[:, None]) + bot * fy[:, None]

def fbm(H, W, freqs, weights, seed_base):
    out = np.zeros((H, W), dtype=np.float32)
    wsum = 0.0
    for i, (f, w) in enumerate(zip(freqs, weights)):
        out += w * tileable_noise(H, W, f, seed_base + i * 37)
        wsum += w
    out /= wsum
    return out

# Star mask from metallic channel of ORM + warm R > B albedo
star_m = np.clip((orm_orig[:, :, 2] - 0.15) / 0.45, 0.0, 1.0)
star_c = np.clip((alb_orig[:, :, 0] - alb_orig[:, :, 2] + 0.05) / 0.30, 0.0, 1.0)
star_mask = np.clip(np.maximum(star_m, star_c * 0.9), 0.0, 1.0)
plaster_mask = 1.0 - star_mask

# Seamless tileable aged plaster fields
broad_mottle = fbm(H, W, [4, 8, 16], [0.5, 0.32, 0.18], 3201)
trowel_wave = fbm(H, W, [8, 16, 32, 64], [0.35, 0.30, 0.22, 0.13], 3219)
fine_grain = fbm(H, W, [64, 128, 256], [0.45, 0.35, 0.20], 3253)

# Subtle hairline plaster cracks (ridged noise)
c_raw1 = fbm(H, W, [6, 12, 24, 48], [0.45, 0.30, 0.16, 0.09], 3287)
c_raw2 = fbm(H, W, [8, 16, 32, 64], [0.40, 0.30, 0.20, 0.10], 3313)
ridge1 = np.exp(-((np.abs(c_raw1) / 0.024) ** 2))
ridge2 = np.exp(-((np.abs(c_raw2) / 0.018) ** 2))
crack_mask_gate = np.clip((fbm(H, W, [4, 8], [0.6, 0.4], 3347) - 0.12) * 2.8, 0.0, 1.0)
cracks = np.clip((ridge1 * 0.75 + ridge2 * 0.45) * crack_mask_gate, 0.0, 1.0)

# Subtle warm-ochre plaster dust / soot patina on blue plaster
alb = alb_orig.copy()
# Deepen lapis plaster slightly toward SR3 08 aged midnight indigo
lapis_scale = np.array([0.84, 0.80, 0.80], dtype=np.float32)
# Broad soot/age modulation
age_mod = 1.0 + broad_mottle * 0.16 + trowel_wave * 0.07 + fine_grain * 0.04
plaster_rgb = alb_orig * lapis_scale[None, None, :] * age_mod[:, :, None]
# Subtle warm tomb dust wash in mottled patches
dust_patch = np.clip((broad_mottle + 0.15) * 0.11, 0.0, 0.09)
dust_col = np.array([0.15, 0.11, 0.08], dtype=np.float32)
plaster_rgb = plaster_rgb * (1.0 - dust_patch[:, :, None]) + dust_col[None, None, :] * dust_patch[:, :, None]
# Darken hairline plaster cracks subtly
plaster_rgb *= (1.0 - cracks[:, :, None] * 0.38)

# Antique burnished ochre-gold patina on stars (warmer, less neon-lemon, subtle per-star wear)
star_var = 0.88 + 0.22 * np.clip(0.5 + broad_mottle * 0.8 + trowel_wave * 0.4, 0.0, 1.0)
star_flake = np.clip((fine_grain - 0.42) * 2.2, 0.0, 0.32)
star_rgb = alb_orig * np.array([0.96, 0.85, 0.74], dtype=np.float32)[None, None, :] * star_var[:, :, None]
# Micro-worn spots reveal dark lapis plaster underneath
star_rgb = star_rgb * (1.0 - star_flake[:, :, None]) + plaster_rgb * star_flake[:, :, None]
star_rgb *= (1.0 - cracks[:, :, None] * 0.28)

alb_out = plaster_rgb * plaster_mask[:, :, None] + star_rgb * star_mask[:, :, None]
alb_out = np.clip(alb_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(alb_out, mode="RGB").save(f"{BASE}/maps/ceiling_albedo.png", optimize=True)

# Normal map: blend existing normal with seamless plaster trowel undulation, fine grain,
# hairline plaster cracks, and subtle embossed gold-leaf star rim
nx0 = nrm_orig[:, :, 0] * 2.0 - 1.0
ny0 = nrm_orig[:, :, 1] * 2.0 - 1.0
nz0 = np.maximum(nrm_orig[:, :, 2] * 2.0 - 1.0, 0.1)

height = (
    trowel_wave * 0.45
    + fine_grain * 0.22
    - cracks * 0.65
    + star_mask * 0.18
)
# Periodic finite differences
dh_dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
dh_dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5

strength = 1.65
nx = nx0 - dh_dx * strength
ny = ny0 - dh_dy * strength
nz = nz0
inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
nx *= inv_len
ny *= inv_len
nz *= inv_len

nrm_out = np.stack([
    np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
], axis=-1).astype(np.uint8)
Image.fromarray(nrm_out, mode="RGB").save(f"{BASE}/maps/ceiling_normal.png", optimize=True)

# Update manifest.json
mpath = f"{BASE}/manifest.json"
with open(mpath) as f:
    man = json.load(f)
total_bytes = 0
for entry in man["files"]:
    p = entry["path"]
    if p in (f"{BASE}/maps/ceiling_albedo.png", f"{BASE}/maps/ceiling_normal.png"):
        data = open(p, "rb").read()
        entry["bytes"] = len(data)
        entry["sha256"] = hashlib.sha256(data).hexdigest()
    total_bytes += entry["bytes"]
man["bytes"] = total_bytes
with open(mpath, "w") as f:
    json.dump(man, f, indent=2)
    f.write("\n")

print("alb_out mean:", alb_out.mean(axis=(0,1)).round(1), "std:", alb_out.std(axis=(0,1)).round(1))
print("nrm_out xy_std:", nrm_out[:,:,:2].std(axis=(0,1)).round(1), "min:", nrm_out.min(axis=(0,1)), "max:", nrm_out.max(axis=(0,1)))

import hashlib
import json
import os
import numpy as np
from PIL import Image, ImageFilter

ORIG = "out/work/mummy_orig_backup"
OUT = "public/assets/burial/mummy"

def smooth_noise(h, w, scale_y, scale_x, seed):
    rng = np.random.default_rng(seed)
    sh = max(4, h // scale_y)
    sw = max(4, w // scale_x)
    coarse = rng.standard_normal((sh, sw)).astype(np.float32)
    im = Image.fromarray(coarse, mode="F").resize((w, h), Image.Resampling.BICUBIC)
    arr = np.asarray(im, dtype=np.float32)
    arr = arr - arr.mean()
    std = arr.std()
    return arr / (std + 1e-6)

# Load original textures
alb_im = Image.open(os.path.join(ORIG, "mummy_albedo.png")).convert("RGB")
nrm_im = Image.open(os.path.join(ORIG, "mummy_normal.png")).convert("RGB")
orm_im = Image.open(os.path.join(ORIG, "mummy_orm.png")).convert("RGB")
w, h = alb_im.size

# Blur just enough to eliminate the 6.24-px periodic grid moire while preserving macro bandage folds
alb_smooth = np.asarray(alb_im.filter(ImageFilter.GaussianBlur(radius=2.8)), dtype=np.float32)
nrm_blur = np.asarray(nrm_im.filter(ImageFilter.GaussianBlur(radius=3.8)), dtype=np.float32)
orm_blur = np.asarray(orm_im.filter(ImageFilter.GaussianBlur(radius=2.5)), dtype=np.float32)

# Build organic, NON-PERIODIC hand-spun antique Egyptian linen fabric texture:
# - Anisotropic warp & weft slubs (stretched noise, random irregular spacing -> ZERO moire!)
# - Broad aged burial-cloth staining & bandage crease darkening
warp_fine = smooth_noise(h, w, 48, 8, 1921)    # long vertical irregular linen threads
weft_fine = smooth_noise(h, w, 8, 48, 1922)    # long horizontal irregular linen threads
warp_med  = smooth_noise(h, w, 96, 16, 1923)   # thicker hand-spun slub threads
weft_med  = smooth_noise(h, w, 16, 96, 1924)   # thicker cross slub threads
creases   = smooth_noise(h, w, 32, 80, 1925) * 0.55 + smooth_noise(h, w, 64, 28, 1926) * 0.45
stain     = smooth_noise(h, w, 110, 110, 1927)
micro_pat = smooth_noise(h, w, 18, 18, 1928)

# Combined non-periodic weave heightfield (completely irregular, zero periodic FFT spike!)
weave_h = (
    0.34 * warp_fine
    + 0.34 * weft_fine
    + 0.20 * warp_med
    + 0.20 * weft_med
    + 0.48 * creases
)

# 1. Albedo: aged Egyptian antique linen (warm dusty ochre-beige with subtle darker woven thread grooves & patina)
weave_albedo = 1.0 + 0.055 * weave_h + 0.055 * stain + 0.025 * micro_pat
# Darken deep thread crevices slightly for rich woven depth
crevice = np.clip(-weave_h - 0.35, 0.0, 1.5)
weave_albedo -= 0.055 * crevice

alb_out = alb_smooth * weave_albedo[..., None]
# Warm antique ochre-linen color balance (less yellow-orange clay, more dry weathered flax linen)
alb_out[..., 0] *= 0.99
alb_out[..., 1] *= 0.96
alb_out[..., 2] *= 0.91
alb_out = np.clip(alb_out, 0, 255).astype(np.uint8)
Image.fromarray(alb_out, mode="RGB").save(os.path.join(OUT, "mummy_albedo.png"), optimize=True)

# 2. Normal: macro bandage folds + tactile non-periodic hand-woven cloth slub & crease relief
nx = (nrm_blur[..., 0] / 255.0) * 2.0 - 1.0
ny = (nrm_blur[..., 1] / 255.0) * 2.0 - 1.0
nz = (nrm_blur[..., 2] / 255.0) * 2.0 - 1.0

# Compute clean gradients of non-periodic cloth weave + creases
gx = np.gradient(weave_h, axis=1)
gy = np.gradient(weave_h, axis=0)
nx = nx * 0.92 - gx * 0.65
ny = ny * 0.92 - gy * 0.65
nz = np.maximum(0.35, nz)
length = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
nx /= length
ny /= length
nz /= length

nrm_out = np.stack([
    np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
], axis=-1).astype(np.uint8)
Image.fromarray(nrm_out, mode="RGB").save(os.path.join(OUT, "mummy_normal.png"), optimize=True)

# 3. ORM: AO catches subtle cloth crevices, dry matte linen roughness (0.90-0.98)
ao = np.clip(orm_blur[..., 0] * (1.0 - 0.08 * crevice), 130, 255)
rough = np.clip(239.0 + 6.0 * stain + 4.0 * crevice, 228, 250)
metal = np.zeros_like(ao)
orm_out = np.stack([ao, rough, metal], axis=-1).astype(np.uint8)
Image.fromarray(orm_out, mode="RGB").save(os.path.join(OUT, "mummy_orm.png"), optimize=True)

# 4. Update manifest.json hashes and byte totals
manifest_path = os.path.join(OUT, "manifest.json")
with open(manifest_path, "r", encoding="utf-8") as f:
    manifest = json.load(f)

total = 0
for fname, entry in manifest["files"].items():
    fpath = os.path.join(OUT, fname)
    with open(fpath, "rb") as bf:
        data = bf.read()
    entry["bytes"] = len(data)
    entry["sha256"] = hashlib.sha256(data).hexdigest()
    total += len(data)
manifest["totalBytes"] = total

with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

dx = np.abs(nrm_out[:, 2:, :].astype(float) - nrm_out[:, :-2, :].astype(float)).mean()
dy = np.abs(nrm_out[2:, :, :].astype(float) - nrm_out[:-2, :, :].astype(float)).mean()
print(f"Done! mummy_normal 2px diff: dx={dx:.2f}, dy={dy:.2f} (was 24.01, 24.00)")
print(f"Manifest totalBytes: {total:,} ({total/1e6:.2f} MB)")
for fn in ["mummy_albedo.png", "mummy_normal.png", "mummy_orm.png"]:
    sz = os.path.getsize(os.path.join(OUT, fn))
    print(f"  {fn}: {sz/1e6:.2f} MB")

import hashlib
import json
import os
import subprocess
import numpy as np
from PIL import Image, ImageFilter

REPO = os.getcwd()
MASK_DIR = os.path.join(REPO, 'public/assets/burial/mask')
BACKUP_DIR = os.path.join(REPO, 'out/work/mask_orig_backup')
os.makedirs(BACKUP_DIR, exist_ok=True)

for fn in ['mask_albedo.png', 'mask_normal.png', 'mask_orm.png']:
    dst = os.path.join(BACKUP_DIR, fn)
    if not os.path.exists(dst):
        data = subprocess.check_output(['git', 'show', f'HEAD:public/assets/burial/mask/{fn}'])
        with open(dst, 'wb') as f:
            f.write(data)

alb = np.array(Image.open(os.path.join(BACKUP_DIR, 'mask_albedo.png')).convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open(os.path.join(BACKUP_DIR, 'mask_normal.png')).convert('RGB'), dtype=np.float32) / 255.0
orm = np.array(Image.open(os.path.join(BACKUP_DIR, 'mask_orm.png')).convert('RGB'), dtype=np.float32) / 255.0

H, W, _ = alb.shape
rng = np.random.default_rng(1892)

def make_fbm(shape, scales=(8, 24, 72, 200), weights=(0.38, 0.30, 0.20, 0.12)):
    out = np.zeros(shape, dtype=np.float32)
    for sc, wt in zip(scales, weights):
        grid = rng.random((sc, sc), dtype=np.float32)
        im = Image.fromarray((grid * 255).astype(np.uint8), mode='L').resize((shape[1], shape[0]), Image.Resampling.BICUBIC)
        out += (np.array(im, dtype=np.float32) / 255.0) * wt
    out = (out - out.min()) / (out.max() - out.min() + 1e-6)
    return out

def make_scratches(shape, count=260):
    acc = np.zeros(shape, dtype=np.float32)
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    # Fast sparse line drawing via PIL
    from PIL import ImageDraw
    im = Image.new('L', (shape[1], shape[0]), 0)
    dr = ImageDraw.Draw(im)
    for _ in range(count):
        x0 = int(rng.integers(0, shape[1]))
        y0 = int(rng.integers(0, shape[0]))
        ang = rng.uniform(0, np.pi * 2)
        length = rng.uniform(25, 160)
        x1 = int(x0 + np.cos(ang) * length)
        y1 = int(y0 + np.sin(ang) * length)
        val = int(rng.integers(80, 200))
        dr.line([(x0, y0), (x1, y1)], fill=val, width=1)
    im = im.filter(ImageFilter.GaussianBlur(radius=0.8))
    return np.array(im, dtype=np.float32) / 255.0

fbm_broad = make_fbm((H, W), scales=(10, 28, 84, 220), weights=(0.40, 0.30, 0.18, 0.12))
fbm_fine = make_fbm((H, W), scales=(48, 128, 320), weights=(0.40, 0.35, 0.25))
hammer_h = make_fbm((H, W), scales=(36, 96, 200), weights=(0.45, 0.35, 0.20))
scratches = make_scratches((H, W), count=320)

# Masks
metal = orm[:, :, 2]
ao = orm[:, :, 0]
rough = orm[:, :, 1]

gold_mask = np.clip((metal - 0.55) / 0.25, 0.0, 1.0)
enamel_mask = np.clip((0.40 - metal) / 0.25, 0.0, 1.0)

# Preserve white eye sclera (high luminance, low saturation)
lum = 0.299 * alb[:, :, 0] + 0.587 * alb[:, :, 1] + 0.114 * alb[:, :, 2]
cmax = np.max(alb, axis=2)
cmin = np.min(alb, axis=2)
sat = (cmax - cmin) / (cmax + 1e-5)
sclera_mask = enamel_mask * np.clip((lum - 0.62) / 0.15, 0.0, 1.0) * np.clip((0.28 - sat) / 0.15, 0.0, 1.0)
colored_enamel = np.clip(enamel_mask - sclera_mask, 0.0, 1.0)

# Cloisonne seam / crevice detector: blur the enamel mask and find boundary overlap
enamel_blur_img = Image.fromarray((np.clip(enamel_mask * 255, 0, 255)).astype(np.uint8), mode='L')
enamel_blur = np.array(enamel_blur_img.filter(ImageFilter.GaussianBlur(radius=5.0)), dtype=np.float32) / 255.0
seam_band = np.clip(4.0 * enamel_blur * (1.0 - enamel_blur), 0.0, 1.0)
crevice = np.clip((0.92 - ao) / 0.38, 0.0, 1.0)
tarnish_field = np.clip(0.55 * crevice + 0.45 * seam_band + 0.32 * (fbm_broad - 0.42), 0.0, 1.0)

# 1. Albedo aging
alb_new = alb.copy()

# Gold: richer antique 22k funerary gold + dark umber/bronze tarnish & warm tomb dust in crevices
gold_aged = alb * np.array([0.89, 0.82, 0.71], dtype=np.float32)
# Subtle mottled tarnish & bronze oxidation
bronze_tarnish = np.array([0.34, 0.24, 0.11], dtype=np.float32)
tomb_dust = np.array([0.46, 0.37, 0.24], dtype=np.float32)
tarn_amt = np.clip(tarnish_field * 0.48 + (fbm_fine - 0.5) * 0.16, 0.0, 0.62)
dust_amt = np.clip((seam_band * 0.55 + crevice * 0.35) * (0.55 + 0.45 * fbm_fine), 0.0, 0.52)

gold_aged = gold_aged * (1.0 - tarn_amt[:, :, None]) + bronze_tarnish * tarn_amt[:, :, None]
gold_aged = gold_aged * (1.0 - dust_amt[:, :, None] * 0.45) + tomb_dust * (dust_amt[:, :, None] * 0.45)
# Fine hairline bright-edge micro-scratches on gold
gold_aged = np.clip(gold_aged + scratches[:, :, None] * 0.055 * np.array([1.0, 0.85, 0.45]), 0.0, 1.0)

# Colored enamel (lapis, carnelian, turquoise): desaturate ~34%, deepen ~16%, add mineral grain & dusty seam edges
gray_e = lum[:, :, None]
enamel_aged = gray_e + (alb - gray_e) * 0.64  # desaturate 36%
enamel_aged = enamel_aged * np.array([0.86, 0.83, 0.80], dtype=np.float32)  # deepen & warm slightly
# Fine stone mottling (slight pyrite/mineral variation)
mineral_var = 0.88 + 0.24 * fbm_fine
enamel_aged = enamel_aged * mineral_var[:, :, None]
# Dusty aged crevice border where inlay meets gold cloisonne
enamel_dust = np.clip(seam_band * 0.50 + crevice * 0.32, 0.0, 0.55)
enamel_aged = enamel_aged * (1.0 - enamel_dust[:, :, None] * 0.55) + tomb_dust * (enamel_dust[:, :, None] * 0.55)

# Eye sclera: warm antique ivory patina (not bright stark white)
sclera_aged = alb * np.array([0.92, 0.89, 0.82], dtype=np.float32)

alb_new = (
    alb * (1.0 - gold_mask[:, :, None] - colored_enamel[:, :, None] - sclera_mask[:, :, None])
    + gold_aged * gold_mask[:, :, None]
    + enamel_aged * colored_enamel[:, :, None]
    + sclera_aged * sclera_mask[:, :, None]
)
alb_new = np.clip(alb_new, 0.0, 1.0)

# 2. ORM aging (R=AO, G=Roughness, B=Metalness)
ao_new = np.clip(ao * (1.0 - 0.16 * seam_band - 0.08 * (1.0 - fbm_broad)), 0.18, 1.0)

# Gold roughness: rubbed burnished highs (0.26) to tarnished/dusty crevices (0.58), mean ~0.39
gold_rough = np.clip(0.27 + 0.20 * fbm_broad + 0.10 * fbm_fine + 0.18 * tarnish_field + 0.14 * scratches, 0.23, 0.64)
# Enamel roughness: weathered ancient semi-precious stone & faience (0.46..0.72)
enamel_rough = np.clip(0.46 + 0.16 * fbm_fine + 0.14 * seam_band + 0.10 * crevice, 0.42, 0.76)
# Sclera roughness: antique polished limestone/obsidian eye inlay (~0.28)
sclera_rough = np.clip(rough * 1.15 + 0.05, 0.22, 0.42)

rough_new = (
    rough * (1.0 - gold_mask - colored_enamel - sclera_mask)
    + gold_rough * gold_mask
    + enamel_rough * colored_enamel
    + sclera_rough * sclera_mask
)
rough_new = np.clip(rough_new, 0.10, 0.95)

# Gold metalness: keep high on rubbed gold (0.86..0.92), drop slightly in dusty/tarnished cloisonne crevices (0.55..0.78)
metal_new = metal.copy()
gold_metal = np.clip(metal - 0.26 * dust_amt - 0.10 * tarn_amt, 0.48, 0.94)
metal_new = metal * (1.0 - gold_mask) + gold_metal * gold_mask

orm_new = np.stack([ao_new, rough_new, metal_new], axis=2)

# 3. Normal map: subtle hammered-gold micro-beating + fine scratches + weathered stone micro-grain
nx = nrm[:, :, 0] * 2.0 - 1.0
ny = nrm[:, :, 1] * 2.0 - 1.0
nz = np.maximum(0.05, nrm[:, :, 2] * 2.0 - 1.0)

# Gradients of hammered height + scratches + stone grain
hy, hx = np.gradient(hammer_h)
sy, sx = np.gradient(scratches)
fy, fx = np.gradient(fbm_fine)

dx_add = (hx * 2.2 + sx * 1.1) * gold_mask + (fx * 1.8) * colored_enamel
dy_add = (hy * 2.2 + sy * 1.1) * gold_mask + (fy * 1.8) * colored_enamel

nx_n = nx + dx_add
ny_n = ny + dy_add
nz_n = nz
norm_len = np.sqrt(nx_n * nx_n + ny_n * ny_n + nz_n * nz_n) + 1e-6
nx_n /= norm_len
ny_n /= norm_len
nz_n /= norm_len

nrm_new = np.stack([nx_n * 0.5 + 0.5, ny_n * 0.5 + 0.5, nz_n * 0.5 + 0.5], axis=2)
nrm_new = np.clip(nrm_new, 0.0, 1.0)

# Save 8-bit RGB PNGs (compress_level=9; gentle step=2 quantization on normal/orm keeps totalBytes well under 10 MB)
def save_rgb_png(arr, path, step=1):
    q = (np.clip(arr, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8)
    if step > 1:
        q = (q // step) * step
    im = Image.fromarray(q, mode='RGB')
    im.save(path, format='PNG', optimize=True, compress_level=9)

save_rgb_png(alb_new, os.path.join(MASK_DIR, 'mask_albedo.png'), step=1)
save_rgb_png(nrm_new, os.path.join(MASK_DIR, 'mask_normal.png'), step=2)
save_rgb_png(orm_new, os.path.join(MASK_DIR, 'mask_orm.png'), step=2)

# Update manifest.json
manifest_path = os.path.join(MASK_DIR, 'manifest.json')
with open(manifest_path, 'r', encoding='utf-8') as f:
    manifest = json.load(f)

total_bytes = 0
for name in ['mask.glb', 'mask_albedo.png', 'mask_normal.png', 'mask_orm.png']:
    p = os.path.join(MASK_DIR, name)
    with open(p, 'rb') as f:
        b = f.read()
    manifest['files'][name] = {
        'bytes': len(b),
        'sha256': hashlib.sha256(b).hexdigest(),
    }
    total_bytes += len(b)

manifest['totalBytes'] = total_bytes
with open(manifest_path, 'w', encoding='utf-8') as f:
    json.dump(manifest, f, indent=2)
    f.write('\n')

print(f'Updated mask textures. totalBytes = {total_bytes} ({total_bytes / (1024*1024):.2f} MB, budget < 10.00 MB)')
for name, info in manifest['files'].items():
    print(f"  {name}: {info['bytes']} bytes, sha256={info['sha256'][:12]}...")
print(f"Gold rough mean: {rough_new[gold_mask > 0.5].mean():.3f}, Enamel rough mean: {rough_new[colored_enamel > 0.5].mean():.3f}")

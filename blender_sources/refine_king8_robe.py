import json, hashlib
import numpy as np
from PIL import Image, ImageFilter

H, W = 2048, 2048
alb = np.array(Image.open('/dev/shm/tmp-q3/king8-bake/orig_albedo.png').convert('RGB'), dtype=np.float32) / 255.0
orm = np.array(Image.open('/dev/shm/tmp-q3/king8-bake/orig_orm.png').convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open('/dev/shm/tmp-q3/king8-bake/orig_normal.png').convert('RGB'), dtype=np.float32) / 255.0

rng = np.random.default_rng(808)
def make_noise(res, sigma=1.0):
    g = rng.standard_normal((res, res)).astype(np.float32)
    img = Image.fromarray(np.clip((g * 0.25 + 0.5) * 255, 0, 255).astype(np.uint8))
    if sigma > 0:
        img = img.filter(ImageFilter.GaussianBlur(radius=sigma))
    img = img.resize((W, H), Image.Resampling.BILINEAR)
    return (np.array(img, dtype=np.float32) / 255.0 - 0.5) * 2.0

# Multi-scale chiseled lapis stone grain
n_block  = make_noise(56, 1.1)
n_coarse = make_noise(160, 0.9)
n_med    = make_noise(420, 0.7)
n_fine   = make_noise(1024, 0.4)
stone_grain = 0.28 * n_block + 0.30 * n_coarse + 0.26 * n_med + 0.16 * n_fine

# Crisp thin hairline stone fissures (higher-res warped fields, tight width)
w1 = make_noise(96, 1.2)
w2 = make_noise(220, 0.9)
w3 = make_noise(440, 0.7)
f1 = make_noise(72, 1.2) + 0.34 * w1 + 0.14 * w2
f2 = make_noise(136, 1.0) + 0.30 * w2 + 0.12 * w3

# Gate fissures so they form natural fractured patches rather than uniform zebra stripes
patch_mask1 = np.clip((make_noise(24, 1.2) + 0.25) * 1.8, 0.0, 1.0)
patch_mask2 = np.clip((make_noise(36, 1.1) + 0.15) * 1.8, 0.0, 1.0)

crack_primary = (np.clip(1.0 - np.abs(f1) / 0.017, 0.0, 1.0) ** 1.8) * patch_mask1
crack_sec     = (np.clip(1.0 - np.abs(f2) / 0.013, 0.0, 1.0) ** 2.0) * patch_mask2 * 0.75
cracks = np.clip(np.maximum(crack_primary, crack_sec), 0.0, 1.0)

# Subtle natural lapis calcite veins & delicate golden pyrite flecks
calcite = np.clip(1.0 - np.abs(make_noise(64, 1.4) + 0.32 * w2) / 0.045, 0.0, 1.0) * 0.24 * patch_mask2
pyrite_raw = rng.random((H // 2, W // 2)).astype(np.float32)
pyrite = np.array(Image.fromarray(((pyrite_raw > 0.9965) * 255).astype(np.uint8)).resize((W, H), Image.Resampling.NEAREST), dtype=np.float32) / 255.0

# Masks
metal = (orm[:, :, 2] > 0.50)
blue_robe = (~metal) & (alb[:, :, 2] > alb[:, :, 0] + 0.045)
inlay_tile = (~metal) & (~blue_robe) & ((alb.max(axis=2) - alb.min(axis=2)) > 0.12)

# Detect ONLY the inlaid gold stars embedded in the blue robe (metal pixels adjacent to blue_robe)
blue_u8 = (blue_robe * 255).astype(np.uint8)
blue_dil_star = np.array(Image.fromarray(blue_u8).filter(ImageFilter.MaxFilter(25))) > 0
star_gold = metal & blue_dil_star

# Razor-thin 1px recessed inlay groove right around the gold stars (MaxFilter(3), NOT 9!)
star_u8 = (star_gold * 255).astype(np.uint8)
star_dil = np.array(Image.fromarray(star_u8).filter(ImageFilter.MaxFilter(3))) > 0
star_bezel = blue_robe & star_dil

# Thin 2px recessed grout around central carnelian/turquoise mosaic tiles
tile_u8 = (inlay_tile * 255).astype(np.uint8)
tile_dil = np.array(Image.fromarray(tile_u8).filter(ImageFilter.MaxFilter(5))) > 0
tile_ero = np.array(Image.fromarray(tile_u8).filter(ImageFilter.MinFilter(3))) > 0
tile_grout = tile_dil & (~tile_ero)
rg_diff = np.abs(alb[:, :, 0] - alb[:, :, 1])
tile_edge_grad = np.hypot(np.gradient(rg_diff, axis=1), np.gradient(rg_diff, axis=0))
tile_grout = tile_grout | (inlay_tile & (tile_edge_grad > 0.09))

print(f"Masks: blue_robe={100*blue_robe.mean():.2f}%, star_gold={100*star_gold.mean():.2f}%, star_bezel={100*star_bezel.mean():.2f}%, tile_grout={100*tile_grout.mean():.2f}%, cracks_mean={cracks[blue_robe].mean():.4f}")

out_alb = alb.copy()
out_orm = orm.copy()
out_nrm = nrm.copy()

# 1. RICH MATTE CARVED LAPIS LAZULI STONE ROBE
# Lift base lapis slightly so it reads as deep carved lapis stone rather than black under torchlight
stone_mod = 1.18 * (1.0 + 0.18 * stone_grain)
lapis_r = np.clip(alb[:, :, 0] * stone_mod + 0.055 * calcite, 0.0, 1.0)
lapis_g = np.clip(alb[:, :, 1] * stone_mod + 0.065 * calcite, 0.0, 1.0)
lapis_b = np.clip(alb[:, :, 2] * stone_mod + 0.055 * calcite, 0.0, 1.0)

# Crisp dark hairline fissures with faint dusty limestone edge highlight
crack_lip = np.clip(cracks * 2.5, 0.0, 1.0) * (1.0 - cracks)
lapis_r = lapis_r * (1.0 - 0.68 * cracks) + 0.24 * 0.30 * crack_lip
lapis_g = lapis_g * (1.0 - 0.68 * cracks) + 0.21 * 0.30 * crack_lip
lapis_b = lapis_b * (1.0 - 0.68 * cracks) + 0.17 * 0.25 * crack_lip

# Subtle pyrite mineral flecks
lapis_r = np.clip(lapis_r + 0.20 * pyrite * (1.0 - cracks), 0.0, 1.0)
lapis_g = np.clip(lapis_g + 0.16 * pyrite * (1.0 - cracks), 0.0, 1.0)
lapis_b = np.clip(lapis_b + 0.05 * pyrite * (1.0 - cracks), 0.0, 1.0)

out_alb[blue_robe, 0] = lapis_r[blue_robe]
out_alb[blue_robe, 1] = lapis_g[blue_robe]
out_alb[blue_robe, 2] = lapis_b[blue_robe]

# Matte stone ORM: keep clean stone AO (0.76..0.94) so lapis stays rich, dark AO only inside fissures, high roughness (0.86..0.98)
stone_ao = np.clip((0.84 + 0.08 * stone_grain) * (1.0 - 0.72 * cracks), 0.14, 0.96)
out_orm[blue_robe, 0] = stone_ao[blue_robe]
out_orm[blue_robe, 1] = np.clip(0.88 + 0.07 * stone_grain[blue_robe] + 0.06 * cracks[blue_robe], 0.80, 0.99)
out_orm[blue_robe, 2] = 0.0

# 2. CRISP BURNISHED GOLD STAR INLAYS + RAZOR-THIN 1PX BEZEL RECESS
out_alb[star_gold] = np.clip(alb[star_gold] * 1.18, 0.0, 1.0)
out_orm[star_gold, 0] = np.maximum(orm[star_gold, 0], 0.92)
out_orm[star_gold, 1] = np.clip(orm[star_gold, 1] * 0.72, 0.24, 0.40)
out_orm[star_gold, 2] = np.maximum(orm[star_gold, 2], 0.88)

out_alb[star_bezel] *= 0.74
out_orm[star_bezel, 0] = np.minimum(out_orm[star_bezel, 0], 0.42)
out_orm[star_bezel, 1] = 0.92

# 3. CENTRAL CARNELIAN/TURQUOISE STONE INLAY TILES + THIN GROUT
out_alb[inlay_tile] = np.clip(alb[inlay_tile] * (1.05 + 0.12 * stone_grain[inlay_tile, None]), 0.0, 1.0)
out_orm[inlay_tile, 0] = np.maximum(orm[inlay_tile, 0], 0.80)
out_orm[inlay_tile, 1] = np.clip(0.56 + 0.10 * stone_grain[inlay_tile], 0.44, 0.72)
out_alb[tile_grout] *= 0.45
out_orm[tile_grout, 0] = np.minimum(out_orm[tile_grout, 0], 0.26)
out_orm[tile_grout, 1] = 0.92

# 4. CRISP CARVED STONE & INLAY NORMAL MAP
height = np.zeros((H, W), dtype=np.float32)
height[blue_robe] = 0.22 * stone_grain[blue_robe] - 1.10 * cracks[blue_robe]
height[star_bezel] -= 0.42
height[star_gold] += 0.18
height[inlay_tile] = 0.08 * stone_grain[inlay_tile] + 0.06
height[tile_grout] -= 0.55

h_blur = np.array(Image.fromarray(((np.clip(height * 0.25 + 0.5, 0, 1)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.6)), dtype=np.float32) / 255.0
h_blur = (h_blur - 0.5) * 4.0

robe_zone = (blue_robe | inlay_tile | star_bezel | star_gold | tile_grout).astype(np.float32)
gx = np.gradient(h_blur, axis=1) * 3.0 * robe_zone
gy = np.gradient(h_blur, axis=0) * 3.0 * robe_zone

nx = (out_nrm[:, :, 0] * 2.0 - 1.0) - gx
ny = (out_nrm[:, :, 1] * 2.0 - 1.0) - gy
nz = (out_nrm[:, :, 2] * 2.0 - 1.0)
nlen = np.sqrt(nx*nx + ny*ny + nz*nz + 1e-8)
out_nrm[:, :, 0] = np.clip(nx / nlen * 0.5 + 0.5, 0, 1)
out_nrm[:, :, 1] = np.clip(ny / nlen * 0.5 + 0.5, 0, 1)
out_nrm[:, :, 2] = np.clip(nz / nlen * 0.5 + 0.5, 0, 1)

Image.fromarray((np.clip(out_alb, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king8/king8_albedo.png', optimize=True)
Image.fromarray((np.clip(out_orm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king8/king8_orm.png', optimize=True)
Image.fromarray((np.clip(out_nrm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king8/king8_normal.png', optimize=True)

man_path = 'public/assets/gallery/kings/king8/manifest.json'
man = json.load(open(man_path))
for entry in man['files']:
    if entry['path'] in (
        'public/assets/gallery/kings/king8/king8_albedo.png',
        'public/assets/gallery/kings/king8/king8_orm.png',
        'public/assets/gallery/kings/king8/king8_normal.png',
    ):
        data = open(entry['path'], 'rb').read()
        entry['bytes'] = len(data)
        entry['sha256'] = hashlib.sha256(data).hexdigest()
json.dump(man, open(man_path, 'w'), indent=2)
open(man_path, 'a').write('\n')
print("Saved v2 cracked matte carved lapis stone maps for King 8")
print("New normal std:", (out_nrm.std(axis=(0,1))*255).round(2))

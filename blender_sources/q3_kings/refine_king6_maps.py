import json, hashlib
import numpy as np
from PIL import Image, ImageFilter

H, W = 2048, 2048
alb = np.array(Image.open('/dev/shm/tmp-q3/king6-bake/orig_albedo.png').convert('RGB'), dtype=np.float32) / 255.0
orm = np.array(Image.open('/dev/shm/tmp-q3/king6-bake/orig_orm.png').convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open('/dev/shm/tmp-q3/king6-bake/orig_normal.png').convert('RGB'), dtype=np.float32) / 255.0

ao_bake = np.array(
    Image.open('/dev/shm/tmp-q3/king6-bake/king6_ao_bake.png').convert('L').resize((W, H), Image.Resampling.BILINEAR),
    dtype=np.float32
) / 255.0
z_bake = np.array(
    Image.open('/dev/shm/tmp-q3/king6-bake/king6_z_bake.png').convert('L').resize((W, H), Image.Resampling.BILINEAR),
    dtype=np.float32
) / 255.0
z_world = -2.8 + z_bake * 3.5

# Deterministic multi-scale procedural noise for carved limestone & hammered gold
rng = np.random.default_rng(606)
def make_noise(res, sigma=1.0):
    g = rng.standard_normal((res, res)).astype(np.float32)
    img = Image.fromarray(np.clip((g * 0.25 + 0.5) * 255, 0, 255).astype(np.uint8))
    if sigma > 0:
        img = img.filter(ImageFilter.GaussianBlur(radius=sigma))
    img = img.resize((W, H), Image.Resampling.BILINEAR)
    return (np.array(img, dtype=np.float32) / 255.0 - 0.5) * 2.0

n_coarse = make_noise(64, 1.2)
n_med    = make_noise(256, 1.0)
n_fine   = make_noise(1024, 0.5)
stone_grain = 0.45 * n_coarse + 0.35 * n_med + 0.20 * n_fine

# Masks
metal = orm[:, :, 2]
is_inlay = (metal < 0.45) & ((alb[:, :, 2] > alb[:, :, 0] + 0.05) | (alb[:, :, 1] > alb[:, :, 0] + 0.04))
is_pale_white = (alb[:, :, 0] > 0.72) & (alb[:, :, 1] > 0.68) & (alb[:, :, 2] > 0.62) & ((alb.max(axis=2) - alb.min(axis=2)) < 0.20)
is_crown = ((metal < 0.40) & (z_world > 0.06) & (~is_inlay)) | (is_pale_white & (metal < 0.40))
is_gold = (metal >= 0.45)

out_alb = alb.copy()
out_orm = orm.copy()
out_nrm = nrm.copy()

# 1. STEPPED ZIGGURAT CROWN:
# left_2 applies enamelSaturation=2.2 and saturation=1.5 to non-metals under warm torchlight.
# Therefore keep base limestone albedo very low-saturation warm-neutral ivory-grey [0.68, 0.66, 0.62]
# so under 2.2x enamelSaturation + torchlight it reads as carved warm travertine/limestone (like SR1 Anchor Kings 5-8),
# with crisp recessed Cycles AO step shadows [0.34, 0.33, 0.31] and subtle stone grain.
crown_ao = np.clip(ao_bake ** 1.75, 0.38, 1.0)
streaks = make_noise(128, 0.8)
grain_mod = 0.055 * stone_grain + 0.025 * streaks

stone_r = np.clip(0.68 + grain_mod, 0.35, 0.80)
stone_g = np.clip(0.66 + grain_mod * 0.98, 0.34, 0.78)
stone_b = np.clip(0.62 + grain_mod * 0.94, 0.32, 0.74)

cavity_r, cavity_g, cavity_b = 0.34, 0.33, 0.30
cr_r = cavity_r * (1.0 - crown_ao) + stone_r * crown_ao
cr_g = cavity_g * (1.0 - crown_ao) + stone_g * crown_ao
cr_b = cavity_b * (1.0 - crown_ao) + stone_b * crown_ao

out_alb[is_crown, 0] = cr_r[is_crown]
out_alb[is_crown, 1] = cr_g[is_crown]
out_alb[is_crown, 2] = cr_b[is_crown]

# Crown ORM: deep Cycles AO in R, rough carved limestone in G, non-metal 0 in B
out_orm[is_crown, 0] = np.clip(crown_ao[is_crown] * 0.95, 0.34, 0.96)
out_orm[is_crown, 1] = np.clip(0.86 + 0.07 * stone_grain[is_crown], 0.74, 0.96)
out_orm[is_crown, 2] = 0.0

# Subtle carved limestone micro-relief in normal map
gx = np.gradient(stone_grain, axis=1) * 0.75
gy = np.gradient(stone_grain, axis=0) * 0.75
nx = (out_nrm[:, :, 0] * 2.0 - 1.0) + gx * is_crown
ny = (out_nrm[:, :, 1] * 2.0 - 1.0) + gy * is_crown
nz = (out_nrm[:, :, 2] * 2.0 - 1.0)
nlen = np.sqrt(nx*nx + ny*ny + nz*nz + 1e-8)
out_nrm[is_crown, 0] = np.clip((nx / nlen * 0.5 + 0.5)[is_crown], 0, 1)
out_nrm[is_crown, 1] = np.clip((ny / nlen * 0.5 + 0.5)[is_crown], 0, 1)
out_nrm[is_crown, 2] = np.clip((nz / nlen * 0.5 + 0.5)[is_crown], 0, 1)

# 2. GOLD TORSO, SHOULDERS, ARMS, FACE & BODY:
# Rich burnished antique gold without pale cream washout, gentle extra taming on shoulders near Bay 2 torch.
torso_tame = 1.0 - 0.10 * np.exp(-((z_world + 0.78) / 0.42) ** 2)
gold_ao = np.clip(0.50 * orm[:, :, 0] + 0.50 * (ao_bake ** 1.35), 0.38, 1.0)
gold_patina = 0.80 + 0.20 * gold_ao + 0.03 * (0.5 * n_med + 0.5 * n_fine)

g_r = np.clip(alb[:, :, 0] * 0.81 * torso_tame * gold_patina, 0.0, 1.0)
g_g = np.clip(alb[:, :, 1] * 0.72 * torso_tame * gold_patina, 0.0, 1.0)
g_b = np.clip(alb[:, :, 2] * 0.52 * torso_tame * gold_patina, 0.0, 1.0)

out_alb[is_gold, 0] = g_r[is_gold]
out_alb[is_gold, 1] = g_g[is_gold]
out_alb[is_gold, 2] = g_b[is_gold]

out_orm[is_gold, 0] = np.clip(gold_ao[is_gold], 0.35, 0.98)
out_orm[is_gold, 1] = np.clip(orm[is_gold, 1] * 0.94 + (1.0 - gold_ao[is_gold]) * 0.15 + 0.03 * n_fine[is_gold], 0.28, 0.66)

# 3. CHEVRON INLAYS (turquoise & lapis): crisp recessed jewel inlay against antique gold
out_alb[is_inlay] = np.clip(alb[is_inlay] * 0.90, 0.0, 1.0)
out_orm[is_inlay, 0] = np.clip(0.55 * orm[is_inlay, 0] + 0.45 * (ao_bake[is_inlay] ** 1.5), 0.32, 0.95)

Image.fromarray((np.clip(out_alb, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king6/king6_albedo.png', optimize=True)
Image.fromarray((np.clip(out_orm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king6/king6_orm.png', optimize=True)
Image.fromarray((np.clip(out_nrm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king6/king6_normal.png', optimize=True)

man_path = 'public/assets/gallery/kings/king6/manifest.json'
man = json.load(open(man_path))
for entry in man['files']:
    if entry['path'] in (
        'public/assets/gallery/kings/king6/king6_albedo.png',
        'public/assets/gallery/kings/king6/king6_orm.png',
        'public/assets/gallery/kings/king6/king6_normal.png',
    ):
        data = open(entry['path'], 'rb').read()
        entry['bytes'] = len(data)
        entry['sha256'] = hashlib.sha256(data).hexdigest()
json.dump(man, open(man_path, 'w'), indent=2)
open(man_path, 'a').write('\n')
print(f"New crown mean RGB: {(out_alb[is_crown].mean(axis=0)*255).round(1)}")
print(f"New gold  mean RGB: {(out_alb[is_gold].mean(axis=0)*255).round(1)}")

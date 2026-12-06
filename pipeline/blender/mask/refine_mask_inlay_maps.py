import hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

root = Path("/home/user/workspace/repo")
src_dir = root / "public/assets/burial/mask"
out_base = root / "out/work/burial_mask_r1/trials"

albedo0 = np.asarray(Image.open(src_dir / "mask_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
normal0 = np.asarray(Image.open(src_dir / "mask_normal.png").convert("RGB"), dtype=np.float32) / 255.0
orm0    = np.asarray(Image.open(src_dir / "mask_orm.png").convert("RGB"), dtype=np.float32) / 255.0

H, W, _ = albedo0.shape
R, G, B = albedo0[..., 0], albedo0[..., 1], albedo0[..., 2]
AO0, ROUGH0, METAL0 = orm0[..., 0], orm0[..., 1], orm0[..., 2]

# Deterministic multi-frequency mineral noise (zero external deps, pure numpy)
rng = np.random.default_rng(1922)
def smooth_noise(scale, seed_offset=0):
    r = np.random.default_rng(1922 + seed_offset)
    small = r.random((H // scale, W // scale)).astype(np.float32)
    im = Image.fromarray((small * 255).astype(np.uint8)).resize((W, H), Image.Resampling.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0

n_coarse = smooth_noise(32, 1)
n_med    = smooth_noise(12, 2)
n_fine   = smooth_noise(4, 3)
mineral  = 0.45 * n_coarse + 0.35 * n_med + 0.20 * n_fine
# Fine dark mineral veins (thresholded ridge noise)
veins    = np.clip(1.0 - np.abs(n_med - 0.5) * 14.0, 0.0, 1.0) * (n_fine > 0.45)

# Pixel-exact UV segmentation of dielectric stone inlays ONLY (metalness < 0.35),
# excluding the white eye sclera/pupil box (y in 800..1040, x in 600..850) and eye-lines (y < 420, x < 1050)
yy, xx = np.mgrid[0:H, 0:W]
eye_box = (yy >= 780) & (yy <= 1060) & (xx >= 580) & (xx <= 880)
face_eyes = (yy < 450) & (xx < 1100)
inlay_zone = (METAL0 < 0.35) & (~eye_box) & (~face_eyes)

# Classify stones inside inlay_zone by original hue/value:
# 1) Turquoise: high G & B, low R (G > R + 0.12 and B > R + 0.12)
turq_mask = inlay_zone & (G > R + 0.10) & (B > R + 0.10)
# 2) Carnelian red: high R, low G & B (R > G + 0.18 and R > B + 0.18)
carn_mask = inlay_zone & (R > G + 0.18) & (R > B + 0.18)
# 3) Lapis blue: high B, lower R & G (B > R + 0.10 and B > G + 0.06 and not turq)
lapis_mask = inlay_zone & (B > R + 0.10) & (B > G + 0.05) & (~turq_mask)
# 4) Obsidian black: very dark dielectric tiles (R < 0.18 and G < 0.18 and B < 0.18)
obsid_mask = inlay_zone & (R < 0.18) & (G < 0.18) & (B < 0.18) & (~lapis_mask)

all_stones = turq_mask | carn_mask | lapis_mask | obsid_mask
print(f"Segmented inlay pixels: turq={int(turq_mask.sum())}, carn={int(carn_mask.sum())}, lapis={int(lapis_mask.sum())}, obsid={int(obsid_mask.sum())}")

# Distance inside each stone from its gold cloison rim (for crisp recessed bezel AO + normal bevel!)
dist_in = ndimage.distance_transform_edt(all_stones)
bezel_rim = all_stones & (dist_in <= 4.5)
bezel_ao_factor = np.where(all_stones, np.clip(0.42 + 0.58 * (dist_in / 5.5), 0.42, 1.0), 1.0)
# Subtle outer gold rim lip darkening (1-2px right outside stone edge)
dist_out = ndimage.distance_transform_edt(~all_stones)
gold_lip = (~all_stones) & (dist_out <= 2.5) & (METAL0 > 0.5) & (~eye_box) & (~face_eyes)

def save_trial(name, alb, nrm, orm):
    d = out_base / name
    d.mkdir(parents=True, exist_ok=True)
    for fn, arr in [("mask_albedo.png", alb), ("mask_normal.png", nrm), ("mask_orm.png", orm)]:
        im = Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB")
        im.save(d / fn, optimize=True)
        print(f"  {name}/{fn}: {(d/fn).stat().st_size} B")

# === TRIAL A (FAILED TAKE): Over-brightened, saturated painted stones without bezel depth or mineral wear ===
albA = albedo0.copy()
ormA = orm0.copy()
albA[turq_mask]  = np.stack([np.full(turq_mask.sum(), 0.18), np.full(turq_mask.sum(), 0.78), np.full(turq_mask.sum(), 0.88)], axis=-1)
albA[carn_mask]  = np.stack([np.full(carn_mask.sum(), 0.88), np.full(carn_mask.sum(), 0.16), np.full(carn_mask.sum(), 0.10)], axis=-1)
albA[lapis_mask] = np.stack([np.full(lapis_mask.sum(), 0.18), np.full(lapis_mask.sum(), 0.36), np.full(lapis_mask.sum(), 0.92)], axis=-1)
ormA[all_stones, 1] = 0.16  # overly glossy plastic
save_trial("trial_a_failed_bright", albA, normal0.copy(), ormA)

# === TRIAL B (KEPT CANDIDATE): Authentic aged mineral inlays + recessed gold cloison bezel AO & bevel ===
albB = albedo0.copy()
ormB = orm0.copy()
nrmB = normal0.copy()

# 1) Aged desert turquoise (tame neon green under 2250K firelight -> dusty slate-teal with dark matrix veins)
m_t = mineral[turq_mask]
v_t = veins[turq_mask]
albB[turq_mask, 0] = np.clip(0.11 + 0.06 * m_t - 0.05 * v_t, 0.03, 0.25)
albB[turq_mask, 1] = np.clip(0.32 + 0.11 * m_t - 0.14 * v_t, 0.10, 0.48)
albB[turq_mask, 2] = np.clip(0.46 + 0.14 * m_t - 0.16 * v_t, 0.18, 0.66)
ormB[turq_mask, 1] = np.clip(0.40 + 0.14 * (1.0 - m_t) + 0.12 * v_t, 0.34, 0.65)

# 2) Deep oxblood carnelian jasper (tame neon fire-engine red -> rich dark mineral carnelian with warm banding)
m_c = mineral[carn_mask]
v_c = veins[carn_mask]
albB[carn_mask, 0] = np.clip(0.36 + 0.14 * m_c - 0.12 * v_c, 0.16, 0.56)
albB[carn_mask, 1] = np.clip(0.065 + 0.035 * m_c - 0.03 * v_c, 0.02, 0.13)
albB[carn_mask, 2] = np.clip(0.045 + 0.020 * m_c - 0.02 * v_c, 0.015, 0.09)
ormB[carn_mask, 1] = np.clip(0.34 + 0.12 * (1.0 - m_c) + 0.10 * v_c, 0.28, 0.56)

# 3) Royal ultramarine lapis lazuli (clear blue separation from obsidian under 2250K firelight + subtle pyrite flecks)
m_l = mineral[lapis_mask]
v_l = veins[lapis_mask]
pyrite = (n_fine[lapis_mask] > 0.90).astype(np.float32) * 0.18
albB[lapis_mask, 0] = np.clip(0.065 + 0.035 * m_l + 0.35 * pyrite, 0.03, 0.30)
albB[lapis_mask, 1] = np.clip(0.145 + 0.070 * m_l + 0.28 * pyrite - 0.04 * v_l, 0.06, 0.35)
albB[lapis_mask, 2] = np.clip(0.440 + 0.160 * m_l - 0.08 * v_l, 0.22, 0.68)
ormB[lapis_mask, 1] = np.clip(0.28 + 0.10 * (1.0 - m_l), 0.24, 0.44)

# 4) Glossy volcanic obsidian tiles (crisp contrast vs lapis by both dark value and low roughness)
m_o = mineral[obsid_mask]
albB[obsid_mask, 0] = 0.025 + 0.015 * m_o
albB[obsid_mask, 1] = 0.028 + 0.015 * m_o
albB[obsid_mask, 2] = 0.038 + 0.020 * m_o
ormB[obsid_mask, 1] = np.clip(0.14 + 0.06 * m_o, 0.12, 0.24)

# 5) Recessed gold cloison bezel cavity AO & normal bevel right along stone perimeters
ormB[..., 0] = np.where(all_stones, ormB[..., 0] * bezel_ao_factor, ormB[..., 0])
ormB[..., 0] = np.where(gold_lip, ormB[..., 0] * 0.78, ormB[..., 0])
albB[bezel_rim] *= (0.72 + 0.28 * (dist_in[bezel_rim, None] / 4.5))

# Compute gentle recessed normal bevel from smoothed stone heightfield
height = np.where(all_stones, -np.clip(dist_in / 4.0, 0.0, 1.0), 0.0).astype(np.float32)
height = ndimage.gaussian_filter(height, sigma=1.1)
gy, gx = np.gradient(height)
# Blend bezel slope into existing tangent-space normal map only on the bevel band
bevel_band = (dist_in > 0.0) & (dist_in <= 6.0) | gold_lip
nx = (nrmB[..., 0] * 2.0 - 1.0) - np.where(bevel_band, gx * 0.75, 0.0)
ny = (nrmB[..., 1] * 2.0 - 1.0) + np.where(bevel_band, gy * 0.75, 0.0)
nz = (nrmB[..., 2] * 2.0 - 1.0)
nlen = np.sqrt(nx*nx + ny*ny + nz*nz) + 1e-8
nrmB[..., 0] = (nx / nlen) * 0.5 + 0.5
nrmB[..., 1] = (ny / nlen) * 0.5 + 0.5
nrmB[..., 2] = (nz / nlen) * 0.5 + 0.5

save_trial("trial_b_mineral_inlay", albB, nrmB, ormB)

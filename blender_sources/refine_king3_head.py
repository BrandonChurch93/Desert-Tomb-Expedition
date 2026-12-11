import json, hashlib
import numpy as np
from PIL import Image, ImageFilter

def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def inpaint_mask(arr, hole_mask, valid_mask, iters=32):
    """Iterative neighbor-mean diffusion from valid non-hole pixels into hole_mask."""
    out = arr.copy()
    H, W = hole_mask.shape
    known = valid_mask & (~hole_mask)
    for _ in range(iters):
        acc = np.zeros_like(out)
        cnt = np.zeros((H, W, 1), dtype=np.float32) if out.ndim == 3 else np.zeros((H, W), dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
            k_sh = np.roll(np.roll(known, dy, axis=0), dx, axis=1)
            r_sh = np.roll(np.roll(out, dy, axis=0), dx, axis=1)
            w = 1.0 if (dy == 0 or dx == 0) else 0.7
            if out.ndim == 3:
                acc += r_sh * (k_sh[:, :, None] * w)
                cnt += k_sh[:, :, None] * w
            else:
                acc += r_sh * (k_sh * w)
                cnt += k_sh * w
        has_n = (cnt[:, :, 0] > 0) if out.ndim == 3 else (cnt > 0)
        fill = hole_mask & (~known) & has_n
        if not fill.any():
            break
        out[fill] = acc[fill] / cnt[fill]
        known[fill] = True
    return out

# 1. HEAL BLACK FACE/CHEEK SEAM IN ALL FOUR BAKED FIRE MAPS (UV1)
p1_raw = Image.open('/dev/shm/tmp-q3/king3-bake/king3_pos_uv1.png').convert('RGB')
fire_files = [
    'public/assets/gallery/kings/king3/fires_left_3.png',
    'public/assets/gallery/kings/king3/fires_left_4.png',
    'public/assets/gallery/kings/king3/fires_right_3.png',
    'public/assets/gallery/kings/king3/fires_right_4.png',
]

for fpath in fire_files:
    img = Image.open(fpath).convert('RGBA')
    arr = np.array(img, dtype=np.float32) / 255.0
    H, W = arr.shape[:2]
    p1 = srgb_to_lin(np.array(p1_raw.resize((W, H), Image.Resampling.NEAREST), dtype=np.float32) / 255.0)
    valid1 = p1.sum(axis=2) > 0.01
    face_zone = valid1 & (p1[:, :, 2] > 0.73) & (p1[:, :, 2] < 0.86)
    lum = arr[:, :, :3].max(axis=2)
    black_hole = face_zone & (lum < 0.02)
    n_holes = int(black_hole.sum())
    if n_holes > 0:
        rgb = inpaint_mask(arr[:, :, :3], black_hole, valid1 & (lum >= 0.02), iters=28)
        healed_blur = np.array(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=1.5)), dtype=np.float32) / 255.0
        hole_dil = np.array(Image.fromarray((black_hole * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
        blend_mask = black_hole | (hole_dil & face_zone)
        arr[blend_mask, :3] = 0.65 * rgb[blend_mask] + 0.35 * healed_blur[blend_mask]
        Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).save(fpath, optimize=True)
    print(f"Healed {n_holes} pitch-black face seam texels in {fpath}")

# 2. BURNISH SUNBURST CROWN DOME & SPIKES + INPAINT RIGHT-CHEEK DIAGONAL SCRATCH (UV0)
alb = np.array(Image.open('public/assets/gallery/kings/king3/maps/king3_albedo.png').convert('RGB'), dtype=np.float32) / 255.0
orm = np.array(Image.open('public/assets/gallery/kings/king3/maps/king3_orm.png').convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open('public/assets/gallery/kings/king3/maps/king3_normal.png').convert('RGB'), dtype=np.float32) / 255.0
H, W = alb.shape[:2]

p0 = srgb_to_lin(np.array(Image.open('/dev/shm/tmp-q3/king3-bake/king3_pos_uv0.png').convert('RGB').resize((W, H), Image.Resampling.NEAREST), dtype=np.float32) / 255.0)
valid0 = p0.sum(axis=2) > 0.01

# Smooth crown mask: ramps from z=0.805 (crown brow dome) to z=0.835 (all sunburst spikes)
z_crown = np.clip((p0[:, :, 2] - 0.805) / 0.030, 0.0, 1.0) * valid0.astype(np.float32)

rng = np.random.default_rng(307)
def make_noise(res, sigma=1.0):
    g = rng.standard_normal((res, res)).astype(np.float32)
    img = Image.fromarray(np.clip((g * 0.25 + 0.5) * 255, 0, 255).astype(np.uint8))
    if sigma > 0:
        img = img.filter(ImageFilter.GaussianBlur(radius=sigma))
    img = img.resize((W, H), Image.Resampling.BILINEAR)
    return (np.array(img, dtype=np.float32) / 255.0 - 0.5) * 2.0

n_patina = make_noise(96, 1.1)
n_hammer = make_noise(280, 0.9)
n_fine   = make_noise(720, 0.5)
hammer = 0.35 * n_patina + 0.42 * n_hammer + 0.23 * n_fine

target_r = np.clip(alb[:, :, 0] * 0.72 * (1.0 + 0.14 * hammer), 0.0, 1.0)
target_g = np.clip(alb[:, :, 1] * 0.64 * (1.0 + 0.14 * hammer), 0.0, 1.0)
target_b = np.clip(alb[:, :, 2] * 0.48 * (1.0 + 0.12 * hammer), 0.0, 1.0)

out_alb = alb.copy()
out_orm = orm.copy()
out_nrm = nrm.copy()

out_alb[:, :, 0] = alb[:, :, 0] * (1.0 - z_crown) + target_r * z_crown
out_alb[:, :, 1] = alb[:, :, 1] * (1.0 - z_crown) + target_g * z_crown
out_alb[:, :, 2] = alb[:, :, 2] * (1.0 - z_crown) + target_b * z_crown

crown_ao = np.clip(orm[:, :, 0] * (0.82 + 0.14 * n_patina), 0.22, 0.92)
crown_rough = np.clip(0.40 + 0.10 * hammer, 0.28, 0.58)
crown_metal = np.clip(np.maximum(orm[:, :, 2], 0.86), 0.84, 0.96)

out_orm[:, :, 0] = orm[:, :, 0] * (1.0 - z_crown) + crown_ao * z_crown
out_orm[:, :, 1] = orm[:, :, 1] * (1.0 - z_crown) + crown_rough * z_crown
out_orm[:, :, 2] = orm[:, :, 2] * (1.0 - z_crown) + crown_metal * z_crown

gx = np.gradient(hammer, axis=1) * 2.2 * z_crown
gy = np.gradient(hammer, axis=0) * 2.2 * z_crown
nx = (nrm[:, :, 0] * 2.0 - 1.0) - gx
ny = (nrm[:, :, 1] * 2.0 - 1.0) - gy
nz = (nrm[:, :, 2] * 2.0 - 1.0)
nlen = np.sqrt(nx*nx + ny*ny + nz*nz + 1e-8)
out_nrm[:, :, 0] = np.clip(nx / nlen * 0.5 + 0.5, 0, 1)
out_nrm[:, :, 1] = np.clip(ny / nlen * 0.5 + 0.5, 0, 1)
out_nrm[:, :, 2] = np.clip(nz / nlen * 0.5 + 0.5, 0, 1)

# Completely inpaint the thin diagonal dark scratch on King 3's right cheek (front-left of face, below eye, lateral of nose)
# Front right cheek: x in 0.36..0.485, z in 0.745..0.798, y < 0.50
rc = valid0 & (p0[:, :, 0] > 0.35) & (p0[:, :, 0] < 0.485) & (p0[:, :, 2] > 0.745) & (p0[:, :, 2] < 0.798) & (p0[:, :, 1] < 0.50)
scratch = rc & ((out_alb.mean(axis=2) < 0.45) | (out_orm[:, :, 0] < 0.34))
# Dilate by 2px inside rc to catch anti-aliased dark scratch rim
scratch_dil = (np.array(Image.fromarray((scratch * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0) & rc
n_scr = int(scratch_dil.sum())
if n_scr > 0:
    clean_rc = valid0 & (~scratch_dil) & (out_alb.mean(axis=2) >= 0.46) & (out_orm[:, :, 0] >= 0.36)
    out_alb = inpaint_mask(out_alb, scratch_dil, clean_rc, iters=32)
    out_orm = inpaint_mask(out_orm, scratch_dil, clean_rc, iters=32)
    out_nrm = inpaint_mask(out_nrm, scratch_dil, clean_rc, iters=32)
    print(f"Inpainted {n_scr} right-cheek diagonal scratch texels across albedo/orm/normal")

Image.fromarray((np.clip(out_alb, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_albedo.png', optimize=True)
Image.fromarray((np.clip(out_orm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_orm.png', optimize=True)
Image.fromarray((np.clip(out_nrm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_normal.png', optimize=True)

man_path = 'public/assets/gallery/kings/king3/manifest.json'
man = json.load(open(man_path))
updated = {
    'public/assets/gallery/kings/king3/maps/king3_albedo.png',
    'public/assets/gallery/kings/king3/maps/king3_orm.png',
    'public/assets/gallery/kings/king3/maps/king3_normal.png',
    *fire_files,
}
for entry in man['files']:
    if entry['path'] in updated:
        data = open(entry['path'], 'rb').read()
        entry['bytes'] = len(data)
        entry['sha256'] = hashlib.sha256(data).hexdigest()
json.dump(man, open(man_path, 'w'), indent=2)
open(man_path, 'a').write('\n')

crown_m = z_crown > 0.5
print("Crown v2 alb mean:", (out_alb[crown_m].mean(axis=0)*255).round(1), "orm mean:", (out_orm[crown_m].mean(axis=0)*255).round(1))

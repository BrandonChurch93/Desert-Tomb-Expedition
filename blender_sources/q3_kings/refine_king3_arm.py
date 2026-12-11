import json, hashlib
import numpy as np
from PIL import Image, ImageFilter

def srgb_to_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

H, W = 2048, 2048
alb = np.array(Image.open('/dev/shm/tmp-q3/king3-bake/orig_albedo.png').convert('RGB'), dtype=np.float32) / 255.0
orm = np.array(Image.open('/dev/shm/tmp-q3/king3-bake/orig_orm.png').convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open('/dev/shm/tmp-q3/king3-bake/orig_normal.png').convert('RGB'), dtype=np.float32) / 255.0

ao_bake = np.array(
    Image.open('/dev/shm/tmp-q3/king3-bake/king3_ao_bake.png').convert('L').resize((W, H), Image.Resampling.BILINEAR),
    dtype=np.float32
) / 255.0
pos0 = srgb_to_linear(np.array(
    Image.open('/dev/shm/tmp-q3/king3-bake/king3_pos_uv0.png').convert('RGB').resize((W, H), Image.Resampling.BILINEAR),
    dtype=np.float32
) / 255.0)

# Decode true linear world XYZ: X in [-0.7, 0.7], Y in [-0.7, 0.4], Z in [0.0, 3.5]
wx = -0.7 + pos0[:, :, 0] * 1.4
wy = -0.7 + pos0[:, :, 1] * 1.1
wz = pos0[:, :, 2] * 3.5

# Deterministic multi-scale hammered-metal relief noise
rng = np.random.default_rng(303)
def make_noise(res, sigma=1.0):
    g = rng.standard_normal((res, res)).astype(np.float32)
    img = Image.fromarray(np.clip((g * 0.25 + 0.5) * 255, 0, 255).astype(np.uint8))
    if sigma > 0:
        img = img.filter(ImageFilter.GaussianBlur(radius=sigma))
    img = img.resize((W, H), Image.Resampling.BILINEAR)
    return (np.array(img, dtype=np.float32) / 255.0 - 0.5) * 2.0

n_coarse = make_noise(96, 1.1)
n_med    = make_noise(320, 0.9)
n_fine   = make_noise(1024, 0.45)
hammer = 0.40 * n_coarse + 0.40 * n_med + 0.20 * n_fine

# 1. Right arm & shoulder mask (-X side, viewer's left: wx < -0.22, wz in [1.62, 2.58])
# Exclude background black (pos0 == 0 -> wz == 0)
wx_fade = np.clip((-0.22 - wx) / 0.08, 0.0, 1.0)
wz_fade = np.clip((wz - 1.62) / 0.08, 0.0, 1.0) * np.clip((2.58 - wz) / 0.08, 0.0, 1.0)
is_gold = (orm[:, :, 2] > 0.45).astype(np.float32)
arm_w = wx_fade * wz_fade * is_gold
print(f"Right arm mask coverage: {100*(arm_w > 0.1).mean():.2f}% ({(arm_w > 0.1).sum()} px)")

# 2. Elbow crease patch (-X elbow: wx < -0.36, wy in [-0.22, 0.14], wz in [1.76, 1.98])
ex = np.clip((-0.36 - wx) / 0.06, 0.0, 1.0)
ez = np.exp(-((wz - 1.88) / 0.06) ** 2)
ey = np.clip((0.14 - wy) / 0.06, 0.0, 1.0) * np.clip((wy - (-0.22)) / 0.06, 0.0, 1.0)
elbow_w = ex * ey * ez * is_gold
print(f"Right elbow mask coverage: {100*(elbow_w > 0.1).mean():.2f}% ({(elbow_w > 0.1).sum()} px)")

out_alb = alb.copy()
out_orm = orm.copy()
out_nrm = nrm.copy()

# Heal dark elbow crease AO/albedo
clean_ao = np.maximum(orm[:, :, 0], ao_bake * 0.94)
out_orm[:, :, 0] = orm[:, :, 0] * (1.0 - elbow_w) + np.clip(clean_ao, 0.48, 0.98) * elbow_w

alb_lum = alb.mean(axis=2)
dark_seam = np.clip((0.46 - alb_lum) / 0.25, 0.0, 1.0) * elbow_w
heal_r, heal_g, heal_b = 0.66, 0.50, 0.24
out_alb[:, :, 0] = out_alb[:, :, 0] * (1.0 - dark_seam) + heal_r * dark_seam
out_alb[:, :, 1] = out_alb[:, :, 1] * (1.0 - dark_seam) + heal_g * dark_seam
out_alb[:, :, 2] = out_alb[:, :, 2] * (1.0 - dark_seam) + heal_b * dark_seam

# Transform soft clay-looking -X right arm into sculpted hammered antique bronze-gold:
# Deepen pale cream-yellow albedo so it drops below the flat kneeCeiling clip and shows bronze-to-gold rolloff
arm_ao = np.clip(0.25 * out_orm[:, :, 0] + 0.75 * (ao_bake ** 1.65), 0.30, 0.98)
patina = 0.72 + 0.28 * arm_ao + 0.055 * hammer

target_r = np.clip(out_alb[:, :, 0] * 0.76 * patina, 0.0, 1.0)
target_g = np.clip(out_alb[:, :, 1] * 0.66 * patina, 0.0, 1.0)
target_b = np.clip(out_alb[:, :, 2] * 0.46 * patina, 0.0, 1.0)

out_alb[:, :, 0] = out_alb[:, :, 0] * (1.0 - arm_w) + target_r * arm_w
out_alb[:, :, 1] = out_alb[:, :, 1] * (1.0 - arm_w) + target_g * arm_w
out_alb[:, :, 2] = out_alb[:, :, 2] * (1.0 - arm_w) + target_b * arm_w

out_orm[:, :, 0] = out_orm[:, :, 0] * (1.0 - arm_w) + arm_ao * arm_w
target_rough = np.clip(0.29 + (1.0 - arm_ao) * 0.26 + 0.06 * hammer, 0.24, 0.64)
out_orm[:, :, 1] = out_orm[:, :, 1] * (1.0 - arm_w) + target_rough * arm_w
out_orm[:, :, 2] = out_orm[:, :, 2] * (1.0 - arm_w) + (230.0 / 255.0) * arm_w

# Crisp hammered bronze normal micro-relief
gx = np.gradient(hammer, axis=1) * 1.9
gy = np.gradient(hammer, axis=0) * 1.9
nx = (out_nrm[:, :, 0] * 2.0 - 1.0) + gx * arm_w
ny = (out_nrm[:, :, 1] * 2.0 - 1.0) + gy * arm_w
nz = (out_nrm[:, :, 2] * 2.0 - 1.0)
nlen = np.sqrt(nx*nx + ny*ny + nz*nz + 1e-8)
out_nrm[:, :, 0] = np.clip(nx / nlen * 0.5 + 0.5, 0, 1)
out_nrm[:, :, 1] = np.clip(ny / nlen * 0.5 + 0.5, 0, 1)
out_nrm[:, :, 2] = np.clip(nz / nlen * 0.5 + 0.5, 0, 1)

m_arm = arm_w > 0.5
print(f"Right arm albedo before: {(alb[m_arm].mean(0)*255).round(1)} -> after: {(out_alb[m_arm].mean(0)*255).round(1)}")
print(f"Right arm ORM    before: {(orm[m_arm].mean(0)*255).round(1)} -> after: {(out_orm[m_arm].mean(0)*255).round(1)}")

Image.fromarray((np.clip(out_alb, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_albedo.png', optimize=True)
Image.fromarray((np.clip(out_orm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_orm.png', optimize=True)
Image.fromarray((np.clip(out_nrm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_normal.png', optimize=True)

# 3. Heal the pitch-black [0, 0, 0, 1] baked elbow-slit pixels in fires_left_3.png on UVMap.001!
fire_img = Image.open('/dev/shm/tmp-q3/king3-bake/orig_fires_left_3.png').convert('RGBA')
FW, FH = fire_img.size
fire = np.array(fire_img, dtype=np.float32)
pos1 = srgb_to_linear(np.array(
    Image.open('/dev/shm/tmp-q3/king3-bake/king3_pos_uv1.png').convert('RGB').resize((FW, FH), Image.Resampling.BILINEAR),
    dtype=np.float32
) / 255.0)
f_wx = -0.7 + pos1[:, :, 0] * 1.4
f_wy = -0.7 + pos1[:, :, 1] * 1.1
f_wz = pos1[:, :, 2] * 3.5

in_elbow = (f_wx < -0.36) & (f_wy < 0.14) & (f_wy > -0.22) & (f_wz > 1.76) & (f_wz < 2.00)
# Expand in_elbow slightly by 3px in UV1 to catch margin texels around the black slit
in_elbow_dil = np.array(Image.fromarray((in_elbow * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
is_black_fire = in_elbow_dil & ((fire[:, :, :3].max(axis=2) < 60) | (fire[:, :, 3] < 20))
print(f"in_elbow UV1 px: {in_elbow.sum()}, black elbow-slit px to heal: {is_black_fire.sum()}")
if is_black_fire.any():
    valid = ((fire[:, :, :3].max(axis=2) >= 60) & (fire[:, :, 3] >= 20)).astype(np.float32)
    filled = fire.copy()
    # Iterative 3x3 neighbor dilation in pure numpy (exact, fast, no PIL mode issues)
    for _ in range(18):
        still_bad = is_black_fire & (valid < 0.5)
        if not still_bad.any():
            break
        # 8-neighbor average of valid pixels
        acc = np.zeros_like(filled)
        wsum = np.zeros((FH, FW), dtype=np.float32)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy == 0 and dx == 0:
                    continue
                sh_v = np.roll(np.roll(valid, dy, axis=0), dx, axis=1)
                sh_f = np.roll(np.roll(filled, dy, axis=0), dx, axis=1)
                acc += sh_f * sh_v[:, :, None]
                wsum += sh_v
        can_fill = still_bad & (wsum > 0.5)
        filled[can_fill] = acc[can_fill] / wsum[can_fill, None]
        valid[can_fill] = 1.0
    Image.fromarray(np.clip(filled, 0, 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/fires_left_3.png', optimize=True)
    print(f"Healed {is_black_fire.sum()} black -X elbow-slit pixels in fires_left_3.png")

man_path = 'public/assets/gallery/kings/king3/manifest.json'
man = json.load(open(man_path))
updated_paths = {
    'public/assets/gallery/kings/king3/king3.glb',
    'public/assets/gallery/kings/king3/maps/king3_albedo.png',
    'public/assets/gallery/kings/king3/maps/king3_orm.png',
    'public/assets/gallery/kings/king3/maps/king3_normal.png',
    'public/assets/gallery/kings/king3/fires_left_3.png',
}
for entry in man['files']:
    if entry['path'] in updated_paths:
        data = open(entry['path'], 'rb').read()
        entry['bytes'] = len(data)
        entry['sha256'] = hashlib.sha256(data).hexdigest()
json.dump(man, open(man_path, 'w'), indent=2)
open(man_path, 'a').write('\n')
print("Updated manifest.json")

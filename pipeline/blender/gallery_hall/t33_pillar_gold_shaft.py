import hashlib, json
import numpy as np
from PIL import Image

BASE = "public/assets/gallery/architecture"
ORIG = "pipeline/blender/gallery_hall/inputs/t33_orig"

alb_orig = np.array(Image.open(f"{ORIG}/pillar_albedo.png"), dtype=np.float32) / 255.0
nrm_orig = np.array(Image.open(f"{ORIG}/pillar_normal.png"), dtype=np.float32) / 255.0
orm_orig = np.array(Image.open(f"{ORIG}/pillar_orm.png"), dtype=np.float32) / 255.0
H, W, _ = alb_orig.shape  # 2048 x 1024

def periodic_x_noise(H, W, fx, fy, seed):
    rng = np.random.default_rng(seed)
    g = rng.standard_normal((fy, fx)).astype(np.float32)
    ys = np.linspace(0, fy, H, endpoint=False)
    xs = np.linspace(0, fx, W, endpoint=False)
    y0 = np.floor(ys).astype(int) % fy
    x0 = np.floor(xs).astype(int) % fx
    y1 = (y0 + 1) % fy
    x1 = (x0 + 1) % fx
    ty = ys - np.floor(ys)
    tx = xs - np.floor(xs)
    ty = ty * ty * (3.0 - 2.0 * ty)
    tx = tx * tx * (3.0 - 2.0 * tx)
    c00 = g[np.ix_(y0, x0)]
    c10 = g[np.ix_(y0, x1)]
    c01 = g[np.ix_(y1, x0)]
    c11 = g[np.ix_(y1, x1)]
    top = c00 * (1 - tx[None, :]) + c10 * tx[None, :]
    bot = c01 * (1 - tx[None, :]) + c11 * tx[None, :]
    return top * (1 - ty[:, None]) + bot * ty[:, None]

# Smooth mask strictly over the middle gilded shaft (rows 774..1400)
rows = np.arange(H, dtype=np.float32)
top_edge = np.clip((rows - 774.0) / 18.0, 0.0, 1.0)
bot_edge = np.clip((1400.0 - rows) / 18.0, 0.0, 1.0)
shaft_mask = (top_edge * bot_edge)[:, None]
shaft_mask = shaft_mask * shaft_mask * (3.0 - 2.0 * shaft_mask)

# Hammered gold-leaf micro-facets (isotropic dimples + subtle vertical burnish + fine grain)
hammer_broad = (
    0.45 * periodic_x_noise(H, W, 16, 32, 3301)
    + 0.35 * periodic_x_noise(H, W, 32, 64, 3307)
    + 0.20 * periodic_x_noise(H, W, 64, 128, 3313)
)
hammer_dimples = (
    0.55 * periodic_x_noise(H, W, 48, 96, 3319)
    + 0.45 * periodic_x_noise(H, W, 96, 192, 3323)
)
# Subtle vertical hand-burnishing strokes
vert_burnish = (
    0.6 * periodic_x_noise(H, W, 96, 16, 3329)
    + 0.4 * periodic_x_noise(H, W, 192, 32, 3331)
)
# Subtle horizontal gold-leaf sheet / stone-drum seam joints (2 main drum seams + 2 faint leaf seams)
xs_1d = np.arange(W, dtype=np.float32)
wobble1 = 1.6 * np.sin(2.0 * np.pi * xs_1d / W * 3.0 + 0.7) + 0.9 * np.cos(2.0 * np.pi * xs_1d / W * 7.0 + 1.9)
wobble2 = 1.5 * np.sin(2.0 * np.pi * xs_1d / W * 4.0 + 2.1) + 0.8 * np.cos(2.0 * np.pi * xs_1d / W * 9.0 + 0.4)

d1 = np.abs(rows[:, None] - (982.0 + wobble1[None, :]))
d2 = np.abs(rows[:, None] - (1190.0 + wobble2[None, :]))
d_seam = np.minimum(d1, d2)

# Narrow V-groove recession + tiny worn-bevel shoulder on either side
seam_groove = np.exp(-((d_seam / 2.2) ** 2))
seam_chip = np.clip(0.5 + 0.5 * periodic_x_noise(H, W, 64, 128, 3343), 0.25, 1.0)
seam_depth = seam_groove * (0.65 + 0.35 * seam_chip)
seam_bevel = np.exp(-(((d_seam - 4.2) / 2.6) ** 2)) * 0.42

# 1. Normal map update on shaft
nx0 = nrm_orig[:, :, 0] * 2.0 - 1.0
ny0 = nrm_orig[:, :, 1] * 2.0 - 1.0
nz0 = np.maximum(nrm_orig[:, :, 2] * 2.0 - 1.0, 0.1)

height = (
    hammer_broad * 0.28
    + hammer_dimples * 0.36
    + vert_burnish * 0.18
    - seam_depth * 1.45
    + seam_bevel * 0.35
) * shaft_mask

# Periodic X gradient, clamped Y gradient
dh_dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
dh_dy = np.zeros_like(height)
dh_dy[1:-1, :] = (height[2:, :] - height[:-2, :]) * 0.5

strength = 1.9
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
Image.fromarray(nrm_out, mode="RGB").save(f"{BASE}/maps/pillar_normal.png", optimize=True)

# 2. Albedo update on shaft: subtly warmer antique gold + dark tarnish/dust in drum seams + worn bevel glint
alb = alb_orig.copy()
# Warm antique-gold shift (tiny R boost, tiny B trim to remove greenish-grey cast)
warm_mult = np.array([1.05, 1.01, 0.90], dtype=np.float32)
patina = 1.0 + hammer_broad * 0.055 + vert_burnish * 0.025 + seam_bevel * 0.10
shaft_alb = alb_orig * warm_mult[None, None, :] * patina[:, :, None]
# Darken inside the two horizontal drum joints
shaft_alb *= (1.0 - seam_depth[:, :, None] * 0.48)
alb_out = alb_orig * (1.0 - shaft_mask[:, :, None]) + shaft_alb * shaft_mask[:, :, None]
alb_out = np.clip(alb_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(alb_out, mode="RGB").save(f"{BASE}/maps/pillar_albedo.png", optimize=True)

# 3. ORM update on shaft: subtle hammered roughness variation + matte/AO inside drum seams
orm = orm_orig.copy()
# R = AO, G = Roughness, B = Metalness
ao = orm[:, :, 0] * (1.0 - seam_depth * shaft_mask * 0.45)
rough = np.clip(
    orm[:, :, 1]
    + shaft_mask * (hammer_broad * 0.045 + hammer_dimples * 0.030 + seam_depth * 0.34 - seam_bevel * 0.05),
    0.15, 0.95
)
metal = np.clip(
    orm[:, :, 2] - shaft_mask * (seam_depth * 0.55 + np.clip(-hammer_broad, 0, 1) * 0.06),
    0.05, 0.96
)
orm_out = np.stack([ao, rough, metal], axis=-1)
orm_out = np.clip(orm_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(orm_out, mode="RGB").save(f"{BASE}/maps/pillar_orm.png", optimize=True)

# Update manifest.json
mpath = f"{BASE}/manifest.json"
with open(mpath) as f:
    man = json.load(f)
total_bytes = 0
updated = {
    f"{BASE}/maps/pillar_albedo.png",
    f"{BASE}/maps/pillar_normal.png",
    f"{BASE}/maps/pillar_orm.png",
}
for entry in man["files"]:
    p = entry["path"]
    if p in updated:
        data = open(p, "rb").read()
        entry["bytes"] = len(data)
        entry["sha256"] = hashlib.sha256(data).hexdigest()
    total_bytes += entry["bytes"]
man["bytes"] = total_bytes
with open(mpath, "w") as f:
    json.dump(man, f, indent=2)
    f.write("\n")

print("Shaft rows 896..1280 nrm_xy_std:", nrm_out[896:1280,:,:2].std(axis=(0,1)).round(1))
print("Shaft rows 896..1280 alb mean:", alb_out[896:1280].mean(axis=(0,1)).round(1))
print("Shaft rows 896..1280 orm mean:", orm_out[896:1280].mean(axis=(0,1)).round(1))

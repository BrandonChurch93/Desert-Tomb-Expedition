# STATUS: does not reproduce: seed not saved — remake differs from the asset of record
# Fixed seeds (3701..3705) are used for deterministic re-runs; the map file
# (public/assets/gallery/architecture/maps/plinth_{albedo,normal,orm}.png) stays the asset of record.
# Trial 37 (f1db5081) reproduces with max_diff = 0, but the subsequent inline Trial 40
# (880787b5) bevel/chamfer pass did not save its PRNG seed; bounded seed search returned "not found".
import hashlib, json
import numpy as np
from PIL import Image

BASE = "public/assets/gallery/architecture"
ORIG = "pipeline/blender/gallery_hall/inputs/t37_orig"

def tile_fbm(H, W, octaves, seed):
    rng = np.random.default_rng(seed)
    acc = np.zeros((H, W), dtype=np.float32)
    amp_sum = 0.0
    for fx_n, fy_n, amp in octaves:
        grid = rng.standard_normal((fy_n, fx_n)).astype(np.float32)
        ys = np.linspace(0, fy_n, H, endpoint=False)
        xs = np.linspace(0, fx_n, W, endpoint=False)
        y0 = np.floor(ys).astype(int) % fy_n
        x0 = np.floor(xs).astype(int) % fx_n
        y1 = (y0 + 1) % fy_n
        x1 = (x0 + 1) % fx_n
        fy = ys - np.floor(ys); fy = fy * fy * (3 - 2 * fy)
        fx = xs - np.floor(xs); fx = fx * fx * (3 - 2 * fx)
        v = (
            (grid[np.ix_(y0, x0)] * (1 - fx[None, :]) + grid[np.ix_(y0, x1)] * fx[None, :]) * (1 - fy[:, None])
            + (grid[np.ix_(y1, x0)] * (1 - fx[None, :]) + grid[np.ix_(y1, x1)] * fx[None, :]) * fy[:, None]
        )
        acc += v * amp
        amp_sum += amp
    return acc / max(amp_sum, 1e-6)

alb_orig = np.array(Image.open(f"{ORIG}/plinth_albedo.png"), dtype=np.float32) / 255.0
nrm_orig = np.array(Image.open(f"{ORIG}/plinth_normal.png"), dtype=np.float32) / 255.0
orm_orig = np.array(Image.open(f"{ORIG}/plinth_orm.png"), dtype=np.float32) / 255.0
H, W, _ = alb_orig.shape  # 1024 x 1024

# Smooth vertical-face mask covering the two intact plinth face bands (rows 96..322 and 358..572),
# preserving upper bevels (67..94, 328..355) and rubble/plinth_broken (rows >= 580, v >= 0.566) untouched!
ys = np.arange(H, dtype=np.float32)
def band(y0, y1, feather=8.0):
    return np.clip((ys - y0) / feather, 0.0, 1.0) * np.clip((y1 - ys) / feather, 0.0, 1.0)

face_mask = (band(96, 322, 8.0) + band(358, 572, 8.0))[:, None]

# Multi-scale quarried limestone grain + subtle sedimentary strata + pitted travertine pores + hairline fissures
strata = tile_fbm(H, W, [(8, 24, 0.55), (16, 48, 0.30), (32, 96, 0.15)], seed=3701)
broad_weath = tile_fbm(H, W, [(6, 6, 0.55), (12, 12, 0.30), (24, 24, 0.15)], seed=3702)
fine_grain = tile_fbm(H, W, [(48, 48, 0.50), (96, 96, 0.32), (192, 192, 0.18)], seed=3703)

# Travertine pits (sparse recessed pockets)
pit_field = tile_fbm(H, W, [(28, 44, 0.60), (56, 88, 0.40)], seed=3704)
pits = np.clip((pit_field - 0.34) / 0.28, 0.0, 1.0) ** 1.6

# Fine weathered stone fissures (ridged noise near zero)
crack_field = tile_fbm(H, W, [(10, 10, 0.55), (20, 20, 0.30), (40, 40, 0.15)], seed=3705)
crack_env = np.clip((broad_weath + 0.15) * 1.4, 0.0, 1.0)
cracks = np.exp(-((crack_field / 0.042) ** 2)) * crack_env

# Height field for carved weathered limestone face
h_stone = (
    strata * 0.24
    + broad_weath * 0.30
    + fine_grain * 0.22
    - pits * 0.52
    - cracks * 0.42
) * face_mask

# 1. Normal: blend quarried limestone relief into existing plinth_normal.png
nx0 = nrm_orig[:, :, 0] * 2.0 - 1.0
ny0 = nrm_orig[:, :, 1] * 2.0 - 1.0
nz0 = np.maximum(nrm_orig[:, :, 2] * 2.0 - 1.0, 0.1)

dh_dx = (np.roll(h_stone, -1, axis=1) - np.roll(h_stone, 1, axis=1)) * 0.5
dh_dy = (np.roll(h_stone, -1, axis=0) - np.roll(h_stone, 1, axis=0)) * 0.5

strength = 3.8
nx = nx0 - dh_dx * strength
ny = ny0 - dh_dy * strength
nz = nz0
inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
nx *= inv; ny *= inv; nz *= inv

nrm_out = np.stack([
    np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
], axis=-1).astype(np.uint8)
Image.fromarray(nrm_out, mode="RGB").save(f"{BASE}/maps/plinth_normal.png", optimize=True)

# 2. Albedo: organic warm-grey limestone patina, subtle fissure/pit darkening, zero overall darkening
patina_mod = (1.0 + broad_weath * 0.075 + fine_grain * 0.035 - pits * 0.13 - cracks * 0.18)
# Slight warm-grey mineral variation so the stone feels quarried rather than uniform beige
mineral_shift = np.stack([
    1.0 + broad_weath * 0.025,
    1.0 + broad_weath * 0.012,
    1.0 - broad_weath * 0.015,
], axis=-1)
alb_mod = alb_orig * patina_mod[:, :, None] * mineral_shift
alb_new = alb_orig * (1.0 - face_mask[:, :, None]) + alb_mod * face_mask[:, :, None]
alb_out = np.clip(alb_new * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(alb_out, mode="RGB").save(f"{BASE}/maps/plinth_albedo.png", optimize=True)

# 3. ORM: pit/fissure crevice AO + tactile stone roughness variation (slightly smoother worn crests, rougher pits)
ao_new = orm_orig[:, :, 0] * (1.0 - face_mask * (pits * 0.18 + cracks * 0.24))
rough_new = np.clip(
    orm_orig[:, :, 1] + face_mask * (-broad_weath * 0.05 + pits * 0.09 + cracks * 0.08),
    0.55, 0.98
)
metal_new = orm_orig[:, :, 2]

# 4. Trial 40 pass: crisp low-angle edge catchlight on plinth chamfers, vertical corners, and sand-bank foot lip
yy_t40, xx_t40 = np.mgrid[0:H, 0:W].astype(np.float32)
top_chamfer = ((((yy_t40 >= 70) & (yy_t40 <= 80)) | ((yy_t40 >= 331) & (yy_t40 <= 341))) & (xx_t40 >= 10) & (xx_t40 <= 1014)).astype(np.float32)
in_b1 = ((yy_t40 >= 70) & (yy_t40 <= 317)).astype(np.float32)
in_b2 = ((yy_t40 >= 331) & (yy_t40 <= 578)).astype(np.float32)
foot_lip = in_b1 * np.exp(-0.5 * ((yy_t40 - 304.5) / 6.0) ** 2) + in_b2 * np.exp(-0.5 * ((yy_t40 - 565.5) / 6.0) ** 2)
in_vert = (((yy_t40 >= 78) & (yy_t40 <= 317)) | ((yy_t40 >= 339) & (yy_t40 <= 578))).astype(np.float32)
vert_corners = in_vert * (
    0.96 * np.exp(-0.5 * ((xx_t40 - 15.5) / 5.5) ** 2)
    + 1.00 * np.exp(-0.5 * ((xx_t40 - 589.5) / 7.5) ** 2)
    + 1.00 * np.exp(-0.5 * ((xx_t40 - 1005.5) / 7.0) ** 2)
)
edge_lift = np.clip(top_chamfer * 0.55 + foot_lip * 0.90 + vert_corners * 0.95, 0.0, 1.5)
alb_t40 = np.clip(
    alb_new + np.stack([edge_lift * 0.068, edge_lift * 0.048, edge_lift * 0.026], axis=-1),
    0.0, 1.0,
)
alb_out = np.clip(alb_t40 * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(alb_out, mode="RGB").save(f"{BASE}/maps/plinth_albedo.png", optimize=True)

ny_t40 = ny + foot_lip * 0.145
inv_t40 = 1.0 / np.sqrt(nx * nx + ny_t40 * ny_t40 + nz * nz + 1e-8)
nrm_out = np.stack([
    np.clip((nx * inv_t40 * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((ny_t40 * inv_t40 * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((nz * inv_t40 * 0.5 + 0.5) * 255.0, 0, 255),
], axis=-1).astype(np.uint8)
Image.fromarray(nrm_out, mode="RGB").save(f"{BASE}/maps/plinth_normal.png", optimize=True)

ao_t40 = np.clip(ao_new + top_chamfer * 0.055 + foot_lip * 0.084 + vert_corners * 0.118, 0.25, 1.0)
rough_t40 = np.clip(rough_new - top_chamfer * 0.188 - foot_lip * 0.175 - vert_corners * 0.250, 0.35, 0.98)
orm_out = np.stack([ao_t40, rough_t40, metal_new], axis=-1)
orm_out = np.clip(orm_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(orm_out, mode="RGB").save(f"{BASE}/maps/plinth_orm.png", optimize=True)

# Update manifest.json
mpath = f"{BASE}/manifest.json"
with open(mpath) as f:
    man = json.load(f)
total_bytes = 0
updated = {
    f"{BASE}/maps/plinth_albedo.png",
    f"{BASE}/maps/plinth_normal.png",
    f"{BASE}/maps/plinth_orm.png",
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

print("plinth_albedo mean:", alb_out.mean(axis=(0,1)).round(1), "orig:", (alb_orig.mean(axis=(0,1))*255).round(1))
print("plinth_normal std:", nrm_out.std(axis=(0,1)).round(1), "orig:", (nrm_orig.std(axis=(0,1))*255).round(1))
print("plinth_orm mean:", orm_out.mean(axis=(0,1)).round(1), "orig:", (orm_orig.mean(axis=(0,1))*255).round(1))

import hashlib, json
import numpy as np
from PIL import Image

BASE = "public/assets/gallery/architecture"
ORIG = "pipeline/blender/gallery_hall/inputs/t35_orig"

alb_orig = np.array(Image.open(f"{ORIG}/wall_side_albedo.png"), dtype=np.float32) / 255.0
nrm_orig = np.array(Image.open(f"{ORIG}/wall_side_normal.png"), dtype=np.float32) / 255.0
orm_orig = np.array(Image.open(f"{ORIG}/wall_side_orm.png"), dtype=np.float32) / 255.0
H, W, _ = alb_orig.shape  # 2048 x 1024

# Smooth gold-leaf mask strictly in the mural & border zone (rows 370..1490)
r, g, b = alb_orig[:, :, 0], alb_orig[:, :, 1], alb_orig[:, :, 2]
zone = np.zeros((H, W), dtype=np.float32)
zone[370:1490, :] = 1.0

# Gold hieroglyphs/staves/collars/trim have mean RGB ~ [113, 97, 71]/255 = [0.44, 0.38, 0.28]
# i.e. r-b ~ 0.16, g-b ~ 0.10, g/r ~ 0.86 (distinct from blue plaster r<b, skin g/r~0.58, grey-beige dust r-b<0.09)
c_rb = np.clip(((r - b) - 0.105) / 0.055, 0.0, 1.0)
c_gb = np.clip(((g - b) - 0.065) / 0.045, 0.0, 1.0)
c_gr = np.clip(((g / (r + 1e-5)) - 0.74) / 0.08, 0.0, 1.0)
c_r  = np.clip((r - 0.26) / 0.08, 0.0, 1.0)
c_b  = np.clip((0.36 - b) / 0.08, 0.0, 1.0)
gold_mask = zone * c_rb * c_gb * c_gr * c_r * c_b

# Subtle 3,000-year age/patina variation across the gold leaf
rng = np.random.default_rng(3501)
g_low = rng.standard_normal((32, 16)).astype(np.float32)
ys = np.linspace(0, 32, H, endpoint=False)
xs = np.linspace(0, 16, W, endpoint=False)
y0 = np.floor(ys).astype(int) % 32
x0 = np.floor(xs).astype(int) % 16
y1 = (y0 + 1) % 32
x1 = (x0 + 1) % 16
fy = ys - np.floor(ys); fy = fy * fy * (3 - 2 * fy)
fx = xs - np.floor(xs); fx = fx * fx * (3 - 2 * fx)
patina = (
    (g_low[np.ix_(y0, x0)] * (1 - fx[None, :]) + g_low[np.ix_(y0, x1)] * fx[None, :]) * (1 - fy[:, None])
    + (g_low[np.ix_(y1, x0)] * (1 - fx[None, :]) + g_low[np.ix_(y1, x1)] * fx[None, :]) * fy[:, None]
)
patina_01 = np.clip(0.5 + 0.35 * patina, 0.20, 1.0)

# 1. Albedo: warm antique burnished gold enrichment on gilded hieroglyphs, staves, collars & borders
gold_tint = np.array([1.22, 1.13, 0.88], dtype=np.float32)
alb = alb_orig * (1.0 - gold_mask[:, :, None]) + (alb_orig * gold_tint[None, None, :] * (0.94 + 0.14 * patina_01[:, :, None])) * gold_mask[:, :, None]
alb_out = np.clip(alb * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(alb_out, mode="RGB").save(f"{BASE}/maps/wall_side_albedo.png", optimize=True)

# 2. Normal: subtle incised/embossed relief around gilded hieroglyphs, staves, collars & border lines
nx0 = nrm_orig[:, :, 0] * 2.0 - 1.0
ny0 = nrm_orig[:, :, 1] * 2.0 - 1.0
nz0 = np.maximum(nrm_orig[:, :, 2] * 2.0 - 1.0, 0.1)

gm_sm = (
    gold_mask * 2.0
    + np.roll(gold_mask, 1, axis=0) + np.roll(gold_mask, -1, axis=0)
    + np.roll(gold_mask, 1, axis=1) + np.roll(gold_mask, -1, axis=1)
) / 6.0
dh_dx = (np.roll(gm_sm, -1, axis=1) - np.roll(gm_sm, 1, axis=1)) * 0.5
dh_dy = (np.roll(gm_sm, -1, axis=0) - np.roll(gm_sm, 1, axis=0)) * 0.5

# Plus subtle carved recess relief on the top kheker frieze panels (rows 150..365)
frieze_zone = np.zeros((H, W), dtype=np.float32)
frieze_zone[140:370, :] = 1.0
lum = 0.299 * r + 0.587 * g + 0.114 * b
lum_sm = (
    lum * 2.0
    + np.roll(lum, 1, axis=0) + np.roll(lum, -1, axis=0)
    + np.roll(lum, 1, axis=1) + np.roll(lum, -1, axis=1)
) / 6.0
fd_dx = (np.roll(lum_sm, -1, axis=1) - np.roll(lum_sm, 1, axis=1)) * 0.5 * frieze_zone
fd_dy = (np.roll(lum_sm, -1, axis=0) - np.roll(lum_sm, 1, axis=0)) * 0.5 * frieze_zone

nx = nx0 - dh_dx * 1.45 - fd_dx * 1.25
ny = ny0 - dh_dy * 1.45 - fd_dy * 1.25
nz = nz0
inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
nx *= inv_len; ny *= inv_len; nz *= inv_len

nrm_out = np.stack([
    np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
], axis=-1).astype(np.uint8)
Image.fromarray(nrm_out, mode="RGB").save(f"{BASE}/maps/wall_side_normal.png", optimize=True)

# 3. ORM: authentic aged burnished gold-leaf metalness & roughness on gilded details
ao = orm_orig[:, :, 0]
rough = orm_orig[:, :, 1] * (1.0 - gold_mask) + (0.34 + 0.14 * (1.0 - patina_01)) * gold_mask
metal = orm_orig[:, :, 2] * (1.0 - gold_mask) + (0.62 + 0.18 * patina_01) * gold_mask
orm_out = np.stack([ao, np.clip(rough, 0.25, 0.98), np.clip(metal, 0.0, 0.85)], axis=-1)
orm_out = np.clip(orm_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(orm_out, mode="RGB").save(f"{BASE}/maps/wall_side_orm.png", optimize=True)

# Update manifest.json
mpath = f"{BASE}/manifest.json"
with open(mpath) as f:
    man = json.load(f)
total_bytes = 0
updated = {
    f"{BASE}/maps/wall_side_albedo.png",
    f"{BASE}/maps/wall_side_normal.png",
    f"{BASE}/maps/wall_side_orm.png",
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

print("gold_mask active px (>0.25):", int((gold_mask > 0.25).sum()), f"({(gold_mask > 0.25).mean()*100:.2f}%)")
print("wall_side_orm mean:", orm_out.mean(axis=(0,1)).round(1), "max metal:", int(orm_out[:,:,2].max()))

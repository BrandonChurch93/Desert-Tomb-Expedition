import hashlib, json
import numpy as np
from PIL import Image

BASE = "public/assets/gallery/architecture"
ORIG = "pipeline/blender/gallery_hall/inputs/t34_orig"

alb_orig = np.array(Image.open(f"{ORIG}/sand_albedo.png"), dtype=np.float32) / 255.0
nrm_orig = np.array(Image.open(f"{ORIG}/sand_normal.png"), dtype=np.float32) / 255.0
orm_orig = np.array(Image.open(f"{ORIG}/sand_orm.png"), dtype=np.float32) / 255.0
H, W, _ = alb_orig.shape  # 1024 x 1024

def tileable_noise(H, W, freq, seed):
    rng = np.random.default_rng(seed)
    g = rng.standard_normal((freq, freq)).astype(np.float32)
    ys = np.linspace(0, freq, H, endpoint=False)
    xs = np.linspace(0, freq, W, endpoint=False)
    y0 = np.floor(ys).astype(int) % freq
    x0 = np.floor(xs).astype(int) % freq
    y1 = (y0 + 1) % freq
    x1 = (x0 + 1) % freq
    fy = ys - np.floor(ys)
    fx = xs - np.floor(xs)
    fy = fy * fy * (3.0 - 2.0 * fy)
    fx = fx * fx * (3.0 - 2.0 * fx)
    c00 = g[np.ix_(y0, x0)]
    c10 = g[np.ix_(y0, x1)]
    c01 = g[np.ix_(y1, x0)]
    c11 = g[np.ix_(y1, x1)]
    top = c00 * (1 - fx[None, :]) + c10 * fx[None, :]
    bot = c01 * (1 - fx[None, :]) + c11 * fx[None, :]
    return top * (1 - fy[:, None]) + bot * fy[:, None]

# Extract existing ripple phase/height proxy directly from sand_albedo luminance
# (the original texture already has seamless diagonal wind ripples!)
luma = 0.299 * alb_orig[:, :, 0] + 0.587 * alb_orig[:, :, 1] + 0.114 * alb_orig[:, :, 2]
luma_mean = float(luma.mean())
# Local deviation isolates the ripple crests (+) and troughs (-)
ripple_dev = (luma - luma_mean) / (float(luma.std()) + 1e-6)
ripple_dev = np.clip(ripple_dev, -2.5, 2.5)

# Fine seamless sand grain & micro-quartz glint mask
grain_med = tileable_noise(H, W, 64, 3401)
grain_fine = tileable_noise(H, W, 256, 3407)
rng = np.random.default_rng(3413)
sparkle = (rng.random((H, W)) > 0.992).astype(np.float32) * np.clip(ripple_dev * 0.5 + 0.5, 0.2, 1.0)

# 1. Albedo: warmer desert-ochre tint + deeper warm-umber ripple trough contrast + sunlit crest lift
warm_tint = np.array([1.02, 0.99, 0.93], dtype=np.float32)
# Asymmetric ripple shading: deepen troughs slightly more than lifting crests
crest_boost = np.where(ripple_dev > 0.0, ripple_dev * 0.045, ripple_dev * 0.072)
alb = alb_orig * warm_tint[None, None, :] * (1.0 + crest_boost[:, :, None] + grain_fine[:, :, None] * 0.022)
# Warm tiny quartz-speckle highlights on crests
alb += sparkle[:, :, None] * np.array([0.09, 0.075, 0.055], dtype=np.float32)[None, None, :]
alb_out = np.clip(alb * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(alb_out, mode="RGB").save(f"{BASE}/maps/sand_albedo.png", optimize=True)

# 2. Normal: reinforce existing wind-ripple ridges cleanly + add fine sand grain micro-relief
nx0 = nrm_orig[:, :, 0] * 2.0 - 1.0
ny0 = nrm_orig[:, :, 1] * 2.0 - 1.0
nz0 = np.maximum(nrm_orig[:, :, 2] * 2.0 - 1.0, 0.1)

# Sharpen existing normal XY slightly (1.28x) + add gentle ripple-height gradient from smoothed ripple_dev
# Box-smooth ripple_dev slightly so we get clean dune-crest slopes without noise amplification
r_sm = (
    ripple_dev
    + np.roll(ripple_dev, 1, axis=0) + np.roll(ripple_dev, -1, axis=0)
    + np.roll(ripple_dev, 1, axis=1) + np.roll(ripple_dev, -1, axis=1)
) * 0.2
dh_dx = (np.roll(r_sm, -1, axis=1) - np.roll(r_sm, 1, axis=1)) * 0.5
dh_dy = (np.roll(r_sm, -1, axis=0) - np.roll(r_sm, 1, axis=0)) * 0.5

nx = nx0 * 1.24 - dh_dx * 0.45 + grain_fine * 0.035
ny = ny0 * 1.24 - dh_dy * 0.45 + grain_med * 0.025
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
Image.fromarray(nrm_out, mode="RGB").save(f"{BASE}/maps/sand_normal.png", optimize=True)

# 3. ORM: deepen ripple-trough AO slightly + micro-quartz roughness glint on windward crests
ao = np.clip(orm_orig[:, :, 0] * (1.0 + np.clip(ripple_dev, -1.5, 0.5) * 0.075), 0.55, 1.0)
rough = np.clip(orm_orig[:, :, 1] - ripple_dev * 0.025 - sparkle * 0.38, 0.42, 0.98)
metal = orm_orig[:, :, 2]
orm_out = np.stack([ao, rough, metal], axis=-1)
orm_out = np.clip(orm_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(orm_out, mode="RGB").save(f"{BASE}/maps/sand_orm.png", optimize=True)

# Update manifest.json
mpath = f"{BASE}/manifest.json"
with open(mpath) as f:
    man = json.load(f)
total_bytes = 0
updated = {
    f"{BASE}/maps/sand_albedo.png",
    f"{BASE}/maps/sand_normal.png",
    f"{BASE}/maps/sand_orm.png",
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

print("sand alb mean:", alb_out.mean(axis=(0,1)).round(1), "std:", alb_out.std(axis=(0,1)).round(1))
print("sand nrm xy_std:", nrm_out[:,:,:2].std(axis=(0,1)).round(1))
print("sand orm mean:", orm_out.mean(axis=(0,1)).round(1))

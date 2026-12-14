import hashlib, json
import numpy as np
from PIL import Image

BASE = "public/assets/gallery/architecture"
ORIG = "pipeline/blender/gallery_hall/inputs/t38_orig"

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

alb_orig = np.array(Image.open(f"{ORIG}/beam_albedo.png"), dtype=np.float32) / 255.0
nrm_orig = np.array(Image.open(f"{ORIG}/beam_normal.png"), dtype=np.float32) / 255.0
orm_orig = np.array(Image.open(f"{ORIG}/beam_orm.png"), dtype=np.float32) / 255.0
H, W, _ = alb_orig.shape  # 1024 x 1024

lum = 0.299 * alb_orig[:, :, 0] + 0.587 * alb_orig[:, :, 1] + 0.114 * alb_orig[:, :, 2]
# Anisotropic horizontal cedar/dressed-stone grain across full beam
grain = tile_fbm(H, W, [(8, 64, 0.55), (16, 128, 0.30), (32, 256, 0.15)], seed=3801)
fine_chisel = tile_fbm(H, W, [(48, 48, 0.60), (96, 96, 0.40)], seed=3802)

# Detect raised molding rails & coffer lips (brighter regions in lum)
lum_norm = np.clip((lum - 0.04) / 0.14, 0.0, 1.0)
# Edge detector on lum to highlight coffer frame bevels
gx = (np.roll(lum, -2, axis=1) - np.roll(lum, 2, axis=1)) * 0.5
gy = (np.roll(lum, -2, axis=0) - np.roll(lum, 2, axis=0)) * 0.5
edge_mag = np.clip(np.sqrt(gx * gx + gy * gy) * 14.0, 0.0, 1.0)

# 1. Normal: amplify existing carved coffer bevels (2.6x) + add crisp cedar/chisel grain relief
nx0 = (nrm_orig[:, :, 0] * 2.0 - 1.0) * 2.6
ny0 = (nrm_orig[:, :, 1] * 2.0 - 1.0) * 2.6
nz0 = np.maximum(nrm_orig[:, :, 2] * 2.0 - 1.0, 0.1)

h_detail = grain * 0.28 + fine_chisel * 0.14
dh_dx = (np.roll(h_detail, -1, axis=1) - np.roll(h_detail, 1, axis=1)) * 0.5
dh_dy = (np.roll(h_detail, -1, axis=0) - np.roll(h_detail, 1, axis=0)) * 0.5

nx = nx0 - dh_dx * 2.8
ny = ny0 - dh_dy * 2.8
nz = nz0
inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
nx *= inv; ny *= inv; nz *= inv

nrm_out = np.stack([
    np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
], axis=-1).astype(np.uint8)
Image.fromarray(nrm_out, mode="RGB").save(f"{BASE}/maps/beam_normal.png", optimize=True)

# 2. Albedo: subtle warm golden-cedar edge catchlight on raised coffer lips & rail ridges
# Keeps recesses deep and atmospheric while letting raking torchlight read the carved coffer framing
warm_lip = edge_mag[:, :, None] * np.array([0.045, 0.028, 0.012], dtype=np.float32)[None, None, :]
grain_mod = 1.0 + grain * 0.09 + lum_norm * 0.08
alb_new = alb_orig * grain_mod[:, :, None] + warm_lip
alb_out = np.clip(alb_new * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(alb_out, mode="RGB").save(f"{BASE}/maps/beam_albedo.png", optimize=True)

# 3. ORM: replace flat roughness=0.92 with satin-worn cedar/stone ridges (0.56..0.68) vs matte recessed coffers (0.86..0.92)
ao_new = np.clip(orm_orig[:, :, 0] * (0.94 + 0.08 * lum_norm - edge_mag * 0.06), 0.35, 1.0)
rough_new = np.clip(0.88 - lum_norm * 0.28 - edge_mag * 0.14 - grain * 0.06, 0.48, 0.94)
metal_new = orm_orig[:, :, 2]
orm_out = np.stack([ao_new, rough_new, metal_new], axis=-1)
orm_out = np.clip(orm_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(orm_out, mode="RGB").save(f"{BASE}/maps/beam_orm.png", optimize=True)

# Update manifest.json
mpath = f"{BASE}/manifest.json"
with open(mpath) as f:
    man = json.load(f)
total_bytes = 0
updated = {
    f"{BASE}/maps/beam_albedo.png",
    f"{BASE}/maps/beam_normal.png",
    f"{BASE}/maps/beam_orm.png",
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

print("beam_albedo mean:", alb_out.mean(axis=(0,1)).round(1), "orig:", (alb_orig.mean(axis=(0,1))*255).round(1))
print("beam_normal std:", nrm_out.std(axis=(0,1)).round(1), "orig:", (nrm_orig.std(axis=(0,1))*255).round(1))
print("beam_orm mean:", orm_out.mean(axis=(0,1)).round(1), "orig:", (orm_orig.mean(axis=(0,1))*255).round(1))

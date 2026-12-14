import hashlib, json
import numpy as np
from PIL import Image

BASE = "public/assets/gallery/architecture"
ORIG = "pipeline/blender/gallery_hall/inputs/t36_orig"

def tile_fbm(H, W, octaves, seed):
    rng = np.random.default_rng(seed)
    acc = np.zeros((H, W), dtype=np.float32)
    amp_sum = 0.0
    for freq, amp in octaves:
        grid = rng.standard_normal((freq, freq)).astype(np.float32)
        ys = np.linspace(0, freq, H, endpoint=False)
        xs = np.linspace(0, freq, W, endpoint=False)
        y0 = np.floor(ys).astype(int) % freq
        x0 = np.floor(xs).astype(int) % freq
        y1 = (y0 + 1) % freq
        x1 = (x0 + 1) % freq
        fy = ys - np.floor(ys); fy = fy * fy * (3 - 2 * fy)
        fx = xs - np.floor(xs); fx = fx * fx * (3 - 2 * fx)
        v = (
            (grid[np.ix_(y0, x0)] * (1 - fx[None, :]) + grid[np.ix_(y0, x1)] * fx[None, :]) * (1 - fy[:, None])
            + (grid[np.ix_(y1, x0)] * (1 - fx[None, :]) + grid[np.ix_(y1, x1)] * fx[None, :]) * fy[:, None]
        )
        acc += v * amp
        amp_sum += amp
    return acc / max(amp_sum, 1e-6)

def height_to_normal(h, strength):
    dh_dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5
    dh_dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5
    nx = -dh_dx * strength
    ny = -dh_dy * strength
    nz = np.ones_like(h, dtype=np.float32)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nx *= inv; ny *= inv; nz *= inv
    return np.stack([
        np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
    ], axis=-1).astype(np.uint8)

# --- 1. Torch body & cup (512x512) ---
t_alb = np.array(Image.open(f"{ORIG}/torch_albedo.png"), dtype=np.float32) / 255.0
t_orm = np.array(Image.open(f"{ORIG}/torch_orm.png"), dtype=np.float32) / 255.0
H, W, _ = t_alb.shape

ys_n = np.arange(H, dtype=np.float32) / H
xs_n = np.arange(W, dtype=np.float32) / W
bronze_mask = np.zeros((H, W), dtype=np.float32)
bronze_mask[:, :307] = 1.0

lum = 0.299 * t_alb[:, :, 0] + 0.587 * t_alb[:, :, 1] + 0.114 * t_alb[:, :, 2]
hammer = tile_fbm(H, W, [(16, 0.50), (32, 0.35), (64, 0.22), (128, 0.12)], seed=3601)

# Embossed vertical lotus-petal ribs + horizontal collar rings on the bronze cup
flutes = np.cos(xs_n[None, :] * (2.0 * np.pi * 16.0)) * 0.5 + 0.5  # 16 vertical hammered flutes across UV
flute_env = np.clip((ys_n[:, None] - 0.10) / 0.10, 0.0, 1.0) * np.clip((0.92 - ys_n[:, None]) / 0.15, 0.0, 1.0)
rings = (
    np.exp(-((ys_n - 0.13) / 0.012) ** 2)
    + 0.9 * np.exp(-((ys_n - 0.18) / 0.010) ** 2)
    + 0.75 * np.exp(-((ys_n - 0.48) / 0.010) ** 2)
)[:, None]

h_torch = (
    lum * 1.4
    + hammer * 0.42
    + (flutes * flute_env * 0.48 + rings * 0.60) * bronze_mask
)
t_nrm_out = height_to_normal(h_torch, strength=7.5)
Image.fromarray(t_nrm_out, mode="RGB").save(f"{BASE}/maps/torch_normal.png", optimize=True)

# Torch ORM: deep crevice AO in flute troughs & soot rim, metallic burnished bronze on crests & rings
soot_ao = np.clip(0.42 + 0.58 * np.clip((ys_n[:, None] - 0.05) / 0.16, 0.0, 1.0), 0.42, 1.0)
flute_ao = 1.0 - (1.0 - flutes) * flute_env * bronze_mask * 0.28
dimple_ao = np.clip(0.92 + 0.10 * hammer, 0.80, 1.0)
ao_t = np.clip(soot_ao * flute_ao * dimple_ao, 0.35, 1.0)

# Bronze left side: rich hammered metallic sheen (roughness 0.30..0.52), iron right side: forged matte-satin
bronze_rough = np.clip(0.46 - flutes * flute_env * 0.10 - rings * 0.14 - np.clip(hammer, 0, 1) * 0.08, 0.24, 0.72)
rough_t = t_orm[:, :, 1] * (1.0 - bronze_mask) + bronze_rough * bronze_mask
metal_t = t_orm[:, :, 2] * (1.0 - bronze_mask) + np.clip(0.84 + 0.10 * rings, 0.78, 0.96) * bronze_mask
t_orm_out = np.stack([ao_t, rough_t, metal_t], axis=-1)
t_orm_out = np.clip(t_orm_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(t_orm_out, mode="RGB").save(f"{BASE}/maps/torch_orm.png", optimize=True)

# Torch albedo: deepen antique aged bronze (curbs yellow blowout under flame!), darken soot rim & flute recesses, warm gold crests
bronze_shade = (0.72 + 0.16 * flutes * flute_env + 0.18 * rings) * (0.55 + 0.45 * np.clip((ys_n[:, None] - 0.06) / 0.14, 0.0, 1.0))
t_alb_bronze = t_alb * np.array([0.86, 0.76, 0.64], dtype=np.float32)[None, None, :] * bronze_shade[:, :, None]
t_alb_new = t_alb * (1.0 - bronze_mask[:, :, None]) + t_alb_bronze * bronze_mask[:, :, None]
t_alb_out = np.clip(t_alb_new * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(t_alb_out, mode="RGB").save(f"{BASE}/maps/torch_albedo.png", optimize=True)

# --- 2. Torch iron wall holder (256x256) ---
th_alb = np.array(Image.open(f"{ORIG}/torch_holder_albedo.png"), dtype=np.float32) / 255.0
Hh, Wh, _ = th_alb.shape
th_lum = 0.299 * th_alb[:, :, 0] + 0.587 * th_alb[:, :, 1] + 0.114 * th_alb[:, :, 2]
iron_forge = tile_fbm(Hh, Wh, [(12, 0.50), (24, 0.35), (48, 0.22), (96, 0.12)], seed=3602)
h_holder = th_lum * 2.2 + iron_forge * 0.42
th_nrm_out = height_to_normal(h_holder, strength=5.5)
Image.fromarray(th_nrm_out, mode="RGB").save(f"{BASE}/maps/torch_holder_normal.png", optimize=True)

ao_h = np.clip(0.86 + 0.14 * iron_forge, 0.68, 1.0)
rough_h = np.clip(0.54 - 0.14 * iron_forge, 0.34, 0.78)
metal_h = np.clip(0.88 + 0.06 * iron_forge, 0.78, 0.95)
th_orm_out = np.stack([ao_h, rough_h, metal_h], axis=-1)
th_orm_out = np.clip(th_orm_out * 255.0, 0, 255).astype(np.uint8)
Image.fromarray(th_orm_out, mode="RGB").save(f"{BASE}/maps/torch_holder_orm.png", optimize=True)

# Update manifest.json
mpath = f"{BASE}/manifest.json"
with open(mpath) as f:
    man = json.load(f)
total_bytes = 0
updated = {
    f"{BASE}/maps/torch_albedo.png",
    f"{BASE}/maps/torch_normal.png",
    f"{BASE}/maps/torch_orm.png",
    f"{BASE}/maps/torch_holder_normal.png",
    f"{BASE}/maps/torch_holder_orm.png",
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

print("torch_normal std:", t_nrm_out.std(axis=(0,1)).round(1))
print("torch_orm mean:", t_orm_out.mean(axis=(0,1)).round(1))

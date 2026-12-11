import hashlib
import json
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, sobel, binary_dilation, distance_transform_edt

ORIG_DIR = "/dev/shm/tmp-q3/king7-bake"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king7"
MANIFEST_PATH = f"{OUT_DIR}/manifest.json"

print("Loading original King 7 maps and baked masks...")
alb_u8 = np.array(Image.open(f"{ORIG_DIR}/orig_albedo.png").convert("RGB"))
orm_u8 = np.array(Image.open(f"{ORIG_DIR}/orig_orm.png").convert("RGB"))
nrm_u8 = np.array(Image.open(f"{ORIG_DIR}/orig_normal.png").convert("RGB"))
H, W = alb_u8.shape[:2]

pid = np.load(f"{ORIG_DIR}/king7_part_uv0.npy")
pos = np.load(f"{ORIG_DIR}/king7_pos_uv0.npy") # Blender coords: X, Y=-glTF_Z, Z=glTF_Y

alb = alb_u8.astype(np.float32) / 255.0
orm = orm_u8.astype(np.float32) / 255.0
nrm = (nrm_u8.astype(np.float32) / 255.0) * 2.0 - 1.0

def hash3(ix, iy, iz):
    n = ix * 374761393 + iy * 668265263 + iz * 2147483647
    n = (n ^ (n >> 13)) * 1274126177
    n = n ^ (n >> 16)
    return (n & 0x7fffffff).astype(np.float32) / float(0x7fffffff)

def noise3d(p, scale):
    ps = p * scale
    i0 = np.floor(ps).astype(np.int64)
    f = ps - i0
    u = f * f * (3.0 - 2.0 * f)
    ix, iy, iz = i0[:, 0], i0[:, 1], i0[:, 2]
    ux, uy, uz = u[:, 0], u[:, 1], u[:, 2]
    c000 = hash3(ix, iy, iz); c100 = hash3(ix + 1, iy, iz)
    c010 = hash3(ix, iy + 1, iz); c110 = hash3(ix + 1, iy + 1, iz)
    c001 = hash3(ix, iy, iz + 1); c101 = hash3(ix + 1, iy, iz + 1)
    c011 = hash3(ix, iy + 1, iz + 1); c111 = hash3(ix + 1, iy + 1, iz + 1)
    c00 = c000 * (1 - ux) + c100 * ux
    c10 = c010 * (1 - ux) + c110 * ux
    c01 = c001 * (1 - ux) + c101 * ux
    c11 = c011 * (1 - ux) + c111 * ux
    return (c00 * (1 - uy) + c10 * uy) * (1 - uz) + (c01 * (1 - uy) + c11 * uy) * uz

def fbm3d(p, freqs, weights):
    out = np.zeros(len(p), dtype=np.float32)
    wsum = 0.0
    for f, w in zip(freqs, weights):
        out += w * noise3d(p, f)
        wsum += w
    return out / max(wsum, 1e-6)

def blend_height_into_normal(nrm_arr, height_2d, mask_2d, strength):
    gx = sobel(height_2d, axis=1) * 0.25
    gy = sobel(height_2d, axis=0) * 0.25
    m_inner = ~binary_dilation(~mask_2d, iterations=2)
    gx = np.where(m_inner, gx, 0.0)
    gy = np.where(m_inner, gy, 0.0)
    nx = nrm_arr[:, :, 0] - gx * strength
    ny = nrm_arr[:, :, 1] + gy * strength
    nz = np.maximum(nrm_arr[:, :, 2], 0.25)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nrm_arr[:, :, 0] = np.where(mask_2d, nx * inv_len, nrm_arr[:, :, 0])
    nrm_arr[:, :, 1] = np.where(mask_2d, ny * inv_len, nrm_arr[:, :, 1])
    nrm_arr[:, :, 2] = np.where(mask_2d, nz * inv_len, nrm_arr[:, :, 2])

# ============================================================================
# 1. KING 7 ROBE + CENTRAL SASH (pid == 1)
# ============================================================================
m_robe = (pid == 1)
ys, xs = np.where(m_robe)
pr = pos[ys, xs] # Blender: X, Y=-glTF_Z, Z=glTF_Y
orig_r = alb[ys, xs]
r_c, g_c, b_c = orig_r[:, 0], orig_r[:, 1], orig_r[:, 2]
luma = 0.299 * r_c + 0.587 * g_c + 0.114 * b_c

# Detect central vertical sash (on the aisle-facing front X < 3.66 and centered near Y=75.40 ± 0.075)
is_front_sash = (pr[:, 0] < 3.70) & (np.abs(pr[:, 1] - 75.40) < 0.078) & (pr[:, 2] < -0.55)
# Detect dark/red/blue/green scale pockets vs warm gold scale borders
is_red = np.clip((r_c - g_c - 0.10) * 5.0, 0.0, 1.0)
is_blue = np.clip((b_c - r_c + 0.02) * 5.0, 0.0, 1.0)
is_dark = np.clip((0.36 - luma) * 4.5, 0.0, 1.0)
pocket_1d = np.clip(np.maximum.reduce([is_red, is_blue, is_dark]) * (1.0 - is_front_sash.astype(np.float32)), 0.0, 1.0)
gold_1d = 1.0 - pocket_1d

# 2D seam & recessed pocket distance for crisp 3D cloisonne scale borders
pocket_2d = np.zeros((H, W), dtype=np.float32)
pocket_2d[ys, xs] = pocket_1d
pocket_smooth = gaussian_filter(pocket_2d, sigma=1.1)
seam_grad = np.hypot(sobel(pocket_smooth, axis=1), sobel(pocket_smooth, axis=0))
seam_2d = np.clip(seam_grad * 1.15, 0.0, 1.0)
dist_in = distance_transform_edt(pocket_2d > 0.45)
pillow_2d = np.clip(dist_in / 7.0, 0.0, 1.0) ** 0.7

seam_1d = seam_2d[ys, xs]
pillow_1d = pillow_2d[ys, xs]

n_hammer = fbm3d(pr, [45.0, 95.0], [0.65, 0.35])
n_stone = fbm3d(pr, [80.0, 180.0], [0.6, 0.4])
n_age = fbm3d(pr, [12.0, 28.0], [0.6, 0.4])

# Engraved hieroglyphic-style horizontal register bands on the central vertical sash
sash_y_rel = pr[:, 1] - 75.40
sash_edge_groove = np.exp(-((np.abs(sash_y_rel) - 0.066) / 0.008) ** 2) * is_front_sash
sash_z_bands = np.sin(pr[:, 2] * 38.0)
sash_cartouche = np.cos(pr[:, 2] * 14.0) * np.cos(sash_y_rel * 48.0)
sash_groove = is_front_sash * np.clip(0.55 * sash_edge_groove + 0.35 * np.clip(-sash_z_bands, 0.0, 1.0) + 0.25 * np.clip(-sash_cartouche, 0.0, 1.0), 0.0, 1.0)

# Burnished antique gold for scale borders & central sash
gold_alb = np.array([180.0, 130.0, 56.0], dtype=np.float32) / 255.0
dark_tarnish = np.array([84.0, 54.0, 22.0], dtype=np.float32) / 255.0
tarn_f = np.clip(0.55 * seam_1d + 0.65 * sash_groove + 0.22 * (1.0 - n_age), 0.0, 1.0)
gold_shaded = gold_alb[None, :] * (1.0 - tarn_f[:, None]) + dark_tarnish[None, :] * tarn_f[:, None]

# Recessed matte carved carnelian/lapis/obsidian scale pockets
pocket_alb = orig_r * (0.82 + 0.26 * n_stone[:, None]) * (0.86 + 0.18 * pillow_1d[:, None])
grout_dark = 1.0 - 0.52 * seam_1d[:, None]
alb[ys, xs] = np.clip((gold_shaded * gold_1d[:, None] + pocket_alb * pocket_1d[:, None]) * grout_dark, 0.03, 0.95)

orm[ys, xs, 0] = np.clip(0.84 * gold_1d + (0.58 + 0.16 * pillow_1d) * pocket_1d - 0.46 * seam_1d - 0.42 * sash_groove, 0.16, 0.94)
orm[ys, xs, 1] = np.clip((0.28 + 0.10 * (1.0 - n_age) + 0.24 * sash_groove) * gold_1d + (0.60 + 0.12 * (n_stone - 0.5)) * pocket_1d + 0.16 * seam_1d, 0.24, 0.78)
orm[ys, xs, 2] = np.clip((0.92 - 0.18 * sash_groove) * gold_1d + 0.08 * pocket_1d, 0.06, 0.95)

h_robe_2d = np.zeros((H, W), dtype=np.float32)
h_robe_2d[ys, xs] = (
    0.70 * gold_1d
    + (-0.34 + 0.28 * pillow_1d) * pocket_1d
    - 0.42 * seam_1d
    - 0.55 * sash_groove
    + 0.20 * (n_hammer - 0.5) * gold_1d
    + 0.14 * (n_stone - 0.5) * pocket_1d
)
h_robe_2d = gaussian_filter(h_robe_2d, sigma=0.9)
blend_height_into_normal(nrm, h_robe_2d, m_robe, strength=3.0)
print(f"King 7 robe refined: {len(ys)} px, pocket_frac={pocket_1d.mean():.2f}, alb={alb[ys,xs].mean(axis=0).round(3)}, orm={orm[ys,xs].mean(axis=0).round(3)}")

# ============================================================================
# 2. FOOT PEDESTAL (pid == 2) — hammered & chased gold block + dark base patina
# ============================================================================
m_foot = (pid == 2)
ys, xs = np.where(m_foot)
pf = pos[ys, xs]
n_fh = fbm3d(pf, [35.0, 80.0], [0.65, 0.35])
n_fa = fbm3d(pf, [10.0, 24.0], [0.6, 0.4])
h_f = np.clip((pf[:, 2] - (-2.800)) / 0.265, 0.0, 1.0)
base_tarn = np.exp(-(h_f / 0.16) ** 2)
top_rim = np.exp(-((h_f - 0.90) / 0.06) ** 2)
tarn_foot = np.clip(0.55 * base_tarn + 0.30 * (1.0 - n_fa) - 0.20 * top_rim, 0.0, 1.0)
foot_gold = np.array([172.0, 124.0, 52.0], dtype=np.float32) / 255.0
foot_dark = np.array([78.0, 50.0, 20.0], dtype=np.float32) / 255.0
alb[ys, xs] = np.clip(foot_gold[None, :] * (1.0 - tarn_foot[:, None]) + foot_dark[None, :] * tarn_foot[:, None], 0.04, 0.92)
orm[ys, xs, 0] = np.clip(0.80 - 0.52 * tarn_foot, 0.18, 0.92)
orm[ys, xs, 1] = np.clip(0.32 + 0.26 * tarn_foot + 0.06 * (n_fh - 0.5), 0.26, 0.68)
orm[ys, xs, 2] = np.clip(0.90 - 0.18 * tarn_foot, 0.68, 0.94)
h_foot_2d = np.zeros((H, W), dtype=np.float32)
h_foot_2d[ys, xs] = 0.35 * top_rim + 0.25 * (n_fh - 0.5)
h_foot_2d = gaussian_filter(h_foot_2d, sigma=1.0)
blend_height_into_normal(nrm, h_foot_2d, m_foot, strength=2.2)
print(f"King 7 foot_block refined: {len(ys)} px")

# ============================================================================
# 3. CROSSED DAGGERS (pid == 3) — fuller groove & burnished bronze-gold blades
# ============================================================================
m_dag = (pid == 3)
ys, xs = np.where(m_dag)
pd = pos[ys, xs]
n_dh = fbm3d(pd, [60.0, 140.0], [0.6, 0.4])
dag_gold = np.array([188.0, 138.0, 62.0], dtype=np.float32) / 255.0
alb[ys, xs] = np.clip(0.25 * alb[ys, xs] + 0.75 * dag_gold[None, :] * (0.86 + 0.24 * n_dh[:, None]), 0.05, 0.94)
orm[ys, xs, 0] = np.clip(0.84 - 0.22 * (1.0 - n_dh), 0.35, 0.94)
orm[ys, xs, 1] = np.clip(0.26 + 0.12 * (1.0 - n_dh), 0.22, 0.45)
orm[ys, xs, 2] = 0.93
print(f"King 7 daggers refined: {len(ys)} px")

# ============================================================================
# SAVE MAPS & UPDATE MANIFEST.JSON
# ============================================================================
out_alb = np.clip(np.round(alb * 255.0), 0, 255).astype(np.uint8)
out_orm = np.clip(np.round(orm * 255.0), 0, 255).astype(np.uint8)
out_nrm = np.clip(np.round((nrm * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)

Image.fromarray(out_alb, mode="RGB").save(f"{OUT_DIR}/king7_albedo.png", optimize=True)
Image.fromarray(out_orm, mode="RGB").save(f"{OUT_DIR}/king7_orm.png", optimize=True)
Image.fromarray(out_nrm, mode="RGB").save(f"{OUT_DIR}/king7_normal.png", optimize=True)

with open(MANIFEST_PATH, "r") as f:
    mf = json.load(f)
for entry in mf.get("files", []):
    rel = entry.get("path", "")
    full = os.path.join("/dev/shm/q3-kings", rel)
    if rel.endswith(("king7_albedo.png", "king7_orm.png", "king7_normal.png")) and os.path.exists(full):
        raw = open(full, "rb").read()
        entry["bytes"] = len(raw)
        entry["sha256"] = hashlib.sha256(raw).hexdigest()
        print(f"Manifest updated: {rel} bytes={entry['bytes']} sha256={entry['sha256'][:12]}...")

with open(MANIFEST_PATH, "w") as f:
    json.dump(mf, f, indent=2)
    f.write("\n")

print("Done refining King 7 robe/sash/foot/daggers!")

import hashlib
import json
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, sobel, binary_dilation, distance_transform_edt

ORIG_DIR = "/dev/shm/tmp-q3/king1-bake"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/bay1/maps"
MANIFEST_PATH = "/dev/shm/q3-kings/public/assets/gallery/bay1/manifest.json"

print("Loading original King 1 maps and baked masks...")
alb_u8 = np.array(Image.open(f"{ORIG_DIR}/orig_albedo.png").convert("RGB"))
orm_u8 = np.array(Image.open(f"{ORIG_DIR}/orig_orm.png").convert("RGB"))
nrm_u8 = np.array(Image.open(f"{ORIG_DIR}/orig_normal.png").convert("RGB"))
H, W = alb_u8.shape[:2]

# Load 2048x2048 part mask & world pos, upsample to 4096x4096
pid_2k = np.load(f"{ORIG_DIR}/king1_part_uv0.npy")
pos_2k = np.load(f"{ORIG_DIR}/king1_pos_uv0.npy") # Blender coords: X, Y=-glTF_Z, Z=glTF_Y

pid = np.repeat(np.repeat(pid_2k, 2, axis=0), 2, axis=1)
pos = np.empty((H, W, 3), dtype=np.float32)
for c in range(3):
    ch = Image.fromarray(pos_2k[:, :, c], mode="F").resize((W, H), Image.BILINEAR)
    pos[:, :, c] = np.array(ch, dtype=np.float32)

alb = alb_u8.astype(np.float32) / 255.0
orm = orm_u8.astype(np.float32) / 255.0
# Tangent-space normal in [-1, 1]
nrm = (nrm_u8.astype(np.float32) / 255.0) * 2.0 - 1.0

# Deterministic 3D hash / value noise helpers (fast, seam-free across UV islands)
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
    c000 = hash3(ix, iy, iz)
    c100 = hash3(ix + 1, iy, iz)
    c010 = hash3(ix, iy + 1, iz)
    c110 = hash3(ix + 1, iy + 1, iz)
    c001 = hash3(ix, iy, iz + 1)
    c101 = hash3(ix + 1, iy, iz + 1)
    c011 = hash3(ix, iy + 1, iz + 1)
    c111 = hash3(ix + 1, iy + 1, iz + 1)
    c00 = c000 * (1 - ux) + c100 * ux
    c10 = c010 * (1 - ux) + c110 * ux
    c01 = c001 * (1 - ux) + c101 * ux
    c11 = c011 * (1 - ux) + c111 * ux
    c0 = c00 * (1 - uy) + c10 * uy
    c1 = c01 * (1 - uy) + c11 * uy
    return c0 * (1 - uz) + c1 * uz

def fbm3d(p, freqs, weights):
    out = np.zeros(len(p), dtype=np.float32)
    wsum = 0.0
    for f, w in zip(freqs, weights):
        out += w * noise3d(p, f)
        wsum += w
    return out / max(wsum, 1e-6)

def blend_height_into_normal(nrm_arr, height_2d, mask_2d, strength):
    """Compute Sobel gradient of height_2d inside mask_2d and perturb tangent-space normal."""
    # Dilate mask slightly to avoid edge artifacts in Sobel
    gx = sobel(height_2d, axis=1) * 0.25
    gy = sobel(height_2d, axis=0) * 0.25
    # Zero gradients across mask boundaries
    m_inner = ~binary_dilation(~mask_2d, iterations=2)
    gx = np.where(m_inner, gx, 0.0)
    gy = np.where(m_inner, gy, 0.0)
    nx = nrm_arr[:, :, 0] - gx * strength
    ny = nrm_arr[:, :, 1] + gy * strength  # OpenGL normal green-up
    nz = np.maximum(nrm_arr[:, :, 2], 0.25)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nrm_arr[:, :, 0] = np.where(mask_2d, nx * inv_len, nrm_arr[:, :, 0])
    nrm_arr[:, :, 1] = np.where(mask_2d, ny * inv_len, nrm_arr[:, :, 1])
    nrm_arr[:, :, 2] = np.where(mask_2d, nz * inv_len, nrm_arr[:, :, 2])

# ============================================================================
# 1. TALL FLUTED GOLD CROWN (pid == 1)
# ============================================================================
m_crown = (pid == 1)
ys, xs = np.where(m_crown)
pc = pos[ys, xs] # (N, 3) Blender coords: X, Y=-glTF_Z, Z=glTF_Y
cx, cy = -3.7328, 75.4002
dx = pc[:, 0] - cx
dy = pc[:, 1] - cy
rad = np.hypot(dx, dy)
theta = np.arctan2(dy, dx)
z_min, z_max = 0.043, 0.700
h = np.clip((pc[:, 2] - z_min) / (z_max - z_min), 0.0, 1.0)

# Estimate local flute ridge vs valley from radial deviation relative to height-binned mean radius
nb = 40
bin_idx = np.clip((h * (nb - 1)).astype(np.int32), 0, nb - 1)
r_mean_bin = np.zeros(nb, dtype=np.float32)
for b in range(nb):
    mb = bin_idx == b
    r_mean_bin[b] = np.median(rad[mb]) if mb.any() else 0.30
r_dev = rad - r_mean_bin[bin_idx]
# Normalize flute valley: negative r_dev -> deep crease valley (0..1)
valley = np.clip(-r_dev / 0.018, 0.0, 1.0) ** 1.3
ridge = np.clip(r_dev / 0.016, 0.0, 1.0)

# Multi-scale 3D hammered gold & antique patina noise
n_macro = fbm3d(pc, [7.0, 15.0], [0.65, 0.35])       # broad tarnish / age blotches
n_hammer = fbm3d(pc, [38.0, 75.0], [0.65, 0.35])     # hammered beaten-gold dimples
n_fine = fbm3d(pc, [150.0, 290.0], [0.60, 0.40])     # fine antique micro-grain / pitting
# Horizontal chased tool lines (anisotropic in Z)
p_chased = np.stack([pc[:, 0] * 18.0, pc[:, 1] * 18.0, pc[:, 2] * 140.0], axis=1)
n_chased = noise3d(p_chased, 1.0)

# Chiseled ornamental horizontal relief bands:
# Band 1: lower twin-cord molding + incised reed/chevron frieze (h in 0.03..0.15)
cord_lo1 = np.exp(-((h - 0.035) / 0.011) ** 2)
cord_lo2 = np.exp(-((h - 0.145) / 0.011) ** 2)
in_frieze_lo = np.clip((h - 0.046) / 0.010, 0.0, 1.0) * np.clip((0.134 - h) / 0.010, 0.0, 1.0)
chevron_lo = np.sin(theta * 36.0 + np.abs((h - 0.090) * 55.0) * 2.4)
frieze_lo_relief = in_frieze_lo * (0.45 * chevron_lo)
frieze_lo_groove = in_frieze_lo * np.clip(-chevron_lo, 0.0, 1.0)

# Band 2: upper double-incised band just below the spike cutouts (h in 0.54..0.61)
cord_hi1 = np.exp(-((h - 0.545) / 0.009) ** 2)
cord_hi2 = np.exp(-((h - 0.605) / 0.009) ** 2)
in_frieze_hi = np.clip((h - 0.555) / 0.008, 0.0, 1.0) * np.clip((0.595 - h) / 0.008, 0.0, 1.0)
reed_hi = np.cos(theta * 48.0)
frieze_hi_relief = in_frieze_hi * (0.35 * reed_hi)
frieze_hi_groove = in_frieze_hi * np.clip(-reed_hi, 0.0, 1.0)

# Base seam & upper rim tarnish
base_seam = np.exp(-(h / 0.045) ** 2)
pitting = np.clip((0.32 - n_fine) / 0.32, 0.0, 1.0) ** 2.2 * (0.4 + 0.6 * n_macro)

# Combined tarnish/patina factor (0 = clean burnished gold, 1 = dark oxidized bronze-brown cavity)
tarnish = np.clip(
    0.42 * valley
    + 0.38 * base_seam
    + 0.45 * frieze_lo_groove
    + 0.35 * frieze_hi_groove
    + 0.30 * np.clip((n_macro - 0.48) * 2.2, 0.0, 1.0)
    + 0.35 * pitting
    - 0.22 * (cord_lo1 + cord_lo2 + cord_hi1 + cord_hi2)
    - 0.14 * ridge,
    0.0, 1.0
)

# Albedo: richer burnished antique gold on ridges/cords, warm umber-bronze tarnish in valleys/grooves
burnished_gold = np.array([182.0, 132.0, 56.0], dtype=np.float32) / 255.0
tarnished_bronze = np.array([86.0, 56.0, 24.0], dtype=np.float32) / 255.0
# Preserve subtle original shading while shifting from pale butter-gold to antique hammered gold
orig_c = alb[ys, xs]
gold_target = burnished_gold[None, :] * (1.0 - tarnish[:, None]) + tarnished_bronze[None, :] * tarnish[:, None]
# Slight highlight lift on raised cords and flute ridges
highlight = np.clip(0.14 * (cord_lo1 + cord_lo2 + cord_hi1 + cord_hi2) + 0.08 * ridge + 0.05 * (n_hammer - 0.5), -0.08, 0.20)
new_crown_alb = np.clip(0.20 * orig_c + 0.80 * gold_target * (1.0 + highlight[:, None]), 0.04, 0.96)
alb[ys, xs] = new_crown_alb

# ORM: R=AO (drives kingCavity patina in shader!), G=Roughness, B=Metalness
crown_ao = np.clip(0.84 - 0.56 * tarnish + 0.08 * (cord_lo1 + cord_lo2 + cord_hi1 + cord_hi2) - 0.10 * valley, 0.16, 0.94)
crown_rough = np.clip(0.28 + 0.32 * tarnish + 0.08 * (n_hammer - 0.5) + 0.06 * (n_chased - 0.5), 0.24, 0.68)
crown_metal = np.clip(0.92 - 0.22 * tarnish, 0.65, 0.96)
orm[ys, xs, 0] = crown_ao
orm[ys, xs, 1] = crown_rough
orm[ys, xs, 2] = crown_metal

# Height field for crisp tangent-space normal relief
h_crown_2d = np.zeros((H, W), dtype=np.float32)
h_crown_vals = (
    0.55 * (cord_lo1 + cord_lo2)
    + 0.45 * (cord_hi1 + cord_hi2)
    + 0.42 * frieze_lo_relief
    + 0.34 * frieze_hi_relief
    + 0.28 * (n_hammer - 0.5)
    + 0.14 * (n_chased - 0.5)
    - 0.30 * pitting
)
h_crown_2d[ys, xs] = h_crown_vals
h_crown_2d = gaussian_filter(h_crown_2d, sigma=1.1)
blend_height_into_normal(nrm, h_crown_2d, m_crown, strength=2.6)
print(f"Crown refined: {len(ys)} px, alb={alb[ys,xs].mean(axis=0).round(3)}, orm={orm[ys,xs].mean(axis=0).round(3)}")

# ============================================================================
# 2. USEKH COLLAR (pid == 2) — 3D Cloisonne Gold Dividers & Recessed Stone Beads
# ============================================================================
m_col = (pid == 2)
ys, xs = np.where(m_col)
pcol = pos[ys, xs]
orig_col = alb[ys, xs]
r_c, g_c, b_c = orig_col[:, 0], orig_col[:, 1], orig_col[:, 2]
luma = 0.299 * r_c + 0.587 * g_c + 0.114 * b_c

# Classify existing collar pattern into:
# - turquoise faience inlay (high B/G vs R)
# - carnelian red inlay (high R, low G, low B)
# - dark obsidian/lapis bead inlay (very low luma)
# - warm gold cloisonne divider bands (warm yellow-gold: R > G > B, medium-high luma)
is_turq = np.clip((b_c - r_c + 0.04) * 5.0, 0.0, 1.0) * np.clip((g_c - r_c + 0.08) * 4.0, 0.0, 1.0)
is_red = np.clip((r_c - g_c - 0.14) * 5.0, 0.0, 1.0) * np.clip((r_c - b_c - 0.22) * 4.0, 0.0, 1.0)
is_dark = np.clip((0.34 - luma) * 5.5, 0.0, 1.0)
inlay_mask_1d = np.clip(np.maximum.reduce([is_turq, is_red, is_dark]), 0.0, 1.0)
gold_frame_1d = 1.0 - inlay_mask_1d

# Build 2D inlay map to compute exact cloisonne seam / bevel / pillowed bead relief
inlay_2d = np.zeros((H, W), dtype=np.float32)
inlay_2d[ys, xs] = inlay_mask_1d
inlay_smooth = gaussian_filter(inlay_2d, sigma=1.4)
# Edge/groove right at the boundary between gold dividers and stone beads
inlay_grad = np.hypot(sobel(inlay_smooth, axis=1), sobel(inlay_smooth, axis=0))
seam_groove_2d = np.clip(inlay_grad * 1.3, 0.0, 1.0)

# Distance inside inlay for subtle pillowed cabochon dome on each bead
dist_in = distance_transform_edt(inlay_2d > 0.45)
pillow_2d = np.clip(dist_in / 10.0, 0.0, 1.0) ** 0.65

# 3D stone & gold micro-grain
n_col_stone = fbm3d(pcol, [65.0, 160.0], [0.55, 0.45])
n_col_age = fbm3d(pcol, [18.0, 42.0], [0.60, 0.40])

seam_1d = seam_groove_2d[ys, xs]
pillow_1d = pillow_2d[ys, xs]

# Albedo:
# - Gold dividers: rich burnished antique gold with subtle age patina
# - Turquoise/red/dark inlays: richer antique stone/faience tone with mineral grain & dark cloisonne grout at seams
col_gold_alb = np.array([178.0, 128.0, 54.0], dtype=np.float32) / 255.0
col_gold_aged = col_gold_alb[None, :] * (0.86 + 0.24 * n_col_age[:, None])

# Enhance inlay stone richness (slightly deeper antique mineral tone, less flat vector paint)
inlay_alb = orig_col * (0.80 + 0.28 * n_col_stone[:, None]) * (0.88 + 0.16 * pillow_1d[:, None])
# Darken recessed cloisonne grout seams strongly
grout_dark = 1.0 - 0.58 * seam_1d[:, None]
new_col_alb = np.clip((col_gold_aged * gold_frame_1d[:, None] + inlay_alb * inlay_mask_1d[:, None]) * grout_dark, 0.03, 0.95)
alb[ys, xs] = new_col_alb

# ORM: proud metallic gold dividers vs recessed matte carved stone beads + deep seam AO
col_ao = np.clip(
    0.84 * gold_frame_1d
    + (0.58 + 0.16 * pillow_1d) * inlay_mask_1d
    - 0.48 * seam_1d
    - 0.10 * (1.0 - n_col_age),
    0.16, 0.92
)
col_rough = np.clip(
    (0.28 + 0.10 * (1.0 - n_col_age)) * gold_frame_1d
    + (0.58 + 0.14 * (n_col_stone - 0.5)) * inlay_mask_1d
    + 0.18 * seam_1d,
    0.24, 0.78
)
col_metal = np.clip(0.90 * gold_frame_1d + 0.08 * inlay_mask_1d, 0.05, 0.94)
orm[ys, xs, 0] = col_ao
orm[ys, xs, 1] = col_rough
orm[ys, xs, 2] = col_metal

# Height field: proud gold cloisonne walls (+0.75), deep undercut channel at seam (-0.45), recessed pillowed beads (-0.30..+0.05)
h_col_2d = np.zeros((H, W), dtype=np.float32)
h_col_vals = (
    0.72 * gold_frame_1d
    + (-0.32 + 0.34 * pillow_1d) * inlay_mask_1d
    - 0.42 * seam_1d
    + 0.16 * (n_col_stone - 0.5)
)
h_col_2d[ys, xs] = h_col_vals
h_col_2d = gaussian_filter(h_col_2d, sigma=1.0)
blend_height_into_normal(nrm, h_col_2d, m_col, strength=3.2)
print(f"Collar refined: {len(ys)} px, inlay_frac={inlay_mask_1d.mean():.2f}, alb={alb[ys,xs].mean(axis=0).round(3)}, orm={orm[ys,xs].mean(axis=0).round(3)}")

# ============================================================================
# 3. SHOULDER PADDLES / SUN-DISC SCEPTRES (pid == 3 and 4)
# ============================================================================
for pid_val, cname, cy_p, cz_p in [(3, "paddle_R", 75.0222, -0.2147), (4, "paddle_L", 75.7778, -0.2147)]:
    m_pad = (pid == pid_val)
    ys, xs = np.where(m_pad)
    pp = pos[ys, xs]
    dy_p = pp[:, 1] - cy_p
    dz_p = pp[:, 2] - cz_p
    rn = np.clip(np.hypot(dy_p, dz_p) / 0.074, 0.0, 1.05)
    phi = np.arctan2(dz_p, dy_p)

    # Chased sun-disc relief:
    # - Raised beaded outer rim (rn 0.84..0.98)
    outer_rim = np.exp(-((rn - 0.90) / 0.065) ** 2) * (0.85 + 0.15 * np.cos(phi * 32.0))
    # - Recessed chased outer channel (rn 0.74..0.82)
    outer_groove = np.exp(-((rn - 0.78) / 0.045) ** 2)
    # - Sunburst fluted rays in mid-field (rn 0.35..0.72)
    in_rays = np.clip((rn - 0.34) / 0.05, 0.0, 1.0) * np.clip((0.73 - rn) / 0.05, 0.0, 1.0)
    rays = in_rays * np.cos(phi * 16.0)
    # - Raised inner ring (rn 0.25..0.33)
    inner_ring = np.exp(-((rn - 0.29) / 0.042) ** 2)
    # - Recessed groove around boss (rn 0.21..0.25)
    inner_groove = np.exp(-((rn - 0.22) / 0.032) ** 2)
    # - Domed central solar boss (rn < 0.20)
    boss = np.clip(1.0 - (rn / 0.20) ** 2, 0.0, 1.0)

    n_pad_h = fbm3d(pp, [75.0, 160.0], [0.6, 0.4])
    n_pad_age = fbm3d(pp, [22.0, 48.0], [0.6, 0.4])

    pad_tarnish = np.clip(
        0.58 * outer_groove
        + 0.48 * inner_groove
        + 0.35 * np.clip(-rays, 0.0, 1.0)
        + 0.24 * (1.0 - n_pad_age)
        - 0.24 * outer_rim
        - 0.22 * inner_ring
        - 0.25 * boss,
        0.0, 1.0
    )

    pad_gold = np.array([180.0, 130.0, 54.0], dtype=np.float32) / 255.0
    pad_dark = np.array([82.0, 52.0, 22.0], dtype=np.float32) / 255.0
    pad_alb = np.clip(
        pad_gold[None, :] * (1.0 - pad_tarnish[:, None]) + pad_dark[None, :] * pad_tarnish[:, None]
        + 0.06 * (outer_rim + inner_ring + boss)[:, None],
        0.04, 0.94
    )
    alb[ys, xs] = pad_alb

    orm[ys, xs, 0] = np.clip(0.84 - 0.56 * pad_tarnish + 0.08 * (outer_rim + boss), 0.16, 0.94)
    orm[ys, xs, 1] = np.clip(0.28 + 0.30 * pad_tarnish + 0.06 * (n_pad_h - 0.5), 0.24, 0.66)
    orm[ys, xs, 2] = np.clip(0.92 - 0.20 * pad_tarnish, 0.68, 0.96)

    h_pad_2d = np.zeros((H, W), dtype=np.float32)
    h_pad_vals = (
        0.75 * outer_rim
        - 0.55 * outer_groove
        + 0.36 * rays
        + 0.60 * inner_ring
        - 0.45 * inner_groove
        + 0.72 * boss
        + 0.18 * (n_pad_h - 0.5)
    )
    h_pad_2d[ys, xs] = h_pad_vals
    h_pad_2d = gaussian_filter(h_pad_2d, sigma=1.0)
    blend_height_into_normal(nrm, h_pad_2d, m_pad, strength=3.4)
    print(f"{cname:10s} refined: {len(ys)} px, alb={alb[ys,xs].mean(axis=0).round(3)}, orm={orm[ys,xs].mean(axis=0).round(3)}")

# ============================================================================
# 4. TURQUOISE BEAD BAND AT CROWN BASE (pid == 5) — subtle carved bead patina
# ============================================================================
m_bb = (pid == 5)
ys, xs = np.where(m_bb)
pbb = pos[ys, xs]
orig_bb = alb[ys, xs]
is_bb_turq = np.clip((orig_bb[:, 2] - orig_bb[:, 0] + 0.03) * 5.0, 0.0, 1.0)
n_bb = fbm3d(pbb, [90.0, 200.0], [0.6, 0.4])
# Slightly enrich bead mineral grain & matte roughness while keeping gold trim metallic
alb[ys, xs] = np.clip(orig_bb * (0.88 + 0.20 * n_bb[:, None]), 0.03, 0.95)
orm[ys, xs, 0] = np.clip(orm[ys, xs, 0] * (0.86 + 0.18 * n_bb), 0.20, 0.92)
orm[ys, xs, 1] = np.clip(0.30 * (1.0 - is_bb_turq) + 0.54 * is_bb_turq + 0.06 * (n_bb - 0.5), 0.25, 0.68)
orm[ys, xs, 2] = np.clip(0.88 * (1.0 - is_bb_turq) + 0.06 * is_bb_turq, 0.04, 0.92)
print(f"BeadBand refined: {len(ys)} px, turq_frac={is_bb_turq.mean():.2f}")

# ============================================================================
# SAVE MAPS & UPDATE MANIFEST.JSON
# ============================================================================
out_alb = np.clip(np.round(alb * 255.0), 0, 255).astype(np.uint8)
out_orm = np.clip(np.round(orm * 255.0), 0, 255).astype(np.uint8)
out_nrm = np.clip(np.round((nrm * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)

p_alb = f"{OUT_DIR}/king_left1_albedo.png"
p_orm = f"{OUT_DIR}/king_left1_orm.png"
p_nrm = f"{OUT_DIR}/king_left1_normal.png"

Image.fromarray(out_alb, mode="RGB").save(p_alb, optimize=True)
Image.fromarray(out_orm, mode="RGB").save(p_orm, optimize=True)
Image.fromarray(out_nrm, mode="RGB").save(p_nrm, optimize=True)

# Update bay1/manifest.json sha256 & bytes
with open(MANIFEST_PATH, "r") as f:
    mf = json.load(f)

for entry in mf.get("files", []):
    rel = entry.get("path", "")
    full = os.path.join("/dev/shm/q3-kings", rel)
    if rel.endswith(("king_left1_albedo.png", "king_left1_orm.png", "king_left1_normal.png")) and os.path.exists(full):
        raw = open(full, "rb").read()
        entry["bytes"] = len(raw)
        entry["sha256"] = hashlib.sha256(raw).hexdigest()
        print(f"Manifest updated: {rel} bytes={entry['bytes']} sha256={entry['sha256'][:12]}...")

with open(MANIFEST_PATH, "w") as f:
    json.dump(mf, f, indent=2)
    f.write("\n")

print("Done refining King 1 patina & relief!")

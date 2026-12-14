import hashlib, json, os, subprocess
from io import BytesIO
import numpy as np
from PIL import Image

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        h.update(f.read())
    return h.hexdigest()

def load_git_head_rgb(rel_path):
    raw = subprocess.check_output(['git', 'show', f'HEAD:{rel_path}'])
    return np.array(Image.open(BytesIO(raw)).convert('RGB'), dtype=np.float32)

# -------------------------------------------------------------------------
# 1. Upgrade mask_albedo.png & mask_orm.png (idempotent from HEAD)
# -------------------------------------------------------------------------
mask_dir = 'public/assets/burial/mask'
albedo_path = os.path.join(mask_dir, 'mask_albedo.png')
orm_path = os.path.join(mask_dir, 'mask_orm.png')

alb = load_git_head_rgb(albedo_path)
orm = load_git_head_rgb(orm_path)
H, W, _ = alb.shape
rng = np.random.default_rng(1922)

# A. Clean dark chin/neck & forehead muddy shadow in face UV region (y < 850, x < 1260)
face_alb = alb[:850, :1260]
face_orm = orm[:850, :1260]
r, g, b = face_alb[..., 0], face_alb[..., 1], face_alb[..., 2]
is_eye = (b > r + 15)
dark_mask = (~is_eye) & (r < 205)
blend = np.clip((205.0 - r) / 110.0, 0.0, 1.0) * dark_mask
gold_target = np.array([216.0, 168.0, 76.0], dtype=np.float32)
patina = rng.normal(0.0, 3.0, size=(850, 1260, 1)).astype(np.float32)
face_alb[:] = face_alb * (1.0 - 0.85 * blend[..., None]) + (gold_target + patina) * (0.85 * blend[..., None])
eye_target = np.array([34.0, 62.0, 174.0], dtype=np.float32)
face_alb[is_eye] = face_alb[is_eye] * 0.30 + eye_target * 0.70

face_orm[..., 0] = np.where(~is_eye, np.maximum(face_orm[..., 0], 224.0), face_orm[..., 0])
face_orm[..., 1] = np.where(~is_eye, np.clip(face_orm[..., 1] * 0.4 + 74.0 * 0.6, 58.0, 96.0), face_orm[..., 1])
face_orm[..., 2] = np.where(~is_eye, np.maximum(face_orm[..., 2], 234.0), 0.0)

# Clean dark brown neck/back box at y in [860..1180], x in [1200..2048]
neck_alb = alb[860:1180, 1200:]
neck_orm = orm[860:1180, 1200:]
nr = neck_alb[..., 0]
n_dark = np.clip((200.0 - nr) / 140.0, 0.0, 1.0)
neck_alb[:] = neck_alb * (1.0 - 0.82 * n_dark[..., None]) + gold_target * (0.82 * n_dark[..., None])
neck_orm[..., 0] = np.maximum(neck_orm[..., 0], 218.0)
neck_orm[..., 2] = np.maximum(neck_orm[..., 2], 230.0)

# B. Repaint ONLY the collar stone teardrops (x >= 1240, y < 860) — preserve metallic gold frame!
col_alb = alb[:860, 1240:]
col_orm = orm[:860, 1240:]
cr, cg, cb = col_alb[..., 0], col_alb[..., 1], col_alb[..., 2]
grain = rng.normal(0.0, 4.0, size=(860, W - 1240, 1)).astype(np.float32)

# Strictly match genuine red teardrops (high R, LOW G & LOW B — never gold where G > 110!)
is_red = (cr > 150) & (cg < 95) & (cb < 90) & (cr > cg + 65)
# Match bright green or cyan teardrops
is_turq = ((cg > cr + 18) & (cg > 90)) | ((cb > cr + 18) & (cg > cr + 14) & (cg > 95))
# Match navy/dark-blue or black teardrops
is_lapis = ((cb > cr + 18) & (~is_turq)) | ((cr < 60) & (cg < 60) & (cb < 68))

col_alb[is_red] = np.clip(np.array([154.0, 52.0, 38.0]) + grain[is_red], 0, 255)
col_alb[is_turq] = np.clip(np.array([56.0, 134.0, 138.0]) + grain[is_turq], 0, 255)
col_alb[is_lapis] = np.clip(np.array([34.0, 62.0, 168.0]) + grain[is_lapis], 0, 255)

is_stone = is_red | is_turq | is_lapis
col_orm[is_stone, 0] = 240.0
col_orm[is_stone, 1] = 86.0   # satin stone roughness ~0.34
col_orm[is_stone, 2] = 0.0    # non-metallic stone
# Keep metallic gold collar frame gleaming antique gold!
is_col_gold = (~is_stone) & (cr > 110) & (cg > 80)
col_orm[is_col_gold, 0] = np.maximum(col_orm[is_col_gold, 0], 220.0)
col_orm[is_col_gold, 1] = np.clip(col_orm[is_col_gold, 1], 68.0, 96.0)
col_orm[is_col_gold, 2] = np.maximum(col_orm[is_col_gold, 2], 230.0)

# C. Deepen & enrich royal cobalt lapis-lazuli star tiles in headdress (y >= 1220)
hd_alb = alb[1220:, :]
hd_orm = orm[1220:, :]
hr, hg, hb = hd_alb[..., 0], hd_alb[..., 1], hd_alb[..., 2]
hd_grain = rng.normal(0.0, 4.5, size=(H - 1220, W, 1)).astype(np.float32)

is_hd_blue = (hb > hr + 12)
is_hd_black = (hr < 42) & (hg < 42) & (hb < 48)
is_hd_lapis = is_hd_blue | is_hd_black

# Deep museum royal lapis lazuli (S11)
lapis_col = np.array([34.0, 66.0, 186.0], dtype=np.float32)
hd_alb[is_hd_lapis] = np.clip(lapis_col + hd_grain[is_hd_lapis], 0, 255)
hd_orm[is_hd_lapis, 0] = 242.0
hd_orm[is_hd_lapis, 1] = 84.0
hd_orm[is_hd_lapis, 2] = 0.0

# Lift muddy dark brown band right under the crown (y in 1530..1635, x in 420..1620)
band_alb = alb[1530:1635, 420:1620]
br = band_alb[..., 0]
b_dark = (br < 190) & (band_alb[..., 2] < br + 10)
band_alb[b_dark] = band_alb[b_dark] * 0.25 + gold_target * 0.75
orm[1530:1635, 420:1620, 0] = np.maximum(orm[1530:1635, 420:1620, 0], 220.0)

Image.fromarray(np.clip(alb, 0, 255).astype(np.uint8), mode='RGB').save(albedo_path, 'PNG', optimize=True)
Image.fromarray(np.clip(orm, 0, 255).astype(np.uint8), mode='RGB').save(orm_path, 'PNG', optimize=True)

mask_manifest_path = os.path.join(mask_dir, 'manifest.json')
with open(mask_manifest_path, 'r') as f:
    mm = json.load(f)
total_bytes = 0
for fname in ['mask.glb', 'mask_albedo.png', 'mask_normal.png', 'mask_orm.png']:
    fp = os.path.join(mask_dir, fname)
    sz = os.path.getsize(fp)
    mm['files'][fname] = {'bytes': sz, 'sha256': sha256_file(fp)}
    total_bytes += sz
mm['totalBytes'] = total_bytes
with open(mask_manifest_path, 'w') as f:
    json.dump(mm, f, indent=2)
    f.write('\n')
print('Updated mask textures & manifest:', total_bytes, 'bytes')

# -------------------------------------------------------------------------
# 2. Upgrade mummy_albedo.png & mummy_orm.png to rich antique weathered linen
# -------------------------------------------------------------------------
mummy_dir = 'public/assets/burial/mummy'
m_alb_path = os.path.join(mummy_dir, 'mummy_albedo.png')
m_orm_path = os.path.join(mummy_dir, 'mummy_orm.png')

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

strip_freq = 32.0
warp = 20.0 * np.sin(xx / 170.0) + 10.0 * np.cos(xx / 70.0 + yy / 280.0)
phase = ((yy + warp) / (H / strip_freq)) % 1.0
seam = np.exp(-((phase) / 0.10) ** 2) * 0.48 + np.exp(-((1.0 - phase) / 0.05) ** 2) * 0.28
strip_id = np.floor((yy + warp) / (H / strip_freq)).astype(np.int32)
strip_var = ((np.sin(strip_id * 12.9898) * 43758.5453) % 1.0 - 0.5) * 16.0

weave_x = np.sin(xx * 0.95) * 0.5 + 0.5
weave_y = np.sin(yy * 0.95) * 0.5 + 0.5
weave = (weave_x * 0.5 + weave_y * 0.5 - 0.5) * 11.0

mottle = (
    np.sin(xx / 135.0 + 0.7) * np.cos(yy / 125.0 - 0.4) * 14.0
    + np.sin(xx / 51.0 - yy / 59.0) * 9.0
    + rng.normal(0.0, 4.0, size=(H, W)).astype(np.float32)
)

# Deep antique museum linen (S11: aged dusty umber-taupe, NOT bright cream or yellow)
base_r = 98.0 + strip_var + weave + mottle
base_g = 80.0 + strip_var * 0.90 + weave * 0.88 + mottle * 0.88
base_b = 58.0 + strip_var * 0.78 + weave * 0.78 + mottle * 0.78

shade = 1.0 - seam
m_alb = np.stack([base_r * shade, base_g * shade, base_b * shade], axis=-1)

# Pillow region (bottom-left y >= 1536, x < 1260): crumpled aged dusty linen pillow
pil_y = yy[1536:, :1260]
pil_x = xx[1536:, :1260]
wrinkle = (
    np.sin(pil_y / 34.0 + np.sin(pil_x / 85.0) * 1.8) * 0.5 + 0.5
) * 0.28 + (np.sin(pil_x / 58.0 + pil_y / 102.0) * 0.5 + 0.5) * 0.14
pil_shade = 0.86 - wrinkle
m_alb[1536:, :1260, 0] = (92.0 + weave[1536:, :1260] + mottle[1536:, :1260]) * pil_shade
m_alb[1536:, :1260, 1] = (75.0 + weave[1536:, :1260] * 0.9 + mottle[1536:, :1260] * 0.9) * pil_shade
m_alb[1536:, :1260, 2] = (54.0 + weave[1536:, :1260] * 0.8 + mottle[1536:, :1260] * 0.8) * pil_shade

m_ao = np.clip(234.0 - seam * 105.0 + mottle * 0.8, 105.0, 246.0)
m_ao[1536:, :1260] = np.clip(226.0 - wrinkle * 120.0, 115.0, 240.0)
m_rough = np.clip(244.0 + rng.normal(0.0, 3.0, size=(H, W)).astype(np.float32), 236.0, 252.0)
m_metal = np.zeros((H, W), dtype=np.float32)
m_orm = np.stack([m_ao, m_rough, m_metal], axis=-1)

Image.fromarray(np.clip(m_alb, 0, 255).astype(np.uint8), mode='RGB').save(m_alb_path, 'PNG', optimize=True)
Image.fromarray(np.clip(m_orm, 0, 255).astype(np.uint8), mode='RGB').save(m_orm_path, 'PNG', optimize=True)

mummy_manifest_path = os.path.join(mummy_dir, 'manifest.json')
with open(mummy_manifest_path, 'r') as f:
    mum = json.load(f)
total_m_bytes = 0
for fname in list(mum['files'].keys()):
    fp = os.path.join(mummy_dir, fname)
    sz = os.path.getsize(fp)
    mum['files'][fname] = {'bytes': sz, 'sha256': sha256_file(fp)}
    total_m_bytes += sz
mum['totalBytes'] = total_m_bytes
with open(mummy_manifest_path, 'w') as f:
    json.dump(mum, f, indent=2)
    f.write('\n')
print('Updated mummy textures & manifest:', total_m_bytes, 'bytes')

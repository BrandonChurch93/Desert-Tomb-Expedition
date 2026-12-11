import json, hashlib
import numpy as np
from PIL import Image, ImageFilter

def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

alb = np.array(Image.open('public/assets/gallery/kings/king3/maps/king3_albedo.png').convert('RGB'), dtype=np.float32) / 255.0
orm = np.array(Image.open('public/assets/gallery/kings/king3/maps/king3_orm.png').convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open('public/assets/gallery/kings/king3/maps/king3_normal.png').convert('RGB'), dtype=np.float32) / 255.0
H, W = alb.shape[:2]

p0 = srgb_to_lin(np.array(Image.open('/dev/shm/tmp-q3/king3-bake/king3_pos_uv0.png').convert('RGB').resize((W, H), Image.Resampling.NEAREST), dtype=np.float32) / 255.0)
valid0 = p0.sum(axis=2) > 0.01

# Strictly isolate King 3's diamond-lattice robe (never arms, mace, spear, face, or feet)
robe_z = valid0 & (p0[:, :, 2] > 0.075) & (p0[:, :, 2] < 0.675)
r, g, b = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]
teal = robe_z & (g > r + 0.03) & (g > 0.12)
red_cell = robe_z & (r > g + 0.05) & (r > b + 0.08) & (orm[:, :, 2] < 0.5)
cells = teal | red_cell

# Lattice strips sit directly between diamond cells (within 19px of a diamond cell)
cells_u8 = (cells * 255).astype(np.uint8)
cells_dil = np.array(Image.fromarray(cells_u8).filter(ImageFilter.MaxFilter(19))) > 0
lattice_gold = robe_z & (~cells) & cells_dil & (orm[:, :, 2] >= 0.35)
lattice_dark = robe_z & (~cells) & cells_dil & (orm[:, :, 2] < 0.35)
robe_zone = cells | lattice_gold | lattice_dark

# Build smooth profile masks using Gaussian blurs of cells & lattice
# cell_core is 1 inside the center of each diamond and 0 at its outer edge
cell_blur = np.array(Image.fromarray(cells_u8).filter(ImageFilter.GaussianBlur(radius=3.5)), dtype=np.float32) / 255.0
# lattice_ridge is highest at the center spine of each gold lattice rib, sloping down toward the diamond borders
lat_u8 = (lattice_gold * 255).astype(np.uint8)
lat_blur = np.array(Image.fromarray(lat_u8).filter(ImageFilter.GaussianBlur(radius=3.0)), dtype=np.float32) / 255.0
lat_ridge = np.clip((lat_blur - 0.18) / 0.65, 0.0, 1.0) * lattice_gold.astype(np.float32)

# Recessed bezel groove right along the boundary between gold lattice and diamond cells
cell_edge_ring = cells & (cell_blur < 0.72)
lat_edge_ring = lattice_gold & (lat_blur < 0.55)

# Fine hammered gold & carved stone grain
rng = np.random.default_rng(308)
def make_noise(res, sigma=0.8):
    g_n = rng.standard_normal((res, res)).astype(np.float32)
    img = Image.fromarray(np.clip((g_n * 0.25 + 0.5) * 255, 0, 255).astype(np.uint8))
    if sigma > 0:
        img = img.filter(ImageFilter.GaussianBlur(radius=sigma))
    img = img.resize((W, H), Image.Resampling.BILINEAR)
    return (np.array(img, dtype=np.float32) / 255.0 - 0.5) * 2.0

grain_med = make_noise(384, 0.7)
grain_fine = make_noise(960, 0.4)
micro = 0.55 * grain_med + 0.45 * grain_fine

out_alb = alb.copy()
out_orm = orm.copy()
out_nrm = nrm.copy()

# 1. PROUD RAISED BURNISHED GOLD LATTICE RIBS
# Lift dull lattice gold [140, 108, 67] -> gleaming burnished antique gold (~[192, 142, 54]) on the crest,
# with darker recessed patina along the groove edges where ribs meet the diamond pockets
crest_w = lat_ridge
gold_r = np.clip((0.52 + 0.28 * crest_w) * (1.0 + 0.10 * micro), 0.0, 1.0)
gold_g = np.clip((0.36 + 0.22 * crest_w) * (1.0 + 0.10 * micro), 0.0, 1.0)
gold_b = np.clip((0.13 + 0.09 * crest_w) * (1.0 + 0.08 * micro), 0.0, 1.0)

# Blend smoothly with existing albedo so natural large-scale folds/shadows remain
out_alb[lattice_gold, 0] = 0.30 * alb[lattice_gold, 0] + 0.70 * gold_r[lattice_gold]
out_alb[lattice_gold, 1] = 0.30 * alb[lattice_gold, 1] + 0.70 * gold_g[lattice_gold]
out_alb[lattice_gold, 2] = 0.30 * alb[lattice_gold, 2] + 0.70 * gold_b[lattice_gold]

# Raised crest gets bright AO (0.86..0.96), low satin-metallic roughness (0.25..0.34), high metalness (0.92)
out_orm[lattice_gold, 0] = np.clip(0.55 + 0.40 * crest_w[lattice_gold], 0.42, 0.96)
out_orm[lattice_gold, 1] = np.clip(0.42 - 0.15 * crest_w[lattice_gold] + 0.04 * micro[lattice_gold], 0.24, 0.48)
out_orm[lattice_gold, 2] = np.clip(0.86 + 0.08 * crest_w[lattice_gold], 0.84, 0.96)

# Darken the narrow groove between lattice & diamonds for crisp 3D shadow undercut
out_alb[lattice_dark] *= 0.65
out_orm[lattice_dark, 0] = np.minimum(out_orm[lattice_dark, 0], 0.20)
out_orm[lattice_dark, 1] = 0.88

# 2. RECESSED MATTE CARVED TURQUOISE & CARNELIAN DIAMOND POCKETS
# Subtle stone grain + recessed shadow rim right under the raised gold lattice
rim_shade = np.clip(0.55 + 0.45 * cell_blur, 0.45, 1.0)
out_alb[cells] = np.clip(alb[cells] * (1.06 + 0.14 * micro[cells, None]) * rim_shade[cells, None], 0.0, 1.0)
out_orm[cells, 0] = np.clip(orm[cells, 0] * (0.45 + 0.55 * cell_blur[cells]), 0.18, 0.88)
out_orm[cells, 1] = np.clip(0.66 + 0.10 * micro[cells], 0.54, 0.82)
out_orm[cells, 2] = 0.0

# 3. STRONG 3D RAISED-LATTICE NORMAL MAP RELIEF
height = np.zeros((H, W), dtype=np.float32)
# Proud domed gold lattice bars (+0.20 at edge up to +1.15 at spine)
height[lattice_gold] = 0.25 + 0.95 * lat_ridge[lattice_gold] + 0.08 * micro[lattice_gold]
# Deep recessed dark seam groove
height[lattice_dark] = -0.65
# Recessed diamond pockets (-0.50 at edges rising gently to -0.15 pillowed stone center)
height[cells] = -0.52 + 0.36 * cell_blur[cells] + 0.10 * micro[cells]

# Light Gaussian blur (1.0px) for clean rounded metallic bevel normals without aliasing
h_u8 = (np.clip(height * 0.35 + 0.5, 0.0, 1.0) * 255).astype(np.uint8)
h_blur = (np.array(Image.fromarray(h_u8).filter(ImageFilter.GaussianBlur(radius=1.0)), dtype=np.float32) / 255.0 - 0.5) / 0.35

zone_f = robe_zone.astype(np.float32)
gx = np.gradient(h_blur, axis=1) * 4.2 * zone_f
gy = np.gradient(h_blur, axis=0) * 4.2 * zone_f

nx = (nrm[:, :, 0] * 2.0 - 1.0) - gx
ny = (nrm[:, :, 1] * 2.0 - 1.0) - gy
nz = (nrm[:, :, 2] * 2.0 - 1.0)
nlen = np.sqrt(nx*nx + ny*ny + nz*nz + 1e-8)
out_nrm[:, :, 0] = np.clip(nx / nlen * 0.5 + 0.5, 0, 1)
out_nrm[:, :, 1] = np.clip(ny / nlen * 0.5 + 0.5, 0, 1)
out_nrm[:, :, 2] = np.clip(nz / nlen * 0.5 + 0.5, 0, 1)

Image.fromarray((np.clip(out_alb, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_albedo.png', optimize=True)
Image.fromarray((np.clip(out_orm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_orm.png', optimize=True)
Image.fromarray((np.clip(out_nrm, 0, 1) * 255).astype(np.uint8)).save('public/assets/gallery/kings/king3/maps/king3_normal.png', optimize=True)

man_path = 'public/assets/gallery/kings/king3/manifest.json'
man = json.load(open(man_path))
for entry in man['files']:
    if entry['path'] in (
        'public/assets/gallery/kings/king3/maps/king3_albedo.png',
        'public/assets/gallery/kings/king3/maps/king3_orm.png',
        'public/assets/gallery/kings/king3/maps/king3_normal.png',
    ):
        data = open(entry['path'], 'rb').read()
        entry['bytes'] = len(data)
        entry['sha256'] = hashlib.sha256(data).hexdigest()
json.dump(man, open(man_path, 'w'), indent=2)
open(man_path, 'a').write('\n')

print("lattice_gold new alb:", (out_alb[lattice_gold].mean(axis=0)*255).round(1), "orm:", (out_orm[lattice_gold].mean(axis=0)*255).round(1))
print("cells new alb:", (out_alb[cells].mean(axis=0)*255).round(1), "orm:", (out_orm[cells].mean(axis=0)*255).round(1))
print("robe normal std:", (out_nrm[robe_zone].std(axis=0)*255).round(1))

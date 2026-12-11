import json, struct, os
import numpy as np
from PIL import Image, ImageFilter

BASE = '/dev/shm/q3-kings/public/assets/gallery/kings/king6'
GLB_PATH = os.path.join(BASE, 'king6.glb')

def read_glb_all_prims(path):
    with open(path, 'rb') as f:
        magic, ver, length = struct.unpack('<4sII', f.read(12))
        jlen, jtype = struct.unpack('<II', f.read(8))
        gltf = json.loads(f.read(jlen).decode('utf-8'))
        blen, btype = struct.unpack('<II', f.read(8))
        bin_data = f.read(blen)

    def get_accessor(idx):
        acc = gltf['accessors'][idx]
        bv = gltf['bufferViews'][acc['bufferView']]
        offset = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
        comp_map = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
        cnt_map = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
        dtype = comp_map[acc['componentType']]
        ncomp = cnt_map[acc['type']]
        count = acc['count']
        stride = bv.get('byteStride', ncomp * np.dtype(dtype).itemsize)
        if stride == ncomp * np.dtype(dtype).itemsize:
            arr = np.frombuffer(bin_data, dtype=dtype, count=count * ncomp, offset=offset)
            return arr.reshape((count, ncomp)) if ncomp > 1 else arr
        out = np.empty((count, ncomp), dtype=dtype)
        for i in range(count):
            o = offset + i * stride
            out[i] = np.frombuffer(bin_data, dtype=dtype, count=ncomp, offset=o)
        return out if ncomp > 1 else out[:, 0]

    all_pos, all_nrm, all_uv, all_tris = [], [], [], []
    v_off = 0
    for mesh in gltf['meshes']:
        for prim in mesh['primitives']:
            if 'TEXCOORD_0' not in prim['attributes']:
                continue
            p = get_accessor(prim['attributes']['POSITION']).astype(np.float32)
            n = get_accessor(prim['attributes']['NORMAL']).astype(np.float32)
            u = get_accessor(prim['attributes']['TEXCOORD_0']).astype(np.float32)
            t = get_accessor(prim['indices']).astype(np.int32).reshape(-1, 3) + v_off
            all_pos.append(p); all_nrm.append(n); all_uv.append(u); all_tris.append(t)
            v_off += len(p)
    return (
        np.concatenate(all_pos, axis=0),
        np.concatenate(all_nrm, axis=0),
        np.concatenate(all_uv, axis=0),
        np.concatenate(all_tris, axis=0),
    )

print('Loading king6.glb...')
pos, nrm, uv, tris = read_glb_all_prims(GLB_PATH)
print(f'Loaded {len(pos)} verts, {len(tris)} tris, Y range=[{pos[:,1].min():.3f}, {pos[:,1].max():.3f}]')

# Weld vertices spatially (0.2 mm) so UV seam splits share 3D neighborhood
qpos = np.round(pos * 5000.0).astype(np.int64)
_, inv_idx, counts = np.unique(qpos, axis=0, return_inverse=True, return_counts=True)
n_unique = len(counts)
w_pos = np.zeros((n_unique, 3), dtype=np.float64)
w_nrm = np.zeros((n_unique, 3), dtype=np.float64)
np.add.at(w_pos, inv_idx, pos)
np.add.at(w_nrm, inv_idx, nrm)
w_pos /= counts[:, None]
w_nrm /= np.maximum(np.linalg.norm(w_nrm, axis=1, keepdims=True), 1e-8)

w_tris = inv_idx[tris]
e0 = np.concatenate([w_tris[:, 0], w_tris[:, 1], w_tris[:, 2]])
e1 = np.concatenate([w_tris[:, 1], w_tris[:, 2], w_tris[:, 0]])
u_e = np.concatenate([e0, e1])
v_e = np.concatenate([e1, e0])
deg_safe = np.maximum(np.bincount(u_e, minlength=n_unique).astype(np.float64), 1.0)

def laplacian_smooth(arr, iters=1):
    cur = arr.copy()
    for _ in range(iters):
        acc = np.zeros_like(cur)
        np.add.at(acc, u_e, cur[v_e])
        cur = acc / deg_safe[:, None]
    return cur

sm_fine = laplacian_smooth(w_pos, 2)
sm_med = laplacian_smooth(w_pos, 8)
curv_fine = np.sum((sm_fine - w_pos) * w_nrm, axis=1)
curv_med = np.sum((sm_med - w_pos) * w_nrm, axis=1)

def norm_pos(x, p_hi=97.5):
    pos_only = np.maximum(x, 0.0)
    scale = np.percentile(pos_only[pos_only > 0], p_hi) if np.any(pos_only > 0) else 1.0
    return np.clip(pos_only / max(scale, 1e-6), 0.0, 1.0)

v_concav = (0.55 * norm_pos(curv_fine, 97.5) + 0.45 * norm_pos(curv_med, 97.0))[inv_idx].astype(np.float32)
v_convex = norm_pos(-curv_med, 97.0)[inv_idx].astype(np.float32)
v_up = np.clip(w_nrm[:, 1], 0.0, 1.0)[inv_idx].astype(np.float32)

# Normalized height (0 at feet, 1 at crown) for subtle lower-hem sandstone dust
y_min, y_max = float(pos[:, 1].min()), float(pos[:, 1].max())
v_hnorm = np.clip((pos[:, 1] - y_min) / max(y_max - y_min, 1e-4), 0.0, 1.0).astype(np.float32)

# Rasterize into 1024x1024 UV space then gutter-fill & upsample to 2048x2048
S = 1024
uv_px = np.empty_like(uv)
uv_px[:, 0] = np.clip(uv[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv[:, 1], 0.0, 1.0) * (S - 1)

p0, p1, p2 = uv_px[tris[:, 0]], uv_px[tris[:, 1]], uv_px[tris[:, 2]]
pts = np.concatenate([
    p0, p1, p2,
    (p0 + p1) * 0.5, (p1 + p2) * 0.5, (p2 + p0) * 0.5,
    (p0 + p1 + p2) / 3.0,
    (2*p0 + p1 + p2) * 0.25, (p0 + 2*p1 + p2) * 0.25, (p0 + p1 + 2*p2) * 0.25
], axis=0)
ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)

weight_map = np.zeros((S, S), dtype=np.float32)
np.add.at(weight_map, (iy, ix), 1.0)

def rasterize_field(v_arr, sigma=1.6):
    a0, a1, a2 = v_arr[tris[:, 0]], v_arr[tris[:, 1]], v_arr[tris[:, 2]]
    vals = np.concatenate([
        a0, a1, a2,
        (a0 + a1) * 0.5, (a1 + a2) * 0.5, (a2 + a0) * 0.5,
        (a0 + a1 + a2) / 3.0,
        (2*a0 + a1 + a2) * 0.25, (a0 + 2*a1 + a2) * 0.25, (a0 + a1 + 2*a2) * 0.25
    ], axis=0)
    m = np.zeros((S, S), dtype=np.float32)
    np.add.at(m, (iy, ix), vals)
    valid = weight_map > 0
    m_avg = np.where(valid, m / np.maximum(weight_map, 1e-6), 0.0)
    img_m = Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8))
    img_w = Image.fromarray((valid.astype(np.uint8) * 255))
    bm = np.array(img_m.filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    bw = np.array(img_w.filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8))
    out = out.filter(ImageFilter.GaussianBlur(radius=0.8)).resize((2048, 2048), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

concav = rasterize_field(v_concav)
convex = rasterize_field(v_convex)
up_mask = rasterize_field(v_up)
hnorm = rasterize_field(v_hnorm)

# Load textures
alb = np.array(Image.open(os.path.join(BASE, 'king6_albedo.png')).convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open(os.path.join(BASE, 'king6_normal.png')).convert('RGB'), dtype=np.float32) / 255.0 * 2.0 - 1.0
orm = np.array(Image.open(os.path.join(BASE, 'king6_orm.png')).convert('RGB'), dtype=np.float32) / 255.0

# Masks:
# 1) Lapis blue inlay triangles (B noticeably stronger relative to R, or lower metalness blue)
raw_lapis = ((alb[:, :, 2] > alb[:, :, 0] * 0.78) & (alb[:, :, 2] > 0.14) & (orm[:, :, 2] < 0.75)).astype(np.float32)
lapis_mask = np.array(Image.fromarray((raw_lapis * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=1.2)), dtype=np.float32) / 255.0

# Bezel edge around lapis inlay (difference between dilated & eroded lapis mask)
lapis_dil = np.array(Image.fromarray((raw_lapis * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(radius=1.5)), dtype=np.float32) / 255.0
lapis_ero = np.array(Image.fromarray((raw_lapis * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(radius=1.2)), dtype=np.float32) / 255.0
bezel_ring = np.clip(lapis_dil - lapis_ero, 0.0, 1.0)

# 2) Metallic gold mask (high metalness, warm gold albedo, excluding lapis & very dark beard/eyes)
lum = 0.299 * alb[:, :, 0] + 0.587 * alb[:, :, 1] + 0.114 * alb[:, :, 2]
raw_gold = ((orm[:, :, 2] > 0.65) & (lum > 0.16) & ((alb[:, :, 0] - alb[:, :, 2]) > 0.10) & (lapis_mask < 0.25)).astype(np.float32)
gold_mask = np.array(Image.fromarray((raw_gold * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=1.5)), dtype=np.float32) / 255.0
print(f'Mask coverage: gold={gold_mask.mean():.3f}, lapis={lapis_mask.mean():.3f}, bezel={bezel_ring.mean():.3f}')

# Deterministic multi-scale hammered-gold & patina noise
rng = np.random.default_rng(6031)
def value_noise(size, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_broad = value_noise(2048, 28)
n_mid = value_noise(2048, 112)
n_hammer = value_noise(2048, 340)
n_fine = value_noise(2048, 960)

# Anisotropic fine burnish scratches
sc1 = (rng.random((2048, 2048), dtype=np.float32) > 0.968).astype(np.float32)
sc1_h = np.array(Image.fromarray((sc1 * 255).astype(np.uint8)).resize((256, 2048), Image.Resampling.BILINEAR).resize((2048, 2048), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
sc2 = (rng.random((2048, 2048), dtype=np.float32) > 0.968).astype(np.float32)
sc2_v = np.array(Image.fromarray((sc2 * 255).astype(np.uint8)).resize((2048, 256), Image.Resampling.BILINEAR).resize((2048, 2048), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
scratches = np.clip(sc1_h * 0.65 + sc2_v * 0.65, 0.0, 1.0)

# Hammered heightfield (cellular-like dimples via shaped multi-scale noise + lapis recessed bezel)
hammer_h = (n_hammer - 0.5) * 0.55 + (n_mid - 0.5) * 0.30 + (n_fine - 0.5) * 0.15
# Recess lapis slightly and raise metal bezel lip around it
height_field = hammer_h * gold_mask * 1.15 - lapis_mask * 0.55 + bezel_ring * 0.30 - concav * 0.35

# Compute tangent-space normal perturbation from heightfield gradients
gx = np.roll(height_field, -1, axis=1) - np.roll(height_field, 1, axis=1)
gy = np.roll(height_field, -1, axis=0) - np.roll(height_field, 1, axis=0)
# Perturb normals cleanly (stronger on hammered gold & lapis bezel edges)
strength = 1.65 * gold_mask + 2.40 * bezel_ring + 0.55 * lapis_mask
nrm_new = nrm.copy()
nrm_new[:, :, 0] -= gx * strength
nrm_new[:, :, 1] -= gy * strength
nrm_len = np.linalg.norm(nrm_new, axis=2, keepdims=True)
nrm_new /= np.maximum(nrm_len, 1e-6)

# Albedo refinement:
# 1) Cool the overly hot orange-amber cast on King 6's gold slightly into rich aged Mesopotamian antique gold-bronze
alb_new = alb.copy()
# Target gold shift: slight pull on red saturation, subtle lift on green/blue balance so it harmonizes with King 1 & King 7
gold_toned = np.stack([
    alb[:, :, 0] * 0.93,
    alb[:, :, 1] * 0.97 + 0.012,
    alb[:, :, 2] * 1.08 + 0.018,
], axis=2)
alb_new = alb_new * (1.0 - gold_mask[:, :, None]) + gold_toned * gold_mask[:, :, None]

# 2) Broad organic antique-gold mottling & subtle hammered tone variation
patina_var = (n_broad - 0.5) * 0.16 + (n_mid - 0.5) * 0.09 + (n_hammer - 0.5) * 0.05
alb_new *= (1.0 + patina_var[:, :, None] * gold_mask[:, :, None])

# 3) Deep dark-bronze tarnish in 3D concave crevices & lapis bezel grooves
tarnish = np.clip(concav * 0.72 + bezel_ring * 0.52 + (1.0 - n_broad) * concav * 0.25, 0.0, 0.85) * (0.35 + 0.65 * gold_mask)
bronze_dark = np.array([0.14, 0.09, 0.04], dtype=np.float32)
alb_new = alb_new * (1.0 - tarnish[:, :, None] * 0.62) + bronze_dark[None, None, :] * (tarnish[:, :, None] * 0.62)

# 4) Subtle warm burnished-gold highlight on convex ridges (shoulders, brow, cuffs, ziggurat corners)
burnish = np.clip(convex * (0.55 + 0.45 * n_mid) + scratches * 0.12, 0.0, 1.0) * gold_mask
alb_new = np.clip(alb_new + burnish[:, :, None] * np.array([0.075, 0.060, 0.025], dtype=np.float32), 0.0, 1.0)

# 5) Subtle settled tomb sandstone dust on upward-facing ledges (shoulders/crown tops) & lower hem
hem_mask = np.clip((0.18 - hnorm) / 0.18, 0.0, 1.0)
dust_mask = np.clip((up_mask ** 1.8) * 0.28 + hem_mask * 0.32, 0.0, 0.45) * (0.45 + 0.55 * n_broad)
sand_col = np.array([0.52, 0.39, 0.25], dtype=np.float32)
alb_new = alb_new * (1.0 - dust_mask[:, :, None] * 0.38) + sand_col[None, None, :] * (dust_mask[:, :, None] * 0.38)

# ORM refinement (R=AO, G=Roughness, B=Metalness):
orm_new = orm.copy()
# Deepen AO in 3D concave crevices & lapis bezel grooves
orm_new[:, :, 0] = np.clip(orm[:, :, 0] * (1.0 - concav * 0.38 - bezel_ring * 0.28), 0.08, 1.0)

# Organic antique-gold roughness: break up smooth uniform sheen (0.44 -> 0.26..0.68 depending on burnish vs tarnish/dust)
rough_delta = (
    (n_broad - 0.45) * 0.16
    + (n_mid - 0.5) * 0.10
    + (n_hammer - 0.5) * 0.06
    + tarnish * 0.22
    + dust_mask * 0.28
    - burnish * 0.16
)
orm_new[:, :, 1] = np.clip(orm[:, :, 1] + rough_delta * (0.35 + 0.65 * gold_mask), 0.16, 0.92)

# Slightly reduce metalness where tarnish or settled tomb dust coats the gold
orm_new[:, :, 2] = np.clip(orm[:, :, 2] - (tarnish * 0.18 + dust_mask * 0.35) * gold_mask, 0.0, 1.0)

# Save outputs
Image.fromarray((np.clip(alb_new, 0, 1) * 255).astype(np.uint8)).save(os.path.join(BASE, 'king6_albedo.png'), optimize=True)
Image.fromarray((np.clip(nrm_new * 0.5 + 0.5, 0, 1) * 255).astype(np.uint8)).save(os.path.join(BASE, 'king6_normal.png'), optimize=True)
Image.fromarray((np.clip(orm_new, 0, 1) * 255).astype(np.uint8)).save(os.path.join(BASE, 'king6_orm.png'), optimize=True)

for fn in ['king6_albedo.png', 'king6_normal.png', 'king6_orm.png']:
    p = os.path.join(BASE, fn)
    arr = np.array(Image.open(p))
    print(f'SAVED {fn}: {os.path.getsize(p):,} B  mean={arr.mean(axis=(0,1)).round(1)} std={arr.std(axis=(0,1)).round(1)}')

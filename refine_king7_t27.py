import json, struct, os
import numpy as np
from PIL import Image, ImageFilter

BASE = '/dev/shm/q3-kings/public/assets/gallery/kings/king7'
GLB_PATH = os.path.join(BASE, 'king7.glb')

def read_glb_mesh(path):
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

    prim = gltf['meshes'][0]['primitives'][0]
    pos = get_accessor(prim['attributes']['POSITION']).astype(np.float32)
    nrm = get_accessor(prim['attributes']['NORMAL']).astype(np.float32)
    uv = get_accessor(prim['attributes']['TEXCOORD_0']).astype(np.float32)
    idx = get_accessor(prim['indices']).astype(np.int32).reshape(-1, 3)
    return pos, nrm, uv, idx

print('Loading king7.glb...')
pos, nrm, uv, tris = read_glb_mesh(GLB_PATH)
n_verts = len(pos)
print(f'Loaded {n_verts} verts, {len(tris)} tris')

# Weld vertices spatially (0.2 mm) so UV seam splits share 3D neighborhood
qpos = np.round(pos * 5000.0).astype(np.int64)
_, inv_idx, counts = np.unique(qpos, axis=0, return_inverse=True, return_counts=True)
n_unique = len(counts)
w_pos = np.zeros((n_unique, 3), dtype=np.float64)
w_nrm = np.zeros((n_unique, 3), dtype=np.float64)
np.add.at(w_pos, inv_idx, pos)
np.add.at(w_nrm, inv_idx, nrm)
w_pos /= counts[:, None]
w_nrm_len = np.linalg.norm(w_nrm, axis=1, keepdims=True)
w_nrm /= np.maximum(w_nrm_len, 1e-8)

# Build welded undirected edges from triangles
w_tris = inv_idx[tris]
e0 = np.concatenate([w_tris[:, 0], w_tris[:, 1], w_tris[:, 2]])
e1 = np.concatenate([w_tris[:, 1], w_tris[:, 2], w_tris[:, 0]])
u = np.concatenate([e0, e1])
v = np.concatenate([e1, e0])
deg = np.bincount(u, minlength=n_unique).astype(np.float64)
deg_safe = np.maximum(deg, 1.0)

def laplacian_smooth(arr, iters=1):
    cur = arr.copy()
    for _ in range(iters):
        acc = np.zeros_like(cur)
        np.add.at(acc, u, cur[v])
        cur = acc / deg_safe[:, None]
    return cur

# Fine (2-iter) and medium (6-iter) 3D Laplacian displacement projected onto vertex normal
# Positive dot((smooth - pos), normal) => concave crevice; negative => convex ridge
sm_fine = laplacian_smooth(w_pos, 2)
sm_med = laplacian_smooth(w_pos, 7)

curv_fine = np.sum((sm_fine - w_pos) * w_nrm, axis=1)
curv_med = np.sum((sm_med - w_pos) * w_nrm, axis=1)

# Normalize robustly using percentiles
def norm_pos(x, p_hi=98.0):
    pos_only = np.maximum(x, 0.0)
    scale = np.percentile(pos_only[pos_only > 0], p_hi) if np.any(pos_only > 0) else 1.0
    return np.clip(pos_only / max(scale, 1e-6), 0.0, 1.0)

concav_fine = norm_pos(curv_fine, 97.5)
concav_med = norm_pos(curv_med, 97.0)
convex_med = norm_pos(-curv_med, 97.0)

v_concav = (0.58 * concav_fine + 0.42 * concav_med)[inv_idx].astype(np.float32)
v_convex = convex_med[inv_idx].astype(np.float32)

# Rasterize per-vertex concavity & convexity into 2048x2048 UV space (using fast vectorized triangle bbox rasterizer at 1024 then bilinear upsample -> ultra clean + fast!)
S = 1024
concav_map = np.zeros((S, S), dtype=np.float32)
convex_map = np.zeros((S, S), dtype=np.float32)
weight_map = np.zeros((S, S), dtype=np.float32)

# glTF UV v=0 is top of image
uv_px = np.empty_like(uv)
uv_px[:, 0] = np.clip(uv[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv[:, 1], 0.0, 1.0) * (S - 1)

p0 = uv_px[tris[:, 0]]
p1 = uv_px[tris[:, 1]]
p2 = uv_px[tris[:, 2]]
c0, c1, c2 = v_concav[tris[:, 0]], v_concav[tris[:, 1]], v_concav[tris[:, 2]]
x0, x1, x2 = v_convex[tris[:, 0]], v_convex[tris[:, 1]], v_convex[tris[:, 2]]

# Scatter vertices & triangle centroids + edge midpoints for dense, artifact-free UV coverage
pts = np.concatenate([
    p0, p1, p2,
    (p0 + p1) * 0.5, (p1 + p2) * 0.5, (p2 + p0) * 0.5,
    (p0 + p1 + p2) / 3.0,
    (2*p0 + p1 + p2) * 0.25, (p0 + 2*p1 + p2) * 0.25, (p0 + p1 + 2*p2) * 0.25
], axis=0)
vals_c = np.concatenate([
    c0, c1, c2,
    (c0 + c1) * 0.5, (c1 + c2) * 0.5, (c2 + c0) * 0.5,
    (c0 + c1 + c2) / 3.0,
    (2*c0 + c1 + c2) * 0.25, (c0 + 2*c1 + c2) * 0.25, (c0 + c1 + 2*c2) * 0.25
], axis=0)
vals_x = np.concatenate([
    x0, x1, x2,
    (x0 + x1) * 0.5, (x1 + x2) * 0.5, (x2 + x0) * 0.5,
    (x0 + x1 + x2) / 3.0,
    (2*x0 + x1 + x2) * 0.25, (x0 + 2*x1 + x2) * 0.25, (x0 + x1 + 2*x2) * 0.25
], axis=0)

ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)
np.add.at(concav_map, (iy, ix), vals_c)
np.add.at(convex_map, (iy, ix), vals_x)
np.add.at(weight_map, (iy, ix), 1.0)

# Fill tiny gaps via normalized Gaussian blur (gutter-safe)
def fill_and_upsample(m, w, sigma=1.4, out_size=2048):
    valid = w > 0
    m_avg = np.where(valid, m / np.maximum(w, 1e-6), 0.0)
    # Multi-pass hole fill via PIL GaussianBlur
    img_m = Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8))
    img_w = Image.fromarray((valid.astype(np.uint8) * 255))
    bm = np.array(img_m.filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    bw = np.array(img_w.filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    # Smooth slightly and upsample to 2048
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8))
    out = out.filter(ImageFilter.GaussianBlur(radius=0.8)).resize((out_size, out_size), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

concav = fill_and_upsample(concav_map, weight_map, sigma=1.6, out_size=2048)
convex = fill_and_upsample(convex_map, weight_map, sigma=1.6, out_size=2048)
print(f'UV concavity p50/p90/p99: {np.percentile(concav, [50, 90, 99]).round(3)}')

# Load existing 2048x2048 textures
alb_img = Image.open(os.path.join(BASE, 'king7_albedo.png')).convert('RGB')
nrm_img = Image.open(os.path.join(BASE, 'king7_normal.png')).convert('RGB')
orm_img = Image.open(os.path.join(BASE, 'king7_orm.png')).convert('RGB')

alb = np.array(alb_img, dtype=np.float32) / 255.0
nrm = np.array(nrm_img, dtype=np.float32) / 255.0 * 2.0 - 1.0
orm = np.array(orm_img, dtype=np.float32) / 255.0

# Soft metallic gold mask (protects red/black inlaid tunic scales and crown gems)
raw_gold = ((orm[:, :, 2] > 0.70) & (alb[:, :, 0] > 0.42) & (alb[:, :, 1] > 0.27) & ((alb[:, :, 0] - alb[:, :, 2]) > 0.14)).astype(np.float32)
gold_mask = np.array(
    Image.fromarray((raw_gold * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=1.5)),
    dtype=np.float32
) / 255.0

# Deterministic multi-scale hammered-gold noise & fine micro-scratches
rng = np.random.default_rng(7027)
def value_noise(size, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_broad = value_noise(2048, 32)
n_mid = value_noise(2048, 128)
n_hammer = value_noise(2048, 384)
n_fine = value_noise(2048, 1024)

# Directional micro-scratches (anisotropic blurred high-freq noise in 2 crossed angles)
sc1 = rng.random((2048, 2048), dtype=np.float32)
sc1 = (sc1 > 0.965).astype(np.float32)
sc1_h = np.array(Image.fromarray((sc1 * 255).astype(np.uint8)).resize((256, 2048), Image.Resampling.BILINEAR).resize((2048, 2048), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
sc2 = rng.random((2048, 2048), dtype=np.float32)
sc2 = (sc2 > 0.965).astype(np.float32)
sc2_v = np.array(Image.fromarray((sc2 * 255).astype(np.uint8)).resize((2048, 256), Image.Resampling.BILINEAR).resize((2048, 2048), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
scratches = np.clip((sc1_h + sc2_v) * 2.2, 0.0, 1.0)

# 1. Albedo refinement on gold_mask:
# - Crease tarnish toward deep aged bronze-umber [0.22, 0.14, 0.05]
# - Organic patina mottling (+/- 5%)
# - Subtle convex burnished champagne-gold lift (+3.5%)
tarnish_col = np.array([0.21, 0.135, 0.055], dtype=np.float32)
crease_amt = np.clip(concav * 0.62 + (concav ** 1.6) * 0.25, 0.0, 0.72) * gold_mask
mottle = ((n_broad * 0.45 + n_mid * 0.35 + n_hammer * 0.20) - 0.5) * 0.11 * gold_mask
burnish = (convex * 0.045) * gold_mask

alb_new = alb * (1.0 - crease_amt[:, :, None]) + tarnish_col[None, None, :] * crease_amt[:, :, None]
alb_new = alb_new * (1.0 + mottle[:, :, None] + burnish[:, :, None])
# Subtle warm bronze toning on scratches
alb_new = alb_new * (1.0 - scratches[:, :, None] * 0.07 * gold_mask[:, :, None])
alb_new = np.clip(alb_new, 0.0, 1.0)

# 2. ORM refinement on gold_mask:
# - AO (ch 0): deepen crevices cleanly
# - Roughness (ch 1): raise tarnished creases (+0.16), smooth burnished ridges (-0.04), add hammered breakup (+/- 0.07)
# - Metalness (ch 2): slightly lower in deepest tarnished grime crevices (-0.08) so tarnish catches warm diffuse light
ao_new = np.clip(orm[:, :, 0] * (1.0 - concav * 0.32 * gold_mask), 0.05, 1.0)
rough_breakup = ((n_broad * 0.35 + n_mid * 0.35 + n_hammer * 0.20 + n_fine * 0.10) - 0.48) * 0.15
rough_new = orm[:, :, 1] + gold_mask * (concav * 0.17 - convex * 0.035 + rough_breakup + scratches * 0.065)
rough_new = np.clip(rough_new, 0.18, 0.88)
metal_new = np.clip(orm[:, :, 2] - gold_mask * (concav * 0.09), 0.0, 1.0)
orm_new = np.stack([ao_new, rough_new, metal_new], axis=-1)

# 3. Normal map micro-detail (hammered planishing + fine scratches) on gold_mask:
h_field = (n_hammer * 0.55 + n_fine * 0.25 + scratches * 0.20)
gx = np.roll(h_field, -1, axis=1) - np.roll(h_field, 1, axis=1)
gy = np.roll(h_field, -1, axis=0) - np.roll(h_field, 1, axis=0)
strength = 0.22 * gold_mask
nrm_new = nrm.copy()
nrm_new[:, :, 0] += gx * strength
nrm_new[:, :, 1] += gy * strength
nlen = np.linalg.norm(nrm_new, axis=-1, keepdims=True)
nrm_new /= np.maximum(nlen, 1e-6)
nrm_out = np.clip(nrm_new * 0.5 + 0.5, 0.0, 1.0)

# Save optimized PNGs
Image.fromarray((alb_new * 255 + 0.5).astype(np.uint8)).save(os.path.join(BASE, 'king7_albedo.png'), optimize=True)
Image.fromarray((orm_new * 255 + 0.5).astype(np.uint8)).save(os.path.join(BASE, 'king7_orm.png'), optimize=True)
Image.fromarray((nrm_out * 255 + 0.5).astype(np.uint8)).save(os.path.join(BASE, 'king7_normal.png'), optimize=True)

gm = raw_gold > 0.5
print('AFTER gold albedo mean RGB:', alb_new[gm].mean(axis=0).round(3))
print('AFTER gold ORM mean:', orm_new[gm].mean(axis=0).round(3))
print('AFTER gold Roughness p5/p50/p95:', np.percentile(orm_new[gm, 1], [5, 50, 95]).round(3))
print('Saved King 7 Trial 27 textures cleanly.')

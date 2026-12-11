import json, struct, os
import numpy as np
from PIL import Image, ImageFilter

BASE = '/dev/shm/q3-kings/public/assets/gallery/kings/king8'
GLB_PATH = os.path.join(BASE, 'king8.glb')

def read_glb_mesh(path):
    with open(path, 'rb') as f:
        f.read(12)
        jlen, _ = struct.unpack('<II', f.read(8))
        gltf = json.loads(f.read(jlen).decode('utf-8'))
        blen, _ = struct.unpack('<II', f.read(8))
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
            out[i] = np.frombuffer(bin_data, dtype=dtype, count=ncomp, offset=offset + i * stride)
        return out if ncomp > 1 else out[:, 0]

    prim = gltf['meshes'][0]['primitives'][0]
    pos = get_accessor(prim['attributes']['POSITION']).astype(np.float32)
    nrm = get_accessor(prim['attributes']['NORMAL']).astype(np.float32)
    uv = get_accessor(prim['attributes']['TEXCOORD_0']).astype(np.float32)
    idx = get_accessor(prim['indices']).astype(np.int32).reshape(-1, 3)
    return pos, nrm, uv, idx

print('Loading king8.glb...')
pos, nrm, uv, tris = read_glb_mesh(GLB_PATH)
y_min, y_max = float(pos[:, 1].min()), float(pos[:, 1].max())
y_norm = np.clip((pos[:, 1] - y_min) / max(y_max - y_min, 1e-5), 0.0, 1.0)
print(f'Loaded {len(pos)} verts, {len(tris)} tris, y=[{y_min:.3f}, {y_max:.3f}]')

# Weld vertices spatially for 3D Laplacian concavity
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
u = np.concatenate([e0, e1])
v = np.concatenate([e1, e0])
deg = np.maximum(np.bincount(u, minlength=n_unique).astype(np.float64), 1.0)

def laplacian_smooth(arr, iters=2):
    cur = arr.copy()
    for _ in range(iters):
        acc = np.zeros_like(cur)
        np.add.at(acc, u, cur[v])
        cur = acc / deg[:, None]
    return cur

sm_fine = laplacian_smooth(w_pos, 2)
sm_med = laplacian_smooth(w_pos, 6)
curv_fine = np.sum((sm_fine - w_pos) * w_nrm, axis=1)
curv_med = np.sum((sm_med - w_pos) * w_nrm, axis=1)

def norm_pos(x, p_hi=97.5):
    p = np.maximum(x, 0.0)
    sc = np.percentile(p[p > 0], p_hi) if np.any(p > 0) else 1.0
    return np.clip(p / max(sc, 1e-6), 0.0, 1.0)

v_concav = (0.55 * norm_pos(curv_fine) + 0.45 * norm_pos(curv_med))[inv_idx].astype(np.float32)

# Rasterize y_norm and concavity into UV space (1024 -> 2048)
S = 1024
ymap = np.zeros((S, S), dtype=np.float32)
cmap = np.zeros((S, S), dtype=np.float32)
wmap = np.zeros((S, S), dtype=np.float32)

uv_px = np.clip(uv, 0.0, 1.0) * (S - 1)
p0, p1, p2 = uv_px[tris[:, 0]], uv_px[tris[:, 1]], uv_px[tris[:, 2]]
y0, y1, y2 = y_norm[tris[:, 0]], y_norm[tris[:, 1]], y_norm[tris[:, 2]]
c0, c1, c2 = v_concav[tris[:, 0]], v_concav[tris[:, 1]], v_concav[tris[:, 2]]

pts = np.concatenate([p0, p1, p2, (p0+p1)*0.5, (p1+p2)*0.5, (p2+p0)*0.5, (p0+p1+p2)/3.0], axis=0)
vy = np.concatenate([y0, y1, y2, (y0+y1)*0.5, (y1+y2)*0.5, (y2+y0)*0.5, (y0+y1+y2)/3.0], axis=0)
vc = np.concatenate([c0, c1, c2, (c0+c1)*0.5, (c1+c2)*0.5, (c2+c0)*0.5, (c0+c1+c2)/3.0], axis=0)

ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)
np.add.at(ymap, (iy, ix), vy)
np.add.at(cmap, (iy, ix), vc)
np.add.at(wmap, (iy, ix), 1.0)

def fill_up(m, w, sigma=1.8):
    valid = w > 0
    avg = np.where(valid, m / np.maximum(w, 1e-6), 0.0)
    bm = np.array(Image.fromarray((np.clip(avg, 0, 1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sigma)), dtype=np.float32)/255.0
    bw = np.array(Image.fromarray((valid.astype(np.uint8)*255)).filter(ImageFilter.GaussianBlur(sigma)), dtype=np.float32)/255.0
    filled = np.where(valid, avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    out = Image.fromarray((np.clip(filled, 0, 1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)).resize((2048, 2048), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

y_uv = fill_up(ymap, wmap, 1.8)
concav = fill_up(cmap, wmap, 1.6)

# Load textures
alb = np.array(Image.open(os.path.join(BASE, 'king8_albedo.png')).convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open(os.path.join(BASE, 'king8_normal.png')).convert('RGB'), dtype=np.float32) / 255.0 * 2.0 - 1.0
orm = np.array(Image.open(os.path.join(BASE, 'king8_orm.png')).convert('RGB'), dtype=np.float32) / 255.0

# Masks:
# 1. Cobalt-blue lapis robe pixels: B clearly > R and B > G
raw_blue = ((alb[:, :, 2] > alb[:, :, 0] + 0.12) & (alb[:, :, 2] > alb[:, :, 1] + 0.08) & (alb[:, :, 2] > 0.18)).astype(np.float32)
# Dilated blue neighborhood to identify gold geometric constellation lines embedded IN the blue robe (vs head/crown/inlay strip)
blue_dil = np.array(Image.fromarray((raw_blue * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(25)), dtype=np.float32) / 255.0
blue_soft = np.array(Image.fromarray((raw_blue * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), dtype=np.float32) / 255.0

# 2. Gold geometric constellation lines on the robe: warm yellow/gold pixels sitting inside blue_dil and below neck (y_uv < 0.78)
raw_gold_any = ((alb[:, :, 0] > 0.36) & (alb[:, :, 1] > 0.24) & ((alb[:, :, 0] - alb[:, :, 2]) > 0.12)).astype(np.float32)
raw_constel = raw_gold_any * (blue_dil > 0.5).astype(np.float32) * (y_uv < 0.77).astype(np.float32)
constel_soft = np.array(Image.fromarray((raw_constel * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32) / 255.0

# 3. Gold face/head/hands/bird (not constellation lines, above chest or metallic gold)
raw_head_gold = raw_gold_any * (1.0 - (raw_constel > 0.5).astype(np.float32)) * (orm[:, :, 2] > 0.55).astype(np.float32)
head_gold_soft = np.array(Image.fromarray((raw_head_gold * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), dtype=np.float32) / 255.0

print(f'Masks: blue={raw_blue.mean()*100:.1f}%, constel_gold={raw_constel.mean()*100:.2f}%, head_gold={raw_head_gold.mean()*100:.1f}%')

# Deterministic multi-scale weathering noise
rng = np.random.default_rng(8028)
def vnoise(size, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_broad = vnoise(2048, 24)
n_med = vnoise(2048, 96)
n_flake = vnoise(2048, 256)
n_fine = vnoise(2048, 768)

# Vertical sandstone dust streaks (anisotropic tall streaks)
st_raw = rng.random((2048, 512), dtype=np.float32)
streaks = np.array(Image.fromarray((st_raw * 255).astype(np.uint8)).resize((2048, 64), Image.Resampling.BILINEAR).resize((2048, 2048), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

# Lower-hem dust gradient (strongest near plinth y_uv=0..0.28)
hem_dust = np.clip((0.30 - y_uv) / 0.30, 0.0, 1.0) ** 1.35
dust_col = np.array([0.46, 0.37, 0.25], dtype=np.float32) # warm tomb sandstone dust
aged_lapis_tint = np.array([0.16, 0.20, 0.34], dtype=np.float32) # weathered fresco indigo-lapis

alb_new = alb.copy()
ao_new = orm[:, :, 0].copy()
rough_new = orm[:, :, 1].copy()
metal_new = orm[:, :, 2].copy()

# --- A. Weather cobalt-blue lapis robe ---
# Desaturate electric royal blue slightly & pull toward aged mineral indigo-lapis + mineral mottling + hem dust
luma = alb[:, :, 0] * 0.299 + alb[:, :, 1] * 0.587 + alb[:, :, 2] * 0.114
desat_blue = alb * 0.68 + luma[:, :, None] * 0.32
weathered_blue = desat_blue * 0.72 + aged_lapis_tint[None, None, :] * 0.28
# Mineral patina mottling & vertical streaks
mottle_b = ((n_broad * 0.45 + n_med * 0.35 + n_flake * 0.20) - 0.5) * 0.22
weathered_blue = weathered_blue * (1.0 + mottle_b[:, :, None])
# Add warm sandstone dust in crevices, lower hem, and patchy mineral wear
dust_amt_b = np.clip(hem_dust * (0.26 + 0.18 * n_med) + concav * 0.22 + np.maximum(0.0, streaks - 0.52) * 0.28, 0.0, 0.48)
weathered_blue = weathered_blue * (1.0 - dust_amt_b[:, :, None]) + dust_col[None, None, :] * dust_amt_b[:, :, None]

alb_new = alb_new * (1.0 - blue_soft[:, :, None]) + weathered_blue * blue_soft[:, :, None]
# Chalky matte mineral roughness on the robe (break up glossy lacquer feel)
rough_new = rough_new + blue_soft * (0.14 + n_med * 0.12 + dust_amt_b * 0.14 + concav * 0.08)
metal_new = np.clip(metal_new * (1.0 - blue_soft * 0.55), 0.0, 1.0)
ao_new = np.clip(ao_new * (1.0 - blue_soft * concav * 0.22), 0.05, 1.0)

# --- B. Age & flake the gold geometric constellation lines ---
# Organic wear/flaking mask: some stretches remain warm aged gold leaf, others are worn/flaked/tarnished
wear_field = n_broad * 0.35 + n_med * 0.35 + n_flake * 0.30
flake_loss = np.clip((wear_field - 0.42) * 2.1, 0.0, 0.72)  # up to 72% flaked/faded in worn patches
tarnished_gold = alb * np.array([0.74, 0.64, 0.48], dtype=np.float32) # aged antique gold-bronze
substrate_col = np.array([0.20, 0.19, 0.24], dtype=np.float32) # worn dusty lapis-bronze under-layer
aged_constel = tarnished_gold * (1.0 - flake_loss[:, :, None]) + substrate_col[None, None, :] * flake_loss[:, :, None]
# Also blend subtle hem dust over lower constellation lines
hem_d_c = np.clip(hem_dust * 0.38 + concav * 0.20, 0.0, 0.45)
aged_constel = aged_constel * (1.0 - hem_d_c[:, :, None]) + dust_col[None, None, :] * hem_d_c[:, :, None]

alb_new = alb_new * (1.0 - constel_soft[:, :, None]) + aged_constel * constel_soft[:, :, None]
# Worn constellation lines get higher matte roughness & reduced metalness where gold leaf flaked off
rough_new = rough_new + constel_soft * (0.12 + flake_loss * 0.28 + n_fine * 0.06)
metal_new = np.clip(metal_new - constel_soft * (0.15 + flake_loss * 0.55), 0.0, 1.0)

# --- C. Subtle 3D concavity tarnish & hammered roughness on King 8's gold face/crown/hands ---
tarnish_head = np.array([0.22, 0.14, 0.06], dtype=np.float32)
c_head = np.clip(concav * 0.55, 0.0, 0.65) * head_gold_soft
alb_new = alb_new * (1.0 - c_head[:, :, None]) + tarnish_head[None, None, :] * c_head[:, :, None]
rough_new = rough_new + head_gold_soft * (concav * 0.14 + (n_med - 0.5) * 0.10)
ao_new = np.clip(ao_new * (1.0 - head_gold_soft * concav * 0.25), 0.05, 1.0)

alb_new = np.clip(alb_new, 0.0, 1.0)
rough_new = np.clip(rough_new, 0.20, 0.94)
orm_new = np.stack([ao_new, rough_new, metal_new], axis=-1)

# --- D. Subtle mineral pitting / craquelure normal breakup on robe + constellation edges ---
h_field = n_flake * 0.50 + n_fine * 0.35 + streaks * 0.15
gx = np.roll(h_field, -1, axis=1) - np.roll(h_field, 1, axis=1)
gy = np.roll(h_field, -1, axis=0) - np.roll(h_field, 1, axis=0)
n_str = 0.20 * np.clip(blue_soft + constel_soft, 0.0, 1.0) + 0.14 * head_gold_soft
nrm_new = nrm.copy()
nrm_new[:, :, 0] += gx * n_str
nrm_new[:, :, 1] += gy * n_str
nrm_new /= np.maximum(np.linalg.norm(nrm_new, axis=-1, keepdims=True), 1e-6)
nrm_out = np.clip(nrm_new * 0.5 + 0.5, 0.0, 1.0)

Image.fromarray((alb_new * 255 + 0.5).astype(np.uint8)).save(os.path.join(BASE, 'king8_albedo.png'), optimize=True)
Image.fromarray((orm_new * 255 + 0.5).astype(np.uint8)).save(os.path.join(BASE, 'king8_orm.png'), optimize=True)
Image.fromarray((nrm_out * 255 + 0.5).astype(np.uint8)).save(os.path.join(BASE, 'king8_normal.png'), optimize=True)

bm = raw_blue > 0.5
cm = raw_constel > 0.5
print('AFTER blue robe albedo mean RGB:', alb_new[bm].mean(axis=0).round(3), 'rough mean:', orm_new[bm, 1].mean().round(3))
print('AFTER constel gold albedo mean RGB:', alb_new[cm].mean(axis=0).round(3), 'rough mean:', orm_new[cm, 1].mean().round(3))

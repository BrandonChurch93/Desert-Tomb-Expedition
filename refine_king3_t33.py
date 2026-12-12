#!/usr/bin/env python3
"""Trial 33 (Re-Judge 113 Gap 3): Unify King 3 in reverse view:
1. Warmer weathered-gold metallic patina & hammered micro-relief on pale/smooth upper arms & forearms.
2. Crisper arm-to-robe contact occlusion along the armhole border & 3D armpit/inner-arm crevices.
3. Subtle settled tomb sandstone dust creeping up King 3's tilted base (robe hem, ankles & feet).
"""
import json, struct, os
import numpy as np
from PIL import Image, ImageFilter

BASE = '/dev/shm/q3-kings/public/assets/gallery/kings/king3'
GLB_PATH = os.path.join(BASE, 'king3.glb')
ORIG = '/dev/shm/tmp-q3/king3-t33-orig'
MAPS = os.path.join(BASE, 'maps')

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

print('Loading king3.glb...')
pos, nrm, uv, tris = read_glb_mesh(GLB_PATH)
y_min, y_max = float(pos[:, 1].min()), float(pos[:, 1].max())
print(f'king3.glb: {len(pos)} verts, {len(tris)} tris, Y=[{y_min:.3f}, {y_max:.3f}]')

# Weld vertices spatially (0.2 mm) for 3D Laplacian concavity across UV seams
qpos = np.round(pos * 5000.0).astype(np.int64)
_, inv_idx, counts = np.unique(qpos, axis=0, return_inverse=True, return_counts=True)
nv = len(counts)
w_pos = np.zeros((nv, 3), dtype=np.float64)
w_nrm = np.zeros((nv, 3), dtype=np.float64)
np.add.at(w_pos, inv_idx, pos)
np.add.at(w_nrm, inv_idx, nrm)
w_pos /= counts[:, None]
w_nrm /= np.maximum(np.linalg.norm(w_nrm, axis=1, keepdims=True), 1e-8)

w_tris = inv_idx[tris]
e0 = np.concatenate([w_tris[:, 0], w_tris[:, 1], w_tris[:, 2]])
e1 = np.concatenate([w_tris[:, 1], w_tris[:, 2], w_tris[:, 0]])
u_e = np.concatenate([e0, e1])
v_e = np.concatenate([e1, e0])
deg_safe = np.maximum(np.bincount(u_e, minlength=nv).astype(np.float64), 1.0)

def laplacian_smooth(arr, iters=1):
    cur = arr.copy()
    for _ in range(iters):
        acc = np.zeros_like(cur)
        np.add.at(acc, u_e, cur[v_e])
        cur = acc / deg_safe[:, None]
    return cur

sm2 = laplacian_smooth(w_pos, 2)
sm8 = laplacian_smooth(w_pos, 8)
curv2 = np.sum((sm2 - w_pos) * w_nrm, axis=1)
curv8 = np.sum((sm8 - w_pos) * w_nrm, axis=1)

def norm_pos(x, p_hi=97.0):
    pos_only = np.maximum(x, 0.0)
    scale = np.percentile(pos_only[pos_only > 0], p_hi) if np.any(pos_only > 0) else 1.0
    return np.clip(pos_only / max(scale, 1e-6), 0.0, 1.0)

v_concav = (0.50 * norm_pos(curv2, 97.5) + 0.50 * norm_pos(curv8, 97.0))[inv_idx].astype(np.float32)
v_convex = norm_pos(-curv8, 97.0)[inv_idx].astype(np.float32)

# Arm 3D region (upper arms, shoulders, forearms, hands: Y in [1.45, 2.88], |X| >= 0.12)
v_arm = ((pos[:, 1] >= 1.45) & (pos[:, 1] <= 2.88) & (np.abs(pos[:, 0]) >= 0.12)).astype(np.float32)
# Normalized height (0 at feet/base, 1 at crown)
v_hnorm = np.clip((pos[:, 1] - y_min) / max(y_max - y_min, 1e-4), 0.0, 1.0).astype(np.float32)

# Rasterize per-vertex fields into 1024x1024 UV space then upsample to 2048x2048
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
w_map = np.zeros((S, S), dtype=np.float32)
np.add.at(w_map, (iy, ix), 1.0)

def rasterize_field(v_arr, sigma=1.5):
    a0, a1, a2 = v_arr[tris[:, 0]], v_arr[tris[:, 1]], v_arr[tris[:, 2]]
    vals = np.concatenate([
        a0, a1, a2,
        (a0 + a1) * 0.5, (a1 + a2) * 0.5, (a2 + a0) * 0.5,
        (a0 + a1 + a2) / 3.0,
        (2*a0 + a1 + a2) * 0.25, (a0 + 2*a1 + a2) * 0.25, (a0 + a1 + 2*a2) * 0.25
    ], axis=0)
    m = np.zeros((S, S), dtype=np.float32)
    np.add.at(m, (iy, ix), vals)
    valid = w_map > 0
    m_avg = np.where(valid, m / np.maximum(w_map, 1e-6), 0.0)
    img_m = Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8))
    img_w = Image.fromarray((valid.astype(np.uint8) * 255))
    bm = np.array(img_m.filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    bw = np.array(img_w.filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8))
    out = out.filter(ImageFilter.GaussianBlur(radius=0.8)).resize((2048, 2048), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

arm_3d = rasterize_field(v_arm, sigma=1.8)
concav = rasterize_field(v_concav, sigma=1.4)
convex = rasterize_field(v_convex, sigma=1.4)
hnorm = rasterize_field(v_hnorm, sigma=1.5)

# Load textures
alb = np.array(Image.open(os.path.join(ORIG, 'king3_albedo.png')).convert('RGB'), dtype=np.float32) / 255.0
nrm = np.array(Image.open(os.path.join(ORIG, 'king3_normal.png')).convert('RGB'), dtype=np.float32) / 255.0 * 2.0 - 1.0
orm = np.array(Image.open(os.path.join(ORIG, 'king3_orm.png')).convert('RGB'), dtype=np.float32) / 255.0

# Separate gold arm skin from emerald/gold diamond robe cleanly (morphological close on arm skin to avoid tiny dark-speck holes!)
lum = 0.299 * alb[:, :, 0] + 0.587 * alb[:, :, 1] + 0.114 * alb[:, :, 2]
is_emerald = (alb[:, :, 1] > alb[:, :, 0] * 0.85) & (alb[:, :, 2] > alb[:, :, 0] * 0.45) & (lum < 0.42)
raw_gold_skin = ((arm_3d > 0.35) & (~is_emerald) & (lum > 0.18) & (alb[:, :, 0] > alb[:, :, 2] * 1.25)).astype(np.float32)
# Morphological close (MaxFilter then MinFilter) fills any tiny dark patina pits inside the arm so zero specks ever trigger robe contact!
arm_closed = Image.fromarray((raw_gold_skin * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))
arm_skin = np.array(arm_closed.filter(ImageFilter.GaussianBlur(radius=2.5)), dtype=np.float32) / 255.0

# True robe mask: only large contiguous emerald/dark robe regions (MinFilter(9) strips any stray isolated pixels!)
raw_robe_bin = ((arm_3d > 0.15) & (np.array(arm_closed) < 128) & (lum < 0.38)).astype(np.uint8) * 255
robe_clean = Image.fromarray(raw_robe_bin).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(radius=5.0))
robe_dil = np.array(robe_clean, dtype=np.float32) / 255.0
arm_robe_contact = np.clip(robe_dil * arm_skin * 1.25 + concav * arm_skin * 0.72, 0.0, 0.85)

print(f'Masks: arm_skin={arm_skin.mean():.4f}, arm_robe_contact={(arm_robe_contact > 0.2).mean():.4f}')

# Multi-scale weathered hammered-gold & tomb-dust noise
rng = np.random.default_rng(3033)
def value_noise(size, grid):
    g = rng.random((grid, grid), dtype=np.float32)
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0

n_broad = value_noise(2048, 36)
n_mid = value_noise(2048, 128)
n_hammer = value_noise(2048, 384)
n_fine = value_noise(2048, 1024)

# 1. Normal map: hammered weathered-gold dimples on smooth upper arm & forearm
height_arm = ((n_hammer - 0.5) * 0.55 + (n_mid - 0.5) * 0.30 + (n_fine - 0.5) * 0.15) * arm_skin
gx = np.roll(height_arm, -1, axis=1) - np.roll(height_arm, 1, axis=1)
gy = np.roll(height_arm, -1, axis=0) - np.roll(height_arm, 1, axis=0)
nrm_new = nrm.copy()
nrm_new[:, :, 0] -= gx * 1.55 * arm_skin
nrm_new[:, :, 1] -= gy * 1.55 * arm_skin
nrm_new /= np.maximum(np.linalg.norm(nrm_new, axis=2, keepdims=True), 1e-6)

# 2. Albedo:
alb_new = alb.copy()
# (a) Warm & deepen the pale champagne upper arm into rich weathered antique tomb gold
warm_gold = np.stack([
    alb[:, :, 0] * 0.89,
    alb[:, :, 1] * 0.80,
    alb[:, :, 2] * 0.64,
], axis=2)
# Organic weathered-gold mottling across upper arm
patina_mod = 1.0 + (n_broad - 0.48) * 0.22 + (n_mid - 0.5) * 0.11 + (n_hammer - 0.5) * 0.05
warm_gold = np.clip(warm_gold * patina_mod[:, :, None], 0.0, 1.0)
alb_new = alb_new * (1.0 - arm_skin[:, :, None]) + warm_gold * arm_skin[:, :, None]

# (b) Crisper dark-bronze arm-to-robe contact occlusion & armpit/inner-elbow tarnish
bronze_dark = np.array([0.13, 0.085, 0.038], dtype=np.float32)
c_blend = np.clip(arm_robe_contact * 0.58, 0.0, 0.72)
alb_new = alb_new * (1.0 - c_blend[:, :, None]) + bronze_dark[None, None, :] * c_blend[:, :, None]

# (c) Subtle drifted sandstone tomb dust creeping up King 3's tilted base (lowest ~14% height: feet, ankles, bottom robe hem)
base_band = np.clip((0.14 - hnorm) / 0.14, 0.0, 1.0) ** 1.35
base_dust = np.clip(base_band * (0.42 + 0.58 * n_broad) * (0.75 + 0.45 * concav), 0.0, 0.62)
sand_col = np.array([0.55, 0.43, 0.29], dtype=np.float32)
alb_new = alb_new * (1.0 - base_dust[:, :, None] * 0.55) + sand_col[None, None, :] * (base_dust[:, :, None] * 0.55)

# 3. ORM (R=AO, G=Roughness, B=Metalness):
orm_new = orm.copy()
# Crisper AO at arm-to-robe contact & arm creases
orm_new[:, :, 0] = np.clip(orm[:, :, 0] * (1.0 - arm_robe_contact * 0.48), 0.06, 1.0)

# Weathered metallic roughness variation on arm + matte dust on tilted base
arm_rough_delta = (
    (n_broad - 0.46) * 0.18
    + (n_mid - 0.5) * 0.10
    + arm_robe_contact * 0.22
    - convex * 0.08
) * arm_skin
orm_new[:, :, 1] = np.clip(orm[:, :, 1] + arm_rough_delta + base_dust * 0.36, 0.18, 0.94)

# Keep arm richly metallic (boost slightly if pale/low-metalness, tarnish at contact, matte at dusty base)
arm_metal_target = np.clip(np.maximum(orm[:, :, 2], 0.84) - arm_robe_contact * 0.20, 0.55, 0.96)
orm_new[:, :, 2] = orm[:, :, 2] * (1.0 - arm_skin) + arm_metal_target * arm_skin
orm_new[:, :, 2] = np.clip(orm_new[:, :, 2] - base_dust * 0.52, 0.0, 1.0)

# Save outputs
Image.fromarray((np.clip(alb_new, 0, 1) * 255).astype(np.uint8)).save(os.path.join(MAPS, 'king3_albedo.png'), optimize=True)
Image.fromarray((np.clip(nrm_new * 0.5 + 0.5, 0, 1) * 255).astype(np.uint8)).save(os.path.join(MAPS, 'king3_normal.png'), optimize=True)
Image.fromarray((np.clip(orm_new, 0, 1) * 255).astype(np.uint8)).save(os.path.join(MAPS, 'king3_orm.png'), optimize=True)

for fn in ['king3_albedo.png', 'king3_normal.png', 'king3_orm.png']:
    p = os.path.join(MAPS, fn)
    op = os.path.join(ORIG, fn)
    print(f'SAVED {fn}: {os.path.getsize(op):,} B -> {os.path.getsize(p):,} B ({os.path.getsize(p)-os.path.getsize(op):+,} B)')

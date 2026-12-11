import json, struct, os
import numpy as np
from PIL import Image, ImageFilter

BASE = '/dev/shm/q3-kings/public/assets/gallery/kings/king3'
GLB_PATH = os.path.join(BASE, 'king3.glb')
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

pos, nrm, uv, tris = read_glb_mesh(GLB_PATH)
print(f'king3.glb: {len(pos)} verts, {len(tris)} tris')

# Load textures (2048x2048)
alb = np.array(Image.open(os.path.join(MAPS, 'king3_albedo.png')).convert('RGB'), dtype=np.float32) / 255.0
t_nrm = np.array(Image.open(os.path.join(MAPS, 'king3_normal.png')).convert('RGB'), dtype=np.float32) / 255.0 * 2.0 - 1.0
orm = np.array(Image.open(os.path.join(MAPS, 'king3_orm.png')).convert('RGB'), dtype=np.float32) / 255.0

# Identify arm & shoulder 3D region (both arms: y in [1.45, 2.58] and radial distance from torso spine)
arm_v = ((pos[:, 1] >= 1.55) & (pos[:, 1] <= 2.88) & (np.abs(pos[:, 0]) >= 0.14)).astype(np.float32)
# Detect UV seam vertices in 3D (vertices sharing same 3D pos within 0.5 mm but having different UVs)
qpos = np.round(pos * 2000.0).astype(np.int64)
_, inv_idx, counts = np.unique(qpos, axis=0, return_inverse=True, return_counts=True)
is_seam_v = (counts[inv_idx] > 1).astype(np.float32) * arm_v

# Rasterize arm_v and is_seam_v into 1024 -> 2048 UV space
S = 1024
amap = np.zeros((S, S), dtype=np.float32)
smap = np.zeros((S, S), dtype=np.float32)
wmap = np.zeros((S, S), dtype=np.float32)

uv_px = np.clip(uv, 0.0, 1.0) * (S - 1)
p0, p1, p2 = uv_px[tris[:, 0]], uv_px[tris[:, 1]], uv_px[tris[:, 2]]
a0, a1, a2 = arm_v[tris[:, 0]], arm_v[tris[:, 1]], arm_v[tris[:, 2]]
s0, s1, s2 = is_seam_v[tris[:, 0]], is_seam_v[tris[:, 1]], is_seam_v[tris[:, 2]]

pts = np.concatenate([p0, p1, p2, (p0+p1)*0.5, (p1+p2)*0.5, (p2+p0)*0.5, (p0+p1+p2)/3.0], axis=0)
va = np.concatenate([a0, a1, a2, (a0+a1)*0.5, (a1+a2)*0.5, (a2+a0)*0.5, (a0+a1+a2)/3.0], axis=0)
vs = np.concatenate([s0, s1, s2, (s0+s1)*0.5, (s1+s2)*0.5, (s2+s0)*0.5, (s0+s1+s2)/3.0], axis=0)

ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)
np.add.at(amap, (iy, ix), va)
np.add.at(smap, (iy, ix), vs)
np.add.at(wmap, (iy, ix), 1.0)

def up(m, w, blur=2.0):
    valid = w > 0
    avg = np.where(valid, m / np.maximum(w, 1e-6), 0.0)
    im = Image.fromarray((np.clip(avg, 0, 1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)).resize((2048, 2048), Image.Resampling.BILINEAR)
    return np.array(im, dtype=np.float32) / 255.0

arm_uv = (up(amap, wmap, 2.5) > 0.25).astype(np.float32)
arm_soft = np.array(Image.fromarray((arm_uv*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3.0)), dtype=np.float32) / 255.0
seam_uv = np.clip(up(smap, wmap, 4.0) * 3.0, 0.0, 1.0)

# Identify tunic (dark emerald/greenish/dark brown diamond scale robe) vs gilded arm pixels inside arm_uv
luma = alb[:, :, 0] * 0.299 + alb[:, :, 1] * 0.587 + alb[:, :, 2] * 0.114
is_gold = ((alb[:, :, 0] > 0.32) & (alb[:, :, 1] > 0.22) & ((alb[:, :, 0] - alb[:, :, 2]) > 0.10) & (orm[:, :, 2] > 0.55)).astype(np.float32)
is_tunic = ((1.0 - is_gold) & (luma < 0.35)).astype(np.float32) if False else ((1.0 - is_gold) * (luma < 0.38)).astype(np.float32)

# 1. Heal dark/black elbow-seam specks inside gold arm regions:
# A pixel is a dark speck if it's inside arm_uv, has low luma (< 0.22), and its 15px dilated neighborhood is predominantly gold (> 0.65)!
gold_neigh = np.array(Image.fromarray((is_gold * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(10)), dtype=np.float32) / 255.0
dark_speck = ((luma < 0.24) & (gold_neigh > 0.58) & (arm_soft > 0.35)).astype(np.float32)
speck_mask = np.clip(np.array(Image.fromarray((dark_speck * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(2.5)), dtype=np.float32) / 255.0 * 1.4, 0.0, 1.0)
print(f'arm_uv={arm_uv.mean()*100:.1f}%, elbow dark specks healed={dark_speck.sum():.0f} px')

# Build clean local gold inpaint target (weighted blur of only valid gold pixels)
def blur_rgb(arr, radius):
    return np.array(Image.fromarray((np.clip(arr, 0, 1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius)), dtype=np.float32) / 255.0

valid_gold = (is_gold * (1.0 - dark_speck)).astype(np.float32)
vg_blur = np.maximum(np.array(Image.fromarray((valid_gold*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10)), dtype=np.float32) / 255.0, 1e-4)
alb_gold_fill = np.clip(blur_rgb(alb * valid_gold[:, :, None], 10) / vg_blur[:, :, None], 0.0, 1.0)
orm_gold_fill = np.clip(blur_rgb(orm * valid_gold[:, :, None], 10) / vg_blur[:, :, None], 0.0, 1.0)
nrm01 = np.clip(t_nrm * 0.5 + 0.5, 0.0, 1.0)
nrm_gold_fill = np.clip(blur_rgb(nrm01 * valid_gold[:, :, None], 10) / vg_blur[:, :, None], 0.0, 1.0)

alb_new = alb * (1.0 - speck_mask[:, :, None]) + alb_gold_fill * speck_mask[:, :, None]
orm_new = orm * (1.0 - speck_mask[:, :, None]) + orm_gold_fill * speck_mask[:, :, None]
nrm_new01 = nrm01 * (1.0 - speck_mask[:, :, None]) + nrm_gold_fill * speck_mask[:, :, None]

# 2. Smooth & unify albedo, normal, and roughness across the arm/elbow UV seam + soften blotchy deltoid contrast
arm_gold_mask = np.clip((is_gold + speck_mask) * arm_soft, 0.0, 1.0)
alb_smooth = blur_rgb(alb_new, 14)
orm_smooth = blur_rgb(orm_new, 10)
nrm_smooth = blur_rgb(nrm_new01, 6)

# Stronger smoothing right along the elbow/arm UV seam (`seam_uv`), gentler tonal unification across whole upper arm
seam_blend = np.clip(seam_uv * 0.80 + arm_gold_mask * 0.28, 0.0, 0.85) * arm_gold_mask
alb_new = alb_new * (1.0 - seam_blend[:, :, None]) + alb_smooth * seam_blend[:, :, None]
orm_new = orm_new * (1.0 - (seam_blend * 0.70)[:, :, None]) + orm_smooth * (seam_blend * 0.70)[:, :, None]
nrm_new01 = nrm_new01 * (1.0 - (seam_uv * 0.75 * arm_gold_mask)[:, :, None]) + nrm_smooth * (seam_uv * 0.75 * arm_gold_mask)[:, :, None]

# 3. Soft tarnished-bronze contact shadow & subtle patina transition at the shoulder-to-tunic armhole boundary!
tunic_near = np.array(Image.fromarray((is_tunic * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9.0)), dtype=np.float32) / 255.0
armhole_band = np.clip(tunic_near * 2.2, 0.0, 1.0) * arm_gold_mask * (1.0 - is_tunic)
bronze_shadow = np.array([0.24, 0.16, 0.07], dtype=np.float32)
alb_new = alb_new * (1.0 - (armhole_band * 0.45)[:, :, None]) + bronze_shadow[None, None, :] * (armhole_band * 0.45)[:, :, None]
orm_new[:, :, 0] = np.clip(orm_new[:, :, 0] * (1.0 - armhole_band * 0.30), 0.05, 1.0)
orm_new[:, :, 1] = np.clip(orm_new[:, :, 1] + armhole_band * 0.14, 0.20, 0.90)

# Re-normalize tangent-space normal map cleanly
nrm_vec = nrm_new01 * 2.0 - 1.0
nrm_vec /= np.maximum(np.linalg.norm(nrm_vec, axis=-1, keepdims=True), 1e-6)
nrm_out = np.clip(nrm_vec * 0.5 + 0.5, 0.0, 1.0)

Image.fromarray((np.clip(alb_new, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(MAPS, 'king3_albedo.png'), optimize=True)
Image.fromarray((np.clip(orm_new, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(MAPS, 'king3_orm.png'), optimize=True)
Image.fromarray((nrm_out * 255 + 0.5).astype(np.uint8)).save(os.path.join(MAPS, 'king3_normal.png'), optimize=True)
print('Saved King 3 Trial 29 shoulder/arm seam blend textures cleanly.')

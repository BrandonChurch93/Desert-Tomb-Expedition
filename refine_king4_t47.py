import struct, json, hashlib, os
import numpy as np
from PIL import Image

ROOT = '/dev/shm/q3-kings/public/assets/gallery/kings/king4'
GLB_PATH = f'{ROOT}/king4.glb'
ALB_PATH = f'{ROOT}/maps/king4_albedo.png'
ORM_PATH = f'{ROOT}/maps/king4_orm.png'
MAN_PATH = f'{ROOT}/manifest.json'

print('1. Loading king4.glb to build UV -> y_norm mask...')
data = open(GLB_PATH, 'rb').read()
jlen = struct.unpack_from('<I', data, 12)[0]
gltf = json.loads(data[20:20+jlen].decode('utf-8'))
buf = data[20 + jlen + 8:]

def acc_arr(idx):
    a = gltf['accessors'][idx]
    bv = gltf['bufferViews'][a['bufferView']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    ct = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]
    nc = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(buf, dtype=ct, count=a['count']*nc, offset=off).reshape(-1, nc)

alb_img = Image.open(ALB_PATH).convert('RGB')
orm_img = Image.open(ORM_PATH).convert('RGB')
H, W = alb_img.size[1], alb_img.size[0]
alb = np.array(alb_img, dtype=np.float32) / 255.0
orm = np.array(orm_img, dtype=np.float32) / 255.0

GH, GW = 256, 256
ysum = np.zeros((GH, GW), dtype=np.float32)
ycnt = np.zeros((GH, GW), dtype=np.float32)

all_y = []
for m in gltf['meshes']:
    for p in m['primitives']:
        pos = acc_arr(p['attributes']['POSITION'])
        all_y.append(pos[:, 1])
y_all = np.concatenate(all_y)
y_min, y_max = float(y_all.min()), float(y_all.max())

for m in gltf['meshes']:
    for p in m['primitives']:
        pos = acc_arr(p['attributes']['POSITION'])
        uv = acc_arr(p['attributes']['TEXCOORD_0'])
        yn = (pos[:, 1] - y_min) / (y_max - y_min + 1e-8)
        gx = np.clip((uv[:, 0] * GW).astype(int), 0, GW - 1)
        gy = np.clip((uv[:, 1] * GH).astype(int), 0, GH - 1)
        np.add.at(ysum, (gy, gx), yn)
        np.add.at(ycnt, (gy, gx), 1.0)

ygrid = np.where(ycnt > 0, ysum / np.maximum(ycnt, 1.0), -1.0)
for _ in range(16):
    miss = ygrid < 0
    if not miss.any():
        break
    acc = np.zeros_like(ygrid)
    cnt = np.zeros_like(ygrid)
    for dy, dx in ((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,1),(-1,1),(1,-1)):
        sh = np.roll(np.roll(ygrid, dy, axis=0), dx, axis=1)
        ok = sh >= 0
        acc += np.where(ok, sh, 0.0)
        cnt += ok.astype(np.float32)
    fill = miss & (cnt > 0)
    ygrid[fill] = acc[fill] / cnt[fill]
ygrid = np.where(ygrid < 0, 0.5, ygrid)

yn_full = np.array(Image.fromarray((ygrid * 255.0).astype(np.uint8)).resize((W, H), Image.BILINEAR), dtype=np.float32) / 255.0

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

print('2. Uncrushing AO, lifting warm antique gold, and tuning satin specular on king4...')
ao = orm[:, :, 0].copy()
rough = orm[:, :, 1].copy()
metal = orm[:, :, 2].copy()

# 1) Uncrush AO across king4 (torso/arms was 0.392, p10=0.149 -> lift floor to 0.62)
ao_new = np.clip(0.62 + 0.38 * ao, 0.62, 1.0)

m_feet   = 1.0 - smoothstep(0.09, 0.12, yn_full)
m_skirt  = smoothstep(0.09, 0.12, yn_full) * (1.0 - smoothstep(0.49, 0.53, yn_full))
m_torso  = smoothstep(0.49, 0.53, yn_full) * (1.0 - smoothstep(0.71, 0.74, yn_full))
m_head   = smoothstep(0.71, 0.74, yn_full) * (1.0 - smoothstep(0.84, 0.87, yn_full))
m_crown  = smoothstep(0.84, 0.87, yn_full)

lum = 0.299 * alb[:, :, 0] + 0.587 * alb[:, :, 1] + 0.114 * alb[:, :, 2]
# Separate gold body/linen from dark triangle borders & collar inlays
is_gold = smoothstep(0.14, 0.28, lum)

alb_new = alb.copy()

# 2) Skirt: lift warm woven gold panels (+26%), keep dark geometric triangle borders crisp
skirt_gain = 1.0 + m_skirt * (0.06 + 0.24 * is_gold)
alb_new[:, :, 0] *= skirt_gain * (1.0 + 0.06 * m_skirt * is_gold)
alb_new[:, :, 1] *= skirt_gain * (1.0 + 0.03 * m_skirt * is_gold)
alb_new[:, :, 2] *= skirt_gain * (1.0 - 0.04 * m_skirt * is_gold)

# 3) Torso, arms, lotus scepters, face, neck: strong warm champagne-gold lift (+34%)
m_upper = m_torso + m_head
upper_gain = 1.0 + m_upper * (0.10 + 0.30 * is_gold)
alb_new[:, :, 0] *= upper_gain * (1.0 + 0.08 * m_upper * is_gold)
alb_new[:, :, 1] *= upper_gain * (1.0 + 0.05 * m_upper * is_gold)
alb_new[:, :, 2] *= upper_gain * (1.0 - 0.02 * m_upper * is_gold)

# Subtle lapis-teal inlay tint on dark broad-collar bands (upper chest y_norm 0.62..0.72)
is_collar_dark = m_torso * (1.0 - is_gold) * smoothstep(0.61, 0.66, yn_full)
alb_new[:, :, 0] += is_collar_dark * 0.03
alb_new[:, :, 1] += is_collar_dark * 0.08
alb_new[:, :, 2] += is_collar_dark * 0.15

# 4) Crown & twin-plume headdress (0.85..1.0): warm gilded bronze lift (+32%) so plumes catch rim light
crown_gain = 1.0 + m_crown * (0.14 + 0.24 * is_gold)
alb_new[:, :, 0] *= crown_gain * (1.0 + 0.08 * m_crown)
alb_new[:, :, 1] *= crown_gain * (1.0 + 0.05 * m_crown)
alb_new[:, :, 2] *= crown_gain * (1.0 - 0.04 * m_crown)

# 5) Feet/ankles: warm gold lift (+22%)
feet_gain = 1.0 + m_feet * (0.08 + 0.18 * is_gold)
alb_new[:, :, 0] *= feet_gain
alb_new[:, :, 1] *= feet_gain
alb_new[:, :, 2] *= feet_gain

# 6) Roughness & Metalness: satin gilded bronze (R ~0.35..0.41, M ~0.58..0.64) so reverse-view
# indirect warm bounce + bay-4 torch catchlights model King 4 cleanly without going black
rough_new = np.clip(rough - 0.09 * is_gold, 0.33, 0.78)
metal_new = np.clip(metal * (1.0 - 0.24 * is_gold) - 0.10 * m_skirt * is_gold, 0.25, 0.75)

alb_out = np.clip(alb_new, 0.0, 1.0)
orm_out = np.stack([np.clip(ao_new, 0.0, 1.0), rough_new, metal_new], axis=-1)

old_alb_sz = os.path.getsize(ALB_PATH)
old_orm_sz = os.path.getsize(ORM_PATH)

print('3. Saving king4_albedo.png & king4_orm.png and updating manifest.json...')
Image.fromarray((alb_out * 255.0 + 0.5).astype(np.uint8), 'RGB').save(ALB_PATH, 'PNG', optimize=True)
Image.fromarray((orm_out * 255.0 + 0.5).astype(np.uint8), 'RGB').save(ORM_PATH, 'PNG', optimize=True)

new_alb_sz = os.path.getsize(ALB_PATH)
new_orm_sz = os.path.getsize(ORM_PATH)

if os.path.exists(MAN_PATH):
    with open(MAN_PATH) as f:
        man = json.load(f)
    for rel in (ALB_PATH, ORM_PATH):
        b = open(rel, 'rb').read()
        sha = hashlib.sha256(b).hexdigest()
        bn = os.path.basename(rel)
        def walk(obj):
            if isinstance(obj, dict):
                p = obj.get('path') or obj.get('file') or obj.get('name') or ''
                if isinstance(p, str) and p.endswith(bn):
                    if 'sha256' in obj: obj['sha256'] = sha
                    if 'bytes' in obj: obj['bytes'] = len(b)
                    if 'size' in obj: obj['size'] = len(b)
                for k, v in obj.items():
                    if k == bn and isinstance(v, dict):
                        if 'sha256' in v: v['sha256'] = sha
                        if 'bytes' in v: v['bytes'] = len(b)
                        if 'size' in v: v['size'] = len(b)
                    else:
                        walk(v)
            elif isinstance(obj, list):
                for v in obj:
                    walk(v)
        walk(man)
    with open(MAN_PATH, 'w') as f:
        json.dump(man, f, indent=2)
        f.write('\n')

print(f'   king4_albedo.png: {old_alb_sz:,} B -> {new_alb_sz:,} B ({new_alb_sz-old_alb_sz:+,} B)')
print(f'   king4_orm.png:    {old_orm_sz:,} B -> {new_orm_sz:,} B ({new_orm_sz-old_orm_sz:+,} B)')
print('   New AO mean/p10:', round(float(ao_new.mean()), 3), round(float(np.percentile(ao_new, 10)), 3))
print('Done!')

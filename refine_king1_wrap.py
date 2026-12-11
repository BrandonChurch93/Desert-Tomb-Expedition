import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, sobel, binary_dilation
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

GLB_PATH = "/dev/shm/q3-kings/public/assets/gallery/bay1/king_left1.glb"
ORIG_DIR = "/dev/shm/tmp-q3/king1-t19-orig"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/bay1/maps"
MANIFEST_PATH = "/dev/shm/q3-kings/public/assets/gallery/bay1/manifest.json"

print("1. Loading king_left1.glb and isolating wrap component (CC 1)...")
with open(GLB_PATH, "rb") as f:
    f.read(12)
    c0_len, _ = struct.unpack("<I4s", f.read(8))
    gltf = json.loads(f.read(c0_len))
    c1_len, _ = struct.unpack("<I4s", f.read(8))
    bin_data = f.read(c1_len)

def get_acc(idx):
    acc = gltf["accessors"][idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    ctype = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}[acc["componentType"]]
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    dtype = np.dtype("<" + ctype)
    stride = bv.get("byteStride", ncomp * dtype.itemsize)
    raw = np.frombuffer(bin_data, dtype=np.uint8, count=acc["count"] * stride, offset=off).reshape(acc["count"], stride)
    return np.frombuffer(raw[:, : ncomp * dtype.itemsize].tobytes(), dtype=dtype).reshape(acc["count"], ncomp)

prim = gltf["meshes"][0]["primitives"][0]
pos = get_acc(prim["attributes"]["POSITION"]).astype(np.float32)
uv = get_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
tris = get_acc(prim["indices"]).reshape(-1, 3)

# Connected components welded at 0.1mm
q = np.round(pos * 10000).astype(np.int64)
_, inv = np.unique(q, axis=0, return_inverse=True)
n_u = inv.max() + 1
t = inv[tris]
rows = np.concatenate([t[:, 0], t[:, 1], t[:, 2]])
cols = np.concatenate([t[:, 1], t[:, 2], t[:, 0]])
adj = csr_matrix((np.ones(len(rows), dtype=np.float32), (rows, cols)), shape=(n_u, n_u))
n_cc, labels = connected_components(adj, directed=False)
v_cc = labels[inv]

# Identify wrap component by Y span [-2.54..-0.80] and vertex count ~2400
wrap_cc = None
for c in range(n_cc):
    m = v_cc == c
    if m.sum() > 1500 and m.sum() < 4000:
        ymin, ymax = pos[m, 1].min(), pos[m, 1].max()
        if ymin < -2.4 and ymax < -0.7:
            wrap_cc = c
            break
assert wrap_cc is not None, "Could not locate wrap connected component!"
wrap_tri_mask = (v_cc[tris[:, 0]] == wrap_cc) & (v_cc[tris[:, 1]] == wrap_cc) & (v_cc[tris[:, 2]] == wrap_cc)
wrap_tris = tris[wrap_tri_mask]
print(f"   Wrap CC={wrap_cc}: {len(wrap_tris)} triangles")

print("2. Loading 4096x4096 King 1 PBR maps...")
alb = np.asarray(Image.open(f"{ORIG_DIR}/king_left1_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{ORIG_DIR}/king_left1_orm.png").convert("RGB"), dtype=np.float32) / 255.0
nrm = (np.asarray(Image.open(f"{ORIG_DIR}/king_left1_normal.png").convert("RGB"), dtype=np.float32) / 255.0) * 2.0 - 1.0
H, W = alb.shape[:2]

print("3. Rasterizing exact UV -> 3D world position for wrap triangles...")
wrap_mask = np.zeros((H, W), dtype=bool)
world_pos = np.zeros((H, W, 3), dtype=np.float32)

# glTF UV (u, v) -> image (x = u*(W-1), y = v*(H-1)) because flipY=false in Three.js GLTF loader
u_px = uv[:, 0] * (W - 1)
v_px = uv[:, 1] * (H - 1)

for tri in wrap_tris:
    i0, i1, i2 = tri
    x0, y0 = u_px[i0], v_px[i0]
    x1, y1 = u_px[i1], v_px[i1]
    x2, y2 = u_px[i2], v_px[i2]
    xmin = max(0, int(np.floor(min(x0, x1, x2))))
    xmax = min(W - 1, int(np.ceil(max(x0, x1, x2))))
    ymin = max(0, int(np.floor(min(y0, y1, y2))))
    ymax = min(H - 1, int(np.ceil(max(y0, y1, y2))))
    if xmin > xmax or ymin > ymax:
        continue
    denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    if abs(denom) < 1e-8:
        continue
    inv_d = 1.0 / denom
    xs = np.arange(xmin, xmax + 1, dtype=np.float32)
    ys = np.arange(ymin, ymax + 1, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)
    w0 = ((y1 - y2) * (gx - x2) + (x2 - x1) * (gy - y2)) * inv_d
    w1 = ((y2 - y0) * (gx - x2) + (x0 - x2) * (gy - y2)) * inv_d
    w2 = 1.0 - w0 - w1
    inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
    if not inside.any():
        continue
    p0, p1, p2 = pos[i0], pos[i1], pos[i2]
    sub_m = wrap_mask[ymin : ymax + 1, xmin : xmax + 1]
    sub_p = world_pos[ymin : ymax + 1, xmin : xmax + 1]
    sub_m[inside] = True
    sub_p[inside] = (
        w0[inside, None] * p0[None, :]
        + w1[inside, None] * p1[None, :]
        + w2[inside, None] * p2[None, :]
    )

# Dilate 5 pixels outward to cover UV bleed / mipmap borders cleanly
orig_mask = wrap_mask.copy()
cur_mask = wrap_mask.copy()
for _ in range(5):
    dil = binary_dilation(cur_mask)
    ring = dil & (~cur_mask)
    if not ring.any():
        break
    ry, rx = np.where(ring)
    acc_p = np.zeros((len(ry), 3), dtype=np.float32)
    cnt = np.zeros(len(ry), dtype=np.float32)
    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        ny = np.clip(ry + dy, 0, H - 1)
        nx = np.clip(rx + dx, 0, W - 1)
        valid = cur_mask[ny, nx]
        acc_p[valid] += world_pos[ny[valid], nx[valid]]
        cnt[valid] += 1.0
    ok = cnt > 0
    world_pos[ry[ok], rx[ok]] = acc_p[ok] / cnt[ok, None]
    cur_mask[ry[ok], rx[ok]] = True

wrap_mask = cur_mask
ys, xs = np.where(wrap_mask)
pw = world_pos[ys, xs]
print(f"   Wrap pixels (incl. bleed): {len(ys)} ({len(ys)/(H*W)*100:.1f}% of atlas)")

# 3D deterministic hash noise (seam-free across UV islands)
def hash3(ix, iy, iz):
    n = ix * 374761393 + iy * 668265263 + iz * 2147483647
    n = (n ^ (n >> 13)) * 1274126177
    n = n ^ (n >> 16)
    return (n & 0x7FFFFFFF).astype(np.float32) / float(0x7FFFFFFF)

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
    c0 = c00 * (1 - uy) + c10 * uy
    c1 = c01 * (1 - uy) + c11 * uy
    return c0 * (1 - uz) + c1 * uz

def fbm3d(p, freqs, weights):
    out = np.zeros(len(p), dtype=np.float32)
    wsum = 0.0
    for fr, wt in zip(freqs, weights):
        out += wt * noise3d(p, fr)
        wsum += wt
    return out / max(wsum, 1e-6)

print("4. Synthesizing SR3 08 cobalt-lapis and burnished gold chevrons...")
cx = -3.798
cz = -75.400
dx = pw[:, 0] - cx
dz = pw[:, 2] - cz
theta = np.arctan2(dz, dx)  # 0 = dead-center front (+X), +-pi/2 = sides, +-pi = back

# Symmetric chevron wave: V pointing DOWN at center-front (theta=0), sweeping UP on both hips (+-pi/2)
tri_wave = 1.0 - np.abs(2.0 * (np.abs(theta) / np.pi) - 1.0)
# Smooth apex slightly so the V-point feels hand-carved/wrapped rather than razor-aliased
tri_smooth = np.sqrt(tri_wave * tri_wave + 0.008) - np.sqrt(0.008)

pitch = 0.156  # ~11.1 bold chevron cycles from Y=-2.537 to Y=-0.802 (matching SR3 08)
chevron_amp = 0.215
y_chev = pw[:, 1] - chevron_amp * tri_smooth
phase = (y_chev + 2.55) / pitch
frac = phase - np.floor(phase)  # [0, 1)

# Band layout within each cycle:
# - [0.00..0.03] & [0.58..0.61] : dark recessed bevel groove between bands
# - [0.03..0.58]                : deep royal cobalt-lapis inlay band (55% of cycle)
# - [0.61..1.00]                : proud burnished metallic gold band (39% of cycle)
def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

# Gold vs lapis mask (1 = gold, 0 = lapis)
is_gold = smoothstep(0.580, 0.610, frac) * (1.0 - smoothstep(0.972, 0.998, frac))
# Add clean gold hem at bottom (y < -2.495) and waist border at top (y > -0.835)
hem_gold = np.clip((-2.490 - pw[:, 1]) / 0.018, 0.0, 1.0)
waist_gold = np.clip((pw[:, 1] - (-0.840)) / 0.018, 0.0, 1.0)
is_gold = np.clip(np.maximum.reduce([is_gold, hem_gold, waist_gold]), 0.0, 1.0)
is_lapis = 1.0 - is_gold

# Recessed bevel groove right at the lapis/gold borders (f ~ 0.59 and f ~ 0.00/1.00)
d_edge1 = np.abs(frac - 0.590)
d_edge2 = np.minimum(frac, 1.0 - frac)
d_edge = np.minimum(d_edge1, d_edge2)
groove = np.exp(-((d_edge / 0.022) ** 2)) * (1.0 - np.maximum(hem_gold, waist_gold))

# 3D multi-scale patina, lapis mineral grain, and hammered gold dimples
n_macro = fbm3d(pw, [6.0, 14.0], [0.65, 0.35])
n_hammer = fbm3d(pw, [32.0, 68.0], [0.60, 0.40])
n_fine = fbm3d(pw, [120.0, 240.0], [0.55, 0.45])
# Subtle pyrite gold flecks inside lapis
pyrite = np.clip((noise3d(pw, 190.0) - 0.88) / 0.12, 0.0, 1.0) * is_lapis

# Lapis albedo: pure deep royal cobalt-lapis (low red so warm torchlight never shifts it lavender in film tier, while staying unmistakably cobalt in rough tier)
lapis_base = np.array([0.058, 0.168, 0.540], dtype=np.float32)
lapis_deep = np.array([0.028, 0.090, 0.330], dtype=np.float32)
lapis_col = (
    lapis_deep[None, :] * (1.0 - n_macro[:, None])
    + lapis_base[None, :] * n_macro[:, None]
) * (0.88 + 0.24 * n_fine[:, None])
# Add tiny warm pyrite flecks
pyrite_col = np.array([0.75, 0.58, 0.24], dtype=np.float32)
lapis_col = lapis_col * (1.0 - 0.38 * pyrite[:, None]) + pyrite_col[None, :] * (0.38 * pyrite[:, None])

# Burnished gold albedo: bright warm burnished gold with hammered patina
gold_bright = np.array([0.84, 0.62, 0.26], dtype=np.float32)
gold_aged = np.array([0.55, 0.39, 0.15], dtype=np.float32)
gold_col = (
    gold_aged[None, :] * (0.30 + 0.30 * (1.0 - n_macro[:, None]))
    + gold_bright[None, :] * (0.70 - 0.30 * (1.0 - n_macro[:, None]))
) * (0.91 + 0.18 * n_hammer[:, None])

# Combine + darken bevel grooves
new_alb = gold_col * is_gold[:, None] + lapis_col * is_lapis[:, None]
new_alb *= (1.0 - 0.52 * groove[:, None])
# Slight lower-hem dust grounding near ankles
dust = np.clip((-2.42 - pw[:, 1]) / 0.14, 0.0, 1.0) * 0.14
new_alb = new_alb * (1.0 - dust[:, None]) + np.array([0.36, 0.28, 0.19], dtype=np.float32)[None, :] * dust[:, None]
alb[ys, xs] = np.clip(new_alb, 0.02, 0.95)

# ORM:
# - Gold bands: high AO (0.86..0.94), gleaming burnished roughness (0.24..0.32), high metalness (0.94)
# - Lapis bands: bright enamel AO (0.78..0.88), satin glazed enamel roughness (0.30..0.38), low metalness (0.04)
# - Grooves: deep AO (0.32), higher roughness (0.68)
wrap_ao = (
    (0.86 + 0.08 * n_hammer) * is_gold
    + (0.78 + 0.10 * n_macro) * is_lapis
    - 0.44 * groove
)
wrap_rgh = (
    (0.24 + 0.08 * (1.0 - n_hammer)) * is_gold
    + (0.32 + 0.08 * (n_fine - 0.5)) * is_lapis
    + 0.22 * groove
    + 0.14 * dust
)
wrap_met = 0.94 * is_gold + 0.03 * is_lapis
orm[ys, xs, 0] = np.clip(wrap_ao, 0.20, 0.95)
orm[ys, xs, 1] = np.clip(wrap_rgh, 0.24, 0.85)
orm[ys, xs, 2] = np.clip(wrap_met, 0.02, 0.96)

# Normal map: proud gold bands (+0.65), recessed lapis inlays (-0.25), deep bevel groove (-0.55) + hammered/stone micro-relief
h_2d = np.zeros((H, W), dtype=np.float32)
h_vals = (
    0.65 * is_gold
    - 0.25 * is_lapis
    - 0.52 * groove
    + 0.18 * (n_hammer - 0.5) * is_gold
    + 0.14 * (n_fine - 0.5) * is_lapis
)
h_2d[ys, xs] = h_vals
h_2d = gaussian_filter(h_2d, sigma=1.1)
gx = sobel(h_2d, axis=1) * 0.25
gy = sobel(h_2d, axis=0) * 0.25
m_inner = ~binary_dilation(~orig_mask, iterations=2)
gx = np.where(m_inner, gx, 0.0)
gy = np.where(m_inner, gy, 0.0)
strength = 2.6
nx = nrm[:, :, 0] - gx * strength
ny = nrm[:, :, 1] + gy * strength
nz = np.maximum(nrm[:, :, 2], 0.25)
inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
nrm[:, :, 0] = np.where(m_inner, nx * inv_len, nrm[:, :, 0])
nrm[:, :, 1] = np.where(m_inner, ny * inv_len, nrm[:, :, 1])
nrm[:, :, 2] = np.where(m_inner, nz * inv_len, nrm[:, :, 2])

print("5. Saving updated 4096x4096 King 1 maps and updating manifest.json...")
alb_out = np.clip(alb * 255.0 + 0.5, 0, 255).astype(np.uint8)
orm_out = np.clip(orm * 255.0 + 0.5, 0, 255).astype(np.uint8)
nrm_out = np.clip((nrm * 0.5 + 0.5) * 255.0 + 0.5, 0, 255).astype(np.uint8)

paths = {
    "maps/king_left1_albedo.png": (f"{OUT_DIR}/king_left1_albedo.png", alb_out),
    "maps/king_left1_normal.png": (f"{OUT_DIR}/king_left1_normal.png", nrm_out),
    "maps/king_left1_orm.png": (f"{OUT_DIR}/king_left1_orm.png", orm_out),
}
for rel, (fullp, arr) in paths.items():
    Image.fromarray(arr, mode="RGB").save(fullp, format="PNG", optimize=True)
    old_sz = os.path.getsize(f"{ORIG_DIR}/{os.path.basename(fullp)}")
    new_sz = os.path.getsize(fullp)
    print(f"   {rel}: {W}x{H}, {old_sz:,} B -> {new_sz:,} B ({new_sz - old_sz:+,} B)")

# Update manifest.json sha256 and bytes
with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def update_entry(obj):
    if isinstance(obj, dict):
        p = obj.get("path", "")
        for rel, (fullp, _) in paths.items():
            if p.endswith(rel):
                data = open(fullp, "rb").read()
                obj["bytes"] = len(data)
                obj["sha256"] = hashlib.sha256(data).hexdigest()
                break
        for v in obj.values():
            update_entry(v)
    elif isinstance(obj, list):
        for v in obj:
            update_entry(v)

update_entry(manifest)
with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("DONE! Wrap stats:")
print(f"   Lapis mean RGB: {alb[ys[is_lapis > 0.8], xs[is_lapis > 0.8]].mean(axis=0).round(3)}")
print(f"   Gold  mean RGB: {alb[ys[is_gold > 0.8], xs[is_gold > 0.8]].mean(axis=0).round(3)}")

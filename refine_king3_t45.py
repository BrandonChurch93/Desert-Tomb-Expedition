#!/usr/bin/env python3
"""Trial 45 (Re-Judge 132 Gap 2): Leaning mid-left King 3 (left_3, Sunburst Mace King)
Fix heavy dark brown-olive reading on upper torso, shoulders, arms & diamond-patterned robe:
1. Lift severely crushed AO (p10=0.125, p50=0.365 -> open surfaces 0.62..0.94, preserving crisp crevices >= 0.36).
2. Warm antique-gold shoulder, arm, chest, mace & sunburst-crown catchlights (pull murky brown-olive to luminous 24k antique gold,
   satin-burnished roughness 0.28..0.40 on convex shoulder/arm catchlight ridges).
3. Crisper patterned diamond-robe trim: brighten turquoise/emerald lozenge inlays (dielectric enamel/stone, low metallic)
   and brighten gold lattice borders & upper/lower hem bands (high metallic gold glint) so the leaning king reads cleanly
   from both forward (gallery.look) and reverse (gallery.back) directions.
Edits only king3_albedo.png & king3_orm.png (leaves king3_normal.png 6.1 MB untouched).
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

REPO = "/dev/shm/q3-kings"
KDIR = f"{REPO}/public/assets/gallery/kings/king3"
GLB = f"{KDIR}/king3.glb"
MAPS = f"{KDIR}/maps"
MANIFEST = f"{KDIR}/manifest.json"

print("1. Loading king3.glb & computing 3D height + convexity/concavity...")
with open(GLB, "rb") as f:
    raw = f.read()
jlen = struct.unpack_from("<I", raw, 12)[0]
gltf = json.loads(raw[20 : 20 + jlen])
bin_data = raw[20 + jlen + 8 :]

def read_acc(idx):
    acc = gltf["accessors"][idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    ctype = {
        5120: np.int8, 5121: np.uint8, 5122: np.int16,
        5123: np.uint16, 5125: np.uint32, 5126: np.float32,
    }[acc["componentType"]]
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    arr = np.frombuffer(bin_data, dtype=ctype, count=acc["count"] * ncomp, offset=off)
    return arr.reshape(-1, ncomp) if ncomp > 1 else arr

all_pos, all_nrm, all_uv, all_tris = [], [], [], []
v_off = 0
for mesh in gltf["meshes"]:
    for prim in mesh["primitives"]:
        p = read_acc(prim["attributes"]["POSITION"]).astype(np.float32)
        n = read_acc(prim["attributes"]["NORMAL"]).astype(np.float32)
        u = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
        t = read_acc(prim["indices"]).astype(np.int32).reshape(-1, 3) + v_off
        all_pos.append(p)
        all_nrm.append(n)
        all_uv.append(u)
        all_tris.append(t)
        v_off += len(p)

pos = np.concatenate(all_pos, axis=0)
nrm_v = np.concatenate(all_nrm, axis=0)
uv = np.concatenate(all_uv, axis=0)
tris = np.concatenate(all_tris, axis=0)

q = np.round(pos * 10000.0).astype(np.int64)
_, inv, counts = np.unique(q, axis=0, return_inverse=True, return_counts=True)
nv = len(counts)
w_pos = np.zeros((nv, 3), dtype=np.float64)
w_nrm = np.zeros((nv, 3), dtype=np.float64)
np.add.at(w_pos, inv, pos)
np.add.at(w_nrm, inv, nrm_v)
w_pos /= counts[:, None]
w_nrm /= np.maximum(np.linalg.norm(w_nrm, axis=1, keepdims=True), 1e-8)

w_tris = inv[tris]
e0 = np.concatenate([w_tris[:, 0], w_tris[:, 1], w_tris[:, 2]])
e1 = np.concatenate([w_tris[:, 1], w_tris[:, 2], w_tris[:, 0]])
u_e = np.concatenate([e0, e1])
v_e = np.concatenate([e1, e0])
deg_safe = np.maximum(np.bincount(u_e, minlength=nv).astype(np.float64), 1.0)

def lap_smooth(arr, iters):
    cur = arr.copy()
    for _ in range(iters):
        acc = np.zeros_like(cur)
        np.add.at(acc, u_e, cur[v_e])
        cur = acc / deg_safe[:, None]
    return cur

sm2 = lap_smooth(w_pos, 2)
sm5 = lap_smooth(w_pos, 5)
curv2 = np.sum((sm2 - w_pos) * w_nrm, axis=1)
curv5 = np.sum((sm5 - w_pos) * w_nrm, axis=1)

def norm_pos(x, p_hi=96.0):
    p = np.maximum(x, 0.0)
    nz = p[p > 0]
    s = np.percentile(nz, p_hi) if len(nz) > 0 else 1.0
    return np.clip(p / max(s, 1e-6), 0.0, 1.0)

v_concav = (0.50 * norm_pos(curv2, 96.0) + 0.50 * norm_pos(curv5, 96.0))[inv].astype(np.float32)
v_convex = norm_pos(-curv2, 95.0)[inv].astype(np.float32)

ymin, ymax = float(pos[:, 1].min()), float(pos[:, 1].max())
y_norm = (pos[:, 1] - ymin) / max(ymax - ymin, 1e-5)
# Upper torso / shoulders / arms / mace: y_norm in [0.46, 0.78]
v_upper = (np.clip((y_norm - 0.44) / 0.05, 0.0, 1.0) * np.clip((0.80 - y_norm) / 0.05, 0.0, 1.0)).astype(np.float32)
# Patterned diamond robe: y_norm in [0.10, 0.60]
v_robe = (np.clip((y_norm - 0.08) / 0.04, 0.0, 1.0) * np.clip((0.62 - y_norm) / 0.04, 0.0, 1.0)).astype(np.float32)

print("2. Loading king3_albedo.png & king3_orm.png...")
alb = np.asarray(Image.open(f"{MAPS}/king3_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{MAPS}/king3_orm.png").convert("RGB"), dtype=np.float32) / 255.0
H, W, _ = alb.shape

S = 1024
uv_px = np.empty_like(uv)
uv_px[:, 0] = np.clip(uv[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv[:, 1], 0.0, 1.0) * (S - 1)
p0, p1, p2 = uv_px[tris[:, 0]], uv_px[tris[:, 1]], uv_px[tris[:, 2]]
pts = np.concatenate([p0, p1, p2, (p0+p1)*0.5, (p1+p2)*0.5, (p2+p0)*0.5, (p0+p1+p2)/3.0], axis=0)
ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)
w_map = np.zeros((S, S), dtype=np.float32)
np.add.at(w_map, (iy, ix), 1.0)

def rasterize(v_arr, sigma=1.2):
    a0, a1, a2 = v_arr[tris[:, 0]], v_arr[tris[:, 1]], v_arr[tris[:, 2]]
    vals = np.concatenate([a0, a1, a2, (a0+a1)*0.5, (a1+a2)*0.5, (a2+a0)*0.5, (a0+a1+a2)/3.0], axis=0)
    m = np.zeros((S, S), dtype=np.float32)
    np.add.at(m, (iy, ix), vals)
    valid = w_map > 0
    m_avg = np.where(valid, m / np.maximum(w_map, 1e-6), 0.0)
    bm = np.array(Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    bw = np.array(Image.fromarray((valid.astype(np.uint8) * 255)).filter(ImageFilter.GaussianBlur(radius=sigma)), dtype=np.float32) / 255.0
    filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
    out = Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.7)).resize((W, H), Image.Resampling.BILINEAR)
    return np.array(out, dtype=np.float32) / 255.0

concav = rasterize(v_concav, sigma=1.1)
convex = rasterize(v_convex, sigma=1.2)
m_upper = rasterize(v_upper, sigma=1.3)
m_robe = rasterize(v_robe, sigma=1.3)
crease = np.clip((concav - 0.25) / 0.75, 0.0, 1.0) ** 1.3

R, G, B = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]

# Identify teal/emerald/turquoise diamond lozenges on the patterned tunic
is_teal = np.clip((G - R * 0.90) / 0.09, 0.0, 1.0) * np.clip((np.maximum(G, B) - 0.14) / 0.10, 0.0, 1.0)
is_teal = np.array(
    Image.fromarray((np.clip(is_teal, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.5)),
    dtype=np.float32,
) / 255.0

# Identify warm gold regions (skin, arms, shoulders, mace, crown, gold diamond lattice & hem trim)
is_gold = np.clip((R - B - 0.08) / 0.12, 0.0, 1.0) * (1.0 - is_teal)

alb_new = alb.copy()
orm_new = orm.copy()

# 1. Warm antique-gold lift across gold skin/shoulders/arms/mace/lattice trim
# Pull murky brown-olive [0.55, 0.41, 0.20] up to luminous warm royal antique gold [0.76, 0.56, 0.25]
gold_lifted = np.stack([
    np.clip(R * 1.26 + 0.06 + convex * 0.07 * m_upper, 0.0, 0.94),
    np.clip(G * 1.30 + 0.05 + convex * 0.06 * m_upper, 0.0, 0.76),
    np.clip(B * 1.22 + 0.03 + convex * 0.04 * m_upper, 0.0, 0.40),
], axis=-1)
alb_new = alb_new * (1.0 - is_gold[:, :, None] * 0.85) + gold_lifted * (is_gold[:, :, None] * 0.85)

# 2. Crisp emerald-turquoise diamond lozenge inlays on the patterned tunic (m_robe)
# Brighten & saturate teal lozenges so the diamond pattern reads crisply from both directions!
teal_crisp = np.stack([
    np.clip(R * 0.85, 0.04, 0.26),
    np.clip(G * 1.42 + 0.10, 0.22, 0.74),
    np.clip(B * 1.38 + 0.10, 0.20, 0.68),
], axis=-1)
teal_w = is_teal * np.clip(0.35 + 0.65 * m_robe, 0.0, 1.0)
alb_new = alb_new * (1.0 - teal_w[:, :, None]) + teal_crisp * teal_w[:, :, None]

# Subtle unsharp contrast boost on the patterned robe so gold diamond lattice borders & hem trim pop crisply!
alb_blur = np.asarray(
    Image.fromarray(np.clip(alb_new * 255.0, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=2.2)),
    dtype=np.float32,
) / 255.0
alb_new = np.clip(alb_new + (alb_new - alb_blur) * (0.35 * m_robe)[:, :, None], 0.0, 1.0)

# 3. ORM: Lift crushed AO (p50=0.365 -> ~0.68 on open surfaces, keeping natural crevice AO >= 0.36!)
ao_lifted = np.clip(0.56 + 0.44 * (orm[:, :, 0] ** 0.70) - crease * 0.22, 0.34, 0.96)
orm_new[:, :, 0] = ao_lifted

# Roughness:
# - Upper torso / shoulder / arm gold catchlights: burnished satin gold (0.28..0.40) so torchlight catches cleanly from both views!
# - Gold lattice trim on robe: crisp metallic glint (0.30..0.42)
# - Emerald-turquoise diamond lozenges: semi-gloss carved stone/enamel (0.38..0.48)
r_gold_upper = np.clip(orm[:, :, 1] * 0.76 - convex * 0.06, 0.27, 0.44)
r_gold_robe = np.clip(orm[:, :, 1] * 0.80, 0.29, 0.48)
r_gold = r_gold_upper * m_upper + r_gold_robe * (1.0 - m_upper)
r_teal = np.clip(0.40 + crease * 0.08, 0.34, 0.50)
orm_new[:, :, 1] = orm[:, :, 1] * (1.0 - is_gold - teal_w) + r_gold * is_gold + r_teal * teal_w
orm_new[:, :, 1] = np.clip(orm_new[:, :, 1], 0.26, 0.82)

# Metallic:
# - Gold skin/shoulders/arms/lattice trim: rich royal gold 0.84..0.90
# - Emerald-turquoise diamond inlays: dielectric stone/enamel 0.14
m_gold_val = np.clip(orm[:, :, 2] * 0.5 + 0.44, 0.80, 0.90)
orm_new[:, :, 2] = orm[:, :, 2] * (1.0 - is_gold - teal_w) + m_gold_val * is_gold + 0.14 * teal_w
orm_new[:, :, 2] = np.clip(orm_new[:, :, 2], 0.08, 0.92)

print("3. Saving king3_albedo.png & king3_orm.png and updating manifest.json...")
def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

orig_sizes = {fn: os.path.getsize(f"{MAPS}/{fn}") for fn in ["king3_albedo.png", "king3_orm.png"]}
save_rgb(alb_new, f"{MAPS}/king3_albedo.png")
save_rgb(orm_new, f"{MAPS}/king3_orm.png")

with open(MANIFEST, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

for fname in ["king3_albedo.png", "king3_orm.png"]:
    fpath = f"{MAPS}/{fname}"
    sz = os.path.getsize(fpath)
    dig = sha256_file(fpath)
    print(f"   {fname}: {orig_sizes[fname]:,} B -> {sz:,} B ({sz - orig_sizes[fname]:+,} B), sha256={dig[:12]}...")
    rel = f"public/assets/gallery/kings/king3/maps/{fname}"
    for entry in manifest.get("files", []):
        if entry.get("path") == rel or entry.get("file") == fname:
            entry["bytes"] = sz
            entry["sha256"] = dig

with open(MANIFEST, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print(f"   New albedo mean RGB: {alb_new.mean(axis=(0,1)).round(3)}")
print(f"   New ORM AO/R/M p50:  {np.percentile(orm_new, 50, axis=(0,1)).round(3)}")
print("Done!")

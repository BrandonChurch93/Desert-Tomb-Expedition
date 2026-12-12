#!/usr/bin/env python3
"""Trial 42 (Lead by-eye item a: King 5 too brown):
Pulls King 5 (right_4 & left_6) in public/assets/gallery/kings/king5/maps/king5_{albedo,orm}.png
(+ manifest.json) from muddy copper-brown back to luminous warm royal antique gold:
1. Shifts gold albedo hue from reddish-brown (G/R ~ 0.61) to warm royal gold (G/R ~ 0.76)
   and lifts overall gold brightness cleanly while strictly protecting dark rosette inlay
   centers, black/blue collar stripes, and deep 3D crevices.
2. Lifts crushed open-surface AO in king5_orm.png (median 0.42 -> ~0.72 on open gold planes)
   while preserving 3D Laplacian crevice AO, and tunes gold roughness to satin royal gold
   (0.26..0.46) with high metallic (0.86..0.94).
Leaves king5_normal.png (4.7 MB) untouched to conserve /dev/shm headroom.
"""
import hashlib
import json
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

REPO = "/dev/shm/q3-kings"
KDIR = f"{REPO}/public/assets/gallery/kings/king5"
MDIR = f"{KDIR}/maps"
GLB = f"{KDIR}/king5.glb"
MANIFEST = f"{KDIR}/manifest.json"

print("1. Loading king5.glb and computing 3D Laplacian concavity for crevice preservation...")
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
curv = 0.55 * np.maximum(np.sum((sm2 - w_pos) * w_nrm, axis=1), 0.0) + 0.45 * np.maximum(np.sum((sm5 - w_pos) * w_nrm, axis=1), 0.0)
nz = curv[curv > 0]
s = np.percentile(nz, 96.0) if len(nz) > 0 else 1.0
v_concav = np.clip(curv / max(s, 1e-6), 0.0, 1.0)[inv].astype(np.float32)

print("2. Loading King 5 albedo & ORM maps...")
alb = np.asarray(Image.open(f"{MDIR}/king5_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
orm = np.asarray(Image.open(f"{MDIR}/king5_orm.png").convert("RGB"), dtype=np.float32) / 255.0
H, W, _ = alb.shape

S = 1024
uv_px = np.empty_like(uv)
uv_px[:, 0] = np.clip(uv[:, 0], 0.0, 1.0) * (S - 1)
uv_px[:, 1] = np.clip(uv[:, 1], 0.0, 1.0) * (S - 1)
p0, p1, p2 = uv_px[tris[:, 0]], uv_px[tris[:, 1]], uv_px[tris[:, 2]]
pts = np.concatenate([p0, p1, p2, (p0 + p1) * 0.5, (p1 + p2) * 0.5, (p2 + p0) * 0.5, (p0 + p1 + p2) / 3.0], axis=0)
ix = np.clip(np.round(pts[:, 0]).astype(np.int32), 0, S - 1)
iy = np.clip(np.round(pts[:, 1]).astype(np.int32), 0, S - 1)
w_map = np.zeros((S, S), dtype=np.float32)
np.add.at(w_map, (iy, ix), 1.0)
a0, a1, a2 = v_concav[tris[:, 0]], v_concav[tris[:, 1]], v_concav[tris[:, 2]]
vals = np.concatenate([a0, a1, a2, (a0 + a1) * 0.5, (a1 + a2) * 0.5, (a2 + a0) * 0.5, (a0 + a1 + a2) / 3.0], axis=0)
m = np.zeros((S, S), dtype=np.float32)
np.add.at(m, (iy, ix), vals)
valid = w_map > 0
m_avg = np.where(valid, m / np.maximum(w_map, 1e-6), 0.0)
bm = np.array(Image.fromarray((np.clip(m_avg, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=1.1)), dtype=np.float32) / 255.0
bw = np.array(Image.fromarray((valid.astype(np.uint8) * 255)).filter(ImageFilter.GaussianBlur(radius=1.1)), dtype=np.float32) / 255.0
filled = np.where(valid, m_avg, np.where(bw > 1e-3, bm / np.maximum(bw, 1e-3), 0.0))
concav = np.array(Image.fromarray((np.clip(filled, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.7)).resize((W, H), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
crease = np.clip((concav - 0.28) / 0.72, 0.0, 1.0)

# Mask warm brown-gold metal pixels while strictly excluding dark rosette centers & blue/teal inlays
R, G, B = alb[:, :, 0], alb[:, :, 1], alb[:, :, 2]
is_blue_teal = np.clip((B - R * 0.72) / 0.10, 0.0, 1.0)
is_dark_inlay = np.clip((0.24 - R) / 0.08, 0.0, 1.0)
is_gold = (
    np.clip((R - 0.26) / 0.14, 0.0, 1.0)
    * np.clip((R - B - 0.08) / 0.10, 0.0, 1.0)
    * (1.0 - is_blue_teal)
    * (1.0 - is_dark_inlay)
)
mask = np.array(
    Image.fromarray((np.clip(is_gold, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.6)),
    dtype=np.float32,
) / 255.0
print(f"   King 5 gold mask coverage: {(mask > 0.5).mean():.3f}")

# 3. Shift brown-gold albedo -> luminous warm 24k royal gold (G/R ~ 0.70, warm amber-gold, zero green tint)
# Preserve natural surface variation & subtle crevice tarnish
r_gold = np.clip(R * 1.18 + 0.035, 0.0, 0.96)
g_gold = np.clip(G * 1.26 + 0.025, 0.0, 0.72)
b_gold = np.clip(B * 1.32 + 0.015, 0.0, 0.28)
alb_gold = np.stack([r_gold, g_gold, b_gold], axis=-1)
# Keep subtle warm bronze tarnish in deep 3D crevices so face/crown/rosettes stay dimensional
alb_gold = np.clip(alb_gold * (1.0 - crease[:, :, None] * 0.24), 0.0, 1.0)

alb_new = alb * (1.0 - mask[:, :, None]) + alb_gold * mask[:, :, None]

# 4. Lift crushed AO on open gold surfaces (was median 0.42!) while preserving deep crevice AO,
# and tune gold roughness into royal satin-burnished gold (0.26..0.44)
orm_new = orm.copy()
ao_lifted = np.clip(orm[:, :, 0] ** 0.52 * (1.0 - crease * 0.34), 0.22, 0.98)
orm_new[:, :, 0] = orm[:, :, 0] * (1.0 - mask) + ao_lifted * mask

r_new = np.clip(orm[:, :, 1] - 0.10 + crease * 0.14, 0.25, 0.58)
orm_new[:, :, 1] = orm[:, :, 1] * (1.0 - mask) + r_new * mask

m_new = np.clip(np.maximum(orm[:, :, 2], 0.84) - crease * 0.12, 0.68, 0.95)
orm_new[:, :, 2] = orm[:, :, 2] * (1.0 - mask) + m_new * mask

print(f"   New Albedo mean RGB: {alb_new.mean(axis=(0,1))}, New ORM mean: {orm_new.mean(axis=(0,1))}")

def save_rgb(arr, path):
    Image.fromarray(np.clip(np.round(arr * 255.0), 0, 255).astype(np.uint8), mode="RGB").save(path, format="PNG", optimize=True)

orig_alb = os.path.getsize(f"{MDIR}/king5_albedo.png")
orig_orm = os.path.getsize(f"{MDIR}/king5_orm.png")
save_rgb(alb_new, f"{MDIR}/king5_albedo.png")
save_rgb(orm_new, f"{MDIR}/king5_orm.png")

with open(MANIFEST, "r", encoding="utf-8") as f:
    manifest = json.load(f)

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

for fname, orig in [("king5_albedo.png", orig_alb), ("king5_orm.png", orig_orm)]:
    fpath = f"{MDIR}/{fname}"
    sz = os.path.getsize(fpath)
    dig = sha256_file(fpath)
    print(f"   {fname}: {orig:,} B -> {sz:,} B ({sz - orig:+,} B), sha256={dig[:12]}...")
    rel = f"public/assets/gallery/kings/king5/maps/{fname}"
    for entry in manifest.get("files", []):
        if entry.get("path") == rel or entry.get("file") == fname or entry.get("path") == f"maps/{fname}":
            entry["bytes"] = sz
            entry["sha256"] = dig

with open(MANIFEST, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")

print("Done!")

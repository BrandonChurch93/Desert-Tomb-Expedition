#!/usr/bin/env python3
"""
Trial 36: King 5 (right_4 & left_6) warm antique-gold shift (eliminating greenish-olive cast),
protected lapis/carnelian enamel bezel relief, 3D crevice occlusion (crown rim, collar, armpits,
facial creases, hands/jar), and subtle base sandstone dust.
"""
import json, os, struct
import numpy as np
from PIL import Image, ImageFilter

GLB_PATH = "/dev/shm/q3-kings/public/assets/gallery/kings/king5/king5.glb"
ORIG_DIR = "/dev/shm/tmp-q3/king5-t36-orig"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king5/maps"
TEX_SIZE = 2048

def load_glb_mesh(path):
    with open(path, "rb") as f:
        magic, ver, length = struct.unpack("<III", f.read(12))
        jlen, jtype = struct.unpack("<II", f.read(8))
        gltf = json.loads(f.read(jlen).decode("utf-8"))
        blen, btype = struct.unpack("<II", f.read(8))
        bin_data = f.read(blen)

    def read_acc(idx):
        acc = gltf["accessors"][idx]
        bv = gltf["bufferViews"][acc["bufferView"]]
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        cnt = acc["count"]
        ct = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}[acc["componentType"]]
        nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
        dt = np.dtype("<" + ct)
        arr = np.frombuffer(bin_data, dtype=dt, count=cnt * nc, offset=off)
        return arr.reshape((cnt, nc)) if nc > 1 else arr

    prim = gltf["meshes"][0]["primitives"][0]
    pos = read_acc(prim["attributes"]["POSITION"]).astype(np.float32)
    nrm = read_acc(prim["attributes"]["NORMAL"]).astype(np.float32)
    uv = read_acc(prim["attributes"]["TEXCOORD_0"]).astype(np.float32)
    idx = read_acc(prim["indices"]).astype(np.int32).reshape((-1, 3))
    return pos, nrm, uv, idx

def compute_multiscale_concavity(pos, nrm, idx):
    n = len(pos)
    e0, e1, e2 = idx[:, [0, 1]], idx[:, [1, 2]], idx[:, [2, 0]]
    edges = np.vstack([e0, e1, e2, e0[:, ::-1], e1[:, ::-1], e2[:, ::-1]])
    src, dst = edges[:, 0], edges[:, 1]
    deg = np.maximum(np.bincount(src, minlength=n).astype(np.float32), 1.0)

    def smooth_pos(p, steps):
        cur = p.copy()
        for _ in range(steps):
            acc = np.zeros_like(cur)
            np.add.at(acc, src, cur[dst])
            cur = acc / deg[:, None]
        return cur

    p1 = smooth_pos(pos, 1)
    p3 = smooth_pos(pos, 3)
    p7 = smooth_pos(pos, 7)

    c1 = np.clip(np.sum((p1 - pos) * nrm, axis=1) / 0.005, 0.0, 1.0)
    c3 = np.clip(np.sum((p3 - pos) * nrm, axis=1) / 0.013, 0.0, 1.0)
    c7 = np.clip(np.sum((p7 - pos) * nrm, axis=1) / 0.028, 0.0, 1.0)
    return np.clip(c1 * 0.45 + c3 * 0.50 + c7 * 0.50, 0.0, 1.0).astype(np.float32)

def rasterize_vertex_attrs(uv, idx, attrs, size):
    k = attrs.shape[1]
    out = np.zeros((size, size, k), dtype=np.float32)
    cov = np.zeros((size, size), dtype=np.float32)

    px = uv[:, 0] * (size - 1)
    py = uv[:, 1] * (size - 1)
    i0, i1, i2 = idx[:, 0], idx[:, 1], idx[:, 2]
    x0, y0 = px[i0], py[i0]
    x1, y1 = px[i1], py[i1]
    x2, y2 = px[i2], py[i2]

    minx = np.maximum(0, np.floor(np.minimum(np.minimum(x0, x1), x2)).astype(np.int32))
    maxx = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(x0, x1), x2)).astype(np.int32))
    miny = np.maximum(0, np.floor(np.minimum(np.minimum(y0, y1), y2)).astype(np.int32))
    maxy = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(y0, y1), y2)).astype(np.int32))

    area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    valid = np.abs(area) > 1e-6

    for t in np.nonzero(valid)[0]:
        xa, xb, ya, yb = minx[t], maxx[t], miny[t], maxy[t]
        if xa > xb or ya > yb:
            continue
        xs = np.arange(xa, xb + 1, dtype=np.float32)[None, :]
        ys = np.arange(ya, yb + 1, dtype=np.float32)[:, None]
        inv_a = 1.0 / area[t]
        w0 = ((x1[t] - xs) * (y2[t] - ys) - (x2[t] - xs) * (y1[t] - ys)) * inv_a
        w1 = ((x2[t] - xs) * (y0[t] - ys) - (x0[t] - xs) * (y2[t] - ys)) * inv_a
        w2 = 1.0 - w0 - w1
        m = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not np.any(m):
            continue
        out[ya:yb+1, xa:xb+1][m] = w0[m, None] * attrs[i0[t]] + w1[m, None] * attrs[i1[t]] + w2[m, None] * attrs[i2[t]]
        cov[ya:yb+1, xa:xb+1][m] = 1.0

    for c in range(k):
        ch = Image.fromarray(np.clip(out[:, :, c] * 255.0, 0, 255).astype(np.uint8))
        d_arr = np.array(ch.filter(ImageFilter.MaxFilter(5)), dtype=np.float32) / 255.0
        out[:, :, c] = np.where(cov > 0.5, out[:, :, c], d_arr)
    return out

def fbm_tileable(size, seed=36, octaves=(16, 48, 144, 360), weights=(0.35, 0.30, 0.22, 0.13)):
    rng = np.random.default_rng(seed)
    acc = np.zeros((size, size), dtype=np.float32)
    for freq, w in zip(octaves, weights):
        grid = rng.uniform(0.0, 1.0, (freq, freq)).astype(np.float32)
        up = np.array(Image.fromarray((grid * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0
        acc += up * w
    return (acc - acc.min()) / (acc.max() - acc.min() + 1e-8)

def main():
    print("Loading king5.glb...")
    pos, nrm, uv, idx = load_glb_mesh(GLB_PATH)
    print(f"king5.glb: {len(pos)} verts, {len(idx)} tris, Y=[{pos[:,1].min():.3f},{pos[:,1].max():.3f}]")

    concav = compute_multiscale_concavity(pos, nrm, idx)
    under = np.clip(-nrm[:, 1], 0.0, 1.0)
    base_dust = np.clip((0.28 - pos[:, 1]) / 0.28, 0.0, 1.0) ** 1.6

    maps = rasterize_vertex_attrs(uv, idx, np.stack([concav, under, base_dust], axis=1), TEX_SIZE)
    conc_m = np.array(Image.fromarray((maps[:, :, 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.8)), dtype=np.float32) / 255.0
    undr_m = np.array(Image.fromarray((maps[:, :, 1] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)), dtype=np.float32) / 255.0
    dust_m = maps[:, :, 2]

    alb = np.array(Image.open(os.path.join(ORIG_DIR, "king5_albedo.png")).convert("RGB"), dtype=np.float32) / 255.0
    nrm_tex = np.array(Image.open(os.path.join(ORIG_DIR, "king5_normal.png")).convert("RGB"), dtype=np.float32) / 255.0
    orm = np.array(Image.open(os.path.join(ORIG_DIR, "king5_orm.png")).convert("RGB"), dtype=np.float32) / 255.0

    lum = 0.299 * alb[:, :, 0] + 0.587 * alb[:, :, 1] + 0.114 * alb[:, :, 2]
    # Protect lapis blue, carnelian red, and dark enamel outlines
    is_lapis = (alb[:, :, 2] > alb[:, :, 0] * 0.90) & (alb[:, :, 2] > 0.12)
    is_red = (alb[:, :, 0] > alb[:, :, 1] * 1.48) & (alb[:, :, 0] > 0.18)
    is_dark = lum < 0.16
    inlay_raw = np.clip((is_lapis | is_red | is_dark).astype(np.float32), 0.0, 1.0)
    inlay_soft = np.array(Image.fromarray((inlay_raw * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32) / 255.0
    gold_m = 1.0 - inlay_soft

    patina_macro = fbm_tileable(TEX_SIZE, seed=361, octaves=(14, 36, 96), weights=(0.45, 0.35, 0.20))
    hammer_micro = fbm_tileable(TEX_SIZE, seed=362, octaves=(96, 240, 512), weights=(0.45, 0.35, 0.20))

    # --- 1. ALBEDO: Warm antique bronze-gold (kills the greenish-olive brass cast!) ---
    mottle = (patina_macro - 0.5) * 0.24 + (hammer_micro - 0.5) * 0.09
    gold_r = np.clip(alb[:, :, 0] * (1.03 + mottle * 0.80), 0.0, 1.0)
    gold_g = np.clip(alb[:, :, 1] * (0.83 + mottle * 0.95), 0.0, 1.0)
    gold_b = np.clip(alb[:, :, 2] * (0.58 + mottle * 1.15), 0.0, 1.0)

    alb_new = alb.copy()
    alb_new[:, :, 0] = alb[:, :, 0] * (1.0 - gold_m) + gold_r * gold_m
    alb_new[:, :, 1] = alb[:, :, 1] * (1.0 - gold_m) + gold_g * gold_m
    alb_new[:, :, 2] = alb[:, :, 2] * (1.0 - gold_m) + gold_b * gold_m

    # 3D crevice tarnish (crown rim overhang, eye sockets, armpits, elbow creases, under jar/hands)
    crevice = np.clip(conc_m * 0.85 + undr_m * 0.30, 0.0, 1.0)
    tarnish_mix = np.clip(crevice * 0.60 * gold_m, 0.0, 0.68)
    alb_new[:, :, 0] = alb_new[:, :, 0] * (1.0 - tarnish_mix) + 0.090 * tarnish_mix
    alb_new[:, :, 1] = alb_new[:, :, 1] * (1.0 - tarnish_mix) + 0.055 * tarnish_mix
    alb_new[:, :, 2] = alb_new[:, :, 2] * (1.0 - tarnish_mix) + 0.025 * tarnish_mix

    # Subtle tomb sandstone dust along base
    d_mix = np.clip(dust_m * (0.28 + patina_macro * 0.18), 0.0, 0.42)
    alb_new[:, :, 0] = alb_new[:, :, 0] * (1.0 - d_mix) + 0.56 * d_mix
    alb_new[:, :, 1] = alb_new[:, :, 1] * (1.0 - d_mix) + 0.44 * d_mix
    alb_new[:, :, 2] = alb_new[:, :, 2] * (1.0 - d_mix) + 0.30 * d_mix

    # --- 2. ORM: Burnished antique gold + glossy enamel inlays + tighter crevice AO ---
    orm_new = orm.copy()
    orm_new[:, :, 0] = np.clip(orm[:, :, 0] * (1.0 - crevice * 0.44 - inlay_soft * 0.14), 0.14, 1.0)
    rough_gold = np.clip(0.34 + (1.0 - patina_macro) * 0.15 + (0.5 - hammer_micro) * 0.09 + crevice * 0.28, 0.24, 0.84)
    rough_inlay = np.clip(0.42 + (1.0 - patina_macro) * 0.12, 0.32, 0.68)
    orm_new[:, :, 1] = np.clip(rough_gold * gold_m + rough_inlay * inlay_soft + d_mix * 0.35, 0.24, 0.94)
    metal_gold = np.clip(np.maximum(orm[:, :, 2], 0.82) - crevice * 0.30 - (1.0 - patina_macro) * 0.07, 0.44, 0.92)
    metal_inlay = np.minimum(orm[:, :, 2], 0.18)
    orm_new[:, :, 2] = np.clip((metal_gold * gold_m + metal_inlay * inlay_soft) * (1.0 - d_mix * 0.85), 0.05, 0.92)

    # --- 3. NORMAL: Hammered-gold micro-relief + recessed gemstone/enamel bezel bevels ---
    hfield = (1.0 - inlay_soft) * 0.50 + (hammer_micro * 0.65 + patina_macro * 0.35) * 0.30 * gold_m
    gx = np.roll(hfield, -1, axis=1) - np.roll(hfield, 1, axis=1)
    gy = np.roll(hfield, -1, axis=0) - np.roll(hfield, 1, axis=0)

    nx = (nrm_tex[:, :, 0] * 2.0 - 1.0) + gx * 1.30
    ny = (nrm_tex[:, :, 1] * 2.0 - 1.0) + gy * 1.30
    nz = np.maximum(nrm_tex[:, :, 2] * 2.0 - 1.0, 0.18)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nrm_new = np.stack([(nx * inv_len) * 0.5 + 0.5, (ny * inv_len) * 0.5 + 0.5, (nz * inv_len) * 0.5 + 0.5], axis=2)

    for name, arr in [("king5_albedo.png", alb_new), ("king5_normal.png", nrm_new), ("king5_orm.png", orm_new)]:
        out_p = os.path.join(OUT_DIR, name)
        orig_sz = os.path.getsize(os.path.join(ORIG_DIR, name))
        Image.fromarray(np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8)).save(out_p, "PNG", optimize=True)
        new_sz = os.path.getsize(out_p)
        print(f"SAVED {name}: {orig_sz:,} B -> {new_sz:,} B ({new_sz - orig_sz:+,} B)")

if __name__ == "__main__":
    main()

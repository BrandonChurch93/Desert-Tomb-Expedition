#!/usr/bin/env python3
"""
Trial 35: King 4 (left 4 & left 8) hammered antique-gold metallic patina, 3D crevice occlusion,
and recessed engraved relief on the geometric collar and triangle-band skirt.
"""
import json, os, struct
import numpy as np
from PIL import Image, ImageFilter

GLB_PATH = "/dev/shm/q3-kings/public/assets/gallery/kings/king4/king4.glb"
ORIG_DIR = "/dev/shm/tmp-q3/king4-t35-orig"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king4/maps"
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

def fbm_tileable(size, seed=35, octaves=(16, 48, 144, 360), weights=(0.35, 0.30, 0.22, 0.13)):
    rng = np.random.default_rng(seed)
    acc = np.zeros((size, size), dtype=np.float32)
    for freq, w in zip(octaves, weights):
        grid = rng.uniform(0.0, 1.0, (freq, freq)).astype(np.float32)
        up = np.array(Image.fromarray((grid * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0
        acc += up * w
    return (acc - acc.min()) / (acc.max() - acc.min() + 1e-8)

def main():
    print("Loading king4.glb...")
    pos, nrm, uv, idx = load_glb_mesh(GLB_PATH)
    print(f"king4.glb: {len(pos)} verts, {len(idx)} tris, Y=[{pos[:,1].min():.3f},{pos[:,1].max():.3f}]")

    concav = compute_multiscale_concavity(pos, nrm, idx)
    under = np.clip(-nrm[:, 1], 0.0, 1.0)
    # Subtle base dust near feet (Y < 0.28)
    base_dust = np.clip((0.28 - pos[:, 1]) / 0.28, 0.0, 1.0) ** 1.6

    maps = rasterize_vertex_attrs(uv, idx, np.stack([concav, under, base_dust], axis=1), TEX_SIZE)
    conc_m = np.array(Image.fromarray((maps[:, :, 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.8)), dtype=np.float32) / 255.0
    undr_m = np.array(Image.fromarray((maps[:, :, 1] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)), dtype=np.float32) / 255.0
    dust_m = maps[:, :, 2]

    alb = np.array(Image.open(os.path.join(ORIG_DIR, "king4_albedo.png")).convert("RGB"), dtype=np.float32) / 255.0
    nrm_tex = np.array(Image.open(os.path.join(ORIG_DIR, "king4_normal.png")).convert("RGB"), dtype=np.float32) / 255.0
    orm = np.array(Image.open(os.path.join(ORIG_DIR, "king4_orm.png")).convert("RGB"), dtype=np.float32) / 255.0

    lum = 0.299 * alb[:, :, 0] + 0.587 * alb[:, :, 1] + 0.114 * alb[:, :, 2]
    # Dark enamel/black geometric inlays (collar bands & skirt triangle inlays): lum < 0.18
    inlay_raw = np.clip((0.20 - lum) / 0.12, 0.0, 1.0)
    gold_m = 1.0 - inlay_raw

    patina_macro = fbm_tileable(TEX_SIZE, seed=351, octaves=(14, 36, 96), weights=(0.45, 0.35, 0.20))
    hammer_micro = fbm_tileable(TEX_SIZE, seed=352, octaves=(96, 240, 512), weights=(0.45, 0.35, 0.20))

    # --- 1. ALBEDO: Antique bronze-gold patina variation + crevice tarnish + base sandstone dust ---
    # Shift slightly overly orange flat tan toward rich antique bronze-gold with mottled patina
    mottle = (patina_macro - 0.5) * 0.26 + (hammer_micro - 0.5) * 0.10
    alb_new = alb.copy()
    alb_new[:, :, 0] = np.clip(alb[:, :, 0] * (0.93 + mottle * 0.80 * gold_m), 0.0, 1.0)
    alb_new[:, :, 1] = np.clip(alb[:, :, 1] * (0.96 + mottle * 0.95 * gold_m), 0.0, 1.0)
    alb_new[:, :, 2] = np.clip(alb[:, :, 2] * (0.90 + mottle * 1.15 * gold_m), 0.0, 1.0)

    # 3D crevice tarnish (armpits, collar edges, waist seam, eye sockets, under arms/hands)
    crevice = np.clip(conc_m * 0.85 + undr_m * 0.30, 0.0, 1.0)
    tarnish_mix = np.clip(crevice * 0.62 * gold_m, 0.0, 0.70)
    alb_new[:, :, 0] = alb_new[:, :, 0] * (1.0 - tarnish_mix) + 0.085 * tarnish_mix
    alb_new[:, :, 1] = alb_new[:, :, 1] * (1.0 - tarnish_mix) + 0.052 * tarnish_mix
    alb_new[:, :, 2] = alb_new[:, :, 2] * (1.0 - tarnish_mix) + 0.024 * tarnish_mix

    # Subtle tomb sandstone dust along base
    d_mix = np.clip(dust_m * (0.28 + patina_macro * 0.18), 0.0, 0.42)
    alb_new[:, :, 0] = alb_new[:, :, 0] * (1.0 - d_mix) + 0.56 * d_mix
    alb_new[:, :, 1] = alb_new[:, :, 1] * (1.0 - d_mix) + 0.44 * d_mix
    alb_new[:, :, 2] = alb_new[:, :, 2] * (1.0 - d_mix) + 0.30 * d_mix

    # --- 2. ORM: Metallic bronze-gold speculars on gold, matte dark inlays, tighter crevice AO ---
    orm_new = orm.copy()
    orm_new[:, :, 0] = np.clip(orm[:, :, 0] * (1.0 - crevice * 0.42 - inlay_raw * 0.18), 0.14, 1.0)
    rough_gold = np.clip(0.35 + (1.0 - patina_macro) * 0.16 + (0.5 - hammer_micro) * 0.10 + crevice * 0.28, 0.24, 0.86)
    rough_inlay = np.clip(0.62 + (1.0 - patina_macro) * 0.14, 0.50, 0.85)
    orm_new[:, :, 1] = np.clip(rough_gold * gold_m + rough_inlay * inlay_raw + d_mix * 0.35, 0.24, 0.94)
    metal_gold = np.clip(np.maximum(orm[:, :, 2], 0.80) - crevice * 0.30 - (1.0 - patina_macro) * 0.08, 0.42, 0.92)
    metal_inlay = np.minimum(orm[:, :, 2], 0.15)
    orm_new[:, :, 2] = np.clip((metal_gold * gold_m + metal_inlay * inlay_raw) * (1.0 - d_mix * 0.85), 0.05, 0.92)

    # --- 3. NORMAL: Hammered-gold micro-relief + recessed engraved bevels around dark collar/skirt inlays ---
    # Heightfield: raised gold (+0.5) vs recessed dark enamel inlays (-0.5), plus hammered micro-relief
    inlay_blur = np.array(Image.fromarray((inlay_raw * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), dtype=np.float32) / 255.0
    hfield = (1.0 - inlay_blur) * 0.55 + (hammer_micro * 0.65 + patina_macro * 0.35) * 0.32 * gold_m
    gx = np.roll(hfield, -1, axis=1) - np.roll(hfield, 1, axis=1)
    gy = np.roll(hfield, -1, axis=0) - np.roll(hfield, 1, axis=0)

    nx = (nrm_tex[:, :, 0] * 2.0 - 1.0) + gx * 1.35
    ny = (nrm_tex[:, :, 1] * 2.0 - 1.0) + gy * 1.35
    nz = np.maximum(nrm_tex[:, :, 2] * 2.0 - 1.0, 0.18)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nrm_new = np.stack([(nx * inv_len) * 0.5 + 0.5, (ny * inv_len) * 0.5 + 0.5, (nz * inv_len) * 0.5 + 0.5], axis=2)

    for name, arr in [("king4_albedo.png", alb_new), ("king4_normal.png", nrm_new), ("king4_orm.png", orm_new)]:
        out_p = os.path.join(OUT_DIR, name)
        orig_sz = os.path.getsize(os.path.join(ORIG_DIR, name))
        Image.fromarray(np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8)).save(out_p, "PNG", optimize=True)
        new_sz = os.path.getsize(out_p)
        print(f"SAVED {name}: {orig_sz:,} B -> {new_sz:,} B ({new_sz - orig_sz:+,} B)")

if __name__ == "__main__":
    main()

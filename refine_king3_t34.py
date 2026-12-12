#!/usr/bin/env python3
"""
Trial 34: King 3 face, helmet, sunburst crown & mace orb antique-gold patina & facial crease shading.
- Reads from /dev/shm/tmp-q3/king3-t34-orig/ (post-T33 maps) so T33 arms & base dust are preserved.
- Uses 3D vertex positions + 1/3/7-ring Laplacian concavity from king3.glb rasterized to 2048x2048 UV space.
- Deepens the overexposed pale cream/lemon face, helmet, neck & mace orb into rich antique hammered gold
  matching King 6 and King 3's Trial 33 arms.
- Adds deep 3D facial crease shading (eye sockets, brow, nostrils, nasolabial folds, mouth corners,
  helmet-to-cheek & helmet-brim-to-forehead contact shadow).
- Adds hammered-gold micro-pitting normal relief & metallic/roughness variation so torchlight breaks up
  sculpturally instead of clipping flat.
"""
import json, os, struct
import numpy as np
from PIL import Image, ImageFilter

GLB_PATH = "/dev/shm/q3-kings/public/assets/gallery/kings/king3/king3.glb"
ORIG_DIR = "/dev/shm/tmp-q3/king3-t34-orig"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king3/maps"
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
    # Build adjacency via edge list
    e0 = idx[:, [0, 1]]
    e1 = idx[:, [1, 2]]
    e2 = idx[:, [2, 0]]
    edges = np.vstack([e0, e1, e2, e0[:, ::-1], e1[:, ::-1], e2[:, ::-1]])
    src, dst = edges[:, 0], edges[:, 1]
    deg = np.bincount(src, minlength=n).astype(np.float32)
    deg = np.maximum(deg, 1.0)

    def smooth_pos(p, steps):
        cur = p.copy()
        for _ in range(steps):
            acc = np.zeros_like(cur)
            np.add.at(acc, src, cur[dst])
            cur = acc / deg[:, None]
        return cur

    # Multi-scale 1-ring (fine nostrils/eyes/mouth), 3-ring (eye sockets/cheek seams), 7-ring (helmet overhang/neck)
    p1 = smooth_pos(pos, 1)
    p3 = smooth_pos(pos, 3)
    p7 = smooth_pos(pos, 7)

    # Concavity = dot(avg_neighbor - pos, normal) > 0 when vertex sits inside a groove/crease
    c1 = np.clip(np.sum((p1 - pos) * nrm, axis=1) / 0.0045, 0.0, 1.0)
    c3 = np.clip(np.sum((p3 - pos) * nrm, axis=1) / 0.0110, 0.0, 1.0)
    c7 = np.clip(np.sum((p7 - pos) * nrm, axis=1) / 0.0220, 0.0, 1.0)
    concav = np.clip(c1 * 0.55 + c3 * 0.55 + c7 * 0.45, 0.0, 1.0)
    return concav.astype(np.float32), c1.astype(np.float32), c7.astype(np.float32)

def rasterize_vertex_attrs(uv, idx, attrs, size):
    """Fast vectorized triangle rasterizer in UV space for per-vertex float attributes."""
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
        xa, xb = minx[t], maxx[t]
        ya, yb = miny[t], maxy[t]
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
        a0, a1, a2 = attrs[i0[t]], attrs[i1[t]], attrs[i2[t]]
        sub_out = out[ya:yb+1, xa:xb+1]
        sub_cov = cov[ya:yb+1, xa:xb+1]
        val = w0[m, None] * a0 + w1[m, None] * a1 + w2[m, None] * a2
        sub_out[m] = val
        sub_cov[m] = 1.0

    # Dilate 3px into UV seams so mipmaps never bleed
    for c in range(k):
        ch = Image.fromarray(np.clip(out[:, :, c] * 255.0, 0, 255).astype(np.uint8))
        dil = ch.filter(ImageFilter.MaxFilter(5))
        d_arr = np.array(dil, dtype=np.float32) / 255.0
        out[:, :, c] = np.where(cov > 0.5, out[:, :, c], d_arr)
    return out

def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0 + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

def fbm_tileable(size, seed=34, octaves=(16, 48, 128, 320), weights=(0.35, 0.30, 0.22, 0.13)):
    rng = np.random.default_rng(seed)
    acc = np.zeros((size, size), dtype=np.float32)
    for freq, w in zip(octaves, weights):
        grid = rng.uniform(0.0, 1.0, (freq, freq)).astype(np.float32)
        up = np.array(Image.fromarray((grid * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0
        acc += up * w
    acc = (acc - acc.min()) / (acc.max() - acc.min() + 1e-8)
    return acc

def main():
    print("Loading king3.glb...")
    pos, nrm, uv, idx = load_glb_mesh(GLB_PATH)
    print(f"king3.glb: {len(pos)} verts, {len(idx)} tris")

    concav, c_fine, c_broad = compute_multiscale_concavity(pos, nrm, idx)

    # 3D masks:
    # 1) Head, face, neck, helmet & sunburst crown: Y >= 2.25
    head_3d = smoothstep(2.22, 2.34, pos[:, 1])
    # 2) Face core (front of head: Y in [2.36, 2.86], Z > 0.02, |X| < 0.24) for extra facial crease depth
    face_3d = (
        smoothstep(2.32, 2.42, pos[:, 1])
        * (1.0 - smoothstep(2.84, 2.94, pos[:, 1]))
        * smoothstep(0.00, 0.12, pos[:, 2])
        * (1.0 - smoothstep(0.18, 0.28, np.abs(pos[:, 0])))
    )
    # 3) Mace orb & upper shaft (forward of chest: Z > 0.28, Y in [1.75, 2.32])
    mace_3d = (
        smoothstep(1.72, 1.84, pos[:, 1])
        * (1.0 - smoothstep(2.28, 2.38, pos[:, 1]))
        * smoothstep(0.24, 0.34, pos[:, 2])
    )
    # Downward-facing overhang (under brow, under nose, under chin, under helmet brim)
    under_3d = np.clip(-nrm[:, 1], 0.0, 1.0)

    attrs = np.stack([head_3d, face_3d, mace_3d, concav, c_fine, under_3d], axis=1)
    print("Rasterizing 3D masks to 2048x2048 UV space...")
    maps = rasterize_vertex_attrs(uv, idx, attrs, TEX_SIZE)

    head_m = np.array(Image.fromarray((maps[:, :, 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)), dtype=np.float32) / 255.0
    face_m = np.array(Image.fromarray((maps[:, :, 1] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5)), dtype=np.float32) / 255.0
    mace_m = np.array(Image.fromarray((maps[:, :, 2] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)), dtype=np.float32) / 255.0
    conc_m = np.array(Image.fromarray((maps[:, :, 3] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), dtype=np.float32) / 255.0
    fine_m = maps[:, :, 4]
    undr_m = np.array(Image.fromarray((maps[:, :, 5] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)), dtype=np.float32) / 255.0

    # Load post-T33 textures
    alb = np.array(Image.open(os.path.join(ORIG_DIR, "king3_albedo.png")).convert("RGB"), dtype=np.float32) / 255.0
    nrm_tex = np.array(Image.open(os.path.join(ORIG_DIR, "king3_normal.png")).convert("RGB"), dtype=np.float32) / 255.0
    orm = np.array(Image.open(os.path.join(ORIG_DIR, "king3_orm.png")).convert("RGB"), dtype=np.float32) / 255.0

    # Protect emerald robe pixels completely
    lum = 0.299 * alb[:, :, 0] + 0.587 * alb[:, :, 1] + 0.114 * alb[:, :, 2]
    is_emerald = (alb[:, :, 1] > alb[:, :, 0] * 0.85) & (alb[:, :, 2] > alb[:, :, 0] * 0.45) & (lum < 0.45)
    protect = (~is_emerald).astype(np.float32)

    target_m = np.clip(head_m + mace_m * 0.92, 0.0, 1.0) * protect
    face_eff = face_m * protect
    print(f"Mask coverage: head+mace={target_m.mean():.4f}, face={face_eff.mean():.4f}, concav_in_head={(conc_m * target_m).mean():.4f}")

    # Procedural hammered-gold patina & fine pitting
    patina_macro = fbm_tileable(TEX_SIZE, seed=341, octaves=(12, 32, 80), weights=(0.45, 0.35, 0.20))
    hammer_micro = fbm_tileable(TEX_SIZE, seed=342, octaves=(96, 224, 480), weights=(0.45, 0.35, 0.20))

    # --- 1. ALBEDO: Antique hammered bronze-gold matching King 6 & King 3 T33 arms ---
    alb_new = alb.copy()
    # Warm, deeper antique gold (kills the pale overexposed lemon-cream cast!)
    gold_r = alb[:, :, 0] * 0.78
    gold_g = alb[:, :, 1] * 0.61
    gold_b = alb[:, :, 2] * 0.36
    # Subtle warm amber-bronze floor so dark regions stay rich bronze rather than grey
    gold_r = np.clip(gold_r + 0.018, 0.0, 1.0)
    gold_g = np.clip(gold_g + 0.006, 0.0, 1.0)
    gold_b = np.clip(gold_b * 0.92, 0.0, 1.0)

    # Organic antique patina mottling (tarnished bronze patches vs burnished gold highs)
    mottle = (patina_macro - 0.5) * 0.26 + (hammer_micro - 0.5) * 0.10
    gold_r = np.clip(gold_r * (1.0 + mottle * 0.85), 0.0, 1.0)
    gold_g = np.clip(gold_g * (1.0 + mottle * 1.05), 0.0, 1.0)
    gold_b = np.clip(gold_b * (1.0 + mottle * 1.25), 0.0, 1.0)

    # Crevice tarnish: deep umber-bronze patina in eye sockets, nostrils, mouth corners, helmet seams & overhang
    crease_strength = np.clip(
        conc_m * 0.78 + fine_m * face_eff * 0.50 + undr_m * (0.28 + face_eff * 0.24),
        0.0, 1.0
    )
    # Dark umber bronze patina color (0.09, 0.055, 0.025)
    tarnish_mix = np.clip(crease_strength * 0.68, 0.0, 0.76)
    gold_r = gold_r * (1.0 - tarnish_mix) + 0.095 * tarnish_mix
    gold_g = gold_g * (1.0 - tarnish_mix) + 0.056 * tarnish_mix
    gold_b = gold_b * (1.0 - tarnish_mix) + 0.024 * tarnish_mix

    alb_new[:, :, 0] = alb[:, :, 0] * (1.0 - target_m) + gold_r * target_m
    alb_new[:, :, 1] = alb[:, :, 1] * (1.0 - target_m) + gold_g * target_m
    alb_new[:, :, 2] = alb[:, :, 2] * (1.0 - target_m) + gold_b * target_m

    # --- 2. ORM: Tighter AO in creases, authentic antique-gold roughness & metallic ---
    orm_new = orm.copy()
    # R = AO: deepen contact shadows in facial creases & helmet brim overhang
    ao_new = np.clip(orm[:, :, 0] * (1.0 - crease_strength * 0.44 - undr_m * 0.14), 0.12, 1.0)
    # G = Roughness: burnished gold ~0.32-0.44 on raised planes, rougher 0.62-0.78 in tarnished crevices & pits
    rough_base = np.clip(0.36 + (1.0 - patina_macro) * 0.14 + (0.5 - hammer_micro) * 0.10, 0.24, 0.65)
    rough_new = np.clip(rough_base + crease_strength * 0.28, 0.24, 0.86)
    # B = Metallic: bring pale matte plaster up to rich cast antique gold (0.82 on raised gold, lower 0.48 in tarnished patina)
    metal_base = np.maximum(orm[:, :, 2], 0.80)
    metal_new = np.clip(metal_base - crease_strength * 0.32 - (1.0 - patina_macro) * 0.08, 0.40, 0.92)

    orm_new[:, :, 0] = orm[:, :, 0] * (1.0 - target_m) + ao_new * target_m
    orm_new[:, :, 1] = orm[:, :, 1] * (1.0 - target_m) + rough_new * target_m
    orm_new[:, :, 2] = orm[:, :, 2] * (1.0 - target_m) + metal_new * target_m

    # --- 3. NORMAL: Subtle hammered-gold micro-pitting & chased relief ---
    # Compute Sobel gradients of combined hammered micro + fine macro heightfield
    hfield = hammer_micro * 0.65 + patina_macro * 0.35
    gx = np.roll(hfield, -1, axis=1) - np.roll(hfield, 1, axis=1)
    gy = np.roll(hfield, -1, axis=0) - np.roll(hfield, 1, axis=0)
    # Slightly gentler on face core so sculpt anatomy stays clean, crisp on helmet & mace
    n_amp = target_m * (0.42 - face_eff * 0.14)

    nx = (nrm_tex[:, :, 0] * 2.0 - 1.0) + gx * n_amp * 1.45
    ny = (nrm_tex[:, :, 1] * 2.0 - 1.0) + gy * n_amp * 1.45
    nz = np.maximum(nrm_tex[:, :, 2] * 2.0 - 1.0, 0.15)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nrm_new = np.stack([(nx * inv_len) * 0.5 + 0.5, (ny * inv_len) * 0.5 + 0.5, (nz * inv_len) * 0.5 + 0.5], axis=2)
    nrm_new = nrm_tex * (1.0 - target_m[:, :, None]) + nrm_new * target_m[:, :, None]

    for name, arr in [("king3_albedo.png", alb_new), ("king3_normal.png", nrm_new), ("king3_orm.png", orm_new)]:
        out_p = os.path.join(OUT_DIR, name)
        orig_sz = os.path.getsize(os.path.join(ORIG_DIR, name))
        Image.fromarray(np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8)).save(out_p, "PNG", optimize=True)
        new_sz = os.path.getsize(out_p)
        print(f"SAVED {name}: {orig_sz:,} B -> {new_sz:,} B ({new_sz - orig_sz:+,} B)")

if __name__ == "__main__":
    main()

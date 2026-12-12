#!/usr/bin/env python3
"""
Trial 55 (Re-Judge 144 Gap 2):
Tone King 1 (left_1)'s striped robe royal-blue stripes from high-chroma
cobalt (sat ~0.90) toward aged dusty mineral lapis (sat ~0.50-0.56)
with mineral-pigment granulation and matte-mineral roughness in
king_left1_albedo.png & king_left1_orm.png, unifying King 1 with the
adjacent gallery murals while leaving gold stripes and collar untouched.
"""
import hashlib
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

REPO = Path('/dev/shm/q3-kings')
BAY1 = REPO / 'public/assets/gallery/bay1'
GLB_PATH = BAY1 / 'king_left1.glb'
ALBEDO_PATH = BAY1 / 'maps/king_left1_albedo.png'
ORM_PATH = BAY1 / 'maps/king_left1_orm.png'
MANIFEST_PATH = BAY1 / 'manifest.json'

W = H = 4096


def load_glb_mesh(path: Path):
    data = path.read_bytes()
    json_len, _ = struct.unpack_from('<II', data, 12)
    gltf = json.loads(data[20:20 + json_len])
    buf = data[20 + json_len + 8:]

    def read_acc(idx):
        acc = gltf['accessors'][idx]
        bv = gltf['bufferViews'][acc['bufferView']]
        off = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
        k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[acc['type']]
        ct = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[acc['componentType']]
        arr = np.frombuffer(buf, dtype=ct, count=acc['count'] * k, offset=off)
        return arr.reshape((acc['count'], k)) if k > 1 else arr

    prim = gltf['meshes'][0]['primitives'][0]
    pos = read_acc(prim['attributes']['POSITION'])
    uv = read_acc(prim['attributes']['TEXCOORD_0'])
    idx = read_acc(prim['indices']).reshape((-1, 3))
    return pos, uv, idx


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def rasterize_tri_weights(uv, idx, tri_weights, size=4096, blur_radius=6):
    mask_img = Image.new('L', (size, size), 0)
    draw = ImageDraw.Draw(mask_img)
    sel = np.nonzero(tri_weights > 0.01)[0]
    uv_px = np.stack([uv[:, 0] * (size - 1), uv[:, 1] * (size - 1)], axis=-1)
    for ti in sel:
        w = int(round(float(np.clip(tri_weights[ti], 0.0, 1.0)) * 255))
        if w <= 0:
            continue
        i0, i1, i2 = idx[ti]
        pts = [
            (float(uv_px[i0, 0]), float(uv_px[i0, 1])),
            (float(uv_px[i1, 0]), float(uv_px[i1, 1])),
            (float(uv_px[i2, 0]), float(uv_px[i2, 1])),
        ]
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        if max(xs) - min(xs) > size * 0.25 or max(ys) - min(ys) > size * 0.25:
            continue
        draw.polygon(pts, fill=w)
    if blur_radius > 0:
        mask_img = mask_img.filter(ImageFilter.GaussianBlur(radius=blur_radius))
    return np.asarray(mask_img, dtype=np.float32) / 255.0


def make_band_noise(shape, scale, seed):
    rng = np.random.default_rng(seed)
    h, w = shape
    sh = max(8, h // scale)
    sw = max(8, w // scale)
    small = rng.standard_normal((sh, sw)).astype(np.float32)
    lo, hi = np.percentile(small, [1, 99])
    u8 = np.clip((small - lo) / max(hi - lo, 1e-5) * 255.0, 0, 255).astype(np.uint8)
    up = Image.fromarray(u8, mode='L').resize((w, h), resample=Image.BICUBIC)
    arr = np.asarray(up, dtype=np.float32) / 255.0
    return (arr - arr.mean()) / max(arr.std(), 1e-5)


def main():
    pos, uv, idx = load_glb_mesh(GLB_PATH)
    tri_pos = pos[idx].mean(axis=1)
    ty = tri_pos[:, 1]

    # Robe vertical span: below crossed arms/collar (Y < -0.68) down to robe hem above feet (Y > -2.66)
    robe_tri = smoothstep(-2.68, -2.58, ty) * (1.0 - smoothstep(-0.74, -0.64, ty))
    print(f"Active robe tris: {(robe_tri > 0.05).sum()}")
    robe_mask = rasterize_tri_weights(uv, idx, robe_tri, size=W, blur_radius=5)

    albedo = np.asarray(Image.open(ALBEDO_PATH).convert('RGB'), dtype=np.float32)
    orm = np.asarray(Image.open(ORM_PATH).convert('RGB'), dtype=np.float32)

    R = albedo[..., 0]
    G = albedo[..., 1]
    B = albedo[..., 2]

    # Smooth blue-stripe selector inside robe: strongly excludes gold stripes (R > B) and neutral greys
    b_over_r = smoothstep(8.0, 32.0, B - R)
    b_over_g = smoothstep(4.0, 22.0, B - G)
    # Also exclude bright cyan/turquoise just in case (G near B)
    not_cyan = 1.0 - smoothstep(0.75, 0.92, G / np.maximum(B, 1.0))
    blue_mask = robe_mask * b_over_r * b_over_g * not_cyan

    active = blue_mask > 0.25
    print(f"Blue stripe pixels (mask > 0.25): {active.sum():,}")

    # Before stats
    ba = albedo[active]
    sat_before = (ba.max(axis=1) - ba.min(axis=1)) / np.maximum(ba.max(axis=1), 1.0)
    print(
        f"Before RGB mean=({ba[:,0].mean():.1f}, {ba[:,1].mean():.1f}, {ba[:,2].mean():.1f}) "
        f"sat mean={sat_before.mean():.3f} | ORM Rough mean={orm[active, 1].mean():.1f}"
    )

    # Mineral-lapis pigment granulation (subtle antique crushed-lapis & limestone dust variation)
    n_med = make_band_noise((H, W), scale=14, seed=5501)
    n_fine = make_band_noise((H, W), scale=4, seed=5502)
    dust = 0.60 * n_med + 0.40 * n_fine

    # Target dusty mineral lapis:
    # Desaturate ~44% toward warm mineral grey-blue and warm the dark red floor slightly
    # so RGB~(12, 32, 104) -> ~(38, 46, 82) with sat ~0.52 (matching adjacent wall murals)
    lum = 0.28 * R + 0.36 * G + 0.36 * B
    desat = 0.44
    r_tgt = R * (1.0 - desat) + (lum * 0.98 + 8.0) * desat + 3.2 * dust
    g_tgt = G * (1.0 - desat) + (lum * 0.98 + 3.0) * desat + 2.8 * dust
    b_tgt = (B * (1.0 - desat) + (lum * 0.95) * desat) * 0.92 + 2.4 * dust

    # Soft dusty-ochre patina accumulation near lower robe (closer to tomb floor sand)
    out_a = albedo.copy()
    m = blue_mask
    out_a[..., 0] = np.clip(R * (1.0 - m) + r_tgt * m, 0, 255)
    out_a[..., 1] = np.clip(G * (1.0 - m) + g_tgt * m, 0, 255)
    out_a[..., 2] = np.clip(B * (1.0 - m) + b_tgt * m, 0, 255)

    # ORM: lift glossy blue stripe paint (~87) to dry mineral lapis / matte aged pigment (~144 ± 9)
    out_o = orm.copy()
    r_rough_tgt = np.clip(orm[..., 1] + 56.0 + 7.5 * dust, 118.0, 190.0)
    out_o[..., 1] = np.clip(orm[..., 1] * (1.0 - m) + r_rough_tgt * m, 0, 255)

    aa = out_a[active]
    sat_after = (aa.max(axis=1) - aa.min(axis=1)) / np.maximum(aa.max(axis=1), 1.0)
    print(
        f"After  RGB mean=({aa[:,0].mean():.1f}, {aa[:,1].mean():.1f}, {aa[:,2].mean():.1f}) "
        f"sat mean={sat_after.mean():.3f} | ORM Rough mean={out_o[active, 1].mean():.1f}"
    )

    Image.fromarray(np.round(out_a).astype(np.uint8), mode='RGB').save(ALBEDO_PATH, optimize=True)
    Image.fromarray(np.round(out_o).astype(np.uint8), mode='RGB').save(ORM_PATH, optimize=True)

    manifest = json.loads(MANIFEST_PATH.read_text())
    for entry in manifest['files']:
        p = REPO / entry['path']
        if p in (ALBEDO_PATH, ORM_PATH):
            raw = p.read_bytes()
            old_b = entry['bytes']
            entry['bytes'] = len(raw)
            entry['sha256'] = hashlib.sha256(raw).hexdigest()
            print(f"Manifest updated {entry['path']}: {old_b:,} -> {entry['bytes']:,} B ({(entry['bytes']-old_b)/1024:+.1f} KB)")
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + '\n')


if __name__ == '__main__':
    main()

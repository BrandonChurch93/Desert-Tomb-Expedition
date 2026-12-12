#!/usr/bin/env python3
"""
Trial 54 (Re-Judge 144 Gap 1):
Add subtle, museum-grade carved hammered-gold micro-relief to King 1 (left_1)'s
cheeks, cheekbones, nose bridge, and brow in king_left1_normal.png and
paired micro-roughness / crevice AO modulation in king_left1_orm.png,
breaking up the smooth broad right-torch specular wash in 03-king1-film.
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
NORMAL_PATH = BAY1 / 'maps/king_left1_normal.png'
ORM_PATH = BAY1 / 'maps/king_left1_orm.png'
MANIFEST_PATH = BAY1 / 'manifest.json'

W = H = 4096
Z_MID = -75.400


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
    nrm = read_acc(prim['attributes']['NORMAL'])
    uv = read_acc(prim['attributes']['TEXCOORD_0'])
    idx = read_acc(prim['indices']).reshape((-1, 3))
    return pos, nrm, uv, idx


def rasterize_tri_weights(uv, idx, tri_weights, size=4096, blur_radius=6):
    """Rasterize per-triangle scalar weights [0..1] into a smooth UV mask."""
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
        # Skip wrap-around triangles if any
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        if max(xs) - min(xs) > size * 0.25 or max(ys) - min(ys) > size * 0.25:
            continue
        draw.polygon(pts, fill=w)
    if blur_radius > 0:
        mask_img = mask_img.filter(ImageFilter.GaussianBlur(radius=blur_radius))
    return np.asarray(mask_img, dtype=np.float32) / 255.0


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def make_band_noise(shape, scale, seed):
    """Deterministic smooth band-limited 2D noise via downsampled bilinear/bicubic upsampling."""
    rng = np.random.default_rng(seed)
    h, w = shape
    sh = max(8, h // scale)
    sw = max(8, w // scale)
    small = rng.standard_normal((sh, sw)).astype(np.float32)
    # Normalize to [0, 255] via PIL bicubic for smooth, artifact-free gradients
    lo, hi = np.percentile(small, [1, 99])
    u8 = np.clip((small - lo) / max(hi - lo, 1e-5) * 255.0, 0, 255).astype(np.uint8)
    up = Image.fromarray(u8, mode='L').resize((w, h), resample=Image.BICUBIC)
    arr = np.asarray(up, dtype=np.float32) / 255.0
    arr = (arr - arr.mean()) / max(arr.std(), 1e-5)
    return arr


def main():
    pos, nrm, uv, idx = load_glb_mesh(GLB_PATH)
    tri_pos = pos[idx].mean(axis=1)
    tri_nrm = nrm[idx].mean(axis=1)

    tx = tri_pos[:, 0]
    ty = tri_pos[:, 1]
    tz = tri_pos[:, 2]
    dz = np.abs(tz - Z_MID)
    nx = tri_nrm[:, 0]

    # Broad face mask: below turquoise crown band (Y < -0.015) down to chin (Y > -0.295)
    w_y = smoothstep(-0.300, -0.265, ty) * (1.0 - smoothstep(-0.025, -0.010, ty))
    w_x = smoothstep(-3.66, -3.58, tx)
    w_z = 1.0 - smoothstep(0.125, 0.165, dz)
    w_front = smoothstep(0.05, 0.30, nx)
    face_tri = w_y * w_x * w_z * w_front

    # Gently exclude deep eye sockets so eyelids/eyeballs stay clean and sculptural
    eye_y = smoothstep(-0.118, -0.105, ty) * (1.0 - smoothstep(-0.078, -0.065, ty))
    eye_z = smoothstep(0.022, 0.032, dz) * (1.0 - smoothstep(0.072, 0.084, dz))
    eye_mask_tri = eye_y * eye_z
    face_tri = face_tri * (1.0 - 0.85 * eye_mask_tri)

    # Focused micro-relief emphasis: cheekbones, nose bridge, and brow ridge
    cheek_tri = (
        smoothstep(-0.205, -0.175, ty)
        * (1.0 - smoothstep(-0.112, -0.095, ty))
        * smoothstep(0.032, 0.048, dz)
        * (1.0 - smoothstep(0.112, 0.135, dz))
        * w_x * w_front
    )
    nose_tri = (
        smoothstep(-0.165, -0.145, ty)
        * (1.0 - smoothstep(-0.075, -0.060, ty))
        * (1.0 - smoothstep(0.022, 0.036, dz))
        * smoothstep(-3.52, -3.47, tx) * w_front
    )
    brow_tri = (
        smoothstep(-0.072, -0.058, ty)
        * (1.0 - smoothstep(-0.024, -0.012, ty))
        * (1.0 - smoothstep(0.095, 0.125, dz))
        * w_x * w_front
    )
    focus_tri = np.clip(cheek_tri * 1.0 + nose_tri * 0.95 + brow_tri * 0.90, 0.0, 1.0) * (1.0 - 0.85 * eye_mask_tri)

    print(f"Active face tris: {(face_tri > 0.05).sum()}, focus tris: {(focus_tri > 0.05).sum()}")

    # Rasterize masks into UV space (4096x4096)
    face_mask = rasterize_tri_weights(uv, idx, face_tri, size=W, blur_radius=7)
    focus_mask = rasterize_tri_weights(uv, idx, focus_tri, size=W, blur_radius=9)

    # Combine: base hammered micro-planishing across face + stronger carved micro-relief on cheekbones/nose/brow
    strength_mask = np.clip(0.55 * face_mask + 0.65 * focus_mask, 0.0, 1.0)
    nz = strength_mask > 0.01
    ys, xs = np.nonzero(nz)
    y0, y1 = max(0, ys.min() - 16), min(H, ys.max() + 17)
    x0, x1 = max(0, xs.min() - 16), min(W, xs.max() + 17)
    print(f"Face UV bbox: x=[{x0},{x1}] y=[{y0},{y1}] ({x1-x0}x{y1-y0} px, active={nz.sum():,})")

    # Operate only inside face UV bbox for speed and bit-exact preservation elsewhere
    bh, bw = y1 - y0, x1 - x0
    sm = strength_mask[y0:y1, x0:x1]
    fm = focus_mask[y0:y1, x0:x1]

    # Whisper-fine museum-grade hammered-gold micro-relief heightfield
    # Fine, even micro-planishing (no coarse blotches) so King 1's royal mask stays noble & tactile:
    # 1) Fine planishing facets (~6px)
    n_planish = make_band_noise((bh, bw), scale=6, seed=5411)
    # 2) Micro-beaten gold facets (~3px)
    n_med = make_band_noise((bh, bw), scale=3, seed=5412)
    # 3) Ultra-fine burnisher / chased micro-grain (~2px)
    n_fine = make_band_noise((bh, bw), scale=2, seed=5413)

    height = (
        0.48 * n_planish
        + 0.34 * n_med
        + 0.18 * n_fine
    )

    # Compute smooth central-difference gradients (dx, dy)
    gx = np.zeros_like(height)
    gy = np.zeros_like(height)
    gx[:, 1:-1] = (height[:, 2:] - height[:, :-2]) * 0.5
    gy[1:-1, :] = (height[2:, :] - height[:-2, :]) * 0.5

    # Load existing normal & ORM maps
    norm_img = np.asarray(Image.open(NORMAL_PATH).convert('RGB'), dtype=np.float32)
    orm_img = np.asarray(Image.open(ORM_PATH).convert('RGB'), dtype=np.float32)

    sub_n = norm_img[y0:y1, x0:x1]
    # Decode tangent-space normal [-1, 1]
    nx_map = (sub_n[..., 0] / 255.0) * 2.0 - 1.0
    ny_map = (sub_n[..., 1] / 255.0) * 2.0 - 1.0
    nz_map = np.clip((sub_n[..., 2] / 255.0) * 2.0 - 1.0, 0.05, 1.0)

    # A whisper of fine carved micro-relief (std ~ 8-11/255), slightly richer on cheekbones, nose bridge & brow
    bump_gain = 0.24 * sm + 0.18 * fm
    nx_new = nx_map - gx * bump_gain
    ny_new = ny_map - gy * bump_gain
    nz_new = nz_map
    inv_len = 1.0 / np.sqrt(nx_new * nx_new + ny_new * ny_new + nz_new * nz_new + 1e-8)
    nx_new *= inv_len
    ny_new *= inv_len
    nz_new *= inv_len

    out_n = norm_img.copy()
    out_n[y0:y1, x0:x1, 0] = np.clip((nx_new * 0.5 + 0.5) * 255.0, 0, 255)
    out_n[y0:y1, x0:x1, 1] = np.clip((ny_new * 0.5 + 0.5) * 255.0, 0, 255)
    out_n[y0:y1, x0:x1, 2] = np.clip((nz_new * 0.5 + 0.5) * 255.0, 128, 255)

    # Paired micro-roughness breakup in ORM (softens broad right-torch wash into satin-hammered shimmer; AO untouched)
    out_o = orm_img.copy()
    sub_o = out_o[y0:y1, x0:x1]
    rough_delta = (9.0 * sm + 7.0 * fm) + (5.5 * n_planish + 4.0 * n_med + 2.5 * n_fine) * sm
    sub_o[..., 1] = np.clip(sub_o[..., 1] + rough_delta, 52.0, 155.0)
    out_o[y0:y1, x0:x1] = sub_o

    # Print before/after stats on active face pixels
    active_sub = sm > 0.35
    print(
        f"Normal R std: {sub_n[active_sub, 0].std():.2f} -> {out_n[y0:y1, x0:x1][active_sub, 0].std():.2f} | "
        f"G std: {sub_n[active_sub, 1].std():.2f} -> {out_n[y0:y1, x0:x1][active_sub, 1].std():.2f}"
    )
    print(
        f"ORM Rough mean/std: {orm_img[y0:y1, x0:x1][active_sub, 1].mean():.1f}/{orm_img[y0:y1, x0:x1][active_sub, 1].std():.1f} -> "
        f"{out_o[y0:y1, x0:x1][active_sub, 1].mean():.1f}/{out_o[y0:y1, x0:x1][active_sub, 1].std():.1f}"
    )
    print(
        f"ORM AO mean: {orm_img[y0:y1, x0:x1][active_sub, 0].mean():.1f} -> "
        f"{out_o[y0:y1, x0:x1][active_sub, 0].mean():.1f}"
    )

    Image.fromarray(np.round(out_n).astype(np.uint8), mode='RGB').save(NORMAL_PATH, optimize=True)
    Image.fromarray(np.round(out_o).astype(np.uint8), mode='RGB').save(ORM_PATH, optimize=True)

    # Update bay1/manifest.json bytes and sha256
    manifest = json.loads(MANIFEST_PATH.read_text())
    for entry in manifest['files']:
        p = REPO / entry['path']
        if p in (NORMAL_PATH, ORM_PATH):
            raw = p.read_bytes()
            old_b = entry['bytes']
            entry['bytes'] = len(raw)
            entry['sha256'] = hashlib.sha256(raw).hexdigest()
            print(f"Manifest updated {entry['path']}: {old_b:,} -> {entry['bytes']:,} B ({(entry['bytes']-old_b)/1024:+.1f} KB)")
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + '\n')


if __name__ == '__main__':
    main()

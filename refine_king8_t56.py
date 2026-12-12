#!/usr/bin/env python3
"""
Trial 56 (Re-Judge 144 Gap 3):
Add a faint warm bounced-sand rim highlight along the lower vertical pleats
of King 8 (right_3, dark indigo tunic — left foreground in 02-player-back-rough)
in king8_albedo.png & king8_orm.png, keeping the sculpted drape crisp and
legible in reverse view while preserving gold constellation lines and upper torso.
"""
import hashlib
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

REPO = Path('/dev/shm/q3-kings')
K8_DIR = REPO / 'public/assets/gallery/kings/king8'
GLB_PATH = K8_DIR / 'king8.glb'
ALB_PATH = K8_DIR / 'king8_albedo.png'
NRM_PATH = K8_DIR / 'king8_normal.png'
ORM_PATH = K8_DIR / 'king8_orm.png'
MAN_PATH = K8_DIR / 'manifest.json'

W = H = 2048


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


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def rasterize_tri_weights(uv, idx, tri_weights, size=2048, blur_radius=6):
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


def main():
    pos, nrm, uv, idx = load_glb_mesh(GLB_PATH)
    tri_pos = pos[idx].mean(axis=1)
    tri_nrm = nrm[idx].mean(axis=1)
    ty = tri_pos[:, 1]
    tx = tri_pos[:, 0]
    tz = tri_pos[:, 2]
    nx = tri_nrm[:, 0]
    nz = tri_nrm[:, 2]

    # Lower tunic vertical gradient: strongest near lower skirt/hem (Y in [-2.68, -1.75]),
    # fading smoothly up to mid-thigh (Y = -1.15)
    w_hem = smoothstep(-2.72, -2.58, ty) * (1.0 - smoothstep(-1.85, -1.15, ty))
    # Grazing/reverse-facing drape weight: King 8 sits at X=+3.75, Z=-82.4;
    # reverse view looks from -Z toward +Z, seeing the -Z and -X (aisle) faces
    w_rev = 0.55 + 0.45 * np.clip((-nz * 0.75 - nx * 0.45), 0.0, 1.0)
    lower_tri = np.clip(w_hem * w_rev, 0.0, 1.0)

    # Secondary gentle bounce extending slightly higher along the reverse-facing shadow skirt
    w_mid = smoothstep(-2.72, -2.58, ty) * (1.0 - smoothstep(-1.45, -0.85, ty))
    mid_tri = np.clip(w_mid * 0.45 * w_rev, 0.0, 1.0)

    print(f"Active lower-tunic tris: {(lower_tri > 0.05).sum()}")
    lower_mask = rasterize_tri_weights(uv, idx, lower_tri, size=W, blur_radius=8)
    mid_mask = rasterize_tri_weights(uv, idx, mid_tri, size=W, blur_radius=10)
    drape_mask = np.clip(np.maximum(lower_mask, mid_mask), 0.0, 1.0)

    albedo = np.asarray(Image.open(ALB_PATH).convert('RGB'), dtype=np.float32)
    normal = np.asarray(Image.open(NRM_PATH).convert('RGB'), dtype=np.float32)
    orm = np.asarray(Image.open(ORM_PATH).convert('RGB'), dtype=np.float32)

    R, G, B = albedo[..., 0], albedo[..., 1], albedo[..., 2]

    # Select dark indigo tunic cloth (excluding bright gold constellation lines & gold trim)
    indigo_sel = smoothstep(4.0, 18.0, B - R) * (1.0 - smoothstep(68.0, 105.0, R))
    mask = drape_mask * indigo_sel

    # Extract sculpted vertical pleat ridges from king8_normal.png:
    # Vertical pleats have strong horizontal normal tilt (nx_nrm) and bright grazing edges
    nx_nrm = (normal[..., 0] / 255.0) * 2.0 - 1.0
    ny_nrm = (normal[..., 1] / 255.0) * 2.0 - 1.0
    pleat_slope = np.clip(np.abs(nx_nrm) * 2.2 + np.clip(-ny_nrm, 0.0, 1.0) * 1.4, 0.0, 1.0)
    # Soft local ridge boost so raised vertical folds catch warm bounced sand light
    pleat_img = Image.fromarray(np.round(pleat_slope * 255.0).astype(np.uint8), mode='L')
    pleat_smooth = np.asarray(pleat_img.filter(ImageFilter.GaussianBlur(radius=3)), dtype=np.float32) / 255.0
    pleat_ridge = np.clip(0.35 + 0.95 * pleat_smooth, 0.25, 1.25)

    active = mask > 0.20
    print(f"Active lower indigo pleat pixels: {active.sum():,}")
    if active.any():
        print(
            f"Before RGB=({R[active].mean():.1f},{G[active].mean():.1f},{B[active].mean():.1f}) "
            f"ORM AO={orm[active,0].mean():.1f} Rough={orm[active,1].mean():.1f}"
        )

    # Warm bounced-sand rim highlight along lower vertical pleats:
    # Warm limestone-sand bounce (+48 R, +39 G, +26 B) modulated by pleat_ridge & hem proximity
    # so the sculpted vertical drape reads crisply in deep reverse-view shadow
    bounce = mask * pleat_ridge
    out_a = albedo.copy()
    out_a[..., 0] = np.clip(R + 48.0 * bounce, 0, 255)
    out_a[..., 1] = np.clip(G + 39.0 * bounce, 0, 255)
    out_a[..., 2] = np.clip(B + 26.0 * bounce, 0, 255)

    # Also subtly lift the gold constellation lines in the deepest lower hem shadow
    gold_sel = smoothstep(10.0, 35.0, R - B) * lower_mask
    out_a[..., 0] = np.clip(out_a[..., 0] + 22.0 * gold_sel, 0, 255)
    out_a[..., 1] = np.clip(out_a[..., 1] + 17.0 * gold_sel, 0, 255)
    out_a[..., 2] = np.clip(out_a[..., 2] + 8.0 * gold_sel, 0, 255)

    # ORM: lift lower shadow AO floor (+28 on pleat ridges) & soften roughness (-18)
    # on raised pleats so grazed torchlight + sand bounce read crisply
    out_o = orm.copy()
    out_o[..., 0] = np.clip(orm[..., 0] + 28.0 * bounce, 0, 248)
    out_o[..., 1] = np.clip(orm[..., 1] - 18.0 * bounce, 88, 255)

    if active.any():
        print(
            f"After  RGB=({out_a[active,0].mean():.1f},{out_a[active,1].mean():.1f},{out_a[active,2].mean():.1f}) "
            f"ORM AO={out_o[active,0].mean():.1f} Rough={out_o[active,1].mean():.1f}"
        )

    Image.fromarray(np.round(out_a).astype(np.uint8), mode='RGB').save(ALB_PATH, optimize=True)
    Image.fromarray(np.round(out_o).astype(np.uint8), mode='RGB').save(ORM_PATH, optimize=True)

    # Update king8/manifest.json
    man = json.loads(MAN_PATH.read_text())
    for p in (ALB_PATH, ORM_PATH):
        raw = p.read_bytes()
        sha = hashlib.sha256(raw).hexdigest()
        bn = p.name
        def walk(obj):
            if isinstance(obj, dict):
                fp = obj.get('path') or obj.get('file') or obj.get('name') or ''
                if isinstance(fp, str) and fp.endswith(bn):
                    old_b = obj.get('bytes', obj.get('size', 0))
                    if 'sha256' in obj: obj['sha256'] = sha
                    if 'bytes' in obj: obj['bytes'] = len(raw)
                    if 'size' in obj: obj['size'] = len(raw)
                    print(f"Manifest updated {bn}: {old_b:,} -> {len(raw):,} B ({(len(raw)-old_b)/1024:+.1f} KB)")
                for k, v in obj.items():
                    if k == bn and isinstance(v, dict):
                        old_b = v.get('bytes', v.get('size', 0))
                        if 'sha256' in v: v['sha256'] = sha
                        if 'bytes' in v: v['bytes'] = len(raw)
                        if 'size' in v: v['size'] = len(raw)
                        print(f"Manifest updated {bn}: {old_b:,} -> {len(raw):,} B ({(len(raw)-old_b)/1024:+.1f} KB)")
                    else:
                        walk(v)
            elif isinstance(obj, list):
                for v in obj:
                    walk(v)
        walk(man)
    MAN_PATH.write_text(json.dumps(man, indent=2) + '\n')


if __name__ == '__main__':
    main()

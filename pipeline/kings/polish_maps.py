"""Gallery kings surface polish, by code (numpy / PIL / scipy; no Blender).

Reads each king's albedo / normal / orm from a git revision (default origin/main, so a
second run never stacks on the first) and writes polished maps in place:

  normal  unsharp on the tangent xy (crisper carved edges and face planes), plus a
          hammered-gold dimple field and fine scratches on the metal parts only.
  orm     R (occlusion) deepened in creases; G (roughness) broken up: polished on the
          raised gold, rough and dusty in the creases and in the worn patches.
  albedo  antique patina on the metal parts: bronze-brown in the creases, mottled
          wear, and a cap on the brightest gold so hot firelight stays amber.

It paints no new inlay pattern: stone inlay is whatever the bake already holds.

Run:  python3 pipeline/kings/polish_maps.py [--rev origin/main] [--only king3]
"""
import argparse
import io
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = 'public/assets/gallery'
KINGS = {
    'king1': f'{ROOT}/bay1/maps/king_left1',
    'king2': f'{ROOT}/kings/king2/king2',
    'king3': f'{ROOT}/kings/king3/maps/king3',
    'king4': f'{ROOT}/kings/king4/maps/king4',
    'king5': f'{ROOT}/kings/king5/maps/king5',
    'king6': f'{ROOT}/kings/king6/king6',
    'king7': f'{ROOT}/kings/king7/king7',
    'king8': f'{ROOT}/kings/king8/king8',
}

# Calibration (one place).
NORMAL_UNSHARP_SIGMA = 2.0
NORMAL_UNSHARP_AMOUNT = 1.6
HAMMER_DEPTH = 2.6        # height units; slope of the dimple field
FINE_DEPTH = 0.9
SCRATCH_DEPTH = 1.6
AO_GAMMA = 1.7            # deepen occlusion
CREASE_ALBEDO = (0.46, 0.36, 0.22)   # multiplier on gold albedo (linear) in deep creases
WEAR_ALBEDO = (0.74, 0.66, 0.52)     # multiplier in the worn / tarnished patches
GOLD_CAP_LINEAR = (0.78, 0.50, 0.17) # brightest allowed gold albedo (linear), rich amber
ROUGH_CREASE = 0.30
ROUGH_WEAR = 0.16
ROUGH_POLISH = -0.05


def git_image(rev, path):
    data = subprocess.run(['git', 'show', f'{rev}:{path}'], check=True, capture_output=True).stdout
    return Image.open(io.BytesIO(data))


def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c):
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def noise(rng, shape, sigma):
    n = ndi.gaussian_filter(rng.standard_normal(shape).astype(np.float32), sigma, mode='wrap')
    return n / (n.std() + 1e-9)


def scratch_field(rng, size, count):
    img = Image.new('F', (size, size), 0.0)
    d = ImageDraw.Draw(img)
    for _ in range(count):
        x, y = rng.uniform(0, size, 2)
        a = rng.uniform(0, np.pi)
        ln = rng.uniform(12, 70) * size / 2048
        d.line([(x, y), (x + np.cos(a) * ln, y + np.sin(a) * ln)], fill=float(rng.uniform(0.4, 1.0)), width=1)
    return ndi.gaussian_filter(np.asarray(img, dtype=np.float32), 0.6)


def polish(name, base, rev):
    seed = int(name[-1])
    rng = np.random.default_rng(1000 + seed)
    alb_im = git_image(rev, base + '_albedo.png')
    nor_im = git_image(rev, base + '_normal.png')
    orm_im = git_image(rev, base + '_orm.png')
    alb = np.asarray(alb_im).astype(np.float32) / 255.0
    nor = np.asarray(nor_im).astype(np.float32) / 255.0
    orm = np.asarray(orm_im).astype(np.float32) / 255.0
    h, w = orm.shape[:2]
    ao, rough, metal = orm[..., 0], orm[..., 1], orm[..., 2]
    rgb = srgb_to_lin(alb[..., :3])

    # Gold = metal texels whose colour is warm (red over green over blue).
    warm = (rgb[..., 0] > rgb[..., 1] * 1.05) & (rgb[..., 1] > rgb[..., 2] * 1.15)
    gold = ndi.gaussian_filter(((metal > 0.5) & warm).astype(np.float32), 1.0)

    # ---- normal ----------------------------------------------------------------
    n = nor[..., :3] * 2.0 - 1.0
    nx, ny = n[..., 0], n[..., 1]
    nx = nx + NORMAL_UNSHARP_AMOUNT * (nx - ndi.gaussian_filter(nx, NORMAL_UNSHARP_SIGMA))
    ny = ny + NORMAL_UNSHARP_AMOUNT * (ny - ndi.gaussian_filter(ny, NORMAL_UNSHARP_SIGMA))
    height = (HAMMER_DEPTH * noise(rng, (h, w), 5.0)
              + FINE_DEPTH * noise(rng, (h, w), 1.3)
              - SCRATCH_DEPTH * 6.0 * scratch_field(rng, w, 2600))
    gy, gx = np.gradient(height)
    nx = nx - gx * 0.11 * gold
    ny = ny + gy * 0.11 * gold           # image y runs down, tangent +Y runs up
    nz = np.maximum(n[..., 2], 0.05)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    n_out = np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5

    # Crease measure: baked occlusion, plus concavity read from the normal map.
    curv = np.gradient(n[..., 0], axis=1) - np.gradient(n[..., 1], axis=0)
    curv = ndi.gaussian_filter(curv, 1.5)
    concave = np.clip(-curv * 14.0, 0.0, 1.0)
    # Occlusion is read against the king's own open-surface level (85th percentile on the gold),
    # so a bake that is dark all over does not turn the whole figure brown.
    gm0 = gold > 0.5
    open_ao = max(float(np.percentile(ao[gm0], 85)) if gm0.any() else 1.0, 0.2)
    crease = np.clip((open_ao - ao) / open_ao * 1.6 + concave * 0.7, 0.0, 1.0)
    crease = ndi.gaussian_filter(crease, 0.8)
    wear = np.clip(noise(rng, (h, w), 22.0) * 0.55 + noise(rng, (h, w), 6.0) * 0.30 - 0.15, 0.0, 1.0)

    # ---- orm -------------------------------------------------------------------
    ao_out = np.clip(ao, 0.0, 1.0) ** AO_GAMMA * (1.0 - 0.35 * concave)
    rough_out = rough + gold * (ROUGH_CREASE * crease + ROUGH_WEAR * wear
                                + ROUGH_POLISH * (1.0 - crease) * (1.0 - wear)
                                + 0.035 * noise(rng, (h, w), 1.0))
    rough_out = np.clip(rough_out, 0.06, 1.0)
    orm_out = orm.copy()
    orm_out[..., 0] = ao_out
    orm_out[..., 1] = rough_out

    # ---- albedo ----------------------------------------------------------------
    out = rgb.copy()
    cap = np.array(GOLD_CAP_LINEAR, dtype=np.float32)
    over = np.max(out / cap, axis=-1)
    capped = out / np.maximum(over, 1.0)[..., None]
    # keep amber hue on the brightest gold: pull towards the cap colour as it nears the cap
    t = np.clip((over - 0.75) / 0.6, 0.0, 1.0)[..., None] * 0.5
    capped = capped * (1 - t) + (np.max(capped, -1, keepdims=True) / cap.max()) * cap * t
    g3 = gold[..., None]
    out = out * (1 - g3) + capped * g3
    cm = 1.0 - crease[..., None] * (1.0 - np.array(CREASE_ALBEDO, dtype=np.float32))
    wm = 1.0 - wear[..., None] * (1.0 - np.array(WEAR_ALBEDO, dtype=np.float32))
    out = out * (1 - g3) + out * cm * wm * g3
    # stone inlay and painted parts: crease dust only, so the colours stay deep
    out = out * (1.0 - (1 - g3) * crease[..., None] * 0.35)
    alb_out = alb.copy()
    alb_out[..., :3] = lin_to_srgb(out)

    def save(arr, src, suffix):
        a8 = np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8)
        if src.mode == 'RGBA':
            a8 = np.dstack([a8[..., :3], np.asarray(src)[..., 3]])
        Image.fromarray(a8, src.mode if src.mode in ('RGB', 'RGBA') else 'RGB').save(base + suffix)

    nor_full = nor.copy()
    nor_full[..., :3] = n_out
    save(alb_out, alb_im, '_albedo.png')
    save(nor_full, nor_im, '_normal.png')
    save(orm_out, orm_im, '_orm.png')
    gm = gold > 0.5
    print(f'{name}: gold share {gm.mean():.3f}; gold albedo mean (linear) '
          f'{rgb[gm].mean(0).round(3).tolist()} -> {out[gm].mean(0).round(3).tolist()}; '
          f'ao mean {ao.mean():.3f} -> {ao_out.mean():.3f}; '
          f'normal xy rms {np.sqrt((n[..., :2] ** 2).mean()):.4f} -> '
          f'{np.sqrt(((n_out[..., :2] * 2 - 1) ** 2).mean()):.4f}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--rev', default='origin/main')
    ap.add_argument('--only', default='')
    args = ap.parse_args()
    for name, base in KINGS.items():
        if args.only and name != args.only:
            continue
        polish(name, base, args.rev)


if __name__ == '__main__':
    sys.exit(main())

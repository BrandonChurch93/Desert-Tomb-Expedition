"""Gallery kings surface polish, by code (numpy / PIL / scipy; no Blender).

Reads each king's albedo / normal / orm from a git revision (default origin/main, so a
second run never stacks on the first) and writes polished maps in place:

  normal  form-scale sharpening on the smooth gold, fine sharpening on inlay and paint,
          a recessed groove along every colour transition, faint hairline scratches.
          No hammering: the gold stays smooth and burnished.
  orm     R (occlusion) deepened in creases and in the grooves; G (roughness) on gold set
          to satin (0.22 to 0.34, fine variation), rougher in creases and grooves.
  albedo  every king's open gold brought to one warm rich yellow and capped so hot
          firelight stays amber; bronze only in creases; inlay colour deepened and
          sharpened (clamped, no halo); a dark line along every colour transition.

It paints no new inlay pattern: stone inlay is whatever the bake already holds.

Memory: all work arrays are float32 and the kings run one after another, each freed
before the next (King 1's maps are 4096 square and need about 3 GB on their own). Do not
start several copies of this script side by side on a machine with under 8 GB.

Run:  python3 pipeline/kings/polish_maps.py [--rev origin/main] [--only king3]
"""
import argparse
import gc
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
GOLD_NORMAL_AMOUNT = 0.6   # form-scale lift on the smooth gold (4 to 12 texel band)
GOLD_FINE_KEEP = 0.25      # share of the bake's fine gold relief (under 4 texels) that is kept
INLAY_NORMAL_AMOUNT = 1.8  # fine unsharp on inlay and paint (sigma 2 texels)
EDGE_GAIN = 5.0            # albedo gradient (linear, per texel) to colour-transition mask
GROOVE_DEPTH = 0.45        # groove along colour transitions (normal slope)
INLAY_RECESS = 0.35        # inlay sits below the gold
SCRATCH_DEPTH = 0.12       # faint hairline scratches
AO_GAMMA = 1.5             # deepen occlusion
CREVICE_AO = 0.6           # occlusion in the grooves
CREVICE_ALBEDO = 0.6       # dark line in the grooves
SATIN_ROUGH = (0.22, 0.34) # burnished satin gold, fine variation only
ROUGH_CREASE = 0.30
GOLD_TARGET_LINEAR = (0.74, 0.46, 0.14)  # open gold of every king: warm rich yellow
GOLD_CAP_LINEAR = (0.78, 0.50, 0.17)     # brightest allowed gold albedo (linear)
CREASE_ALBEDO = (0.50, 0.38, 0.22)       # multiplier on gold albedo (linear) in deep creases
WEAR_ALBEDO = (0.90, 0.86, 0.78)         # faint broad tarnish only
INLAY_SATURATION = 1.2
ALBEDO_SHARPEN = 0.9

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

    s = w / 2048.0                       # texel scale, so 4096 maps get the same feature sizes
    # Gold = metal texels whose colour is warm (red over green over blue).
    warm = (rgb[..., 0] > rgb[..., 1] * 1.05) & (rgb[..., 1] > rgb[..., 2] * 1.15)
    gold = ndi.gaussian_filter(((metal > 0.5) & warm).astype(np.float32), 1.0 * s)
    g3 = gold[..., None]

    # Colour transitions = the walls between inlay cells, painted lines, kohl, brows, stripes.
    sm = np.stack([ndi.gaussian_filter(rgb[..., c], 0.7 * s) for c in range(3)], -1)
    gmag = np.zeros((h, w), dtype=np.float32)
    for c in range(3):
        gy_c, gx_c = np.gradient(sm[..., c])
        gmag += gx_c * gx_c + gy_c * gy_c
    gmag = np.sqrt(gmag) * s
    edge = np.clip(gmag * EDGE_GAIN - 0.10, 0.0, 1.0)
    edge = np.clip(ndi.gaussian_filter(edge, 0.8 * s) * 1.5, 0.0, 1.0)
    # The dark line sits on the inlay side only: thin gold cell walls stay bright gold.
    edge_dark = edge * (1.0 - gold) ** 0.5
    del sm, gmag

    # ---- normal ----------------------------------------------------------------
    n = nor[..., :3] * 2.0 - 1.0
    nx, ny = n[..., 0], n[..., 1]

    def unsharp(ch, sigma, amount):
        return amount * (ch - ndi.gaussian_filter(ch, sigma * s))

    # smooth gold: keep the forms (brow, lips, beard), take the baked fine pitting down to a
    # quarter so the skin reads as burnished satin; inlay and painted parts: fine sharpening.
    def satin_gold(ch):
        low = ndi.gaussian_filter(ch, 4.0 * s)
        return low + GOLD_FINE_KEEP * (ch - low) + GOLD_NORMAL_AMOUNT * (low - ndi.gaussian_filter(ch, 12.0 * s))

    nx = gold * satin_gold(nx) + (1 - gold) * (nx + unsharp(nx, 2.0, INLAY_NORMAL_AMOUNT))
    ny = gold * satin_gold(ny) + (1 - gold) * (ny + unsharp(ny, 2.0, INLAY_NORMAL_AMOUNT))
    # recessed groove along every colour transition, inlay set a little below the gold,
    # and a few faint hairline scratches on the gold. No hammering.
    scr = scratch_field(rng, w, 900)
    height = (-GROOVE_DEPTH * edge
              - INLAY_RECESS * ndi.gaussian_filter(1.0 - gold, 1.5 * s)
              - SCRATCH_DEPTH * scr * gold)
    gy, gx = np.gradient(height)
    nx = nx - gx * s
    ny = ny + gy * s                     # image y runs down, tangent +Y runs up
    nz = np.maximum(n[..., 2], 0.05)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    n_out = np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5
    del height, gy, gx, ln, nx, ny, nz

    # Crease measure: occlusion below its own neighbourhood (so broad baked shade does not
    # turn a whole figure brown), plus concavity read from the normal map.
    curv = np.gradient(n[..., 0], axis=1) - np.gradient(n[..., 1], axis=0)
    curv = ndi.gaussian_filter(curv, 1.5 * s)
    concave = np.clip(-curv * 14.0 * s, 0.0, 1.0)
    local = ndi.gaussian_filter(ao, 24.0 * s)
    crease = np.clip((local - ao) / np.maximum(local, 0.15) * 2.2 - 0.08, 0.0, 1.0)
    crease = np.clip(crease + concave * 0.6, 0.0, 1.0)
    crease = ndi.gaussian_filter(crease, 0.8 * s)
    wear = np.clip(noise(rng, (h, w), 30.0 * s) * 0.5, 0.0, 1.0)
    del curv, local

    # ---- orm -------------------------------------------------------------------
    ao_out = np.clip(ao, 0.0, 1.0) ** AO_GAMMA * (1.0 - 0.35 * concave) * (1.0 - CREVICE_AO * edge_dark)
    satin = np.clip(0.28 + 0.025 * noise(rng, (h, w), 1.5 * s) + 0.03 * noise(rng, (h, w), 14.0 * s),
                    SATIN_ROUGH[0], SATIN_ROUGH[1])
    gold_rough = satin + ROUGH_CREASE * crease + 0.10 * edge + 0.12 * np.clip(scr * 3.0, 0, 1)
    stone_rough = rough + 0.30 * edge_dark
    rough_out = np.clip(gold * gold_rough + (1.0 - gold) * stone_rough, 0.06, 1.0)
    orm_out = orm.copy()
    orm_out[..., 0] = ao_out
    orm_out[..., 1] = rough_out
    del satin, gold_rough, stone_rough

    # ---- albedo ----------------------------------------------------------------
    out = rgb.copy()
    # every king's open gold is brought to the same warm rich yellow, then capped
    open_gold = (gold > 0.9) & (crease < 0.15)
    med = np.median(rgb[open_gold][::7], axis=0) if open_gold.sum() > 500 else np.array(GOLD_TARGET_LINEAR)
    gain = np.clip(np.array(GOLD_TARGET_LINEAR) / np.maximum(med, 1e-3), 0.72, 2.2).astype(np.float32)
    toned = out * gain
    cap = np.array(GOLD_CAP_LINEAR, dtype=np.float32)
    over = np.max(toned / cap, axis=-1)
    capped = toned / np.maximum(over, 1.0)[..., None]
    out = out * (1 - g3) + capped * g3
    del toned, capped, over
    cm = 1.0 - crease[..., None] * (1.0 - np.array(CREASE_ALBEDO, dtype=np.float32))
    wm = 1.0 - wear[..., None] * (1.0 - np.array(WEAR_ALBEDO, dtype=np.float32))
    out = out * (1 - g3) + out * cm * wm * g3
    del cm, wm
    # inlay and paint: deeper colour, local contrast (delta clamped, so no halo), crease dust
    mean = out.mean(-1, keepdims=True)
    out = out * g3 + (mean + (out - mean) * INLAY_SATURATION) * (1 - g3)
    blur = np.stack([ndi.gaussian_filter(out[..., c], 1.6 * s) for c in range(3)], -1)
    out = out + ALBEDO_SHARPEN * np.clip(out - blur, -0.12, 0.12)
    del blur, mean
    out = out * (1.0 - (1 - g3) * crease[..., None] * 0.30)
    # dark recessed line on the inlay side of every colour transition
    out = np.clip(out, 0.0, 1.0) * (1.0 - CREVICE_ALBEDO * edge_dark[..., None])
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
          f'{np.sqrt(((n_out[..., :2] * 2 - 1) ** 2).mean()):.4f}; '
          f'open gold roughness p5..p95 {np.percentile(rough_out[open_gold][::7], 5):.2f}..'
          f'{np.percentile(rough_out[open_gold][::7], 95):.2f}; groove share {(edge > 0.5).mean():.3f}; '
          f'gold gain {gain.round(2).tolist()}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--rev', default='origin/main')
    ap.add_argument('--only', default='')
    args = ap.parse_args()
    for name, base in KINGS.items():
        if args.only and name != args.only:
            continue
        polish(name, base, args.rev)
        gc.collect()


if __name__ == '__main__':
    sys.exit(main())

"""Large regions of gallery.look, LOOK against stills: median and 95th percentile of linear luminance.

  ARCH_REGIONS=1 $B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches left_2    # region_map.npz (no bake)
  python3 pipeline/blender/gallery/architecture/measure_regions.py <still before> <still now> [--out regions_table.md]

A region is a set of pixels, every fourth each way, whose ray from the layout's camera meets a given surface of the
hall (bake_lightmaps.py, region_map: world point, normal, part). Pixels in which a king's box of the layout stands
before the surface (taken 1.25 times as wide and deep; 0.8 times for the walls' lower band, which shows only
beside the kings, so that band holds kings' edges in LOOK) are left out, in every picture alike. Nothing is drawn on any
picture. In LOOK kings' arms, dust, haze and the scorpion still stand in some of these pixels: its floor past the
fires holds lit haze.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
sys.path.insert(0, HERE)
import measure_patches_lib as L

FIRES_Z = (-77.35, -80.85, -84.35)


def kings_mask(cam, P, grow=1.25):
    """True where the segment from the camera to the surface point passes through a king's box (inflated)."""
    lay = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
    solids = next(a for a in lay['areas'] if any(str(s.get('name', '')).startswith('Gold king') for s in a.get('solids', [])))['solids']
    hit = np.zeros(P.shape[:2], bool); d = P - cam
    for s in solids:
        if not str(s.get('name', '')).startswith('Gold king'):
            continue
        c = np.array(s['centre']); h = np.array(s['size']) / 2 * np.array([grow, 1.0, grow])
        with np.errstate(divide='ignore', invalid='ignore'):
            t0 = (c - h - cam) / d; t1 = (c + h - cam) / d
            lo = np.minimum(t0, t1); hi = np.maximum(t0, t1)
        ok = ~np.isnan(lo).any(axis=2)
        tn = np.where(ok, np.max(np.nan_to_num(lo, nan=1e9), axis=2), 1e9); tf = np.where(ok, np.min(np.nan_to_num(hi, nan=-1e9), axis=2), -1e9)
        hit |= (tn <= tf) & (tf > 0) & (tn < 0.999)
    return hit


def regions(m):
    P, N, M, names = m['P'], m['N'], m['M'], [str(n) for n in m['names']]
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    part = lambda *keys: np.isin(M, [i for i, n in enumerate(names) if any(k in n for k in keys)])
    among = (z < -74.0) & (z > -86.1); past = (z <= -86.1) & (z > -97.0)
    soffit = part('beam') & (np.abs(y - 2.0) < 0.03) & (N[..., 1] < -0.5)
    side = part('beam') & (N[..., 1] > -0.5) & (y > 2.03)
    floor = part('floor') & (np.abs(x) < 2.0)
    dz_fire = np.min(np.abs(z[..., None] - np.array(FIRES_Z)), axis=2)
    near_fire = dz_fire < 0.9
    wall = part('wall_side') & (y < -3.5 + 1.68)
    R = [('soffits among the fires (z -74..-86)', soffit & among), ('soffits past the fires (z -86..-97)', soffit & past),
         ("beams' inner faces among the fires", side & among), ("beams' inner faces past the fires", side & past),
         ('floor, aisle, before the fires (z > -74)', floor & (z >= -74.0)),
         ('floor, aisle, at the fires (within 0.9 m of a fire along the hall)', floor & among & near_fire),
         ('floor, aisle, between the fires', floor & among & ~near_fire),
         ('floor, aisle, past the fires (z -86..-97)', floor & past),
         ("left wall's lower band, among the fires (dado and bands, to 1.68 m)", wall & (x < 0) & (z > -86.1)),
         ("right wall's lower band, among the fires", wall & (x > 0) & (z > -86.1)),
         # follow-up 9: the regions the lead names
         ('frieze, both walls, among the fires (y +0.95..+2.0)', part('wall_side') & (y > 0.95) & (y < 2.0) & among),
         # follow-up 11: the frieze at the near left, by itself
         ('frieze, left wall, near (z over -77.35)', part('wall_side') & (y > 0.95) & (y < 2.0) & (x < 0) & (z > -77.35)),
         ('frieze, left wall, among the fires past it (z -77.35..-86)', part('wall_side') & (y > 0.95) & (y < 2.0) & (x < 0) & (z <= -77.35) & (z > -86.1)),
         ('upper walls (blue field, y -0.5..+0.95), among the fires', part('wall_side') & (y > -0.5) & (y <= 0.95) & among),
         ("columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4", part('pillar') & (N[..., 2] > 0.6) & (y > -2.0) & (y < 0.0) & (z < -76.0) & (z > -86.1)),
         ("columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4", part('pillar') & (np.abs(N[..., 0]) > 0.6) & (y > -2.0) & (y < 0.0) & (z < -76.0) & (z > -86.1)),
         ('floor, aisle sides (1.6 to 2.6 m from the middle), among the fires', part('floor') & (np.abs(x) >= 1.6) & (np.abs(x) < 2.6) & among),
         ('floor, aisle middle (to 0.8 m), among the fires', part('floor') & (np.abs(x) < 0.8) & among),
         # follow-up 10: warm near each flame, dark between
         ('soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6)', soffit & (dz_fire < 0.6) & (z < -76.0) & (z > -85.6)),
         ('soffits between the flames (further than 1.15 m from each, z -77.35..-84.35)', soffit & (dz_fire > 1.15) & (z < -77.35) & (z > -84.35))]
    return R


def sample(path, xs, ys, size):
    im = Image.open(path).convert('RGB')
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    lum = lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    return lum[np.ix_(ys, xs)], a[np.ix_(ys, xs)]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    if out in args: args.remove(out)
    m = np.load(os.path.join(REPO, 'out', 'work', 'arch', 'region_map.npz'))
    xs, ys = m['xs'], m['ys']; size = (int(m['width']), int(m['height']))
    kings = kings_mask(m['cam'].astype(np.float64), m['P'].astype(np.float64))
    kings_wall = kings_mask(m['cam'].astype(np.float64), m['P'].astype(np.float64), 0.8)     # the walls' lower band shows only beside the kings
    pics = [('LOOK', L.look_path())] + [(('before' if i == 0 and len(args) > 1 else 'now'), a) for i, a in enumerate(args)]
    S = [(n, *sample(p, xs, ys, size)) for n, p in pics]
    md = ['# Large regions at `gallery.look`: LOOK / before / now', '',
          'Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout\'s camera meets the surface;',
          "pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.", '',
          '| region | pixels | ' + ' | '.join(f'{n} med | {n} p95' for n, _, _ in S) + ' | ' + ' | '.join(f'{n} / LOOK med, p95' for n, _, _ in S[1:]) + ' | ' + ' | '.join(f'{n} sRGB' for n, _, _ in S) + ' |',
          '|---|---|' + '---|' * (len(S) * 2 + len(S) - 1 + len(S))]
    for name, mask in regions(m):
        k = mask & ~(kings_wall if 'wall' in name else kings); n = int(k.sum())
        if n < 20:
            md.append(f'| {name} | {n} | (too few) |'); continue
        st = [(float(np.median(l[k])), float(np.percentile(l[k], 95)), (np.median(c[k], axis=0) * 255).round().astype(int).tolist()) for _, l, c in S]
        md.append(f'| {name} | {n} | ' + ' | '.join(f'{a:.4f} | {b:.4f}' for a, b, _ in st) + ' | '
                  + ' | '.join(f'{a / max(st[0][0], 1e-6):.2f}, {b / max(st[0][1], 1e-6):.2f}' for a, b, _ in st[1:]) + ' | ' + ' | '.join(str(c) for _, _, c in st) + ' |')
    print('\n'.join(md))
    if out:
        open(out, 'w').write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main()

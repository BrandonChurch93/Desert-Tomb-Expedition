"""The warmth of stone at gallery.look, LOOK against stills: hue and saturation, not luminance alone.

  python3 pipeline/blender/gallery/architecture/measure_warmth.py <still before> <still now> [--out warmth_table.md]

Regions as measure_regions.py takes them (region_map.npz: the surface each pixel's ray meets; pixels behind a king's
box left out; nothing drawn on any picture). For each region and picture: the median colour (sRGB), its hue in
degrees and its saturation (HSV: 1 - min/max), the median of the pixels' own hue and saturation (pixels darker than
0.03 left out of those two), and the median linear luminance. The last rows: how much brighter the floor lies down
the middle of the aisle than at its sides.
"""
import colorsys, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
sys.path.insert(0, HERE)
import measure_patches_lib as L
import measure_regions as R


def regions(m):
    P, N, M, names = m['P'], m['N'], m['M'], [str(n) for n in m['names']]
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    part = lambda *keys: np.isin(M, [i for i, n in enumerate(names) if any(k in n for k in keys)])
    among = (z < -74.0) & (z > -86.1)
    near_fire = np.min(np.abs(z[..., None] - np.array(R.FIRES_Z)), axis=2) < 0.9
    floor = part('floor')
    plinth = part('plinth')
    return [('floor, aisle, at the fires', floor & (np.abs(x) < 2.0) & among & near_fire),
            ('floor, aisle, between the fires', floor & (np.abs(x) < 2.0) & among & ~near_fire),
            ('floor, aisle, before the fires (z > -74)', floor & (np.abs(x) < 2.0) & (z >= -74.0)),
            ("plinths' faces to the aisle and along the hall, among the fires", plinth & (np.abs(N[..., 1]) < 0.5) & among),
            ("plinths' tops, among the fires", plinth & (N[..., 1] > 0.5) & among),
            # follow-up 11: where LOOK's plinths show stone and not the sand banked against them: the upper 0.30 m of the faces
            ("plinths' faces, the upper 0.30 m (y over -3.10), among the fires", plinth & (np.abs(N[..., 1]) < 0.5) & (y > -3.10) & among),
            ("plinths' faces to the aisle, the upper 0.30 m, among the fires", plinth & (np.abs(N[..., 0]) > 0.6) & (y > -3.10) & among),
            ("plinths' faces along the hall (to the camera), the upper 0.30 m, among the fires", plinth & (N[..., 2] > 0.6) & (y > -3.10) & among),
            ('soffits among the fires', part('beam') & (np.abs(y - 2.0) < 0.03) & (N[..., 1] < -0.5) & among)], \
           (floor & among & (np.abs(x) < 0.7), floor & among & (np.abs(x) > 1.4) & (np.abs(x) < 2.4))


def hs(rgb):
    h, s, v = colorsys.rgb_to_hsv(*[float(c) for c in rgb]); return h * 360, s


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    if out in args: args.remove(out)
    m = np.load(os.path.join(REPO, 'out', 'work', 'arch', 'region_map.npz'))
    xs, ys = m['xs'], m['ys']; size = (int(m['width']), int(m['height']))
    kings = R.kings_mask(m['cam'].astype(np.float64), m['P'].astype(np.float64))
    pics = [('LOOK', L.look_path())] + [(('before' if i == 0 and len(args) > 1 else 'now'), a) for i, a in enumerate(args)]
    S = [(n, *R.sample(p, xs, ys, size)) for n, p in pics]
    names = [n for n, _, _ in S]
    md = ['# The warmth of stone at `gallery.look`: ' + ' / '.join(names), '',
          'Made by `measure_warmth.py`. Hue in degrees (0 red, 30 orange, 60 yellow) and saturation (HSV) of the median colour of each region; in brackets the',
          "median of the pixels' own hue and saturation. lum = median linear luminance against `LOOK`'s. Pixels behind a king's box are left out.", '',
          '| region | pixels | ' + ' | '.join(f'{n} sRGB' for n in names) + ' | ' + ' | '.join(f'{n} hue' for n in names) + ' | ' + ' | '.join(f'{n} sat' for n in names) + ' | ' + ' | '.join(f'{n} lum / LOOK' for n in names[1:]) + ' |',
          '|---|---|' + '---|' * (len(S) * 3 + len(S) - 1)]
    regs, (mid, sides) = regions(m)
    for name, mask in regs:
        k = mask & ~kings; n = int(k.sum())
        if n < 20:
            md.append(f'| {name} | {n} | (too few) |'); continue
        rows = []
        for _, l, c in S:
            px = c[k]; med = np.median(px, axis=0); h, s = hs(med)
            mx = px.max(axis=1); mn = px.min(axis=1); lit = mx > 0.03
            ps = float(np.median(1 - mn[lit] / mx[lit])) if lit.sum() > 10 else float('nan')
            r, g, b = px[lit, 0], px[lit, 1], px[lit, 2]; d = np.maximum(mx[lit] - mn[lit], 1e-6)
            ph = np.where(mx[lit] == r, ((g - b) / d) % 6, np.where(mx[lit] == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
            rows.append(((med * 255).round().astype(int).tolist(), h, s, float(np.median(ph)) if lit.sum() > 10 else float('nan'), ps, float(np.median(l[k]))))
        md.append(f'| {name} | {n} | ' + ' | '.join(str(r[0]) for r in rows) + ' | ' + ' | '.join(f'{r[1]:.0f} ({r[3]:.0f})' for r in rows) + ' | '
                  + ' | '.join(f'{r[2]:.2f} ({r[4]:.2f})' for r in rows) + ' | ' + ' | '.join(f'{r[5] / max(rows[0][5], 1e-6):.2f}' for r in rows[1:]) + ' |')
    a, b = mid & ~kings, sides & ~kings
    md += ['', '| the floor among the fires | ' + ' | '.join(names) + ' |', '|---|' + '---|' * len(S),
           '| median luminance down the middle (within 0.7 m of the axis) over that at the sides (1.4 to 2.4 m from it) | ' + ' | '.join(f'{np.median(l[a]) / max(np.median(l[b]), 1e-6):.2f}' for _, l, _ in S) + ' |']
    print('\n'.join(md))
    if out:
        open(out, 'w').write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main()

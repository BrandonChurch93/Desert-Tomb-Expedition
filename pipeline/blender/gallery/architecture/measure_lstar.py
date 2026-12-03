"""The hall's light and dark at gallery.look in CIE L*, LOOK against stills, and whose each region's light is.

  python3 pipeline/blender/gallery/architecture/measure_lstar.py <before> <now> [--without <still without the carried light>] [--out lstar_table.md]

Regions as in measure_regions.py (region_map.npz: every fourth pixel whose ray from the layout's camera meets the
surface; pixels behind a king's box left out; nothing is drawn on any picture). The names follow the audit's table;
its regions' bounds are not known to this script, so the numbers stand beside the audit's, not for them.

L* is taken from the median linear luminance of the region (Rec. 709; L* = 116 Y^(1/3) - 16 over Y 0.008856, else
903.3 Y). S = HSV saturation of the median colour, C* = CIE Lab chroma of the median colour.

--without: a still of the same assets drawn with the carried torch's light at zero (a change of one number in
src/core/engine.ts, kept local and not committed). "carried share" = 1 - Y without / Y with: the part of the
region's light that the one carried light gives; the rest comes from the sheets and maps of this hall (and from the
engine's haze and exposure, which stand in both stills alike).
"""
import os, sys
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import measure_regions as R
import measure_patches_lib as L


def lstar(y):
    return 116 * y ** (1 / 3) - 16 if y > 0.008856 else 903.3 * y


def regions(m):
    P, N, M, names = m['P'], m['N'], m['M'], [str(n) for n in m['names']]
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    part = lambda *keys: np.isin(M, [i for i, n in enumerate(names) if any(k in n for k in keys)])
    among = (z < -74.0) & (z > -86.1); past = (z <= -86.1) & (z > -97.0)
    soffit = part('beam') & (np.abs(y - 2.0) < 0.03) & (N[..., 1] < -0.5)
    dz_fire = np.min(np.abs(z[..., None] - np.array(R.FIRES_Z)), axis=2)
    wall = part('wall_side'); field = wall & (y > -1.82) & (y <= 0.95)
    return [('plinth fronts (faces to the aisle and to the camera), among the fires', part('plinth') & ((np.abs(N[..., 0]) > 0.6) | (N[..., 2] > 0.6)) & among),
            ("beams' undersides (soffits), among the fires", soffit & among),
            ("beams' undersides (soffits), over the flames (within 0.6 m along the hall)", soffit & (dz_fire < 0.6) & (z < -76.0) & (z > -85.6)),
            ("beams' undersides (soffits), between the flames", soffit & (dz_fire > 1.15) & (z < -77.35) & (z > -84.35)),
            ("beams' undersides (soffits), past the fires", soffit & past),
            ('ceiling (the star field between the beams)', part('ceiling')),
            ('upper walls (the blue field, 1.68 m over the floor to the frieze)', field & (z > -97.0)),
            ('walls behind the first kings (the blue field, z over -77.35), left', field & (z > -77.35) & (x < 0)),
            ('walls behind the first kings (the blue field, z over -77.35), right', field & (z > -77.35) & (x > 0)),
            ('lower walls (dado and bands, to 1.68 m)', wall & (y <= -1.82) & (z > -97.0)),
            ('far floor (aisle, z -86..-97)', part('floor') & (np.abs(x) < 2.0) & past),
            ("columns' sides turned to the camera (shaft, pillars 2 to 4)", part('pillar') & (N[..., 2] > 0.6) & (y > -2.0) & (y < 0.0) & (z < -76.0) & (z > -86.1)),
            ("columns' sides turned to the aisle (shaft, pillars 2 to 4)", part('pillar') & (np.abs(N[..., 0]) > 0.6) & (y > -2.0) & (y < 0.0) & (z < -76.0) & (z > -86.1))]


def main():
    av = sys.argv[1:]
    out = av[av.index('--out') + 1] if '--out' in av else None; wo = av[av.index('--without') + 1] if '--without' in av else None
    args = [a for i, a in enumerate(av) if not a.startswith('--') and (i == 0 or av[i - 1] not in ('--out', '--without'))]
    m = np.load(os.path.join(R.REPO, 'out', 'work', 'arch', 'region_map.npz'))
    xs, ys = m['xs'], m['ys']; size = (int(m['width']), int(m['height']))
    cam = m['cam'].astype(np.float64); P = m['P'].astype(np.float64)
    kings = R.kings_mask(cam, P); kings_wall = R.kings_mask(cam, P, 0.8)
    pics = [('LOOK', L.look_path())] + [(('before' if i == 0 and len(args) > 1 else 'now'), a) for i, a in enumerate(args)]
    S = [(n, *R.sample(p, xs, ys, size)) for n, p in pics]
    W = R.sample(wo, xs, ys, size) if wo else None
    md = ['# The hall\'s light and dark at `gallery.look` in L*: ' + ' / '.join(n for n, _, _ in S), '',
          'Made by `measure_lstar.py`; see its head. ' + '; '.join(f'{n}: `{os.path.relpath(p, R.REPO)}`' for n, p in pics) + (f'; without the carried light: `{os.path.relpath(wo, R.REPO)}`' if wo else '') + '.', '',
          '| region | pixels | ' + ' | '.join(f'{n} L*' for n, _, _ in S) + ' | ' + ' | '.join(f'{n} S, C*' for n, _, _ in S) + ' | ' + ' | '.join(f'{n} sRGB' for n, _, _ in S)
          + (' | L* without the carried light | carried share of the last still\'s light |' if wo else ' |'),
          '|---|---|' + '---|' * (len(S) * 3 + (2 if wo else 0))]
    for name, mask in regions(m):
        k = mask & ~(kings_wall if 'wall' in name else kings); n = int(k.sum())
        if n < 20:
            md.append(f'| {name} | {n} | (too few) |'); continue
        row = []; sc = []; cols = []
        for _, l, c in S:
            ymed = float(np.median(l[k])); col = np.median(c[k], axis=0).astype(np.float32)
            hsv = cv2.cvtColor(col[None, None, :], cv2.COLOR_RGB2HSV)[0, 0]; lab = cv2.cvtColor(col[None, None, :], cv2.COLOR_RGB2Lab)[0, 0]
            row.append(f'{lstar(ymed):.2f}'); sc.append(f'{hsv[1]:.2f}, {float(np.hypot(lab[1], lab[2])):.1f}'); cols.append(str((col * 255).round().astype(int).tolist()))
        extra = ''
        if wo:
            yw = float(np.median(W[0][k])); ylast = float(np.median(S[-1][1][k]))
            extra = f' {lstar(yw):.2f} | {1 - yw / max(ylast, 1e-6):.2f} |'
        md.append(f'| {name} | {n} | ' + ' | '.join(row) + ' | ' + ' | '.join(sc) + ' | ' + ' | '.join(cols) + ' |' + extra)
    print('\n'.join(md))
    if out:
        open(out, 'w').write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main()

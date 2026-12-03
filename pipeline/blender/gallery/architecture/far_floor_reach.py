"""The far floor (aisle, z -86..-97) against the light's reach: what the emitter would need, by its own law.

  python3 pipeline/blender/gallery/architecture/far_floor_reach.py

Direct light only, from the six flames LOOK has lit (four lights a flame, bake_lightmaps.py FLAME; the glow lights end at
1.5 m and reach no floor), on a level surface, unshadowed: E = sum W / (4 pi d^2) * cos * max(1 - (d / reach)^4, 0)^2.
Bounce, pillars and plinths are left out, so the numbers are a ratio's guide and not a still's measure.
"""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
FLAME = [(-0.03, 0.22), (0.14, 0.30), (0.31, 0.28), (0.47, 0.20)]
lay = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
fires = [f['p'] for f in lay['areas'][7]['fires'] if f['name'].split(', ')[-1] in ('left 2', 'left 3', 'left 4', 'right 2', 'right 3', 'right 4')]


def level(y, up, x0, x1, z0, z1, reach, watts=500.0):
    xs = np.linspace(x0, x1, 9); zs = np.linspace(z0, z1, 45); X, Z = np.meshgrid(xs, zs); E = np.zeros_like(X)
    for fx, fy, fz in fires:
        for dy, share in FLAME:
            h = (fy + dy - y) * up; d = np.sqrt((X - fx) ** 2 + (Z - fz) ** 2 + h * h)
            E += watts * share / (4 * np.pi * d * d) * np.clip(h / d, 0, 1) * np.clip(1 - (d / reach) ** 4, 0, 1) ** 2
    return float(np.median(E))


def main():
    FLOOR, SOFFIT = -3.5, 2.0      # dims.py: the floor, the beams' undersides
    between = lambda r, w=500.0: level(FLOOR, 1, -1.3, 1.3, -84.35, -77.35, r, w)
    far = lambda r, w=500.0: level(FLOOR, 1, -1.3, 1.3, -97.0, -86.0, r, w)
    sof = lambda r, w=500.0: level(SOFFIT, -1, 2.1, 3.3, -97.0, -86.0, r, w)
    b0, f0, s0 = between(10.0), far(10.0), sof(10.0)
    md = ['# The far floor against the light\'s reach', '',
          'Made by `far_floor_reach.py`; see its head: direct light of the six lit flames by the emitter\'s own law, unshadowed, no bounce.', '',
          '| reach, m (500 W) | far floor / floor between the fires | far floor against reach 10 | soffits past the fires against reach 10 |', '|---|---|---|---|']
    for r in (10.0, 12.0, 14.5, 18.0, 24.0, 40.0, 1e6):
        md.append(f'| {"no window" if r > 1e5 else r} | {far(r) / between(r):.3f} | {far(r) / f0:.2f} | {sof(r) / s0:.2f} |')
    md += ['', 'Measured in the stills (`regions_table.md`): LOOK holds the far floor at 0.96 of its floor between the fires, the still at the ratio named there.',
           'With no window at all the far floor stands at the last row\'s ratio: the inverse square law alone keeps a floor 2 to 13 m past the last flame under the floor between the flames.',
           'LOOK\'s soffits past the fires stand at 0.0015 (black) where its floor there stands at 0.118: what lights LOOK\'s far floor is not light that reaches the stone there.']
    print('\n'.join(md)); open(os.path.join(HERE, 'far_floor_table.md'), 'w').write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main()

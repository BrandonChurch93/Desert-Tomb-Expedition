"""The marks on the bare gold of the first shafts, by measure: LOOK against one or two stills at gallery.look.

  python3 pipeline/blender/gallery/architecture/measure_dents.py <before still> [<now still>] [--out dents_table.md]

No line is drawn on any picture. For pillars left 2, right 2, left 3 and right 3 the bare gold shaft (y -1.80 to 0.00,
the half of the shaft away from the torch, 0.34 m wide) is cut out through the layout's camera, from LOOK and from the
still alike, both brought to 2720 px across. In the logarithm of the linear luminance (plus a floor of 0.01):
  fine marks   = what lies between blurs of 1.5 px and 6 px (hammer marks: 1 to 4 cm on the first pillars)
  dents        = what lies between blurs of 6 px and 24 px  (a hand across)
each as a standard deviation (a contrast: 0.10 is about 10 per cent), and the number of dark dents per square metre of
picture shaft: connected spots where the dents' band lies under -0.20.
"""
import os, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure_patches_lib as M

WIDE = 2720
PILLARS = [('left 2', -1, -77.35), ('right 2', 1, -77.35), ('left 3', -1, -80.85), ('right 3', 1, -80.85)]


def cut(path):
    _, lum = M.read(path); h, w = lum.shape
    lum = cv2.resize(lum, (WIDE, int(round(h * WIDE / w))), interpolation=cv2.INTER_AREA); h, w = lum.shape
    out = {}
    for name, side, z in PILLARS:
        xa, xb = sorted((side * 4.27, side * 3.93)); zf = z + 0.42          # the shaft's face to the camera
        (u0, v0), (u1, v1) = M.project((xa, 0.0, zf), w / h), M.project((xb, -1.80, zf), w / h)
        x0, x1, y0, y1 = int(u0 * w), int(u1 * w), int(v0 * h), int(v1 * h)
        out[name] = (lum[y0:y1, x0:x1], 0.34 * 1.80)
    return out


def marks(a):
    L = np.log(a + 0.01)                                      # a floor of 0.01, so that the dark side's noise is not counted as marks
    b = lambda s: cv2.GaussianBlur(L, (0, 0), s)
    fine = b(1.5) - b(6.0); dent = b(6.0) - b(24.0)
    m = 8                                                     # leave the rim of the cut out
    fine, dent = fine[m:-m, m:-m], dent[m:-m, m:-m]
    n, _ = cv2.connectedComponents((dent < -0.20).astype(np.uint8))
    return float(fine.std()), float(dent.std()), n - 1


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    if out in args: args.remove(out)
    cols = [('LOOK', M.look_path())] + [(('before' if i == 0 and len(args) > 1 else 'now'), p) for i, p in enumerate(args)]
    cuts = [(nm, cut(p)) for nm, p in cols]
    md = ['# The marks on the bare gold of the first shafts: LOOK / ' + ' / '.join(nm for nm, _ in cols[1:]), '',
          'Made by `measure_dents.py`; see its head for what is cut and how. ' + '; '.join(f'{nm}: `{os.path.relpath(p, M.REPO)}`' for nm, p in cols) + '.', '',
          '| shaft | px cut | ' + ' | '.join(f'fine marks, {nm}' for nm, _ in cols) + ' | ' + ' | '.join(f'dents, {nm}' for nm, _ in cols) + ' | ' + ' | '.join(f'dark dents per m2, {nm}' for nm, _ in cols) + ' |',
          '|' + '---|' * (2 + 3 * len(cols))]
    tot = [[], [], []]
    for name, _, _ in PILLARS:
        r = [marks(c[name][0]) for _, c in cuts]; area = cuts[0][1][name][1]
        md.append(f'| {name} | {cuts[1][1][name][0].shape[1]} x {cuts[1][1][name][0].shape[0]} | ' + ' | '.join(f'{x[0]:.3f}' for x in r) + ' | ' + ' | '.join(f'{x[1]:.3f}' for x in r) + ' | ' + ' | '.join(f'{x[2] / area:.1f}' for x in r) + ' |')
        for k in range(3): tot[k].append([x[k] for x in r])
    mean = [np.mean(np.array(t), axis=0) for t in tot]
    md.append('| mean of the four | | ' + ' | '.join(f'{x:.3f}' for x in mean[0]) + ' | ' + ' | '.join(f'{x:.3f}' for x in mean[1]) + ' | ' + ' | '.join(f'{x / (0.34 * 1.8):.1f}' for x in mean[2]) + ' |')
    md += ['', 'LOOK is a painted picture: its marks hold brush grain and reflections beside dents; the still holds the film-tier render\'s own grain.']
    print('\n'.join(md))
    if out:
        open(out, 'w').write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main()

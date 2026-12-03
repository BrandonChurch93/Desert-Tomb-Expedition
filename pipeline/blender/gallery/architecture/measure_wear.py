"""The gold's wear on the first shafts, by measure: the share of dark patches, LOOK against stills at gallery.look.

  python3 pipeline/blender/gallery/architecture/measure_wear.py <before still> [<now still>] [--out wear_table.md]

For pillars left 2, right 2, left 3 and right 3 the shaft's face to the camera (0.70 m of its width, y -2.00 to 0.30)
is cut out through the layout's camera, from LOOK and from the still alike, both at 2720 px across; no line is drawn
on any picture. A pixel is dark when its linear luminance (blur 3 px) lies under 0.35 times the shaft's own level
round it (a blur of 60 px of the logarithm, which follows the light's fall along the shaft and across it).
  dark, all      = the share of such pixels in the cut: wear, but also the mirror's picture of the dark hall and the
                   shaft's unlit side
  dark patches   = of those, the connected spots that are compact: over 120 px, no more than 2.5 times as long one way
                   as the other, filling over 0.35 of their box. Their share of the cut, and their number.
  worn places    = follow-up 8: of the dark patches, those with a hard edge. A place where the leaf is gone ends at a
                   broken edge; the mirror's picture of the dark hall fades over many pixels. Hard: the median luminance
                   (blur 1 px) of the 3 px ring outside the spot is over 1.8 times that of the 3 px ring inside it.
                   Dark reflections are no longer counted here; the two older columns stay for the comparison.
  The place of the pillar's own torch (holder, bowl and flame, which stand before the shaft) is left out of the cut.
  Not mended: a king who stands between the camera and a shaft is counted as dark patches of that shaft (in the
  still of the merged code kings stand before right 2, left 3 and right 3; a mask of the layout's king boxes
  took 0.52 to 0.86 of a cut away and was dropped).
"""
import os, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure_patches_lib as M
import measure_dents as D


def cut(path, x_in=3.62, x_out=4.32, ya=0.3, yb=-2.0):
    _, lum = M.read(path); h, w = lum.shape
    lum = cv2.resize(lum, (D.WIDE, int(round(h * D.WIDE / w))), interpolation=cv2.INTER_AREA); h, w = lum.shape
    out = {}
    for name, side, z in D.PILLARS:
        xa, xb = sorted((side * x_out, side * x_in)); zf = z + 0.42
        (u0, v0), (u1, v1) = M.project((xa, ya, zf), w / h), M.project((xb, yb, zf), w / h)
        y0, y1, x0, x1 = int(v0 * h), int(v1 * h), int(u0 * w), int(u1 * w)
        c = lum[y0:y1, x0:x1].copy()
        # follow-up 8: the pillar's own torch (holder, bowl, flame) stands before the shaft in the still: its place is
        # left out of the cut (set to -1), from LOOK and the still alike
        pts = [M.project((side * tx, ty, z + tz), w / h) for tx in (3.12, 3.68) for ty in (-2.05, -0.25) for tz in (-0.28, 0.28)]
        ua, ub = min(q[0] for q in pts) * w - x0, max(q[0] for q in pts) * w - x0
        va, vb = min(q[1] for q in pts) * h - y0, max(q[1] for q in pts) * h - y0
        c[max(int(va), 0):max(int(vb) + 1, 0), max(int(ua), 0):max(int(ub) + 1, 0)] = -1.0
        out[name] = c
    return out


def share(a):
    keep = a >= 0; a = np.where(keep, a, float(np.median(a[keep])))
    L = np.log(a + 0.004); d = cv2.GaussianBlur(L, (0, 0), 3.0) - cv2.GaussianBlur(L, (0, 0), 60.0)
    dark = ((d < np.log(0.35)) & (cv2.erode(keep.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(dark, connectivity=8)
    area = 0; count = 0; harea = 0; hcount = 0
    fine = cv2.GaussianBlur(a, (0, 0), 1.0); k3 = np.ones((3, 3), np.uint8)
    for i in range(1, n):
        x, y, w, h, ar = st[i]
        if ar > 120 and max(w, h) <= 2.5 * min(w, h) and ar > 0.35 * w * h:
            area += ar; count += 1
            m = (lab == i).astype(np.uint8)
            outer = (cv2.dilate(m, k3, iterations=4) - cv2.dilate(m, k3, iterations=1)).astype(bool)
            inner = (m - cv2.erode(m, k3, iterations=3)).astype(bool)
            if inner.any() and outer.any() and np.median(fine[outer]) > 1.8 * np.median(fine[inner]):
                harea += ar; hcount += 1
    size = max(int(keep.sum()), 1)
    return float(dark.sum()) / size, area / size, count, harea / size, hcount


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    if out in args: args.remove(out)
    cols = [('LOOK', M.look_path())] + [(('before' if i == 0 and len(args) > 1 else 'now'), p) for i, p in enumerate(args)]
    cuts = [(nm, cut(p)) for nm, p in cols]
    md = ['# The gold\'s wear on the first shafts, share of dark patches: ' + ' / '.join(nm for nm, _ in cols), '',
          'Made by `measure_wear.py`; see its head. ' + '; '.join(f'{nm}: `{os.path.relpath(p, M.REPO)}`' for nm, p in cols) + '.', '',
          '| shaft | ' + ' | '.join(f'dark, all, {nm}' for nm, _ in cols) + ' | ' + ' | '.join(f'dark patches, share, {nm}' for nm, _ in cols) + ' | ' + ' | '.join(f'dark patches, number, {nm}' for nm, _ in cols) + ' | ' + ' | '.join(f'worn places, share, {nm}' for nm, _ in cols) + ' | ' + ' | '.join(f'worn places, number, {nm}' for nm, _ in cols) + ' |',
          '|' + '---|' * (1 + 5 * len(cols))]
    tot = []
    for name, _, _ in D.PILLARS:
        r = [share(c[name]) for _, c in cuts]; tot.append(r)
        md.append(f'| {name} | ' + ' | '.join(f'{x[0]:.3f}' for x in r) + ' | ' + ' | '.join(f'{x[1]:.3f}' for x in r) + ' | ' + ' | '.join(f'{x[2]}' for x in r) + ' | ' + ' | '.join(f'{x[3]:.4f}' for x in r) + ' | ' + ' | '.join(f'{x[4]}' for x in r) + ' |')
    t = np.mean(np.array(tot), axis=0)
    md.append('| mean of the four | ' + ' | '.join(f'{x[0]:.3f}' for x in t) + ' | ' + ' | '.join(f'{x[1]:.3f}' for x in t) + ' | ' + ' | '.join(f'{x[2]:.1f}' for x in t) + ' | ' + ' | '.join(f'{x[3]:.4f}' for x in t) + ' | ' + ' | '.join(f'{x[4]:.1f}' for x in t) + ' |')
    md += ['', 'LOOK is a painted picture: its dark patches hold reflections of the dark hall beside wear; the worn places are the dark patches with a hard edge (see the head).']
    print('\n'.join(md))
    if out:
        open(out, 'w').write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main()

"""The painted bands of the pillars (base chevrons; top band and bell): hue, saturation and lightness, LOOK against stills.

  python3 pipeline/blender/gallery/architecture/measure_bands.py <before still> [<now still>] [--out bands_table.md]

LOOK's pillars stand taller in its picture than the layout's (its capitals leave the frame at the near pillars), so a
band is not found by its height in the layout. For pillars left 2, right 2, left 3 and right 3 the strip of the face to
the camera (0.70 m of the width, y -3.40 to +2.00, cut at the picture's edge) is taken through the layout's camera, from
LOOK and from the still alike; no line is drawn on any picture. In it a row of pixels is a band's row when over 0.12 of
it is green or blue paint (hue 65 to 290 degrees, saturation over 0.25, lightness over 8): gold and red alone do not
part a band from the lit shaft. Band rows in the lower half of the strip are the base, those in the upper half the top.
Over a band's rows: L = mean CIE lightness (0 to 100), spread = its standard deviation, S = mean HSV saturation, the
shares of gold (hue 25 to 65), red (330 to 25), green (65 to 170) and blue (170 to 290) among the coloured pixels, and
L of the green and blue pixels alone. Means over the four pillars. Kings, flames and cobwebs before a band are in it.
"""
import os, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure_patches_lib as M
import measure_dents as D

ZONES = ('base (band rows in the lower half)', 'top (band rows in the upper half)')


def stats(path):
    im = cv2.imread(path); h, w = im.shape[:2]
    if w != D.WIDE:
        im = cv2.resize(im, (D.WIDE, int(round(h * D.WIDE / w))), interpolation=cv2.INTER_AREA); h, w = im.shape[:2]
    acc = {z: [] for z in ZONES}
    for name, side, z in D.PILLARS:
        xa, xb = sorted((side * 4.32, side * 3.62)); zf = z + 0.42
        (u0, v0), (u1, v1) = M.project((xa, 2.0, zf), w / h), M.project((xb, -3.4, zf), w / h)
        c = im[max(int(v0 * h), 0):min(int(v1 * h), h), int(u0 * w):int(u1 * w)]
        f = c.astype(np.float32) / 255
        lab = cv2.cvtColor(f, cv2.COLOR_BGR2Lab); hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
        L = lab[..., 0]; S = hsv[..., 1]; H = hsv[..., 0]
        k = (S > 0.25) & (L > 8)
        gb = k & (H >= 65) & (H < 290)
        rows = gb.mean(axis=1) > 0.12; half = np.arange(c.shape[0]) > c.shape[0] / 2
        for zn, sel in ((ZONES[0], rows & half), (ZONES[1], rows & ~half)):
            if sel.sum() < 4: continue
            Ls, Ss, Hs, ks, g = L[sel], S[sel], H[sel], k[sel], gb[sel]; n = max(int(ks.sum()), 1)
            acc[zn].append([float(Ls.mean()), float(Ls.std()), float(Ss.mean()),
                            float((ks & (Hs >= 25) & (Hs < 65)).sum()) / n, float((ks & ((Hs >= 330) | (Hs < 25))).sum()) / n,
                            float((ks & (Hs >= 65) & (Hs < 170)).sum()) / n, float((ks & (Hs >= 170) & (Hs < 290)).sum()) / n,
                            float(Ls[g].mean()), float(sel.sum())])
    return {zn: (np.mean(np.array(v), axis=0) if v else np.full(9, np.nan)) for zn, v in acc.items()}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    if out in args: args.remove(out)
    cols = [('LOOK', M.look_path())] + [(('before' if i == 0 and len(args) > 1 else 'now'), p) for i, p in enumerate(args)]
    st = [(nm, stats(p)) for nm, p in cols]
    md = ['# The pillars\' painted bands: hue, saturation and lightness, ' + ' / '.join(nm for nm, _ in cols), '',
          'Made by `measure_bands.py`; see its head. ' + '; '.join(f'{nm}: `{os.path.relpath(p, M.REPO)}`' for nm, p in cols) + '.', '',
          '| band | picture | rows | L (0..100) | spread of L | S | gold | red | green | blue | L of green and blue |', '|---|---|---|---|---|---|---|---|---|---|---|']
    for zn in ZONES:
        for nm, s in st:
            v = s[zn]
            md.append(f'| {zn} | {nm} | {v[8]:.0f} | {v[0]:.1f} | {v[1]:.1f} | {v[2]:.2f} | {v[3]:.2f} | {v[4]:.2f} | {v[5]:.2f} | {v[6]:.2f} | {v[7]:.1f} |')
    print('\n'.join(md))
    if out:
        open(out, 'w').write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main()

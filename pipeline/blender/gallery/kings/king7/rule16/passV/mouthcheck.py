"""pass V: the mouth's line by code from a clay tag's mesh (no picture). Along the mouth (height 0.822 to 0.836 H) at steps beside
the mid line: how deep the line lies behind the lips over and under it (front-most depth of the lips minus the deepest depth
between them, thousandths of H). A line that runs out toward its ends falls smoothly to nothing. usage: mouthcheck.py <tag> [...]"""
import sys, numpy as np
H = 3.5
for tag in sys.argv[1:]:
    d = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = d['v'].astype(float)
    z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
    hm = (zf > 0.80) & (zf < 0.915); med = np.median(v[hm, 1]); m2 = hm & (np.abs(v[:, 1] - med) < 0.08 * H); cy = 0.5 * (np.percentile(v[m2, 1], 0.2) + np.percentile(v[m2, 1], 99.8))
    lat = (v[:, 1] - cy) / H
    row = (np.abs(zf - 0.8475) < 0.012) & (np.abs(lat) < 0.004); tip = v[row, 0].min(); dep = (v[:, 0] - tip) / H
    out = []
    for l in np.arange(0.002, 0.034, 0.004):
        m = (np.abs(lat - l) < 0.002) & (zf > 0.820) & (zf < 0.838) & (dep < 0.06)
        if m.sum() < 6: out.append('  - '); continue
        zz, dd = zf[m], dep[m]; k = np.argmax(dd); up = dd[zz > zz[k] + 0.002]; dn = dd[zz < zz[k] - 0.002]
        out.append('%4.1f' % ((dd[k] - 0.5 * ((up.min() if len(up) else dd[k]) + (dn.min() if len(dn) else dd[k]))) * 1000))
    print(f'{tag}: mouth line behind the lips (1/1000 H) at 0.002..0.030 beside: ' + ' '.join(out))

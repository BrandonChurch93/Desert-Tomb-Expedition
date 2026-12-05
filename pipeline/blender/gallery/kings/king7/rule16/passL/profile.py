# pass L: the face's mid-line profile by code: the foremost point of the skin within 0.004 H of the mid line, per row; depth before the
# brow's root (share of H; + = forward). No picture.
import sys, numpy as np
H = 3.5
for p in sys.argv[1:]:
    v = np.load(p)['v'].astype(float); z = (v[:, 2] + 2.8) / H; lat = np.abs(v[:, 1] - 75.4) / H
    k = (lat < 0.004) & (z > 0.795) & (z < 0.912)
    rows = np.arange(0.800, 0.910, 0.004)
    d = []
    for r in rows:
        kk = k & (np.abs(z - r) < 0.002)
        d.append(-v[kk, 0].min() if kk.any() else np.nan)
    d = np.array(d); ref = d[np.argmin(np.abs(rows - 0.892))]
    print(p.split('/')[-1])
    print('  row  ' + ' '.join('%.3f' % r for r in rows))
    print('  fwd  ' + ' '.join('%+.3f' % (x - ref) / 1 if False else '%+.4f' % ((x - ref) / H) for x in d))

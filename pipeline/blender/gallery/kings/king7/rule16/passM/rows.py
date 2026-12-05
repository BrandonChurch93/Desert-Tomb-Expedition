# pass M: whole outline's width per row from the mesh's triangles cut by a level plane (clay npz: z up, soles -2.8, H 3.5 m,
# lateral y, mid 75.4), as shares of the height. Optional box: K7R_X0/K7R_X1 keep only cut points in that depth range (metres).
import sys, os, numpy as np
d = np.load(sys.argv[1]); v = d['v']; f = d['f']; H = 3.5
zz = (v[:, 2] + 2.8) / H
def cut(r):
    a = zz[f]; lo = a.min(1); hi = a.max(1); t = f[(lo <= r) & (hi >= r)]
    ys = []; xs = []
    for i, j in ((0, 1), (1, 2), (2, 0)):
        za, zb = zz[t[:, i]], zz[t[:, j]]; m = (za - r) * (zb - r) <= 0; m &= za != zb
        k = (r - za[m]) / (zb[m] - za[m]); p = v[t[m, i]] + k[:, None] * (v[t[m, j]] - v[t[m, i]])
        ys.append(p[:, 1]); xs.append(p[:, 0])
    return np.concatenate(xs), np.concatenate(ys)
if __name__ == '__main__':
    rows = [float(a) for a in sys.argv[2:]]
    print('top %.4f' % zz.max())
    for r in rows:
        x, y = cut(r)
        print('%.3f  width %.4f  left %.4f right %.4f' % (r, (y.max() - y.min()) / H, (75.4 - y.min()) / H, (y.max() - 75.4) / H))

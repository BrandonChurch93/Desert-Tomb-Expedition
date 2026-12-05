"""pass L: the face's breadth by rows (ears left out: lateral under 0.054 H), shares of H. usage: facew.py <verts.npz> ..."""
import sys, numpy as np
rows = [0.900, 0.890, 0.880, 0.872, 0.864, 0.856, 0.848, 0.840, 0.832, 0.824, 0.818, 0.812, 0.808]
print('row      ' + ' '.join('%.3f' % r for r in rows))
for a in sys.argv[1:]:
    v = np.load(a)['v']; H = 3.5; cy = np.median(v[v[:, 2] < -2.0][:, 1]); out = []
    for r in rows:
        k = (np.abs((v[:, 2] + 2.8) / H - r) < 0.003) & (np.abs(v[:, 1] - cy) / H < 0.054)
        out.append((v[k, 1].max() - v[k, 1].min()) / H)
    print('%-9s' % a.split('/')[-1][:8] + ' '.join('%.3f' % x for x in out))

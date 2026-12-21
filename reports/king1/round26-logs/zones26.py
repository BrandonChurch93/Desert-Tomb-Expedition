import sys, numpy as np
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import glbio
from scipy import sparse
from scipy.sparse import csgraph
R = '/home/user/workspace/dte/'
j, prims = glbio.load(R + 'public/assets/gallery/bay1/king_left1.glb'); print('prims', len(prims), [ (len(p['POSITION']), len(p['I'])) for p in prims])
d = prims[0]; P, I = d['POSITION'].astype(np.float64), d['I']; CZ = -75.4
# weld by position for components
key = np.round(P / 1e-4).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel(); nw = wid.max() + 1
WI = wid[I]
lab = csgraph.connected_components(sparse.coo_matrix((np.ones(len(I) * 3), (np.concatenate([WI[:, 0], WI[:, 1], WI[:, 2]]), np.concatenate([WI[:, 1], WI[:, 2], WI[:, 0]]))), shape=(nw, nw)), directed=False)[1]
vl = lab[wid]
a = np.abs(P[:, 2] - CZ)
head = (P[:, 1] > -0.30) & (P[:, 1] < 0.6) & (a < 0.3)
ls, cnt = np.unique(vl[head], return_counts=True)
for l, c in sorted(zip(ls, cnt), key=lambda t: -t[1])[:14]:
    m = vl == l; print('comp', l, 'verts in head', c, 'of', m.sum(), 'y %.3f..%.3f x %.3f..%.3f a max %.3f' % (P[m, 1].min(), P[m, 1].max(), P[m, 0].min(), P[m, 0].max(), a[m].max()))
nose = np.argmax(np.where((a < 0.01) & (P[:, 1] > -0.06) & (P[:, 1] < -0.02), P[:, 0], -99)); print('nose tip', P[nose], 'comp', vl[nose])
skin = vl == vl[nose]
for nm, (y0, y1, a0, a1) in {'temple': (0.03, 0.14, 0.08, 0.16), 'bridge': (0.0, 0.11, 0, 0.025), 'lips': (-0.135, -0.095, 0, 0.05), 'chin': (-0.23, -0.14, 0, 0.06), 'forehead top': (0.10, 0.22, 0, 0.05), 'side y0.1': (0.08, 0.12, 0.0, 0.3)}.items():
    m = skin & (P[:, 1] > y0) & (P[:, 1] < y1) & (a >= a0) & (a < a1) & (P[:, 0] > -3.80)
    if m.sum(): print(nm, m.sum(), 'x p5 %.3f p50 %.3f p95 %.3f max %.3f; a max %.3f y max %.3f' % (*np.percentile(P[m, 0], [5, 50, 95]), P[m, 0].max(), a[m].max(), P[m, 1].max()))
m = skin & (a < 0.02) & (P[:, 0] > -3.75)
for y in np.arange(-0.30, 0.24, 0.02):
    mm = m & (np.abs(P[:, 1] - y) < 0.01); 
    if mm.sum(): print('mid y %.2f front x %.3f' % (y, P[mm, 0].max()), end='; ')
print()
for y in (0.06, 0.10, 0.14):
    for aa in np.arange(0.0, 0.22, 0.02):
        mm = skin & (np.abs(P[:, 1] - y) < 0.012) & (np.abs(a - aa) < 0.01) & (P[:, 0] > -3.85)
        if mm.sum(): print('y %.2f a %.2f x %.3f' % (y, aa, P[mm, 0].max()), end='; ')
    print()

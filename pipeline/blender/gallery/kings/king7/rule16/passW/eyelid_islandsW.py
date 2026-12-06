"""pass W (diagnostic only, by code): which connected piece of the shaped mesh each open rim near the eyes belongs to (pieces by
shared vertices), and which piece each face named by eyelidW.py lies in. usage: eyelid_islandsW.py <take> <eyelid json>"""
import sys, json, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
tag = sys.argv[1]; H = 3.5
a = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = a['v'].astype(float); f = a['f']; n = len(v)
r = np.concatenate([f[:, 0], f[:, 1]]); c = np.concatenate([f[:, 1], f[:, 2]])
nc, lab = connected_components(coo_matrix((np.ones(len(r)), (r, c)), shape=(n, n)), directed=False)
used = np.zeros(n, bool); used[f.ravel()] = True
z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
sizes = np.bincount(lab[used], minlength=nc); fl = lab[f[:, 0]]; fcount = np.bincount(fl, minlength=nc)
print(f'{tag}: vertices {n}, triangles {len(f)}, connected pieces (with faces) {int((fcount > 0).sum())}')
def piece(k):
    vs = np.where(lab == k)[0]
    return f'piece of {sizes[k]} vertices, {fcount[k]} triangles, vertex numbers {vs.min()} to {vs.max()}, height {zf[vs].min():.4f} to {zf[vs].max():.4f} H, side to side {(v[vs, 1].max() - v[vs, 1].min()) * 1000:.0f} mm'
ed = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1); key = ed[:, 0].astype(np.int64) * 1000003 + ed[:, 1]
uq, cnt = np.unique(key, return_counts=True); oe = uq[cnt == 1]; rv = np.unique(np.concatenate([oe // 1000003, oe % 1000003]))
rv = rv[(zf[rv] > 0.862) & (zf[rv] < 0.905)]
for k in np.unique(lab[rv]):
    q = rv[lab[rv] == k]
    if len(q) > 20: print(f'   open-rim vertices at eye height: {len(q)} in a {piece(k)}')
js = json.load(open(sys.argv[2])); seen = {}
for eye, E in js['eyes'].items():
    for third in ('inner', 'middle', 'outer'):
        for q in E[third]['back_faces']:
            seen.setdefault(int(lab[q['verts'][0]]), [0, 0]); seen[int(lab[q['verts'][0]])][0] += 1; seen[int(lab[q['verts'][0]])][1] += q['samples']
for k, (nf, ns) in seen.items(): print(f'   back-showing faces named: {nf} (samples {ns}) in a {piece(k)}')

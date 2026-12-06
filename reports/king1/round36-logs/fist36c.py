"""fist36c.py: round 36, read-only, by code (one json). The installed source model's primitive 0 by pieces (welded position): which pieces lie at the two hand sets, how near each
piece passes to a hand set's middle, and how the hand sets' edge (the wrist cut) lies: how many second-UV islands the edge cuts through, and the edge's distance from the set's middle."""
import sys, json, numpy as np
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True; sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
R = '/home/user/workspace/dte/'; S = '/dev/shm/k1r36/'; r3 = lambda x: round(float(x), 3); out = {}
j, pr = load_glb(S + 'king_left1.glb'); d = pr[0]; P = d['POSITION'].astype(float); U1 = d['TEXCOORD_1'].astype(float); I = d['I']; z = np.load(S + 'comp0.npz'); lw, l1 = z['lw'], z['l1']
g = np.load(R + 'out/work/king1/build/geom.npz'); ex = g['ex_src']; key = lambda a: np.round(a * 1e7).astype(np.int64) @ np.array([1, 20000003]); k0 = key(U1); sets = {nm: np.isin(k0, key(ex[ex[:, 0] == e][:, 1:3])) for nm, e in (('far hand', 26), ('near hand', 24), ('disc part 22', 22), ('disc part 20', 20))}
cnt = np.bincount(lw); pieces = {}
for c in np.argsort(-cnt):
    m = lw == c; o = {'vertices': int(cnt[c]), 'box min max': [[r3(v) for v in P[m].min(0)], [r3(v) for v in P[m].max(0)]]}
    for nm in ('far hand', 'near hand'):
        cen = P[sets[nm]].mean(0); o['nearest point to the ' + nm + ' set\'s middle, m'] = r3(np.linalg.norm(P[m] - cen, axis=1).min())
    for nm, sm in sets.items():
        if (sm & m).any(): o['holds of the ' + nm + ' set'] = int((sm & m).sum())
    pieces[int(c)] = o
out['primitive 0, pieces by welded position (largest first)'] = pieces
for nm in ('far hand', 'near hand'):
    sm = sets[nm]; tc = sm[I]; rim = tc.any(1) & ~tc.all(1); inn = tc.all(1); cen = P[sm].mean(0); rv = np.unique(I[rim]); u, c = np.unique(l1[sm], return_counts=True); tot = np.bincount(l1)[u]
    # welded: the set's vertices by position, and the rim's
    dr = np.linalg.norm(P[rv] - cen, axis=1); dh = np.linalg.norm(P[sm] - cen, axis=1)
    out[nm] = {'triangles wholly inside': int(inn.sum()), 'rim triangles': int(rim.sum()), 'second-UV islands touched': int(len(u)), 'wholly inside': int((c == tot).sum()), 'cut through by the edge': int((c != tot).sum()), 'vertices in the cut islands, inside / all': [int(c[c != tot].sum()), int(tot[c != tot].sum())],
               'rim vertices\' distance from the set\'s middle, m, min q50 max': [r3(dr.min()), r3(np.median(dr)), r3(dr.max())], 'set vertices\' distance from its middle, q50 q90 max': [r3(np.median(dh)), r3(np.percentile(dh, 90)), r3(dh.max())],
               'the two sets\' nearest approach, m': r3(cKDTree(P[sets['far hand']]).query(P[sets['near hand']])[0].min())}
json.dump(out, open(R + 'out/work/king1/r36_pieces.json', 'w'), indent=1); print(json.dumps(out, indent=0))

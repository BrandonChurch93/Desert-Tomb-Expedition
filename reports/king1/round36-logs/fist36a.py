"""fist36a.py: round 36, read-only, by code (prints only). The installed source model (Git blob 9acc3a6a, read from git into /dev/shm) : what it names, how its primitives lie,
how its surface hangs together (by welded position, by first UV, by second UV), and where my pipeline's two old-hand sets (geom.npz ex_src, parts 26 and 24) fall in it."""
import sys, json, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True; sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
R = '/home/user/workspace/dte/'; S = '/dev/shm/k1r36/'; r3 = lambda x: round(float(x), 3)
j, pr = load_glb(S + 'king_left1.glb'); print('keys', list(pr[0].keys()))
def comps(keys, I):
    _, inv = np.unique(np.round(keys, 6), axis=0, return_inverse=True); inv = inv.ravel(); n = inv.max() + 1; e = np.concatenate([inv[I[:, [0, 1]]], inv[I[:, [1, 2]]], inv[I[:, [2, 0]]]])
    nc, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False); return nc, lab[inv]
for k, d in enumerate(pr):
    P = d['POSITION'].astype(float); I = d['I']; U0 = d['TEXCOORD_0'].astype(float); U1 = d['TEXCOORD_1'].astype(float)
    nw, lw = comps(P, I); n0, l0 = comps(np.concatenate([P, U0], 1), I); n1, l1 = comps(np.concatenate([P, U1], 1), I)
    print('prim', k, 'verts', len(P), 'tris', len(I), 'box', [r3(v) for v in P.min(0)], [r3(v) for v in P.max(0)], 'uv0 box', [r3(v) for v in U0.min(0)], [r3(v) for v in U0.max(0)], 'uv1 box', [r3(v) for v in U1.min(0)], [r3(v) for v in U1.max(0)], 'pieces by position', nw, 'first-UV islands', n0, 'second-UV islands', n1)
    if k == 0:
        np.savez('/dev/shm/k1r36/comp0.npz', lw=lw, l0=l0, l1=l1)
        for nm, lab in (('position', lw), ('uv0', l0), ('uv1', l1)):
            c = np.bincount(lab); o = np.argsort(-c)[:12]; print('  ', nm, 'largest:', [(int(i), int(c[i])) for i in o])
g = np.load(R + 'out/work/king1/build/geom.npz'); ex = g['ex_src']; d = pr[0]; P = d['POSITION'].astype(float); U1 = d['TEXCOORD_1'].astype(float); z = np.load('/dev/shm/k1r36/comp0.npz'); tree = cKDTree(U1)
allU = np.concatenate([x['TEXCOORD_1'].astype(float) for x in pr]); treeA = cKDTree(allU); offs = np.cumsum([0] + [len(x['POSITION']) for x in pr])
print('ex_src parts', np.unique(ex[:, 0], return_counts=True))
for e in np.unique(ex[:, 0]):
    s = ex[ex[:, 0] == e]; dd, vi = treeA.query(s[:, 1:3]); pk = np.searchsorted(offs, vi, side='right') - 1; print('part', int(e), 'rows', len(s), 'worst second-UV distance to a vertex of the installed model', float(dd.max()), 'in primitives', dict(zip(*[x.tolist() for x in np.unique(pk, return_counts=True)])))
    if e in (24, 26):
        dd, vi = tree.query(s[:, 1:3]); vi = np.unique(vi); p = P[vi]; print('   box', [r3(v) for v in p.min(0)], [r3(v) for v in p.max(0)], 'centre', [r3(v) for v in p.mean(0)])
        for nm in ('lw', 'l0', 'l1'):
            lab = z[nm]; u, c = np.unique(lab[vi], return_counts=True); tot = np.bincount(lab)[u]; print('   ', nm, 'pieces touched', len(u), 'whole pieces', int((c == tot).sum()), 'holding', int(c[c == tot].sum()), 'of', len(vi), '; partly taken:', [(int(a), int(b), int(t)) for a, b, t in zip(u, c, tot) if b != t][:8])

"""pass W (diagnostic only, by code): the open rims (edges that belong to one face only) near the eyes of a take: how many closed
or open chains, where they lie, how long, and how far the take moved them from U18. usage: eyelid_rimW.py <take>"""
import sys, numpy as np
tag = sys.argv[1]; H = 3.5
a = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = a['v'].astype(float); f = a['f']; vu = np.load('out/work/king7_J/U18_verts.npz')['v'].astype(float)
z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
hm = (zf > 0.80) & (zf < 0.915); med = np.median(v[hm, 1]); m2 = hm & (np.abs(v[:, 1] - med) < 0.08 * H); cy = 0.5 * (np.percentile(v[m2, 1], 0.2) + np.percentile(v[m2, 1], 99.8))
lat = (v[:, 1] - cy) / H; row = (np.abs(zf - 0.8475) < 0.012) & (np.abs(lat) < 0.004); tip = v[row, 0].min(); dep = (v[:, 0] - tip) / H
ed = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1); key = ed[:, 0].astype(np.int64) * 1000003 + ed[:, 1]
uq, cnt = np.unique(key, return_counts=True); oe = uq[cnt == 1]; e = np.stack([oe // 1000003, oe % 1000003], 1)
near = lambda i: (zf[i] > 0.862) & (zf[i] < 0.905) & (np.abs(lat[i]) < 0.045) & (dep[i] < 0.06)
e = e[near(e[:, 0]) & near(e[:, 1])]
par = {}
def find(x):
    while par.setdefault(x, x) != x: par[x] = par[par[x]]; x = par[x]
    return x
for p, q in e.tolist(): par[find(p)] = find(q)
grp = {}
for p, q in e.tolist(): grp.setdefault(find(p), []).append((p, q))
mv = np.linalg.norm(v - vu, axis=1) * 1000.0
print(f'{tag}: open-rim edges near the eyes {len(e)} in {len(grp)} chains')
for g in sorted(grp.values(), key=lambda g: (np.sign(lat[g[0][0]]), -len(g))):
    vs = np.unique(np.array(g)); L = sum(np.linalg.norm(v[p] - v[q]) for p, q in g) * 1000.0
    deg = np.bincount(np.array(g).ravel())[vs]; closed = bool((deg == 2).all())
    print(f"   {'plus' if lat[vs].mean() > 0 else 'minus'} y: {len(g):3d} edges, {len(vs):3d} vertices, {'closed loop' if closed else 'open chain'}, length {L:6.1f} mm | beside {np.abs(lat[vs]).min():.4f} to {np.abs(lat[vs]).max():.4f} H | height {zf[vs].min():.4f} to {zf[vs].max():.4f} H | depth {dep[vs].min():.4f} to {dep[vs].max():.4f} H | moved from U18 {mv[vs].min():.1f} to {mv[vs].max():.1f} mm (median {np.median(mv[vs]):.1f}) | vertex numbers {vs.min()} to {vs.max()}")

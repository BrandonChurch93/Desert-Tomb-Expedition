"""pass R, point 1 (bladeclear.py): are the blades clear of the head and the shoulders? From the clay step's vertices (world space):
the mesh's separate pieces are found by its faces; the two blade pieces are the slender pieces that reach highest beside the head;
for each, the nearest distance from its vertices above the guard to the body's skin (the largest piece) is printed, and the height
at which it lies. usage: bladeclear.py <tag>_verts.npz"""
import sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
d = np.load(sys.argv[1]); v, f = d['v'].astype(float), d['f']
ext = v.max(0) - v.min(0); up = int(np.argmax(ext)); H = ext[up]; z = (v[:, up] - v[:, up].min()) / H
n = len(v); e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]]])
nc, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False)
sizes = np.bincount(lab); body = int(np.argmax(sizes))
print(f'up axis {up}, H {H:.3f} m, pieces {nc}, body piece {sizes[body]} vertices')
cands = []
for c in range(nc):
    if sizes[c] < 40 or sizes[c] > 400: continue
    zz = z[lab == c]
    if 0.74 < zz.max() < 0.86 and zz.min() > 0.55 and (zz.max() - zz.min()) > 0.08:
        cands.append(c)
isblade = np.isin(lab, cands)
rest = (~isblade) & (z > 0.70)   # everything that is not a blade, over 0.70 H: shoulders, collar, neck, head, cap
tree = cKDTree(v[rest]); zr = z[rest]
groups = {}
for c in cands: groups.setdefault(round(float(z[lab == c].max()), 3), []).append(c)
print(f'blade pieces {len(cands)} in {len(groups)} blades; the rest over 0.70 H: {int(rest.sum())} vertices')
for top, cs in sorted(groups.items()):
    m = np.isin(lab, cs); pts = v[m]; zz = z[m]
    side = 'low side of the across axis' if pts[:, [a for a in range(3) if a != up][0]].mean() < v[:, [a for a in range(3) if a != up][0]].mean() else 'high side of the across axis'
    for name, lo, hi in (('beside the shoulder and the collar (0.70 to 0.76 H)', 0.70, 0.76), ('beside the neck and the head (over 0.76 H)', 0.76, 9.0)):
        sel = (zz > lo) & (zz <= hi)
        if not sel.any(): continue
        dist, idx = tree.query(pts[sel]); k = int(np.argmin(dist))
        print(f'  blade with its tip at {top:.3f} H ({side}): {name}: nearest to the figure {dist[k] * 1000:.1f} mm (at {zz[sel][k]:.3f} H on the blade, {zr[idx[k]]:.3f} H on the figure)')

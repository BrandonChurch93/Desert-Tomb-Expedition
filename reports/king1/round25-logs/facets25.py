"""facets25.py [trial modes]: round 25, do the gold's marks lie on the mesh's own triangle edges? By numbers only: nothing is drawn on a picture and no picture is written.
The shipped mesh's front-facing head triangles are laid into the head still through its own camera record; an in-memory mask (never saved) gives each pixel's distance to the nearest triangle edge.
Per region (world boxes as in marks25.py) and state: mean edge strength (L* step per pixel) on pixels within 1.5 px of a triangle edge and on pixels over 4 px from any;
and 'hard on edges' = the share of hard pixels (over 6 L* per pixel) that lie within 2 px of a triangle edge, against the share of the region's area that does (area)."""
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.path.insert(0, '.')
import glbio
from cause25 import lstar, box, edges, S
REG = {'between the brows': [(0.060, 0.110, -0.022, 0.022, 1)], 'along the nose': [(-0.050, 0.085, -0.030, 0.030, 1)], 'under the mouth': [(-0.180, -0.128, -0.055, 0.055, 1)],
       'forehead': [(0.110, 0.150, -0.085, 0.085, 1)], 'lips': [(-0.128, -0.095, -0.062, 0.062, 1)], 'cheek to jaw': [(-0.21, -0.04, 0.05, 0.13, 1), (-0.21, -0.04, 0.05, 0.13, -1)]}
j, prims = glbio.load('/home/user/workspace/dte/public/assets/gallery/bay1/king_left1.glb'); d = prims[0]
P, I = d['POSITION'].astype(np.float64), d['I']
c = json.load(open(S + 'k1_r25c_head.json'))['camera']; p = np.array(c['pos']); f = 765 / np.tan(np.radians(c['vfovDeg'] / 2))
dep = p[0] - P[:, 0]; col = 1360 - (P[:, 2] - p[2]) / dep * f; row = 765 - (P[:, 1] - p[1]) / dep * f      # the camera looks along -x: the picture's right is -z
fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); cen = P[I].mean(1)
vis = ((fn * (p[None] - cen)).sum(1) > 0) & (cen[:, 1] > -0.26) & (cen[:, 1] < 0.20) & (np.abs(cen[:, 2] + 75.4) < 0.20) & (cen[:, 0] > -3.80)
m = Image.new('L', (2720, 1530), 0); dr = ImageDraw.Draw(m)                 # in memory only: a mask for the distance, never saved, never looked at
for t in I[vis]:
    q = [(float(col[k]), float(row[k])) for k in t]; dr.line(q + [q[0]], fill=255, width=1)
dist = ndimage.distance_transform_edt(np.asarray(m) == 0)
ST = [('clay', 'k1_r25c_clay_head'), ('gold unchanged', 'k1_r25c_head')] + [(k, 'k1_r25y_%s_head' % k) for k in sys.argv[1:]]
E = {n: edges(lstar(fl)) for n, fl in ST}
out = {'triangles_laid_in': int(vis.sum())}
print('front-facing head triangles laid in: %d' % vis.sum())
for rn, bs in REG.items():
    B = [box('k1_r25c_head', *r) for r in bs]; g = lambda A: np.concatenate([A[b[0]:b[1], b[2]:b[3]].ravel() for b in B])
    dd = g(dist); near, far, n2 = dd <= 1.5, dd > 4, dd <= 2; out[rn] = {'area_within_2px_pct': round(float(n2.mean() * 100), 1)}
    print('%s: %.1f%% of the area lies within 2 px of a triangle edge' % (rn, n2.mean() * 100)); print('  %-16s %12s %12s %8s %16s' % ('state', 'edge near', 'edge far', 'near/far', 'hard on edges %'))
    for n in E:
        e = g(E[n]); h = e > 6; v = dict(near=round(float(e[near].mean()), 2), far=round(float(e[far].mean()), 2) if far.any() else None, hard_on_edges_pct=round(float(n2[h].mean() * 100), 1) if h.sum() > 20 else None, hard_pixels=int(h.sum()))
        out[rn][n] = v; print('  %-16s %12.2f %12s %8s %16s' % (n, v['near'], v['far'], '%.2f' % (v['near'] / v['far']) if v['far'] else '', v['hard_on_edges_pct'] if v['hard_on_edges_pct'] is not None else 'under 20 px'))
json.dump(out, open('r24/facets25.json', 'w'), indent=1)

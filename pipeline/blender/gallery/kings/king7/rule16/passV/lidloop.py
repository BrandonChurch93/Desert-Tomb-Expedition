"""pass V: where the base's lid edges (the fold where the surface turns under into the eye's pocket) lie against the carved outline.
From a clay tag's mesh, by code (no picture): edges near the eye shared by one face turned to the front and one turned away.
Prints, per eighth of the outline's breadth, the height (share of H) of the upper and lower fold and its r in the outline's measure.
usage: lidloop.py <tag> [EA EB EL EZ]"""
import sys, numpy as np
H = 3.5; tag = sys.argv[1]; EA, EB, EL, EZ = [float(x) for x in (sys.argv[2:6] if len(sys.argv) > 5 else (0.0128, 0.0052, 0.0215, 0.8755))]
d = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = d['v'].astype(float); f = d['f']
z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
hm = (zf > 0.80) & (zf < 0.915); med = np.median(v[hm, 1]); m2 = hm & (np.abs(v[:, 1] - med) < 0.08 * H); cy = 0.5 * (np.percentile(v[m2, 1], 0.2) + np.percentile(v[m2, 1], 99.8))
lat = (v[:, 1] - cy) / H
row = (np.abs(zf - 0.8475) < 0.012) & (np.abs(lat) < 0.004); tip = v[row, 0].min(); dep = (v[:, 0] - tip) / H
a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; n = np.cross(b - a, c - a)
cz = zf[f].mean(1); cl = lat[f].mean(1); cd = dep[f].mean(1)
m = (cz > 0.862) & (cz < 0.890) & (cl > 0.004) & (cl < 0.042) & (cd < 0.05)
fi = np.where(m)[0]; back = n[fi, 0] > 0
ed = {}
for k, i in enumerate(fi):
    t = f[i]
    for p, q in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
        ed.setdefault((min(p, q), max(p, q)), []).append(back[k])
fold = [e for e, s in ed.items() if len(s) == 2 and s[0] != s[1]]
P = np.array([[0.5 * (lat[p] + lat[q]), 0.5 * (zf[p] + zf[q]), 0.5 * (dep[p] + dep[q])] for p, q in fold])
print(tag, 'fold edges', len(P))
u = (P[:, 0] - EL) / EA; r = np.abs(P[:, 1] - EZ) / EB + u * u
for lo in np.arange(-1.25, 1.25, 0.25):
    s = (u >= lo) & (u < lo + 0.25)
    up = s & (P[:, 1] > EZ); dn = s & (P[:, 1] <= EZ)
    def g(q):
        return 'z %.4f..%.4f r %.2f..%.2f n %d' % (P[q, 1].min(), P[q, 1].max(), r[q].min(), r[q].max(), q.sum()) if q.any() else '-'
    print('  u %+.2f..%+.2f  upper: %-42s lower: %s' % (lo, lo + 0.25, g(up), g(dn)))

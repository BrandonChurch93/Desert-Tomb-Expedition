"""pass U: the head by code from a clay tag's mesh (world metres; front is -x, across y, up z). No picture is made.
(1) how far the face's planes face the front (the triangles' own normals, by area): face, cheeks, orbits, lower face;
(2) the mid line's profile: depth behind the nose's tip row by row, front and back of the head, and the head's depth;
(3) the jaw's lower edge: at set distances beside the mid line, the height where the face's front ends over the neck.
usage: headU.py <tag> [tag2 ...]"""
import sys, numpy as np
H = 3.5
def load(tag):
    d = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = d['v'].astype(float); f = d['f']
    z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
    hm = (zf > 0.80) & (zf < 0.915); cy = 0.5 * (np.percentile(v[hm & (np.abs(v[:, 1] - np.median(v[hm, 1])) < 0.08 * H), 1], 0.2) + np.percentile(v[hm & (np.abs(v[:, 1] - np.median(v[hm, 1])) < 0.08 * H), 1], 99.8))
    return v, f, z0, zf, cy
for tag in sys.argv[1:]:
    v, f, z0, zf, cy = load(tag)
    lat = np.abs(v[:, 1] - cy) / H
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; n = np.cross(b - a, c - a); ar = 0.5 * np.linalg.norm(n, axis=1); n = n / np.maximum(2 * ar[:, None], 1e-12)
    cz = (zf[f]).mean(1); cl = lat[f].mean(1); fwd = -n[:, 0]
    row = (np.abs(zf - 0.8475) < 0.012) & (lat < 0.004); tip = v[row, 0].min()
    cdep = (v[f][:, :, 0].mean(1) - tip) / H
    print(f'{tag}: share of the surface (by area) whose normal turns less than half toward the front; median of the normal toward the front')
    for name, m in (('face 0.815-0.900, within 0.045', (cz > 0.815) & (cz < 0.900) & (cl < 0.045)), ('cheeks 0.840-0.872, 0.016-0.045', (cz > 0.840) & (cz < 0.872) & (cl > 0.016) & (cl < 0.045)),
                    ('orbits 0.874-0.890, 0.008-0.036', (cz > 0.874) & (cz < 0.890) & (cl > 0.008) & (cl < 0.036)), ('lower face 0.815-0.840, within 0.040', (cz > 0.815) & (cz < 0.840) & (cl < 0.040))):
        m = m & (fwd > -0.2) & (cdep < 0.085)
        w = ar[m]; o = np.argsort(fwd[m]); cs = np.cumsum(w[o]) / w.sum(); med = fwd[m][o][np.searchsorted(cs, 0.5)]
        print('  %-38s under 0.5: %5.1f %%   median %.2f   up-facing (normal z > 0.5): %4.1f %%   down-facing (< -0.3): %4.1f %%' % (name, 100 * w[fwd[m] < 0.5].sum() / w.sum(), med, 100 * w[n[m, 2] > 0.5].sum() / w.sum(), 100 * w[n[m, 2] < -0.3].sum() / w.sum()))
    print('  mid line: height | front behind the tip (1/1000 H) | back of the head behind the tip | depth front to back; beside: front at 0.016, 0.032 beside the mid line')
    for z in (0.945, 0.930, 0.915, 0.905, 0.895, 0.887, 0.881, 0.875, 0.868, 0.861, 0.855, 0.848, 0.843, 0.838, 0.834, 0.830, 0.826, 0.822, 0.818, 0.814, 0.810, 0.806, 0.802, 0.798, 0.794, 0.790, 0.786):
        m = (np.abs(zf - z) < 0.0025) & (lat < 0.005)
        if not m.any(): continue
        fr = (v[m, 0].min() - tip) / H * 1000; bk = (v[m, 0].max() - tip) / H * 1000
        s = []
        for o in (0.016, 0.032):
            mm = (np.abs(zf - z) < 0.0025) & (np.abs(lat - o) < 0.0025); s.append('%5.1f' % ((v[mm, 0].min() - tip) / H * 1000) if mm.any() else '  nan')
        mw = (np.abs(zf - z) < 0.0025) & (lat < 0.09) & ((v[:, 0] - tip) / H < 0.14)
        print('    %.3f | %6.1f | %6.1f | %5.1f | %s %s | half breadth %.3f' % (z, fr, bk, bk - fr, s[0], s[1], lat[mw].max()))
    print("  jaw's lower edge: beside the mid line | the lowest height where the front surface still stands within 0.012 H of the face's own depth two rows up")
    for o in (0.0, 0.008, 0.016, 0.024, 0.030, 0.036, 0.042):
        best = None
        ref = None
        for z in np.arange(0.850, 0.790, -0.002):
            mm = (np.abs(zf - z) < 0.0015) & (np.abs(lat - o) < 0.003) & ((v[:, 0] - tip) / H < 0.10)
            if not mm.any(): continue
            d = (v[mm, 0].min() - tip) / H
            if ref is None: ref = d; best = z; continue
            if d > ref + 0.012: break
            best = z; ref = min(ref + 0.004, max(ref, d)) if d > ref else d
        print('    %.3f: %.3f' % (o, best if best else float('nan')))

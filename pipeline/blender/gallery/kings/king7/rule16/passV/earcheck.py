"""pass V: the ear's plate by code from a clay tag's mesh (no picture), +y side. Vertices beyond 0.052 H beside the mid line between
0.835 and 0.905 H. The plate's own normal by SVD of those of the first tag (so all tags are measured along one axis).
Prints: thickness across the plate (5th to 95th percentile, mm) of the whole ear and of its outer rim (beyond 0.060 H beside);
the plate's breadth front to back and its height (mm, 1st to 99th); how far it stands out (H). usage: earcheck.py <tag> [...]"""
import sys, numpy as np
H = 3.5; n = None
for tag in sys.argv[1:]:
    d = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = d['v'].astype(float)
    z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
    hm = (zf > 0.80) & (zf < 0.915); med = np.median(v[hm, 1]); m2 = hm & (np.abs(v[:, 1] - med) < 0.08 * H); cy = 0.5 * (np.percentile(v[m2, 1], 0.2) + np.percentile(v[m2, 1], 99.8))
    lat = (v[:, 1] - cy) / H
    e = (lat > 0.052) & (zf > 0.835) & (zf < 0.905); P = v[e]
    if n is None:
        c = P - P.mean(0); n = np.linalg.svd(c, full_matrices=False)[2][2]; t = np.cross(n, [0, 0, 1.0]); t /= np.linalg.norm(t)
    q = lambda a, lo, hi: (np.percentile(a, hi) - np.percentile(a, lo)) * 1000
    rim = lat[e] > 0.060
    print(f'{tag}: ear vertices {e.sum()}, rim {rim.sum()} | thickness whole {q(P @ n, 5, 95):.1f} mm, rim {q(P[rim] @ n, 5, 95):.1f} mm | breadth front to back {q(P @ t, 1, 99):.1f} mm | height {q(P[:, 2], 1, 99):.1f} mm | stands out to {lat[e].max():.4f} H')

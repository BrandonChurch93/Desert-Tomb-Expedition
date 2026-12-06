"""pass V: which faces of the eye show their BACK to the front view (they stand dark in clay). By code from a clay tag's mesh, no
picture: the eye region (+y side) is sampled on a fine raster looking along the front axis; at each sample the front-most face
is found; counted are the samples whose front-most face is turned away from the front. Also the step of depth between
neighbouring samples (a cliff shows as a dark line). usage: eyevis.py <tag> [...]"""
import sys, numpy as np
H = 3.5
for tag in sys.argv[1:]:
    d = np.load(f'out/work/king7_J/{tag}_verts.npz'); v = d['v'].astype(float); f = d['f']
    z0 = v[:, 2].min(); zf = (v[:, 2] - z0) / H
    hm = (zf > 0.80) & (zf < 0.915); med = np.median(v[hm, 1]); m2 = hm & (np.abs(v[:, 1] - med) < 0.08 * H); cy = 0.5 * (np.percentile(v[m2, 1], 0.2) + np.percentile(v[m2, 1], 99.8))
    lat = (v[:, 1] - cy) / H
    row = (np.abs(zf - 0.8475) < 0.012) & (np.abs(lat) < 0.004); tip = v[row, 0].min(); dep = (v[:, 0] - tip) / H
    L0, L1, Z0, Z1, S = 0.004, 0.042, 0.862, 0.888, 0.00015
    nl, nz = int((L1 - L0) / S), int((Z1 - Z0) / S)
    cz = zf[f].mean(1); cl = lat[f].mean(1); cd = dep[f].mean(1)
    fi = np.where((cz > Z0 - 0.003) & (cz < Z1 + 0.003) & (cl > L0 - 0.003) & (cl < L1 + 0.003) & (cd < 0.06))[0]
    zb = np.full((nl, nz), 9.0); bk = np.zeros((nl, nz), bool)
    for i in fi:
        a, b, c = f[i]; P = np.array([[lat[a], zf[a], dep[a]], [lat[b], zf[b], dep[b]], [lat[c], zf[c], dep[c]]])
        nx = np.cross(v[b] - v[a], v[c] - v[a])[0]
        i0, i1 = max(0, int((P[:, 0].min() - L0) / S)), min(nl - 1, int((P[:, 0].max() - L0) / S) + 1)
        j0, j1 = max(0, int((P[:, 1].min() - Z0) / S)), min(nz - 1, int((P[:, 1].max() - Z0) / S) + 1)
        if i1 < i0 or j1 < j0: continue
        gx, gy = np.meshgrid(L0 + (np.arange(i0, i1 + 1) + 0.5) * S, Z0 + (np.arange(j0, j1 + 1) + 0.5) * S, indexing='ij')
        den = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (P[0, 1] - P[2, 1])
        if abs(den) < 1e-14: continue
        w0 = ((P[1, 1] - P[2, 1]) * (gx - P[2, 0]) + (P[2, 0] - P[1, 0]) * (gy - P[2, 1])) / den
        w1 = ((P[2, 1] - P[0, 1]) * (gx - P[2, 0]) + (P[0, 0] - P[2, 0]) * (gy - P[2, 1])) / den
        w2 = 1 - w0 - w1; ins = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        dd = w0 * P[0, 2] + w1 * P[1, 2] + w2 * P[2, 2]
        sub = zb[i0:i1 + 1, j0:j1 + 1]; sb = bk[i0:i1 + 1, j0:j1 + 1]; up = ins & (dd < sub)
        sub[up] = dd[up]; sb[up] = nx > 0
    ok = zb < 8
    print(f'{tag}: samples {ok.sum()}, showing a back {int((bk & ok).sum())} ({100.0 * (bk & ok).sum() / ok.sum():.2f} %)')
    if (bk & ok).any():
        ii, jj = np.where(bk & ok); hh, _, _ = np.histogram2d(L0 + ii * S, Z0 + jj * S, bins=[8, 7], range=[[0.005, 0.045], [0.862, 0.890]])
        print('  by (beside 0.005..0.045 in 8, down) x (height 0.862..0.890 in 7, across):'); print(hh.astype(int))
    g = np.abs(np.diff(zb, axis=1)); g[~(ok[:, 1:] & ok[:, :-1])] = 0; g2 = np.abs(np.diff(zb, axis=0)); g2[~(ok[1:] & ok[:-1])] = 0
    for thr in (0.002, 0.004, 0.008):
        print(f'  cliffs: neighbouring samples more than {thr * 1000:.0f} thousandths of H apart in depth: up/down {int((g > thr).sum())}, across {int((g2 > thr).sum())}')

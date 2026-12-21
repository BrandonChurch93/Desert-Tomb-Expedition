"""mouthline26.py <view> <name=still> ...: round 26, the hard line under the mouth, by numbers only (nothing is drawn on a picture).
Picture part, per state (same mesh, camera, lights): in the box under the mouth (height -0.215..-0.118 m, 55 mm either side of the middle line) the strongest
up-down step of L* in each column: its height in the world (through the still's own camera), how hard it is (L* per pixel), how wide (rows at half its strength),
whether the columns agree on one height (a line) and which way it steps (+ = lighter below).
Mesh part (the glb on disk, the skin's own piece): down the middle strip, per 2 mm of height, the shading normal's pitch and the flat triangles' pitch, the turn per mm,
where the mirror direction from the camera points (degrees over the level), and the edges whose two triangles meet at over 20 degrees."""
import sys, json, numpy as np
from scipy import ndimage
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from cause25 import lstar, S
import glbio
from k1lib import weld, components
R = '/home/user/workspace/dte/'; CZ = -75.4
view = sys.argv[1]; states = [s.split('=') for s in sys.argv[2:]]
Y0, Y1, A = -0.215, -0.116, 0.055; XS = -3.555
out = {'view': view, 'states': {}}
cam = json.load(open(S + states[0][1] + '.json'))['camera']; p = cam['pos']; f = 765 / np.tan(np.radians(cam['vfovDeg'] / 2)); d = p[0] - XS
row = lambda y: 765 - (y - p[1]) / d * f; yof = lambda r: p[1] - (r - 765) * d / f
r0, r1 = int(round(row(Y1))), int(round(row(Y0))); c0, c1 = int(round(1360 - A / d * f)), int(round(1360 + A / d * f)); mm = d / f * 1000
print('view %s: box rows %d..%d cols %d..%d, %.2f mm to the pixel' % (view, r0, r1, c0, c1, mm))
print('%-22s %8s %7s %7s %7s %7s %7s %6s %7s %7s' % ('state', 'height', 'spread', 'peak', 'p90', 'width', 'hard%', 'sign', 'L above', 'L below'))
prof = {}
for n, s in states:
    L = lstar(s); g = ndimage.sobel(L, 0) / 8; G = g[r0:r1, c0:c1]; ag = np.abs(G)
    rm = ag.mean(1); prof[n] = rm
    rr = int(np.argmax(ndimage.uniform_filter1d(rm, 3)))                      # the row the columns agree on most
    lo, hi = max(rr - 6, 0), min(rr + 7, G.shape[0])
    k = np.argmax(ag[lo:hi], 0) + lo; pk = ag[k, np.arange(G.shape[1])]; sg = np.sign(G[k, np.arange(G.shape[1])])
    wd = []
    for c in range(G.shape[1]):
        col = ag[:, c]; h = col[k[c]] / 2; a_ = k[c]; b_ = k[c]
        while a_ > 0 and col[a_ - 1] > h: a_ -= 1
        while b_ < len(col) - 1 and col[b_ + 1] > h: b_ += 1
        wd.append(b_ - a_ + 1)
    above = L[r0 + rr - 8:r0 + rr - 3, c0:c1].mean(); below = L[r0 + rr + 4:r0 + rr + 9, c0:c1].mean()
    o = {'height_m': round(float(yof(r0 + np.median(k))), 4), 'height_spread_mm': round(float(np.std(k) * mm), 2), 'peak_L_per_px_mean': round(float(pk.mean()), 2), 'peak_p90': round(float(np.percentile(pk, 90)), 2),
         'width_mm_median': round(float(np.median(wd) * mm), 2), 'columns_hard_pct': round(float((pk > 6).mean() * 100), 1), 'lighter_below_share': round(float((sg > 0).mean()), 2), 'L_above': round(float(above), 1), 'L_below': round(float(below), 1),
         'row_of_line': int(r0 + rr)}
    out['states'][n] = o
    print('%-22s %8.4f %7.2f %7.2f %7.2f %7.2f %7.1f %6.2f %7.1f %7.1f' % (n, o['height_m'], o['height_spread_mm'], o['peak_L_per_px_mean'], o['peak_p90'], o['width_mm_median'], o['columns_hard_pct'], o['lighter_below_share'], above, below))
print('  (height: of the line, metres; spread: how far the columns disagree on its height, mm; peak: mean over columns of the strongest step, L* per pixel; width: mm at half strength; sign: share of columns lighter below)')
ns = [n for n, _ in states]
if len(ns) > 1:
    print('up-down step profile by height, r against %s:' % ns[0], ' '.join('%s %.2f' % (n, np.corrcoef(prof[ns[0]], prof[n])[0, 1]) for n in ns[1:]))
    out['profile_r_against_first'] = {n: round(float(np.corrcoef(prof[ns[0]], prof[n])[0, 1]), 3) for n in ns[1:]}
# ---- the mesh
j, prims = glbio.load(R + 'public/assets/gallery/bay1/king_left1.glb'); g0 = prims[0]; P, I, N = g0['POSITION'].astype(np.float64), g0['I'], g0['NORMAL'].astype(np.float64)
_, wid = weld(P); lab = components(wid[I], int(wid.max()) + 1)[wid]; a = np.abs(P[:, 2] - CZ)
nose = int(np.argmax(np.where((a < 0.01) & (P[:, 1] > -0.06) & (P[:, 1] < -0.02), P[:, 0], -99))); skin = lab == lab[nose]
t = P[I]; fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); ar = np.linalg.norm(fn, axis=1); fn /= np.maximum(ar[:, None], 1e-12); cen = t.mean(1)
sel = skin[I].all(1) & (np.abs(cen[:, 2] - CZ) < 0.02) & (cen[:, 1] > Y0 - 0.03) & (cen[:, 1] < Y1 + 0.03) & (cen[:, 0] > -3.70) & (fn[:, 0] > 0)
camp = np.array(p)
print('middle strip (20 mm either side), per 4 mm of height: front x; shading normal pitch (deg up from level); flat triangle pitch; mirror direction from this camera (deg up from level)')
rows = []
for y in np.arange(Y1 + 0.012, Y0 - 0.012, -0.004):
    m = sel & (np.abs(cen[:, 1] - y) < 0.002)
    if not m.any(): continue
    w = ar[m]; nsm = (N[I[m]].mean(1) * w[:, None]).sum(0); nsm /= np.linalg.norm(nsm); nf = (fn[m] * w[:, None]).sum(0); nf /= np.linalg.norm(nf)
    c = (cen[m] * w[:, None]).sum(0) / w.sum(); v = camp - c; v /= np.linalg.norm(v); rf = 2 * nsm.dot(v) * nsm - v
    rows.append((y, c[0], np.degrees(np.arcsin(nsm[1])), np.degrees(np.arcsin(nf[1])), np.degrees(np.arcsin(rf[1])), int(m.sum())))
rows = np.array(rows)
for q in rows: print('  y %+.3f  x %.4f  shading %+6.1f  flat %+6.1f  mirror %+6.1f  (%d triangles)' % (tuple(q[:5]) + (int(q[5]),)))
turn = np.abs(np.diff(rows[:, 2])) / 4.0; kk = int(np.argmax(turn))
print('fastest turn of the shading normal: %.1f deg per mm between y %+.3f and %+.3f (pitch %+.1f to %+.1f); mirror direction there %+.1f to %+.1f' % (turn[kk], rows[kk, 0], rows[kk + 1, 0], rows[kk, 2], rows[kk + 1, 2], rows[kk, 4], rows[kk + 1, 4]))
out['mesh'] = {'rows y / x / shading pitch / flat pitch / mirror elevation / triangles': rows.round(4).tolist(), 'fastest_turn_deg_per_mm': round(float(turn[kk]), 2), 'fastest_turn_between_y': [round(float(rows[kk, 0]), 3), round(float(rows[kk + 1, 0]), 3)]}
# edges over 20 degrees in the box (welded), front-facing
selb = skin[I].all(1) & (np.abs(cen[:, 2] - CZ) < A) & (cen[:, 1] > Y0) & (cen[:, 1] < Y1) & (cen[:, 0] > -3.70)
WI = wid[I]; ed = {}
for ti in np.nonzero(selb)[0]:
    for e in range(3):
        k_ = tuple(sorted((WI[ti, e], WI[ti, (e + 1) % 3]))); ed.setdefault(k_, []).append(ti)
big = []
first = np.zeros(int(wid.max()) + 1, int); first[wid] = np.arange(len(P))
for k_, ts in ed.items():
    if len(ts) == 2:
        ang = np.degrees(np.arccos(np.clip(fn[ts[0]].dot(fn[ts[1]]), -1, 1)))
        if ang > 20:
            pa, pb = P[first[k_[0]]], P[first[k_[1]]]; mid = (pa + pb) / 2
            sn = np.degrees(np.arccos(np.clip(np.dot(N[first[k_[0]]] / np.linalg.norm(N[first[k_[0]]]), (fn[ts[0]] + fn[ts[1]]) / np.linalg.norm(fn[ts[0]] + fn[ts[1]])), -1, 1)))
            big.append((ang, mid[1], mid[2] - CZ, mid[0], np.linalg.norm(pa - pb) * 1000, min(fn[ts[0]][0], fn[ts[1]][0]), abs(pa[1] - pb[1]) < abs(pa[2] - pb[2])))
big.sort(reverse=True)
print('edges under the mouth whose two triangles meet at over 20 degrees: %d of %d' % (len(big), sum(1 for v in ed.values() if len(v) == 2)))
for b in big: print('  %5.1f deg  y %+.4f  off middle %+.4f  x %.4f  length %.1f mm  %s  %s' % (b[0], b[1], b[2], b[3], b[4], 'faces the camera' if b[5] > 0.1 else 'edge-on or turned away', 'runs across' if b[6] else 'runs up-down'))
out['mesh']['edges_over_20deg'] = [[round(float(v), 4) for v in b[:6]] + [bool(b[6])] for b in big]
json.dump(out, open(R + 'out/work/king1/r24/mouthline26_%s.json' % view, 'w'), indent=1)

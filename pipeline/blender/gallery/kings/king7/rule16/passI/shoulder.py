"""The shoulder's line by code. T-E: for each side, the outline's outer edge by row (half breadth from the mid column), rows 0.80 to
0.66 H. Mesh: the same from the mesh drawn in T-E's frame, and the top of the shoulder itself (blades, fists and forearms left
out: vertices more than 0.075 H before the trunk's axis), highest point by distance from the mid line. No picture.
usage: shoulder.py <verts.npz> ..."""
import sys, numpy as np
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_I')
_a, sys.argv = sys.argv[1:], sys.argv[:1]
import silh, silh2
R = [0.79, 0.78, 0.77, 0.76, 0.75, 0.74, 0.73, 0.72, 0.71, 0.70, 0.68, 0.66]
def halves(m, mid, soles, hpx):
    out = []
    for s in R:
        r = int(round(soles - s * hpx)); c = np.nonzero(m[r])[0]
        out.append(((mid - c.min()) / hpx, (c.max() - mid) / hpx))
    return out
te = silh.mask_te(silh.TE)
print('rows (H):                   ' + ' '.join('%6.2f' % s for s in R))
h = halves(te, 367, 1350, 1210.0)
print('T-E, picture left  half:    ' + ' '.join('%6.3f' % a for a, b in h)); print('T-E, picture right half:    ' + ' '.join('%6.3f' % b for a, b in h))
LAT = [0.06, 0.07, 0.08, 0.09, 0.10, 0.11, 0.12, 0.13, 0.135, 0.14, 0.145]
for a in _a:
    m = silh2.mesh_mask(a); rows = np.nonzero(m.any(1))[0]; cols = np.nonzero(m[rows[-1] - 150])[0]; mid = 0.5 * (cols.min() + cols.max())
    h = halves(m, mid, rows[-1], rows[-1] - rows[0] + 1.0); n = a.split('/')[-1][:10]
    print('%-10s left  half:      ' % n + ' '.join('%6.3f' % x for x, y in h)); print('%-10s right half:      ' % n + ' '.join('%6.3f' % y for x, y in h))
    d = np.load(a); v = d['v'].astype(float); z0 = v[:, 2].min(); H = v[:, 2].max() - z0; hh = (v[:, 2] - z0) / H
    low = v[hh < 0.3]; cy = np.median(low[:, 1]); mm = v[(hh > 0.2) & (hh < 0.45)]; axx = 0.5 * (mm[:, 0].max() + mm[:, 0].min())
    keep = (-(v[:, 0] - axx) < 0.075 * H) & (hh > 0.60) & (hh < 0.80)
    print('   %-10s the shoulder\'s own top (no blades), by distance from the mid line:' % n)
    print('   distance (H): ' + ' '.join('%6.3f' % l for l in LAT))
    for sg, nm in ((-1, 'his right'), (1, 'his left ')):
        lat = sg * (v[:, 1] - cy) / H
        print('   %s:    ' % nm + ' '.join('%6.3f' % (hh[keep & (np.abs(lat - l) < 0.004)].max() if (keep & (np.abs(lat - l) < 0.004)).any() else float('nan')) for l in LAT))

"""cmp25.py a.glb b.glb: how far the second shape's points lie from the first's (nearest point, mm), by part; no picture."""
import sys, numpy as np
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
from scipy.spatial import cKDTree
def pts(f):
    j, prims = load_glb(f); return [np.asarray(d['POSITION'], float) for d in prims]
A, B = pts(sys.argv[1]), pts(sys.argv[2]); cz = -75.4
print('parts', len(A), len(B), 'points', [len(a) for a in A], [len(b) for b in B])
P, Q = A[0], B[0]
d = cKDTree(P).query(Q)[0] * 1000
y, a, x = Q[:, 1], np.abs(Q[:, 2] - cz), Q[:, 0]
fx = P[(np.abs(P[:, 2] - cz) < 0.006) & (P[:, 1] > -0.26) & (P[:, 1] < 0.14), 0].max()
def row(n, m):
    print('%-58s points %6d  moved over 0.2 mm: %5d  median %.2f  p99 %.2f  max %.2f mm' % (n, m.sum(), (d[m] > 0.2).sum(), np.median(d[m]) if m.any() else 0, np.percentile(d[m], 99) if m.any() else 0, d[m].max() if m.any() else 0))
head = (y > -0.26) & (y < 0.14) & (x > fx - 0.40) & (a < 0.25)
row('middle line, nose (within 6 mm, height -0.09 to 0.03)', head & (a < 0.006) & (y > -0.09) & (y < 0.03) & (x > fx - 0.08))
row('middle line, brow and forehead (0.03 to 0.14)', head & (a < 0.006) & (y >= 0.03) & (x > fx - 0.08))
row('lips (within 45 mm, height -0.155 to -0.095)', head & (a < 0.045) & (y > -0.155) & (y < -0.095) & (x > fx - 0.06))
row('cheeks and jaw (40 to 140 mm off the line, -0.21 to -0.03)', head & (a > 0.04) & (a < 0.14) & (y > -0.21) & (y < -0.03) & (x > fx - 0.16))
row('eyes and brow (height 0.0 to 0.09, front)', head & (y > 0.0) & (y < 0.09) & (x > fx - 0.08))
row('neck (height -0.34 to -0.25)', (y > -0.34) & (y < -0.25) & (a < 0.25))
row('all below the neck (height under -0.34)', y < -0.34)
row('all of the first part', np.ones(len(Q), bool))
for i in range(1, min(len(A), len(B))):
    dd = cKDTree(A[i]).query(B[i])[0] * 1000; print('part %d: points %d, max %.3f mm' % (i, len(B[i]), dd.max()))

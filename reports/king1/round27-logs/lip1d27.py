# 1D design of the lower lip's profile on the middle line (mm). Rows p0..p8: (y, x) from the installed mesh.
# Second design (the first moved p1, the lower lip's contact row, and the parting opened: see round27-notes.md): p0 and p1 stay.
import numpy as np
from scipy.optimize import minimize
P0 = np.array([[-115.0, -3551.1], [-115.5, -3549.9], [-119.1, -3545.0], [-123.8, -3544.3], [-132.7, -3549.5], [-144.2, -3555.3], [-155.2, -3555.3], [-160.7, -3554.1], [-165.2, -3553.5]])
def curv(P):
    d = np.diff(P, axis=0); L = np.hypot(d[:, 0], d[:, 1])
    fp = np.degrees(np.arctan2(d[:, 1], -d[:, 0]))          # facet normal's pitch: going down (dy<0), forward dx>0 -> faces up
    fn = np.stack([-d[:, 0], d[:, 1]], 1)                    # (nx, ny) * length, length-weighted
    vn = fn[:-1] + fn[1:]; vp = np.degrees(np.arctan2(vn[:, 1], vn[:, 0]))   # vertex pitch p1..p7
    vp = np.concatenate([[fp[0]], vp])                       # p0's lower-lip side takes its facet
    k = np.diff(vp) / L[:len(vp) - 1]
    return fp, vp, k, np.diff(fp)
def show(P, tag):
    fp, vp, k, turn = curv(P)
    print(tag, 'facet pitch', np.round(fp, 1)); print('   vertex pitch', np.round(vp, 1)); print('   turn at rows', np.round(turn, 1)); print('   deg/mm', np.round(k, 2), 'crest x', P[:, 1].max())
show(P0, 'before')
import sys
wd, wc = float(sys.argv[1]), float(sys.argv[2])
def cost(v):
    P = P0.copy(); P[2:7] += v.reshape(5, 2)
    fp, vp, k, turn = curv(P)
    return (np.abs(k[1:6]) ** 4).sum() ** 0.25 * 1.0 + wd * (v ** 2).sum() + wc * max(0, P0[:, 1].max() - P[:, 1].max()) ** 2 + 0.02 * (np.clip(np.abs(turn[:7]) - 22, 0, None) ** 2).sum()
r = minimize(cost, np.zeros(10), method='Powell', options={'maxiter': 20000, 'xtol': 1e-4, 'ftol': 1e-7})
P = P0.copy(); P[2:7] += r.x.reshape(5, 2)
show(P, 'after')
print('moves (dy, dx) mm of rows p2..p6 (p0 the parting and p1 the contact row stay)', np.round(r.x.reshape(5, 2), 2))

"""upper27.py <glb>: the upper lip's lower rim (ABOVE the parting; outside round 27's brief, never moved): the middle strip's rows from 14 mm over the parting down to it:
height, front x, shading normal's pitch (deg up from level), and the steepest turn of the normal between neighbouring rows (deg per mm). Read only."""
import sys, numpy as np
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1'); from k1lib import load_glb, weld, components
j, prims = load_glb(sys.argv[1]); d = prims[0]; P, I, N = d['POSITION'], d['I'], d['NORMAL']
CZ = -75.4
first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]
az = np.abs(P[:, 2] - CZ)
nose = int(np.argmax(np.where((az < 0.01) & (P[:, 1] > -0.06) & (P[:, 1] < -0.02), P[:, 0], -99))); skin = lab == lab[nose]
m = skin & (az < 0.004) & (P[:, 1] > -0.1165) & (P[:, 1] < -0.098) & (N[:, 0] > 0) & (P[:, 0] > P[nose, 0] - 0.06)
o = np.argsort(-P[m, 1]); Y, X, NN = P[m][o][:, 1], P[m][o][:, 0], N[m][o]
pit = np.degrees(np.arctan2(NN[:, 1], NN[:, 0])); rows = []
for y, x, p in zip(Y, X, pit):
    if rows and abs(rows[-1][0] - y) < 0.0004: continue
    rows.append((y, x, p))
print('middle z', round(CZ, 4)); prev = None
for y, x, p in rows:
    s = '' if prev is None else '   turn %5.1f deg in %4.1f mm = %4.1f deg per mm' % (abs(p - prev[2]), np.hypot(y - prev[0], x - prev[1]) * 1000, abs(p - prev[2]) / max(np.hypot(y - prev[0], x - prev[1]) * 1000, 1e-6))
    print('y %.4f  x %.4f  pitch %+6.1f%s' % (y, x, p, s)); prev = (y, x, p)

"""prof27.py: the gallery camera's own reading down the mouth, by code: L* at the still's pixels under the skin's own points on a strip 26 to 34 mm off the middle line
(the near side, where the gallery camera's stripe lies), by height, for C, S and SS. Each state's points are its own mesh's (C: installed; S, SS: the trial)."""
import sys, json, numpy as np
sys.argv = ['x', 'none']
exec(open('lip27.py').read().split("view = sys.argv[1]")[0])
from k1lib import load_glb
W_, H_ = 2720, 1530
def strip(glb):
    j, prims = load_glb(glb); P, N = prims[0]['POSITION'], prims[0]['NORMAL']
    dz = P[:, 2] + 75.4
    m = (dz > 0.026) & (dz < 0.034) & (P[:, 1] > -0.150) & (P[:, 1] < -0.098) & (P[:, 0] > -3.585) & (N[:, 0] > 0)
    return P[m]
rows = {}
for n, still, glb in (('C', 'k1_r26g_original_look', 'shape27/C/king_left1.glb'), ('S', 'k1_r27_S_look', 'shape27/S/king_left1.glb'), ('SS', 'k1_r27_SS_look', 'shape27/S/king_left1.glb'),
                      ('Cclay', 'k1_r26g_original_look_clay', 'shape27/C/king_left1.glb'), ('Sclay', 'k1_r27_S_look_clay', 'shape27/S/king_left1.glb')):
    L = lstar(S + still + '.png'); P = strip(glb); r = project(P, LOOK, W_, H_); u, v = np.asarray(r[0]), np.asarray(r[1])
    for y, a, b in zip(P[:, 1], u, v): rows.setdefault(n, []).append((y, float(L[int(round(b)), int(round(a))])))
edges = np.arange(-0.098, -0.1501, -0.004)
print('height band (m)      ' + ''.join('%8s' % n for n in rows))
for i in range(len(edges) - 1):
    hi, lo = edges[i], edges[i + 1]; line = '%.3f to %.3f   ' % (hi, lo)
    for n in rows:
        v = [l for y, l in rows[n] if lo < y <= hi]; line += '%8s' % ('%.1f' % np.mean(v) if v else '-')
    print(line)
print('(the parting lies at about -0.112 on this strip; rows over it are the upper lip, rows under it the lower lip, then the groove near -0.144)')

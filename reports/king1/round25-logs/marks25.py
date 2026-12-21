"""marks25.py: round 25, the finish-only local trial read by numbers only (no picture is drawn on, none is shown).
One mesh (482707b3), one camera (head), one light. States: clay (plain grey maps, shared default finish), gold unchanged (installed maps, left_1),
and gold with one part of the finish held off on the face only: N normal relief, R roughness variation, C cavity and recess-brown, A all three; H, H45 the face's roughness level held at 0.60, 0.45.
Diagnostics on the whole statue, not local and not proposals: T the shared default finish in place of left_1; K left_1 with contrast 1; M left_1 with mirror fill 0.2.
Regions are boxes in the world (height; metres off the middle line) laid into the picture through the still's own camera record.
Per region and state: L* spread (95th less 5th percentile), edge = mean L* step per pixel, hard% = share of pixels over 6 L* per pixel.
'moved' = the share of the unchanged gold's edge excess over clay that a trial takes away: (gold - trial) / (gold - clay).
r = Pearson r of a state's edge map with clay's (1 = marks in the same places as clay's)."""
import sys, json, numpy as np
sys.path.insert(0, '.')
from cause25 import lstar, box, edges
REG = {'between the brows': [(0.060, 0.110, -0.022, 0.022, 1)], 'along the nose': [(-0.050, 0.085, -0.030, 0.030, 1)], 'under the mouth': [(-0.180, -0.128, -0.055, 0.055, 1)],
       'forehead': [(0.110, 0.150, -0.085, 0.085, 1)], 'lips': [(-0.128, -0.095, -0.062, 0.062, 1)], 'cheek to jaw': [(-0.21, -0.04, 0.05, 0.13, 1), (-0.21, -0.04, 0.05, 0.13, -1)]}
ST = [('clay', 'k1_r25c_clay_head'), ('gold', 'k1_r25c_head')] + [(m, 'k1_r25y_%s_head' % m) for m in sys.argv[1:]]
L = {n: lstar(f) for n, f in ST}; E = {n: edges(L[n]) for n in L}
res = {}
for rn, bs in REG.items():
    B = [box('k1_r25c_head', *r) for r in bs]; g = lambda A: np.concatenate([A[b[0]:b[1], b[2]:b[3]].ravel() for b in B])
    ec = g(E['clay']); res[rn] = {}
    for n in L:
        l, e = g(L[n]), g(E[n])
        res[rn][n] = dict(pixels=int(len(l)), L=round(float(l.mean()), 1), spread=round(float(np.percentile(l, 95) - np.percentile(l, 5)), 1), edge=round(float(e.mean()), 2), hard=round(float((e > 6).mean() * 100), 2),
                          r_clay=round(float(np.corrcoef(ec, e)[0, 1]), 2))
    eg, ecm = res[rn]['gold']['edge'], res[rn]['clay']['edge']
    for n in L:
        if n not in ('clay', 'gold'):
            res[rn][n]['moved'] = round((eg - res[rn][n]['edge']) / max(eg - ecm, 1e-9), 2)
            res[rn][n]['r_gold'] = round(float(np.corrcoef(g(E['gold']), g(E[n]))[0, 1]), 2)
names = {'K': 'K left_1 contrast 1 (for 1.75)', 'M': 'M left_1 mirror fill 0.2 (for 0.68)', 'H': 'H roughness held at 0.60', 'H8': 'H8 roughness held at 0.80', 'H45': 'H45 roughness held at 0.45', 'H50': 'H50 roughness held at 0.50', 'H40': 'H40 roughness held at 0.40', 'T': 'T default finish, whole statue', 'clay': 'clay', 'gold': 'gold unchanged', 'N': 'N normal relief off', 'R': 'R roughness variation off', 'C': 'C cavity and recess-brown off', 'A': 'A all three off'}
for rn in REG:
    print('%s (%d pixels)' % (rn, res[rn]['clay']['pixels'])); print('  %-30s %6s %6s %6s %6s %8s %8s %6s' % ('state', 'L*', 'spread', 'edge', 'hard%', 'r clay', 'r gold', 'moved'))
    for n in L:
        v = res[rn][n]; print('  %-30s %6.1f %6.1f %6.2f %6.2f %8.2f %8s %6s' % (names[n], v['L'], v['spread'], v['edge'], v['hard'], v['r_clay'], '%.2f' % v['r_gold'] if 'r_gold' in v else '', '%.2f' % v['moved'] if 'moved' in v else ''))
json.dump(res, open('r24/marks25.json', 'w'), indent=1)

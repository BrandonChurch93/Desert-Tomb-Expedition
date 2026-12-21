"""marks26.py <view> <clay still> <gold still> <name=still> ...: round 26, the marks that gold shows and clay does not, original against candidate (numbers only; head camera).
Regions as in round 25 (boxes in the world laid through the still's camera). edge = mean L* step per pixel; hard% = pixels over 6 L* per pixel;
moved = the share of the original gold's edge excess over clay that the candidate takes away: (gold - candidate) / (gold - clay)."""
import sys, json, numpy as np
sys.path.insert(0, '.')
from cause25 import lstar, box, edges
REG = {'between the brows': [(0.060, 0.110, -0.022, 0.022, 1)], 'along the nose': [(-0.050, 0.085, -0.030, 0.030, 1)], 'under the mouth': [(-0.180, -0.128, -0.055, 0.055, 1)], 'lips': [(-0.128, -0.095, -0.062, 0.062, 1)],
       'temples (lifted)': [(0.035, 0.120, 0.125, 0.165, 1), (0.035, 0.120, 0.125, 0.165, -1)], 'chin (lifted)': [(-0.205, -0.140, -0.050, 0.050, 1)],
       'forehead (not lifted)': [(0.110, 0.150, -0.085, 0.085, 1)], 'cheek to jaw (not lifted)': [(-0.21, -0.04, 0.05, 0.13, 1), (-0.21, -0.04, 0.05, 0.13, -1)]}
view = sys.argv[1]; ST = [('clay', sys.argv[2]), ('gold', sys.argv[3])] + [tuple(s.split('=')) for s in sys.argv[4:]]
L = {n: lstar(f) for n, f in ST}; E = {n: edges(L[n]) for n in L}; res = {}
for rn, bs in REG.items():
    B = [box(sys.argv[3], *r) for r in bs]; g = lambda A: np.concatenate([A[b[0]:b[1], b[2]:b[3]].ravel() for b in B]); res[rn] = {}
    for n in L:
        l, e = g(L[n]), g(E[n]); res[rn][n] = dict(pixels=int(len(l)), L=round(float(l.mean()), 1), spread=round(float(np.percentile(l, 95) - np.percentile(l, 5)), 1), edge=round(float(e.mean()), 2), hard=round(float((e > 6).mean() * 100), 2))
    eg, ec = res[rn]['gold']['edge'], res[rn]['clay']['edge']
    print('%s (%d pixels)' % (rn, res[rn]['clay']['pixels'])); print('  %-12s %6s %6s %6s %6s %6s' % ('state', 'L*', 'spread', 'edge', 'hard%', 'moved'))
    for n in L:
        v = res[rn][n]
        if n not in ('clay', 'gold'): v['moved'] = round((eg - v['edge']) / max(eg - ec, 1e-9), 2)
        print('  %-12s %6.1f %6.1f %6.2f %6.2f %6s' % (n, v['L'], v['spread'], v['edge'], v['hard'], '%.2f' % v['moved'] if 'moved' in v else ''))
json.dump(res, open('r24/marks26_%s.json' % view, 'w'), indent=1)

"""meas33.py <state:plain glb> ... : round 33, the stills out/work/stills/k1_r33_<state>_<view>.png measured by code (fist30.py's regions through each still's own unforced camera;
no marks made, no picture written). Cameras p1, p2 (passing) and t1, t2 (turning) as cams33.mjs. Writes r33_fist.json and prints, per state and view, each fist:
px seen (label mask), L10/L50/L90, span, ridge, line, and the fist-minus-wrist L50 of that hand."""
import sys, os, json
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
import fist30, fistlum29
_o = fistlum29.cam_of
EY = -1.85; K = [-3.55, EY, -75.40]
C33 = {'p1': ([0, EY, -69.4], [0, EY, -79.4], 61.84), 'p2': ([0, EY, -71.3], [0, EY, -81.3], 61.84), 't1': ([0, EY, -73.4], K, 61.84), 't2': ([0, EY, -75.4], K, 61.84)}
fistlum29.cam_of = lambda c: C33[c] if c in C33 else _o(c)
S = '/home/user/workspace/dte/out/work/stills/'; out = {}
for a in sys.argv[1:]:
    st, glb = a.split(':'); out[st] = {'masks_from': glb}
    for v in ('p1', 'p2', 't1', 't2'):
        p = S + 'k1_r33_%s_%s.png' % (st, v)
        if not os.path.exists(p): continue
        r = fist30.dist(v, glb, p); out[st][v] = r
        for h in ('z+', 'z-'):
            f, w = r['fist ' + h], r['wrist ' + h]
            print('%-7s %s fist %s' % (st, v, h), None if f is None else {k: f[k] for k in ('px', 'L10', 'L50', 'L90', 'span', 'ridge', 'line', 'gleam_pct', 'clipped_pct')}, 'wrist L50', None if w is None else w['L50'])
json.dump(out, open('/home/user/workspace/dte/out/work/king1/' + os.environ.get('OUT33', 'r33_fist.json'), 'w'), indent=1)

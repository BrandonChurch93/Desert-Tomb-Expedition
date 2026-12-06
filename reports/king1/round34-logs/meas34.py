"""meas34.py <state:plain glb for the masks[:still prefix]> ... : round 34, stills measured by code exactly as meas33.py did (fist30.py's hidden regions through each still's own unforced camera; no marks
made, no picture written). Still prefix: default /dev/shm/k1r34/stills/k1_r34_<state>_ (round 34's tests, in memory); give out/work/stills/k1_r33_<state>_ for round 33's stills.
Prints per state and view: far fist (z-) px, L10/L50/L90; far forearm rings L50; near fist L50; near forearm L50; far fist minus far forearm. Writes out/work/king1/r34_fist.json (adds to it)."""
import sys, os, json
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
import fist30, fistlum29
_o = fistlum29.cam_of
EY = -1.85; K = [-3.55, EY, -75.40]
C33 = {'p1': ([0, EY, -69.4], [0, EY, -79.4], 61.84), 'p2': ([0, EY, -71.3], [0, EY, -81.3], 61.84), 't1': ([0, EY, -73.4], K, 61.84), 't2': ([0, EY, -75.4], K, 61.84)}
fistlum29.cam_of = lambda c: C33[c] if c in C33 else _o(c)
J = '/home/user/workspace/dte/out/work/king1/r34_fist.json'; out = json.load(open(J)) if os.path.exists(J) else {}
for a in sys.argv[1:]:
    q = a.split(':'); st, glb = q[0], q[1]; pre = q[2] if len(q) > 2 else '/dev/shm/k1r34/stills/k1_r34_%s_' % st; out[st] = {'masks_from': glb, 'stills': pre}
    for v in ('p1', 'p2', 't1', 't2'):
        p = pre + v + '.png'
        if not os.path.exists(p): continue
        r = fist30.dist(v, glb, p); out[st][v] = r; f, w, n, wn = r['fist z-'], r['wrist z-'], r['fist z+'], r['wrist z+']
        print('%-6s %s far fist px %5s L10/50/90 %5s %5s %5s | far forearm L50 %5s | far fist - forearm %6s | near fist L50 %5s near forearm %5s' % (st, v, f and f['px'], f and f['L10'], f and f['L50'], f and f['L90'], w and w['L50'],
              (f and w) and round(f['L50'] - w['L50'], 1), n and n['L50'], wn and wn['L50']))
json.dump(out, open(J, 'w'), indent=1)

#!/usr/bin/env python3
"""The escape's path (area 9) against the solids of every area it runs back through. Seen from above; body half width 0.2 m.
Usage: clear9.py <layout.json> [limit]"""
import json, math, sys
sys.path.insert(0, '<manager's machine>/kitgen/addenda/l008')
from clear import dist_seg_solid, y_range
L = json.load(open(sys.argv[1])); lim = float(sys.argv[2]) if len(sys.argv) > 2 else 0.3
a9 = [a for a in L['areas'] if a['id'] == '9'][0]
pts = [p['p'] for p in a9['path']]
out = []
for i in range(1, len(pts)):
    pa, pb = pts[i-1], pts[i]
    for a in L['areas']:
        for s in a['solids']:
            if s['kind'] in ('water','floor','platform','step','root','void','roof','ceiling','light','sky'): continue
            lo, hi = y_range(s)
            feet = min(pa[1], pb[1]); head = max(pa[1], pb[1]) + 1.75
            if hi <= feet + 0.05 or lo >= head: continue
            d = dist_seg_solid((pa[0], pa[2]), (pb[0], pb[2]), s) - 0.2
            if d < lim: out.append((d, f"9:{i-1}->9:{i}", a['id'], s['kind'], s['name'], bool(s.get('moves')), s['centre'], s['size']))
out.sort()
for r in out: print(f"   clear {r[0]:+.2f} m  {r[1]:12s} area {r[2]:3s} {r[3]:8s} {'MOVES ' if r[5] else ''}{r[4]}  c {r[6]} s {r[7]}")

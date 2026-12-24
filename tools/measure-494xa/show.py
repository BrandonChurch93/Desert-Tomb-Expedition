#!/usr/bin/env python3
# Job 494xa: prints the rows of one run from a result file (GPU job return text, or a local summary.json).
import json, sys, gzip, base64
p = sys.argv[1]
d = json.load(open(p))
s = d['summary'] if 'summary' in d and isinstance(d.get('summary'), dict) else d
print('label', s.get('label'), '| draw', s.get('draw'), '| size', s.get('size'), '| link', s.get('link'), '| wall s', s.get('wallS'))
print('renderer', (s.get('gl') or {}).get('unmaskedRenderer'))
P = s['presenting']
def row(n, a):
    w = a.get('work') or {}
    print(f"  {n:28s} frames {a['frames']:5d}  median {a['medianMs']:8.1f}  p95 {a['p95Ms']:8.1f}  worst {a['worstMs']:9.1f}  | >1s {a['over1000']:3d}  1-3s {a['from1to3s']:3d}  >3s {a['over3000']:3d} | in-frame work median {w.get('medianMs')} p95 {w.get('p95Ms')} worst {w.get('worstMs')} | {a['sumS']} s")
print('WALK (headset session presenting):')
for k, a in P['walkByArea'].items(): row(k + ' ' + a['name'], a)
print('ESCAPE:')
if P.get('escapeWhole') and P['escapeWhole'].get('frames'): row('whole escape', P['escapeWhole'])
for k, a in (P.get('escapeByArea') or {}).items(): row('escape in ' + k + ' ' + a['name'], a)
print('ALL:'); row('all presenting', P['all'])
print('galleryFreezes', json.dumps(P.get('galleryFreezes')))
print('freezes1to3s', json.dumps(P.get('freezes1to3s'))[:3000])
print('freezesOver3s', json.dumps(P.get('freezesOver3s'))[:3000])
print('marks', json.dumps(s.get('marks'))[:3000])
print('harnessCost', s.get('harnessCost'))

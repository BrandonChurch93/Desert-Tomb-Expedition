import json, math, sys
L = json.load(sys.stdin)
a9 = [a for a in L['areas'] if a['id'] == '9'][0]
def ln(pts, plan=True):
    return sum(math.dist((p[0], p[2]) if plan else p, (q[0], q[2]) if plan else q) for p, q in zip(pts, pts[1:]))
b = [s for s in a9['solids'] if s['name'] == 'Flat boat, waiting'][0]
print('boat line pts', b['line'], 'size', b['size'], 'centre', b.get('centre'))
print('boat line plan %.4f  3d %.4f' % (ln(b['line']), ln(b['line'], False)))
P = a9['path']
print('boat_from_index', a9.get('boat_from_index'), 'n path', len(P))
for i, p in enumerate(P):
    if i >= 13: print(i, p['p'], p.get('stop_s'), p.get('note', p.get('what', ''))[:90])
k = a9.get('boat_from_index')
pts = [p['p'] for p in P]
print('path from %d to end: plan %.4f 3d %.4f' % (k, ln(pts[k:]), ln(pts[k:], False)))
print('path from %d to end: plan %.4f' % (k-1, ln(pts[k-1:])))
print('path 0..%d: %.4f' % (k, ln(pts[:k+1])))
print({k2: v for k2, v in a9.items() if k2 not in ('solids', 'path', 'water', 'obstacles', 'cameras')})

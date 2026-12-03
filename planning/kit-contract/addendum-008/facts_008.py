#!/usr/bin/env python3
"""Every number that addendum 008 states, measured on a layout. Usage: facts_008.py <new layout> [<old layout>]"""
import json, math, sys
sys.path.insert(0, str(__import__('pathlib').Path(__file__).parent))
from clear import check_line, seg_pt, dist_seg_solid
from boat import sweep
L = json.load(open(sys.argv[1]))
def area(i): return [a for a in L['areas'] if a['id'] == i][0]
def solid(i, name): return [s for s in area(i)['solids'] if s['name'] == name][0]
kinds = {'pillar','tree','statue','prop','wall','plinth','platform','step'}
AR = {'1','2','2a','3','9'}
def length(p): return sum(math.hypot(p[i][0]-p[i-1][0], p[i][2]-p[i-1][2]) for i in range(1, len(p)))
def to_line(p, q):
    best = (1e9, 0)
    acc = 0
    for i in range(1, len(p)):
        d, k = seg_pt((p[i-1][0], p[i-1][2]), (p[i][0], p[i][2]), q)
        seg = math.hypot(p[i][0]-p[i-1][0], p[i][2]-p[i-1][2])
        if d < best[0]: best = (d, acc + seg*k)
        acc += seg
    return best
out = {}
# the landing
a1 = area('1'); a2 = area('2'); pts = [p['p'] for p in a1['path']] + [a2['path'][0]['p']]
for j in (2, 3):
    rows = sorted((dist_seg_solid((pts[j-1][0], pts[j-1][2]), (pts[j][0], pts[j][2]), s) - 0.2, s['name']) for s in a1['solids'] + a2['solids'] if s['kind'] in ('pillar', 'tree'))
    out[f'landing leg {j} (to path index {j})'] = [(round(d, 2), n) for d, n in rows[:3]]
# the way-in line
g = solid('1', 'Alligator (wake)'); w = g['line']
out['way in: corners, length'] = (len(w), round(length(w), 2))
out['way in: clear'] = [(round(r[0], 2), r[4]) for r in check_line(L, w, 0.45, -1.75, -1.0, kinds, AR, skip=(g['name'],))[:5]]
end = a2['path'][-1]['p']; d, along = to_line(w, (end[0], end[2]))
at = [0]
for i in range(1, len(w)): at.append(at[-1] + math.hypot(w[i][0]-w[i-1][0], w[i][2]-w[i-1][2]))
nxt = [a for a in at if a > along][0]
out['way in: nearest to the broken end (m), there along the line (m), next corner past it (m)'] = (round(d, 2), round(along, 2), round(nxt - along, 2))
# crossing of the axis
for i in range(1, len(w)):
    if (w[i-1][0] < 0) != (w[i][0] < 0):
        k = (0 - w[i-1][0])/(w[i][0]-w[i-1][0]); z = w[i-1][2] + (w[i][2]-w[i-1][2])*k
        out['way in: crosses the axis at z, past the deck end z 40.0 by'] = (round(z, 2), round(40.0 - z, 2))
# under after the pass: the body at the corner past the pass, distance to the wading path
path2a = [p['p'] for p in area('2a')['path']]
def body_pts(line, alongM, n=9):
    res = []
    for k in range(n):
        s = alongM - 3.8*k/(n-1)
        # point at distance s along (straight on before the start)
        i = 1
        while i < len(line)-1 and s > at_l[i]: i += 1
        a, b = line[i-1], line[i]; t = (s - at_l[i-1])/(at_l[i]-at_l[i-1])
        res.append((a[0]+(b[0]-a[0])*t, a[2]+(b[2]-a[2])*t))
    return res
at_l = at
bp = body_pts(w, nxt)
out['way in: under at the corner past the pass, body to the wading path (centre line, m; minus half the body 0.45)'] = round(min(to_line(path2a, q)[0] for q in bp), 2)
bp = body_pts(w, at[-1])
out['way in: at rest at the end, body to the wading path (m)'] = round(min(to_line(path2a, q)[0] for q in bp), 2)
stop = path2a[2]; out['way in: end to the walker\'s stop [0.6,-2.2,28.0] (m)'] = round(math.hypot(w[-1][0]-stop[0], w[-1][2]-stop[2]), 2)
out['way in: end off the crossing path (m)'] = round(to_line(path2a, (w[-1][0], w[-1][2]))[0], 2)
out['way in: pass stretch from corner 1 to the corner past the pass (m), seconds at 2.2'] = (round(nxt - at[1], 2), round((nxt - at[1])/2.2, 1))
# the boat
b = solid('9', 'Flat boat, waiting'); bl = [(p[0], p[2]) for p in b['line']]
out['boat: length'] = round(length(b['line']), 2)
out['boat: swept clear'] = [(round(d, 2), k[2], (x, z)) for d, x, z, k in sweep(L, bl, skip=('Flat boat, waiting', 'Flat boat', 'The wave', 'Alligators scattering from the wave'))[:8]]
p9 = area('9')['path']
for i in (14, 15, 16, 17):
    q = p9[i]['p']; d, al = to_line(b['line'], (q[0], q[2]))
    # nearest line point
    acc = 0; c = None
    for j in range(1, len(bl)):
        seg = math.hypot(bl[j][0]-bl[j-1][0], bl[j][1]-bl[j-1][1])
        if acc <= al <= acc + seg + 1e-9: t = (al-acc)/seg; c = (bl[j-1][0]+(bl[j][0]-bl[j-1][0])*t, bl[j-1][1]+(bl[j][1]-bl[j-1][1])*t); break
        acc += seg
    out[f'boat: path point {i} {q}: off the box middle at the nearest line point (x, z)'] = (round(q[0]-c[0], 2), round(q[2]-c[1], 2), 'inside' if abs(q[0]-c[0]) <= 0.6 and abs(q[2]-c[1]) <= 2.25 else 'OUTSIDE')
out['boat: path point 17 to the line end'] = round(math.hypot(p9[17]['p'][0]-bl[-1][0], p9[17]['p'][2]-bl[-1][1]), 2)
# the scatter
s = solid('9', 'Alligators scattering from the wave')
for key in ('line', 'line_2'):
    p = s[key]
    out[f'scatter {key}: length'] = round(length(p), 2)
    out[f'scatter {key}: clear'] = [(round(r[0], 2), r[4]) for r in check_line(L, p, 0.45, -1.75, -1.0, kinds, AR, skip=(s['name'],))[:3]]
    e = p[-1]; out[f'scatter {key}: end to the edge of the crossing water (x +-10, z 21.75..40)'] = round(min(10-abs(e[0]), 40-e[2], e[2]-21.75), 2)
    a, c = p[0], p[1]; n = math.hypot(c[0]-a[0], c[2]-a[2]); tail = [a[0]-3.8*(c[0]-a[0])/n, a[1], a[2]-3.8*(c[2]-a[2])/n]
    out[f'scatter {key}: body at the start clear'] = [(round(r[0], 2), r[4]) for r in check_line(L, [tail, a], 0.45, -1.75, -1.0, kinds, AR, skip=(s['name'],))[:3]]
    out[f'scatter {key}: body at the start to the boat line (m), nearest'] = round(min(to_line(b['line'], (a[0]-k*(c[0]-a[0])/n, a[2]-k*(c[2]-a[2])/n))[0] for k in (0, 0.95, 1.9, 2.85, 3.8)), 2)
p = s['line_2']; a, c = p[0], p[1]; n = math.hypot(c[0]-a[0], c[2]-a[2]); tail2 = (a[0]-3.8*(c[0]-a[0])/n, a[2]-3.8*(c[2]-a[2])/n)
ra, rb = w[-1], w[-2]; n = math.hypot(rb[0]-ra[0], rb[2]-ra[2]); rtail = (ra[0]+3.8*(rb[0]-ra[0])/n, ra[2]+3.8*(rb[2]-ra[2])/n)
out['scatter line_2: nose at its start to the rest tail tip; tail tip to the rest nose (m)'] = (round(math.hypot(a[0]-rtail[0], a[2]-rtail[1]), 3), round(math.hypot(tail2[0]-ra[0], tail2[1]-ra[2]), 3))
out['scatter box'] = (s['centre'], s['turn_y_deg'])
# the disc
d = solid('2a', 'Stone disc in the shallows by the steps'); c = d['centre']; r = d['size'][0]/2; h = d['size'][1]/2
steps = [x for x in area('3')['solids'] if x['name'].startswith('Flight step')]
under = []
for st in steps:
    z0, z1 = st['centre'][2]-st['size'][2]/2, st['centre'][2]+st['size'][2]/2
    if z1 > c[2]-r and z0 < c[2]+r and abs(c[0]) - r < st['size'][0]/2:
        under.append((st['name'], round(st['centre'][1]+st['size'][1]/2, 2), round((c[1]-h) - (st['centre'][1]+st['size'][1]/2), 3)))
out['disc: centre, underside, top, under the water by'] = (c, round(c[1]-h, 2), round(c[1]+h, 2), round(L['water_level_y']-(c[1]+h), 2))
out['disc: steps under it (name, top, underside above the top)'] = under
wp = path2a[3]; out['disc: from the walker\'s stop [1.2,-2.2,23.9]: flat distance to its middle, its top above his feet'] = (round(math.hypot(c[0]-wp[0], c[2]-wp[2]), 2), round(c[1]+h-wp[1], 2))
out['disc: to the boat at rest (x gap)'] = round((c[0]-r) - 0.6, 3)
for k, v in out.items(): print(k, '=>', v)

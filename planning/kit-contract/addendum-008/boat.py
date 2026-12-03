#!/usr/bin/env python3
"""The boat's box, not turned, carried along a line: its clearance, seen from above, of every solid that stands
through the water or over it up to the walker's head. Usage: boat.py <layout.json> [x,z x,z ...]"""
import json, math, sys
sys.path.insert(0, '.')
from clear import box_corners, seg_seg, inside_poly, seg_pt, y_range

def rect(cx, cz, hx, hz): return [(cx-hx, cz-hz), (cx+hx, cz-hz), (cx+hx, cz+hz), (cx-hx, cz+hz)]
def poly_poly(p, q):
    if any(inside_poly(v, q) for v in p) or any(inside_poly(v, p) for v in q): return 0.0
    return min(seg_seg(p[i], p[(i+1) % len(p)], q[j], q[(j+1) % len(q)]) for i in range(len(p)) for j in range(len(q)))
def poly_circle(p, c, r):
    if inside_poly(c, p): return 0.0
    return max(0.0, min(seg_pt(p[i], p[(i+1) % len(p)], c)[0] for i in range(len(p))) - r)

def sweep(L, pts, hx=0.6, hz=2.25, ylo=-1.35, yhi=0.65, skip=(), step=0.02, areas=('1','2','2a','3','9'), skip_kinds=('water','floor','void','roof','ceiling','light','sky','root')):
    solids = []
    for a in L['areas']:
        if a['id'] not in areas: continue
        for s in a['solids']:
            if s['kind'] in skip_kinds or s['name'] in skip: continue
            lo, hi = y_range(s)
            if hi <= ylo or lo >= yhi: continue
            solids.append((a['id'], s))
    segs = [(pts[i-1], pts[i]) for i in range(1, len(pts))]
    worst = {}
    acc = 0.0
    for a, b in segs:
        n = max(1, int(math.hypot(b[0]-a[0], b[1]-a[1])/step))
        for i in range(n+1):
            k = i/n; c = (a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k)
            box = rect(c[0], c[1], hx, hz)
            for aid, s in solids:
                if s['shape'] == 'cylinder' and s.get('axis', 'y') == 'y': d = poly_circle(box, (s['centre'][0], s['centre'][2]), s['size'][0]/2)
                else: d = poly_poly(box, box_corners(s))
                key = (aid, s['kind'], s['name'])
                if key not in worst or d < worst[key][0]: worst[key] = (d, round(c[0], 2), round(c[1], 2))
    return sorted((v[0], v[1], v[2], k) for k, v in worst.items())

if __name__ == '__main__':
    L = json.load(open(sys.argv[1]))
    a9 = [a for a in L['areas'] if a['id'] == '9'][0]
    boat = [s for s in a9['solids'] if s['name'] == 'Flat boat, waiting'][0]
    pts = [tuple(float(v) for v in a.split(',')) for a in sys.argv[2:]] or [(p[0], p[2]) for p in boat['line']]
    length = sum(math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]) for i in range(1, len(pts)))
    print('line', pts, f'length {length:.2f} m')
    for i in range(1, len(pts)):
        dx, dz = pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]
        print(f'   leg {i}: {math.hypot(dx, dz):.2f} m, {math.degrees(math.atan2(dx, dz)):.1f} deg off straight out')
    for d, x, z, k in sweep(L, pts, skip=('Flat boat, waiting', 'Flat boat', 'The wave', 'Alligators scattering from the wave'))[:16]:
        print(f'   clear {d:+.2f} m with the boat at {x},{z}: area {k[0]} {k[1]:8s} {k[2]}')

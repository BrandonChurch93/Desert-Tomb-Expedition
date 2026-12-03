#!/usr/bin/env python3
"""The one flat boat (addendum 009, the rule on the boat): the two boat solids against the paths. Seen from above.
Usage: measure_boat_009.py <layout.json> [<layout.json> ...]"""
import json, math, sys

def pt_seg(p, a, b):
    dx, dz = b[0]-a[0], b[1]-a[1]; l2 = dx*dx+dz*dz
    k = 0.0 if l2 == 0 else max(0.0, min(1.0, ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l2))
    return math.hypot(p[0]-(a[0]+k*dx), p[1]-(a[1]+k*dz))
def signed_box(p, r):
    (x0, x1, z0, z1) = r
    dx = max(x0-p[0], 0, p[0]-x1); dz = max(z0-p[1], 0, p[1]-z1)
    if dx > 0 or dz > 0: return math.hypot(dx, dz)
    return -min(p[0]-x0, x1-p[0], p[1]-z0, z1-p[1])
def seg_box(a, b, r, n=20000):
    """Least signed distance of a leg's line to a box (negative: the line runs inside), by 20,000 steps."""
    return min((signed_box((a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n), r), k/n) for k in range(n+1))
def box_box(r, s):
    dx = max(s[0]-r[1], r[0]-s[1], 0); dz = max(s[2]-r[3], r[2]-s[3], 0)
    return math.hypot(dx, dz)
def xz(p): return (p[0], p[2])

for f in sys.argv[1:]:
    L = json.load(open(f, encoding='utf-8')); print('==', f)
    A = {a['id']: a for a in L['areas']}
    def solid(i, n):
        s = [s for s in A[i]['solids'] if s['name'] == n]; assert len(s) == 1, (i, n); return s[0]
    def rect(s):
        assert (s.get('turn_y_deg') or 0) == 0, s['name']
        return (s['centre'][0]-s['size'][0]/2, s['centre'][0]+s['size'][0]/2, s['centre'][2]-s['size'][2]/2, s['centre'][2]+s['size'][2]/2)
    w, b1 = solid('9', 'Flat boat, waiting'), solid('1', 'Flat boat')
    for s in (w, b1):
        print(s['name'], 'centre', s['centre'], 'size', s['size'], 'turn', s.get('turn_y_deg'), 'kind', s['kind'], 'moves', s.get('moves'), 'y', round(s['centre'][1]-s['size'][1]/2, 3), 'to', round(s['centre'][1]+s['size'][1]/2, 3))
        print('   box x %.2f to %.2f, z %.2f to %.2f' % rect(s)); print('   note:', s['note']); print('   other keys:', {k: v for k, v in s.items() if k not in ('name', 'centre', 'size', 'note', 'kind', 'shape', 'turn_y_deg', 'moves', 'basis')})
    rw, r1 = rect(w), rect(b1)
    # 1. the way in (every area but 9; the side room too) against "Flat boat, waiting"
    rows = []
    for i, a in A.items():
        if i == '9': continue
        P = a.get('path') or []
        for k in range(len(P)-1):
            d, sh = seg_box(xz(P[k]['p']), xz(P[k+1]['p']), rw)
            rows.append((d, i, k, P[k]['p'], P[k+1]['p'], sh))
    ids = [i for i in A if i != '9']
    # the legs that join one area's last point to the next area's first (the way in is the areas' paths chained)
    chain = [i for i in ids if i != '7a']
    for u, v in zip(chain, chain[1:]):
        if A[u].get('path') and A[v].get('path'):
            d, sh = seg_box(xz(A[u]['path'][-1]['p']), xz(A[v]['path'][0]['p']), rw)
            rows.append((d, u+' to '+v, -1, A[u]['path'][-1]['p'], A[v]['path'][0]['p'], sh))
    rows.sort()
    print('1. way in against "Flat boat, waiting": the five nearest legs (distance of the leg\'s line to the box; less 0.2 for the body)')
    for r in rows[:5]: print('   %+.3f (body %+.3f)  area %s leg from index %s  %s -> %s at share %.2f' % (r[0], r[0]-0.2, r[1], r[2], r[3], r[4], r[5]))
    # heights there
    # 2. the landing's "Flat boat" at rest against the escape: path points, the boat's line, the boat's box at the line's end
    P9 = A['9']['path']
    print('2. the landing\'s "Flat boat" box against the escape')
    d = sorted((signed_box(xz(p['p']), r1), k, p['p']) for k, p in enumerate(P9))
    for x in d[:3]: print('   escape path point %d %s: %.3f m from the box' % (x[1], x[2], x[0]))
    ln = w['line']
    dl = sorted((seg_box(xz(ln[k]), xz(ln[k+1]), r1)[0], k) for k in range(len(ln)-1))
    print('   the boat\'s line (its centre): least %.3f m from the box, on its leg %d; its end %s is %.3f m from the box' % (dl[0][0], dl[0][1], ln[-1], signed_box(xz(ln[-1]), r1)))
    e = xz(ln[-1]); hx, hz = w['size'][0]/2, w['size'][2]/2
    print('   the waiting boat\'s box, unturned, centred on the line\'s end: %.3f m from the landing boat\'s box' % box_box((e[0]-hx, e[0]+hx, e[1]-hz, e[1]+hz), r1))
    # turned along the last leg: corners
    a, b = xz(ln[-2]), xz(ln[-1]); h = math.atan2(b[0]-a[0], b[1]-a[1]); c, s_ = math.cos(h), math.sin(h)
    cs = [(e[0]+ox*c+oz*s_, e[1]-ox*s_+oz*c) for ox in (-hx, hx) for oz in (-hz, hz)]
    # corners against the box, and the box's corners against the turned box's edges
    edges = [(cs[0], cs[1]), (cs[1], cs[3]), (cs[3], cs[2]), (cs[2], cs[0])]
    r1c = [(r1[0], r1[2]), (r1[1], r1[2]), (r1[1], r1[3]), (r1[0], r1[3])]
    dd = min([signed_box(q, r1) for q in cs] + [pt_seg(q, u, v) for q in r1c for u, v in edges])
    print('   the same box turned along the line\'s last leg (heading %.1f deg from +z): corners %s; %.3f m from the landing boat\'s box' % (math.degrees(h), [(round(x, 2), round(z, 2)) for x, z in cs], dd))
    print('   area 9 bounds', A['9']['bounds'], '; area 1 bounds', A['1']['bounds'])
    print('   area 9 "boat":', A['9'].get('boat'))

#!/usr/bin/env python3
"""The other solids of area 9 on the way in (addendum 009, rule 12): the falling blocks' box over the hall's path, and the
second alligator's box at rest against the wading path. Seen from above. A box's turn is read as the layout's other turned
boxes are: its long (z) axis lies along (sin t, cos t), so the second animal's box lies along its own line.
Usage: measure_area9_009.py <layout.json> [<layout.json> ...]"""
import json, math, sys

def xz(p): return (p[0], p[2])
def corners(s):
    t = math.radians(s.get('turn_y_deg') or 0); c, n = math.cos(t), math.sin(t)
    hx, hz = s['size'][0]/2, s['size'][2]/2; cx, cz = s['centre'][0], s['centre'][2]
    return [(cx + ox*c + oz*n, cz - ox*n + oz*c) for ox, oz in ((-hx, -hz), (hx, -hz), (hx, hz), (-hx, hz))]
def pt_seg(p, a, b):
    dx, dz = b[0]-a[0], b[1]-a[1]; l2 = dx*dx + dz*dz
    k = 0.0 if l2 == 0 else max(0.0, min(1.0, ((p[0]-a[0])*dx + (p[1]-a[1])*dz)/l2))
    return math.hypot(p[0]-(a[0]+k*dx), p[1]-(a[1]+k*dz))
def inside(p, r):
    """Depth of a point inside a turned box (more than 0 inside), else less than 0."""
    d = []
    for i in range(4):
        a, b = r[i], r[(i+1) % 4]; ex, ez = b[0]-a[0], b[1]-a[1]; l = math.hypot(ex, ez)
        d.append(((p[0]-a[0])*(-ez) + (p[1]-a[1])*ex)/l)
    return min(d) if all(x >= 0 for x in d) else (min(-x for x in d) if all(x <= 0 for x in d) else -1)
def pt_box(p, r):
    """Signed distance of a point to a turned box: less than 0 inside, by its depth."""
    dp = inside(p, r)
    return -dp if dp > 0 else min(pt_seg(p, r[i], r[(i+1) % 4]) for i in range(4))
def leg_box(a, b, r, n=20000):
    return min((pt_box((a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n), r), k/n) for k in range(n+1))

for f in sys.argv[1:]:
    L = json.load(open(f, encoding='utf-8')); print('==', f)
    A = {a['id']: a for a in L['areas']}
    def solid(i, n):
        s = [s for s in A[i]['solids'] if s['name'] == n]; assert len(s) == 1, (i, n); return s[0]
    # ---- 1. "Falling blocks in the hall" over the way in's path in the hall (area 6)
    fb = solid('9', 'Falling blocks in the hall'); r = corners(fb)
    y0, y1 = fb['centre'][1]-fb['size'][1]/2, fb['centre'][1]+fb['size'][1]/2
    print('1. "Falling blocks in the hall": turn %s; x %.2f to %.2f, y %.2f to %.2f, z %.2f to %.2f; travel %s; kind %s; moves %s' % (
        fb.get('turn_y_deg'), min(q[0] for q in r), max(q[0] for q in r), y0, y1, min(q[1] for q in r), max(q[1] for q in r), fb.get('travel'), fb['kind'], fb.get('moves')))
    P = A['6']['path']
    for k in range(len(P)-1):
        d, sh = leg_box(xz(P[k]['p']), xz(P[k+1]['p']), r)
        ya = P[k]['p'][1] + (P[k+1]['p'][1]-P[k]['p'][1])*sh
        print('   area 6 leg %d to %d %s -> %s: line %+.4f m from the box (less than 0: under it), at share %.3f, path y %.2f there; box foot %.2f m over the path; over the eye (%.2f) %.2f m' % (
            k, k+1, P[k]['p'], P[k+1]['p'], d, sh, ya, y0-ya, L['eye_height_m'], y0-ya-L['eye_height_m']))
    print('   area 6 bounds', A['6']['bounds'], '; area 9 path points in the hall:', [(k, p['p']) for k, p in enumerate(A['9']['path']) if A['6']['bounds']['min'][2] <= p['p'][2] <= A['6']['bounds']['max'][2]])
    P9 = A['9']['path']
    for k in range(len(P9)-1):
        d, sh = leg_box(xz(P9[k]['p']), xz(P9[k+1]['p']), r)
        if d < 1: print('   escape leg %d to %d: line %+.4f m from the box' % (k, k+1, d))
    # ---- 2. the second animal's box at rest against the way in's path (areas 2, 2a, 3 and the legs that join them)
    al = solid('9', 'Alligators scattering from the wave'); ra = corners(al)
    print('2. "Alligators scattering from the wave": centre %s size %s turn %s; corners %s' % (al['centre'], al['size'], al.get('turn_y_deg'), [(round(x, 2), round(z, 2)) for x, z in ra]))
    ln = al['line']; print('   its line heads %.1f deg from +z (atan2 of x and z)' % math.degrees(math.atan2(ln[1][0]-ln[0][0], ln[1][2]-ln[0][2])))
    rows = []
    chain = ['1', '2', '2a', '3']
    for i in chain:
        Pi = A[i]['path']
        for k in range(len(Pi)-1):
            d, sh = leg_box(xz(Pi[k]['p']), xz(Pi[k+1]['p']), ra); rows.append((d, 'area %s leg %d to %d' % (i, k, k+1), Pi[k]['p'], Pi[k+1]['p'], sh))
    for u, v in zip(chain, chain[1:]):
        d, sh = leg_box(xz(A[u]['path'][-1]['p']), xz(A[v]['path'][0]['p']), ra); rows.append((d, 'area %s last to area %s first' % (u, v), A[u]['path'][-1]['p'], A[v]['path'][0]['p'], sh))
    rows.sort()
    for x in rows[:4]: print('   %.4f m (less 0.2 for the body: %.4f)  %s  %s -> %s at share %.3f' % (x[0], x[0]-0.2, x[1], x[2], x[3], x[4]))
    un = dict(al); un['turn_y_deg'] = 0; ru = corners(un)
    print('   the same box unturned: %.4f m from the nearest leg; turned the other way: %.4f m' % (
        min(leg_box(xz(a), xz(b), ru)[0] for a, b in [(A['2a']['path'][k]['p'], A['2a']['path'][k+1]['p']) for k in range(3)]),
        min(leg_box(xz(a), xz(b), corners(dict(al, turn_y_deg=-al['turn_y_deg'])))[0] for a, b in [(A['2a']['path'][k]['p'], A['2a']['path'][k+1]['p']) for k in range(3)])))
    print('   box y %.2f to %.2f; the water of the crossing: %s' % (al['centre'][1]-al['size'][1]/2, al['centre'][1]+al['size'][1]/2,
          [(s['name'], s['centre'][1]+s['size'][1]/2) for s in A['2a']['solids'] if s['kind'] == 'water']))
    # ---- 3. the big one: where line_2 starts against the end of the line of area 1
    a1 = solid('1', 'Alligator (wake)'); l1 = a1['line']; e, b = l1[-1], l1[-2]
    u = ((e[0]-b[0])/math.dist(xz(b), xz(e)), (e[2]-b[2])/math.dist(xz(b), xz(e)))
    tail = (e[0]-u[0]*a1['size'][2], e[2]-u[1]*a1['size'][2]); s2 = al['line_2'][0]
    print('3. area 1 "Alligator (wake)": line ends %s; one body length (%.1f m) back along its last leg: [%.3f, %.3f]; line_2 starts %s: %.4f m from the end, %.4f m from that place' % (
        e, a1['size'][2], tail[0], tail[1], s2, math.dist(xz(e), xz(s2)), math.dist(tail, xz(s2))))
    d = sorted((pt_seg(xz(e), xz(A['2a']['path'][k]['p']), xz(A['2a']['path'][k+1]['p'])), k) for k in range(3))
    print('   the end of the line of area 1 stands %.3f m from the wading path (leg %d)' % d[0])

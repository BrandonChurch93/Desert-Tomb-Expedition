#!/usr/bin/env python3
"""Clearances, seen from above, of the lines of moving things and of the walker's path in a Swamp layout.
Usage: clear.py <layout.json> [--path] [--lines]"""
import json, math, sys

def seg_pt(a, b, p):
    ax, az = a; bx, bz = b; px, pz = p
    dx, dz = bx-ax, bz-az
    L2 = dx*dx+dz*dz
    k = 0 if L2 == 0 else max(0, min(1, ((px-ax)*dx+(pz-az)*dz)/L2))
    cx, cz = ax+dx*k, az+dz*k
    return math.hypot(px-cx, pz-cz), k

def box_corners(s):
    cx, cy, cz = s['centre']; sx, sy, sz = s['size']
    t = math.radians(s.get('turn_y_deg') or 0)
    out = []
    for ux, uz in ((-1,-1),(1,-1),(1,1),(-1,1)):
        lx, lz = ux*sx/2, uz*sz/2
        # turn about y (sign does not matter for a clearance to a symmetric box only if applied the same way; use the layout's: +turn turns +x toward -z?)
        x = lx*math.cos(t)+lz*math.sin(t)
        z = -lx*math.sin(t)+lz*math.cos(t)
        out.append((cx+x, cz+z))
    return out

def seg_seg(a, b, c, d):
    # distance between two segments in 2D
    def ccw(p, q, r): return (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    if (ccw(a,b,c)*ccw(a,b,d) < 0) and (ccw(c,d,a)*ccw(c,d,b) < 0): return 0.0
    return min(seg_pt(a,b,c)[0], seg_pt(a,b,d)[0], seg_pt(c,d,a)[0], seg_pt(c,d,b)[0])

def inside_poly(p, poly):
    x, z = p; n = len(poly); inside = False
    for i in range(n):
        x1, z1 = poly[i]; x2, z2 = poly[(i+1) % n]
        if (z1 > z) != (z2 > z) and x < (x2-x1)*(z-z1)/(z2-z1)+x1: inside = not inside
    return inside

def dist_seg_solid(a, b, s):
    """Distance from segment a-b to the solid's footprint (0 if it cuts it)."""
    if s['shape'] == 'cylinder' and s.get('axis', 'y') == 'y':
        d, _ = seg_pt(a, b, (s['centre'][0], s['centre'][2]))
        return max(0.0, d - s['size'][0]/2)
    poly = box_corners(s)
    if inside_poly(a, poly) or inside_poly(b, poly): return 0.0
    return min(seg_seg(a, b, poly[i], poly[(i+1) % 4]) for i in range(4))

def y_range(s):
    cy = s['centre'][1]; h = s['size'][1]
    return cy-h/2, cy+h/2

def check_line(L, pts, half, ylo, yhi, kinds, areas, skip=(), label=''):
    rows = []
    for a in L['areas']:
        if a['id'] not in areas: continue
        for s in a['solids']:
            if s['kind'] not in kinds or s['name'] in skip: continue
            lo, hi = y_range(s)
            if hi < ylo or lo > yhi: continue
            best = min((dist_seg_solid((pts[i-1][0], pts[i-1][2]), (pts[i][0], pts[i][2]), s), i) for i in range(1, len(pts)))
            rows.append((best[0]-half, best[1], a['id'], s['kind'], s['name']))
    rows.sort()
    return rows

if __name__ == '__main__':
    L = json.load(open(sys.argv[1]))
    water = L['water_level_y']
    if '--lines' in sys.argv or len(sys.argv) == 2:
        for a in L['areas']:
            for s in a['solids']:
                for key in ('line', 'line_2'):
                    if key in s:
                        pts = s[key]
                        half = s['size'][0]/2
                        ylo, yhi = pts[0][1]-s['size'][1], pts[0][1]+0.2
                        areas = {'1','2','2a','3','9'}
                        rows = check_line(L, pts, half, ylo, yhi, {'pillar','tree','statue','prop','wall','plinth','platform','step'}, areas, skip=(s['name'],))
                        length = sum(math.hypot(pts[i][0]-pts[i-1][0], pts[i][2]-pts[i-1][2]) for i in range(1, len(pts)))
                        print(f"== {s['name']} [{key}] in area {a['id']}: {len(pts)} corners, {length:.1f} m, half width {half}")
                        for r in rows[:14]:
                            print(f"   clear {r[0]:+.2f} m  seg {r[1]}  area {r[2]} {r[3]:8s} {r[4]}")
    if '--path' in sys.argv:
        half = 0.2
        allpts = []
        for a in L['areas']:
            for i, p in enumerate(a.get('path') or []):
                allpts.append((a['id'], i, p['p']))
        print('== the walker\'s path, body half width', half)
        out = []
        for j in range(1, len(allpts)):
            (ida, ia, pa), (idb, ib, pb) = allpts[j-1], allpts[j]
            if ida in ('7a','9') or idb in ('7a','9'):
                if ida != idb: continue
            for a in L['areas']:
                if a['id'] not in (ida, idb): continue
                for s in a['solids']:
                    if s['kind'] in ('water','floor','platform','step','root','void','roof','ceiling','light','sky'): continue
                    lo, hi = y_range(s)
                    feet = min(pa[1], pb[1]); head = max(pa[1], pb[1]) + 1.75
                    if hi <= feet + 0.05 or lo >= head: continue
                    d = dist_seg_solid((pa[0], pa[2]), (pb[0], pb[2]), s) - half
                    out.append((d, f"{ida}:{ia}->{idb}:{ib}", a['id'], s['kind'], s['name'], bool(s.get('moves'))))
        out.sort()
        for r in out[:40]:
            print(f"   clear {r[0]:+.2f} m  {r[1]:14s} area {r[2]} {r[3]:8s} {'MOVES ' if r[5] else ''}{r[4]}")

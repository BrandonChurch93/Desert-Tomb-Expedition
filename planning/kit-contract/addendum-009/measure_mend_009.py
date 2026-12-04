#!/usr/bin/env python3
"""The mender's own measures for addendum 009, after the reader's report. Plan view (seen from above) unless said.
Usage: measure_mend_009.py <layout after.json> <layout before.json> [--json <out>]
Nothing is copied from the reader's scripts; the geometry is written out here."""
import json, math, sys

after = json.load(open(sys.argv[1], encoding='utf-8'))
before = json.load(open(sys.argv[2], encoding='utf-8'))
OUT = {}

def area(L, i): return [a for a in L['areas'] if a['id'] == i][0]
def solid(L, i, n):
    f = [s for s in area(L, i)['solids'] if s['name'] == n]
    assert len(f) == 1, (i, n, len(f)); return f[0]
def keep(L, i, n):
    f = [s for s in area(L, i)['walk_keep_out'] if s['name'] == n]
    assert len(f) == 1, (i, n); return f[0]

# ---------- plain 2D geometry ----------
def pt_seg(p, a, b):
    dx, dz = b[0]-a[0], b[1]-a[1]; l2 = dx*dx+dz*dz
    k = 0.0 if l2 == 0 else max(0.0, min(1.0, ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l2))
    return math.hypot(p[0]-(a[0]+k*dx), p[1]-(a[1]+k*dz))
def cross(o, p, q): return (p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0])
def seg_seg(a, b, c, d):
    d1, d2, d3, d4 = cross(c, d, a), cross(c, d, b), cross(a, b, c), cross(a, b, d)
    if d1*d2 < 0 and d3*d4 < 0: return 0.0
    return min(pt_seg(a, c, d), pt_seg(b, c, d), pt_seg(c, a, b), pt_seg(d, a, b))
def rect(s):
    """Corners of a box solid seen from above. Every box used below has turn_y_deg 0 (asserted)."""
    assert (s.get('turn_y_deg') or 0) == 0, s['name']
    cx, cz = s['centre'][0], s['centre'][2]; hx, hz = s['size'][0]/2, s['size'][2]/2
    return [(cx-hx, cz-hz), (cx+hx, cz-hz), (cx+hx, cz+hz), (cx-hx, cz+hz)]
def rect_minmax(k):
    return [(k['min'][0], k['min'][2]), (k['max'][0], k['min'][2]), (k['max'][0], k['max'][2]), (k['min'][0], k['max'][2])]
def in_rect(p, r):
    xs = [q[0] for q in r]; zs = [q[1] for q in r]
    return min(xs) < p[0] < max(xs) and min(zs) < p[1] < max(zs)
def seg_rect(a, b, r):
    if in_rect(a, r) or in_rect(b, r): return -min_depth(a, b, r)
    return min(seg_seg(a, b, r[i], r[(i+1) % 4]) for i in range(4))
def min_depth(a, b, r):
    return 0.0
def rect_rect(r1, r2):
    if any(in_rect(p, r2) for p in r1) or any(in_rect(p, r1) for p in r2): return 0.0
    return min(seg_seg(r1[i], r1[(i+1) % 4], r2[j], r2[(j+1) % 4]) for i in range(4) for j in range(4))
def xz(p): return (p[0], p[2])
def plen(pts): return sum(math.dist(pts[i], pts[i+1]) for i in range(len(pts)-1))

BODY = 0.2  # half of walk.bodyWidthM 0.4

# ---------- finding 1: the boat as its box along line_in ----------
a1 = area(after, '1'); fb = solid(after, '1', 'Flat boat'); fb0 = solid(before, '1', 'Flat boat')
assert fb['size'] == [1.2, 0.45, 4.5] and fb['centre'] == fb0['centre'] and fb['size'] == fb0['size']
li = fb['line_in']; assert li[0][0] == li[1][0] and li[1][0] == fb['centre'][0] and li[1][2] == fb['centre'][2]
hx, hz = fb['size'][0]/2, fb['size'][2]/2
def boat_rect(c): return [(c[0]-hx, c[1]-hz), (c[0]+hx, c[1]-hz), (c[0]+hx, c[1]+hz), (c[0]-hx, c[1]+hz)]
swept = [(li[0][0]-hx, li[1][2]-hz), (li[0][0]+hx, li[1][2]-hz), (li[0][0]+hx, li[0][2]+hz), (li[0][0]-hx, li[0][2]+hz)]  # straight along z, no turn
rest = boat_rect(xz(li[1]))
rows = []
for s in a1['solids']:
    if s['name'] in ('Flat boat',) or s['kind'] in ('water', 'floor', 'light', 'sky', 'void') or s.get('moves'): continue
    if s['shape'] == 'cylinder':
        c = xz(s['centre']); r = s['size'][0]/2
        def d(poly): return 0.0 if in_rect(c, poly) else max(0.0, min(pt_seg(c, poly[i], poly[(i+1) % 4]) for i in range(4))-r)
        rows.append((d(swept), d(rest), s['name'], s['kind']))
    else:
        if (s.get('turn_y_deg') or 0) != 0:
            # turned box: take its bounding circle as a safe least figure
            c = xz(s['centre']); r = math.hypot(s['size'][0], s['size'][2])/2
            def d(poly): return max(0.0, min(pt_seg(c, poly[i], poly[(i+1) % 4]) for i in range(4))-r)
            rows.append((d(swept), d(rest), s['name']+' (turned; as its bounding circle)', s['kind']))
        else:
            rows.append((rect_rect(swept, rect(s)), rect_rect(rest, rect(s)), s['name'], s['kind']))
rows.sort()
print('F1 boat box along line_in (least over the whole glide | at the rest), nearest five:')
for r in rows[:5]: print(f'   {r[0]:+.3f} | {r[1]:+.3f}  {r[3]:8s} {r[2]}')
post = [r for r in rows if r[2].startswith('Near mooring post')][0]; plat = [r for r in rows if r[2] == 'Landing platform of the dock'][0]
OUT['boat_post_along'], OUT['boat_post_rest'] = round(post[0], 3), round(post[1], 3)
OUT['boat_platform_along'], OUT['boat_platform_rest'] = round(plat[0], 3), round(plat[1], 3)
OUT['line_in_m'] = round(plen(li), 3)
# the centre line less half the width (the old figure)
pc = xz(solid(after, '1', 'Near mooring post (machete stuck in its top, iron hook with the lantern)')['centre'])
print('   old figure: centre line to the post', round(pt_seg(pc, xz(li[0]), xz(li[1])), 3), 'less 0.1 half post, less 0.6 half boat =', round(pt_seg(pc, xz(li[0]), xz(li[1]))-0.1-0.6, 3))
print('   boat entry (centre, size) the same before and after the pass:', fb['centre'] == fb0['centre'] and fb['size'] == fb0['size'])
pl = solid(after, '1', 'Landing platform of the dock')
print('   heights: boat y', fb['centre'][1]-fb['size'][1]/2, 'to', fb['centre'][1]+fb['size'][1]/2, '; platform y', pl['centre'][1]-pl['size'][1]/2, 'to', pl['centre'][1]+pl['size'][1]/2)

# ---------- finding 10: the alligator of the arrival ----------
ag = solid(after, '1', 'Alligator (wake)')
lb = ag['line_before']; rs = ag['centre']; assert xz(ag['line'][0]) == xz(rs)
OUT['line_before_m'] = round(plen(lb), 3)
OUT['under_to_rest_m'] = round(math.dist(xz(lb[1]), xz(rs)), 2)
bow = (fb['centre'][0], fb['centre'][2]-hz)
OUT['rest_from_bow_m'] = round(math.dist(bow, xz(rs)), 2)
OUT['rest_from_boat_centre_m'] = round(math.dist(xz(fb['centre']), xz(rs)), 2)
bowrect_d = min(pt_seg(xz(rs), rest[i], rest[(i+1) % 4]) for i in range(4))
OUT['rest_from_boat_box_m'] = round(bowrect_d, 2)
p11 = a1['path'][1]; OUT['path_1_1'] = p11['p']; OUT['path_1_1_note'] = p11['note']
OUT['rest_from_1_1_m'] = round(math.dist(xz(p11['p']), xz(rs)), 2)
print('F10', {k: OUT[k] for k in ('line_before_m', 'under_to_rest_m', 'rest_from_bow_m', 'rest_from_boat_centre_m', 'rest_from_boat_box_m', 'rest_from_1_1_m', 'path_1_1', 'path_1_1_note')})
# line_before against every static solid of area 1, and against the boat gliding in
lbrows = []
for s in a1['solids']:
    if s['name'] == 'Alligator (wake)' or s['kind'] in ('water', 'floor', 'light', 'sky', 'void') or s.get('moves'): continue
    if s['shape'] == 'cylinder': dd = max(0.0, pt_seg(xz(s['centre']), xz(lb[0]), xz(lb[1]))-s['size'][0]/2)
    else:
        c = xz(s['centre']); r = math.hypot(s['size'][0], s['size'][2])/2
        dd = max(0.0, pt_seg(c, xz(lb[0]), xz(lb[1]))-r)
    lbrows.append((dd-ag['size'][0]/2, s['name']))
lbrows.sort(); print('   line_before, least to a static solid (alligator 0.9 across, solids as bounding circles):', round(lbrows[0][0], 2), lbrows[0][1])
OUT['line_before_least_static_m'] = round(lbrows[0][0], 2)
# where line_before crosses the boat's x, against the stern at the glide's start
t = (li[0][0]-lb[0][0])/(lb[1][0]-lb[0][0]); zc = lb[0][2]+t*(lb[1][2]-lb[0][2])
OUT['line_before_behind_stern_start_m'] = round(zc-(li[0][2]+hz), 2)
print('   crosses x', li[0][0], 'at z', round(zc, 3), '; stern at the glide\'s start z', li[0][2]+hz, '; behind it', OUT['line_before_behind_stern_start_m'])

# ---------- finding 5 and 11: the wave by the boat's metres ----------
b9 = solid(after, '9', 'Flat boat, waiting'); w = solid(after, '9', 'The wave')
line = [xz(p) for p in b9['line']]; seg = [math.dist(line[i], line[i+1]) for i in range(len(line)-1)]; tot = sum(seg)
half9 = b9['size'][2]/2
def at(m):
    m = max(0.0, min(tot, m)); i = 0
    while i < len(seg)-1 and m > seg[i]: m -= seg[i]; i += 1
    k = m/seg[i]; A, B = line[i], line[i+1]; return (A[0]+(B[0]-A[0])*k, A[1]+(B[1]-A[1])*k)
f0 = w['centre'][2]+w['size'][2]/2; tr = w['travel'][2]
def front(m): return f0+tr*m/tot
def meet(off):
    lo, hi = 0.0, tot
    for _ in range(200):
        mid = (lo+hi)/2
        if front(mid) < at(mid)[1]+off: lo = mid
        else: hi = mid
    return lo
SPEED = 1.3
m_meet, m_leave = meet(-half9), meet(half9)
look_from = seg[0]+seg[1]  # the path's last look back is at the boat line's third corner
p916 = area(after, '9')['path'][16]; assert xz(p916['p']) == line[2] and p916['stop_s'] == 6, p916
look_to = look_from+6*SPEED
OUT.update(boat_line_m=round(tot, 4), front_start_z=f0, wave_top_y=w['centre'][1]+w['size'][1]/2,
           m_meet=round(m_meet, 3), m_leave=round(m_leave, 3), t_meet=round(m_meet/SPEED, 2), z_meet=round(front(m_meet), 2), z_leave=round(front(m_leave), 2),
           look_from=round(look_from, 3), look_to=round(look_to, 3), t_look_end=round(look_to/SPEED, 2),
           m_causeway_from=round((4-f0)*tot/tr, 2), m_causeway_to=round((20-f0)*tot/tr, 2),
           front_at_10_5=round(front(10.5), 3), t_10_5=round(10.5/SPEED, 2), off_end_at_10_5=round(at(10.5)[1]-half9-front(10.5), 3), boat_centre_z_at_10_5=round(at(10.5)[1], 3),
           wave_speed=round(tr/(tot/SPEED), 3), t_end=round(tot/SPEED, 2), front_end_z=round(front(tot), 2),
           speed_bound=round((m_meet-look_from)/6, 4), stretch_m=round(m_meet-look_from, 3))
print('F5/F11', {k: OUT[k] for k in ('boat_line_m', 'front_start_z', 'wave_top_y', 'm_causeway_from', 'm_causeway_to', 'front_at_10_5', 't_10_5', 'off_end_at_10_5', 'boat_centre_z_at_10_5', 'm_meet', 't_meet', 'z_meet', 'm_leave', 'z_leave', 'look_from', 'look_to', 't_look_end', 'wave_speed', 't_end', 'front_end_z', 'stretch_m', 'speed_bound')})
al = solid(after, '9', 'Alligators scattering from the wave')
for k in ('line', 'line_2'):
    e = al[k][-1]; m = (e[2]-f0)*tot/tr
    OUT['scatter_'+k] = dict(start=al[k][0], end=e, len=round(plen(al[k]), 2), front_at_end_boat_m=round(m, 2), t=round(m/SPEED, 1))
    print('   scatter', k, OUT['scatter_'+k])
a8 = [a for a in before['areas'] if a['id'] == '9'][0]
assert solid(before, '9', 'Alligators scattering from the wave')['line'] == al['line'] and solid(before, '9', 'Alligators scattering from the wave')['line_2'] == al['line_2']

# ---------- finding 8: the flooded room ----------
A7, B7 = area(after, '7'), area(before, '7'); A9, B9 = area(after, '9'), area(before, '9')
def ring_d(p, s, pulled=False):
    c = list(xz(s['centre']))
    if pulled: c = [c[0]+s['travel'][0], c[1]+s['travel'][2]]
    return math.hypot(p[0]-c[0], p[1]-c[1])-s['size'][0]/2-BODY
def leg_ring(a, b, s): return pt_seg(xz(s['centre']), a, b)-s['size'][0]/2-BODY
def leg_box(a, b, s):
    r = rect(s)
    if in_rect(a, r) or in_rect(b, r): return None
    return min(seg_seg(a, b, r[i], r[(i+1) % 4]) for i in range(4))-BODY
def leg_keep(a, b, k):
    r = rect_minmax(k)
    return min(seg_seg(a, b, r[i], r[(i+1) % 4]) for i in range(4))-BODY
headL = 'Carved head on the back wall, left (ring)'; ringL = 'Ring, back wall left head'; ringR = 'Ring, back wall right head'; ringF = 'Ring, right wall far head (half in the water)'
for L, nm in ((before, 'before'), (after, 'after')):
    P7 = [xz(p['p']) for p in area(L, '7')['path']]
    OUT['leg77_78_headL_'+nm] = round(leg_box(P7[7], P7[8], solid(L, '7', headL)), 3)
    OUT['leg77_78_ringL_'+nm] = round(leg_ring(P7[7], P7[8], solid(L, '7', ringL)), 3)
    OUT['leg76_77_headL_'+nm] = round(leg_box(P7[6], P7[7], solid(L, '7', headL)), 3)
    OUT['pt77_ringL_rest_'+nm] = round(ring_d(P7[7], solid(L, '7', ringL)), 3)
    OUT['pt77_ringL_pulled_'+nm] = round(ring_d(P7[7], solid(L, '7', ringL), True), 3)
    OUT['pt75_ringF_rest_'+nm] = round(ring_d(P7[5], solid(L, '7', ringF)), 3)
    OUT['pt76_ringR_rest_'+nm] = round(ring_d(P7[6], solid(L, '7', ringR)), 3)
    OUT['pt75_ringF_pulled_'+nm] = round(ring_d(P7[5], solid(L, '7', ringF), True), 3)
    OUT['pt76_ringR_pulled_'+nm] = round(ring_d(P7[6], solid(L, '7', ringR), True), 3)
    P9 = [xz(p['p']) for p in area(L, '9')['path']]
    kf = keep(L, '7', 'Deep pool, far part, with its kerb')
    OUT['escape_far_pool_'+nm] = round(min(leg_keep(P9[i], P9[i+1], kf) for i in range(2, 5)), 3)
    OUT['wayin_far_pool_'+nm] = round(min(leg_keep(P7[i], P7[i+1], kf) for i in range(4, 8)), 3)
    OUT['way_in_m_'+nm] = round(plen([p['p'] for a in L['areas'] if a['id'] not in ('9', '7a') for p in a['path']]), 4)   # the areas' paths chained, without the side room
    OUT['escape_foot_m_'+nm] = round(plen([p['p'] for p in area(L, '9')['path']][:15]), 4)
for k in ('pt75_ringF_rest', 'pt76_ringR_rest'): assert OUT[k+'_before'] == OUT[k+'_after'], k
assert A7['path'][5] == B7['path'][5] and A7['path'][6] == B7['path'][6]
print('F8', {k: v for k, v in OUT.items() if any(k.startswith(x) for x in ('leg7', 'pt7', 'escape_', 'wayin_', 'way_in'))})
# every static wall and carved head (kind wall or statue, moves false) of area 7 against the legs through the three moved points
def static_rows(L, legs):
    out = []
    for s in area(L, '7')['solids']:
        if s['kind'] not in ('wall', 'statue') or s.get('moves'): continue
        lo, hi = s['centre'][1]-s['size'][1]/2, s['centre'][1]+s['size'][1]/2
        if hi <= -2.2+0.05 or lo >= -2.2+1.75: continue   # wholly under his feet or over his head
        if (s.get('turn_y_deg') or 0) != 0: continue      # the two turned ones lie in the pool, under the ledge's floor
        for lab, a, b in legs:
            dd = leg_box(a, b, s)
            out.append((dd if dd is not None else -9, lab, s['name']))
    out.sort(); return out
for L, nm in ((before, 'before'), (after, 'after')):
    P7 = [xz(p['p']) for p in area(L, '7')['path']]; P9 = [xz(p['p']) for p in area(L, '9')['path']]
    legs = [('7:6 to 7:7', P7[6], P7[7]), ('7:7 to 7:8', P7[7], P7[8]), ('9:2 to 9:3', P9[2], P9[3]), ('9:3 to 9:4', P9[3], P9[4]), ('9:4 to 9:5', P9[4], P9[5])]
    r = static_rows(L, legs)
    print('   ', nm, 'least five, walls and carved heads that do not move, legs through the three points:')
    for x in r[:5]: print(f'      {x[0]:+.3f}  {x[1]:11s} {x[2]}')
    OUT['three_points_least_static_'+nm] = [round(r[0][0], 3), r[0][1], r[0][2]]
    # the escape legs against the rings at rest
    rr = sorted((leg_ring(a, b, solid(L, '7', n)), lab, n) for lab, a, b in legs[2:] for n in (ringL, ringR, ringF))
    print('      escape legs against the rings at rest:', [(round(x[0], 3), x[1], x[2]) for x in rr[:3]])
    OUT['escape_rings_'+nm] = [(round(x[0], 3), x[1], x[2]) for x in rr[:3]]
# the stops 7:5 and 7:6 (not moved) against every wall and carved head that does not move
for idx in (5, 6, 7):
    q = xz(A7['path'][idx]['p']); rr = []
    for s in A7['solids']:
        if s['kind'] not in ('wall', 'statue') or s.get('moves') or (s.get('turn_y_deg') or 0) != 0: continue
        lo, hi = s['centre'][1]-s['size'][1]/2, s['centre'][1]+s['size'][1]/2
        if hi <= -2.2+0.05 or lo >= -2.2+1.75: continue
        r = rect(s); rr.append((min(pt_seg(q, r[i], r[(i+1) % 4]) for i in range(4))-BODY, s['name']))
    rr.sort(); OUT['stop7_%d_least_static' % idx] = [round(rr[0][0], 3), rr[0][1]]
    print('   stop 7:%d' % idx, q, 'least to a wall or head:', round(rr[0][0], 3), rr[0][1], '| same point before:', A7['path'][idx]['p'] == B7['path'][idx]['p'])
print('   rings: moves', [solid(after, '7', n)['moves'] for n in (ringL, ringR, ringF)], 'travel', [solid(after, '7', n)['travel'] for n in (ringL, ringR, ringF)], 'y', [solid(after, '7', n)['centre'][1] for n in (ringL, ringR, ringF)])

# ---------- finding 9: the two rests in the frame of S14's camera ----------
cam = [c for c in A9['cameras'] if c['scene'].startswith('14')][0]
pd = cam['p_with_the_temple_down']; p0 = cam['p']; la = cam['look_at']
drop = p0[1]-pd[1]
la_d = [la[0], la[1]-drop, la[2]]            # the look-at point lowered with the camera, so the pitch is the stored one
fwd = [la_d[i]-pd[i] for i in range(3)]; n = math.sqrt(sum(v*v for v in fwd)); fwd = [v/n for v in fwd]
hn = math.hypot(fwd[0], fwd[2]); head = (fwd[0]/hn, fwd[2]/hn)            # heading in plan
right = (-head[1], head[0])                                              # looking toward -z, +x is to the right
pitch = math.degrees(math.asin(fwd[1]))
vf = cam['vfov_deg']; asp = cam['picture_size'][0]/cam['picture_size'][1]
th = math.tan(math.radians(vf/2)); hf = math.degrees(math.atan(th*asp))*2
# camera axes: right (level), up, forward
r3 = (right[0], 0.0, right[1]); up = (fwd[1]*r3[2]-fwd[2]*r3[1], fwd[2]*r3[0]-fwd[0]*r3[2], fwd[0]*r3[1]-fwd[1]*r3[0])
up = tuple(-u for u in up) if up[1] < 0 else up
OUT['s14'] = dict(p=pd, drop=round(drop, 3), pitch_deg=round(pitch, 2), vfov=vf, hfov=round(hf, 2), hidden=cam['hidden'])
def in_cam(q):
    v = [q[i]-pd[i] for i in range(3)]
    ahead = v[0]*head[0]+v[2]*head[1]; side = v[0]*right[0]+v[2]*right[1]
    zc = sum(v[i]*fwd[i] for i in range(3)); xc = sum(v[i]*r3[i] for i in range(3)); yc = sum(v[i]*up[i] for i in range(3))
    # frame coordinates: 0 at the middle, +-0.5 at the edges (of the width across, of the height up)
    fx = xc/zc/(2*th*asp) if zc > 0 else None; fy = yc/zc/(2*th) if zc > 0 else None
    return dict(ahead=round(ahead, 2), side=round(side, 2), bearing_deg=round(math.degrees(math.atan2(side, ahead)), 1), below_deg=round(math.degrees(math.atan2(-v[1], math.hypot(v[0], v[2]))), 1),
                frame_x=None if fx is None else round(fx, 2), frame_y=None if fy is None else round(fy, 2))
for k, nm in (('line', 'second, near left'), ('line_2', 'big one, right')):
    q = al[k][0]
    OUT['s14_rest_'+k] = in_cam(q); print('F9 rest', nm, q, OUT['s14_rest_'+k])
print('   S14', OUT['s14'], '; half width of view', round(hf/2, 1), 'deg; bottom edge', round(-pitch+vf/2, 1), 'deg under the level')
# the water surface on the camera's own heading: nearest point in frame (finding 17, "about 6.3 m")
below = -pitch+vf/2; OUT['s14_nearest_water_m'] = round((pd[1]-(-1.2))/math.tan(math.radians(below)), 2)
print('   nearest water in frame on the heading:', OUT['s14_nearest_water_m'], 'm (camera', round(pd[1]+1.2, 2), 'm over the water)')

# ---------- finding 17: the spider's rest ----------
A6 = area(after, '6'); sp = [s for s in A6['solids'] if 'pider' in s['name']]
eye = after['eye_height_m']
for s in sp: print('F17 spider solid', s['name'], s['centre'], s['size'])
rest_y = 4.5; rest_z = -27.0; stop_z = -25.6
OUT['spider_deg_at_webs'] = round(math.degrees(math.atan2(rest_y-eye, abs(rest_z-stop_z))), 1)
OUT['spider_deg_at_2_5'] = round(math.degrees(math.atan2(rest_y-eye, 2.5)), 1)
print('   eye', eye, '; rest [0, 4.5, -27.0], stop at the cut webs z -25.6:', OUT['spider_deg_at_webs'], 'deg; at 2.5 m:', OUT['spider_deg_at_2_5'], 'deg')

if '--json' in sys.argv:
    json.dump(OUT, open(sys.argv[sys.argv.index('--json')+1], 'w'), indent=1)

# The manager's check behind the eighth round's ruling on Review stop 1 (both projects): from
# the cameras of the two stills of the look sample, and from the walker's eye along the path
# of the two clips, which solids of OTHER units lie in a straight line of sight? A part of
# another unit that is still a stand-in when the stop is sent would show in the `standins`
# view from there, lit or not, fog or not.
#
# How.
# 1. The two stills. Every solid of world/layout.json, at its rest place, is drawn through each
#    camera as the layout gives it (a pinhole camera: place, look-at point, vertical field of
#    view, up +y), by casting one ray through the middle of every pixel of a 2720 x 1530 picture
#    and keeping the nearest solid it meets. Boxes and cylinders are turned as the layout turns
#    them (about +y, then the layout's tilts, three.js order YXZ; a cylinder lies along the axis
#    the layout names).
# 2. The two clips. From a point every half metre along the layout's path through the look-sample
#    area, at the walker's eye height, rays are cast all round (every degree of bearing, from 30
#    degrees down to 30 degrees up in steps of 2), and each solid of another unit that some ray
#    meets first is listed, with whether it was met looking into the site (toward -z) or back.
#
# Left out, and said in the output: pieces that exist only in the escape; on the Swamp the vine
# curtain, which is cut at the tick of the stills; and every piece the layout marks as a void
# (a hole in a roof, a slot, a shaft: empty space, not a thing that can be in sight). The water
# is taken as a solid sheet: what lies under its surface is not counted. A piece that moves is
# drawn where the layout has it at rest, not where the walk has left it by then.
#
# What this is not: a picture of the built scene. It knows nothing of light or fog: a thing in
# sight here may be black, or lost in fog, in the still. The layout's solids are boxes and
# cylinders, each camera is a fit to its picture, and the builder checks the same thing in the
# scene with the `standins` view (kit/07-QUALITY-BAR.md, Machine checks, Stand-ins).
#
# Usage:
#   python3 stop1_sight.py desert <root of the Desert repo> [folder for the sight maps]
#   python3 stop1_sight.py swamp  <root of the Swamp repo>  [folder for the sight maps]
import json, math, sys
import numpy as np

WHICH = sys.argv[1]
ROOT = sys.argv[2]
OUT = sys.argv[3] if len(sys.argv) > 3 else None
W, H = 2720, 1530

PROJECTS = {
    'desert': {
        'name': 'Desert Tomb Expedition',
        'area': '7',
        'cams': [('S08 (the layout calls its camera P08)', lambda c: c['picture'] == 'P08', 'S08'),
                 ('LOOK', lambda c: c['picture'] == 'LOOK', 'LOOK')],
        'skip_solid': lambda area, s: bool(s.get('only_in')),
        'skip_note': 'pieces the layout marks only_in (they exist only in the escape pictures)',
        'path_end': lambda q: 'scorpion comes out' in q.get('note', ''),
        'path_end_note': 'to the path point where the scorpion comes out (the clips stop before it)',
        'watch': lambda s: s['name'].startswith('Giant scorpion'),
        'watch_name': 'the scorpion where it rests',
    },
    'swamp': {
        'name': 'Swamp Temple Expedition',
        'area': '2',
        'cams': [('S02', lambda c: 'SR2 02 Break' in c['picture'], 'S02'),
                 ('LOOK', lambda c: 'R2 A2' in c['picture'], 'LOOK')],
        'skip_solid': lambda area, s: area == '9' or s['name'].startswith('Vine curtain across the boardwalk'),
        'skip_note': 'the four pieces of area 9 (they exist only in the escape) and the vine curtain across the boardwalk (cut at the tick of the stills)',
        'path_end': None,
        'path_end_note': 'to the broken end',
        'watch': None,
        'watch_name': None,
    },
}
P = PROJECTS[WHICH]
LAYOUT = ROOT.rstrip('/') + '/planning/kit-draft/world/layout.json'
L = json.load(open(LAYOUT))
AREAS = {str(a['id']): a for a in L['areas']}
EYE = L['eye_height_m']


def rot(s):
    ty = math.radians(s.get('turn_y_deg') or 0.0)
    tx = math.radians(s.get('tilt_x_deg') or 0.0)
    tz = math.radians(s.get('tilt_z_deg') or 0.0)
    cy, sy, cx, sx, cz, sz = math.cos(ty), math.sin(ty), math.cos(tx), math.sin(tx), math.cos(tz), math.sin(tz)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Ry @ Rx @ Rz


SOLIDS = []
LEFT_OUT = []
VOIDS = []
for a in L['areas']:
    for s in a['solids']:
        if P['skip_solid'](str(a['id']), s):
            LEFT_OUT.append(s['name'])
            continue
        if s.get('kind') == 'void':
            VOIDS.append(s['name'])
            continue
        R = rot(s)
        h = np.array(s['size'], float) / 2.0
        if s['shape'] == 'cylinder' and s.get('axis', 'y') == 'z':
            # the layout gives [across, across, length along z]: stand the local y axis along z
            R = R @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)
            h = np.array([h[0], h[2], h[1]])
        elif s['shape'] == 'cylinder' and s.get('axis', 'y') == 'x':
            R = R @ np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1]], float)
            h = np.array([h[1], h[0], h[2]])
        SOLIDS.append({'area': str(a['id']), 'unit': a.get('unit'), 'name': s['name'], 'shape': s['shape'],
                       'kind': s.get('kind'), 'c': np.array(s['centre'], float), 'h': h, 'R': R})
AREA_OF = np.array([sd['area'] for sd in SOLIDS] + ['none'])


def hit(sd, o, d):
    """Nearest t > 1e-6 at which rays o + t d (o: 3, d: n x 3) meet the solid; inf where they miss."""
    ol = sd['R'].T @ (o - sd['c'])
    dl = d @ sd['R']
    h = sd['h']
    inf = np.full(dl.shape[0], np.inf)
    with np.errstate(divide='ignore', invalid='ignore'):
        if sd['shape'] == 'box':
            t1 = (-h - ol) / dl
            t2 = (h - ol) / dl
            lo = np.minimum(t1, t2)
            hi = np.maximum(t1, t2)
            par_out = (dl == 0) & ((ol < -h) | (ol > h))
            lo = np.where(dl == 0, -np.inf, lo)
            hi = np.where(dl == 0, np.inf, hi)
            tmin = lo.max(axis=1)
            tmax = hi.min(axis=1)
            ok = (tmax >= tmin) & (tmax > 1e-6) & ~par_out.any(axis=1)
            t = np.where(tmin > 1e-6, tmin, tmax)
            return np.where(ok, t, inf)
        r, hh = h[0], h[1]
        a = dl[:, 0] ** 2 + dl[:, 2] ** 2
        b = ol[0] * dl[:, 0] + ol[2] * dl[:, 2]
        c = ol[0] ** 2 + ol[2] ** 2 - r * r
        disc = b * b - a * c
        best = inf.copy()
        sq = np.sqrt(np.where(disc >= 0, disc, 0))
        for sign in (-1.0, 1.0):
            t = (-b + sign * sq) / a
            y = ol[1] + t * dl[:, 1]
            ok = (disc >= 0) & (a > 0) & (t > 1e-6) & (np.abs(y) <= hh)
            best = np.where(ok & (t < best), t, best)
        for cap in (-hh, hh):
            t = (cap - ol[1]) / dl[:, 1]
            x = ol[0] + t * dl[:, 0]
            z = ol[2] + t * dl[:, 2]
            ok = (dl[:, 1] != 0) & (t > 1e-6) & (x * x + z * z <= r * r)
            best = np.where(ok & (t < best), t, best)
        return best


def inside(sd, p):
    pl = sd['R'].T @ (np.array(p, float) - sd['c'])
    if sd['shape'] == 'box':
        return bool(np.all(np.abs(pl) < sd['h']))
    return bool(pl[0] ** 2 + pl[2] ** 2 < sd['h'][0] ** 2 and abs(pl[1]) < sd['h'][1])


def first_hits(o, d):
    """For rays from o along the rows of d: the index of the nearest solid met (-1: none) and how far."""
    best = np.full(d.shape[0], np.inf)
    who = np.full(d.shape[0], -1, dtype=np.int32)
    for k, sd in enumerate(SOLIDS):
        if inside(sd, o):
            continue
        t = hit(sd, o, d)
        m = t < best
        best[m] = t[m]
        who[m] = k
    return who, best


def basis(cam):
    p = np.array(cam['p'], float)
    f = np.array(cam['look_at'], float) - p
    f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    F = (H / 2) / math.tan(math.radians(cam['vfov_deg']) / 2)
    return p, f, r, u, F


def render(cam):
    p, f, r, u, F = basis(cam)
    ids = np.full((H, W), -1, dtype=np.int32)
    dist = np.full((H, W), np.inf)
    xs = (np.arange(W) + 0.5 - W / 2) / F
    for j0 in range(0, H, 170):
        j1 = min(H, j0 + 170)
        ys = (H / 2 - (np.arange(j0, j1) + 0.5)) / F
        X, Y = np.meshgrid(xs, ys)
        d = f[None, :] + X.reshape(-1, 1) * r[None, :] + Y.reshape(-1, 1) * u[None, :]
        n = np.linalg.norm(d, axis=1)
        who, best = first_hits(p, d)
        ids[j0:j1, :] = who.reshape(j1 - j0, W)
        dist[j0:j1, :] = (best * n).reshape(j1 - j0, W)
    return ids, dist


def unit_line(a):
    return '%s, unit %s' % (AREAS[a]['name'], AREAS[a].get('unit')) if a in AREAS else 'no solid (open sky or beyond the layout)'


HOME = P['area']
print('%s: what Review stop 1 has in a straight line of sight besides its own look-sample unit' % P['name'])
print('Layout: planning/kit-draft/world/layout.json | written:', L.get('written'))
print('Look-sample area: %s (%s)' % (HOME, unit_line(HOME)))
print('Solids drawn: %d of %d. Left out: %s.' % (len(SOLIDS), sum(len(a['solids']) for a in L['areas']), P['skip_note']))
print('Also left out, as empty space: the %d pieces the layout marks as a void (%s).' % (len(VOIDS), '; '.join(VOIDS)))
print('The water is taken as a solid sheet. Light and fog are not counted: in sight is not the same as seen.')
print('A piece that moves is drawn where the layout has it at rest, not where the walk has left it by then.')
print()

g = AREAS[HOME]
total = W * H
watch_k = None
if P['watch']:
    watch_k = [k for k, sd in enumerate(SOLIDS) if P['watch'](sd)][0]

for label, pick, short in P['cams']:
    cam = [c for c in g['cameras'] if pick(c)][0]
    ids, dist = render(cam)
    print('=== The still beside %s' % label)
    print('  camera at', cam['p'], 'looking at', cam['look_at'], 'vertical field of view', cam['vfov_deg'])
    vals, counts = np.unique(ids, return_counts=True)
    by_area, by_solid = {}, {}
    for v, n in zip(vals, counts):
        a = 'none' if v < 0 else SOLIDS[v]['area']
        by_area[a] = by_area.get(a, 0) + int(n)
        if v >= 0:
            by_solid[int(v)] = int(n)
    print('  pixels by unit (of %d):' % total)
    for a in sorted(by_area, key=lambda k: -by_area[k]):
        print('    %9d px  %7.3f %%  area %-4s %s' % (by_area[a], 100.0 * by_area[a] / total, a if a != 'none' else '-', unit_line(a)))
    others = sorted([(n, v) for v, n in by_solid.items() if SOLIDS[v]['area'] != HOME], reverse=True)
    print('  solids of other units in sight: %d' % len(others))
    for n, v in others:
        near = float(dist[ids == v].min())
        print('    %9d px  %7.3f %%  area %-4s %-62s nearest %5.1f m' % (n, 100.0 * n / total, SOLIDS[v]['area'], SOLIDS[v]['name'][:62], near))
    if watch_k is not None:
        n = by_solid.get(watch_k, 0)
        print('  %s (its box in the layout): %d px in sight, %.3f %% of the picture' % (P['watch_name'], n, 100.0 * n / total))
        if n:
            ys_, xs_ = np.nonzero(ids == watch_k)
            print('    it falls from x %d to %d and from y %d to %d, %.1f m from the camera at the nearest' % (xs_.min(), xs_.max(), ys_.min(), ys_.max(), float(dist[ids == watch_k].min())))
    if OUT:
        from PIL import Image
        im = np.zeros((H, W, 3), np.uint8)
        shade = ((ids * 37) % 60).astype(np.uint8)
        home = AREA_OF[ids] == HOME
        none = ids < 0
        other = ~home & ~none
        im[home] = np.stack([70 + shade, 70 + shade, 70 + shade], axis=-1)[home]
        im[other] = np.stack([200 + (shade // 2), 30 + shade, 30 + shade], axis=-1)[other]
        if watch_k is not None:
            im[ids == watch_k] = (230, 40, 230)
        Image.fromarray(im).save('%s/%s_sight_%s.png' % (OUT, WHICH, short))
    print()

print('=== The two clips: from the walker\'s eye (%.2f m over the path), a point every half metre, rays all round' % EYE)
pts = [np.array(q['p'], float) for q in g['path']]
last = len(pts) - 1
if P['path_end']:
    last = [i for i, q in enumerate(g['path']) if P['path_end'](q)][0]
walk = []
for i in range(last):
    a, b = pts[i], pts[i + 1]
    n = max(1, int(math.ceil(np.linalg.norm(b - a) / 0.5)))
    for s in range(n):
        walk.append(a + (b - a) * s / n)
walk.append(pts[last])
print('  the path of area %s from %s %s, %s: %d points' % (HOME, [float(v) for v in pts[0]], P['path_end_note'], [float(v) for v in pts[last]], len(walk)))
yaw = np.radians(np.arange(0, 360, 1.0))
pitch = np.radians(np.arange(-30, 31, 2.0))
YY, PP = np.meshgrid(yaw, pitch)
# bearing 0 looks into the site (toward -z); +x is the walker's right
d_all = np.stack([np.sin(YY) * np.cos(PP), np.sin(PP), -np.cos(YY) * np.cos(PP)], axis=-1).reshape(-1, 3)
into = (np.cos(YY) > 0).reshape(-1)
seen = {}
for wpt in walk:
    eye = wpt + np.array([0, EYE, 0])
    who, best = first_hits(eye, d_all)
    for k in np.unique(who):
        if k < 0 or SOLIDS[k]['area'] == HOME:
            continue
        m = who == k
        e = seen.setdefault(int(k), {'in': 0, 'back': 0, 'near': np.inf, 'points': 0})
        e['in'] += int((m & into).sum())
        e['back'] += int((m & ~into).sum())
        e['near'] = min(e['near'], float(best[m].min()))
        e['points'] += 1
by_unit = {}
for k, e in seen.items():
    by_unit.setdefault(SOLIDS[k]['area'], []).append((k, e))
rays = len(walk) * d_all.shape[0]
print('  rays cast: %d. Solids of other units met first by some ray, by unit:' % rays)
for a in sorted(by_unit, key=lambda a_: -sum(e['in'] + e['back'] for _, e in by_unit[a_])):
    rows = by_unit[a]
    n_in = sum(1 for _, e in rows if e['in'])
    n_back = sum(1 for _, e in rows if e['back'])
    print('  area %-4s %s: %d solids in sight (%d looking into the site, %d looking back), %.2f %% of all rays' % (
        a, unit_line(a), len(rows), n_in, n_back, 100.0 * sum(e['in'] + e['back'] for _, e in rows) / rays))
    for k, e in sorted(rows, key=lambda t: -(t[1]['in'] + t[1]['back'])):
        print('      %-62s rays into the site %7d, back %7d; from %3d of %d points; nearest %5.1f m' % (
            SOLIDS[k]['name'][:62], e['in'], e['back'], e['points'], len(walk), e['near']))
if watch_k is not None:
    e = None
    cnt = 0
    for wpt in walk:
        eye = wpt + np.array([0, EYE, 0])
        who, best = first_hits(eye, d_all)
        if (who == watch_k).any():
            cnt += 1
    print('  %s: in a straight line of sight from %d of the %d points' % (P['watch_name'], cnt, len(walk)))

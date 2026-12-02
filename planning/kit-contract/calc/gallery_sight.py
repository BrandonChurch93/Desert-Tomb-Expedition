# The manager's check behind the eighth round's ruling on Review stop 1 (Desert): from the
# cameras of the two stills of the look sample (S08, which the layout calls P08, and LOOK),
# which solids of OTHER units lie in sight? A unit that is still a stand-in when the stop is
# sent would then show in the `standins` view from those cameras, lit or not.
#
# How: every solid of world/layout.json, at its rest place, is drawn through each camera as the
# layout gives it (a pinhole camera: place, look-at point, vertical field of view, up +y) by
# casting one ray through the middle of every pixel of a 2720 x 1530 picture and keeping the
# nearest solid it meets. Pieces the layout marks `only_in` (the escape) are left out. Boxes
# and cylinders are turned as the layout turns them (three.js order YXZ).
#
# Then, for the two clips: from points every half metre along the layout's path in the gallery,
# from the door to the path point where the scorpion comes out, at the walker's eye height, it
# counts how much of three things lies in a straight line of sight: the opening of the far
# doorway (to the burial chamber), the opening of the near door (to the key room), and the
# scorpion's box at rest.
#
# What this is not: a picture of the built scene. It knows nothing of light: a thing "in sight"
# here may be black in the still. The layout's solids are boxes and cylinders, each camera is a
# fit to its picture, and the builder checks the same thing in the scene with the `standins`
# view (kit/07-QUALITY-BAR.md, Machine checks, Stand-ins).
#
# Usage, from the root of the Desert repo:
#   python3 gallery_sight.py [layout.json] [folder for the two sight maps]
import json, math, sys
import numpy as np

LAYOUT = sys.argv[1] if len(sys.argv) > 1 else 'planning/kit-draft/world/layout.json'
OUT = sys.argv[2] if len(sys.argv) > 2 else None
W, H = 2720, 1530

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
for a in L['areas']:
    for s in a['solids']:
        if s.get('only_in'):
            continue
        SOLIDS.append({'area': str(a['id']), 'unit': a.get('unit'), 'name': s['name'], 'shape': s['shape'],
                       'c': np.array(s['centre'], float), 'h': np.array(s['size'], float) / 2.0, 'R': rot(s)})


def hit(sd, o, d):
    """Nearest t > 1e-6 at which rays o + t d (o: 3, d: n x 3) meet the solid; inf where they miss."""
    Rt = sd['R'].T
    ol = Rt @ (o - sd['c'])
    dl = d @ sd['R']            # rows: R^T d
    h = sd['h']
    inf = np.full(dl.shape[0], np.inf)
    with np.errstate(divide='ignore', invalid='ignore'):
        if sd['shape'] == 'box':
            t1 = (-h - ol) / dl
            t2 = (h - ol) / dl
            lo = np.minimum(t1, t2)
            hi = np.maximum(t1, t2)
            # a ray parallel to a slab and outside it never hits
            par_out = (dl == 0) & ((ol < -h) | (ol > h))
            lo = np.where(dl == 0, -np.inf, lo)
            hi = np.where(dl == 0, np.inf, hi)
            tmin = lo.max(axis=1)
            tmax = hi.min(axis=1)
            ok = (tmax >= tmin) & (tmax > 1e-6) & ~par_out.any(axis=1)
            t = np.where(tmin > 1e-6, tmin, tmax)
            return np.where(ok, t, inf)
        # cylinder: axis y, radius h[0], half height h[1]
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


def basis(cam):
    p = np.array(cam['p'], float)
    f = np.array(cam['look_at'], float) - p
    f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    F = (H / 2) / math.tan(math.radians(cam['vfov_deg']) / 2)
    return p, f, r, u, F


def project(cam, q):
    p, f, r, u, F = basis(cam)
    d = np.array(q, float) - p
    z = d @ f
    return W / 2 + (d @ r) / z * F, H / 2 - (d @ u) / z * F, z


def render(cam):
    p, f, r, u, F = basis(cam)
    ids = np.full((H, W), -1, dtype=np.int32)
    xs = (np.arange(W) + 0.5 - W / 2) / F
    skipped = [sd['name'] for sd in SOLIDS if inside(sd, p)]
    for j0 in range(0, H, 170):
        j1 = min(H, j0 + 170)
        ys = (H / 2 - (np.arange(j0, j1) + 0.5)) / F
        X, Y = np.meshgrid(xs, ys)
        d = f[None, :] + X.reshape(-1, 1) * r[None, :] + Y.reshape(-1, 1) * u[None, :]
        best = np.full(d.shape[0], np.inf)
        who = np.full(d.shape[0], -1, dtype=np.int32)
        for k, sd in enumerate(SOLIDS):
            if sd['name'] in skipped:
                continue
            # quick cull: the whole solid behind the camera
            rad = float(np.linalg.norm(sd['h']))
            if (sd['c'] - p) @ f < -rad:
                continue
            t = hit(sd, p, d)
            m = t < best
            best[m] = t[m]
            who[m] = k
        ids[j0:j1, :] = who.reshape(j1 - j0, W)
    return ids, skipped


def segment_clear(a, b, skip=()):
    """True if no solid stands on the straight line from a to b (the solids named in skip left out)."""
    a = np.array(a, float); b = np.array(b, float)
    d = (b - a)[None, :]
    for sd in SOLIDS:
        if sd['name'] in skip or inside(sd, a):
            continue
        t = hit(sd, a, d)[0]
        if t < 1.0 - 1e-6:
            return False, sd['name']
    return True, None


def grid(x0, x1, y0, y1, z, nx=9, ny=9):
    return [(x0 + (x1 - x0) * (i + 0.5) / nx, y0 + (y1 - y0) * (j + 0.5) / ny, z) for i in range(nx) for j in range(ny)]


print('Desert Tomb Expedition: what the two stills of Review stop 1 have in sight besides the gallery')
print('Layout:', LAYOUT, '| written:', L.get('written'))
print('Solids drawn:', len(SOLIDS), 'of', sum(len(a['solids']) for a in L['areas']), '(the rest are escape-only pieces)')
print()

g = AREAS['7']
cams = {c['picture']: c for c in g['cameras']}
far = [o for o in g['openings'] if o['leads_to'] == '8'][0]
near = [o for o in g['openings'] if o['leads_to'] == '6'][0]
scorp = [sd for sd in SOLIDS if sd['name'].startswith('Giant scorpion')][0]

for key, label in (('P08', 'S08 (the layout calls its camera P08)'), ('LOOK', 'LOOK')):
    cam = cams[key]
    ids, skipped = render(cam)
    print('=== Camera of', label)
    print('  place', cam['p'], 'looking at', cam['look_at'], 'vertical field of view', cam['vfov_deg'])
    if skipped:
        print('  the camera stands inside, so left out:', skipped)
    fx, fy, fz = far['centre']
    hw, hh = far['width'] / 2, far['height'] / 2
    cs = [project(cam, (fx + sx * hw, fy + sy * hh, fz)) for sx in (-1, 1) for sy in (-1, 1)]
    pw = max(c[0] for c in cs) - min(c[0] for c in cs)
    ph = max(c[1] for c in cs) - min(c[1] for c in cs)
    dist = float(np.linalg.norm(np.array(far['centre']) - np.array(cam['p'])))
    print('  the far doorway (%s): %.1f m wide, %.1f m high, %.1f m from the camera; drawn %.0f px wide and %.0f px high, centred at (%.0f, %.0f)' % (
        far['name'], far['width'], far['height'], dist, pw, ph, sum(c[0] for c in cs) / 4, sum(c[1] for c in cs) / 4))
    total = W * H
    by_area = {}
    by_solid = {}
    vals, counts = np.unique(ids, return_counts=True)
    for v, n in zip(vals, counts):
        if v < 0:
            by_area['nothing'] = int(n)
            continue
        sd = SOLIDS[v]
        by_area[sd['area']] = by_area.get(sd['area'], 0) + int(n)
        by_solid[v] = int(n)
    print('  pixels by area (of %d):' % total)
    for a in sorted(by_area, key=lambda k: -by_area[k]):
        nm = AREAS[a]['name'] + ', unit ' + str(AREAS[a].get('unit')) if a in AREAS else 'no solid'
        print('    area %-7s %9d px  %7.3f %%  %s' % (a, by_area[a], 100.0 * by_area[a] / total, nm))
    other = [(v, n) for v, n in by_solid.items() if SOLIDS[v]['area'] != '7']
    print('  solids of other units in sight, nearest first met by the ray (pixels):')
    if not other:
        print('    none')
    for v, n in sorted(other, key=lambda t: -t[1]):
        print('    %7d px  area %-3s %s' % (n, SOLIDS[v]['area'], SOLIDS[v]['name']))
    k = SOLIDS.index(scorp)
    n = by_solid.get(k, 0)
    print('  the scorpion at rest (%s): %d px in sight (%.3f %% of the picture)' % (
        'box %s at %s, turned %s' % (list(scorp['h'] * 2), list(scorp['c']), 90), n, 100.0 * n / total))
    if n:
        ys_, xs_ = np.nonzero(ids == k)
        print('    it falls in the picture from x %d to %d and y %d to %d' % (xs_.min(), xs_.max(), ys_.min(), ys_.max()))
    if OUT:
        from PIL import Image
        im = np.zeros((H, W, 3), np.uint8)
        area_of = np.array([{'7': 0, '8': 1}.get(sd['area'], 2) for sd in SOLIDS] + [3])
        cls = area_of[ids]              # ids of -1 pick the last entry: nothing
        shade = ((ids * 37) % 60).astype(np.uint8)
        im[cls == 0] = np.stack([70 + shade, 70 + shade, 70 + shade], axis=-1)[cls == 0]
        im[cls == 1] = (230, 40, 40)
        im[cls == 2] = (40, 90, 230)
        im[cls == 3] = (0, 0, 0)
        im[ids == k] = (230, 40, 230)
        Image.fromarray(im).save('%s/gallery_sight_%s.png' % (OUT, key))
        x0, x1 = int(sum(c[0] for c in cs) / 4 - 340), int(sum(c[0] for c in cs) / 4 + 340)
        y0, y1 = int(sum(c[1] for c in cs) / 4 - 190), int(sum(c[1] for c in cs) / 4 + 190)
        Image.fromarray(im[max(0, y0):y1, max(0, x0):x1]).resize((2720, 1520), Image.NEAREST).save('%s/gallery_sight_%s_far_end.png' % (OUT, key))
    print()

print('=== Along the layout\'s path in the gallery, at eye height %.2f m, a point every half metre' % EYE)
pts = [np.array(q['p'], float) for q in g['path']]
stop_at = None
for i, q in enumerate(g['path']):
    if 'scorpion comes out' in q.get('note', ''):
        stop_at = i
walk = []
for i in range(stop_at):
    a, b = pts[i], pts[i + 1]
    n = max(1, int(math.ceil(np.linalg.norm(b - a) / 0.5)))
    for s in range(n):
        walk.append(a + (b - a) * s / n)
walk.append(pts[stop_at])
print('  from', list(pts[0]), 'to', list(pts[stop_at]), '(' + g['path'][stop_at]['note'] + '):', len(walk), 'points')
fx, fy, fz = far['centre']
far_pts = grid(fx - far['width'] / 2, fx + far['width'] / 2, fy - far['height'] / 2, fy + far['height'] / 2, fz)
nx_, ny_, nz_ = near['centre']
near_pts = grid(nx_ - near['width'] / 2, nx_ + near['width'] / 2, ny_ - near['height'] / 2, ny_ + near['height'] / 2, nz_)
c, h, R = scorp['c'], scorp['h'], scorp['R']
sc_pts = []
for i in range(7):
    for j in range(4):
        for kz in range(4):
            loc = np.array([-h[0] + 2 * h[0] * (i + 0.5) / 7, -h[1] + 2 * h[1] * (j + 0.5) / 4, -h[2] + 2 * h[2] * (kz + 0.5) / 4])
            sc_pts.append(c + R @ loc)
rows = []
for wpt in walk:
    eye = wpt + np.array([0, EYE, 0])
    fa = sum(1 for q in far_pts if segment_clear(eye, q)[0]) / len(far_pts)
    ne = sum(1 for q in near_pts if segment_clear(eye, q)[0]) / len(near_pts)
    sc = sum(1 for q in sc_pts if segment_clear(eye, q, skip=(scorp['name'],))[0]) / len(sc_pts)
    rows.append((wpt, fa, ne, sc))
print('  share in a straight line of sight, least and most over those points:')
for label, idx in (('the opening of the far doorway, to the burial chamber', 1), ('the opening of the near door, to the key room', 2), ('the scorpion at rest in its end bay', 3)):
    vals = [r_[idx] for r_ in rows]
    lo_ = min(range(len(vals)), key=lambda i: vals[i]); hi_ = max(range(len(vals)), key=lambda i: vals[i])
    print('    %-55s least %3.0f %% at %s, most %3.0f %% at %s' % (label, 100 * vals[lo_], [round(float(v), 2) for v in rows[lo_][0]], 100 * vals[hi_], [round(float(v), 2) for v in rows[hi_][0]]))
print('  at each of the layout\'s own path points:')
for i in range(stop_at + 1):
    eye = pts[i] + np.array([0, EYE, 0])
    fa = sum(1 for q in far_pts if segment_clear(eye, q)[0]) / len(far_pts)
    ne = sum(1 for q in near_pts if segment_clear(eye, q)[0]) / len(near_pts)
    sc = sum(1 for q in sc_pts if segment_clear(eye, q, skip=(scorp['name'],))[0]) / len(sc_pts)
    print('    %-26s far doorway %3.0f %%   near door %3.0f %%   scorpion %3.0f %%   %s' % (list(pts[i]), 100 * fa, 100 * ne, 100 * sc, g['path'][i]['note'][:60]))

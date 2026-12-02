# The manager's own check of the Swamp world reviewer's finding (verification read, round 7):
# from the two still cameras of the look sample, where does the alligator's line show?
# Straight sight lines. Boxes turned about the y axis by turn_y_deg. Trunks as upright cylinders.
# The alligator is taken as its line with no width. Water and moving things are left out.
import json, math, sys
# Usage, from the root of the Swamp repo: python3 alligator_sight.py [path to world/layout.json]
LAYOUT = sys.argv[1] if len(sys.argv) > 1 else 'planning/kit-draft/world/layout.json'
L = json.load(open(LAYOUT))
areas = {str(a['id']): a for a in L['areas']}
solids = []
for aid in ('1', '2', '2a', '3'):
    for s in areas[aid]['solids']:
        if s['kind'] == 'water' or s.get('moves'):
            continue
        solids.append((aid, s))
line = None
for s in areas['1']['solids']:
    if s['name'].startswith('Alligator'):
        line = s['line']
cams = {}
for c in areas['2']['cameras']:
    key = 'S02' if 'SR2 02' in c['picture'] else 'LOOK'
    cams[key] = c

def sub(a, b): return [a[i] - b[i] for i in range(3)]
def dot(a, b): return sum(a[i] * b[i] for i in range(3))
def cross(a, b): return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
def norm(a):
    n = math.sqrt(dot(a, a)); return [x / n for x in a]

def in_frame(cam, p):
    f = norm(sub(cam['look_at'], cam['p']))
    r = norm(cross(f, [0, 1, 0]))
    u = cross(r, f)
    d = sub(p, cam['p'])
    z = dot(d, f)
    if z <= 0: return False, None
    x = dot(d, r) / z; y = dot(d, u) / z
    ty = math.tan(math.radians(cam['vfov_deg']) / 2); tx = ty * 16 / 9
    return (abs(x) <= tx and abs(y) <= ty), (x / tx, y / ty)

def hit_box(o, d, s, turned=True):
    c = s['centre']; h = [v / 2 for v in s['size']]
    a = math.radians(s.get('turn_y_deg') or 0) if turned else 0.0
    ca, sa = math.cos(a), math.sin(a)
    def loc(v):  # world to box frame (turn about y)
        return [v[0] * ca - v[2] * sa, v[1], v[0] * sa + v[2] * ca]
    oo = loc(sub(o, c)); dd = loc(d)
    t0, t1 = 0.0, 1.0
    for i in range(3):
        if abs(dd[i]) < 1e-12:
            if abs(oo[i]) > h[i]: return False
        else:
            a1 = (-h[i] - oo[i]) / dd[i]; a2 = (h[i] - oo[i]) / dd[i]
            if a1 > a2: a1, a2 = a2, a1
            t0 = max(t0, a1); t1 = min(t1, a2)
            if t0 > t1: return False
    return t1 > 1e-6 and t0 < 1 - 1e-6

def hit_cyl(o, d, s):
    c = s['centre']; rad = s['size'][0] / 2; hy = s['size'][1] / 2
    ox, oz = o[0] - c[0], o[2] - c[2]
    A = d[0]**2 + d[2]**2; B = 2 * (ox * d[0] + oz * d[2]); C = ox**2 + oz**2 - rad**2
    disc = B * B - 4 * A * C
    if disc < 0 or A < 1e-12: return False
    for t in ((-B - math.sqrt(disc)) / (2 * A), (-B + math.sqrt(disc)) / (2 * A)):
        if 1e-6 < t < 1 - 1e-6:
            y = o[1] + t * d[1]
            if abs(y - c[1]) <= hy: return True
    # passing through the inside
    ts = sorted(((-B - math.sqrt(disc)) / (2 * A), (-B + math.sqrt(disc)) / (2 * A)))
    return False

def blockers(cam, p, turned=True):
    o = cam['p']; d = sub(p, o); out = []
    for aid, s in solids:
        h = hit_cyl(o, d, s) if s['shape'] == 'cylinder' else hit_box(o, d, s, turned)
        if h: out.append(s['name'])
    return out

pts = []
step = 0.02
for a, b in zip(line, line[1:]):
    n = max(1, int(math.dist(a, b) / step))
    for i in range(n):
        t = i / n
        pts.append([a[j] + (b[j] - a[j]) * t for j in range(3)])
pts.append(line[-1])

for turned in (True, False):
    print('=== boxes', 'turned as the layout gives them' if turned else 'square to the axes (the reviewer\'s way)')
    for key in ('S02', 'LOOK'):
        cam = cams[key]
        runs = []; cur = None
        for p in pts:
            ok, _ = in_frame(cam, p)
            bl = blockers(cam, p, turned) if ok else ['out of frame']
            state = 'SHOWS' if not bl else ('out of frame' if bl == ['out of frame'] else 'hidden by ' + ', '.join(sorted(set(bl))))
            if cur and cur[0] == state:
                cur[2] = p
            else:
                cur = [state, p, p]; runs.append(cur)
        print('--', key, 'camera', cam['p'], 'vfov', cam['vfov_deg'])
        for state, a, b in runs:
            if math.dist(a, b) < 0.03 and state != 'SHOWS': continue
            print('   x %6.2f z %5.2f  to  x %6.2f z %5.2f : %s' % (a[0], a[2], b[0], b[2], state))

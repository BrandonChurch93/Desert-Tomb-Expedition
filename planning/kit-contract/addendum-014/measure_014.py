#!/usr/bin/env python3
"""Addendum 014: the measures of the manager's checks a to d, from the layout alone.
Usage: measure_014.py <layout.json (the base, before the pass)> <out.json>
Nothing here opens a picture: pixels named are those the manager's reader wrote down (kitgen/addenda/l013/, private),
typed below as inputs and marked READ. Every other figure is computed from world/layout.json."""
import json, math, sys
import numpy as np

L = json.load(open(sys.argv[1], encoding='utf-8'))
A = [a for a in L['areas'] if a['id'] == '6'][0]
OUT = {}


def solid(name, kind=None):
    f = [s for s in A['solids'] if s['name'] == name and (kind is None or s['kind'] == kind)]
    assert len(f) == 1, (name, len(f))
    return f[0]


def span(s):
    assert s['shape'] == 'box' and s['turn_y_deg'] == 0, s['name']
    return [(round(c - d / 2, 6), round(c + d / 2, 6)) for c, d in zip(s['centre'], s['size'])]


# ---- the camera of picture 07 (08 and 13 take the same)
cam = [c for c in A['cameras'] if c['scene'].startswith('07')][0]
for c in A['cameras']:
    assert c['p'] == cam['p'] and c['look_at'] == cam['look_at'] and c['vfov_deg'] == cam['vfov_deg'], c['scene']
OUT['cameras'] = [c['scene'] for c in A['cameras']]
W, H = cam['picture_size']
P = np.array(cam['p'], float)
fwd = np.array(cam['look_at'], float) - P
fwd /= np.linalg.norm(fwd)
right = np.cross(fwd, [0, 1, 0]); right /= np.linalg.norm(right)
up = np.cross(right, fwd)
T = math.tan(math.radians(cam['vfov_deg']) / 2)


def pixel(q):
    d = np.asarray(q, float) - P
    z = d @ fwd
    return (W / 2 + (d @ right) / z / T * (H / 2), H / 2 - (d @ up) / z / T * (H / 2), z)


def ray(u, v):
    return fwd + right * ((u - W / 2) / (H / 2) * T) + up * (-(v - H / 2) / (H / 2) * T)


def on_plane(u, v, axis, value):
    d = ray(u, v)
    t = (value - P[axis]) / d[axis]
    return [round(float(x), 3) for x in P + t * d], t


# ---- a. rule 1: the void's box, the fire's new point, the reader's point
void = solid('Gap high in the right wall', 'void')
vs = span(void)
fire = [f for f in A['fires'] if f['name'] == 'Gap high in the right wall'][0]
NEW_P = [2.9, 2.72, -18.05]
core, t = on_plane(2385, 125, 0, 2.5)          # READ: the centre of the bright core, pixel (2385, 125)
inside = all(lo <= v <= hi for v, (lo, hi) in zip(core, vs))
reader_point = [2.5, 2.63, -18.04]
OUT['a'] = {
    'voidSpan': vs, 'voidCentre': void['centre'], 'voidSize': void['size'], 'newPIsVoidCentre': void['centre'] == NEW_P,
    'fireOnBase': {'p': fire['p'], 'note': fire['note']},
    'corePixelRead': [2385, 125], 'coreOnWallFace': core, 'coreRoundsToReaders': [round(core[1], 2), round(core[2], 2)] == reader_point[1:],
    'voidHoldsCore': inside, 'voidHoldsReadersPoint': all(lo <= v <= hi for v, (lo, hi) in zip(reader_point, vs)),
    'oldFirePixel': [round(float(x)) for x in pixel(fire['p'])[:2]], 'oldFireOnFacePixel': [round(float(x)) for x in pixel([2.5] + fire['p'][1:])[:2]],
    'voidCornersOnFacePixels': [[round(float(x)) for x in pixel([2.5, y, z])[:2]] for z in vs[2] for y in vs[1]],
    'newFirePixel': [round(float(x)) for x in pixel(NEW_P)[:2]],
}
# the patch: the reader's pixels x 1310 to 1910, y 1303 to 1360 (READ), cast on the floor y 0
patch = [on_plane(u, v, 1, 0.0)[0] for u in (1310, 1910) for v in (1303, 1360)]
OUT['a']['patchPixelsRead'] = {'x': [1310, 1910], 'y': [1303, 1360]}
OUT['a']['patchCornersOnFloor'] = patch
OUT['a']['patchOnFloor'] = {'x': [min(p[0] for p in patch), max(p[0] for p in patch)], 'z': [min(p[2] for p in patch), max(p[2] for p in patch)]}
OUT['a']['patchCentrePixelOnFloor'] = on_plane(1610, 1331.5, 1, 0.0)[0]

# ---- b. rule 2: the slot's inner face and what covers it
near, far, lower = solid('Right wall, upper, near'), solid('Right wall, upper, far'), solid('Right wall, lower')
ns, fs = span(near), span(far)
slot = {'x': ns[0], 'y': ns[1], 'z': (fs[2][1], ns[2][0])}
assert ns[0] == fs[0] and ns[1] == fs[1]
X = slot['x'][0]                                  # the inner face
cover = []
for s in A['solids']:
    if s['kind'] == 'void' or s['shape'] != 'box' or s['turn_y_deg'] != 0:
        continue
    sx, sy, sz = span(s)
    if sx[0] < X <= sx[1] + 1e-9 and sx[1] <= X + 1e-9:       # stands against the face from the hall's side
        y0, y1 = max(sy[0], slot['y'][0]), min(sy[1], slot['y'][1])
        z0, z1 = max(sz[0], slot['z'][0]), min(sz[1], slot['z'][1])
        if y1 > y0 and z1 > z0:
            cover.append({'name': s['name'], 'x': sx, 'y': [y0, y1], 'z': [z0, z1], 'ySpanOfBox': sy})
# union over y (every cover runs the slot's whole z)
assert all(c['z'] == [slot['z'][0], slot['z'][1]] for c in cover), cover
iv = sorted(c['y'] for c in cover)
merged = []
for a0, a1 in iv:
    if merged and a0 <= merged[-1][1] + 1e-9:
        merged[-1][1] = max(merged[-1][1], a1)
    else:
        merged.append([a0, a1])
height = slot['y'][1] - slot['y'][0]
covered = sum(b - a for a, b in merged)
open_y = []
at = slot['y'][0]
for a0, a1 in merged:
    if a0 > at + 1e-9:
        open_y.append([round(at, 4), round(a0, 4)])
    at = a1
if at < slot['y'][1] - 1e-9:
    open_y.append([round(at, 4), round(slot['y'][1], 4)])
length = slot['z'][1] - slot['z'][0]
c3r, c3l, crown = solid('Stepped vault, course 3, right'), solid('Stepped vault, course 3, left'), solid('Vault crown, entry end')
c3, c3L, cr = span(c3r), span(c3l), span(crown)
OUT['b'] = {
    'slot': slot, 'innerFaceX': X, 'faceAreaM2': round(height * length, 4),
    'covers': cover, 'coveredY': [[round(a, 4), round(b, 4)] for a, b in merged],
    'coveredM2': round(covered * length, 4), 'coveredShare': round(covered / height, 5),
    'openY': open_y, 'openM2': round(sum(b - a for a, b in open_y) * length, 4), 'openShare': round(sum(b - a for a, b in open_y) / height, 5),
    'course3Right': c3, 'course3Left': c3L, 'crownEntryEnd': cr,
    'crownCoversSlotZ': cr[2][0] <= slot['z'][0] and cr[2][1] >= slot['z'][1],
}
# what the open strip leads to: over the top of course 3 right (y 6.49), to the crown's underside (y 6.5) at x 0.7
if open_y:
    top3, under = c3[1][1], cr[1][0]
    chink = round(under - top3, 4)
    run = round(X - c3[0][0], 4)                              # from the face to the inner edge of course 3 right
    steep = math.degrees(math.atan2(open_y[-1][1] - top3, run))
    # the lowest a straight line from the strip can stand when it reaches course 3 left's inner face
    drop = (open_y[-1][1] - top3) / run * (c3[0][0] - c3L[0][1])
    OUT['b']['strip'] = {
        'opensOver': 'Stepped vault, course 3, right', 'topOfCourse3': top3, 'undersideOfCrown': under, 'chinkAtCrownM': chink,
        'runToCrownM': run, 'steepestFallDeg': round(steep, 3),
        'lowestAtCourse3LeftFaceY': round(top3 - drop, 4), 'course3LeftFaceY': c3L[1],
        'reachesBelowCourse3Left': bool(top3 - drop < c3L[1][0]),
    }


# ---- c. rule 3: the falls
def fall(a, b):
    h = math.hypot(a[0] - b[0], a[2] - b[2])
    return {'from': a, 'to': b, 'dropM': round(a[1] - b[1], 3), 'runM': round(h, 4), 'deg': round(math.degrees(math.atan2(a[1] - b[1], h)), 2)}


PATCH = [0.35, 0, -16.95]
OUT['c'] = {
    'line192': fall([2.9, 5.4, -17.5], [0.6, 0, -17.5]),
    'newP': fall(NEW_P, PATCH),
    'wallFace': fall(reader_point, PATCH),
    'siteSunHeightDeg': L['sun']['on_arrival']['height_deg'],
}
# the same line in picture 07: its angle from upright in the frame (the reader SAW "about 33 degrees from upright")
for k, a in (('newP', NEW_P), ('wallFace', reader_point)):
    pa, pb = pixel(a), pixel(PATCH)
    OUT['c'][k]['inPicture07'] = {'fromPixel': [round(float(pa[0])), round(float(pa[1]))], 'toPixel': [round(float(pb[0])), round(float(pb[1]))],
                                 'degFromUpright': round(math.degrees(math.atan2(abs(pa[0] - pb[0]), abs(pa[1] - pb[1]))), 1)}
# what the line from the new p to the patch's point passes through
a, b = np.array(NEW_P, float), np.array(PATCH, float)
through = []
for s in A['solids']:
    if s['shape'] != 'box':
        continue
    c, d = np.array(s['centre'], float), np.array(s['size'], float) / 2
    ang = math.radians(s['turn_y_deg'])
    def loc(q):
        v = q - c
        return np.array([v[0] * math.cos(ang) - v[2] * math.sin(ang), v[1], v[0] * math.sin(ang) + v[2] * math.cos(ang)])
    la, lb = loc(a), loc(b)
    t0, t1 = 0.0, 1.0
    ok = True
    for i in range(3):
        dd = lb[i] - la[i]
        if abs(dd) < 1e-12:
            if abs(la[i]) > d[i]: ok = False; break
            continue
        ta, tb = (-d[i] - la[i]) / dd, (d[i] - la[i]) / dd
        if ta > tb: ta, tb = tb, ta
        t0, t1 = max(t0, ta), min(t1, tb)
        if t0 >= t1: ok = False; break
    if ok and t1 - t0 > 1e-9:
        through.append({'name': s['name'], 'kind': s['kind'], 'lengthM': round(float((t1 - t0) * np.linalg.norm(b - a)), 3),
                        'from': [round(float(x), 3) for x in a + t0 * (b - a)], 'to': [round(float(x), 3) for x in a + t1 * (b - a)]})
OUT['c']['lineNewPToPatch'] = {'lengthM': round(float(np.linalg.norm(b - a)), 3), 'passesThrough': through}

# ---- d. rule 5: the frame and the two wall faces; the share of each thick solid in the frame
def in_frame(q):
    d = q - P
    z = d @ fwd
    u = W / 2 + (d @ right) / z / T * (H / 2)
    v = H / 2 - (d @ up) / z / T * (H / 2)
    return (z > 0) & (u >= 0) & (u <= W) & (v >= 0) & (v <= H)


def face_meets(x, y_top):
    ys = np.linspace(0, y_top, 651)
    zs = np.linspace(A['bounds']['max'][2], A['bounds']['min'][2], 15001)
    Y, Z = np.meshgrid(ys, zs, indexing='ij')
    Q = np.stack([np.full(Y.shape, x), Y, Z], -1)
    m = in_frame(Q)
    zz = np.where(m, Z, -1e9)
    k = np.unravel_index(np.argmax(zz), zz.shape)
    # at the floor and at the camera's own height
    def first(y):
        q = np.stack([np.full(zs.shape, x), np.full(zs.shape, y), zs], -1)
        mm = in_frame(q)
        return round(float(zs[mm][0]), 3) if mm.any() else None
    return {'x': x, 'nearestZInFrame': round(float(zz.max()), 3), 'atY': round(float(Y[k]), 2), 'atFloor': first(0.0), 'atCameraHeight': first(float(P[1]))}


OUT['d'] = {'leftFace': face_meets(-2.5, 6.5), 'rightFace': face_meets(2.5, 6.5)}
N = 240
for key, name in (('thickLeft', 'Hanging roots, thick, near left'), ('thickRight', 'Hanging roots, thick, right (over the murals)'), ('thinAcross', 'Hanging roots, thin, across the hall'), ('murals', 'Murals on the right wall')):
    s = solid(name)
    sp = span(s)
    g = [np.linspace(lo, hi, N + 1)[:-1] + (hi - lo) / N / 2 for lo, hi in sp]
    Xg, Yg, Zg = np.meshgrid(*g, indexing='ij')
    m = in_frame(np.stack([Xg, Yg, Zg], -1))
    part = None
    if m.any():
        part = {'x': [round(float(Xg[m].min()), 2), round(float(Xg[m].max()), 2)], 'y': [round(float(Yg[m].min()), 2), round(float(Yg[m].max()), 2)], 'z': [round(float(Zg[m].min()), 2), round(float(Zg[m].max()), 2)]}
    # places a strand could hang: a column (x, z) of the box of which any part shows
    OUT['d'][key] = {'name': name, 'span': sp, 'shareOfBoxInFramePercent': round(100 * float(m.mean()), 2), 'columnsWithAnyPartInFramePercent': round(100 * float(m.any(axis=1).mean()), 2), 'partInFrame': part}
OUT['d']['pathStops'] = [p['p'] for p in A['path'] if p.get('stop_s')]
OUT['d']['piers'] = {n: span(solid(n)) for n in ('Square pier, left 2', 'Square pier, right 2')}
OUT['d']['hallWidthM'] = solid('Floor slabs')['size'][0]
OUT['d']['wallFaces'] = [span(solid('Left wall'))[0][1], span(lower)[0][0]]
# READ: the reader's pixels of the pictured right plinth's foot are not written down; its x 0.9 to 1.1 is READ only.
json.dump(OUT, open(sys.argv[2], 'w', encoding='utf-8'), indent=1)
print(json.dumps(OUT, indent=1))

#!/usr/bin/env python3
"""Addendum 012 (the fallen branch laid where picture 02 has it): every figure of the text, measured.
Usage: measure_012.py <repo> <base commit> <walk_measures.json> <gator_ticks.json> <out.json>

Reads world/layout.json and config/showcase.json of the repo AT THE BASE COMMIT (git show), so that it gives the same
figures whether the pass is applied to the working files or not. The two json files are written by the walk's own code
(zz_branch012.test.ts.txt, run in the repo at the base commit). Writes <out.json>; prints what it writes.
Seen from above unless it says a frame. A box of the layout: local x runs along (cos t, -sin t), local z along
(sin t, cos t) in (x, z), t its turn_y_deg; the alligator's pieces are turned the same way."""
import json, math, pathlib, subprocess, sys
import numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent / 'l008'))
from clear import box_corners, seg_pt, seg_seg, inside_poly
from boat import sweep, poly_poly, poly_circle

repo, base, walk_json, gator_json, out_path = sys.argv[1:6]
def show(rel):
    r = subprocess.run(['git', '-C', repo, 'show', f'{base}:{rel}'], capture_output=True)
    if r.returncode != 0: sys.exit('STOP (measure_012): git show ' + base + ':' + rel + ' failed: ' + r.stderr.decode())
    return r.stdout.decode('utf-8')
L = json.loads(show('world/layout.json'))
C = json.loads(show('config/showcase.json'))
A = {a['id']: a for a in L['areas']}
a2, a2a = A['2'], A['2a']
WATER = L['water_level_y']
NAME, PLANK = 'Fallen branch across the planks', 'Loose plank standing on end at the break'
def solid(area, name):
    f = [s for s in area['solids'] if s['name'] == name]
    assert len(f) == 1, (name, len(f))
    return f[0]
LAID = solid(a2, NAME)
NEW = dict(LAID, centre=[-0.19, -0.64, 40.36], size=[1.13, 0.12, 0.12], turn_y_deg=33.4)
half = C['walk']['bodyWidthM'] / 2
rise = C['walk']['build']['stepRiseM']
deck = solid(a2, 'Boardwalk, last run to the break')
DECK_TOP = deck['centre'][1] + deck['size'][1] / 2
end = a2['path'][3]['p']
out = {}

def gap_pt(b, p):
    cs = box_corners(b)
    if inside_poly(p, cs): return 0.0
    return min(seg_pt(cs[i], cs[(i + 1) % 4], p)[0] for i in range(4))
def ends(b):
    t = math.radians(b['turn_y_deg']); h = b['size'][0] / 2
    return [[b['centre'][0] + s * h * math.cos(t), b['centre'][2] - s * h * math.sin(t)] for s in (-1, 1)]

# ---- 1. The branch as the pass lays it ----
cs = box_corners(NEW)
dcs = box_corners(deck)
b = {}
b['ends'] = ends(NEW)
b['x'] = [min(q[0] for q in cs), max(q[0] for q in cs)]
b['z'] = [min(q[1] for q in cs), max(q[1] for q in cs)]
b['onDeck'] = all(inside_poly((q[0] * (1 - 1e-9), q[1] + 1e-9), dcs) or (min(d[0] for d in dcs) - 1e-9 <= q[0] <= max(d[0] for d in dcs) + 1e-9 and min(d[1] for d in dcs) - 1e-9 <= q[1] <= max(d[1] for d in dcs) + 1e-9) for q in cs)
b['deckX'] = [min(d[0] for d in dcs), max(d[0] for d in dcs)]; b['deckZ'] = [min(d[1] for d in dcs), max(d[1] for d in dcs)]
b['bottomY'] = NEW['centre'][1] - NEW['size'][1] / 2; b['topY'] = NEW['centre'][1] + NEW['size'][1] / 2
b['deckTopY'] = DECK_TOP
b['topOverDeck'] = b['topY'] - DECK_TOP
b['rise'] = rise
st = C['units']['crossing']['build']['stairs']['climb']
drop = a2a['path'][0]['p']
risesH = (end[1] - drop[1]) / st['rises']
b['stepHeight'] = risesH
b['topOverFirstStepDown'] = b['topY'] - (DECK_TOP - risesH)
b['endStop'] = end
b['endStopToBox'] = gap_pt(NEW, (end[0], end[2])); b['endStopBodyToBox'] = b['endStopToBox'] - half
b['endStopToBoxLaid'] = gap_pt(LAID, (end[0], end[2])) - half
b['loosePlank'] = poly_poly(cs, box_corners(solid(a2, PLANK)))
b['loosePlankLaid'] = poly_poly(box_corners(LAID), box_corners(solid(a2, PLANK)))
# the way of steps down and the fall floor, as the config's stretches give them
p0, p1 = (end[0], end[2]), (drop[0], drop[2])
ln = math.dist(p0, p1); ux, uz = (p1[0] - p0[0]) / ln, (p1[1] - p0[1]) / ln
s0 = st['trimStartM']; hw = st['widthM'] / 2
climb = [(p0[0] + ux * s0 - uz * hw, p0[1] + uz * s0 + ux * hw), (p0[0] + ux * s0 + uz * hw, p0[1] + uz * s0 - ux * hw), (p1[0] + uz * hw, p1[1] - ux * hw), (p1[0] - uz * hw, p1[1] + ux * hw)]
b['climb'] = {'x': [min(q[0] for q in climb), max(q[0] for q in climb)], 'z': [min(q[1] for q in climb), max(q[1] for q in climb)], 'rises': st['rises']}
b['climbGap'] = poly_poly(cs, climb)
b['climbOverlapZ'] = max(0.0, b['climb']['z'][1] - b['z'][0])
b['firstCrossingPoint'] = gap_pt(NEW, p1)
# boat
def boat(layout_branch):
    L2 = json.loads(json.dumps(L))
    s = [x for x in [a for a in L2['areas'] if a['id'] == '2'][0]['solids'] if x['name'] == NAME][0]
    s.update(centre=layout_branch['centre'], size=layout_branch['size'], turn_y_deg=layout_branch['turn_y_deg'])
    res = {}
    for i, n, f in (('9', 'Flat boat, waiting', 'line'), ('1', 'Flat boat', 'line_in')):
        bt = solid(A[i], n); pts = [(p[0], p[2]) for p in bt[f]]
        sw = sweep(L2, pts, skip=('Flat boat, waiting', 'Flat boat', 'The wave', 'Alligators scattering from the wave'))
        res[f] = {'least': [[d, k[2]] for d, x, z, k in sw[:4]], 'branch': [[d, x, z] for d, x, z, k in sw if k[2] == NAME]}
    return res
b['boat'] = {'new': boat(NEW), 'laid': boat(LAID)}
out['branch'] = b

# ---- cameras ----
def cam_of(p, look_at, vfov):
    p = np.array(p, float); f = np.array(look_at, float) - p; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    return dict(p=p, f=f, r=r, u=u, th=math.tan(math.radians(vfov) / 2))
cams = {}
for c in a2['cameras']:
    cams['LOOK' if c['scene'].startswith('LOOK') else 'S02'] = cam_of(c['p'], c['look_at'], c['vfov_deg'])
assert sorted(cams) == ['LOOK', 'S02'], sorted(cams)
def proj(cam, P, W, H):
    d = np.asarray(P, float) - cam['p']; z = d @ cam['f']
    return ((d @ cam['r']) / (z * cam['th'] * W / H) + 1) / 2 * W, (1 - (d @ cam['u']) / (z * cam['th'])) / 2 * H, z
def cast(cam, px, py, W, H, yplane):
    x = (px / W * 2 - 1) * cam['th'] * W / H; y = (1 - py / H * 2) * cam['th']
    d = cam['f'] + x * cam['r'] + y * cam['u']; t = (yplane - cam['p'][1]) / d[1]
    return cam['p'] + t * d
def corners3(box):
    c, s = box['centre'], box['size']; t = math.radians(box.get('turn_y_deg') or 0)
    return [[c[0] + lx * math.cos(t) + lz * math.sin(t), c[1] + ly, c[2] - lx * math.sin(t) + lz * math.cos(t)]
            for lx in (-s[0] / 2, s[0] / 2) for ly in (-s[1] / 2, s[1] / 2) for lz in (-s[2] / 2, s[2] / 2)]
def surface(box, n=200):
    c, s = box['centre'], box['size']; t = math.radians(box.get('turn_y_deg') or 0)
    lx, ly, lz = np.meshgrid(np.linspace(-s[0] / 2, s[0] / 2, n), np.linspace(-s[1] / 2, s[1] / 2, 5), np.linspace(-s[2] / 2, s[2] / 2, 5), indexing='ij')
    lx, ly, lz = lx.ravel(), ly.ravel(), lz.ravel()
    return np.stack([c[0] + lx * math.cos(t) + lz * math.sin(t), c[1] + ly, c[2] - lx * math.sin(t) + lz * math.cos(t)], 1)
def frame_rect(cam, box, W, H):
    """The rectangle of the frame the box falls in (px, clipped to the frame), or None."""
    Q = surface(box); d = Q - cam['p']; z = d @ cam['f']
    ok = z > 0.05
    if not ok.any(): return None
    x = ((d @ cam['r']) / (z * cam['th'] * W / H) + 1) / 2 * W; y = (1 - (d @ cam['u']) / (z * cam['th'])) / 2 * H
    m = ok & (x >= 0) & (x <= W) & (y >= 0) & (y <= H)
    if not m.any(): return None
    return [float(x[m].min()), float(x[m].max()), float(y[m].min()), float(y[m].max())]
def hit(cam, box, PX, PY, W, H):
    """Where the rays of the pixels (centres) meet a box: the distance along the ray, inf where they miss."""
    x = ((PX + 0.5) / W * 2 - 1) * cam['th'] * W / H; y = (1 - (PY + 0.5) / H * 2) * cam['th']
    D = cam['f'][None, :] + x[:, None] * cam['r'][None, :] + y[:, None] * cam['u'][None, :]
    D /= np.linalg.norm(D, axis=1)[:, None]
    t = math.radians(box.get('turn_y_deg') or 0)
    ax = np.array([math.cos(t), 0, -math.sin(t)]); ay = np.array([0, 1.0, 0]); az = np.array([math.sin(t), 0, math.cos(t)])
    o = cam['p'] - np.array(box['centre'], float)
    t0 = np.full(len(D), -np.inf); t1 = np.full(len(D), np.inf)
    for axis, h in ((ax, box['size'][0] / 2), (ay, box['size'][1] / 2), (az, box['size'][2] / 2)):
        oo = o @ axis; dd = D @ axis
        with np.errstate(divide='ignore', invalid='ignore'):
            a_ = (-h - oo) / dd; b_ = (h - oo) / dd
        lo = np.minimum(a_, b_); hi = np.maximum(a_, b_)
        par = np.abs(dd) < 1e-12
        lo = np.where(par, np.where(abs(oo) <= h, -np.inf, np.inf), lo); hi = np.where(par, np.where(abs(oo) <= h, np.inf, -np.inf), hi)
        t0 = np.maximum(t0, lo); t1 = np.minimum(t1, hi)
    return np.where((t1 >= t0) & (t1 > 0), np.maximum(t0, 0), np.inf)
def piece_box(p):
    q = p['q']; yaw = math.degrees(2 * math.atan2(q[1], q[3]))
    assert abs(q[0]) < 1e-12 and abs(q[2]) < 1e-12, q
    return {'centre': p['p'], 'size': p['size'], 'turn_y_deg': yaw}
def covered(cam, branch, gator_boxes, W, H, others=()):
    """Pixels where the ray meets the branch first and the alligator behind it. With `others` (boxes), only those
    where none of them stands before the branch: the pixels the branch alone covers."""
    r = frame_rect(cam, branch, W, H)
    if r is None: return 0
    # only where the alligator's own boxes fall in the frame can a pixel of it be covered
    gr = None
    for gb in gator_boxes:
        Q = np.array(corners3(gb)); d = Q - cam['p']; z = d @ cam['f']
        if (z <= 0.05).any(): gr = [0, W, 0, H]; break
        x = ((d @ cam['r']) / (z * cam['th'] * W / H) + 1) / 2 * W; y = (1 - (d @ cam['u']) / (z * cam['th'])) / 2 * H
        gr = [x.min(), x.max(), y.min(), y.max()] if gr is None else [min(gr[0], x.min()), max(gr[1], x.max()), min(gr[2], y.min()), max(gr[3], y.max())]
    r = [max(r[0], gr[0]), min(r[1], gr[1]), max(r[2], gr[2]), min(r[3], gr[3])]
    if r[0] > r[1] or r[2] > r[3]: return 0
    xs = np.arange(max(0, int(r[0]) - 1), min(W, int(r[1]) + 2)); ys = np.arange(max(0, int(r[2]) - 1), min(H, int(r[3]) + 2))
    PX, PY = np.meshgrid(xs, ys); PX, PY = PX.ravel().astype(float), PY.ravel().astype(float)
    tb = hit(cam, branch, PX, PY, W, H)
    tg = np.full(len(PX), np.inf)
    for g in gator_boxes: tg = np.minimum(tg, hit(cam, g, PX, PY, W, H))
    m = np.isfinite(tb) & np.isfinite(tg) & (tb < tg)
    for o_ in others: m &= ~(hit(cam, o_, PX, PY, W, H) < tb)
    return int(m.sum())

# ---- 2. The frames the branch falls in (the stills' size) ----
FW, FH = C['formats']['sceneStill']['width'], C['formats']['sceneStill']['height']
PW, PH = C['formats']['preview']['width'], C['formats']['preview']['height']
out['frames'] = {'size': [FW, FH], 'new': {k: frame_rect(c, NEW, FW, FH) for k, c in cams.items()}, 'laid': {k: frame_rect(c, LAID, FW, FH) for k, c in cams.items()}}

# ---- 3. The alligator behind the branch, tick by tick ----
ticks = json.load(open(gator_json))
walk = json.load(open(walk_json))
view = C['views']['boardwalk.look']['state']
assert C['views']['boardwalk.test']['state']['tick'] == view['tick'] and C['views']['boardwalk.test']['state']['preset'] == view['preset']
assert walk['gator']['preset'] == view['preset'] and walk['gator']['tick'] == view['tick']
assert [t['tick'] for t in ticks] == list(range(len(ticks))) and len(ticks) == 961
g = {'preset': view['preset'], 'tick': view['tick'], 'ticks': [0, len(ticks) - 1]}
def gboxes(t): return [piece_box(p) for p in t['pieces']] + [piece_box(p) for p in t['eyes']]
J = ticks[view['tick']]
g['alongM'] = J['alongM']; g['deepM'] = J['deepM']; g['nose'] = walk['gator']['nose'][0]
g['tail'] = J['pieces'][-1]['p']
for key, box in (('new', NEW), ('laid', LAID)):
    g[key] = {}
    for name, cam in cams.items():
        at = {'judged_still': covered(cam, box, gboxes(J), FW, FH), 'judged_preview': covered(cam, box, gboxes(J), PW, PH)}
        per = [covered(cam, box, gboxes(t), PW, PH) for t in ticks]
        at['most_preview'] = max(per); at['most_at_tick'] = per.index(max(per)); at['ticks_with_any'] = sum(1 for v in per if v > 0)
        g[key][name] = at
out['gator'] = g

# ---- 4. alligator.test: a view from the walker's eye at the broken end ----
eye = walk['gator']['eyes']
assert abs(eye[1] - (end[1] + C['walk']['eyeHeightM'])) < 1e-9 and eye[0] == end[0] and eye[2] == end[2], eye
hfov = C['formats'][C['views']['alligator.test']['fovDegrees'].split('.')[1]]
vfov = math.degrees(2 * math.atan(math.tan(math.radians(hfov) / 2) * FH / FW))
at = {'eye': eye, 'hfov': hfov, 'vfov': vfov, 'frame': [FW, FH]}
# facing the temple (-z, as the set-back leaves him), tipped down by p degrees: the least tip that brings the branch into the frame
def tipped(p_deg, yaw_to=None):
    d = np.array([0.0, -math.sin(math.radians(p_deg)), -math.cos(math.radians(p_deg))])
    return cam_of(eye, np.array(eye) + d, vfov)
first = None
for p10 in range(0, 900):
    if frame_rect(tipped(p10 / 10), NEW, FW, FH) is not None: first = p10 / 10; break
at['leastTipDownForBranch'] = first
firstDeck = None
for p10 in range(0, 900):
    c_ = tipped(p10 / 10)
    x, y, z = proj(c_, [0, DECK_TOP, b['deckZ'][0]], FW, FH)
    if z > 0 and 0 <= y <= FH: firstDeck = p10 / 10; break
at['leastTipDownForDeckEnd'] = firstDeck
# the alligator's line where it passes nearest the broken end
gl = solid(A['1'], 'Alligator (wake)')['line']
best = min(((seg_pt((gl[i - 1][0], gl[i - 1][2]), (gl[i][0], gl[i][2]), (end[0], end[2])), i) for i in range(1, len(gl))), key=lambda v: v[0][0])
(dn, k), i = best
near = [gl[i - 1][0] + k * (gl[i][0] - gl[i - 1][0]), WATER, gl[i - 1][2] + k * (gl[i][2] - gl[i - 1][2])]
at['lineNearest'] = near; at['lineNearestM'] = dn
dv = np.array(near) - np.array(eye)
at['tipDownToLineNearest'] = math.degrees(math.atan2(-dv[1], math.hypot(dv[0], dv[2])))
cam_near = cam_of(eye, near, vfov)
at['branchInFrameAimedAtLine'] = frame_rect(cam_near, NEW, FW, FH)
at['lowerEdgeTipDownAimedAtLine'] = at['tipDownToLineNearest'] + vfov / 2
# pixels of the alligator the branch covers from the eye, at every tick, whatever the tip: three aims that hold the branch
aims = {'at the line where it passes nearest': cam_near}
for p_ in (55, 65, 75): aims[f'facing the temple, tipped {p_} degrees down'] = tipped(p_)
deck_boxes = [s for s in a2['solids'] if s['kind'] == 'platform']
at['aims'] = {}
for label, c_ in aims.items():
    per = [covered(c_, NEW, gboxes(t), FW, FH) for t in ticks[::2]]
    alone = [covered(c_, NEW, gboxes(t), FW, FH, others=deck_boxes) for t in ticks[::2]] if max(per) else [0]
    r_ = frame_rect(c_, NEW, FW, FH)
    at['aims'][label] = {'branchInFrame': r_, 'mostCovered': max(per), 'mostCoveredByBranchAlone': max(alone)}
# straight sight from the eye over the branch's far edge, down to the height of the alligator's back afloat
top_y = WATER + walk['gator']['liftM'] + walk['gator']['size'][1] / 2
far = []
for q in surface(NEW, 400):
    if abs(q[1] - b['topY']) > 1e-9: continue
    d = q - np.array(eye); t = (top_y - eye[1]) / d[1]; P = np.array(eye) + t * d
    far.append((P[2], P[0]))
at['backTopY'] = top_y
at['branchShadowLeastZ'] = min(far)[0]
t = (top_y - eye[1]) / (DECK_TOP - eye[1])
at['deckShadowLeastZ'] = eye[2] + t * (b['deckZ'][0] - eye[2])
out['alligatorTest'] = at

# ---- 5. LOOK's floating plank: is it clean? ----
# Read off LOOK by eye at its full size (2720 by 1530): the plank's two ends, in pixels.
PIX = [(230, 1385), (870, 1125)]
E = [cast(cams['LOOK'], x, y, 2720, 1530, WATER) for x, y in PIX]
e0, e1 = (float(E[0][0]), float(E[0][2])), (float(E[1][0]), float(E[1][2]))
pl = {'pixels': PIX, 'ends': [list(e0), list(e1)], 'lengthM': math.dist(e0, e1)}
pl['turn'] = math.degrees(math.atan2(-(e1[1] - e0[1]), e1[0] - e0[0]))
pw = solid(a2, PLANK)['size'][0]
pbox = {'centre': [(e0[0] + e1[0]) / 2, WATER, (e0[1] + e1[1]) / 2], 'size': [pl['lengthM'], 0.05, pw], 'turn_y_deg': pl['turn'], 'shape': 'box'}
pcs = box_corners(pbox)
pl['widthTaken'] = pw
gsize = solid(A['1'], 'Alligator (wake)')['size']
legs = [((gl[i - 1][0], gl[i - 1][2]), (gl[i][0], gl[i][2])) for i in range(1, len(gl))]
def seg_poly(a_, b_, poly):
    if inside_poly(a_, poly) or inside_poly(b_, poly): return 0.0
    return min(seg_seg(a_, b_, poly[j], poly[(j + 1) % len(poly)]) for j in range(len(poly)))
pl['alligatorLine'] = min(seg_poly(a_, b_, pcs) for a_, b_ in legs)
pl['alligatorLineCutsCentreLine'] = any(seg_seg(a_, b_, e0, e1) == 0.0 for a_, b_ in legs)
pl['alligatorBodyHalf'] = gsize[0] / 2
# where the leg crosses the plank's centre line
for a_, b_ in legs:
    d1 = (b_[0] - a_[0], b_[1] - a_[1]); d2 = (e1[0] - e0[0], e1[1] - e0[1]); den = d1[0] * d2[1] - d1[1] * d2[0]
    if abs(den) < 1e-12: continue
    s_ = ((e0[0] - a_[0]) * d2[1] - (e0[1] - a_[1]) * d2[0]) / den; u_ = ((e0[0] - a_[0]) * d1[1] - (e0[1] - a_[1]) * d1[0]) / den
    if 0 <= s_ <= 1 and 0 <= u_ <= 1: pl['cutAt'] = [a_[0] + s_ * d1[0], a_[1] + s_ * d1[1]]; pl['cutFromEnd0M'] = u_ * pl['lengthM']
fl = C['units']['boardwalk']['build']['falls']
pl['fallsKey'] = fl
ff = fl[0]; fp0 = a2a['path'][ff['path'][0] - len(a2['path'])]['p'] if False else None
# the fall floor's stretch: counted on the route's path points from the unit's first; here taken from the crossing's own points
route = [p['p'] for p in a2['path']] + [p['p'] for p in a2a['path']]
q0, q1 = route[ff['path'][0]], route[ff['path'][1]]
fl_len = math.dist((q0[0], q0[2]), (q1[0], q1[2])); fux, fuz = (q1[0] - q0[0]) / fl_len, (q1[2] - q0[2]) / fl_len
s0_, s1_ = ff.get('trimStartM', 0), fl_len - ff.get('trimEndM', 0); fhw = ff['widthM'] / 2
fall = [(q0[0] + fux * s0_ - fuz * fhw, q0[2] + fuz * s0_ + fux * fhw), (q0[0] + fux * s0_ + fuz * fhw, q0[2] + fuz * s0_ - fux * fhw),
        (q0[0] + fux * s1_ + fuz * fhw, q0[2] + fuz * s1_ - fux * fhw), (q0[0] + fux * s1_ - fuz * fhw, q0[2] + fuz * s1_ + fux * fhw)]
pl['fallFloor'] = {'x': [min(q[0] for q in fall), max(q[0] for q in fall)], 'z': [min(q[1] for q in fall), max(q[1] for q in fall)]}
pl['fallFloorGap'] = poly_poly(pcs, fall)
b['fallFloor'] = pl['fallFloor']; b['fallFloorGap'] = poly_poly(cs, fall)
pl['setBackPoint'] = walk['setBack']['point']
pl['setBackGap'] = gap_pt(pbox, (walk['setBack']['point'][0], walk['setBack']['point'][2]))
cp = [p['p'] for p in a2a['path']]
pl['crossingPath'] = min(seg_poly((cp[i - 1][0], cp[i - 1][2]), (cp[i][0], cp[i][2]), pcs) for i in range(1, len(cp))) - half
pl['crossingPoints'] = min(gap_pt(pbox, (p[0], p[2])) for p in cp)
def boat_plank():
    L2 = json.loads(json.dumps(L))
    [a for a in L2['areas'] if a['id'] == '2'][0]['solids'].append(dict(pbox, name='LOOK plank', kind='prop', moves=False))
    res = {}
    for i, n, f in (('9', 'Flat boat, waiting', 'line'), ('1', 'Flat boat', 'line_in')):
        bt = solid(A[i], n); pts = [(p[0], p[2]) for p in bt[f]]
        sw = sweep(L2, pts, skip=('Flat boat, waiting', 'Flat boat', 'The wave', 'Alligators scattering from the wave'), ylo=-1.35, yhi=0.65)
        res[f] = [d for d, x, z, k in sw if k[2] == 'LOOK plank']
    return res
pl['boat'] = boat_plank()
pl['clean'] = bool(pl['alligatorLine'] - pl['alligatorBodyHalf'] > 0 and pl['fallFloorGap'] > 0 and pl['crossingPath'] > 0)
out['plank'] = pl

# ---- 6. The walk's own measures, as written by its code ----
out['walk'] = {'setBack': walk['setBack'], 'walks': walk['walks'], 'tickSeconds': walk['gator']['tickSeconds']}

json.dump(out, open(out_path, 'w'), indent=1)
print(json.dumps(out, indent=1))

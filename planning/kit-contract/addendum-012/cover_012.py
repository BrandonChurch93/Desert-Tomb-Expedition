#!/usr/bin/env python3
"""Addendum 012: how many of the alligator's own pixels the fallen branch covers in the two judged views, tick by tick.
Usage: cover_012.py <repo> <base commit> <gator_ticks.json> <out.json>

A small drawing of its own, by straight sight lines through the middles of the pixels: the boxes and round trunks of
areas 1, 2, 2a and 3 of world/layout.json at the base commit (not the water, the bed, the vine curtain, which is cut
at the judged state, or the alligator's own entry), the alligator as the boxes the walk's code gives for each tick
(gator_ticks.json, written by zz_branch012.test.ts.txt), and the branch three ways: not there, as laid at the base
commit, as addendum 012 lays it. A pixel is the alligator's own where the alligator is the first thing met.
Two readings of the water: "water hides" (only what stands over the water line shows) and "water clear".
It is not the build's drawing: the counts are checked against the build's own STATED counts in the config's notes."""
import json, math, subprocess, sys
import numpy as np
repo, base, gator_json, out_path = sys.argv[1:5]
def show(rel):
    r = subprocess.run(['git', '-C', repo, 'show', f'{base}:{rel}'], capture_output=True)
    if r.returncode != 0: sys.exit('STOP (cover_012): git show failed: ' + r.stderr.decode())
    return r.stdout.decode('utf-8')
L = json.loads(show('world/layout.json')); C = json.loads(show('config/showcase.json'))
A = {a['id']: a for a in L['areas']}
WATER = L['water_level_y']
NAME = 'Fallen branch across the planks'
LAID = [s for s in A['2']['solids'] if s['name'] == NAME][0]
NEW = dict(LAID, centre=[-0.19, -0.64, 40.36], size=[1.13, 0.12, 0.12], turn_y_deg=33.4)
others = []
for i in ('1', '2', '2a', '3'):
    for s in A[i]['solids']:
        if s['kind'] in ('water', 'floor') or s['name'] == NAME or 'lligator' in s['name'] or s['name'].startswith('Vine curtain'): continue
        assert s['shape'] == 'box' or (s['shape'] == 'cylinder' and s.get('axis', 'y') == 'y'), s['name']
        others.append(s)

def cam_of(c):
    p = np.array(c['p'], float); f = np.array(c['look_at'], float) - p; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    return dict(p=p, f=f, r=r, u=u, th=math.tan(math.radians(c['vfov_deg']) / 2))
cams = {('LOOK' if c['scene'].startswith('LOOK') else 'S02'): cam_of(c) for c in A['2']['cameras']}
assert sorted(cams) == ['LOOK', 'S02']

def rays(cam, W, H, x0, x1, y0, y1):
    PX, PY = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
    x = ((PX.ravel() + 0.5) / W * 2 - 1) * cam['th'] * W / H; y = (1 - (PY.ravel() + 0.5) / H * 2) * cam['th']
    D = cam['f'][None, :] + x[:, None] * cam['r'][None, :] + y[:, None] * cam['u'][None, :]
    return D / np.linalg.norm(D, axis=1)[:, None]
def hit_box(o, D, centre, size, turn):
    t = math.radians(turn or 0)
    axes = (np.array([math.cos(t), 0, -math.sin(t)]), np.array([0, 1.0, 0]), np.array([math.sin(t), 0, math.cos(t)]))
    oc = o - np.array(centre, float)
    t0 = np.full(len(D), -np.inf); t1 = np.full(len(D), np.inf)
    for axis, h in zip(axes, (size[0] / 2, size[1] / 2, size[2] / 2)):
        oo = oc @ axis; dd = D @ axis
        with np.errstate(divide='ignore', invalid='ignore'):
            a = (-h - oo) / dd; b = (h - oo) / dd
        lo = np.minimum(a, b); hi = np.maximum(a, b)
        par = np.abs(dd) < 1e-12
        lo = np.where(par, -np.inf if abs(oo) <= h else np.inf, lo); hi = np.where(par, np.inf if abs(oo) <= h else -np.inf, hi)
        t0 = np.maximum(t0, lo); t1 = np.minimum(t1, hi)
    return np.where((t1 >= t0) & (t1 > 0), np.maximum(t0, 0), np.inf)
def hit_cyl(o, D, centre, size):
    r = size[0] / 2; h = size[1] / 2
    ox, oz = o[0] - centre[0], o[2] - centre[2]
    qa = D[:, 0] ** 2 + D[:, 2] ** 2; qb = 2 * (ox * D[:, 0] + oz * D[:, 2]); qc = ox * ox + oz * oz - r * r
    disc = qb * qb - 4 * qa * qc
    with np.errstate(divide='ignore', invalid='ignore'):
        sq = np.sqrt(np.where(disc >= 0, disc, 0)); t0 = (-qb - sq) / (2 * qa); t1 = (-qb + sq) / (2 * qa)
    # the round wall, then the two flat ends
    best = np.full(len(D), np.inf)
    for t in (t0, t1):
        y = o[1] + t * D[:, 1]
        ok = (disc >= 0) & (t > 0) & (np.abs(y - centre[1]) <= h)
        best = np.where(ok & (t < best), t, best)
    for cap in (centre[1] - h, centre[1] + h):
        with np.errstate(divide='ignore', invalid='ignore'):
            t = (cap - o[1]) / D[:, 1]
        x = o[0] + t * D[:, 0] - centre[0]; z = o[2] + t * D[:, 2] - centre[2]
        ok = (t > 0) & (x * x + z * z <= r * r)
        best = np.where(ok & (t < best), t, best)
    return best
def hit_solid(o, D, s):
    return hit_cyl(o, D, s['centre'], s['size']) if s['shape'] == 'cylinder' else hit_box(o, D, s['centre'], s['size'], s.get('turn_y_deg'))
def piece(p, clip_water):
    q = p['q']; assert abs(q[0]) < 1e-12 and abs(q[2]) < 1e-12
    yaw = math.degrees(2 * math.atan2(q[1], q[3]))
    c = list(p['p']); s = list(p['size'])
    if clip_water:
        top = c[1] + s[1] / 2; bot = max(c[1] - s[1] / 2, WATER)
        if top <= bot: return None
        c[1] = (top + bot) / 2; s[1] = top - bot
    return c, s, yaw
def corners(c, s, yaw):
    t = math.radians(yaw)
    return np.array([[c[0] + lx * math.cos(t) + lz * math.sin(t), c[1] + ly, c[2] - lx * math.sin(t) + lz * math.cos(t)]
                     for lx in (-s[0] / 2, s[0] / 2) for ly in (-s[1] / 2, s[1] / 2) for lz in (-s[2] / 2, s[2] / 2)])

def run(cam, W, H, ticks):
    """For each tick and each reading of the water: the alligator's own pixels with no branch, with the branch as laid, as 012 lays it."""
    o = cam['p']
    D = rays(cam, W, H, 0, W, 0, H)
    t_other = np.full(len(D), np.inf)
    for s in others: t_other = np.minimum(t_other, hit_solid(o, D, s))
    with np.errstate(divide='ignore'):
        tw = (WATER - o[1]) / D[:, 1]
    t_water = np.where(tw > 0, tw, np.inf)
    t_laid = hit_solid(o, D, LAID); t_new = hit_solid(o, D, NEW)
    idx = np.arange(len(D)).reshape(H, W)
    rows = []
    for T in ticks:
        row = {'tick': T['tick']}
        for reading, clip in (('water hides', True), ('water clear', False)):
            boxes = [b for b in (piece(p, clip) for p in T['pieces'] + T['eyes']) if b]
            if not boxes: row[reading] = [0, 0, 0]; continue
            Q = np.concatenate([corners(*b) for b in boxes]); d = Q - o; z = d @ cam['f']
            if (z <= 0.05).all(): row[reading] = [0, 0, 0]; continue
            if (z <= 0.05).any(): x0, x1, y0, y1 = 0, W, 0, H
            else:
                x = ((d @ cam['r']) / (z * cam['th'] * W / H) + 1) / 2 * W; y = (1 - (d @ cam['u']) / (z * cam['th'])) / 2 * H
                x0, x1, y0, y1 = max(0, int(x.min()) - 1), min(W, int(x.max()) + 2), max(0, int(y.min()) - 1), min(H, int(y.max()) + 2)
            if x0 >= x1 or y0 >= y1: row[reading] = [0, 0, 0]; continue
            sel = idx[y0:y1, x0:x1].ravel(); Ds = D[sel]
            tg = np.full(len(sel), np.inf)
            for c, s, yaw in boxes: tg = np.minimum(tg, hit_box(o, Ds, c, s, yaw))
            front = np.minimum(t_other[sel], t_water[sel]) if not clip else t_other[sel]
            # with "water hides" the boxes are already cut at the water line; with "water clear" nothing of the water is in the way
            if not clip: front = t_other[sel]
            own = np.isfinite(tg) & (tg < front)
            row[reading] = [int(own.sum()), int((own & (tg < t_laid[sel])).sum()), int((own & (tg < t_new[sel])).sum())]
        rows.append(row)
    return rows

ticks = json.load(open(gator_json))
view = C['views']['boardwalk.look']['state']
J = view['tick']
PW, PH = C['formats']['preview']['width'], C['formats']['preview']['height']
FW, FH = C['formats']['sceneStill']['width'], C['formats']['sceneStill']['height']
out = {'base': base, 'judgedTick': J, 'preview': [PW, PH], 'still': [FW, FH], 'solidsDrawn': len(others), 'cams': {}}
for name, cam in cams.items():
    rows = run(cam, PW, PH, ticks)
    big = run(cam, FW, FH, [ticks[J]])[0]
    res = {'still_at_judged': {k: big[k] for k in ('water hides', 'water clear')}}
    for reading in ('water hides', 'water clear'):
        own = [r[reading][0] for r in rows]; laid = [r[reading][1] for r in rows]; new = [r[reading][2] for r in rows]
        seen = [i for i, v in enumerate(own) if v > 0]
        even = [i for i in range(0, len(own), 2)]
        res[reading] = {
            'judged': rows[J][reading],
            'first_tick_with_any': seen[0] if seen else None, 'last_tick_with_any': seen[-1] if seen else None,
            'best_even_tick_no_branch': max(even, key=lambda i: own[i]), 'best_even_tick_laid': max(even, key=lambda i: laid[i]), 'best_even_tick_new': max(even, key=lambda i: new[i]),
            'most_no_branch': max(own), 'most_laid': max(laid), 'most_new': max(new),
            'most_covered_by_laid': max(a - b for a, b in zip(own, laid)), 'most_covered_by_new': max(a - b for a, b in zip(own, new)),
            'ticks_covered_by_laid': sum(1 for a, b in zip(own, laid) if a > b), 'ticks_covered_by_new': sum(1 for a, b in zip(own, new) if a > b),
            'ticks_new_covers': [[i for i, (a, b) in enumerate(zip(own, new)) if a > b][k] for k in (0, -1)] if any(a > b for a, b in zip(own, new)) else None,
            'by_tick': [[own[i], laid[i], new[i]] for i in range(len(own))],
        }
    out['cams'][name] = res
json.dump(out, open(out_path, 'w'))
for name, res in out['cams'].items():
    print('==', name, 'still at judged', res['still_at_judged'])
    for reading in ('water hides', 'water clear'):
        r = {k: v for k, v in res[reading].items() if k != 'by_tick'}
        print('  ', reading, r)

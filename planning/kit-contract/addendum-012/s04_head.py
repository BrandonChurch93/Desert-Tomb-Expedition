#!/usr/bin/env python3
"""Addendum 012, rule 6: does the layout's camera of S04 see a near head? No picture is opened.
Usage: s04_head.py <repo>. Straight sight lines from the camera of '04 The causeway steps' in world/layout.json,
through the middles of the pixels of a 2720x1530 frame, against the boxes of areas 2a, 3 and 4 (not water, not beds)."""
import json, math, sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
repo = sys.argv[1]
L = json.load(open(repo + '/world/layout.json'))
A = {a['id']: a for a in L['areas']}
cam = [c for c in A['3']['cameras'] if c['scene'].startswith('04')][0]
W, H = cam['picture_size']
p = np.array(cam['p'], float); f = np.array(cam['look_at'], float) - p; f /= np.linalg.norm(f)
r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); th = math.tan(math.radians(cam['vfov_deg']) / 2)
PX, PY = np.meshgrid(np.arange(W), np.arange(H))
x = ((PX.ravel() + 0.5) / W * 2 - 1) * th * W / H; y = (1 - (PY.ravel() + 0.5) / H * 2) * th
D = f[None, :] + x[:, None] * r[None, :] + y[:, None] * u[None, :]; D /= np.linalg.norm(D, axis=1)[:, None]
def hit_box(s):
    t = math.radians(s.get('turn_y_deg') or 0)
    axes = (np.array([math.cos(t), 0, -math.sin(t)]), np.array([0, 1.0, 0]), np.array([math.sin(t), 0, math.cos(t)]))
    oc = p - np.array(s['centre'], float); t0 = np.full(len(D), -np.inf); t1 = np.full(len(D), np.inf)
    for axis, h in zip(axes, [v / 2 for v in s['size']]):
        oo = oc @ axis; dd = D @ axis
        with np.errstate(divide='ignore', invalid='ignore'):
            a = (-h - oo) / dd; b = (h - oo) / dd
        t0 = np.maximum(t0, np.minimum(a, b)); t1 = np.minimum(t1, np.maximum(a, b))
    return np.where((t1 >= t0) & (t1 > 0), np.maximum(t0, 0), np.inf)
solids = [(i, s) for i in ('2a', '3', '4') for s in A[i]['solids'] if s['kind'] not in ('water', 'floor') or s['name'].startswith('Causeway deck')]
for i, s in solids: assert s['shape'] == 'box' or s['shape'] == 'cylinder', s
first = np.full(len(D), np.inf); who = np.full(len(D), -1)
for k, (i, s) in enumerate(solids):
    if s['shape'] != 'box': continue          # the round trunks of 2a stand behind this camera or beside it; left out, said in the print
    t = hit_box(s); nearer = t < first; first = np.where(nearer, t, first); who = np.where(nearer, k, who)
print('camera of S04 at', cam['p'], 'looking to', cam['look_at'], 'vfov', cam['vfov_deg'], 'frame', W, 'x', H)
print('round solids left out:', [s['name'] for i, s in solids if s['shape'] != 'box'])
for k, (i, s) in enumerate(solids):
    if 'head' not in s['name'].lower() or s['kind'] != 'statue': continue
    own = (who == k); n = int(own.sum()); whole = int(np.isfinite(hit_box(s)).sum())
    c = np.array(s['centre'], float)
    if n:
        xs = PX.ravel()[own]; ys = PY.ravel()[own]
        print('%-42s area %s: %7d px its own of %7d its box would fill (%.1f%% of the frame), x %d to %d, y %d to %d, centre %.2f m from the camera' % (s['name'], i, n, whole, 100 * n / (W * H), xs.min(), xs.max(), ys.min(), ys.max(), np.linalg.norm(c - p)))
    else:
        print('%-42s area %s: none of it shows (its box would fill %d px), centre %.2f m from the camera' % (s['name'], i, whole, np.linalg.norm(c - p)))

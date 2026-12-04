#!/usr/bin/env python3
"""Addendum 014, the manager's ask (b) of 7:44 PM MT, Dec 3, 2026: from the solved camera of picture 07, how much of the
gap's patch on the floor (x -0.1 to 0.8, z -17.2 to -16.7, y 0: the reader's estimate, rule 1) does the laid box of
"Roots sprawling over the floor on the path" hide? Usage: measure_014_floor_roots.py <layout.json> [<out.json>]
A point of the patch is hidden when the straight line from the camera's place to it passes through the box (a point that
lies under the box is hidden too). The box is turned about the upright axis as the build turns it (src/core/draw.ts,
turnAboutY: a turn of t degrees takes the box's own x to [cos t, 0, -sin t]); the other hand of turn is given beside it.
Nothing here opens a picture. Every figure comes from world/layout.json but the patch's four numbers (typed, the reader's)."""
import json, math, sys
import numpy as np

L = json.load(open(sys.argv[1], encoding='utf-8'))
A = [a for a in L['areas'] if a['id'] == '6'][0]
box = [s for s in A['solids'] if s['name'] == 'Roots sprawling over the floor on the path']
assert len(box) == 1 and box[0]['shape'] == 'box' and box[0]['kind'] == 'root', box
box = box[0]
cam = [c for c in A['cameras'] if c['scene'].startswith('07')]
assert len(cam) == 1
cam = cam[0]
P = np.array(cam['p'], float)
PATCH_X, PATCH_Z = (-0.1, 0.8), (-17.2, -16.7)
C, S = np.array(box['centre'], float), np.array(box['size'], float) / 2
W, H = cam['picture_size']
fwd = np.array(cam['look_at'], float) - P
fwd /= np.linalg.norm(fwd)
right = np.cross(fwd, [0, 1, 0]); right /= np.linalg.norm(right)
up = np.cross(right, fwd)
T = math.tan(math.radians(cam['vfov_deg']) / 2)


def pixel(q):
    d = np.asarray(q, float) - P
    z = d @ fwd
    return [float(W / 2 + (d @ right) / z / T * (H / 2)), float(H / 2 - (d @ up) / z / T * (H / 2))]


def share(turn_deg, n=400):
    t = math.radians(turn_deg)
    ax, az = np.array([math.cos(t), 0, -math.sin(t)]), np.array([math.sin(t), 0, math.cos(t)])   # the box's own x and z in the world
    R = np.array([ax, [0, 1, 0], az])                 # world -> the box's own axes
    xs = PATCH_X[0] + (np.arange(n) + 0.5) / n * (PATCH_X[1] - PATCH_X[0])
    zs = PATCH_Z[0] + (np.arange(n) + 0.5) / n * (PATCH_Z[1] - PATCH_Z[0])
    X, Z = np.meshgrid(xs, zs)
    Q = np.stack([X, np.zeros_like(X), Z], -1).reshape(-1, 3)
    o = R @ (P - C)
    d = (Q - P) @ R.T
    lo, hi = np.zeros(len(Q)), np.ones(len(Q))        # the slab test along the segment camera -> point
    for k in range(3):
        with np.errstate(divide='ignore', invalid='ignore'):
            t1, t2 = (-S[k] - o[k]) / d[:, k], (S[k] - o[k]) / d[:, k]
        par = np.abs(d[:, k]) < 1e-12
        a, b = np.minimum(t1, t2), np.maximum(t1, t2)
        a[par] = -np.inf if abs(o[k]) <= S[k] else np.inf
        b[par] = np.inf if abs(o[k]) <= S[k] else -np.inf
        lo, hi = np.maximum(lo, a), np.minimum(hi, b)
    hid = lo <= hi
    under = (np.abs((Q - C) @ ax) <= S[0]) & (np.abs((Q - C) @ az) <= S[2])
    in_frame = [0 <= pixel(q)[0] <= W and 0 <= pixel(q)[1] <= H for q in Q[:: max(1, len(Q) // 2000)]]
    return {'turnDeg': turn_deg, 'ownXInWorld': [round(float(v), 4) for v in ax], 'hiddenShare': round(float(hid.mean()), 4), 'underTheBoxShare': round(float(under.mean()), 4),
            'endsOfTheBoxAxis': [[round(float(v), 3) for v in (C - ax * S[0])], [round(float(v), 3) for v in (C + ax * S[0])]],
            'patchInFrameShareOfSample': round(sum(in_frame) / len(in_frame), 4), 'grid': [n, n]}


OUT = {'camera': {'scene': cam['scene'], 'p': cam['p'], 'look_at': cam['look_at'], 'vfov_deg': cam['vfov_deg']},
       'box': {k: box[k] for k in ('name', 'centre', 'size', 'turn_y_deg')}, 'patch': {'x': PATCH_X, 'z': PATCH_Z, 'y': 0},
       'patchCornersPixels': [[round(v) for v in pixel([x, 0, z])] for x in PATCH_X for z in PATCH_Z],
       'asTheBuildTurns': share(box['turn_y_deg']), 'theOtherHand': share(-box['turn_y_deg']), 'noBox': None}
# how high the line of sight passes: the camera's height over the box's top
OUT['cameraOverBoxTopM'] = round(float(P[1] - (C[1] + S[1])), 4)
print(json.dumps(OUT, indent=1))
if len(sys.argv) > 2:
    open(sys.argv[2], 'w', encoding='utf-8').write(json.dumps(OUT, indent=1))

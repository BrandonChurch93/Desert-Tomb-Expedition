#!/usr/bin/env python3
"""rodgrip43.py (King 1, round 43): how each of King 1's two rods sits against the fist that is to hold it, in the installed model.
By code only: nothing is drawn, no picture is made. Closest points are exact (point to triangle), not boxes.

  python3 rodgrip43.py <model.glb> <hands.json> <repoRoot> <out.json> [trial]      (trial: the model is a scratch copy made by seat43.py)

For each rod it gives
  the rod itself (axis, radius, length, where its lower end lies along the fist);
  whether any part of it lies inside the body's closed skin (winding number);
  the exact closest distance from the rod's surface to the skin, along the rod, and the pair of points that are closest;
  round the rod, how much of the circle has skin within reach (a held rod has fingers on the aisle side too);
  from each standing place of the walker: distance, pixels per millimetre in the judged still and in the preview, and the size in
  pixels of the open space between rod and fist as that eye would see it.
"""
import sys, os, json, math, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib43 import load, weld, components, closest_on_tris, winding, ray_hits

glb, hands_path, root, out_path = sys.argv[1:5]
sha, nbytes, prims = load(glb); P = prims[0]['P']; I = prims[0]['I']
first, wid = weld(P); L = components(wid[I], len(first))[wid]; comp = L[I[:, 0]]
labs, cnt = np.unique(L, return_counts=True)
BODY = labs[cnt.argmax()]; body = I[comp == BODY]
e = np.sort(np.concatenate([wid[body[:, [0, 1]]], wid[body[:, [1, 2]]], wid[body[:, [2, 0]]]]), axis=1); _, ec = np.unique(e, axis=0, return_counts=True)
assert (ec == 2).all(), 'the body skin is not closed'
H = json.load(open(hands_path)); TRIAL = 'trial' in sys.argv[5:]; assert TRIAL or H['model']['sha256'] == sha     # a trial copy keeps the installed model's vertex order, so the hand lists still hold
def expand(r): return np.array([i for a, b in r for i in range(a, b + 1)], dtype=np.int64)
hands = {n: expand(s['ranges']) for n, s in H['sets'].items()}
layout = json.load(open(root + '/world/layout.json')); A7 = [a for a in layout['areas'] if a['id'] == '7'][0]
cfg = json.load(open(root + '/config/showcase.json'))
EYE = layout['eye_height_m']; FLOOR = A7['floor_level']; BODYW = cfg['walk']['bodyWidthM']; HFOV = cfg['formats']['captureFovDegrees']
STILL_W = cfg['formats']['sceneStill']['width']; PREV_W = cfg['formats']['preview']['width']
plinth = [s for s in A7['solids'] if s['name'] == 'Plinth, left 1'][0]; king = [s for s in A7['solids'] if 'King 1' in s['name']][0]
path = [np.array(p['p'], float) for p in A7['path']]
kz = king['centre'][2]; front = plinth['centre'][0] + plinth['size'][0] / 2
# the walker's path crosses the king's own z between its second and third points
a, b = path[1], path[2]; s = (kz - a[2]) / (b[2] - a[2]); on_path = a + s * (b - a)
EYES = {
    'closest standing place (body against the plinth front, before him)': np.array([front + BODYW / 2, FLOOR + EYE, kz]),
    "on the walker's path, level with him": np.array([on_path[0], FLOOR + EYE, kz]),
    'centre of the aisle, level with him': np.array([0.0, FLOOR + EYE, kz]),
    "on the walker's path, 2 m before him": None, "at the torch stop of left pillar 2": np.array([path[2][0], FLOOR + EYE, path[2][2]]),
}
s2 = (kz + 2.0 - a[2]) / (b[2] - a[2]); EYES["on the walker's path, 2 m before him"] = np.array([(a + s2 * (b - a))[0], FLOOR + EYE, kz + 2.0])
fpx = lambda w: (w / 2) / math.tan(math.radians(HFOV / 2))

rng = np.random.default_rng(43)
def surface(T, n):
    u = rng.random((len(T), n, 1)); v = rng.random((len(T), n, 1)); f = u + v > 1; u = np.where(f, 1 - u, u); v = np.where(f, 1 - v, v)
    a, b, c = P[T[:, 0]][:, None], P[T[:, 1]][:, None], P[T[:, 2]][:, None]; return (a + (b - a) * u + (c - a) * v).reshape(-1, 3)

out = dict(what="King 1, round 43: each rod against its fist in the installed model. Millimetres are in the model's own metres x 1000; closest points are exact point-to-triangle.",
           model=dict(sha256=sha, bytes=nbytes, trialCopy=TRIAL, primitive0Points=int(len(P)), bodyPiecePoints=int(cnt.max()), bodyPieceClosed=True),
           scene=dict(eyeHeightM=EYE, floorLevel=FLOOR, bodyWidthM=BODYW, captureFovDegreesHorizontal=HFOV, stillWidthPx=STILL_W, previewWidthPx=PREV_W,
                      plinthFrontX=front, eyes={k: [round(float(x), 3) for x in v] for k, v in EYES.items()}), rods={})
rod_labels = [l for l, c in zip(labs, cnt) if c == 56]
for l in rod_labels:
    Q = P[L == l]; c = Q.mean(0); ax = np.linalg.svd(Q - c)[2][0]; ax = ax if ax[1] > 0 else -ax; tq = (Q - c) @ ax
    rad = np.linalg.norm((Q - c) - np.outer(tq, ax), axis=1); r = float(np.median(rad)); lo = c + ax * tq.min(); hi = c + ax * tq.max()
    hn = min(hands, key=lambda n: np.linalg.norm(P[hands[n]] - lo, axis=1).min()); idx = hands[hn]
    inset = np.zeros(len(P), bool); inset[idx] = True; hand_tri = inset[body].all(1)
    th = (P[idx] - lo) @ ax                                                            # the hand along the rod, from the rod's lower end
    cen = P[body].mean(1); near = np.linalg.norm(cen - lo, axis=1) < 0.45; T = body[near]; A, B, C = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; in_hand = hand_tri[near]
    # 1. inside the skin anywhere?
    axis_pts = lo + np.outer(np.linspace(0, tq.max() - tq.min(), 117), ax); wn = winding(axis_pts, P[body[:, 0]], P[body[:, 1]], P[body[:, 2]])
    # 2. exact closest distance, rod surface to skin
    S = surface(I[comp == l], 90); d, cp, ti = closest_on_tris(S, A, B, C); ts = (S - lo) @ ax
    k = int(d.argmin()); bands = []
    for t0 in np.arange(0, tq.max() - tq.min(), 0.02):
        m = (ts >= t0) & (ts < t0 + 0.02)
        if m.any(): j = np.flatnonzero(m)[d[m].argmin()]; bands.append(dict(fromMm=round(t0 * 1000), toMm=round((t0 + 0.02) * 1000), closestMm=round(float(d[j]) * 1000, 1), onTheHandSet=bool(in_hand[ti[j]])))
    # 3. round the rod: rays from the axis, square to it; 0 degrees = toward the aisle
    e0 = np.array([1.0, 0, 0]); e0 = e0 - (e0 @ ax) * ax; e0 /= np.linalg.norm(e0); e1 = np.cross(ax, e0)
    degs = np.arange(0, 360, 5); tt = np.arange(0.0025, min(0.20, th.max()), 0.005)
    O = np.repeat(lo + np.outer(tt, ax), len(degs), 0); D = np.tile(np.cos(np.deg2rad(degs))[:, None] * e0 + np.sin(np.deg2rad(degs))[:, None] * e1, (len(tt), 1))
    hits = ray_hits(O, D, A, B, C); first_hit = np.array([h[0] if len(h) else np.inf for h in hits]).reshape(len(tt), len(degs)) - r
    wrap = []
    for i, t in enumerate(tt):
        m = first_hit[i] < 0.060; arc = degs[m]
        wrap.append(dict(mmAlongRod=round(float(t) * 1000, 1), degreesWithSkinWithin60mm=int(m.sum() * 5), fromDeg=int(arc.min()) if m.any() else None, toDeg=int(arc.max()) if m.any() else None,
                         nearestMm=round(float(first_hit[i].min()) * 1000, 1) if np.isfinite(first_hit[i].min()) else None,
                         skinOnAisleSideWithin250mm=bool((first_hit[i][(degs <= 60) | (degs >= 300)] < 0.25).any())))
    held = [w for w in wrap if w['mmAlongRod'] <= th.max() * 1000]
    # 4. what each eye would see of the open space between the closest pair
    eyes = {}
    for name, eye in EYES.items():
        mid = (S[k] + cp[k]) / 2; v = mid - eye; dist = float(np.linalg.norm(v)); v /= dist; gap = cp[k] - S[k]; across = gap - (gap @ v) * v
        rodv = ax - (ax @ v) * v
        eyes[name] = dict(distanceM=round(dist, 3), elevationDeg=round(math.degrees(math.asin(v[1])), 1), pxPerMmStill=round(fpx(STILL_W) / dist / 1000, 3), pxPerMmPreview=round(fpx(PREV_W) / dist / 1000, 3),
                          closestGapAcrossTheViewMm=round(float(np.linalg.norm(across)) * 1000, 1), closestGapPxStill=round(float(np.linalg.norm(across)) * fpx(STILL_W) / dist, 1), closestGapPxPreview=round(float(np.linalg.norm(across)) * fpx(PREV_W) / dist, 1),
                          rodWidthPxStill=round(2 * r * fpx(STILL_W) / dist, 1), rodWidthPxPreview=round(2 * r * fpx(PREV_W) / dist, 1), rodForeshortening=round(float(np.linalg.norm(rodv)), 3))
    out['rods'][str(int(l))] = dict(
        hand=hn, radiusMm=round(r * 1000, 1), radiusMinMaxMm=[round(float(rad.min()) * 1000, 1), round(float(rad.max()) * 1000, 1)], lengthMm=round(float(tq.max() - tq.min()) * 1000, 1),
        lowerEnd=[round(float(x), 4) for x in lo], upperEnd=[round(float(x), 4) for x in hi], axis=[round(float(x), 4) for x in ax],
        handAlongRodMm=[round(float(th.min()) * 1000, 1), round(float(th.max()) * 1000, 1)],
        rodLowerEndLiesMmAboveTheHandsLowestPoint=round(-float(th.min()) * 1000, 1),
        axisPointsInsideTheBodySkin=int((wn > 0.5).sum()), axisPointsTested=len(wn),
        closest=dict(mm=round(float(d[k]) * 1000, 1), mmAlongRod=round(float(ts[k]) * 1000, 1), onRod=[round(float(x), 4) for x in S[k]], onSkin=[round(float(x), 4) for x in cp[k]], onTheHandSet=bool(in_hand[ti[k]]),
                     direction=[round(float(x), 3) for x in (cp[k] - S[k]) / d[k]]),
        closestBy20mmBands=bands, rodSurfaceSamples=int(len(S)),
        roundTheRodWithinTheHand=dict(rows=held, mostDegreesWithSkinWithin60mm=max(w['degreesWithSkinWithin60mm'] for w in held), anySkinOnAisleSide=any(w['skinOnAisleSideWithin250mm'] for w in held)),
        eyes=eyes)
json.dump(out, open(out_path, 'w'), indent=1)
print('written', out_path)

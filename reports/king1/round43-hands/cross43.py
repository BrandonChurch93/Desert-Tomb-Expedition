#!/usr/bin/env python3
"""cross43.py (King 1, round 43): where a fist's skin passes through another surface of the installed figure, and what a standing eye could see of it.
By code only; no picture.

  python3 cross43.py <model.glb> <hands.json> <rodgrip43.json> <out.json> [trial]

A crossing is a point where an edge of one surface goes through a triangle of the other (both ways are counted). For each fist and each
partner surface: how many crossings, the box they fill in millimetres, and from each standing eye how many are met by a clear sight line
(nothing nearer within 2 mm) and the box those fill in pixels of the judged still.
"""
import sys, os, json, math, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib43 import load, weld, components, ray_hits

glb, hands_path, grip_path, out_path = sys.argv[1:5]; TRIAL = 'trial' in sys.argv[5:]
sha, nbytes, prims = load(glb); P = prims[0]['P']; I = prims[0]['I']
first, wid = weld(P); L = components(wid[I], len(first))[wid]; comp = L[I[:, 0]]; labs, cnt = np.unique(L, return_counts=True); BODY = labs[cnt.argmax()]
H = json.load(open(hands_path)); G = json.load(open(grip_path)); assert sha == G['model']['sha256'] and (TRIAL or H['model']['sha256'] == sha)
def expand(r): return np.array([i for a, b in r for i in range(a, b + 1)], dtype=np.int64)
def edges_of(T): return np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0)
def cross_points(X, E, X2, T2):
    if not len(E) or not len(T2): return np.zeros((0, 3))
    O = X[E[:, 0]]; D = X[E[:, 1]] - O; hits = ray_hits(O, D, X2[T2[:, 0]], X2[T2[:, 1]], X2[T2[:, 2]], chunk=128)
    pts = [O[i] + t * D[i] for i, h in enumerate(hits) for t in h if 1e-4 < t < 1 - 1e-4]; return np.array(pts).reshape(-1, 3)
centre = np.mean([v['lowerEnd'] for v in G['rods'].values()], axis=0) + np.array([0, 0.03, 0])
allV = np.concatenate([P[I]] + [p['P'][p['I']] for p in prims[1:]]); allV = allV[np.linalg.norm(allV.mean(1) - centre, axis=1) < 0.9]
fp = (G['scene']['stillWidthPx'] / 2) / math.tan(math.radians(G['scene']['captureFovDegreesHorizontal'] / 2))
rodlabel = {int(k): v['hand'].replace('hand', 'rod') for k, v in G['rods'].items()}
out = dict(what="King 1, round 43: where each fist's skin passes through another surface, and what each standing eye could meet of it. Millimetres on the model; pixels of the judged still.",
           model=dict(sha256=sha, bytes=nbytes, trialCopy=TRIAL), fists={})
for hn, s in H['sets'].items():
    inset = np.zeros(len(P), bool); inset[expand(s['ranges'])] = True; T = I[(comp == BODY) & inset[I].all(1)]; E = edges_of(T); c = P[np.unique(T)].mean(0)
    partners = {}
    ob = I[(comp == BODY) & ~inset[I].any(1)]; ob = ob[np.linalg.norm(P[ob].mean(1) - c, axis=1) < 0.40]
    other = [n for n in H['sets'] if n != hn][0]; oset = np.zeros(len(P), bool); oset[expand(H['sets'][other]['ranges'])] = True; oin = oset[ob].all(1)
    partners['the other fist'] = (P, ob[oin]); partners['the rest of the body skin (forearms, chest)'] = (P, ob[~oin])
    for l in labs:
        if l == BODY: continue
        Tl = I[comp == l]; Tl = Tl[np.linalg.norm(P[Tl].mean(1) - c, axis=1) < 0.40]
        if len(Tl): partners[rodlabel.get(int(l), f'piece of primitive 0 with {int(cnt[labs == l][0])} points, y {P[L == l][:, 1].min():.2f} to {P[L == l][:, 1].max():.2f}')] = (P, Tl)
    for pi, p in enumerate(prims[1:], 1):
        Tp = p['I'][np.linalg.norm(p['P'][p['I']].mean(1) - c, axis=1) < 0.40]
        if len(Tp): partners[f"primitive {pi} ({len(p['P'])} points, y {p['P'][:, 1].min():.2f} to {p['P'][:, 1].max():.2f})"] = (p['P'], Tp)
    rows = {}
    for name, (X2, T2) in partners.items():
        pts = np.concatenate([cross_points(P, E, X2, T2), cross_points(X2, edges_of(T2), P, T)])
        if not len(pts): 
            if 'rod' in name or 'fist' in name: rows[name] = dict(crossings=0)
            continue
        row = dict(crossings=int(len(pts)), boxMm=[round(float(x) * 1000) for x in np.ptp(pts, axis=0)], centre=[round(float(x), 3) for x in pts.mean(0)], eyes={})
        for en, eye in G['scene']['eyes'].items():
            eye = np.array(eye, float); d = pts - eye; dist = np.linalg.norm(d, axis=1); dn = d / dist[:, None]
            hits = ray_hits(np.repeat(eye[None], len(pts), 0), dn, allV[:, 0], allV[:, 1], allV[:, 2], chunk=64); seen = np.array([not (len(h) and h[0] < dist[i] - 0.002) for i, h in enumerate(hits)])
            f = centre - eye; f /= np.linalg.norm(f); r = np.cross(f, [0, 1.0, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); q = pts[seen] - eye
            box = [round(float(np.ptp((q @ r) / (q @ f) * fp)), 1), round(float(np.ptp((q @ u) / (q @ f) * fp)), 1)] if seen.sum() > 1 else [0, 0]
            row['eyes'][en] = dict(crossingsMetByAClearSightLine=int(seen.sum()), theirBoxPxStill=box)
        rows[name] = row
    out['fists'][hn] = rows
json.dump(out, open(out_path, 'w'), indent=1); print('written', out_path)

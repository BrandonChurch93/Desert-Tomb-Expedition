#!/usr/bin/env python3
"""furrows43.py (King 1, round 43): the furrows between the fingers of each fist, found on the installed skin itself, by code. No picture.

  python3 furrows43.py <model.glb> <hands.json> <rodgrip43.json> <out.json>

The fist's skin is compared with the same skin smoothed (40 rounds of neighbour averaging on the welded mesh): a point lying 0.7 mm or more
inside the smoothed skin is furrow. Joined furrow points make one furrow; each is given its length, width and depth in millimetres, how far
it lies from the rod, and, from each standing eye, how many of its points face that eye unhidden and its size in pixels there.
"""
import sys, os, json, math, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib43 import load, weld, components, ray_hits

glb, hands_path, grip_path, out_path = sys.argv[1:5]
sha, nbytes, prims = load(glb); P = prims[0]['P']; N = prims[0]['N']; I = prims[0]['I']
first, wid = weld(P); L = components(wid[I], len(first))[wid]; comp = L[I[:, 0]]; labs, cnt = np.unique(L, return_counts=True); BODY = labs[cnt.argmax()]
H = json.load(open(hands_path)); G = json.load(open(grip_path)); assert H['model']['sha256'] == sha == G['model']['sha256']
def expand(r): return np.array([i for a, b in r for i in range(a, b + 1)], dtype=np.int64)
body = I[comp == BODY]; WB = wid[body]; nw = len(first); Pw = P[first]
Nw = np.zeros((nw, 3)); np.add.at(Nw, wid, N); Nw /= np.maximum(np.linalg.norm(Nw, axis=1, keepdims=True), 1e-12)
e = np.unique(np.sort(np.concatenate([WB[:, [0, 1]], WB[:, [1, 2]], WB[:, [2, 0]]]), axis=1), axis=0)
deg = np.zeros(nw); np.add.at(deg, e[:, 0], 1); np.add.at(deg, e[:, 1], 1)
S = Pw.copy()
for _ in range(40):
    acc = np.zeros_like(S); np.add.at(acc, e[:, 0], S[e[:, 1]]); np.add.at(acc, e[:, 1], S[e[:, 0]]); S = np.where(deg[:, None] > 0, 0.5 * S + 0.5 * acc / np.maximum(deg, 1)[:, None], S)
relief = ((Pw - S) * Nw).sum(1) * 1000                                                 # mm; negative = inside the smoothed skin
fpx = lambda w: (w / 2) / math.tan(math.radians(G['scene']['captureFovDegreesHorizontal'] / 2)); SW = G['scene']['stillWidthPx']; PW = G['scene']['previewWidthPx']
out = dict(what='King 1, round 43: furrows between the fingers on the installed skin (millimetres on the skin; pixels are projected sizes from each standing eye, counted only where the furrow faces the eye unhidden).',
           model=dict(sha256=sha, bytes=nbytes), smoothing='40 rounds of neighbour averaging, half weight', furrowIsMmInside=0.7, hands={})
A, B, C = P[body[:, 0]], P[body[:, 1]], P[body[:, 2]]
for hn, s in H['sets'].items():
    hw = np.unique(wid[expand(s['ranges'])]); inh = np.zeros(nw, bool); inh[hw] = True
    rod = [v for v in G['rods'].values() if v['hand'] == hn][0]; lo = np.array(rod['lowerEnd']); ax = np.array(rod['axis'])
    fur = inh & (relief <= -0.7); ee = e[fur[e[:, 0]] & fur[e[:, 1]]]
    lab = np.arange(nw)
    while True:
        m = np.minimum(lab[ee[:, 0]], lab[ee[:, 1]]); new = lab.copy(); np.minimum.at(new, ee[:, 0], m); np.minimum.at(new, ee[:, 1], m); new = new[new]
        if (new == lab).all(): break
        lab = new
    rows = []
    for l in np.unique(lab[fur]):
        idx = np.flatnonzero(fur & (lab == l))
        if len(idx) < 4: continue
        Q = Pw[idx]; c = Q.mean(0); u, sv, vt = np.linalg.svd(Q - c); pr = (Q - c) @ vt.T; length = float(np.ptp(pr[:, 0])); width = float(np.ptp(pr[:, 1]))
        if length < 0.012: continue
        v = c - lo; t = float(v @ ax); dr = float(np.linalg.norm(v - t * ax)) - rod['radiusMm'] / 1000
        row = dict(points=int(len(idx)), lengthMm=round(length * 1000, 1), widthMm=round(width * 1000, 1), deepestMm=round(float(-relief[idx].min()), 1), medianDepthMm=round(float(-np.median(relief[idx])), 1),
                   centre=[round(float(x), 3) for x in c], mmAlongRod=round(t * 1000), mmFromRodSurface=round(dr * 1000, 1), angleToRodDeg=round(math.degrees(math.acos(min(1.0, abs(float(vt[0] @ ax))))), 0), eyes={})
        for en, eye in G['scene']['eyes'].items():
            eye = np.array(eye, float); d = Q - eye; dist = np.linalg.norm(d, axis=1); dn = d / dist[:, None]; facing = (Nw[idx] * dn).sum(1) < 0
            hits = ray_hits(np.repeat(eye[None], len(Q), 0), dn, A, B, C, chunk=64); clear = np.array([not (len(h) and h[0] < dist[i] - 0.0015) for i, h in enumerate(hits)])
            vis = facing & clear; md = float(dist.mean()); view = (c - eye) / np.linalg.norm(c - eye)
            def proj(vec): return float(np.linalg.norm(vec - (vec @ view) * view))
            row['eyes'][en] = dict(pointsSeen=int(vis.sum()), lengthPxStill=round(proj(vt[0]) * length * fpx(SW) / md, 1), widthPxStill=round(proj(vt[1]) * width * fpx(SW) / md, 1),
                                   lengthPxPreview=round(proj(vt[0]) * length * fpx(PW) / md, 1), widthPxPreview=round(proj(vt[1]) * width * fpx(PW) / md, 1))
        rows.append(row)
    rows.sort(key=lambda r: -r['lengthMm'])
    out['hands'][hn] = dict(skinPoints=int(len(hw)), furrowPoints=int(fur.sum()), reliefMmRange=[round(float(relief[hw].min()), 1), round(float(relief[hw].max()), 1)], furrows12mmOrLonger=len(rows), furrows=rows)
json.dump(out, open(out_path, 'w'), indent=1); print('written', out_path)

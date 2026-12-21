#!/usr/bin/env python3
"""sight43.py (King 1, round 43): what a standing walker's eye could see of each rod against its fist, counted in pixels by code.
No picture is made or saved: the depth and name of the nearest surface along each sight line are held as numbers only and are thrown away.

  python3 sight43.py <model.glb> <hands.json> <rodgrip43.json of that same model> <out.json> [trial]

For each eye (from rodgrip43.json) and each width (the judged still and the preview) and each rod, over the part of the rod that lies along its fist:
  how many pixels of the rod the eye sees and how many it would see were the rod alone (so: how much a finger covers; a gripped rod is partly covered);
  along the rod's outline, what lies next to it (fist, other body, another piece, nothing) and how far behind the rod that neighbour is, in millimetres;
  straight behind each rod pixel, what the sight line meets next and how far behind;
  how many pixels the fist's skin slides against the rod when the eye moves 0.10 m sideways (a head sway) - the sign that the rod is not held.
"""
import sys, os, json, math, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib43 import load, weld, components

glb, hands_path, grip_path, out_path = sys.argv[1:5]
sha, nbytes, prims = load(glb); P = prims[0]['P']; I = prims[0]['I']
first, wid = weld(P); L = components(wid[I], len(first))[wid]; comp = L[I[:, 0]]
labs, cnt = np.unique(L, return_counts=True); BODY = labs[cnt.argmax()]
H = json.load(open(hands_path)); G = json.load(open(grip_path)); TRIAL = 'trial' in sys.argv[5:]; assert sha == G['model']['sha256'] and (TRIAL or H['model']['sha256'] == sha)
def expand(r): return np.array([i for a, b in r for i in range(a, b + 1)], dtype=np.int64)
inhand = {}
for n, s in H['sets'].items(): m = np.zeros(len(P), bool); m[expand(s['ranges'])] = True; inhand[n] = m
RODS = {int(k): v for k, v in G['rods'].items()}
NAMES = ['nothing', 'near fist', 'far fist', 'other body skin', 'near rod', 'far rod', 'another piece of the figure']
# one triangle list with a name for each triangle
tris = []; tid = []
t = I; c = comp
ids = np.full(len(t), 6); ids[c == BODY] = 3
ids[(c == BODY) & inhand['near hand'][t].all(1)] = 1; ids[(c == BODY) & inhand['far hand'][t].all(1)] = 2
for l, v in RODS.items(): ids[c == l] = 4 if v['hand'] == 'near hand' else 5
V = [P[t]]; tid = [ids]
for p in prims[1:]: V.append(p['P'][p['I']]); tid.append(np.full(len(p['I']), 6))
V = np.concatenate(V); tid = np.concatenate(tid)
centre = np.mean([v['lowerEnd'] for v in RODS.values()], axis=0) + np.array([0, 0.03, 0])
keep = np.linalg.norm(V.mean(1) - centre, axis=1) < 0.75; V = V[keep]; tid = tid[keep]

def look(eye):
    f = centre - eye; f /= np.linalg.norm(f); r = np.cross(f, [0, 1.0, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); return r, u, f
def raster(eye, fpx, half, skip=()):
    """Nearest surface along each sight line: depth along the line of sight (m) and name. Numbers only."""
    r, u, f = look(eye); W = 2 * half + 1; depth = np.full((W, W), np.inf); name = np.zeros((W, W), np.int8)
    rel = V - eye; z = rel @ f; x = (rel @ r) / z * fpx + half; y = -(rel @ u) / z * fpx + half
    for k in range(len(V)):
        if tid[k] in skip: continue
        xs, ys, zs = x[k], y[k], z[k]
        x0 = max(int(math.floor(xs.min())), 0); x1 = min(int(math.ceil(xs.max())), W - 1); y0 = max(int(math.floor(ys.min())), 0); y1 = min(int(math.ceil(ys.max())), W - 1)
        if x0 > x1 or y0 > y1: continue
        den = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
        if abs(den) < 1e-12: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.0, np.arange(y0, y1 + 1) + 0.0)
        a = ((ys[1] - ys[2]) * (gx - xs[2]) + (xs[2] - xs[1]) * (gy - ys[2])) / den; b = ((ys[2] - ys[0]) * (gx - xs[2]) + (xs[0] - xs[2]) * (gy - ys[2])) / den; c = 1 - a - b
        m = (a >= 0) & (b >= 0) & (c >= 0)
        if not m.any(): continue
        d = 1.0 / (a / zs[0] + b / zs[1] + c / zs[2]); sub = depth[y0:y1 + 1, x0:x1 + 1]; nm = name[y0:y1 + 1, x0:x1 + 1]; w = m & (d < sub); sub[w] = d[w]; nm[w] = tid[k]
    return depth, name, (r, u, f)

def measure(eye, width, rod_label, rod):
    fpx = (width / 2) / math.tan(math.radians(G['scene']['captureFovDegreesHorizontal'] / 2)); rid = 4 if rod['hand'] == 'near hand' else 5; fist = 1 if rid == 4 else 2
    dist = float(np.linalg.norm(centre - eye)); half = int(0.33 / dist * fpx) + 4
    depth, name, (r, u, f) = raster(eye, fpx, half); d0, n0, _ = raster(eye, fpx, half, skip=(4, 5))          # with, and without, the rods
    da, na, _ = raster(eye, fpx, half, skip=(1, 2, 3, 6))                                                       # the rods alone
    yy, xx = np.mgrid[0:2 * half + 1, 0:2 * half + 1]
    def world(dm): 
        return eye + (dm[..., None] * (f + ((xx - half) / fpx)[..., None] * r - ((yy - half) / fpx)[..., None] * u))
    lo = np.array(rod['lowerEnd']); ax = np.array(rod['axis']); span = rod['handAlongRodMm'][1] / 1000
    ta = (world(np.where(np.isfinite(da), da, 1.0)) - lo) @ ax; alone = (na == rid) & (ta >= 0) & (ta <= span); seen = alone & (name == rid)
    step = (d0 - depth)[seen] * 1000; behind = n0[seen]
    # outline: rod pixels with a neighbour that is not rod
    out = dict(pxPerMm=round(fpx / dist / 1000, 3), rodPixelsAlongTheFistIfAlone=int(alone.sum()), rodPixelsAlongTheFistSeen=int(seen.sum()),
               coveredByAFingerPercent=round(100 * (1 - seen.sum() / max(1, alone.sum())), 1))
    out['straightBehindTheRod'] = {NAMES[i]: dict(pixels=int((behind == i).sum()), medianMmBehind=round(float(np.median(step[behind == i])), 1) if i and (behind == i).any() else None,
                                                   leastMmBehind=round(float(step[behind == i].min()), 1) if i and (behind == i).any() else None) for i in np.unique(behind)}
    nb = []; 
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        ny = np.clip(yy + dy, 0, 2 * half); nx = np.clip(xx + dx, 0, 2 * half); m = seen & (name[ny, nx] != rid) & (name[ny, nx] != (9 - rid))
        nb.append(np.stack([name[ny, nx][m], (depth[ny, nx] - depth)[m] * 1000], 1))
    nb = np.concatenate(nb); out['outlinePixelPairs'] = int(len(nb)); out['alongTheOutline'] = {}
    for i in np.unique(nb[:, 0]).astype(int):
        s = nb[nb[:, 0] == i, 1]
        out['alongTheOutline'][NAMES[i]] = dict(pairs=int(len(s)), medianMmBehind=round(float(np.median(s)), 1) if i else None, leastMmBehind=round(float(s.min()), 1) if i else None,
                                                pairsWithin5mm=int((np.abs(s) < 5).sum()) if i else 0, pairsMoreThan15mmBehind=int((s > 15).sum()) if i else int(len(s)))
    fs = step[behind == fist]
    out['slideOfFistAgainstRodFor100mmHeadSwayPx'] = round(float(np.median(fs)) / 1000 * 0.10 * fpx / dist ** 2, 2) if len(fs) else None
    # the sight line through the middle of the rod's lower end: what it meets after the rod, and how far behind
    q = lo - eye; zq = q @ f; px = int(round((q @ r) / zq * fpx + half)); py = int(round(-(q @ u) / zq * fpx + half))
    out['sightLineThroughTheRodsLowerEnd'] = dict(meetsNext=NAMES[int(n0[py, px])], mmBehindTheRodEnd=round(float(d0[py, px] - zq) * 1000, 1) if np.isfinite(d0[py, px]) else None)
    return out

res = dict(what='King 1, round 43: pixels by code from each standing eye. No picture made or kept. Rod pixels are counted only along the part of the rod that lies along its fist.',
           model=dict(sha256=sha, bytes=nbytes, trialCopy=TRIAL), lookAt=[round(float(x), 3) for x in centre], trianglesUsed=int(len(V)), eyes={})
for en, eye in G['scene']['eyes'].items():
    eye = np.array(eye, float); res['eyes'][en] = dict(eye=[float(x) for x in eye], distanceM=round(float(np.linalg.norm(centre - eye)), 3))
    for wn, w in (('still', G['scene']['stillWidthPx']), ('preview', G['scene']['previewWidthPx'])):
        for l, rod in RODS.items(): res['eyes'][en][f"{wn} {w} px wide, {rod['hand'].replace('hand', 'rod')}"] = measure(eye, w, l, rod)
    print(en, 'ok', flush=True)
json.dump(res, open(out_path, 'w'), indent=1); print('written', out_path)

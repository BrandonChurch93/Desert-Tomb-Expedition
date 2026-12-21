"""vis30.py <glb> : which surfaces of King 1's fists and wrists a walker actually sees, by code (no picture written, nothing marked).
For each camera (the 20 walk frames of walk28.mjs, the walker's-eye frame, the close approach of cams30.mjs, the front view) every triangle of the model is
projected and painted back to front into a hidden picture of class numbers, 4 times finer than the frame's own pixels; the classes' pixels are counted.
Classes: per hand (z+ / z-): each finger (1 index .. 4 little) split by where its skin faces in the hand's own frame (out = away from the palm, the
finger's outer end where the knuckles are; front = toward the viewer's side (+x); groove = toward the neighbouring finger; rest), the thumb, the three
blocks of palm and back, the cuff pieces at the wrist, and the forearm's skin in rings 1 to 5 next to the wrist."""
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, weld, components
from fistgold_king1 import fist_pieces
LOOK = np.array([-3.55, -1.0, -75.40]); POS = np.array([0, -1.85, -71.277]); dxz = (POS - LOOK) * [1, 0, 1]; dxz /= np.linalg.norm(dxz)
def cam_of(c):
    if c == 'front': return [1.5, -1.035, -75.4], [-3.85, -1.035, -75.4], 42.3, 2720, 1530
    if c == 'eye': return POS, LOOK, 61.84, 1360, 765
    if c == 'close': return LOOK * [1, 0, 1] + 1.5 * dxz + [0, -1.85, 0], LOOK, 61.84, 2720, 1530
    i = int(c.split(':')[1]); return [0.0, -2.014, -70.4 - 0.1083 * i], LOOK, 61.84, 1360, 765
glb = sys.argv[1]; j, prims = load_glb(glb); d = prims[0]; P = d['POSITION'].astype(np.float64); I = d['I']
first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}; size = dict(zip(labs.tolist(), cnt.tolist()))
big = labs[np.argmax(cnt)]; skinF = I[(lab[I] == big).all(1)]
fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
tc = np.zeros(len(I), np.int32); names = {0: 'other'}
for hi, sgn in ((1, +1), (2, -1)):
    mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn); hn = 'z+' if sgn > 0 else 'z-'
    fing = sorted([l for l in core if size[int(l)] == 504], key=lambda l: -float((cen[l] - mid) @ a)); thumb = [l for l in core if size[int(l)] == 392][0]; blocks = [l for l in core if size[int(l)] == 260]
    bc = np.mean([cen[l] for l in blocks], 0); ax = [np.linalg.svd(P[lab == l] - P[lab == l].mean(0), full_matrices=False)[2] for l in fing]
    n = np.mean([v[2] * np.sign(v[2] @ a) for v in ax], 0); n /= np.linalg.norm(n); fc = np.mean([cen[l] for l in fing], 0)
    o = fc - bc; o -= (o @ n) * n; o /= np.linalg.norm(o); p = np.cross(n, o); p = p if p[0] > 0 else -p
    tl = lab[I[:, 0]]
    for k, l in enumerate(fing):
        m = tl == l; gn, go, gp = np.abs(fn @ n), fn @ o, fn @ p
        face = np.where(gn > 0.6, 3, np.where(go > 0.5, 1, np.where(gp > 0.5, 2, 4)))
        for f_, nm in ((1, 'out'), (2, 'front'), (3, 'groove'), (4, 'rest')):
            c = hi * 1000 + (k + 1) * 10 + f_; tc[m & (face == f_)] = c; names[c] = 'hand %s finger %d %s' % (hn, k + 1, nm)
    c = hi * 1000 + 50; tc[tl == thumb] = c; names[c] = 'hand %s thumb' % hn
    for k, l in enumerate(sorted(blocks, key=lambda l: -float((cen[l] - mid) @ a))):
        c = hi * 1000 + 60 + k; tc[tl == l] = c; names[c] = 'hand %s palm/back block %d' % (hn, k + 1)
    for l in root:
        c = hi * 1000 + 70; tc[tl == l] = c; names[c] = 'hand %s cuff pieces' % hn
    rb = np.isin(lab, [l for l in root if size[int(l)] in (270, 292)]); skin = np.nonzero(lab == big)[0]
    near = skin[cKDTree(P[skin]).query(P[rb])[1]]; sel = np.zeros(nw, bool); sel[wid[near]] = True; ring = np.full(nw, -1); ring[sel] = 0
    for r in range(1, 6):
        f = sel[wid[skinF]].any(1); new = np.zeros(nw, bool); new[wid[skinF[f]].ravel()] = True; new &= ~sel; ring[new] = r; sel |= new
    m = (tl == big) & (ring[wid[I]] >= 1).all(1); c = hi * 1000 + 80; tc[m] = c; names[c] = 'hand %s forearm skin, rings 1-5 at the wrist' % hn
    rod = tl == rodl; c = hi * 1000 + 90; tc[rod] = c; names[c] = 'hand %s rod (whole)' % hn
S = 4; tot = {}; per = {}
cams = ['walk:%d' % i for i in range(20)] + ['eye', 'close', 'front']
for cam in cams:
    eye, tgt, fov, Wd, Ht = cam_of(cam); eye = np.array(eye, float); fw = np.array(tgt) - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    f = (Ht / 2) / np.tan(np.radians(fov) / 2); T = []; box = None
    for pi, dd in enumerate(prims):
        Q = dd['POSITION'].astype(np.float64) - eye; x, y, z = Q @ rt, Q @ up, Q @ fw; F = dd['I']; ok = (z[F] > 0.1).all(1)
        sx, sy = Wd / 2 + f * x / np.maximum(z, 1e-6), Ht / 2 - f * y / np.maximum(z, 1e-6); cc = tc if pi == 0 else np.zeros(len(F), np.int32)
        if pi == 0:
            v = np.unique(F[(cc > 0) & (cc % 1000 < 90)]); box = (sx[v].min() - 6, sy[v].min() - 6, sx[v].max() + 6, sy[v].max() + 6)
        T.append((z[F].mean(1)[ok], sx[F][ok], sy[F][ok], cc[ok]))
    Z = np.concatenate([t[0] for t in T]); X = np.concatenate([t[1] for t in T]); Y = np.concatenate([t[2] for t in T]); C = np.concatenate([t[3] for t in T])
    x0, y0, x1, y1 = [int(v) for v in box]; inb = (X.max(1) > x0) & (X.min(1) < x1) & (Y.max(1) > y0) & (Y.min(1) < y1); Z, X, Y, C = Z[inb], X[inb], Y[inb], C[inb]; o_ = np.argsort(-Z)
    im = Image.new('I', ((x1 - x0) * S, (y1 - y0) * S), 0); dr = ImageDraw.Draw(im)
    for i in o_: dr.polygon([((X[i, k] - x0) * S, (Y[i, k] - y0) * S) for k in range(3)], fill=int(C[i]))
    A = np.asarray(im); u, c = np.unique(A, return_counts=True); r = {int(a_): float(b_) / S / S for a_, b_ in zip(u, c) if a_ > 0}; per[cam] = r
    if cam.startswith('walk'):
        for k, v in r.items(): tot[k] = tot.get(k, 0) + v / 20
def show(title, r):
    print(title)
    for hi in (1, 2):
        fist = sum(v for k, v in r.items() if k // 1000 == hi and k % 1000 < 70)
        print('  hand %s: fist %.0f px of the frame; cuff %.0f; forearm rings %.0f' % ('z+' if hi == 1 else 'z-', fist, r.get(hi * 1000 + 70, 0), r.get(hi * 1000 + 80, 0)))
        g = {}
        for k, v in r.items():
            if k // 1000 != hi or k % 1000 >= 70: continue
            q = k % 1000; key = ('fingers ' + {1: 'outer ends (knuckle side)', 2: 'fronts (toward +x)', 3: 'groove sides', 4: 'rest'}[q % 10]) if q < 50 else ('thumb' if q == 50 else 'palm/back blocks'); g[key] = g.get(key, 0) + v
        print('     share of the fist: ' + '; '.join('%s %.0f%%' % (k, 100 * v / max(fist, 1e-9)) for k, v in sorted(g.items(), key=lambda a: -a[1])))
        print('     per finger (index..little), px: ' + ', '.join('%.0f' % sum(v for k, v in r.items() if k // 1000 == hi and (k % 1000) // 10 == fi) for fi in (1, 2, 3, 4)))
show('== the 20 walk frames, mean a frame (1360 x 765) ==', tot)
show('== walker\'s-eye frame (1360 x 765) ==', per['eye']); show('== close approach (2720 x 1530) ==', per['close']); show('== front, T-D\'s framing (2720 x 1530) ==', per['front'])
json.dump({'names': names, 'walk_mean': tot, 'per_camera': per}, open('/home/user/workspace/dte/out/work/king1/r30_vis.json', 'w'))

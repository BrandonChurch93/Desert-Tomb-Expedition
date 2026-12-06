"""view35.py: round 35, by code only (nothing drawn, no still opened or made; one json). The two established views (p2 passing, t1 standing; eye and lens as rounds 33-34): for every pixel
where the installed model (R25) shows the far fist, the near fist or the far forearm ring (the hidden regions of meas34.py: fistlum29.labels), the surface under it through the model's own
triangles (hidden surface by depth) -> its second UV -> the texel -> the light the five installed sheets hold there (nearest texel, and blended between four texels as the loader's linear
filter does). For the fists: the row of the fist's cell (0 top) and whether the texel was filled by an upward normal."""
import sys, json, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb, rgbm_decode
import fistlum29
EY = -1.85; K_ = [-3.55, EY, -75.40]; C33 = {'p2': ([0, EY, -71.3], [0, EY, -81.3], 61.84), 't1': ([0, EY, -73.4], K_, 61.84)}; _o = fistlum29.cam_of; fistlum29.cam_of = lambda c: C33[c] if c in C33 else _o(c)
R = '/home/user/workspace/dte/'; B_ = R + 'public/assets/gallery/bay1/'; sh = json.load(open(B_ + 'sheets.json')); Wd, Ht, FOV = 1360, 765, 61.84; out = {}; Yw = np.array([0.2126, 0.7152, 0.0722]); r3 = lambda x: round(float(x), 3)
LM = sum(rgbm_decode(np.asarray(Image.open(B_ + s['file']).convert('RGBA')), s['range']) @ Yw for s in sh['sheets'])
def bil(u, v):
    x = u * 1024 - 0.5; y = v * 1024 - 0.5; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0; c = lambda a: np.clip(a, 0, 1023)
    return LM[c(y0), c(x0)] * (1 - fx) * (1 - fy) + LM[c(y0), c(x0 + 1)] * fx * (1 - fy) + LM[c(y0 + 1), c(x0)] * (1 - fx) * fy + LM[c(y0 + 1), c(x0 + 1)] * fx * fy
glb = B_ + 'king_left1.glb'; plain = R + 'out/work/king1/shape27/C/king_left1.glb'; j, pr = load_glb(glb); d = pr[0]; P0 = d['POSITION'].astype(np.float64); cls0 = seen33.classes(plain, P0)
Ps = [x['POSITION'].astype(np.float64) for x in pr]; off = np.cumsum([0] + [len(p) for p in Ps]); P = np.concatenate(Ps); I = np.concatenate([x['I'] + off[k] for k, x in enumerate(pr)])
N = np.concatenate([x['NORMAL'].astype(np.float64) for x in pr]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); U1 = np.concatenate([x['TEXCOORD_1'] for x in pr]).astype(np.float64)
CELL = {2: (426, 923), 1: (386, 923)}
for v in ('p2', 't1'):
    kind, z = seen33.VIEWS[v]; eye, fw = seen33.eye_fw(kind, z); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (Ht / 2) / np.tan(np.radians(FOV) / 2); Q = P - eye; zz = Q @ fw; sx = Wd / 2 + f * (Q @ rt) / np.maximum(zz, 1e-6); sy = Ht / 2 - f * (Q @ up) / np.maximum(zz, 1e-6)
    M = fistlum29.labels(plain, v, Wd, Ht); MR = np.zeros((Ht, Wd), int)
    for c in (1, 2, 3, 4): MR[M[c]] = c
    yy, xx = np.nonzero(MR > 0); x0, x1, y0, y1 = max(xx.min() - 3, 0), min(xx.max() + 4, Wd), max(yy.min() - 3, 0), min(yy.max() + 4, Ht); w, h = x1 - x0, y1 - y0; zb = np.full((h, w), np.inf); tb = np.full((h, w), -1); w1b = np.zeros((h, w)); w2b = np.zeros((h, w))
    tri = np.nonzero((zz[I] > 0.1).all(1) & (sx[I].max(1) >= x0) & (sx[I].min(1) <= x1) & (sy[I].max(1) >= y0) & (sy[I].min(1) <= y1))[0]
    for t in tri:
        vv = I[t]; px, py, pz = sx[vv] - x0, sy[vv] - y0, zz[vv]; dd = (px[1] - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (py[1] - py[0])
        if abs(dd) < 1e-12: continue
        a0, a1, b0, b1 = max(int(np.floor(px.min())), 0), min(int(np.ceil(px.max())), w - 1), max(int(np.floor(py.min())), 0), min(int(np.ceil(py.max())), h - 1)
        if a1 < a0 or b1 < b0: continue
        xs, ys = np.meshgrid(np.arange(a0, a1 + 1) + 0.5, np.arange(b0, b1 + 1) + 0.5); w1 = ((xs - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (ys - py[0])) / dd; w2 = ((px[1] - px[0]) * (ys - py[0]) - (xs - px[0]) * (py[1] - py[0])) / dd; w0 = 1 - w1 - w2; ins = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        if not ins.any(): continue
        zq = 1 / np.maximum(w0 / pz[0] + w1 / pz[1] + w2 / pz[2], 1e-9); sub = zb[b0:b1 + 1, a0:a1 + 1]; take = ins & (zq < sub); sub[take] = zq[take]; tb[b0:b1 + 1, a0:a1 + 1][take] = t; k1 = w1 / pz[1] * zq; k2 = w2 / pz[2] * zq; w1b[b0:b1 + 1, a0:a1 + 1][take] = k1[take]; w2b[b0:b1 + 1, a0:a1 + 1][take] = k2[take]
    ok = tb >= 0; t = tb[ok]; k1 = w1b[ok]; k2 = w2b[ok]; k0 = 1 - k1 - k2; ys_, xs_ = np.nonzero(ok); rg = MR[ys_ + y0, xs_ + x0]
    carry = lambda X: X[I[t, 0]] * k0[:, None] + X[I[t, 1]] * k1[:, None] + X[I[t, 2]] * k2[:, None]
    u1 = carry(U1); n = carry(N); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); tx = np.clip((u1[:, 0] * 1024).astype(int), 0, 1023); ty = np.clip((u1[:, 1] * 1024).astype(int), 0, 1023); Bn = LM[ty, tx]; Bl = bil(u1[:, 0], u1[:, 1]); res = {}
    for c, cnm in ((2, 'far fist'), (1, 'near fist'), (4, 'far forearm')):
        m = rg == c
        if m.sum() < 20: res[cnm] = None; continue
        upm = n[m, 1] > 0.3; o = {'pixels': int(m.sum()), 'distinct texels read': int(len(np.unique(ty[m] * 1024 + tx[m]))), 'sheet light, nearest texel, q10 q50 q90': [r3(x) for x in np.percentile(Bn[m], [10, 50, 90])], 'blended as the loader does, q10 q50 q90': [r3(x) for x in np.percentile(Bl[m], [10, 50, 90])],
                                   'share of pixels on up-tilted surface (normal up > 0.3)': r3(upm.mean()), 'their sheet light q50 (blended)': r3(np.median(Bl[m][upm])) if upm.any() else None, 'the other pixels\' q50': r3(np.median(Bl[m][~upm])) if (~upm).any() else None}
        if c in CELL: rows = ty[m] - CELL[c][1]; o['row of the cell read (0 top; rows 4-13 were filled by upward normals), q10 q50 q90'] = [int(x) for x in np.percentile(rows, [10, 50, 90])]; o['share of pixels reading rows 4-13'] = r3((rows <= 13).mean()); o['of the up-tilted pixels: share reading rows 4-13'] = r3((rows[upm] <= 13).mean()) if upm.any() else None
        res[cnm] = o
    out[v] = res; print(v, json.dumps(res, indent=1))
json.dump(out, open(R + 'out/work/king1/r35_view.json', 'w'), indent=1)

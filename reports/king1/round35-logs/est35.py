"""est35.py: round 35, by code only (nothing drawn; one json; NOT a bake). The PRESENT fists (installed R25 mesh) under the bake's own four flame lights at torch left_2 (STATED from the bake
script at 028cdc88), the plain direct term share * max(0, cos) / d^2 * window, with and without his own present body between (all six pieces): the same measure src35.py took on the OLD hands,
where it followed the real bake (rank correlation 0.72 on the old far hand). Beside it: the light the installed sheets hold there (which is the old hands' light, carried over), and the recipe's
light with round 20's floor factor taken out. The hall is not in this: by world/layout.json only the clearance of pillar left 2 from the straight lines torch -> fist is measured."""
import sys, json, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb, rgbm_decode
R = '/home/user/workspace/dte/'; B = R + 'public/assets/gallery/bay1/'; BASE = R + 'out/work/king1/base/'; LRES = 1024; Yw = np.array([0.2126, 0.7152, 0.0722]); r3 = lambda x: round(float(x), 3); out = {}
j, pr = load_glb(B + 'king_left1.glb'); d = pr[0]; P = d['POSITION'].astype(float); N = d['NORMAL'].astype(float); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); U1 = d['TEXCOORD_1'].astype(float); cls = seen33.classes(R + 'out/work/king1/shape27/C/king_left1.glb', P)
sh = json.load(open(B + 'sheets.json')); inst = sum(rgbm_decode(np.asarray(Image.open(B + s['file']).convert('RGBA')), s['range']) @ Yw for s in sh['sheets']); bsh = json.load(open(BASE + 'sheets.json')); base = [rgbm_decode(np.asarray(Image.open(BASE + s['file']).convert('RGBA')), s['range']) for s in bsh['sheets']]
T = np.array(json.load(open(B + 'fires_left2_king1.json'))['firePosition'], float); FL = [(-0.03, 0.22), (0.14, 0.30), (0.31, 0.28), (0.47, 0.20)]
Ps = [x['POSITION'].astype(np.float64) for x in pr]; off = np.cumsum([0] + [len(p) for p in Ps]); PA = np.concatenate(Ps); IA = np.concatenate([x['I'] + off[k] for k, x in enumerate(pr)]); A = PA[IA[:, 0]]; E1 = PA[IA[:, 1]] - A; E2 = PA[IA[:, 2]] - A; TC = PA[IA].mean(1); tcls = np.full(len(IA), 6); tcls[:len(d['I'])] = cls[d['I'][:, 0]]
def hit(O, D, A, E1, E2):
    res = np.full(len(O), -1)
    for i in range(0, len(O), 48):
        o = O[i:i + 48, None, :]; dd = D[i:i + 48, None, :]; pv = np.cross(dd, E2[None]); det = (E1[None] * pv).sum(-1); ok = np.abs(det) > 1e-14; inv = 1.0 / np.where(ok, det, 1.0); tv = o - A[None]
        u = (tv * pv).sum(-1) * inv; qv = np.cross(tv, E1[None]); v = (dd * qv).sum(-1) * inv; t = (E2[None] * qv).sum(-1) * inv; h = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6) & (t < 1 - 1e-6)
        t = np.where(h, t, np.inf); k = t.argmin(1); tb = t[np.arange(len(k)), k]; res[i:i + 48] = np.where(np.isfinite(tb), k, -1)
    return res
# the recipe without round 20's floor factor
g = np.load(R + 'out/work/king1/build/geom.npz'); ex = g['ex_src']; ids = [int(e) for e in np.unique(ex[:, 0])]; srcpx = {e: np.clip((ex[ex[:, 0] == e][:, 1:3] * LRES).astype(int), 0, LRES - 1) for e in ids}; srcN = {e: ex[ex[:, 0] == e][:, 3:6] for e in ids}
fac = []
for lin in base:
    pl = {e: float(lin[srcpx[e][:, 1], srcpx[e][:, 0]].mean()) for e in ids}; pm = max(pl.values()); fac.append({e: max(1.0, 0.75 * pm / max(pl[e], 1e-6)) for e in ids}); 
out['mean light of each added part\'s old source on the left_2 base sheet (rgb mean, as the recipe takes it), parts 20 22 discs, 24 near fist, 26 far fist'] = {str(e): r3(base[0][srcpx[e][:, 1], srcpx[e][:, 0]].mean()) for e in ids}
def recipe(lid, nrm, floor):
    tot = 0
    for k, lin in enumerate(base):
        s_lin = lin[srcpx[lid][:, 1], srcpx[lid][:, 0]] * (fac[k][lid] if floor else 1.0); w = np.clip(nrm @ srcN[lid].T, 0, 1) ** 3 + 1e-3; tot = tot + (2.6 * (w @ s_lin) / w.sum(1, keepdims=True)) @ Yw
    return tot
lay = json.load(open(R + 'world/layout.json')); ar = [a for a in lay['areas'] if a.get('unit') == 'gallery'][0]; pil = [s for s in ar['solids'] if s['name'] == 'Painted gilded pillar, left 2'][0]; pc = np.array([pil['centre'][0], pil['centre'][2]]); prad = pil['size'][0] / 2
for nm, c, lid in (('far fist', 2, 26), ('near fist', 1, 24)):
    m = cls == c; idx = np.nonzero(m)[0]; p = P[idx]; nb = N[idx]; px = np.clip((U1[idx] * LRES).astype(int), 0, LRES - 1); L = inst[px[:, 1], px[:, 0]]; unsh = np.zeros(len(p)); sha = np.zeros(len(p)); by = {}; cen = p.mean(0)
    a2 = np.array([T[0], T[2]]); b2 = np.array([cen[0], cen[2]]); dv = b2 - a2; tt = np.clip(((pc - a2) @ dv) / (dv @ dv), 0, 1); clear = float(np.linalg.norm(a2 + tt * dv - pc) - prad)
    for dy, share in FL:
        F = T + np.array([0, dy, 0]); Lv = F - p; dist = np.linalg.norm(Lv, axis=1); cs = (nb * Lv).sum(1) / dist; win = np.maximum(1 - (dist / 10.0) ** 4, 0) ** 2; term = share * np.maximum(cs, 0) / dist ** 2 * win; unsh += term
        ax = F - cen; Ln = np.linalg.norm(ax); ax /= Ln; rel = TC - cen; alo = rel @ ax; rad = np.linalg.norm(rel - alo[:, None] * ax[None], axis=1); keep = np.nonzero((alo > -0.6) & (alo < Ln + 0.2) & (rad < 0.8))[0]
        O = p + 0.002 * nb; h = hit(O, F[None] - O, A[keep], E1[keep], E2[keep]); sha += term * (h < 0); hb = tcls[keep][np.maximum(h, 0)]
        for k in np.unique(hb[(h >= 0) & (cs > 0)]): by[seen33.CLS[int(k)]] = by.get(seen33.CLS[int(k)], 0) + int(((hb == k) & (h >= 0) & (cs > 0)).sum())
    o = {'centre': [r3(v) for v in cen], 'distance to the torch place, m': r3(np.linalg.norm(cen - T)), 'height against the torch place, m': r3(cen[1] - T[1]), 'pillar left 2 clear of the straight line torch -> fist centre by, m (layout.json; negative: in the way)': r3(clear), 'rays stopped by (count over four lights, points facing)': by}
    for lab, mm in (('up-tilted points (normal up > 0.3)', nb[:, 1] > 0.3), ('the rest', nb[:, 1] <= 0.3), ('all', np.ones(len(p), bool))):
        o[lab] = {'points': int(mm.sum()), 'direct term unshadowed, mean': r3(unsh[mm].mean()), 'with his own present body between, mean': r3(sha[mm].mean()), 'installed sheet light, mean': r3(L[mm].mean()), 'q50': r3(np.median(L[mm])), 'recipe at these normals with the floor factor, mean': r3(recipe(lid, nb[mm], True).mean()), 'without it, mean': r3(recipe(lid, nb[mm], False).mean())}
    out[nm] = o; print(nm, json.dumps(o, indent=1))
json.dump(out, open(R + 'out/work/king1/r35_est.json', 'w'), indent=1); print(json.dumps({k: v for k, v in out.items() if k.startswith('mean light')}))

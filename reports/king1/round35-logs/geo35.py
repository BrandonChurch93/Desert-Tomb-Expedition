"""geo35.py: round 35, by code only (one json). Two things about the SOURCE of the fists' light, the old hands on the mesh the base sheets were baked on:
1. how high the bake's four flame lights (STATED from the bake script, commit 028cdc88) stand as seen from each hand and each present fist, and what the plain direct term is for a face
   turned straight up against a face turned at the torch;
2. the old hands' lookups that read exactly no light (the encoder's lowest alpha byte): are those points shut in by the hand's own surface? A short ray along the baked normal
   (3 cm, 10 cm) against the base mesh, for the dark lookups and the lit ones."""
import sys, json, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, rgbm_decode
R = '/home/user/workspace/dte/'; BASE = R + 'out/work/king1/base/'; Yw = np.array([0.2126, 0.7152, 0.0722]); r3 = lambda x: round(float(x), 3); out = {}
g = np.load(R + 'out/work/king1/build/geom.npz'); ex = g['ex_src']; j, pr = load_glb(BASE + 'king_left1.glb'); gd = pr[0]; P = gd['POSITION'].astype(float); N = gd['NORMAL'].astype(float); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); U1 = gd['TEXCOORD_1'].astype(float)
bsh = json.load(open(BASE + 'sheets.json')); tot = sum(rgbm_decode(np.asarray(Image.open(BASE + s['file']).convert('RGBA')), s['range']) @ Yw for s in bsh['sheets'])
T = np.array(json.load(open(BASE + 'fires_left2_king1.json'))['firePosition'], float); FL = [(-0.03, 0.22), (0.14, 0.30), (0.31, 0.28), (0.47, 0.20)]
Ps = [x['POSITION'].astype(np.float64) for x in pr]; off = np.cumsum([0] + [len(p) for p in Ps]); PA = np.concatenate(Ps); IA = np.concatenate([x['I'] + off[k] for k, x in enumerate(pr)]); A_ = PA[IA[:, 0]]; E1_ = PA[IA[:, 1]] - A_; E2_ = PA[IA[:, 2]] - A_; TC = PA[IA].mean(1)
def hit(O, D, A, E1, E2):
    res = np.zeros(len(O), bool)
    for i in range(0, len(O), 48):
        o = O[i:i + 48, None, :]; dd = D[i:i + 48, None, :]; pv = np.cross(dd, E2[None]); det = (E1[None] * pv).sum(-1); ok = np.abs(det) > 1e-14; inv = 1.0 / np.where(ok, det, 1.0); tv = o - A[None]
        u = (tv * pv).sum(-1) * inv; qv = np.cross(tv, E1[None]); v = (dd * qv).sum(-1) * inv; t = (E2[None] * qv).sum(-1) * inv; res[i:i + 48] = (ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6) & (t < 1 - 1e-6)).any(1)
    return res
def flames(c):
    rows = []; up = 0.0; at = 0.0
    for dy, share in FL:
        F = T + np.array([0, dy, 0]); Lv = F - c; d = np.linalg.norm(Lv); el = np.degrees(np.arcsin(Lv[1] / d)); w = share / d ** 2 * max(1 - (d / 10.0) ** 4, 0) ** 2; rows.append([dy, share, r3(el)]); up += w * max(Lv[1] / d, 0); at += w
    return {'flame light: height over the torch place m, share, how high it stands seen from here (deg; minus: below)': rows, 'direct term of a face turned straight up': r3(up), 'of a face turned at the flames': r3(at), 'up as a share of that': r3(up / at)}
ji, pi = load_glb(R + 'public/assets/gallery/bay1/king_left1.glb'); P0 = pi[0]['POSITION'].astype(float); OFFI = len(P0) - len(g['LP']); Lid = g['Lid']
out['present far fist (installed)'] = flames(P0[OFFI:][Lid == 26].mean(0)); out['present near fist (installed)'] = flames(P0[OFFI:][Lid == 24].mean(0))
tree = cKDTree(U1)
for nm, e in (('old far hand', 26), ('old near hand', 24)):
    s = ex[ex[:, 0] == e]; dd, vi = tree.query(s[:, 1:3]); p = P[vi]; nb = N[vi]; px = np.clip((s[:, 1:3] * 1024).astype(int), 0, 1023); L = tot[px[:, 1], px[:, 0]]; o = flames(p.mean(0)); keep = np.linalg.norm(TC - p.mean(0), axis=1) < 0.45
    O = p + 0.0015 * nb; h3 = hit(O, nb * 0.03, A_[keep], E1_[keep], E2_[keep]); h10 = hit(O, nb * 0.10, A_[keep], E1_[keep], E2_[keep]); dark = L <= 0
    o['points'] = int(len(s)); o['lookups reading no light'] = int(dark.sum())
    o['shut in within 3 cm along the baked normal: of the dark lookups, of the lit ones'] = [r3(h3[dark].mean()), r3(h3[~dark].mean())]; o['within 10 cm: of the dark, of the lit'] = [r3(h10[dark].mean()), r3(h10[~dark].mean())]
    o['of the points shut in within 3 cm: share reading no light'] = r3(dark[h3].mean()); o['of the points open to 10 cm: share reading no light'] = r3(dark[~h10].mean())
    o['open points (to 10 cm): sheet light mean, facing up (> 0.3), the rest, torch side (z < -0.5)'] = [r3(L[~h10].mean()), r3(L[~h10 & (s[:, 4] > 0.3)].mean()), r3(L[~h10 & (s[:, 4] <= 0.3)].mean()), r3(L[~h10 & (s[:, 5] < -0.5)].mean())]
    o['open and lit: facing up, the rest, torch side'] = [r3(L[~h10 & ~dark & (s[:, 4] > 0.3)].mean()), r3(L[~h10 & ~dark & (s[:, 4] <= 0.3)].mean()), r3(L[~h10 & ~dark & (s[:, 5] < -0.5)].mean())]
    # do neighbours on the sheet share the dark (a texel-level pattern) or is it point by point?
    key = px[:, 1] * 1024 + px[:, 0]; uk, inv, cn = np.unique(key, return_inverse=True, return_counts=True); o['distinct texels looked up'] = int(len(uk)); o['of them dark'] = int((tot.ravel()[uk] <= 0).sum())
    out[nm] = o
print(json.dumps(out, indent=1)); json.dump(out, open(R + 'out/work/king1/r35_geo.json', 'w'), indent=1)

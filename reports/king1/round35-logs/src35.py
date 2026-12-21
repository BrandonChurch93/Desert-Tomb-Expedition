"""src35.py: round 35, by code only (nothing drawn; one json). S5, the source of the fists' baked light: the OLD hands on the mesh the five base sheets were baked on
(out/work/king1/base/king_left1.glb, sha in base/sheets.json), which paint_king1.py draws on for the fists. For each old hand (far: the recipe's part 26; near: part 24):
where it stood, how its points faced the four flame lights of the bake (STATED from the bake script, commit 028cdc88: points at the torch's place + 0.03 below, 0.14, 0.31, 0.47 m above,
shares 0.22, 0.30, 0.28, 0.20 of 500 W; three glow lights reach 1.5 m only), the plain unshadowed direct term, his own body between the point and the flames (base mesh, all pieces),
what the sheets hold there, and how many of the recipe's lookups fall on texels no triangle of the base mesh covers (bare ground the bake's 12-texel margin filled or left black)."""
import sys, json, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, rgbm_decode, occupancy
R = '/home/user/workspace/dte/'; BASE = R + 'out/work/king1/base/'; LRES = 1024; Yw = np.array([0.2126, 0.7152, 0.0722]); r3 = lambda x: round(float(x), 3); out = {}
g = np.load(R + 'out/work/king1/build/geom.npz'); ex = g['ex_src']
j, pr = load_glb(BASE + 'king_left1.glb'); gd = pr[0]; P = gd['POSITION'].astype(float); N = gd['NORMAL'].astype(float); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); U1 = gd['TEXCOORD_1'].astype(float)
# the king's world placing: the installed model and the base model share one frame? (the torch's place is in world metres; compare the bounding boxes)
ji, pi = load_glb(R + 'public/assets/gallery/bay1/king_left1.glb'); Pi = pi[0]['POSITION'].astype(float); out['frames'] = {'base model box min max': [[r3(v) for v in P.min(0)], [r3(v) for v in P.max(0)]], 'installed model box min max': [[r3(v) for v in Pi.min(0)], [r3(v) for v in Pi.max(0)]], 'node': ji.get('nodes', [{}])[0], 'base node': j.get('nodes', [{}])[0]}
bsh = json.load(open(BASE + 'sheets.json')); raw = [np.asarray(Image.open(BASE + s['file']).convert('RGBA')) for s in bsh['sheets']]; base = [rgbm_decode(a, s['range']) for a, s in zip(raw, bsh['sheets'])]; baseY = [b @ Yw for b in base]; tot = sum(baseY)
T = np.array(json.load(open(BASE + 'fires_left2_king1.json'))['firePosition'], float); FL = [(-0.03, 0.22), (0.14, 0.30), (0.31, 0.28), (0.47, 0.20)]; out['torch left_2'] = T.tolist(); out['flame lights, height above the torch place and share (STATED from the bake script)'] = FL
prims = [{k: x[k] for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'TEXCOORD_1', 'I')} for x in pr]; occ = occupancy(prims, 'TEXCOORD_1', LRES); out['base sheets'] = {'texels under a triangle of the base mesh': int(occ.sum()), 'texels holding light (five sheets > 0)': int((tot > 0).sum()), 'holding light and under a triangle': int(((tot > 0) & occ).sum()), 'under a triangle and black': int(((tot <= 0) & occ).sum())}
Ps = [x['POSITION'].astype(np.float64) for x in pr]; off = np.cumsum([0] + [len(p) for p in Ps]); PA = np.concatenate(Ps); IA = np.concatenate([x['I'] + off[k] for k, x in enumerate(pr)]); A = PA[IA[:, 0]]; E1 = PA[IA[:, 1]] - A; E2 = PA[IA[:, 2]] - A; TC = PA[IA].mean(1); tprim = np.concatenate([np.full(len(x['I']), k) for k, x in enumerate(pr)])
def hit(O, D, A, E1, E2):
    res = np.full(len(O), -1)
    for i in range(0, len(O), 48):
        o = O[i:i + 48, None, :]; dd = D[i:i + 48, None, :]; pv = np.cross(dd, E2[None]); det = (E1[None] * pv).sum(-1); ok = np.abs(det) > 1e-14; inv = 1.0 / np.where(ok, det, 1.0); tv = o - A[None]
        u = (tv * pv).sum(-1) * inv; qv = np.cross(tv, E1[None]); v = (dd * qv).sum(-1) * inv; t = (E2[None] * qv).sum(-1) * inv; h = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6) & (t < 1 - 1e-6)
        t = np.where(h, t, np.inf); k = t.argmin(1); tb = t[np.arange(len(k)), k]; res[i:i + 48] = np.where(np.isfinite(tb), k, -1)
    return res
tree = cKDTree(U1); hands = {}
for nm, e in (('old far hand (source of the far fist)', 26), ('old near hand (source of the near fist)', 24)):
    s = ex[ex[:, 0] == e]; dd, vi = tree.query(s[:, 1:3]); o = {'points': int(len(s)), 'matched to base vertices by second UV, worst distance': float(dd.max()), 'distinct base vertices': int(len(np.unique(vi)))}
    ang = np.degrees(np.arccos(np.clip((N[vi] * s[:, 3:6]).sum(1), -1, 1))); o['angle between the recipe\'s stored normal and the base (baked) normal, deg, q50 q90 max'] = [r3(np.median(ang)), r3(np.percentile(ang, 90)), r3(ang.max())]
    p = P[vi]; nb = N[vi]; nr = s[:, 3:6]; px = np.clip((s[:, 1:3] * LRES).astype(int), 0, LRES - 1); L = tot[px[:, 1], px[:, 0]]; L2 = baseY[0][px[:, 1], px[:, 0]]; cov = occ[px[:, 1], px[:, 0]]; al = raw[0][px[:, 1], px[:, 0], 3]
    o['centre on the baked mesh'] = [r3(v) for v in p.mean(0)]; o['box min max'] = [[r3(v) for v in p.min(0)], [r3(v) for v in p.max(0)]]; o['distance to the torch place, m'] = r3(np.linalg.norm(p.mean(0) - T)); o['height against the torch place, m (+ above)'] = r3(p.mean(0)[1] - T[1])
    direct = np.zeros(len(p)); facing = np.zeros(len(p), bool); shadow_w = np.zeros(len(p)); unsh = np.zeros(len(p)); blockers = {}
    cen = p.mean(0)
    for dy, share in FL:
        F = T + np.array([0, dy, 0]); Lv = F - p; dist = np.linalg.norm(Lv, axis=1); cs = (nb * Lv).sum(1) / dist; win = np.maximum(1 - (dist / 10.0) ** 4, 0) ** 2; term = share * np.maximum(cs, 0) / dist ** 2 * win; unsh += term; facing |= cs > 0
        ax = F - cen; Ln = np.linalg.norm(ax); ax /= Ln; rel = TC - cen; alo = rel @ ax; rad = np.linalg.norm(rel - alo[:, None] * ax[None], axis=1); keep = np.nonzero((alo > -0.6) & (alo < Ln + 0.2) & (rad < 0.8))[0]
        O = p + 0.002 * nb; h = hit(O, F[None] - O, A[keep], E1[keep], E2[keep]); clear = h < 0; direct += term * clear
        for k in np.unique(tprim[keep][h[(h >= 0) & (cs > 0)]]): blockers[int(k)] = blockers.get(int(k), 0) + int(((tprim[keep][np.maximum(h, 0)] == k) & (h >= 0) & (cs > 0)).sum())
    o['share of points facing at least one flame light'] = r3(facing.mean()); o['plain direct term, unshadowed, mean'] = r3(unsh.mean()); o['with his own body\'s shadow (base mesh), mean'] = r3(direct.mean()); o['rays stopped, by piece of the base model (index: count over four lights)'] = blockers
    o['sheet light (five sheets) q10 q50 q90 mean'] = [r3(v) for v in np.percentile(L, [10, 50, 90])] + [r3(L.mean())]; o['share of lookups on a texel under no triangle of the base mesh'] = r3((~cov).mean()); o['share of lookups reading exactly no light'] = r3((L <= 0).mean()); o['of the lookups under a triangle: share reading no light'] = r3((L[cov] <= 0).mean()) if cov.any() else None
    o['left_2 sheet alpha byte at the lookups: share 0, share 1, share above 1'] = [r3((al == 0).mean()), r3((al == 1).mean()), r3((al > 1).mean())]
    rows = {}
    for lab, m in (('faced up in the recipe (stored normal up > 0.3)', nr[:, 1] > 0.3), ('faced up steeply (> 0.7)', nr[:, 1] > 0.7), ('the rest (<= 0.3)', nr[:, 1] <= 0.3), ('faced the torch side z- (stored normal z < -0.5)', nr[:, 2] < -0.5), ('faced z+ (> 0.5)', nr[:, 2] > 0.5)):
        if m.sum() < 5: rows[lab] = None; continue
        lit = L[m] > 0
        rows[lab] = {'points': int(m.sum()), 'base normal up, q50': r3(np.median(nb[m, 1])), 'unshadowed direct term, mean': r3(unsh[m].mean()), 'with own shadow, mean': r3(direct[m].mean()), 'sheet light mean': r3(L[m].mean()), 'q50': r3(np.median(L[m])), 'share reading no light': r3((~lit).mean()), 'mean of those that read light': r3(L[m][lit].mean()) if lit.any() else None, 'share on bare texels': r3((~cov[m]).mean())}
    o['by the way the old points faced'] = rows
    okm = L > 0
    if okm.sum() > 20:
        from scipy.stats import spearmanr
        o['rank correlation, sheet light with the direct term (own shadow), lit lookups'] = r3(spearmanr(L[okm], direct[okm])[0]); o['all lookups'] = r3(spearmanr(L, direct)[0])
    out[nm] = o; print(nm, json.dumps(o, indent=1))
json.dump(out, open(R + 'out/work/king1/r35_src.json', 'w'), indent=1); print(json.dumps({k: out[k] for k in ('frames', 'base sheets')}, indent=1))

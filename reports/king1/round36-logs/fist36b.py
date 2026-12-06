"""fist36b.py: round 36, read-only, by code only (one json; nothing drawn, nothing rendered, nothing baked). The installed source model (Git blob 9acc3a6a, read from git into
/dev/shm) and the five installed sheets of origin/main: the two original hands' triangles, the sheet texels whose centre lies in them through the second UV, how far that
correspondence is one to one, and the light those texels hold, sheet by sheet. The hands' vertex sets are my pipeline's (geom.npz ex_src, parts 26 far and 24 near: the skin within
0.255 m of the grip, along the skin), carried to the installed model by exact second UV."""
import sys, json, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
sys.dont_write_bytecode = True; sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, rgbm_decode
R = '/home/user/workspace/dte/'; S = '/dev/shm/k1r36/'; RES = 1024; Yw = np.array([0.2126, 0.7152, 0.0722]); r3 = lambda x: round(float(x), 3); r4 = lambda x: round(float(x), 4); out = {}
j, pr = load_glb(S + 'king_left1.glb'); offs = np.cumsum([0] + [len(x['POSITION']) for x in pr]); P = np.concatenate([x['POSITION'].astype(float) for x in pr]); N = np.concatenate([x['NORMAL'].astype(float) for x in pr]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
U = np.concatenate([x['TEXCOORD_1'].astype(float) for x in pr]); I = np.concatenate([x['I'] + offs[k] for k, x in enumerate(pr)]); tprim = np.concatenate([np.full(len(x['I']), k) for k, x in enumerate(pr)])
sh = json.load(open(S + 'sheets.json')); raw = [np.asarray(Image.open(S + s['file']).convert('RGBA')) for s in sh['sheets']]; lin = [rgbm_decode(a, s['range']) for a, s in zip(raw, sh['sheets'])]; Ys = [l @ Yw for l in lin]; ids = [s['fireId'] for s in sh['sheets']]; tot = sum(Ys)
T = np.array(json.load(open(S + 'fires_left2_king1.json'))['firePosition'], float)
# the hands' vertices: every vertex of primitive 0 whose second UV equals a row of ex_src (split vertices share one UV)
g = np.load(R + 'out/work/king1/build/geom.npz'); ex = g['ex_src']; key = lambda a: np.round(a * 1e7).astype(np.int64) @ np.array([1, 20000003]); k0 = key(U[:offs[1]]); vclass = np.zeros(len(P), np.int8)
for e, c in ((26, 1), (24, 2)): vclass[:offs[1]][np.isin(k0, key(ex[ex[:, 0] == e][:, 1:3]))] = c
both = np.isin(k0, key(ex[ex[:, 0] == 26][:, 1:3])) & np.isin(k0, key(ex[ex[:, 0] == 24][:, 1:3])); out['vertices claimed by both hands'] = int(both.sum())
tc = vclass[I]; tclass = np.where((tc == 1).all(1), 1, np.where((tc == 2).all(1), 2, 0)); rim = (tclass == 0) & ((tc == 1) | (tc == 2)).any(1)
# every triangle onto the sheet, texel centres only (a texel belongs to the triangle its centre lies in; row = v * 1024, top row first, as the sheets are written)
cnt = np.zeros((3, RES, RES), np.int16); tid = np.full((RES, RES), -1, np.int32); bw = np.zeros((RES, RES, 3)); hasc = np.zeros(len(I), np.int32); uvp = U * RES
for t in range(len(I)):
    p = uvp[I[t]]; x0, y0 = np.floor(p.min(0) - 0.5).astype(int); x1, y1 = np.ceil(p.max(0) - 0.5).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, RES - 1), min(y1, RES - 1)
    if x1 < x0 or y1 < y0: continue
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5); d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
    if abs(d) < 1e-12: continue
    a = ((p[1, 1] - p[2, 1]) * (xs - p[2, 0]) + (p[2, 0] - p[1, 0]) * (ys - p[2, 1])) / d; b = ((p[2, 1] - p[0, 1]) * (xs - p[2, 0]) + (p[0, 0] - p[2, 0]) * (ys - p[2, 1])) / d; c = 1 - a - b; m = (a >= 0) & (b >= 0) & (c >= 0)
    if not m.any(): continue
    yy, xx = (ys[m] - 0.5).astype(int), (xs[m] - 0.5).astype(int); hasc[t] = m.sum(); k = tclass[t]; cnt[k, yy, xx] += 1
    tid[yy, xx] = t; bw[yy, xx] = np.stack([a[m], b[m], c[m]], 1)
occ = cnt.sum(0) > 0; out['whole model'] = {'primitives': len(pr), 'triangles': int(len(I)), 'texels whose centre lies in a triangle': int(occ.sum()), 'in more than one triangle': int((cnt.sum(0) > 1).sum()), 'triangles holding no texel centre': int((hasc == 0).sum())}
dist = distance_transform_edt(~occ); lit = tot > 0
out['do the sheets lie on this second UV? (no bake needed)'] = {'texels holding light in any sheet': int(lit.sum()), 'of them within 12.5 texels of a covered texel (the bake script STATES a 12-texel margin)': r4((lit & (dist <= 12.5)).sum() / lit.sum()), 'within 17': r4((lit & (dist <= 17)).sum() / lit.sum()),
    'covered texels holding light': r4((lit & occ).sum() / occ.sum()), 'texels within 12 of a covered one that hold none': r4((~lit & (dist <= 12) & ~occ).sum() / max(((dist <= 12) & ~occ).sum(), 1)), 'farthest lit texel from a covered one, texels': r3(dist[lit].max())}
A_ = P[I[:, 0]]; E1 = P[I[:, 1]] - A_; E2 = P[I[:, 2]] - A_; TC = P[I].mean(1); area = 0.5 * np.linalg.norm(np.cross(E1, E2), axis=1); gn = np.cross(E1, E2); gn /= np.maximum(np.linalg.norm(gn, axis=1, keepdims=True), 1e-12); uva = 0.5 * np.abs((uvp[I[:, 1], 0] - uvp[I[:, 0], 0]) * (uvp[I[:, 2], 1] - uvp[I[:, 0], 1]) - (uvp[I[:, 2], 0] - uvp[I[:, 0], 0]) * (uvp[I[:, 1], 1] - uvp[I[:, 0], 1]))
def hit(O, D, sel):
    A, e1, e2 = A_[sel], E1[sel], E2[sel]; res = np.zeros(len(O), bool)
    for i in range(0, len(O), 48):
        o = O[i:i + 48, None, :]; dd = D[i:i + 48, None, :]; pv = np.cross(dd, e2[None]); det = (e1[None] * pv).sum(-1); ok = np.abs(det) > 1e-14; inv = 1.0 / np.where(ok, det, 1.0); tv = o - A[None]
        u = (tv * pv).sum(-1) * inv; qv = np.cross(tv, e1[None]); v = (dd * qv).sum(-1) * inv; t = (e2[None] * qv).sum(-1) * inv; res[i:i + 48] = (ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6) & (t < 1 - 1e-6)).any(1)
    return res
def stats(v): return {'texels': int(len(v)), 'mean': r4(v.mean()), 'q10 q50 q90': [r4(x) for x in np.percentile(v, [10, 50, 90])], 'share holding none': r3((v <= 0).mean())} if len(v) else None
for nm, c in (('far hand (toward torch left_2; my part 26)', 1), ('near hand (my part 24)', 2)):
    tm = tclass == c; vm = vclass == c; o = {'vertices': int(vm.sum()), 'triangles wholly in the set': int(tm.sum()), 'rim triangles (one or two corners in the set, left out)': int((rim & (tc == c).any(1)).sum()), 'box min max': [[r3(v) for v in P[vm].min(0)], [r3(v) for v in P[vm].max(0)]], 'centre': [r3(v) for v in P[vm].mean(0)],
         'surface, cm2': r3(area[tm].sum() * 1e4), 'area on the sheet, texels': r3(uva[tm].sum()), 'triangles holding at least one texel centre': int((hasc[tm] > 0).sum()), 'their share of the hand\'s surface': r3(area[tm & (hasc > 0)].sum() / area[tm].sum()),
         'triangles whose stored normal opposes their winding': int(((gn[tm] * N[I[tm]].mean(1)).sum(1) < 0).sum())}
    hc = cnt[c]; oth = cnt[0] + cnt[3 - c]; mine = hc > 0; one = (hc == 1) & (oth == 0); o['texels whose centre lies in the hand'] = int(mine.sum()); o['in exactly one triangle of it and none else (one to one)'] = int(one.sum()); o['in two or more of its own triangles'] = int(((hc > 1)).sum()); o['also in a triangle of another surface'] = int((mine & (oth > 0)).sum())
    # the hand's small triangles that hold no centre: whose texel does their middle fall on?
    nc = np.nonzero(tm & (hasc == 0))[0]; mu = uvp[I[nc]].mean(1); mx, my = np.clip(mu[:, 0].astype(int), 0, RES - 1), np.clip(mu[:, 1].astype(int), 0, RES - 1); o['triangles holding no centre: their middle falls on a texel of the same hand, of another surface, of no triangle (margin)'] = [int((cnt[c, my, mx] > 0).sum()), int(((cnt[c, my, mx] == 0) & (cnt[0, my, mx] + cnt[3 - c, my, mx] > 0)).sum()), int((cnt[:, my, mx].sum(0) == 0).sum())]
    yy, xx = np.nonzero(one); t = tid[yy, xx]; w = bw[yy, xx]; pos = (P[I[t]] * w[:, :, None]).sum(1); nrm = (N[I[t]] * w[:, :, None]).sum(1); nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
    Lt = P[vm].mean(0); tdir = (T - Lt); tdir /= np.linalg.norm(tdir); up = nrm[:, 1] > 0.3; ts = nrm @ tdir > 0.5; away = nrm @ tdir < -0.5
    near_t = np.linalg.norm(TC - Lt, axis=1) < 0.5; O = pos + 0.0015 * nrm; h3 = hit(O, nrm * 0.03, near_t); h10 = hit(O, nrm * 0.10, near_t); o['one-to-one texels: shut in by the model\'s own surface within 3 cm, 10 cm along the normal'] = [r3(h3.mean()), r3(h10.mean())]
    per = {}
    for sid, Y, l3, rw in zip(ids + ['all five summed'], Ys + [tot], lin + [sum(lin)], raw + [None]):
        v = Y[yy, xx]; q = {'all one-to-one texels': stats(v), 'mean rgb': [r4(x) for x in l3[yy, xx].mean(0)], 'facing up (normal up > 0.3)': stats(v[up]), 'facing the torch left_2 (cosine > 0.5)': stats(v[ts]), 'facing away from it (< -0.5)': stats(v[away]), 'open to 10 cm': stats(v[~h10]), 'shut in within 3 cm': stats(v[h3])}
        if rw is not None: q['alpha byte: share 0, share 1 (the encoder\'s lowest, no light), above'] = [r3((rw[yy, xx, 3] == 0).mean()), r3((rw[yy, xx, 3] == 1).mean()), r3((rw[yy, xx, 3] > 1).mean())]
        per[sid] = q
    o['light held, by sheet (linear luminance, decoded texel by texel, no filter)'] = per
    dark = tot[yy, xx] <= 0; o['of the texels holding none in any sheet: shut in within 3 cm, 10 cm'] = [r3(h3[dark].mean()), r3(h10[dark].mean())]; o['of the texels holding light: shut in within 3 cm, 10 cm'] = [r3(h3[~dark].mean()), r3(h10[~dark].mean())]
    # the same sample taken the other ways, to see how much the choice of texels moves it
    allm = tot[mine]; o['all five summed, every texel whose centre lies in the hand (overlaps too)'] = stats(allm); vv = np.nonzero(vm)[0]; o['all five summed, read at the hand\'s vertices (texel under each vertex)'] = stats(tot[np.clip((U[vv, 1] * RES).astype(int), 0, RES - 1), np.clip((U[vv, 0] * RES).astype(int), 0, RES - 1)])
    out[nm] = o
# does each sheet follow ITS torch? rank correlation of a sheet's light with the plain unshadowed term of each of the five torches (place from each sheet's own json, + 0.22 m: the flame lights' middle)
from scipy.stats import spearmanr
FP = [np.array(json.load(open(S + s['file'].replace('.png', '.json')))['firePosition'], float) + np.array([0, 0.22, 0]) for s in sh['sheets']]; out['torch places (sheet json)'] = {i: [r3(v) for v in f] for i, f in zip(ids, FP)}
def table(sel):
    yy, xx = np.nonzero(sel); t = tid[yy, xx]; w = bw[yy, xx]; pos = (P[I[t]] * w[:, :, None]).sum(1); nrm = (N[I[t]] * w[:, :, None]).sum(1); nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9); D = []
    for F in FP: Lv = F[None] - pos; d = np.linalg.norm(Lv, axis=1); D.append(np.maximum((nrm * Lv).sum(1) / d, 0) / d ** 2)
    return {'texels': int(len(yy)), 'rows: sheet; columns: torch ' + ' '.join(ids): {i: [r3(spearmanr(Y[yy, xx], dt)[0]) for dt in D] for i, Y in zip(ids, Ys)}}
one_all = cnt.sum(0) == 1
out['each sheet against each torch (rank correlation, light with the plain term)'] = {'whole model, one-to-one texels': table(one_all), 'primitive 0 only': table(one_all & (tprim[np.maximum(tid, 0)] == 0)), 'far hand, one-to-one': table((cnt[1] == 1) & (cnt[0] + cnt[2] == 0)), 'near hand, one-to-one': table((cnt[2] == 1) & (cnt[0] + cnt[1] == 0))}
json.dump(out, open(R + 'out/work/king1/r36_fist.json', 'w'), indent=1); print(json.dumps(out, indent=1))

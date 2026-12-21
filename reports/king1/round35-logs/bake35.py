"""bake35.py: round 35, by code only (nothing drawn, no render, no bake; writes one json). Why do the far fist's upward surfaces hold weak baked light?
The installed far fist (R25, public/assets) is followed surface -> second UV -> texel -> the light the recipe (pipeline/kings/king1/paint_king1.py, lines 1076-1093) laid there,
with the near fist as the matched control (same recipe, same chart shape, mirrored part) and the far forearm ring beside them.
 S1 surface: the points whose stored normal tilts up (> 0.3): how they stand to the nearest torch (left_2).
 S2 second UV: each fist's chart is its cell of 20 x 40 texels on the 1024 light sheets; a point's place in it is the DIRECTION from the fist's middle to the point when shape_king1.py built
    the fist (column: round the upright axis; row: how far up), not an unwrap. Texels used, texels shared with points that do not tilt up, and how far the present normal stands from the
    normal the texel was filled by (the build-time normal, geom.npz LN).
 S3 texel: what the installed sheets hold in each fist's cell, row by row (top row: straight up), and whether the recipe run again here gives the same bytes' light.
 S4 light term: the recipe gives a fist texel the OLD hand's light (the hand of the base mesh the sheets were baked on, cut away since), averaged over the old hand's points that faced the
    same way as the texel's normal (weight cos^3), times 2.6, times the part's floor factor. The old hands' light by the way their points faced.
 S5 the source: where the old hands stood on the baked mesh, how their upward points stood to the torch, what the bake gave them.
"""
import sys, json, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb, raster, rgbm_decode, rgbm_encode
R = '/home/user/workspace/dte/'; B = R + 'public/assets/gallery/bay1/'; BASE = R + 'out/work/king1/base/'; LRES = 1024; CW, CH = 20, 40; GAIN, FLOOR = 2.6, 0.75; out = {}
Yw = np.array([0.2126, 0.7152, 0.0722]); r3 = lambda x: round(float(x), 3)
g = np.load(R + 'out/work/king1/build/geom.npz'); Lid, Luvw, LN, LI, LP = g['Lid'], g['Luvw'], g['LN'], g['LI'], g['LP']; ex = g['ex_src']
j, pr = load_glb(B + 'king_left1.glb'); d = pr[0]; P = d['POSITION'].astype(float); N = d['NORMAL'].astype(float); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); U1 = d['TEXCOORD_1'].astype(float); OFF = len(P) - len(LP)
cls = seen33.classes(R + 'out/work/king1/shape27/C/king_left1.glb', P)
sh = json.load(open(B + 'sheets.json')); bsh = json.load(open(BASE + 'sheets.json'))
inst = [rgbm_decode(np.asarray(Image.open(B + s['file']).convert('RGBA')), s['range']) for s in sh['sheets']]
base = [rgbm_decode(np.asarray(Image.open(BASE + s['file']).convert('RGBA')), s['range']) for s in bsh['sheets']]
out['sheets'] = {'installed_ranges': [s['range'] for s in sh['sheets']], 'base_ranges': [s['range'] for s in bsh['sheets']], 'order': [s['fireId'] for s in sh['sheets']]}
T = np.array(json.load(open(B + 'fires_left2_king1.json'))['firePosition'], float)
instY = sum(m @ Yw for m in inst); baseY = sum(m @ Yw for m in base); inst2 = inst[0] @ Yw; base2 = base[0] @ Yw
across = 0.5 + 0.5 * Luvw[:, 0] * Luvw[:, 2] / 1.2; lt = Luvw[:, 1]
# the build-time direction from the fist's middle (what the chart is laid by)
nfy = (lt - 0.38) / 0.5 * 2 - 1; az = Luvw[:, 0] * np.pi / 0.95
# recipe again: which normal each texel of the sheets was filled by (the same raster, the same order)
lr, lc, lval, _ = raster(np.stack([np.zeros(len(Lid)), np.zeros(len(Lid))], 1), LI[:0], np.zeros((len(Lid), 1)), LRES)  # warm
FISTS = {'far fist': (26, 2), 'near fist': (24, 1)}; cells = {}
for nm, (lid, c) in FISTS.items():
    mm = np.nonzero(Lid == lid)[0]; cx = int(round(float(np.median(U1[OFF + mm, 0] * LRES - 3 - across[mm] * (CW - 6))))); cy = int(round(float(np.median(U1[OFF + mm, 1] * LRES - 3 - (1 - lt[mm]) * (CH - 6))))); cells[nm] = (cx, cy)
    assert np.abs(U1[OFF + mm, 0] * LRES - (cx + 3 + across[mm] * (CW - 6))).max() < 1e-3 and np.abs(U1[OFF + mm, 1] * LRES - (cy + 3 + (1 - lt[mm]) * (CH - 6))).max() < 1e-3
L_uv1 = U1[OFF:OFF + len(LP)]
# pool the old hands' light per sheet, the floor factor of round 20 over ALL added parts (discs 20, 22; fists 24, 26)
ids = [int(e) for e in np.unique(ex[:, 0])]; srcpx = {e: np.clip((ex[ex[:, 0] == e][:, 1:3] * LRES).astype(int), 0, LRES - 1) for e in ids}; srcN = {e: ex[ex[:, 0] == e][:, 3:6] for e in ids}
fac = []; 
for k, lin in enumerate(base):
    pl = {e: float(lin[srcpx[e][:, 1], srcpx[e][:, 0]].mean()) for e in ids}; pmax = max(pl.values()); fac.append({e: max(1.0, FLOOR * pmax / max(pl[e], 1e-6)) for e in ids})
out['S4 floor factor per sheet (round 20: each added part no less than 0.75 of the brightest part)'] = {nm: [r3(fac[k][lid]) for k in range(len(base))] for nm, (lid, c) in FISTS.items()}
def recipe(lid, nrm, k):
    """the recipe's light (linear rgb) of sheet k for normals nrm on part lid"""
    lin = base[k]; s_lin = lin[srcpx[lid][:, 1], srcpx[lid][:, 0]] * fac[k][lid]; w = np.clip(nrm @ srcN[lid].T, 0, 1) ** 3 + 1e-3; return GAIN * (w @ s_lin) / w.sum(1, keepdims=True)
for nm, (lid, c) in FISTS.items():
    cx, cy = cells[nm]; mm = np.nonzero(Lid == lid)[0]; vi = OFF + mm; o = {'cell_x_y_w_h': [cx, cy, CW, CH], 'points': int(len(mm)), 'of them the fist proper (the rest its wrist band)': int((cls[vi] == c).sum())}
    f = cls[vi] == c; vi = vi[f]; mm = mm[f]; up = N[vi, 1] > 0.3
    # S1
    Lv = T - P[vi]; dist = np.linalg.norm(Lv, axis=1); cs = (N[vi] * Lv).sum(1) / dist
    o['S1 surface'] = {'points': int(f.sum()), 'up-tilted points (stored normal up > 0.3)': int(up.sum()), 'their centre': [r3(v) for v in P[vi][up].mean(0)], 'distance to torch left_2, m': r3(np.median(dist[up])), 'cosine to the torch, q10 q50 q90': [r3(v) for v in np.percentile(cs[up], [10, 50, 90])], 'share facing the torch': r3((cs[up] > 0).mean()),
                       'plain direct term max(0,cos)/d^2, mean': r3((np.maximum(cs[up], 0) / dist[up] ** 2).mean()), 'torch stands below the fist by, m': r3(np.median(P[vi][up][:, 1]) - T[1])}
    # S2
    px = np.clip((U1[vi] * LRES).astype(int), 0, LRES - 1); key = px[:, 1] * LRES + px[:, 0]; tk_up = np.unique(key[up]); tk_dn = np.unique(key[~up]); bN = LN[mm] / np.maximum(np.linalg.norm(LN[mm], axis=1, keepdims=True), 1e-9)
    ang = np.degrees(np.arccos(np.clip((bN * N[vi]).sum(1), -1, 1))); dirn = np.stack([np.sqrt(np.maximum(1 - nfy[mm] ** 2, 0)) * np.cos(az[mm]), nfy[mm], np.sqrt(np.maximum(1 - nfy[mm] ** 2, 0)) * np.sin(az[mm])], 1); angd = np.degrees(np.arccos(np.clip((dirn * N[vi]).sum(1), -1, 1)))
    tri = d['I'][(cls[d['I']] == c).all(1)]; a3 = 0.5 * np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1).sum(); uq = U1[tri] * LRES; a2 = 0.5 * np.abs((uq[:, 1, 0] - uq[:, 0, 0]) * (uq[:, 2, 1] - uq[:, 0, 1]) - (uq[:, 2, 0] - uq[:, 0, 0]) * (uq[:, 1, 1] - uq[:, 0, 1])).sum()
    o['S2 second UV'] = {'texel box of the fist, columns x rows': [int(px[:, 0].max() - px[:, 0].min() + 1), int(px[:, 1].max() - px[:, 1].min() + 1)], 'distinct texels under all its points': int(len(np.unique(key))), 'surface, cm2': r3(a3 * 1e4), 'triangles\' summed area on the sheet, texels (counts overlaps)': r3(a2), 'cm2 of surface per distinct texel': r3(a3 * 1e4 / len(np.unique(key))),
                         'distinct texels under the up-tilted points': int(len(tk_up)), 'of those, also under points that do NOT tilt up': int(np.isin(tk_up, tk_dn).sum()), 'rows (0 = cell top) of the up-tilted points, q10 q50 q90': [int(v) for v in np.percentile(px[up, 1] - cy, [10, 50, 90])], 'rows of the other points, q10 q50 q90': [int(v) for v in np.percentile(px[~up, 1] - cy, [10, 50, 90])],
                         'angle between a point\'s present normal and its build-time normal, deg, q50 q90 (all / up-tilted)': [r3(np.median(ang)), r3(np.percentile(ang, 90)), r3(np.median(ang[up])), r3(np.percentile(ang[up], 90))],
                         'angle between the present normal and the chart direction (from the fist\'s middle), deg, q50 q90 (up-tilted)': [r3(np.median(angd[up])), r3(np.percentile(angd[up], 90))],
                         'build-time normal up-component of the now up-tilted points, q10 q50 q90': [r3(v) for v in np.percentile(bN[up, 1], [10, 50, 90])], 'chart direction up-component of the now up-tilted points, q10 q50 q90': [r3(v) for v in np.percentile(nfy[mm][up], [10, 50, 90])]}
    # S3
    tI = LI[(Lid[LI] == lid).all(1)]; rr, rc, rv, _ = raster(L_uv1, tI, LN, LRES, expand=2.5); tn = rv[:, :3].astype(float); tn /= np.maximum(np.linalg.norm(tn, axis=1, keepdims=True), 1e-9); incell = (rr >= cy) & (rr < cy + CH) & (rc >= cx) & (rc < cx + CW); rr, rc, tn = rr[incell], rc[incell], tn[incell]
    worst = []; again = np.zeros((len(rr), len(base)))
    for k in range(len(base)):
        v = recipe(lid, tn, k); enc = rgbm_encode(v, sh['sheets'][k]['range']); dec = rgbm_decode(enc, sh['sheets'][k]['range']); here = inst[k][rr, rc]; worst.append([r3(np.abs(dec - here).max()), r3(np.median(np.abs(dec - here).max(1))), r3((np.abs(dec - here).max(1) < 0.02 * max(sh['sheets'][k]['range'], 1e-9)).mean())]); again[:, k] = v @ Yw
    vY = instY[rr, rc]; v2 = inst2[rr, rc]; rows = {}
    for r in range(CH):
        m = rr - cy == r
        if m.any(): rows[r] = {'texels': int(m.sum()), 'installed light (five sheets), mean': r3(vY[m].mean()), 'left_2 sheet alone': r3(v2[m].mean()), 'recipe again': r3(again[m].sum(1).mean()), 'filling normal up, mean': r3(tn[m, 1].mean())}
    pv = instY[px[:, 1], px[:, 0]]
    o['S3 texel'] = {'texels the recipe laid in the cell': int(len(rr)), 'recipe run again against installed sheets, per sheet [worst abs difference, median, share of texels within 2% of the sheet range]': worst, 'by row of the cell (top = straight up)': rows,
                     'installed light under the up-tilted points, q10 q50 q90': [r3(v) for v in np.percentile(pv[up], [10, 50, 90])], 'under the other points, q10 q50 q90': [r3(v) for v in np.percentile(pv[~up], [10, 50, 90])],
                     'texels whose filling normal tilts up (> 0.3): installed light q50': r3(np.median(vY[tn[:, 1] > 0.3])), 'the rest: q50': r3(np.median(vY[tn[:, 1] <= 0.3]))}
    # S4: the recipe as a function of the way a texel faces
    sN = srcN[lid]; sl = [base[k][srcpx[lid][:, 1], srcpx[lid][:, 0]] @ Yw for k in range(len(base))]; sY = sum(sl); dirs = {'straight up': [0, 1, 0], 'straight down': [0, -1, 0], 'x+ (toward the hall\'s middle)': [1, 0, 0], 'x- (toward the wall)': [-1, 0, 0], 'z+ (toward the hall\'s door, the near side)': [0, 0, 1], 'z- (toward torch left_2, the far side)': [0, 0, -1]}
    o['S4 light term'] = {'old hand points the recipe draws on': int(len(sN)), 'their baked light (five base sheets), q10 q50 q90': [r3(v) for v in np.percentile(sY, [10, 50, 90])], 'mean': r3(sY.mean()),
                          'old points that faced up (normal up > 0.3): count, light q50, mean': [int((sN[:, 1] > 0.3).sum()), r3(np.median(sY[sN[:, 1] > 0.3])), r3(sY[sN[:, 1] > 0.3].mean())], 'old points that faced up steeply (> 0.7): count, light q50': [int((sN[:, 1] > 0.7).sum()), r3(np.median(sY[sN[:, 1] > 0.7])) if (sN[:, 1] > 0.7).any() else None],
                          'the rest: count, light q50, mean': [int((sN[:, 1] <= 0.3).sum()), r3(np.median(sY[sN[:, 1] <= 0.3])), r3(sY[sN[:, 1] <= 0.3].mean())],
                          'recipe light for a texel facing': {k_: r3(sum((recipe(lid, np.array([v_], float), k) @ Yw)[0] for k in range(len(base)))) for k_, v_ in dirs.items()},
                          'recipe light at the present normals of the up-tilted points (if each point had a texel of its own), q50': r3(np.median(sum(recipe(lid, N[vi][up], k) @ Yw for k in range(len(base))))), 'at the build-time normals of those points, q50': r3(np.median(sum(recipe(lid, bN[up], k) @ Yw for k in range(len(base)))))}
    out[nm] = o; print(nm, json.dumps(o, indent=1))
# the forearm ring beside them (a different recipe: the upper body's one chart, evened)
cf = P[cls == 2].mean(0); cn = P[cls == 1].mean(0); ring = (cls == 5) & (np.linalg.norm(P - cf, axis=1) < 0.24) & (np.linalg.norm(P - cn, axis=1) > 0.2); px = np.clip((U1[ring] * LRES).astype(int), 0, LRES - 1); v = instY[px[:, 1], px[:, 0]]; Lv = T - P[ring]; dist = np.linalg.norm(Lv, axis=1); cs = (N[ring] * Lv).sum(1) / dist; upr = N[ring, 1] > 0.3
out['far forearm ring'] = {'points': int(ring.sum()), 'distinct texels': int(len(np.unique(px[:, 1] * LRES + px[:, 0]))), 'texel box columns x rows': [int(np.ptp(px[:, 0]) + 1), int(np.ptp(px[:, 1]) + 1)], 'installed light q10 q50 q90': [r3(x) for x in np.percentile(v, [10, 50, 90])], 'up-tilted points': int(upr.sum()), 'their light q50': r3(np.median(v[upr])) if upr.any() else None, 'the rest q50': r3(np.median(v[~upr])), 'cosine to torch q50': r3(np.median(cs)), 'distance m': r3(np.median(dist))}
print('far forearm ring', json.dumps(out['far forearm ring']))
np.savez('/dev/shm/k1r35_src.npz', **{f'px_{e}': srcpx[e] for e in ids}, **{f'N_{e}': srcN[e] for e in ids})
json.dump(out, open(R + 'out/work/king1/r35_bake.json', 'w'), indent=1)

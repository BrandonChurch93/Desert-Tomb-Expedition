"""seam35.py: round 35, by code only (one json). The fists' light chart at the second-UV step: the chart places a point by the direction from its piece's middle line (column: the angle round the
upright axis, -pi..pi over 11 texels; row: how far up). Triangles that straddle the angle's seam (their corners at both ends of the chart) are laid across the whole width; the recipe lays
triangles in order and the last holds the texel. How many triangles straddle, how many of a fist's texels end up filled by them, how deep the surface lies over one texel, and how far a
point's own normal stands from the normal its texel was filled by, with and without the straddling triangles."""
import sys, json, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, raster
R = '/home/user/workspace/dte/'; r3 = lambda x: round(float(x), 3); out = {}
g = np.load(R + 'out/work/king1/build/geom.npz'); Lid, LN, LI, LP = g['Lid'], g['LN'], g['LI'], g['LP']; j, pr = load_glb(R + 'public/assets/gallery/bay1/king_left1.glb'); U = pr[0]['TEXCOORD_1'].astype(np.float64); OFF = len(U) - len(LP); LU = U[OFF:OFF + len(LP)]
Nn = LN / np.maximum(np.linalg.norm(LN, axis=1, keepdims=True), 1e-9)
for nm, lid in (('far fist', 26), ('near fist', 24)):
    tI = LI[(Lid[LI] == lid).all(1)]; span = np.ptp(LU[tI][:, :, 0], axis=1) * 1024; seam = span > 5.5; pts = np.unique(tI); o = {'triangles': int(len(tI)), 'straddling the seam (wider than half the chart)': int(seam.sum()), 'median width of a triangle on the sheet, texels': r3(np.median(span[~seam]))}
    def fill(T):
        rr, rc, rv, _ = raster(LU, T, LN, 1024, expand=2.5); tn = rv[:, :3].astype(np.float64); tn /= np.maximum(np.linalg.norm(tn, axis=1, keepdims=True), 1e-9); M = np.full((1024, 1024, 3), np.nan); M[rr, rc] = tn; return M
    A = fill(tI); Bm = fill(tI[~seam]); tx = np.clip((LU[pts, 0] * 1024).astype(int), 0, 1023); ty = np.clip((LU[pts, 1] * 1024).astype(int), 0, 1023); key = np.unique(ty * 1024 + tx); kr, kc = key // 1024, key % 1024
    both = np.isfinite(A[kr, kc, 0]) & np.isfinite(Bm[kr, kc, 0]); dif = np.degrees(np.arccos(np.clip((A[kr, kc][both] * Bm[kr, kc][both]).sum(1), -1, 1)))
    o['texels under the fist\'s points'] = int(len(key)); o['of them filled last by a straddling triangle (filling normal moved by more than 5 degrees)'] = int((dif > 5).sum()); o['their filling normal moved by, deg, q50 q90'] = [r3(np.median(dif[dif > 5])), r3(np.percentile(dif[dif > 5], 90))] if (dif > 5).any() else None
    cnt = np.zeros((1024, 1024)); 
    for t in tI[~seam]:
        p = LU[t] * 1024; x0, x1, y0, y1 = int(np.floor(p[:, 0].min())), int(np.floor(p[:, 0].max())), int(np.floor(p[:, 1].min())), int(np.floor(p[:, 1].max())); cnt[y0:y1 + 1, x0:x1 + 1] += 1.0 / ((x1 - x0 + 1) * (y1 - y0 + 1))
    o['triangles to one texel (not straddling; each spread over its box), q50 max'] = [r3(np.median(cnt[kr, kc])), r3(cnt[kr, kc].max())]
    for lab, M in (('as laid', A), ('without the straddling triangles', Bm)):
        fn = M[ty, tx]; has = np.isfinite(fn[:, 0]); ang = np.degrees(np.arccos(np.clip((fn[has] * Nn[pts][has]).sum(1), -1, 1))); up = Nn[pts][has][:, 1] > 0.3
        o['angle between a point\'s normal and its texel\'s filling normal, ' + lab + ', deg, q50 q90'] = [r3(np.median(ang)), r3(np.percentile(ang, 90))]; o['up-tilted points on a texel filled by an upward normal, ' + lab] = r3((fn[has][up, 1] > 0.3).mean())
    # how alike are the normals of the points that share one texel
    kk = ty * 1024 + tx; sp = []
    for k_ in key:
        nn = Nn[pts][kk == k_]
        if len(nn) > 3: sp.append(float(np.degrees(np.arccos(np.clip(nn @ (nn.mean(0) / max(np.linalg.norm(nn.mean(0)), 1e-9)), -1, 1))).mean()))
    o['points sharing one texel: their normals\' mean angle from the texel\'s mean normal, deg, q50 q90 over texels'] = [r3(np.median(sp)), r3(np.percentile(sp, 90))]; o['points to one texel, q50'] = r3(np.median(np.unique(kk, return_counts=True)[1]))
    out[nm] = o; print(nm, json.dumps(o, indent=1))
json.dump(out, open(R + 'out/work/king1/r35_seam.json', 'w'), indent=1)

"""cause34.py <state:glb on charts:plain glb:orm png:still prefix> ...: round 34, by code only (nothing drawn, nothing saved but a json): for each seen pixel of the far fist, the near fist and the far
forearm (the SAME hidden regions meas33.py/meas34.py measure: fistlum29.labels, each fist's own pieces and the forearm skin rings 1 to 5 by each wrist, shrunk one pixel) in the stills p2 (passing) and t1 (standing), what the surface under that pixel holds, through the model's own triangles and the still's own camera (hidden surface by depth,
values carried across each triangle): B = baked torch light (five sheets summed, second UV), O = occlusion channel (red of the orm map, first UV, 0..1), nv = how the stored normal faces the eye,
up = the normal's upward part. Per region: medians. Within the far fist: rank correlation of L* with each, and each with the other two held (partial). Pooled (both fists and both forearms):
least squares L* ~ a ln B + b ln(O x cavity colour) + c nv + e up + g ln(colour map Y) + h roughness + d, and the far-fist-minus-forearm gap in L* told out by a, b, c, e times the regions' differences in means (what the fit cannot place is 'left')."""
import sys, json, numpy as np
from PIL import Image
from scipy.stats import spearmanr, rankdata
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
from fistdist29 import lab
import fistlum29
EY = -1.85; K_ = [-3.55, EY, -75.40]; C33 = {'p2': ([0, EY, -71.3], [0, EY, -81.3], 61.84), 't1': ([0, EY, -73.4], K_, 61.84)}; _o = fistlum29.cam_of; fistlum29.cam_of = lambda c: C33[c] if c in C33 else _o(c)
R = '/home/user/workspace/dte/'; B_ = R + 'public/assets/gallery/bay1/'; sh = json.load(open(B_ + 'sheets.json')); Wd, Ht, FOV = 1360, 765, 61.84; out = {}
LM = None
for s in sh['sheets']:
    a = np.asarray(Image.open(B_ + s['file']).convert('RGBA')).astype(np.float64) / 255.0; c = a[..., :3] * (a[..., 3:4] ** 4) * s['range']; l = 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]; LM = l if LM is None else LM + l
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pcorr(y, x, zs):
    ry = rankdata(y); rx = rankdata(x); Z = np.column_stack([rankdata(z) for z in zs] + [np.ones(len(y))]); ey = ry - Z @ np.linalg.lstsq(Z, ry, rcond=None)[0]; ex = rx - Z @ np.linalg.lstsq(Z, rx, rcond=None)[0]
    return float(np.corrcoef(ex, ey)[0, 1])
for a in sys.argv[1:]:
    st, glb, plain, ormp, pre = a.split(':'); j, pr = load_glb(glb); d = pr[0]; P0 = d['POSITION'].astype(np.float64); cls0 = seen33.classes(plain, P0)
    cf = P0[cls0 == 2].mean(0); cn = P0[cls0 == 1].mean(0); ring = (cls0 == 5) & (np.linalg.norm(P0 - cf, axis=1) < 0.24) & (np.linalg.norm(P0 - cn, axis=1) > 0.2); reg0 = np.where(cls0 == 2, 2, np.where(cls0 == 1, 1, np.where(ring, 3, 0)))
    Ps = [x['POSITION'].astype(np.float64) for x in pr]; off = np.cumsum([0] + [len(p) for p in Ps]); P = np.concatenate(Ps); I = np.concatenate([x['I'] + off[k] for k, x in enumerate(pr)])
    N = np.concatenate([x['NORMAL'].astype(np.float64) for x in pr]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); U0 = np.concatenate([x['TEXCOORD_0'] for x in pr]); U1 = np.concatenate([x['TEXCOORD_1'] for x in pr])
    reg = np.zeros(len(P), int); reg[:len(P0)] = reg0; treg = np.where((reg[I] == reg[I][:, :1]).all(1), reg[I][:, 0], 0); main = I[:, 0] < len(P0)
    ORM = np.asarray(Image.open(ormp).convert('RGB')); orm = ORM[..., 0].astype(np.float64) / 255.0; out[st] = {}
    import os; md = os.path.dirname(os.path.realpath(ormp)); ALB = np.asarray(Image.open(os.path.realpath(md + '/king_left1_albedo.png')).convert('RGB')); NRM = np.asarray(Image.open(os.path.realpath(md + '/king_left1_normal.png')).convert('RGB'))
    for v in ('p2', 't1'):
        A = np.asarray(Image.open(pre + v + '.png').convert('RGB')).astype(np.float64); L = lab(A)[0]; kind, z = seen33.VIEWS[v]; eye, fw = seen33.eye_fw(kind, z)
        rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (Ht / 2) / np.tan(np.radians(FOV) / 2); Q = P - eye; zz = Q @ fw; sx = Wd / 2 + f * (Q @ rt) / np.maximum(zz, 1e-6); sy = Ht / 2 - f * (Q @ up) / np.maximum(zz, 1e-6)
        M = fistlum29.labels(plain, v, Wd, Ht); MR = np.zeros((Ht, Wd), int)
        for c in (1, 2, 3, 4): MR[M[c]] = c
        yy, xx = np.nonzero(MR > 0); x0, x1, y0, y1 = max(xx.min() - 3, 0), min(xx.max() + 4, Wd), max(yy.min() - 3, 0), min(yy.max() + 4, Ht); w, h = x1 - x0, y1 - y0
        zb = np.full((h, w), np.inf); tb = np.full((h, w), -1); w1b = np.zeros((h, w)); w2b = np.zeros((h, w))
        tri = np.nonzero((zz[I] > 0.1).all(1) & (sx[I].max(1) >= x0) & (sx[I].min(1) <= x1) & (sy[I].max(1) >= y0) & (sy[I].min(1) <= y1))[0]
        for t in tri:
            vv = I[t]; px, py, pz = sx[vv] - x0, sy[vv] - y0, zz[vv]; dd = (px[1] - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (py[1] - py[0])
            if abs(dd) < 1e-12: continue
            a0, a1, b0, b1 = max(int(np.floor(px.min())), 0), min(int(np.ceil(px.max())), w - 1), max(int(np.floor(py.min())), 0), min(int(np.ceil(py.max())), h - 1)
            if a1 < a0 or b1 < b0: continue
            xs, ys = np.meshgrid(np.arange(a0, a1 + 1) + 0.5, np.arange(b0, b1 + 1) + 0.5)
            w1 = ((xs - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (ys - py[0])) / dd; w2 = ((px[1] - px[0]) * (ys - py[0]) - (xs - px[0]) * (py[1] - py[0])) / dd; w0 = 1 - w1 - w2; ins = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
            if not ins.any(): continue
            zq = 1 / np.maximum(w0 / pz[0] + w1 / pz[1] + w2 / pz[2], 1e-9); sub = zb[b0:b1 + 1, a0:a1 + 1]; take = ins & (zq < sub); sub[take] = zq[take]; tb[b0:b1 + 1, a0:a1 + 1][take] = t
            # perspective-right weights
            k1 = w1 / pz[1] * zq; k2 = w2 / pz[2] * zq; w1b[b0:b1 + 1, a0:a1 + 1][take] = k1[take]; w2b[b0:b1 + 1, a0:a1 + 1][take] = k2[take]
        ok = tb >= 0; t = tb[ok]; k1 = w1b[ok]; k2 = w2b[ok]; k0 = 1 - k1 - k2; ys_, xs_ = np.nonzero(ok); Lp = L[ys_ + y0, xs_ + x0]; rg = MR[ys_ + y0, xs_ + x0]
        def carry(X): return X[I[t, 0]] * k0[:, None] + X[I[t, 1]] * k1[:, None] + X[I[t, 2]] * k2[:, None]
        u0 = carry(U0); u1 = carry(U1); n = carry(N); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); p3 = carry(P); vdir = eye - p3; vdir /= np.linalg.norm(vdir, axis=1, keepdims=True)
        Bk = LM[np.clip(u1[:, 1] * 1024, 0, 1023).astype(int), np.clip(u1[:, 0] * 1024, 0, 1023).astype(int)]; Ok = orm[np.clip(u0[:, 1] * 4096, 0, 4095).astype(int), np.clip(u0[:, 0] * 4096, 0, 4095).astype(int)]
        ty = np.clip(u0[:, 1] * 4096, 0, 4095).astype(int); tx = np.clip(u0[:, 0] * 4096, 0, 4095).astype(int); rough = ORM[ty, tx, 1] / 255.0; metal = ORM[ty, tx, 2] / 255.0; al = (ALB[ty, tx].astype(np.float64) / 255.0) ** 2.2; alY = 0.2126 * al[:, 0] + 0.7152 * al[:, 1] + 0.0722 * al[:, 2]
        nm_ = NRM[ty, tx].astype(np.float64) / 255.0 * 2 - 1; tilt = np.degrees(np.arctan2(np.hypot(nm_[:, 0], nm_[:, 1]) * 1.7 * 1.0, np.maximum(nm_[:, 2], 1e-3))); refl = 2 * (n * vdir).sum(1)[:, None] * n - vdir
        cav = 1 - sstep(0.05, 0.6, Ok); col = 1.08 + (0.6 - 1.08) * cav; nv = (n * vdir).sum(1); upn = n[:, 1]; res = {}
        for c, cnm in ((2, 'far fist'), (4, 'far forearm'), (1, 'near fist'), (3, 'near forearm')):
            m = rg == c
            if m.sum() < 20: res[cnm] = None; continue
            res[cnm] = {'px': int(m.sum()), 'L50': round(float(np.median(Lp[m])), 1), 'baked_light_q10_50_90': [round(float(x), 3) for x in np.percentile(Bk[m], [10, 50, 90])], 'occlusion_q10_50_90': [round(float(x), 3) for x in np.percentile(Ok[m], [10, 50, 90])],
                        'share_in_cavity (occlusion < 0.6)': round(float((Ok[m] < 0.6).mean()), 3), 'cavity_colour_q50': round(float(np.median(col[m])), 3), 'facing_eye_q10_50_90': [round(float(x), 2) for x in np.percentile(nv[m], [10, 50, 90])], 'share_turned_from_eye': round(float((nv[m] < 0).mean()), 3),
                        'normal_up_q50': round(float(np.median(upn[m])), 2), 'roughness_map_q50': round(float(np.median(rough[m])), 3), 'metal_map_q50': round(float(np.median(metal[m])), 3), 'albedo_linear_Y_q50': round(float(np.median(alY[m])), 3),
                        'relief_tilt_deg_q50_q90 (normal map, before the shared gold scale)': [round(float(x), 1) for x in np.percentile(tilt[m], [50, 90])], 'mirror_direction_mean_xyz (where the stored normal sends the eye)': [round(float(x), 2) for x in refl[m].mean(0)], 'share_mirroring_upward': round(float((refl[m][:, 1] > 0).mean()), 2)}
        m = rg == 2; lb = np.log(np.maximum(Bk, 1e-3)); lo = np.log(np.maximum(Ok * col, 1e-3))
        res['far fist, rank correlation of normal up with baked light'] = round(float(spearmanr(upn[m], Bk[m])[0]), 2); res['far fist, rank correlation of L* with'] = {'baked light': round(float(spearmanr(Lp[m], Bk[m])[0]), 2), 'occlusion': round(float(spearmanr(Lp[m], Ok[m])[0]), 2), 'facing eye': round(float(spearmanr(Lp[m], nv[m])[0]), 2), 'normal up': round(float(spearmanr(Lp[m], upn[m])[0]), 2)}
        res['far fist, partial rank correlation of L* with (other two held)'] = {'baked light': round(pcorr(Lp[m], Bk[m], [Ok[m], nv[m]]), 2), 'occlusion': round(pcorr(Lp[m], Ok[m], [Bk[m], nv[m]]), 2), 'facing eye': round(pcorr(Lp[m], nv[m], [Bk[m], Ok[m]]), 2), 'normal up (other three held)': round(pcorr(Lp[m], upn[m], [Bk[m], Ok[m], nv[m]]), 2), 'baked light (other three held)': round(pcorr(Lp[m], Bk[m], [upn[m], Ok[m], nv[m]]), 2)}
        pool = (rg > 0); la = np.log(np.maximum(alY, 1e-3)); X = np.column_stack([lb[pool], lo[pool], nv[pool], upn[pool], la[pool], rough[pool], np.ones(pool.sum())]); co, *_ = np.linalg.lstsq(X, Lp[pool], rcond=None); pred = X @ co; r2 = 1 - ((Lp[pool] - pred) ** 2).sum() / ((Lp[pool] - Lp[pool].mean()) ** 2).sum()
        mf, mr = rg == 2, rg == 4
        if mr.sum() >= 20:
            gap = float(Lp[mf].mean() - Lp[mr].mean()); parts = {'baked light': float(co[0] * (lb[mf].mean() - lb[mr].mean())), 'occlusion and cavity': float(co[1] * (lo[mf].mean() - lo[mr].mean())), 'facing eye': float(co[2] * (nv[mf].mean() - nv[mr].mean())), 'normal up': float(co[3] * (upn[mf].mean() - upn[mr].mean())), 'colour map': float(co[4] * (la[mf].mean() - la[mr].mean())), 'roughness map': float(co[5] * (rough[mf].mean() - rough[mr].mean()))}
            res['fit, pooled'] = {'px': int(pool.sum()), 'coefficients_lnB_lnO_nv_up_lnAlbedo_rough_const': [round(float(x), 2) for x in co], 'r2': round(float(r2), 2), 'gap_far_fist_minus_forearm_mean_L': round(gap, 1), 'told_by': {k: round(x, 1) for k, x in parts.items()}, 'left': round(gap - sum(parts.values()), 1)}
        out[st][v] = res; print(st, v, json.dumps(res))
json.dump(out, open(R + 'out/work/king1/r34_cause.json', 'w'), indent=1)

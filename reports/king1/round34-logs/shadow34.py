"""shadow34.py <state:glb on charts:plain glb> ...: round 34, by code only (nothing drawn): is the baked torch light on the fists low where HIS OWN BODY stands between the point and a torch?
For each point of the far fist, the near fist and (for comparison) both forearm rings, and each of the five torches whose sheets he holds (positions from fires_*_king1.json): does the point
face the torch (stored normal . direction > 0), and does a straight line from 2 mm off the point to the torch's flame meet any triangle of the king (all six pieces)? Only his own mesh is
tried: the hall's walls, pillars and the torch's own bracket are NOT in this test. Per region: share facing, share of those shadowed by his own body and by which piece; baked light (five sheets
summed, and the nearest torch's sheet alone) where lit and where shadowed."""
import sys, json, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
R = '/home/user/workspace/dte/'; B = R + 'public/assets/gallery/bay1/'; sh = json.load(open(B + 'sheets.json')); out = {}
maps = []; torches = []
for s in sh['sheets']:
    a = np.asarray(Image.open(B + s['file']).convert('RGBA')).astype(np.float64) / 255.0; c = a[..., :3] * (a[..., 3:4] ** 4) * s['range']; maps.append(0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2])
    torches.append((s['fireId'], np.array(json.load(open(B + s['file'].replace('.png', '.json')))['firePosition'], float)))
out['torches'] = {k: v.tolist() for k, v in torches}
def hit(O, D, A, E1, E2):
    """first triangle met by each segment O + t D, t in (0, 1): index or -1"""
    res = np.full(len(O), -1); best = np.full(len(O), np.inf)
    for i in range(0, len(O), 48):
        o = O[i:i + 48, None, :]; dd = D[i:i + 48, None, :]; pv = np.cross(dd, E2[None]); det = (E1[None] * pv).sum(-1); ok = np.abs(det) > 1e-14; inv = 1.0 / np.where(ok, det, 1.0); tv = o - A[None]
        u = (tv * pv).sum(-1) * inv; qv = np.cross(tv, E1[None]); v = (dd * qv).sum(-1) * inv; t = (E2[None] * qv).sum(-1) * inv; h = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6) & (t < 1 - 1e-6)
        t = np.where(h, t, np.inf); k = t.argmin(1); tb = t[np.arange(len(k)), k]; res[i:i + 48] = np.where(np.isfinite(tb), k, -1)
    return res
for a in sys.argv[1:]:
    st, glb, plain = a.split(':'); j, pr = load_glb(glb); d = pr[0]; P0 = d['POSITION'].astype(np.float64); N0 = d['NORMAL'].astype(np.float64); N0 /= np.maximum(np.linalg.norm(N0, axis=1, keepdims=True), 1e-9); U = d['TEXCOORD_1']; cls0 = seen33.classes(plain, P0)
    Ps = [x['POSITION'].astype(np.float64) for x in pr]; off = np.cumsum([0] + [len(p) for p in Ps]); P = np.concatenate(Ps); I = np.concatenate([x['I'] + off[k] for k, x in enumerate(pr)]); tcls = np.full(len(I), 6); tcls[:len(d['I'])] = cls0[d['I'][:, 0]]
    A = P[I[:, 0]]; E1 = P[I[:, 1]] - A; E2 = P[I[:, 2]] - A; TC = P[I].mean(1)
    per = [m[np.clip(U[:, 1] * 1024, 0, 1023).astype(int), np.clip(U[:, 0] * 1024, 0, 1023).astype(int)] for m in maps]; tot = sum(per)
    cf = P0[cls0 == 2].mean(0); cn = P0[cls0 == 1].mean(0); out[st] = {'far fist centre': [round(float(x), 3) for x in cf], 'near fist centre': [round(float(x), 3) for x in cn]}
    regs = (('far fist', cls0 == 2), ('far fist, up-tilted (normal up > 0.3)', (cls0 == 2) & (N0[:, 1] > 0.3)), ('near fist', cls0 == 1), ('near fist, up-tilted (normal up > 0.3)', (cls0 == 1) & (N0[:, 1] > 0.3)),
            ('far forearm ring', (cls0 == 5) & (np.linalg.norm(P0 - cf, axis=1) < 0.24) & (np.linalg.norm(P0 - cn, axis=1) > 0.2)), ('near forearm ring', (cls0 == 5) & (np.linalg.norm(P0 - cn, axis=1) < 0.24) & (np.linalg.norm(P0 - cf, axis=1) > 0.2)))
    allm = np.zeros(len(P0), bool)
    for _, m in regs: allm |= m
    idx = np.nonzero(allm)[0]; cen = P0[idx].mean(0); blocked = {}; facing = {}
    for ti, (tid, tp) in enumerate(torches):
        ax = tp - cen; L = np.linalg.norm(ax); ax /= L; rel = TC - cen; al = rel @ ax; rad = np.linalg.norm(rel - al[:, None] * ax[None], axis=1); keep = np.nonzero((al > -0.5) & (al < L + 0.2) & (rad < 0.6))[0]
        O = P0[idx] + 0.002 * N0[idx]; D = tp[None] - O; h = hit(O, D, A[keep], E1[keep], E2[keep]); b = np.full(len(P0), -1); b[idx] = np.where(h >= 0, tcls[keep][np.maximum(h, 0)], -1); blocked[tid] = b
        f = np.zeros(len(P0), bool); f[idx] = (N0[idx] * D).sum(1) > 0; facing[tid] = f
    for nm, m in regs:
        r = {'points': int(m.sum()), 'baked_light_q50': round(float(np.median(tot[m])), 3)}
        for ti, (tid, tp) in enumerate(torches):
            f = facing[tid] & m; b = blocked[tid]; sh_ = f & (b >= 0); lit = f & (b < 0); by = {seen33.CLS[c]: round(float(((b == c) & f).sum() / max(f.sum(), 1)), 3) for c in np.unique(b[sh_])} if sh_.any() else {}
            r[tid] = {'distance_m': round(float(np.median(np.linalg.norm(tp - P0[m], axis=1))), 2), 'share_facing': round(float(f.sum() / m.sum()), 3), 'of_facing_share_shadowed_by_his_own_body': round(float(sh_.sum() / max(f.sum(), 1)), 3), 'shadowed_by': by,
                      'this_sheet_q50_where_facing_and_clear': round(float(np.median(per[ti][lit])), 3) if lit.any() else None, 'this_sheet_q50_where_facing_and_shadowed': round(float(np.median(per[ti][sh_])), 3) if sh_.any() else None,
                      'this_sheet_q50_where_turned_away': round(float(np.median(per[ti][m & ~facing[tid]])), 3) if (m & ~facing[tid]).any() else None}
        out[st][nm] = r; print(st, nm, json.dumps(r))
json.dump(out, open(R + 'out/work/king1/r34_shadow.json', 'w'), indent=1)

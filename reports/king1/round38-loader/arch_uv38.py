"""arch_uv38.py: round 38, read-only, geometry only (no picture is read). If the architecture folder's sheets were ever taken, the hands of the model on main
would read them at their own second UV. Those sheets were baked on the model at 9dd1e3a. Where do the round 37 hand vertices' second UV fall on THAT model:
inside one of its UV triangles at all, and if so on what part of it, how far from the hand?"""
import sys, json, subprocess, numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
R = '/home/user/workspace/dte/'; S = '/dev/shm/k1r36/'
proof = json.load(open(R + 'reports/king1/round37-hands/hands_king_left1.json'))
jn, pn = load_glb(S + 'king_left1.glb'); jo, po = load_glb(S + 'king_left1_9dd1e3a.glb')
Un = pn[0]['TEXCOORD_1'].astype(float); Pn = pn[0]['POSITION'].astype(float)
# the old model: every primitive, as one soup of UV triangles
tu = []; tp = []
for d in po:
    if 'TEXCOORD_1' not in d: continue
    I = d['I']; tu.append(d['TEXCOORD_1'].astype(float)[I]); tp.append(d['POSITION'].astype(float)[I])
TU = np.concatenate(tu); TP = np.concatenate(tp)
a, b, c = TU[:, 0], TU[:, 1], TU[:, 2]; v0 = b - a; v1 = c - a; den = v0[:, 0] * v1[:, 1] - v0[:, 1] * v1[:, 0]; ok = np.abs(den) > 1e-14
lo = TU.min(1); hi = TU.max(1)
out = {'what': __doc__, 'oldModel': {'commit': '9dd1e3a', 'sha256': subprocess.run('sha256sum ' + S + 'king_left1_9dd1e3a.glb', shell=True, capture_output=True).stdout.decode().split()[0],
       'primitives': len(po), 'vertices': int(sum(len(d['POSITION']) for d in po)), 'triangles': int(len(TU)), 'box': [np.round(TP.reshape(-1, 3).min(0), 3).tolist(), np.round(TP.reshape(-1, 3).max(0), 3).tolist()]},
       'mainModel': {'sha256': proof['model']['sha256'], 'box': [np.round(np.concatenate([d['POSITION'] for d in pn]).min(0).astype(float), 3).tolist(), np.round(np.concatenate([d['POSITION'] for d in pn]).max(0).astype(float), 3).tolist()]}}
shift = (np.array(out['mainModel']['box'][0]) + np.array(out['mainModel']['box'][1])) / 2 - (np.array(out['oldModel']['box'][0]) + np.array(out['oldModel']['box'][1])) / 2
out['shift between the two models\' box centres, m'] = np.round(shift, 3).tolist()
for nm, s in proof['sets'].items():
    idx = np.concatenate([np.arange(x, y + 1) for x, y in s['ranges']]); assert len(idx) == s['vertices']
    q = Un[idx]; hp = Pn[idx]; hit = np.zeros(len(idx), bool); dist = np.full(len(idx), np.nan); many = np.zeros(len(idx), int); where = np.full((len(idx), 3), np.nan)
    for i0 in range(0, len(idx), 256):
        p = q[i0:i0 + 256]
        inb = (p[:, None, 0] >= lo[None, :, 0]) & (p[:, None, 0] <= hi[None, :, 0]) & (p[:, None, 1] >= lo[None, :, 1]) & (p[:, None, 1] <= hi[None, :, 1]) & ok[None]
        pi, ti = np.nonzero(inb); w = p[pi] - a[ti]
        u = (w[:, 0] * v1[ti, 1] - w[:, 1] * v1[ti, 0]) / den[ti]; v = (v0[ti, 0] * w[:, 1] - v0[ti, 1] * w[:, 0]) / den[ti]
        ins = (u >= 0) & (v >= 0) & (u + v <= 1)
        for k in np.nonzero(ins)[0]:
            g = i0 + pi[k]; many[g] += 1
            pos = TP[ti[k], 0] * (1 - u[k] - v[k]) + TP[ti[k], 1] * u[k] + TP[ti[k], 2] * v[k]
            d = float(np.linalg.norm(pos + shift - hp[g]))
            if not hit[g] or d < dist[g]: hit[g] = True; dist[g] = d; where[g] = pos + shift
    dd = dist[hit]
    out[nm] = {'vertices': int(len(idx)), 'second UV inside a UV triangle of the old model': int(hit.sum()), 'share': round(float(hit.mean()), 3), 'inside more than one': int((many > 1).sum()),
               'of those inside: distance from the hand vertex to the old model\'s surface at that UV, m (models set box centre to box centre), q10 q50 q90': np.round(np.quantile(dd, [.1, .5, .9]), 3).tolist() if len(dd) else None,
               'share within 5 cm, 20 cm': [round(float((dd < .05).mean()), 3), round(float((dd < .2).mean()), 3)] if len(dd) else None,
               'height of the hand vertices, q10 q90': np.round(np.quantile(hp[:, 1], [.1, .9]), 3).tolist(), 'height of the old model\'s surface there, q10 q50 q90': np.round(np.nanquantile(where[:, 1], [.1, .5, .9]), 3).tolist() if len(dd) else None}
json.dump(out, open(R + 'out/work/king1/r38/arch_uv38.json', 'w'), indent=1); print(json.dumps(out, indent=1))

# how far, on the sheet, is each hand vertex from the nearest UV triangle of the old model? (the architecture folder's own model.json STATES that every baked
# texel of its sheets lies within 2 texels of a triangle; a vertex farther than that reads a place the old bake left empty)
def seg(p, s0, s1):
    d = s1 - s0; L = (d * d).sum(-1); t = np.clip(((p - s0) * d).sum(-1) / np.where(L > 0, L, 1), 0, 1); return np.linalg.norm(p - (s0 + t[..., None] * d), axis=-1)
PX = 1024.0; pad = 6 / PX
for nm, s in proof['sets'].items():
    idx = np.concatenate([np.arange(x, y + 1) for x, y in s['ranges']]); q = Un[idx]; far = np.full(len(idx), np.inf)
    for i0 in range(0, len(idx), 256):
        p = q[i0:i0 + 256]
        near = (p[:, None, 0] >= lo[None, :, 0] - pad) & (p[:, None, 0] <= hi[None, :, 0] + pad) & (p[:, None, 1] >= lo[None, :, 1] - pad) & (p[:, None, 1] <= hi[None, :, 1] + pad)
        pi, ti = np.nonzero(near); pp = p[pi]
        w = pp - a[ti]; dn = np.where(ok[ti], den[ti], 1); u = (w[:, 0] * v1[ti, 1] - w[:, 1] * v1[ti, 0]) / dn; v = (v0[ti, 0] * w[:, 1] - v0[ti, 1] * w[:, 0]) / dn
        ins = ok[ti] & (u >= 0) & (v >= 0) & (u + v <= 1)
        dm = np.minimum(np.minimum(seg(pp, a[ti], b[ti]), seg(pp, b[ti], c[ti])), seg(pp, c[ti], a[ti])) * PX; dm[ins] = 0
        np.minimum.at(far, i0 + pi, dm)
    out[nm]['distance on the sheet to the old model\'s nearest UV triangle, texels of 1024: share at 0 (inside), within 2, beyond 2, beyond 6'] = [round(float((far == 0).mean()), 3), round(float((far <= 2).mean()), 3), round(float((far > 2).mean()), 3), round(float((far > 6).mean()), 3)]
    print(nm, out[nm][list(out[nm])[-1]])
json.dump(out, open(R + 'out/work/king1/r38/arch_uv38.json', 'w'), indent=1)

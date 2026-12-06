"""lmdir33.py: round 33, by code (nothing drawn): how each fist's points FACE the nearest torch (left_2, position from fires_left2_king1.json), beside the baked light they hold.
Per state and fist, for up-tilted points (normal up > 0.3) and the rest: share of points turned away from the torch (normal . direction to torch < 0), median of that cosine, the plain
unshadowed direct term max(0, cos)/distance^2 (median), and the baked light's median from lm33.py's sum. If a trial hand's points face the torch but hold little baked light, the sheet
(baked on the installed hand) is what keeps them dark; if they face away, the pose and the torch's place do."""
import sys, json, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
R = '/home/user/workspace/dte/'; B = R + 'public/assets/gallery/bay1/'; sh = json.load(open(B + 'sheets.json')); T = np.array(json.load(open(B + 'fires_left2_king1.json'))['firePosition'], float); out = {'torch_left_2': T.tolist()}
maps = []
for s in sh['sheets']:
    a = np.asarray(Image.open(B + s['file']).convert('RGBA')).astype(np.float64) / 255.0; c = a[..., :3] * (a[..., 3:4] ** 4) * s['range']; maps.append(0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2])
for nm, glb, plain in (('R25 installed', 'out/work/king1/shape27/C/king_left1.glb', 'out/work/king1/shape27/C/king_left1.glb'), ('R32', 'out/work/king1/shape31/WH3eM2/king_left1.glb', 'out/work/king1/shape31/WH3e/king_left1.glb'), ('F', 'out/work/king1/shape33/F3M2/king_left1.glb', 'out/work/king1/shape33/F3/king_left1.glb')):
    j, pr = load_glb(R + glb); d = pr[0]; P = d['POSITION'].astype(np.float64); N = d['NORMAL'].astype(np.float64); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); U = d['TEXCOORD_1']; cls = seen33.classes(R + plain, P); tot = np.zeros(len(P))
    for m in maps: H, W = m.shape; tot += m[np.clip(U[:, 1] * H, 0, H - 1).astype(int), np.clip(U[:, 0] * W, 0, W - 1).astype(int)]
    Lv = T - P; dist = np.linalg.norm(Lv, axis=1); c = (N * Lv).sum(1) / dist; direct = np.maximum(c, 0) / dist ** 2; out[nm] = {}
    for cn, m in (('far fist, up-tilted', (cls == 2) & (N[:, 1] > 0.3)), ('far fist, rest', (cls == 2) & (N[:, 1] <= 0.3)), ('near fist, up-tilted', (cls == 1) & (N[:, 1] > 0.3)), ('near fist, rest', (cls == 1) & (N[:, 1] <= 0.3))):
        r = {'points': int(m.sum()), 'centre': [round(float(v), 3) for v in P[m].mean(0)], 'distance_to_torch_m': round(float(np.median(dist[m])), 2), 'share_turned_away': round(float((c[m] < 0).mean()), 2), 'cosine_median': round(float(np.median(c[m])), 2),
             'direct_term_median': round(float(np.median(direct[m])), 3), 'baked_median': round(float(np.median(tot[m])), 3), 'baked_median_where_facing': round(float(np.median(tot[m & (c > 0.2)])), 3) if (m & (c > 0.2)).sum() else None, 'baked_median_where_turned_away': round(float(np.median(tot[m & (c < 0)])), 3) if (m & (c < 0)).sum() else None}
        out[nm][cn] = r; print('%-14s %-22s' % (nm, cn), json.dumps(r))
json.dump(out, open(R + 'out/work/king1/r33_lmdir.json', 'w'), indent=1)

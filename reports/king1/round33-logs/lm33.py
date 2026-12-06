"""lm33.py: round 33, by code (nothing drawn, nothing written but a json): the BAKED torch light the hall gives King 1 (public/assets/gallery/bay1/ fires_*_king1.png, RGBM power 4, read through
each point's second UV as the loader does), summed over the five torches at full flame, sampled at each point of the far fist, the near fist and the forearm skin rings beside each wrist.
The sheets were baked on the installed (round 25) mesh; a trial hand keeps each point's second UV, so it reads the light baked for the OLD hand at that chart place, whatever its new form."""
import sys, json, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
R = '/home/user/workspace/dte/'; B = R + 'public/assets/gallery/bay1/'; sh = json.load(open(B + 'sheets.json')); out = {'sheets': [s['file'] for s in sh['sheets']]}
maps = []
for s in sh['sheets']:
    a = np.asarray(Image.open(B + s['file']).convert('RGBA')).astype(np.float64) / 255.0; maps.append((a[..., :3] * (a[..., 3:4] ** 4) * s['range'], s['file']))
def lum(c): return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]
for nm, glb, plain in (('R25 installed', 'out/work/king1/shape27/C/king_left1.glb', 'out/work/king1/shape27/C/king_left1.glb'), ('R32', 'out/work/king1/shape31/WH3eM2/king_left1.glb', 'out/work/king1/shape31/WH3e/king_left1.glb'), ('F', 'out/work/king1/shape33/F3M2/king_left1.glb', 'out/work/king1/shape33/F3/king_left1.glb')):
    j, pr = load_glb(R + glb); d = pr[0]; P = d['POSITION'].astype(np.float64); N = d['NORMAL'].astype(np.float64); U = d['TEXCOORD_1']; cls = seen33.classes(R + plain, P); out[nm] = {}
    tot = np.zeros(len(P)); per = []
    for m, f in maps:
        H, W = m.shape[:2]; x = np.clip(U[:, 0] * W, 0, W - 1).astype(int); y = np.clip(U[:, 1] * H, 0, H - 1).astype(int); l = lum(m[y, x]); tot += l; per.append(l)
    skin = cls == 5
    for cn, m in (('far fist', cls == 2), ('near fist', cls == 1), ('far fist, up-tilted (normal up > 0.3)', (cls == 2) & (N[:, 1] > 0.3)), ('near fist, up-tilted (normal up > 0.3)', (cls == 1) & (N[:, 1] > 0.3)),
                  ('far fist, not up-tilted', (cls == 2) & (N[:, 1] <= 0.3)), ('near fist, not up-tilted', (cls == 1) & (N[:, 1] <= 0.3)),
                  ('skin within 0.12 m of the far fist', skin & (np.linalg.norm(P - P[cls == 2].mean(0), axis=1) < 0.24) & (np.linalg.norm(P - P[cls == 1].mean(0), axis=1) > 0.2)),
                  ('skin within 0.12 m of the near fist', skin & (np.linalg.norm(P - P[cls == 1].mean(0), axis=1) < 0.24) & (np.linalg.norm(P - P[cls == 2].mean(0), axis=1) > 0.2)), ('all skin', skin)):
        q = np.percentile(tot[m], [10, 50, 90]); r = {'points': int(m.sum()), 'baked_light_q10_50_90': [round(float(v), 3) for v in q], 'share_of_points_with_no_baked_light (< 0.002)': round(float((tot[m] < 0.002).mean()), 3), 'median_per_torch': [round(float(np.median(l[m])), 3) for l in per], 'uv1_box': [round(float(v), 3) for v in (U[m, 0].min(), U[m, 1].min(), U[m, 0].max(), U[m, 1].max())]}
        out[nm][cn] = r; print('%-14s %-40s %5d  q10/50/90 %s  dark share %.3f  per torch %s' % (nm, cn, r['points'], r['baked_light_q10_50_90'], r['share_of_points_with_no_baked_light (< 0.002)'], r['median_per_torch']))
json.dump(out, open(R + 'out/work/king1/r33_lm.json', 'w'), indent=1)

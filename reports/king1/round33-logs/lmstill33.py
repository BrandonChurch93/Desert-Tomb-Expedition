"""lmstill33.py <state:glb:plain glb> ...: round 33, by code (hidden triangle picture as facing33.py; nothing drawn or saved): does the gold's L* on a fist's seen pixels follow the BAKED torch
light of the triangle under each pixel (lm33.py's sum over the five sheets, mean of the triangle's three points)? Per fist and view: pixels, and L* median in the lowest, middle and highest
third of baked light, with the thirds' bounds; and the rank correlation of L* with baked light."""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
from scipy.stats import spearmanr
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
from fistdist29 import lab
R = '/home/user/workspace/dte/'; B = R + 'public/assets/gallery/bay1/'; sh = json.load(open(B + 'sheets.json')); S = R + 'out/work/stills/'; out = {}
maps = []
for s in sh['sheets']:
    a = np.asarray(Image.open(B + s['file']).convert('RGBA')).astype(np.float64) / 255.0; c = a[..., :3] * (a[..., 3:4] ** 4) * s['range']; maps.append(0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2])
for a in sys.argv[1:]:
    st, glb, plain = a.split(':'); j, pr = load_glb(glb); d = pr[0]; P = d['POSITION'].astype(np.float64); I = d['I']; U = d['TEXCOORD_1']; cls = seen33.classes(plain, P); tc = cls[I[:, 0]]; tot = np.zeros(len(P))
    for m in maps: H_, W_ = m.shape; tot += m[np.clip(U[:, 1] * H_, 0, H_ - 1).astype(int), np.clip(U[:, 0] * W_, 0, W_ - 1).astype(int)]
    tl = tot[I].mean(1); out[st] = {}
    for v in ('p2', 't1', 't2'):
        p = S + 'k1_r33_%s_%s.png' % (st, v)
        if not os.path.exists(p): continue
        A = np.asarray(Image.open(p).convert('RGB')).astype(np.float64); H, W = A.shape[:2]; L = lab(A)[0]; kind, z = seen33.VIEWS[v]; eye, fw = seen33.eye_fw(kind, z)
        rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (H / 2) / np.tan(np.radians(61.84) / 2); Q = P - eye; zz = Q @ fw; sx = W / 2 + f * (Q @ rt) / np.maximum(zz, 1e-6); sy = H / 2 - f * (Q @ up) / np.maximum(zz, 1e-6)
        im = Image.new('I', (W, H), 0); dr = ImageDraw.Draw(im)
        for t in np.argsort(-zz[I].mean(1)):
            if (zz[I[t]] > 0.1).all(): dr.polygon([(float(sx[k]), float(sy[k])) for k in I[t]], fill=int(t) + 1)
        T = np.asarray(im).astype(np.int64) - 1; ok = T >= 0; t = T[ok]; Lp = L[ok]; out[st][v] = {}
        for c, cn in ((2, 'far fist'), (1, 'near fist')):
            m = tc[t] == c; b = tl[t][m]; l = Lp[m]; q = np.percentile(b, [33.3, 66.7]); r = {'px': int(m.sum()), 'baked_light_median': round(float(np.median(b)), 3), 'thirds_bounds': [round(float(x), 3) for x in q],
                 'L50_low_third': round(float(np.median(l[b <= q[0]])), 1), 'L50_middle_third': round(float(np.median(l[(b > q[0]) & (b <= q[1])])), 1), 'L50_high_third': round(float(np.median(l[b > q[1]])), 1), 'rank_correlation': round(float(spearmanr(b, l)[0]), 2)}
            out[st][v][cn] = r; print(st, v, cn, json.dumps(r))
json.dump(out, open(R + 'out/work/king1/r33_lmstill.json', 'w'), indent=1)

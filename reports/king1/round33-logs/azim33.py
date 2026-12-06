"""azim33.py <state:plain glb> ...: round 33, by code (facing33.py's hidden triangle picture; nothing drawn or saved): for the pixels of each fist that mirror the eye's ray upward (mirrored up > 0.3),
where sideways that mirrored ray goes: x (positive = out over the aisle, negative = back to the wall behind the king) and z (positive = toward the entrance), and the gold's L* median split by x."""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
from fistdist29 import lab
S = '/home/user/workspace/dte/out/work/stills/'; out = {}
for a in sys.argv[1:]:
    st, glb = a.split(':'); j, pr = load_glb(glb); P = pr[0]['POSITION'].astype(np.float64); I = pr[0]['I']; cls = seen33.classes(glb, None); tc = cls[I[:, 0]]
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-12)[:, None]; cen = P[I].mean(1); out[st] = {}
    for v in ('p2', 't1', 't2'):
        p = S + 'k1_r33_%s_%s.png' % (st, v)
        if not os.path.exists(p): continue
        A = np.asarray(Image.open(p).convert('RGB')).astype(np.float64); H, W = A.shape[:2]; L = lab(A)[0]; kind, z = seen33.VIEWS[v]; eye, fw = seen33.eye_fw(kind, z)
        rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (H / 2) / np.tan(np.radians(61.84) / 2); Q = P - eye; zz = Q @ fw; sx = W / 2 + f * (Q @ rt) / np.maximum(zz, 1e-6); sy = H / 2 - f * (Q @ up) / np.maximum(zz, 1e-6)
        im = Image.new('I', (W, H), 0); dr = ImageDraw.Draw(im)
        for t in np.argsort(-zz[I].mean(1)):
            if (zz[I[t]] > 0.1).all(): dr.polygon([(float(sx[k]), float(sy[k])) for k in I[t]], fill=int(t) + 1)
        T = np.asarray(im).astype(np.int64) - 1; ok = T >= 0; t = T[ok]; Lp = L[ok]; to = eye - cen[t]; to /= np.linalg.norm(to, axis=1)[:, None]; fa = (fn[t] * to).sum(1); n_ = fn[t] * np.sign(fa)[:, None]; fa = np.abs(fa); mir = 2 * fa[:, None] * n_ - to; out[st][v] = {}
        for c, cn in ((2, 'far fist'), (1, 'near fist')):
            m = (tc[t] == c) & (mir[:, 1] > 0.3); r = {'px_mirroring_above': int(m.sum()), 'mirrored_x_median': round(float(np.median(mir[m, 0])), 2), 'mirrored_z_median': round(float(np.median(mir[m, 2])), 2), 'mirrored_up_median': round(float(np.median(mir[m, 1])), 2), 'normal_up_median': round(float(np.median(n_[m, 1])), 2), 'normal_x_median': round(float(np.median(n_[m, 0])), 2), 'normal_z_median': round(float(np.median(n_[m, 2])), 2)}
            for nm_, b in (('toward the wall (mirrored x < -0.2)', m & (mir[:, 0] < -0.2)), ('neither (|mirrored x| <= 0.2)', m & (np.abs(mir[:, 0]) <= 0.2)), ('over the aisle (mirrored x > 0.2)', m & (mir[:, 0] > 0.2)), ('steeply up (mirrored up > 0.7)', m & (mir[:, 1] > 0.7)), ('gently up (0.3 to 0.7)', m & (mir[:, 1] <= 0.7))):
                r[nm_] = None if b.sum() < 20 else {'px': int(b.sum()), 'L50': round(float(np.median(Lp[b])), 1)}
            out[st][v][cn] = r; print(st, v, cn, json.dumps(r))
json.dump(out, open('/home/user/workspace/dte/out/work/king1/r33_azim.json', 'w'), indent=1)

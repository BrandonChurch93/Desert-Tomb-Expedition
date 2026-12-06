"""facing33.py <state:plain glb> ... : round 33, by code, no marks, no picture written: how the gold's lightness in a still goes with how squarely a surface faces the unforced eye.
The model's triangles are painted back to front into a hidden picture of triangle numbers (never saved) through the still's own camera; each seen pixel of the far fist, the near fist and
the skin within 0.35 m of the fists gets its triangle's normal. facing = normal . direction to the eye (1 = square on, 0 = edge on). Per class and facing band: pixels, L* median.
Also 'back' = normal . direction from which the eye's ray would be mirrored (what the surface shows the eye): the mirrored ray's z (positive = toward the entrance the walker came from) and y (up)."""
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
    fc = P[(cls == 1) | (cls == 2)].mean(0); nearf = np.linalg.norm(cen - fc, axis=1) < 0.35
    for v in ('p2', 't1', 't2'):
        p = S + 'k1_r33_%s_%s.png' % (st, v)
        if not os.path.exists(p): continue
        A = np.asarray(Image.open(p).convert('RGB')).astype(np.float64); H, W = A.shape[:2]; L = lab(A)[0]; kind, z = seen33.VIEWS[v]; eye, fw = seen33.eye_fw(kind, z)
        rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (H / 2) / np.tan(np.radians(61.84) / 2); Q = P - eye; zz = Q @ fw; sx = W / 2 + f * (Q @ rt) / np.maximum(zz, 1e-6); sy = H / 2 - f * (Q @ up) / np.maximum(zz, 1e-6)
        im = Image.new('I', (W, H), 0); dr = ImageDraw.Draw(im); order = np.argsort(-zz[I].mean(1))
        for t in order:
            if (zz[I[t]] > 0.1).all(): dr.polygon([(float(sx[k]), float(sy[k])) for k in I[t]], fill=int(t) + 1)
        T = np.asarray(im).astype(np.int64) - 1; ok = T >= 0; t = T[ok]; Lp = L[ok]; to = eye - cen[t]; to /= np.linalg.norm(to, axis=1)[:, None]; fa = (fn[t] * to).sum(1); n_ = fn[t] * np.sign(fa)[:, None]; fa = np.abs(fa)
        mir = 2 * fa[:, None] * n_ - to; out[st][v] = {}
        for c, cn, m in ((2, 'far fist', tc[t] == 2), (1, 'near fist', tc[t] == 1), (5, 'skin by the fists', (tc[t] == 5) & nearf[t])):
            r = {'px': int(m.sum()), 'L50': round(float(np.median(Lp[m])), 1), 'facing_median': round(float(np.median(fa[m])), 2), 'mirrored_z_median': round(float(np.median(mir[m, 2])), 2), 'mirrored_up_median': round(float(np.median(mir[m, 1])), 2), 'bands': {}}
            for lo, hi in ((0.0, 0.4), (0.4, 0.7), (0.7, 1.01)):
                b = m & (fa >= lo) & (fa < hi); r['bands']['facing %.1f-%.1f' % (lo, min(hi, 1.0))] = None if b.sum() < 20 else {'px': int(b.sum()), 'L50': round(float(np.median(Lp[b])), 1)}
            for nm_, b in (('shows the entrance side (mirrored z > 0.3)', m & (mir[:, 2] > 0.3)), ('shows the side (|mirrored z| <= 0.3)', m & (np.abs(mir[:, 2]) <= 0.3)), ('shows the hall ahead (mirrored z < -0.3)', m & (mir[:, 2] < -0.3)),
                           ('shows below (mirrored up < -0.3)', m & (mir[:, 1] < -0.3)), ('shows level (|mirrored up| <= 0.3)', m & (np.abs(mir[:, 1]) <= 0.3)), ('shows above (mirrored up > 0.3)', m & (mir[:, 1] > 0.3))):
                r['bands'][nm_] = None if b.sum() < 20 else {'px': int(b.sum()), 'L50': round(float(np.median(Lp[b])), 1)}
            out[st][v][cn] = r; print(st, v, cn, json.dumps(r))
json.dump(out, open('/home/user/workspace/dte/out/work/king1/r33_facing.json', 'w'), indent=1)

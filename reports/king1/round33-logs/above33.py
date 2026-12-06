"""above33.py <name:plain glb> ... : round 33, geometry only (no still, nothing drawn or saved): of the far fist's pixels an unforced eye sees (p2, t1, t2), what share lies on surfaces that
mirror the eye's ray upward (mirrored up > 0.3: they show the eye the dark above), level, or downward; and how squarely they face the eye. Same hidden triangle picture as facing33.py.
In the stills (facing33.py) the gold's L* median on the 'above' share is the low one; so this share predicts, before any render, how dark a far-hand shape will read."""
import sys, json, numpy as np
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
W, H = 1360 * 3, 765 * 3; out = {}
for a in sys.argv[1:]:
    nm, glb = a.split(':'); j, pr = load_glb(glb); P = pr[0]['POSITION'].astype(np.float64); I = pr[0]['I']; cls = seen33.classes(glb, None); tc = cls[I[:, 0]]
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-12)[:, None]; cen = P[I].mean(1); out[nm] = {}
    for v in ('p2', 't1', 't2'):
        kind, z = seen33.VIEWS[v]; eye, fw = seen33.eye_fw(kind, z); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (H / 2) / np.tan(np.radians(61.84) / 2); Q = P - eye; zz = Q @ fw
        sx = W / 2 + f * (Q @ rt) / np.maximum(zz, 1e-6); sy = H / 2 - f * (Q @ up) / np.maximum(zz, 1e-6); im = Image.new('I', (W, H), 0); dr = ImageDraw.Draw(im)
        for t in np.argsort(-zz[I].mean(1)):
            if (zz[I[t]] > 0.1).all() and sx[I[t]].max() > 0 and sx[I[t]].min() < W: dr.polygon([(float(sx[k]), float(sy[k])) for k in I[t]], fill=int(t) + 1)
        T = np.asarray(im).astype(np.int64) - 1; t = T[T >= 0]; t = t[tc[t] == 2]; to = eye - cen[t]; to /= np.linalg.norm(to, axis=1)[:, None]; fa = (fn[t] * to).sum(1); n_ = fn[t] * np.sign(fa)[:, None]; fa = np.abs(fa); mu = (2 * fa[:, None] * n_ - to)[:, 1]
        r = {'px_at_native': round(len(t) / 9.0), 'above_share': round(float((mu > 0.3).mean()), 3), 'level_share': round(float((np.abs(mu) <= 0.3).mean()), 3), 'below_share': round(float((mu < -0.3).mean()), 3), 'square_on_share (facing > 0.7)': round(float((fa > 0.7).mean()), 3)}
        r['px_not_above'] = round(r['px_at_native'] * (1 - r['above_share'])); out[nm][v] = r; print(nm, v, json.dumps(r))
import os
json.dump(out, open('/home/user/workspace/dte/out/work/king1/' + os.environ.get('OUT33', 'r33_above.json'), 'w'), indent=1)

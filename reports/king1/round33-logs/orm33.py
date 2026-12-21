"""orm33.py : by code, what the sheets hold on each fist's points (occlusion R, roughness G, metal B sampled at each point's first UV), for the installed king, best R32 and the candidate.
Weighted by nothing; points only. Also for the points whose normal faces the unforced p2 eye (dot > 0.2)."""
import sys, json, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import seen33
from k1lib import load_glb
W = '/home/user/workspace/dte/'; out = {}
for nm, glb, plain, orm in (('C', 'out/work/king1/shape27/C/king_left1.glb', 'out/work/king1/shape27/C/king_left1.glb', 'out/work/king1/c_orm_tmp.png'),
                            ('Td', 'out/work/king1/shape31/WH3eM2/king_left1.glb', 'out/work/king1/shape31/WH3e/king_left1.glb', 'out/work/king1/maps32/Td/king_left1_orm.png'),
                            ('Fplain', 'out/work/king1/shape33/F3M2/king_left1.glb', 'out/work/king1/shape33/F3/king_left1.glb', 'out/work/king1/maps30/M2_205/king_left1_orm.png'),
                            ('F', 'out/work/king1/shape33/F3M2/king_left1.glb', 'out/work/king1/shape33/F3/king_left1.glb', 'out/work/king1/maps32/Fd/king_left1_orm.png')):
    j, pr = load_glb(W + glb); d = pr[0]; P = d['POSITION'].astype(np.float64); N = d['NORMAL'].astype(np.float64); UV = d['TEXCOORD_0']; cls = seen33.classes(W + plain, P)
    A = np.asarray(Image.open(W + orm).convert('RGB')); H, Wd = A.shape[:2]; x = np.clip((UV[:, 0] % 1.0) * Wd, 0, Wd - 1).astype(int); y = np.clip((UV[:, 1] % 1.0) * H, 0, H - 1).astype(int); S = A[y, x].astype(float)
    eye = np.array([0.0, -1.85, -71.3]); to = eye - P; to /= np.linalg.norm(to, axis=1)[:, None]; face = (N * to).sum(1) > 0.2; out[nm] = {}
    for c, cn in ((1, 'near fist'), (2, 'far fist'), (5, 'skin')):
        for tag, m in (('all', cls == c), ('facing p2 eye', (cls == c) & face)):
            q = np.percentile(S[m], [10, 50, 90], axis=0); out[nm]['%s, %s' % (cn, tag)] = {'points': int(m.sum()), 'occlusion_q10_50_90': q[:, 0].tolist(), 'roughness_q10_50_90': q[:, 1].tolist(), 'metal_q50': float(q[1, 2])}
            print('%-7s %-28s %6d occ %s rough %s metal %s' % (nm, cn + ', ' + tag, m.sum(), q[:, 0].round(0).tolist(), q[:, 1].round(0).tolist(), q[1, 2]))
json.dump(out, open(W + 'out/work/king1/r33_orm.json', 'w'), indent=1)

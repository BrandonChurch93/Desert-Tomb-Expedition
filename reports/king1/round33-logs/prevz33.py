"""prevz33.py <out.png> <views p2,t1,...> <zoom> <glb> ...: my own look only (DIAGNOSIS, never sent, never proof): the far fist of each glb as smooth-shaded clay through the unforced eye
of seen33.py, depth-resolved, cut about the far fist and enlarged <zoom> times the frame's own pixel. One row a view, one column a glb. No marks."""
import sys, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
import seen33 as S
out, views, zoom = sys.argv[1], sys.argv[2].split(','), float(sys.argv[3]); glbs = sys.argv[4:]; import os
BOTH = os.environ.get('PREV_BOTH'); C = np.array([-3.44, -0.70, -75.385]) if BOTH else np.array([-3.33, -0.70, -75.52]); cells = []; G = {g: load_glb(g)[1] for g in glbs}
for v in views:
    if v == 'front': eye = np.array([1.5, -1.035, -75.4]); fw = np.array([-1.0, 0.0, 0.0])
    else: kind, z = S.VIEWS[v]; eye, fw = S.eye_fw(kind, z)
    rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (S.Ht / 2) / np.tan(np.radians(S.FOV) / 2) * zoom
    q = C - eye; cx, cy = f * (q @ rt) / (q @ fw), -f * (q @ up) / (q @ fw); R = int((62 if BOTH else 36) * zoom); row = []
    Lg = -0.45 * rt + 0.55 * up - 0.70 * fw; Lg /= np.linalg.norm(Lg)
    for g in glbs:
        zb = np.full((2 * R, 2 * R), np.inf); col = np.zeros((2 * R, 2 * R)) + 0.08
        for d in G[g]:
            P = d['POSITION'].astype(float); I = d['I']; N = d['NORMAL'].astype(float); Q = P - eye; zz = Q @ fw; x = f * (Q @ rt) / np.maximum(zz, 1e-6) - cx + R; y = -f * (Q @ up) / np.maximum(zz, 1e-6) - cy + R
            sh = np.clip(N @ Lg, 0, 1) * 0.8 + 0.15 + 0.25 * np.clip(N @ -fw, 0, 1) ** 8
            for t in np.nonzero((zz[I] > 0.1).all(1) & (x[I].max(1) > 0) & (x[I].min(1) < 2 * R) & (y[I].max(1) > 0) & (y[I].min(1) < 2 * R))[0]:
                vv = I[t]; px, py, pz = x[vv], y[vv], zz[vv]; dd = (px[1] - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (py[1] - py[0])
                if abs(dd) < 1e-9: continue
                a0, a1, b0, b1 = max(int(np.floor(px.min())), 0), min(int(np.ceil(px.max())), 2 * R - 1), max(int(np.floor(py.min())), 0), min(int(np.ceil(py.max())), 2 * R - 1)
                if a1 < a0 or b1 < b0: continue
                xs, ys = np.meshgrid(np.arange(a0, a1 + 1) + 0.5, np.arange(b0, b1 + 1) + 0.5)
                w1 = ((xs - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (ys - py[0])) / dd; w2 = ((px[1] - px[0]) * (ys - py[0]) - (xs - px[0]) * (py[1] - py[0])) / dd; w0 = 1 - w1 - w2
                ins = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
                if not ins.any(): continue
                zc = 1 / np.maximum(w0 / pz[0] + w1 / pz[1] + w2 / pz[2], 1e-9); sub = zb[b0:b1 + 1, a0:a1 + 1]; take = ins & (zc < sub); sub[take] = zc[take]
                col[b0:b1 + 1, a0:a1 + 1][take] = (w0 * sh[vv[0]] + w1 * sh[vv[1]] + w2 * sh[vv[2]])[take]
        c = np.clip(col, 0, 1) ** (1 / 1.6); row.append(Image.fromarray((np.stack([c, c * 0.93, c * 0.80], -1) * 255).astype(np.uint8)))
    cells.append(row)
Gm = Image.new('RGB', (len(glbs) * 2 * R + 8 * (len(glbs) - 1), len(views) * 2 * R + 8 * (len(views) - 1)), 0)
for r, row in enumerate(cells):
    for c, im in enumerate(row): Gm.paste(im, (c * (2 * R + 8), r * (2 * R + 8)))
Gm.save(out); print(out, Gm.size)

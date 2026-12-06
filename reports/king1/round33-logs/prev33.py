"""prev33.py <out.png> <views p2,t1,...> <zoom> <glb> ...: my own look only (DIAGNOSIS, never sent, never proof): the fists of each glb as flat-shaded clay through the unforced eye of seen33.py,
painted back to front, cut about the fists and enlarged <zoom> times the frame's own pixel. One row a view, one column a glb. No marks."""
import sys, numpy as np
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
import seen33 as S
out, views, zoom = sys.argv[1], sys.argv[2].split(','), float(sys.argv[3]); glbs = sys.argv[4:]; C = np.array([[-3.33, -0.70, -75.52], [-3.55, -0.70, -75.25]]); cells = []
for v in views:
    kind, z = S.VIEWS[v]; eye, fw = S.eye_fw(kind, z); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (S.Ht / 2) / np.tan(np.radians(S.FOV) / 2) * zoom
    q = C[:1] - eye; cx, cy = (f * (q @ rt) / (q @ fw)).mean(), (-f * (q @ up) / (q @ fw)).mean(); R = int(38 * zoom); row = []
    Lg = np.array([-0.35, 0.45, -0.82]); Lg = Lg[0] * rt + Lg[1] * up + Lg[2] * fw; Lg /= np.linalg.norm(Lg)
    for g in glbs:
        im = Image.new('RGB', (2 * R, 2 * R), (24, 24, 44)); dr = ImageDraw.Draw(im); T = []
        for d in load_glb(g)[1]:
            P = d['POSITION'].astype(float); I = d['I']; Q = P - eye; zz = Q @ fw; x = f * (Q @ rt) / np.maximum(zz, 1e-6) - cx + R; y = -f * (Q @ up) / np.maximum(zz, 1e-6) - cy + R
            keep = (zz[I] > 0.1).all(1) & (x[I].max(1) > 0) & (x[I].min(1) < 2 * R) & (y[I].max(1) > 0) & (y[I].min(1) < 2 * R); F = I[keep]
            n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
            cen = P[F].mean(1) - eye; face = (n * cen).sum(1) < 0; sh = np.clip(n @ Lg, 0, 1) ** 0.8 * 0.85 + 0.15
            for t, s_, zc, fc in zip(F, sh, zz[F].mean(1), face):
                if fc: T.append((zc, [(x[i], y[i]) for i in t], int(40 + 205 * s_)))
        T.sort(key=lambda a: -a[0])
        for zc, pts, c in T: dr.polygon(pts, fill=(c, int(c * 0.93), int(c * 0.8)))
        row.append(im)
    cells.append(row)
G = Image.new('RGB', (len(glbs) * 2 * R + 8 * (len(glbs) - 1), len(views) * 2 * R + 8 * (len(views) - 1)), 0)
for r, row in enumerate(cells):
    for c, im in enumerate(row): G.paste(im, (c * (2 * R + 8), r * (2 * R + 8)))
G.save(out); print(out, G.size)

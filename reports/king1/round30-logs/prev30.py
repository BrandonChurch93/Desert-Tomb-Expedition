"""prev30.py <out.png> <glb> ...: a quick plain shaded look at the fists from the close-approach camera (my own working check of a form before it is rendered; not a still, not sent)."""
import sys, numpy as np
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
L = np.array([-3.55, -1.0, -75.40]); Pp = np.array([0, -1.85, -71.277]); dx, dz = Pp[0] - L[0], Pp[2] - L[2]; dl = np.hypot(dx, dz)
eye = np.array([L[0] + 1.5 * dx / dl, -1.85, L[2] + 1.5 * dz / dl]); fov, Wd, Ht = 61.84, 2720, 1530; import os; x0, y0, x1, y1 = [int(v) for v in os.environ.get("WIN", "1050,280,1750,760").split(",")]; S = 2; Z = int(os.environ.get("ZOOM", "1"))
fw = L - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (Ht / 2) / np.tan(np.radians(fov) / 2)
lt = np.array([0.5, 0.7, 0.5]); lt /= np.linalg.norm(lt); out = []
for g in sys.argv[2:]:
    j, prims = load_glb(g); im = Image.new('L', ((x1 - x0) * S, (y1 - y0) * S), 20); dr = ImageDraw.Draw(im); T = []
    for d in prims:
        P = d['POSITION'].astype(np.float64); F = d['I']; Q = P - eye; x, y, z = Q @ rt, Q @ up, Q @ fw
        sx, sy = Wd / 2 + f * x / np.maximum(z, 1e-6), Ht / 2 - f * y / np.maximum(z, 1e-6)
        n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-15)
        Nv = d['NORMAL'].astype(np.float64)[F].mean(1); Nv /= np.maximum(np.linalg.norm(Nv, axis=1, keepdims=True), 1e-15)
        sh = 0.25 + 0.55 * np.clip(Nv @ lt, 0, 1) + 0.25 * np.clip(-(Nv @ fw), 0, 1)
        ok = (z[F] > 0.1).all(1) & (sx[F].max(1) > x0) & (sx[F].min(1) < x1) & (sy[F].max(1) > y0) & (sy[F].min(1) < y1) & ((n * (P[F[:, 0]] - eye)).sum(1) < 0)
        for t, s_, zz in zip(F[ok], sh[ok], z[F][ok].mean(1)): T.append((zz, [((sx[i] - x0) * S, (sy[i] - y0) * S) for i in t], int(np.clip(s_, 0, 1) * 235)))
    T.sort(key=lambda a: -a[0])
    for zz, pts, c in T: dr.polygon(pts, fill=c)
    out.append(im.resize(((x1 - x0) * Z, (y1 - y0) * Z), Image.LANCZOS))
x1, y1, x0, y0 = (x1 - x0) * Z, (y1 - y0) * Z, 0, 0; C = Image.new("L", (len(out) * (x1 - x0) + (len(out) - 1) * 12, y1 - y0), 0)
for i, im in enumerate(out): C.paste(im, (i * (x1 - x0 + 12), 0))
C.save(sys.argv[1]); print(C.size)

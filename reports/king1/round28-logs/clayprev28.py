"""clayprev28.py <out.png> <glb> ...: my own look only (kept under view/, never sent): the chest and fists of each glb as flat-shaded clay, painted back to front,
from straight ahead and from the gallery camera's side. No marks."""
import sys, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
def view(prims, eye, tgt, size, span):
    fw = np.array(tgt, float) - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    im = Image.new('RGB', (size, size), (20, 20, 40)); dr = ImageDraw.Draw(im); T = []
    Lg = np.array([0.3, 0.5, 0.8]); Lg = Lg[0] * rt + Lg[1] * up - Lg[2] * fw; Lg /= np.linalg.norm(Lg)
    for d in prims:
        P = d['POSITION'].astype(float); I = d['I']; q = P - tgt
        x, y, z = q @ rt, q @ up, q @ fw
        keep = (np.abs(x[I]).max(1) < span) & (np.abs(y[I]).max(1) < span)
        F = I[keep]; n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); ln = np.linalg.norm(n, axis=1); n /= np.maximum(ln, 1e-12)[:, None]
        front = (n @ fw) < 0; F, n = F[front], n[front]
        sh = np.clip(n @ Lg, 0, 1) * 0.8 + 0.2
        for t, s, zz in zip(F, sh, z[F].mean(1)): T.append((zz, [(size / 2 + x[i] / span * size / 2, size / 2 - y[i] / span * size / 2) for i in t], s))
    T.sort(key=lambda a: -a[0])
    for zz, pts, s in T: dr.polygon(pts, fill=(int(210 * s), int(170 * s), int(90 * s)))
    return im
out = sys.argv[1]; gl = sys.argv[2:]; S = 520; c = Image.new('RGB', (S * len(gl), S * 2))
for i, g in enumerate(gl):
    j, prims = load_glb(g); tgt = np.array([-3.45, -0.68, -75.4])
    c.paste(view(prims, np.array([1.5, -0.68, -75.4]), tgt, S, 0.55), (S * i, 0))
    c.paste(view(prims, np.array([0.0, -2.014, -71.3]), tgt, S, 0.55), (S * i, S))
c.save(out); print(out, c.size)

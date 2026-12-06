"""bvis29.py <glb B> [cam]: my own check (no picture kept for sending): of the fists' surface that the camera sees, what occlusion the map gives it (W before, B after).
Also writes view/<name>_occ.png for my own look: the fists painted by that occlusion alone, no marks."""
import sys, numpy as np
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1'); sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
from k1lib import load_glb, weld, components
from fistgold_king1 import fist_pieces
from fistlum29 import cam_of
Image.MAX_IMAGE_PIXELS = None
glb = sys.argv[1]; cam = sys.argv[2] if len(sys.argv) > 2 else 'front'; W, H = 2720, 1530
orm = np.asarray(Image.open('/home/user/workspace/dte/public/assets/gallery/bay1/maps/king_left1_orm.png').convert('RGB'))[..., 0].astype(float)
j, prims = load_glb(glb); d = prims[0]; P = d['POSITION'].astype(float); I = d['I']; UV = d['TEXCOORD_0'].astype(float)
first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
cm = np.zeros(len(P), bool)
for sgn in (1, -1): cm |= np.isin(lab, fist_pieces(P, lab, labs, cnt, cen, sgn)[2])
occ = orm[np.clip((UV[:, 1] % 1) * 4096, 0, 4095).astype(int), np.clip((UV[:, 0] % 1) * 4096, 0, 4095).astype(int)]
eye, tgt, fov = cam_of(cam); eye = np.array(eye); fw = np.array(tgt) - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
f = (H / 2) / np.tan(np.radians(fov) / 2); im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im); T = []
for pi, dd in enumerate(prims):
    Q = dd['POSITION'].astype(float) - eye; x, y, z = Q @ rt, Q @ up, Q @ fw; F = dd['I']; F = F[(z[F] > 0.1).all(1)]
    sx, sy = W / 2 + f * x / z, H / 2 - f * y / z
    val = np.where(cm[F].all(1), np.clip(occ[F].mean(1), 1, 255), 0) if pi == 0 else np.zeros(len(F))
    for t, v, zz in zip(F, val, z[F].mean(1)): T.append((zz, [(sx[i], sy[i]) for i in t], int(v)))
T.sort(key=lambda a: -a[0])
for zz, pts, v in T: dr.polygon(pts, fill=v)
A = np.asarray(im); v = A[A > 0]
print(glb.split('/')[-2], cam, 'seen fist pixels', len(v), 'occlusion seen: mean %.0f q10/25/50/75/90' % v.mean(), np.percentile(v, [10, 25, 50, 75, 90]).round(0), 'share >=153: %.2f' % (v >= 153).mean())
ys, xs = np.nonzero(A); im.crop((xs.min() - 20, ys.min() - 20, xs.max() + 20, ys.max() + 20)).resize(((xs.max() - xs.min() + 40) * 3, (ys.max() - ys.min() + 40) * 3)).save('view/%s_%s_occ.png' % (glb.split('/')[-2], cam))

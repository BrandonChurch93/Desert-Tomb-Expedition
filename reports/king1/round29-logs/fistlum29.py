"""fistlum29.py <cam: look|front|walk:<i>> <glb for the masks> <png> [<png> ...]: how the fists and the adjoining wrists' skin read in a still (no marks made).
The model's own triangles are projected through the still's own camera, painted back to front into a hidden label picture (never saved): each fist's own
eight pieces, and the skin of the forearm in rings 1 to 5 of triangles next to each wrist (the same rings fistgold_king1.py matches to).
Masks are shrunk by one pixel. Printed: mean sRGB, and CIE L* of the mean linear luminance, for fist and wrist, per hand, and their difference."""
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, weld, components
from fistgold_king1 import fist_pieces
def cam_of(c):
    if c == 'look': return [0.0, -2.014, -71.277], [0.0, -0.918, -81.217], 61.84
    if c == 'front': return [1.5, -1.035, -75.4], [-3.85, -1.035, -75.4], 42.3
    if c.startswith('eye'): return [0.0, -1.85, -71.277], [0.0, -0.918, -81.217], 61.84
    i = int(c.split(':')[1]); return [0.0, -2.014, -70.4 - 0.1083 * i], [-3.55, -1.0, -75.4], 61.84
def lin(v): v = v / 255.0; return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
def Lstar(Y): return np.where(Y > 0.008856, 116 * np.cbrt(Y) - 16, 903.3 * Y)
_cache = {}
def labels(glb, cam, W, H):
    k = (glb, cam, W, H)
    if k in _cache: return _cache[k]
    j, prims = load_glb(glb); d = prims[0]; P = d['POSITION'].astype(np.float64); I = d['I']
    first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}
    big = labs[np.argmax(cnt)]; skinF = I[(lab[I] == big).all(1)]; cls = np.zeros(len(P), np.uint8)
    for n_, sgn in ((1, +1), (2, -1)):
        mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, sgn); cls[np.isin(lab, core)] = n_
        rb = np.isin(lab, [l for l in root if cnt[list(labs).index(l)] in (270, 292)]); skin = np.nonzero(lab == big)[0]
        near = skin[cKDTree(P[skin]).query(P[rb])[1]]; sel = np.zeros(nw, bool); sel[wid[near]] = True; ring = np.full(nw, -1); ring[sel] = 0
        for r in range(1, 6):
            f = sel[wid[skinF]].any(1); new = np.zeros(nw, bool); new[wid[skinF[f]].ravel()] = True; new &= ~sel; ring[new] = r; sel |= new
        cls[(ring[wid] >= 1) & (lab == big)] = n_ + 2
    eye, tgt, fov = cam_of(cam); eye = np.array(eye); fw = np.array(tgt) - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    f = (H / 2) / np.tan(np.radians(fov) / 2); im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im); T = []
    for pi, dd in enumerate(prims):
        Q = dd['POSITION'].astype(np.float64) - eye; x, y, z = Q @ rt, Q @ up, Q @ fw; F = dd['I']; ok = (z[F] > 0.1).all(1); F = F[ok]
        sx, sy = W / 2 + f * x / np.maximum(z, 1e-6), H / 2 - f * y / np.maximum(z, 1e-6)
        c = (cls[F].min(1) * (cls[F].min(1) == cls[F].max(1))) if pi == 0 else np.zeros(len(F), np.uint8)
        for t, cc, zz in zip(F, c, z[F].mean(1)): T.append((zz, [(sx[i], sy[i]) for i in t], int(cc)))
    T.sort(key=lambda a: -a[0])
    for zz, pts, cc in T: dr.polygon(pts, fill=cc * 50)
    L = np.asarray(im) // 50; out = {}
    for n_ in (1, 2, 3, 4):
        m = Image.fromarray(((L == n_) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)); out[n_] = np.asarray(m) > 0
    _cache[k] = out; return out
def measure(cam, glb, png):
    A = np.asarray(Image.open(png).convert('RGB')).astype(np.float64); H, W = A.shape[:2]; M = labels(glb, cam, W, H); r = {}
    Y = 0.2126 * lin(A[..., 0]) + 0.7152 * lin(A[..., 1]) + 0.0722 * lin(A[..., 2])
    for n_, nm in ((1, 'fist_z+'), (3, 'wrist_z+'), (2, 'fist_z-'), (4, 'wrist_z-')):
        m = M[n_]; r[nm] = {'px': int(m.sum()), 'rgb': A[m].mean(0).round(1).tolist() if m.sum() else None, 'L': round(float(Lstar(Y[m].mean())), 2) if m.sum() else None}
    for s in ('z+', 'z-'):
        if r['fist_' + s]['px'] > 30 and r['wrist_' + s]['px'] > 30: r['fist_minus_wrist_L_' + s] = round(r['fist_' + s]['L'] - r['wrist_' + s]['L'], 2)
    return r
if __name__ == '__main__':
    cam, glb = sys.argv[1], sys.argv[2]
    for png in sys.argv[3:]: print(png.split('/')[-1], json.dumps(measure(cam, glb, png)))

"""look26.py name=still ... : round 26, the face at the engine's own gallery camera ('gallery.look'; camera numbers from src/core/engine.ts PHASE3_GALLERY_CAMERAS = world/layout.json).
King 1's triangles are read from the glb on disk (world coordinates) and laid into the picture through that camera by code; a region = the camera-facing triangles of a world box,
filled into a private mask (no picture is drawn on, none is written). Per region and state: L* 5/50/95/99, highlight ratio (99th over 50th percentile of linear light),
chroma C* (median), edge (mean L* step per pixel), hard% (pixels over 6 L* per pixel). In this camera's own torch light the clay's highlight ratio is itself high, so it does not tell metal from clay here; the share of the gold's edge over clay's that a state keeps is printed instead. Then, each state against the original: pixels that differ inside the head's mask and outside it."""
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
R = '/home/user/workspace/dte/'; S = R + 'out/work/stills/'; CZ = -75.4
CAM = dict(p=np.array([0.0, -2.014, -71.277]), l=np.array([0.0, -0.918, -81.217]), vfov=61.84)
Wd, Ht = 2720, 1530
f = CAM['l'] - CAM['p']; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); F = (Ht / 2) / np.tan(np.radians(CAM['vfov'] / 2))
def proj(P):
    v = P - CAM['p']; d = v @ f; return np.stack([Wd / 2 + (v @ r) / d * F, Ht / 2 - (v @ u) / d * F], 1), d
j, prims = load_glb(R + 'public/assets/gallery/bay1/king_left1.glb')
def mask(parts, y0, y1, z0, z1, x0):
    m = Image.new('L', (Wd, Ht), 0); dr = ImageDraw.Draw(m); n = 0; dist = []
    for k in parts:
        P, I = prims[k]['POSITION'], prims[k]['I']; t = P[I]; c = t.mean(1)
        nrm = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); facing = ((CAM['p'] - c) * nrm).sum(1) > 0
        keep = facing & (c[:, 1] > y0) & (c[:, 1] < y1) & (c[:, 2] - CZ > z0) & (c[:, 2] - CZ < z1) & (c[:, 0] > x0)
        q, d = proj(P)
        for tri in I[keep]: dr.polygon([tuple(q[i]) for i in tri], fill=255)
        n += int(keep.sum()); dist += d[I[keep]].mean(1).tolist()
    return np.asarray(m) > 0, n, float(np.mean(dist)) if dist else 0.0
ALL = list(range(len(prims)))
REG = {'face': ([0], -0.200, 0.140, -0.110, 0.110, -3.66), 'head, band foot to chin': ([0], -0.262, 0.147, -0.20, 0.20, -3.80),
       'neck and chest (not lifted)': ([0], -0.50, -0.27, -0.10, 0.10, -3.70), 'fists and forearms (not lifted)': ([0], -0.99, -0.71, -0.31, 0.40, -3.50)}
def lab(name):
    a = np.asarray(Image.open(S + name + '.png').convert('RGB'), float) / 255; lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    X = lin @ np.array([0.4124, 0.3576, 0.1805]) / 0.95047; Y = lin @ np.array([0.2126, 0.7152, 0.0722]); Z = lin @ np.array([0.0193, 0.1192, 0.9505]) / 1.08883
    fn = lambda t: np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16 / 116)
    L = 116 * fn(Y) - 16; return L, np.hypot(500 * (fn(X) - fn(Y)), 200 * (fn(Y) - fn(Z))), Y, np.hypot(ndimage.sobel(L, 0) / 8, ndimage.sobel(L, 1) / 8)
states = [tuple(s.split('=')) for s in sys.argv[1:]]; D = {n: lab(s) for n, s in states}; res = {}
M = {}
for rn, (parts, y0, y1, z0, z1, x0) in REG.items():
    m, n, dist = mask(parts, y0, y1, z0, z1, x0); M[rn] = m; rows, cols = np.nonzero(m)
    if not len(rows): print(rn, ': not in the picture'); continue
    print('%s: %d triangles facing the camera, %d pixels, rows %d..%d cols %d..%d, %.2f m away, %.2f mm to the pixel' % (rn, n, m.sum(), rows.min(), rows.max(), cols.min(), cols.max(), dist, dist / F * 1000))
    res[rn] = {}
    for sn in D:
        L, C, Y, E = (A[m] for A in D[sn])
        v = dict(L5=float(np.percentile(L, 5)), L50=float(np.percentile(L, 50)), L95=float(np.percentile(L, 95)), L99=float(np.percentile(L, 99)), highlight=float(np.percentile(Y, 99) / max(np.percentile(Y, 50), 1e-6)),
                 chroma=float(np.median(C)), edge=float(E.mean()), hard=float((E > 6).mean() * 100)); res[rn][sn] = {k: round(x, 2) for k, x in v.items()}
        print('  %-12s L* %5.1f /%5.1f /%5.1f /%5.1f  highlight %.2f  chroma %.1f  edge %.2f  hard%% %5.2f' % (sn, v['L5'], v['L50'], v['L95'], v['L99'], v['highlight'], v['chroma'], v['edge'], v['hard']))
for rn in res:
    if 'clay' in res[rn] and 'original' in res[rn]:
        ec, eg = res[rn]['clay']['edge'], res[rn]['original']['edge']
        for sn in res[rn]:
            if sn not in ('clay', 'original'): res[rn][sn]['edge_kept'] = round((res[rn][sn]['edge'] - ec) / (eg - ec), 2); print('%s, %s keeps %.2f of the original gold\'s edge over clay\'s' % (rn, sn, res[rn][sn]['edge_kept']))
base = dict(states).get('original', states[0][1]); states = [x for x in states if x[0] != 'clay']
A0 = np.asarray(Image.open(S + base + '.png').convert('RGB')).astype(int); hm = ndimage.binary_dilation(M['head, band foot to chin'], iterations=3)
for sn, st in [x for x in states if x[1] != base]:
    Dd = np.abs(np.asarray(Image.open(S + st + '.png').convert('RGB')).astype(int) - A0).max(-1); o = Dd[~hm]
    print('%s against %s: inside the head\'s mask (3 pixels wider) %d of %d pixels differ, largest %d levels, mean %.2f; outside it %d of %d differ, largest %d, over 2 levels: %d'
          % (sn, 'original', (Dd[hm] > 0).sum(), hm.sum(), Dd[hm].max(), Dd[hm].mean(), (o > 0).sum(), o.size, o.max(), (o > 2).sum()))
    res['difference ' + sn] = dict(inside=int((Dd[hm] > 0).sum()), inside_max=int(Dd[hm].max()), outside=int((o > 0).sum()), outside_max=int(o.max()), outside_over2=int((o > 2).sum()))
json.dump(res, open(R + 'out/work/king1/r24/look26.json', 'w'), indent=1)

"""seen33.py <glb> [<glb> ...] [views=p1,p2,t1,t2 | sweep]: round 33, by geometry alone (nothing drawn, nothing marked): how much of each fist an UNFORCED walker's eye sees.
Unforced eye: on the aisle's centre line (x 0), at config walk.eyeHeightM 1.65 over the gallery floor y -3.5 (y -1.85), LEVEL (no pitch), lens 61.84 degrees, 1360 x 765.
 passing: heading straight down the aisle (-z).   turning: the same eye turned in plan only toward King 1's place (x -3.55, z -75.40), still level.
For each fist (z+ = near the walker who comes from +z; z- = the far one): its own free projection (px), what is seen of it, what hides the rest (by piece class),
and what lies along the outline of what is seen (so a fist seen only against other gold is told from one seen against the wall). Depth at 6 x 6 samples a pixel."""
import sys, os, json, numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, weld, components
from fistgold_king1 import fist_pieces
K = np.array([-3.55, -1.85, -75.40]); Wd, Ht, FOV, SS = 1360, 765, 61.84, 6
def cam(name):
    k, z = name[0], float(name[1:]) if name[1:].replace('.', '').replace('-', '').isdigit() and len(name) > 2 else None
    return k, z
VIEWS = {'p1': ('p', -69.4), 'p2': ('p', -71.3), 't1': ('t', -73.4), 't2': ('t', -75.4)}
def eye_fw(kind, z):
    eye = np.array([0.0, -1.85, z]); fw = np.array([0.0, 0.0, -1.0]) if kind == 'p' else (K - eye) / np.linalg.norm(K - eye); return eye, fw
CLS = {1: 'near fist z+', 2: 'far fist z-', 3: 'near rod and disc', 4: 'far rod and disc', 5: 'skin (arms, chest, head)', 6: 'other pieces of the king', 0: 'not the king'}
def classes(plain, P):
    ja, pa = load_glb(plain); PA, IA = pa[0]['POSITION'].astype(np.float64), pa[0]['I']; first, wid = weld(PA); nw = int(wid.max()) + 1; lab = components(wid[IA], nw)[wid]
    labs, cnt = np.unique(lab, return_counts=True); cen = {l: PA[lab == l].mean(0) for l in labs}; big = labs[np.argmax(cnt)]; c = np.full(len(PA), 6, np.uint8); c[lab == big] = 5
    for n_, sgn in ((1, +1), (2, -1)):
        mid, a, core, root, rodl = fist_pieces(PA, lab, labs, cnt, cen, sgn); c[np.isin(lab, core)] = n_; c[np.isin(lab, rodl)] = n_ + 2
    return c if P is None else c[cKDTree(PA).query(P)[1]]
def raster(P, I, cls, eye, fw, only=None, own=None):
    rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (Ht / 2) / np.tan(np.radians(FOV) / 2)
    Q = P - eye; z = Q @ fw; sx = (Wd / 2 + f * (Q @ rt) / np.maximum(z, 1e-6)) * SS; sy = (Ht / 2 - f * (Q @ up) / np.maximum(z, 1e-6)) * SS
    own = ((cls == 1) | (cls == 2)) if own is None else own; x0, x1, y0, y1 = int(sx[own].min()) - 4 * SS, int(sx[own].max()) + 4 * SS, int(sy[own].min()) - 4 * SS, int(sy[own].max()) + 4 * SS; w, h = x1 - x0, y1 - y0
    zb = np.full((h, w), np.inf); cb = np.zeros((h, w), np.uint8); tc = cls[I[:, 0]]
    tri = np.nonzero((z[I] > 0.1).all(1) & (sx[I].max(1) >= x0) & (sx[I].min(1) <= x1) & (sy[I].max(1) >= y0) & (sy[I].min(1) <= y1) & (True if only is None else tc == only))[0]
    for t in tri:
        v = I[t]; px, py, pz = sx[v] - x0, sy[v] - y0, z[v]; d = (px[1] - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (py[1] - py[0])
        if abs(d) < 1e-9: continue
        a0, a1, b0, b1 = max(int(np.floor(px.min())), 0), min(int(np.ceil(px.max())), w - 1), max(int(np.floor(py.min())), 0), min(int(np.ceil(py.max())), h - 1)
        if a1 < a0 or b1 < b0: continue
        xs, ys = np.meshgrid(np.arange(a0, a1 + 1) + 0.5, np.arange(b0, b1 + 1) + 0.5)
        w1 = ((xs - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (ys - py[0])) / d; w2 = ((px[1] - px[0]) * (ys - py[0]) - (xs - px[0]) * (py[1] - py[0])) / d; w0 = 1 - w1 - w2
        ins = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        if not ins.any(): continue
        zz = 1 / np.maximum(w0 / pz[0] + w1 / pz[1] + w2 / pz[2], 1e-9); sub = zb[b0:b1 + 1, a0:a1 + 1]; take = ins & (zz < sub); sub[take] = zz[take]; cb[b0:b1 + 1, a0:a1 + 1][take] = tc[t]
    inframe = (sx[own].min() / SS >= 0) and (sx[own].max() / SS <= Wd) and (sy[own].min() / SS >= 0) and (sy[own].max() / SS <= Ht)
    return cb, zb, (x0, y0), inframe
def measure(glb, plain, kind, z):
    j, pr = load_glb(glb); P, I = pr[0]['POSITION'].astype(np.float64), pr[0]['I']; cls = classes(plain, None if plain == glb else P); eye, fw = eye_fw(kind, z)
    cb, zb, org, inframe = raster(P, I, cls, eye, fw); out = {'both fists whole in frame': bool(inframe)}
    for n_ in (2, 1):
        fb, _, o2, _ = raster(P, I, cls, eye, fw, only=n_); free = fb == n_; seen = cb == n_; hid = free & ~seen; r = {'free px': round(free.sum() / SS ** 2, 1), 'seen px': round(seen.sum() / SS ** 2, 1)}
        r['hidden share'] = round(float(hid.sum() / max(free.sum(), 1)), 3); r['hidden by'] = {CLS[int(c)]: round(float((cb[hid] == c).sum() / SS ** 2), 1) for c in np.unique(cb[hid])}
        ring = ndimage.binary_dilation(seen, iterations=SS) & ~seen; r['along its outline (share)'] = {CLS[int(c)]: round(float((cb[ring] == c).mean()), 3) for c in np.unique(cb[ring])}
        ys, xs = np.nonzero(seen); r['box w x h px'] = [round(float(np.ptp(xs) / SS), 1), round(float(np.ptp(ys) / SS), 1)] if len(xs) else None
        if len(xs): r['centre in frame px'] = [round(float((xs.mean() + org[0]) / SS), 1), round(float((ys.mean() + org[1]) / SS), 1)]
        out[CLS[n_]] = r
    return out
if __name__ == '__main__':
    glbs = [a for a in sys.argv[1:] if '=' not in a and a != 'sweep']; res = {}
    if 'sweep' in sys.argv:
        vs = [('p', z) for z in (-68.4, -69.4, -70.4, -71.3, -71.9)] + [('t', z) for z in (-71.3, -72.4, -73.4, -74.4, -75.4, -76.4, -77.4)]
    else: vs = [VIEWS[v] for v in ([a for a in sys.argv if a.startswith('views=')] or ['views=p1,p2,t1,t2'])[0][6:].split(',')]
    for g in glbs:
        gl, pl = (g.split(':') + [g])[:2]
        for kind, z in vs:
            m = measure(gl, pl, kind, z); res['%s | %s z %.1f' % (gl, 'passing' if kind == 'p' else 'turned to the king', z)] = m
            f, n = m['far fist z-'], m['near fist z+']; print('%-34s %s z %6.1f  far: free %6.1f seen %6.1f hidden %.2f box %s | near: free %6.1f seen %6.1f hidden %.2f | in frame %s' % (gl.split('/')[-2], kind, z, f['free px'], f['seen px'], f['hidden share'], f['box w x h px'], n['free px'], n['seen px'], n['hidden share'], m['both fists whole in frame']), flush=True)
    json.dump(res, open(os.environ.get('OUT33', '/dev/null'), 'w'), indent=1)

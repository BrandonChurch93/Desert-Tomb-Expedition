"""b3probe.py: is there, in the arm's own part of the map near the wrist, a square of open gold (high occlusion) wide enough to lay a fist on? numbers only."""
import sys, os, json, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import uniform_filter, gaussian_filter
from k1lib import load_glb, weld, components
import fistgold_king1 as fg
Image.MAX_IMAGE_PIXELS = None
j, prims = load_glb('/home/user/workspace/dte/out/work/king1/shape28/W/king_left1.glb'); d = prims[0]
P, I = d['POSITION'].astype(np.float64), d['I']; UV = d['TEXCOORD_0'].astype(np.float64)
first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}; big = labs[np.argmax(cnt)]
maps = {k: np.asarray(Image.open(fg.MAPS % k).convert('RGB')).astype(np.float64) for k in ('albedo', 'orm', 'normal')}
G = 2048; k = 2; pool = lambda a: a.reshape(G, k, G, k, -1).mean((1, 3))
occ = pool(maps['orm'][..., :1])[..., 0]; lum = maps['albedo'] @ [0.2126, 0.7152, 0.0722]; hp = lum - gaussian_filter(lum, 3.0); nx = maps['normal'][..., 0]; nhp = nx - gaussian_filter(nx, 3.0)
skinF = I[(lab[I] == big).all(1)]
for sgn in (+1, -1):
    mid, a, core, root, rodl = fg.fist_pieces(P, lab, labs, cnt, cen, sgn); cm = np.isin(lab, core)
    rb = np.isin(lab, [l for l in root if cnt[list(labs).index(l)] in (270, 292)]); wc = P[rb].mean(0)
    for rad in (0.25, 0.45, 0.9):
        arm = skinF[(np.linalg.norm(P[skinF] - wc, axis=2) < rad).all(1)]
        im = Image.new('L', (G, G), 0); dr = ImageDraw.Draw(im)
        for tri in arm:
            q = UV[tri] % 1.0
            if np.ptp(q[:, 0]) < 0.2 and np.ptp(q[:, 1]) < 0.2: dr.polygon([(float(u * G), float(v * G)) for u, v in q], fill=255)
        mask = (np.asarray(im.filter(ImageFilter.MinFilter(3))) > 0).astype(float)
        print('hand z%+d, arm skin within %.2f m of the wrist: %d triangles, %d cells of the 2048 grid; occlusion there 10/50/90: %s' % (sgn, rad, len(arm), mask.sum(), np.percentile(occ[mask > 0], [10, 50, 90]).round(0).tolist()))
        for n in (16, 24, 32, 48):
            full = uniform_filter(mask, n, mode='constant') > 0.999; om = uniform_filter(occ, n, mode='constant'); o2 = uniform_filter(occ ** 2, n, mode='constant'); sd = np.sqrt(np.maximum(o2 - om ** 2, 0))
            for lo in (150, 170, 190, 205):
                ok = full & (om >= lo) & (sd < 12)
                if ok.any():
                    ys, xs = np.nonzero(ok); i = np.argmin(sd[ys, xs]); y, x = ys[i], xs[i]; sl = (slice((y - n // 2) * k, (y + n // 2) * k), slice((x - n // 2) * k, (x + n // 2) * k))
                    print('   square %d cells (%d texels): %d places with mean occlusion >= %d; flattest at cell (%d,%d): occlusion %.0f sd %.1f, albedo %s, rough %.0f, metal %.0f, albedo grain %.2f, normal grain %.2f' % (
                        n, n * k, ok.sum(), lo, x, y, om[y, x], sd[y, x], maps['albedo'][sl].mean((0, 1)).round(0).tolist(), maps['orm'][sl][..., 1].mean(), maps['orm'][sl][..., 2].mean(), hp[sl].std(), nhp[sl].std()))
    # the wrist's own skin and the fist's present patch, for the same grain measures
    near = np.unique(skinF[(np.linalg.norm(P[skinF] - wc, axis=2) < 0.25).all(1)]); 
    for nm, idx in (('wrist skin points (0.25 m)', near), ('fist points now', np.nonzero(cm)[0])):
        uv = UV[idx] % 1.0; yy = np.clip((uv[:, 1] * 4096).astype(int), 0, 4095); xx = np.clip((uv[:, 0] * 4096).astype(int), 0, 4095)
        print('   %s: uv box x %d..%d, y %d..%d; occlusion 10/50/90 %s; rough %.0f metal %.0f; albedo %s; albedo grain %.2f, normal grain %.2f' % (nm, xx.min(), xx.max(), yy.min(), yy.max(), np.percentile(maps['orm'][yy, xx, 0], [10, 50, 90]).round(0).tolist(),
              maps['orm'][yy, xx, 1].mean(), maps['orm'][yy, xx, 2].mean(), maps['albedo'][yy, xx].mean(0).round(0).tolist(), np.abs(hp[yy, xx]).mean() * 1.25, np.abs(nhp[yy, xx]).mean() * 1.25))

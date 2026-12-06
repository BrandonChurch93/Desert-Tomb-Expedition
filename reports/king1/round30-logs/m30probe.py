import sys, os, json, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import uniform_filter, gaussian_filter, maximum_filter
from scipy.spatial import cKDTree
from k1lib import load_glb, weld, components, occupancy
import fistgold_king1 as fg
Image.MAX_IMAGE_PIXELS = None
j, prims = load_glb('/home/user/workspace/dte/out/work/king1/shape28/W/king_left1.glb'); d = prims[0]
P, I = d['POSITION'].astype(np.float64), d['I']; UV = d['TEXCOORD_0'].astype(np.float64)
print('prims', [(len(q['POSITION']), len(q['I']), sorted(k for k in q.keys())) for q in prims])
first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}; big = labs[np.argmax(cnt)]
R = 4096; maps = {k: np.asarray(Image.open('/home/user/workspace/dte/out/work/king1/maps_inst/king_left1_%s.png' % k).convert('RGB')).astype(np.float64) for k in ('albedo', 'orm', 'normal')}
occ = np.zeros((R, R), bool)
for q in prims:
    if 'TEXCOORD_0' in q: 
        o = occupancy([q], 'TEXCOORD_0', R); occ |= np.asarray(o) > 0
print('occupied share of the sheet', occ.mean().round(4))
free = ~maximum_filter(occ, 9)
for n in (256, 384, 512, 640, 768, 1024):
    from scipy.ndimage import minimum_filter
    full = minimum_filter(free, n, mode='constant', cval=0)
    ys, xs = np.nonzero(full); print('free square', n, 'places', len(ys), (int(xs[0] - n // 2), int(ys[0] - n // 2)) if len(ys) else None, (int(xs[-1] - n // 2), int(ys[-1] - n // 2)) if len(ys) else None)
# free shares per 512 block
print('free share by 512 block (rows y):'); print((free.reshape(8, 512, 8, 512).mean((1, 3)) * 100).round(0).astype(int))
skinF = I[(lab[I] == big).all(1)]
def area3(F): return 0.5 * np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
def areauv(F): a = UV[F[:, 1]] - UV[F[:, 0]]; b = UV[F[:, 2]] - UV[F[:, 0]]; return 0.5 * np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) * R * R
lum = maps['albedo'] @ [0.2126, 0.7152, 0.0722]; hp = lum - gaussian_filter(lum, 3.0); nx = maps['normal'][..., 0]; nhp = nx - gaussian_filter(nx, 3.0); oc = maps['orm'][..., 0]; ohp = oc - gaussian_filter(oc, 3.0); rh = maps['orm'][..., 1]; rhp = rh - gaussian_filter(rh, 3.0)
for sgn in (+1, -1):
    mid, a, core, root, rodl = fg.fist_pieces(P, lab, labs, cnt, cen, sgn); cm = np.isin(lab, core); coreF = I[cm[I].all(1)]
    rb = np.isin(lab, [l for l in root if cnt[list(labs).index(l)] in (270, 292)]); wc = P[rb].mean(0)
    print('hand z%+d: fist own pieces: %d points, %d triangles, area %.4f m2, box (m) %s; uv area now %.0f texels' % (sgn, cm.sum(), len(coreF), area3(coreF).sum(), np.ptp(P[cm], 0).round(3).tolist(), areauv(coreF).sum()))
    for rad in (0.25, 0.45):
        arm = skinF[(np.linalg.norm(P[skinF] - wc, axis=2) < rad).all(1)]
        dens = np.sqrt(areauv(arm).sum() / area3(arm).sum()); im = Image.new('L', (R, R), 0); dr = ImageDraw.Draw(im)
        for tri in arm:
            q = UV[tri] % 1.0
            if np.ptp(q[:, 0]) < 0.2 and np.ptp(q[:, 1]) < 0.2: dr.polygon([(float(u * R), float(v * R)) for u, v in q], fill=255)
        m = np.asarray(im.filter(ImageFilter.MinFilter(5))) > 0; ys, xs = np.nonzero(m)
        print('  arm skin within %.2f m: %d tris, density %.0f texels/m; texels %d, box x %d..%d y %d..%d' % (rad, len(arm), dens, m.sum(), xs.min(), xs.max(), ys.min(), ys.max()))
        print('     albedo mean %s sd(lum) %.1f grain %.2f; occlusion 10/50/90 %s grain %.2f; rough 10/50/90 %s grain %.2f; metal 10/50/90 %s; normal mean %s grain %.2f' % (maps['albedo'][m].mean(0).round(0).tolist(), lum[m].std(), hp[m].std(),
              np.percentile(oc[m], [10, 50, 90]).round(0).tolist(), ohp[m].std(), np.percentile(rh[m], [10, 50, 90]).round(0).tolist(), rhp[m].std(), np.percentile(maps['orm'][..., 2][m], [10, 50, 90]).round(0).tolist(), maps['normal'][m].mean(0).round(0).tolist(), nhp[m].std()))
        for n in (64, 96, 128, 192, 256):
            from scipy.ndimage import minimum_filter as mf; full = mf(m, n, mode='constant', cval=0); yy, xx = np.nonzero(full)
            if len(yy):
                om = uniform_filter(oc, n, mode='constant'); i = np.argmax(om[yy, xx]); print('     full square %d: %d places; most open at (%d,%d) occlusion mean %.0f' % (n, len(yy), xx[i] - n // 2, yy[i] - n // 2, om[yy[i], xx[i]]))
    uv = UV[cm] % 1.0; x0, x1, y0, y1 = int(uv[:, 0].min() * R), int(uv[:, 0].max() * R) + 1, int(uv[:, 1].min() * R), int(uv[:, 1].max() * R) + 1; sl = (slice(y0, y1), slice(x0, x1))
    print('  fist patch now x %d..%d y %d..%d: albedo %s grain %.2f; occlusion %s grain %.2f; rough %s grain %.2f; metal %s; normal %s grain %.2f' % (x0, x1, y0, y1, maps['albedo'][sl].mean((0, 1)).round(0).tolist(), hp[sl].std(), np.percentile(oc[sl], [10, 50, 90]).round(0).tolist(), ohp[sl].std(),
          np.percentile(rh[sl], [10, 50, 90]).round(0).tolist(), rhp[sl].std(), np.percentile(maps['orm'][..., 2][sl], [10, 50, 90]).round(0).tolist(), maps['normal'][sl].mean((0, 1)).round(0).tolist(), nhp[sl].std()))

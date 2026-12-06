"""metal26.py <view> <clay still> <name=still> ...: round 26, does the face still read as metal? By numbers only (no picture is drawn on).
Boxes in the world (height; metres off the middle line) laid into the picture through the still's own camera record (the camera looks along -x; front and head views only).
Per box and state: L* at the 5th / 50th / 95th / 99th percentile, the highlight ratio (99th over 50th percentile of linear light: a mirror-like metal holds small bright
highlights far over its middle tone, a matt body does not), chroma C* (median), edge (mean L* step per pixel) and hard% (pixels over 6 L* per pixel).
'kept' = how much of the unchanged gold's highlight ratio over clay's a state keeps: (state - clay) / (gold - clay); 1 = as the unchanged gold, 0 = as clay."""
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
S = '/home/user/workspace/dte/out/work/stills/'
view, clay = sys.argv[1], sys.argv[2]; states = [('clay', clay)] + [tuple(s.split('=')) for s in sys.argv[3:]]
REG = {'face': (-0.200, 0.140, -0.110, 0.110, -3.60), 'temples': [(0.035, 0.120, 0.125, 0.165, -3.62), (0.035, 0.120, -0.165, -0.125, -3.62)], 'nose bridge': (-0.010, 0.100, -0.022, 0.022, -3.545),
       'lips': (-0.132, -0.098, -0.045, 0.045, -3.55), 'chin': (-0.200, -0.140, -0.050, 0.050, -3.555), 'cheeks (not lifted)': [(-0.090, 0.000, 0.060, 0.110, -3.59), (-0.090, 0.000, -0.110, -0.060, -3.59)],
       'forehead middle (not lifted)': (0.105, 0.140, -0.050, 0.050, -3.55), 'neck and chest (not lifted)': (-0.50, -0.27, -0.10, 0.10, -3.66), 'fists and forearms (not lifted)': (-0.99, -0.71, -0.31, 0.40, -3.35)}
cam = json.load(open(S + states[1][1] + '.json'))['camera']; p = cam['pos']; f = 765 / np.tan(np.radians(cam['vfovDeg'] / 2))
def box(y0, y1, z0, z1, x):
    d = p[0] - x; r = sorted([765 - (y1 - p[1]) / d * f, 765 - (y0 - p[1]) / d * f]); c = sorted([1360 - z0 / d * f, 1360 - z1 / d * f])
    return max(int(round(r[0])), 0), min(int(round(r[1])), 1530), max(int(round(c[0])), 0), min(int(round(c[1])), 2720)
def lab(name):
    a = np.asarray(Image.open(S + name + '.png').convert('RGB'), float) / 255; lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    X = lin @ np.array([0.4124, 0.3576, 0.1805]) / 0.95047; Y = lin @ np.array([0.2126, 0.7152, 0.0722]); Z = lin @ np.array([0.0193, 0.1192, 0.9505]) / 1.08883
    fn = lambda t: np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16 / 116)
    L = 116 * fn(Y) - 16; return L, np.hypot(500 * (fn(X) - fn(Y)), 200 * (fn(Y) - fn(Z))), Y
D = {n: lab(s) for n, s in states}; E = {n: np.hypot(ndimage.sobel(D[n][0], 0) / 8, ndimage.sobel(D[n][0], 1) / 8) for n in D}
res = {}
print('view %s, %.2f mm to the pixel at the face' % (view, (p[0] + 3.56) / f * 1000))
for rn, bs in REG.items():
    bs = bs if isinstance(bs, list) else [bs]; B = [box(*b) for b in bs]
    if any(b[1] - b[0] < 3 or b[3] - b[2] < 3 for b in B): continue
    g = lambda A: np.concatenate([A[b[0]:b[1], b[2]:b[3]].ravel() for b in B]); res[rn] = {}
    for n in D:
        L, C, Y, e = g(D[n][0]), g(D[n][1]), g(D[n][2]), g(E[n])
        res[rn][n] = dict(pixels=int(L.size), L5=round(float(np.percentile(L, 5)), 1), L50=round(float(np.percentile(L, 50)), 1), L95=round(float(np.percentile(L, 95)), 1), L99=round(float(np.percentile(L, 99)), 1),
                          highlight=round(float(np.percentile(Y, 99) / max(np.percentile(Y, 50), 1e-6)), 2), chroma=round(float(np.median(C)), 1), edge=round(float(e.mean()), 2), hard=round(float((e > 6).mean() * 100), 2))
    hc, hg = res[rn]['clay']['highlight'], res[rn][states[1][0]]['highlight']
    print('%s (%d pixels)' % (rn, res[rn]['clay']['pixels'])); print('  %-18s %6s %6s %6s %6s %10s %7s %6s %6s %6s' % ('state', 'L5', 'L50', 'L95', 'L99', 'highlight', 'chroma', 'edge', 'hard%', 'kept'))
    for n in D:
        v = res[rn][n]; v['kept'] = None if n == 'clay' else round((v['highlight'] - hc) / (hg - hc), 2) if abs(hg - hc) > 1e-6 else None
        print('  %-18s %6.1f %6.1f %6.1f %6.1f %10.2f %7.1f %6.2f %6.2f %6s' % (n, v['L5'], v['L50'], v['L95'], v['L99'], v['highlight'], v['chroma'], v['edge'], v['hard'], '' if v['kept'] is None else '%.2f' % v['kept']))
json.dump(res, open('/home/user/workspace/dte/out/work/king1/r24/metal26_%s.json' % view, 'w'), indent=1)

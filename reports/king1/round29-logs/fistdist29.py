"""fistdist29.py <cam> <glb for the masks> <png> ...: the gold's response on the fists against the adjoining wrists' skin in a still, beyond the mean (no marks made).
Same hidden masks as fistlum29.py, both hands pooled. Per region: CIE L* of every pixel at the 10th, 50th and 90th hundredth and their span (shade to gleam),
mean chroma C*ab and hue angle (CIELAB, D65), share of pixels over L* 85 (gleam) and under L* 30 (shade), and fine grain = spread of L* minus its own blur (sigma 2 px)."""
import sys, json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
from fistlum29 import labels, lin
def lab(A):
    R, G, B = lin(A[..., 0]), lin(A[..., 1]), lin(A[..., 2])
    X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047; Y = 0.2126 * R + 0.7152 * G + 0.0722 * B; Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883
    f = lambda t: np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16 / 116)
    return 116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))
def dist(cam, glb, png):
    A = np.asarray(Image.open(png).convert('RGB')).astype(np.float64); H, W = A.shape[:2]; M = labels(glb, cam, W, H); L, a, b = lab(A); hp = L - gaussian_filter(L, 2.0); r = {}
    for nm, m in (('fist', M[1] | M[2]), ('wrist', M[3] | M[4])):
        if m.sum() < 30: r[nm] = None; continue
        q = np.percentile(L[m], [10, 50, 90])
        r[nm] = {'px': int(m.sum()), 'L10': round(q[0], 1), 'L50': round(q[1], 1), 'L90': round(q[2], 1), 'span': round(q[2] - q[0], 1), 'chroma': round(float(np.hypot(a[m], b[m]).mean()), 1),
                 'hue': round(float(np.degrees(np.arctan2(b[m].mean(), a[m].mean()))), 1), 'over85_pct': round(100.0 * (L[m] > 85).mean(), 1), 'under30_pct': round(100.0 * (L[m] < 30).mean(), 1), 'grain': round(float(hp[m].std()), 2)}
    return r
if __name__ == '__main__':
    cam, glb = sys.argv[1], sys.argv[2]
    for png in sys.argv[3:]:
        r = dist(cam, glb, png); print(png.split('/')[-1])
        for k, v in r.items(): print('   %-5s %s' % (k, json.dumps(v)))

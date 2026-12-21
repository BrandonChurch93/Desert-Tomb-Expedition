"""fist30.py <cam: walk:<i>|eye|close|front|look> <glb for the masks> <png> ...: how the fists read against the adjoining forearm skin in a still, by more than
brightness (no marks made, no picture written). Hidden masks as fistlum29.py (the model's own triangles through the still's own camera): each fist's eight
own pieces; the forearm's skin in rings 1 to 5 next to each wrist. Per region, both hands pooled and each hand alone:
  L10/L50/L90 and span (CIE L* of the pixels), chroma C*ab and hue angle (CIELAB D65), gleam = share over L* 85, clipped = share with any channel at 255,
  grain = spread of L* minus its own blur (sigma 2 px),
  ridge = spread of L* in the band between a quarter and one finger's width (finger width taken as a quarter of the square root of the fist's pixel count),
  line = how far that band's slopes run one way (0 = every way alike, 1 = all parallel): a hand that reads as ridges scores high on both."""
import sys, json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
import fistlum29
from fistdist29 import lab
_old = fistlum29.cam_of
def cam_of(c):
    if c == 'close':
        L = np.array([-3.55, -1.0, -75.40]); Pp = np.array([0, -1.85, -71.277]); dx, dz = Pp[0] - L[0], Pp[2] - L[2]; dl = np.hypot(dx, dz)
        return [L[0] + 1.5 * dx / dl, -1.85, L[2] + 1.5 * dz / dl], L.tolist(), 61.84
    return _old(c)
fistlum29.cam_of = cam_of
def region(L, a, b, A, m, band=False):
    if m.sum() < 30: return None
    q = np.percentile(L[m], [10, 50, 90]); hp = L - gaussian_filter(L, 2.0)
    r = {'px': int(m.sum()), 'L10': round(q[0], 1), 'L50': round(q[1], 1), 'L90': round(q[2], 1), 'span': round(q[2] - q[0], 1), 'chroma': round(float(np.hypot(a[m], b[m]).mean()), 1),
         'hue': round(float(np.degrees(np.arctan2(b[m].mean(), a[m].mean()))), 1), 'gleam_pct': round(100.0 * (L[m] > 85).mean(), 1), 'clipped_pct': round(100.0 * (A[m] >= 255).any(1).mean(), 2), 'grain': round(float(hp[m].std()), 2)}
    if band:
        fw = max(np.sqrt(m.sum()) / 4, 2.0); bp = gaussian_filter(L, fw / 4) - gaussian_filter(L, fw); gy, gx = np.gradient(bp); me = m
        jxx, jyy, jxy = (gx[me] ** 2).sum(), (gy[me] ** 2).sum(), (gx[me] * gy[me]).sum(); t = jxx + jyy; dd = np.sqrt((jxx - jyy) ** 2 + 4 * jxy ** 2)
        r['ridge'] = round(float(bp[m].std()), 2); r['line'] = round(float(dd / max(t, 1e-12)), 3); r['finger_px'] = round(float(fw), 1)
    return r
def dist(cam, glb, png):
    A = np.asarray(Image.open(png).convert('RGB')).astype(np.float64); H, W = A.shape[:2]; M = fistlum29.labels(glb, cam, W, H); L, a, b = lab(A); r = {}
    for nm, m, bd in (('fist', M[1] | M[2], False), ('wrist', M[3] | M[4], False), ('fist z+', M[1], True), ('wrist z+', M[3], False), ('fist z-', M[2], True), ('wrist z-', M[4], False)): r[nm] = region(L, a, b, A, m, bd)
    if r['fist'] and r['wrist']: r['fist minus wrist'] = {k: round(r['fist'][k] - r['wrist'][k], 2) for k in ('L50', 'span', 'chroma', 'hue', 'gleam_pct', 'grain')}
    return r
if __name__ == '__main__':
    cam, glb = sys.argv[1], sys.argv[2]
    for png in sys.argv[3:]:
        r = dist(cam, glb, png); print(png.split('/')[-1])
        for k, v in r.items(): print('   %-16s %s' % (k, json.dumps(v)))

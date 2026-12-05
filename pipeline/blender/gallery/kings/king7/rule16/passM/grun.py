"""pass M: a width by code on a colour picture, no marks: along a line through a point picked by eye (x,y; direction in degrees,
0 = to the right, 90 = down; half length px) each sample is called gold when its CIELAB chroma is over CMIN (default 20), its hue
between 40 and 105 degrees and its lightness over LMIN (default 22); the run of gold that holds the centre is taken (gaps of up to
GAP samples of 0.5 px bridged, default 3) and its length printed in px and as a share of H.
usage: grun.py <picture> <px per H> name:x,y,deg,half ...   (env LMIN, CMIN, GAP)"""
import sys, os, math, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float)
LMIN, CMIN, GAP = float(os.environ.get('LMIN', 22)), float(os.environ.get('CMIN', 20)), int(os.environ.get('GAP', 3))
def lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    L = 116 * f[:, 1] - 16; a = 500 * (f[:, 0] - f[:, 1]); b = 200 * (f[:, 1] - f[:, 2])
    return L, np.hypot(a, b), np.degrees(np.arctan2(b, a)) % 360
pxh = float(sys.argv[2])
for a in sys.argv[3:]:
    name, r = a.split(':')
    x, y, deg, half = (float(t) for t in r.split(','))
    dx, dy = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    ts = np.arange(-half, half + 0.25, 0.5)
    P = np.array([[im[int(round(min(max(y + t * dy + s * dx, 0), im.shape[0] - 1))), int(round(min(max(x + t * dx - s * dy, 0), im.shape[1] - 1)))] for s in (-1, 0, 1)] for t in ts]).mean(1)
    L, C, h = lab(P)
    g = (C > CMIN) & (h > 40) & (h < 105) & (L > LMIN)
    c = len(ts) // 2
    if not g[c - 2:c + 3].any():
        print('%-30s the centre is not gold (L %.0f C %.0f h %.0f)' % (name, L[c], C[c], h[c])); continue
    def walk(step):
        i, miss, last = c, 0, c
        while 0 <= i + step < len(ts):
            i += step
            if g[i]: last, miss = i, 0
            else:
                miss += 1
                if miss > GAP: break
        return last
    i0, i1 = walk(-1), walk(1)
    w = ts[i1] - ts[i0]
    print('%-30s gold from %+6.1f to %+6.1f px: %5.1f px = %.4f H%s' % (name, ts[i0], ts[i1], w, w / pxh, '  (runs to the line\'s end)' if i0 == 0 or i1 == len(ts) - 1 else ''))

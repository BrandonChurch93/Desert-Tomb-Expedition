"""pass M: a width by code, no marks: along a short line through a point picked by eye (centre x,y; direction in degrees, 0 = to
the right, 90 = down; half length in px) the picture's lightness is read (mean over 5 px across the line), smoothed, and the
strongest edge on each side of the centre is taken. Prints the two edges and their distance in px and as a share of H.
usage: probe.py <picture> <px per H> name:x,y,deg,half [name:...] ..."""
import sys, math, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float)
L = im @ np.array([0.2126, 0.7152, 0.0722])
pxh = float(sys.argv[2])
def at(x, y):
    x0, y0 = int(math.floor(x)), int(math.floor(y))
    if not (0 <= x0 < L.shape[1] - 1 and 0 <= y0 < L.shape[0] - 1):
        return float('nan')
    fx, fy = x - x0, y - y0
    return L[y0, x0] * (1 - fx) * (1 - fy) + L[y0, x0 + 1] * fx * (1 - fy) + L[y0 + 1, x0] * (1 - fx) * fy + L[y0 + 1, x0 + 1] * fx * fy
for a in sys.argv[3:]:
    name, r = a.split(':')
    x, y, deg, half = (float(t) for t in r.split(','))
    dx, dy = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    ts = np.arange(-half, half + 0.25, 0.5)
    prof = np.array([np.nanmean([at(x + t * dx - s * dy, y + t * dy + s * dx) for s in (-2, -1, 0, 1, 2)]) for t in ts])
    k = np.exp(-0.5 * (np.arange(-4, 5) / 1.5) ** 2); k /= k.sum()
    sp = np.convolve(prof, k, mode='same')
    g = np.abs(np.gradient(sp)); g[:5] = 0; g[-5:] = 0
    c = len(ts) // 2
    i0 = int(np.argmax(g[:c - 2])); i1 = c + 2 + int(np.argmax(g[c + 2:]))
    w = ts[i1] - ts[i0]
    print('%-34s edges at %+6.1f %+6.1f px  width %5.1f px = %.4f H   (lightness at the centre %.0f, outside %.0f / %.0f)' % (name, ts[i0], ts[i1], w, w / pxh, sp[c], sp[max(0, i0 - 6)], sp[min(len(ts) - 1, i1 + 6)]))

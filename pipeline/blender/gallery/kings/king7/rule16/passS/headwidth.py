"""pass S: the head's outline by rows on T-E and on our front film: at each height (fraction of H) the left and right edge of the
gold (pixels with chroma over 14 and hue 30 to 105 degrees, joined to the mid line), as offsets from the mid line in H.
usage: headwidth.py <name> <image> <soles row> <H px> <mid col> ..."""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    x = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
a = sys.argv[1:]; rows = {}
hs = [round(0.780 + 0.008 * i, 3) for i in range(25)]
for k in range(0, len(a), 5):
    name, p, sol, H, mid = a[k], a[k + 1], int(a[k + 2]), int(a[k + 3]), int(a[k + 4])
    L = lab(np.asarray(Image.open(p).convert('RGB')).astype(float) / 255)
    C = np.hypot(L[..., 1], L[..., 2]); hu = np.degrees(np.arctan2(L[..., 2], L[..., 1]))
    g = (C > 14) & (hu > 30) & (hu < 105)
    for h in hs:
        y = int(round(sol - h * H)); r = g[y - 1:y + 2].sum(0) >= 2
        xl = mid
        gap = 0
        while xl > mid - int(0.2 * H) and gap < 4:
            xl -= 1; gap = 0 if r[xl] else gap + 1
        xl += gap
        xr = mid; gap = 0
        while xr < mid + int(0.2 * H) and gap < 4:
            xr += 1; gap = 0 if r[xr] else gap + 1
        xr -= gap
        rows.setdefault(h, []).append('%s %+.3f %+.3f w %.3f' % (name, (xl - mid) / H, (xr - mid) / H, (xr - xl) / H))
for h in reversed(hs):
    print('%.3f  ' % h + '  |  '.join(rows[h]))

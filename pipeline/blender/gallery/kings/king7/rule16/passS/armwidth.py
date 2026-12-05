"""pass S: the upper arm's breadth by rows, T-E against a front film: at each height the run of gold (chroma over 14, hue 30..105)
that begins at the figure's outer edge on each side and ends at the first 4 non-gold pixels (the robe's dark edge), in H.
usage: armwidth.py <name> <image> <soles row> <H px> <mid col> ..."""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    x = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
a = sys.argv[1:]; rows = {}
hs = [round(0.62 + 0.01 * i, 3) for i in range(17)]
for k in range(0, len(a), 5):
    name, p, sol, H, mid = a[k], a[k + 1], int(a[k + 2]), int(a[k + 3]), int(a[k + 4])
    L = lab(np.asarray(Image.open(p).convert('RGB')).astype(float) / 255)
    C = np.hypot(L[..., 1], L[..., 2]); hu = np.degrees(np.arctan2(L[..., 2], L[..., 1]))
    g = (C > 14) & (hu > 30) & (hu < 105) & (L[..., 0] > 12)
    for h in hs:
        y = int(round(sol - h * H)); r = g[y - 1:y + 2].sum(0) >= 2
        out = []
        for sgn in (-1, 1):
            x = mid + sgn * int(0.24 * H)
            while abs(x - mid) > 5 and not r[x]: x -= sgn
            x0 = x; gap = 0
            while abs(x - mid) > 2 and gap < 4:
                x -= sgn; gap = 0 if r[x] else gap + 1
            x1 = x + sgn * gap
            out.append('%+.3f..%+.3f (%.3f)' % ((x0 - mid) / H, (x1 - mid) / H, abs(x0 - x1) / H))
        rows.setdefault(h, []).append(name + ' ' + ' '.join(out))
for h in reversed(hs):
    print('%.2f  ' % h + '  |  '.join(rows[h]))

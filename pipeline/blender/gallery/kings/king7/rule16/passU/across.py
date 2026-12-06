"""pass U: the figure's breadth across by row in T-E's frame: T-E's picture (outermost gold on each side) against grey clays in
view a (outermost light pixel on each side). usage: across.py <clay tag> ..."""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    x = c @ M.T / np.array([0.95047, 1.0, 1.08883]); f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
SOL, H, MID = 1350, 1210, 367
te = lab(np.asarray(Image.open('out/work/king7_goon/te_k7.png').convert('RGB')).astype(float) / 255)
mt = (np.hypot(te[..., 1], te[..., 2]) > 14) & (te[..., 0] > 12)
ms = {'T-E': mt}
for t in sys.argv[1:]:
    a = np.asarray(Image.open(f'out/work/king7_J/{t}_a.png').convert('L')).astype(float); ms[t] = a > 60
print('row H  | ' + ' | '.join(ms))
for h in (0.76, 0.74, 0.72, 0.70, 0.68, 0.66, 0.62, 0.58):
    y = int(round(SOL - h * H)); out = []
    for n, m in ms.items():
        r = m[y - 1:y + 2].sum(0) >= 2; xs = np.nonzero(r)[0]
        out.append('%.3f' % ((xs.max() - xs.min()) / H) if len(xs) else 'none')
    print('%.2f   | ' % h + ' | '.join(out))

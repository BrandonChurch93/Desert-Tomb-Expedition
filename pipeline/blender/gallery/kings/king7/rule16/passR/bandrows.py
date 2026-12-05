"""pass R, point 5: the centre band read along its whole length (not only goldlabP's box 0.46 to 0.52 H under the arms):
L* (10th / 50th / 90th), chroma and hue of a strip 0.010 H to either side of the mid line, in four stretches of the height.
usage: bandrows.py <name> <image> <soles row> <H px> <mid col> ..."""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    x = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
a = sys.argv[1:]
for k in range(0, len(a), 5):
    name, p, sol, H, mid = a[k], a[k + 1], int(a[k + 2]), int(a[k + 3]), int(a[k + 4])
    L = lab(np.asarray(Image.open(p).convert('RGB')).astype(float) / 255)
    hw = int(round(0.010 * H)); out = []
    for h0, h1 in ((0.10, 0.22), (0.22, 0.34), (0.34, 0.46), (0.46, 0.52), (0.10, 0.52)):
        b = L[int(sol - h1 * H):int(sol - h0 * H), mid - hw:mid + hw + 1].reshape(-1, 3)
        m = b.mean(0)
        out.append('%.2f to %.2f H: L* %4.1f/%4.1f/%4.1f C* %4.1f hue %4.1f' % (h0, h1, *np.percentile(b[:, 0], [10, 50, 90]), np.hypot(m[1], m[2]), np.degrees(np.arctan2(m[2], m[1]))))
    print(name, ' | '.join(out))

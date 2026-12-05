"""pass S (the ruling: in the hall's views the hall's keys hold): reads boxes of lit gold on a picture: L* (10th / 50th / 90th percentile),
chroma and hue (10th / 50th / 90th), and the mean's L* / chroma / hue. The boxes are set by eye well inside each part (STATED);
the values are MEASURED. usage: goldS.py <image> <name:x0,y0,x1,y1> ..."""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    x = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float) / 255
print(sys.argv[1].split('/')[-1])
for a in sys.argv[2:]:
    name, bx = a.split(':'); x0, y0, x1, y1 = [int(v) for v in bx.split(',')]
    b = im[y0:y1, x0:x1].reshape(-1, 3); L = lab(b); C = np.hypot(L[:, 1], L[:, 2]); h = np.degrees(np.arctan2(L[:, 2], L[:, 1]))
    m = lab(b.mean(0)[None, :])[0]
    print('  %-22s L* %4.1f/%4.1f/%4.1f | C* %4.1f/%4.1f/%4.1f | hue %4.1f/%4.1f/%4.1f | mean rgb %3d %3d %3d = L* %4.1f C* %4.1f hue %4.1f' % (
        name, *np.percentile(L[:, 0], [10, 50, 90]), *np.percentile(C, [10, 50, 90]), *np.percentile(h, [10, 50, 90]), *(b.mean(0) * 255), m[0], np.hypot(m[1], m[2]), np.degrees(np.arctan2(m[2], m[1]))))

"""pass R, point 3 (robehist.py): the robe's two fields in T-E's frame (as robechroma.py 'te'): shares of the pixels by lightness and by chroma,
so that it shows whether a heavy gold net is heavy by breadth (many light pixels) or by colour (the light pixels' chroma). No mark drawn.
usage: robehist.py <picture> <soles row> <H px> <mid col>"""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float) / 255.0
s, H, m = int(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4])
r0, r1 = int(round(s - 0.50 * H)), int(round(s - 0.26 * H))
px = np.concatenate([im[r0:r1, m - 85:m - 30].reshape(-1, 3), im[r0:r1, m + 30:m + 85].reshape(-1, 3)])
L = lab(px); C = np.hypot(L[:, 1], L[:, 2]); hue = np.degrees(np.arctan2(L[:, 2], L[:, 1]))
red = (hue < 42) & (hue > -20) & (C > 18) & (L[:, 0] > 14)
print(sys.argv[1])
print('  L* 10/25/50/75/90/97: ' + ' '.join('%.1f' % x for x in np.percentile(L[:, 0], [10, 25, 50, 75, 90, 97])))
print('  share with L* over 20 / 30 / 45 / 60: ' + ' / '.join('%.1f %%' % (100 * (L[:, 0] > t).mean()) for t in (20, 30, 45, 60)))
print('  share with chroma over 15 / 20 / 30 / 40: ' + ' / '.join('%.1f %%' % (100 * (C > t).mean()) for t in (15, 20, 30, 40)))
for name, sel in (('light, not red (L* over 30)', (L[:, 0] > 30) & ~red), ('middle, not red (L* 15 to 30)', (L[:, 0] > 15) & (L[:, 0] <= 30) & ~red), ('dark (L* to 15)', L[:, 0] <= 15), ('red', red)):
    if sel.any(): print('  %-30s share %5.1f %%, L* %5.1f, chroma %5.1f (over 30: %5.1f %% of them), hue %5.1f' % (name, 100 * sel.mean(), L[sel, 0].mean(), C[sel].mean(), 100 * (C[sel] > 30).mean(), np.degrees(np.arctan2(L[sel, 2].mean(), L[sel, 1].mean()))))

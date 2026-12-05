"""pass R, point 2 (goldlabR.py): in the same boxes on T-E and on a front film: L*, chroma and hue (CIELAB, D65, from sRGB) at the
10th, 50th and 90th percentile, and the share of each box darker than half its median (by L*, and by linear luminance). By code, no marks.
usage: goldlabR.py <picture> <soles row> <px per H> <mid column>
Boxes (shares of H over the soles; across = share of H from the mid column):
  face     0.815 to 0.905 H, across -0.040 to +0.040
  arms     0.600 to 0.680 H, across 0.112 to 0.132 on both sides (the upper arms' fronts)
  chest    0.738 to 0.752 H, across -0.030 to +0.030 (the collar under the neck: the chest's only plain gold)
  forearms 0.555 to 0.585 H, across 0.075 to 0.105 on both sides
  block    0.020 to 0.065 H, across -0.060 to +0.060"""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float) / 255.0
sole, pxh, mid = float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
def lin(rgb): return np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
def lab(rgb):
    xyz = lin(rgb) @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])], 1)
def box(z0, z1, a0, a1):
    return im[int(round(sole - z1 * pxh)):int(round(sole - z0 * pxh)), int(round(mid + a0 * pxh)):int(round(mid + a1 * pxh))].reshape(-1, 3)
places = {'face': [box(0.815, 0.905, -0.040, 0.040)], 'arms': [box(0.600, 0.680, -0.132, -0.112), box(0.600, 0.680, 0.112, 0.132)],
          'chest': [box(0.738, 0.752, -0.030, 0.030)], 'forearms': [box(0.555, 0.585, -0.105, -0.075), box(0.555, 0.585, 0.075, 0.105)],
          'block': [box(0.020, 0.065, -0.060, 0.060)]}
print(sys.argv[1])
for name, bs in places.items():
    px = np.concatenate(bs); L = lab(px); C = np.hypot(L[:, 1], L[:, 2]); hue = np.degrees(np.arctan2(L[:, 2], L[:, 1])); Y = lin(px) @ M[1]
    p = lambda a: '%5.1f %5.1f %5.1f' % tuple(np.percentile(a, [10, 50, 90]))
    # chroma and hue of the dark, the middle and the light third (by L*): does the colour hold in the shade and in the light
    o = np.argsort(L[:, 0]); n = len(o) // 3
    thirds = ' | '.join('%s third L* %4.1f C* %4.1f hue %4.1f' % (t, L[i, 0].mean(), C[i].mean(), np.degrees(np.arctan2(L[i, 2].mean(), L[i, 1].mean()))) for t, i in (('dark', o[:n]), ('mid', o[n:2 * n]), ('light', o[2 * n:])))
    print('  %-8s L* 10/50/90: %s | C* %s | hue %s | darker than half the median: by L* %4.1f %%, by luminance %4.1f %%\n           %s' % (
        name, p(L[:, 0]), p(C), p(hue), 100 * (L[:, 0] < 0.5 * np.median(L[:, 0])).mean(), 100 * (Y < 0.5 * np.median(Y)).mean(), thirds))

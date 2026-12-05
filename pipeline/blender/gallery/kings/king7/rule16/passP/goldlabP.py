"""pass P (goldlabP.py, from pass O's goldlab.py; adds: the band at 0.46 to 0.52 H, across -0.012 to +0.012; and for the whole
face (0.815 to 0.905 H, across -0.040 to +0.040) the mean L* of its brightest one percent minus its median L*).
pass O, step 7: the gold's mean lightness and chroma (CIELAB, D65, from sRGB) on face, arms and foot block in a front picture,
by code, no marks. usage: goldlab.py <picture> <soles row> <px per H> <mid column>
Places (shares of H over the soles; across = share of H from the mid column), plain gold only:
  face   0.842 to 0.868 H, across -0.030 to +0.030 (cheeks, nose, upper lip)
  brow   0.893 to 0.905 H, across -0.030 to +0.030 (forehead under the band)
  arms   0.600 to 0.680 H, across 0.112 to 0.132 on both sides (the upper arms' fronts)
  block  0.020 to 0.065 H, across -0.060 to +0.060
Prints mean L*, mean C*, hue angle, and the lightness of the darkest and the lightest tenth (what the gold reflects: the spread)."""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float) / 255.0
sole, pxh, mid = float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])], 1)
def box(z0, z1, a0, a1):
    return im[int(round(sole - z1 * pxh)):int(round(sole - z0 * pxh)), int(round(mid + a0 * pxh)):int(round(mid + a1 * pxh))].reshape(-1, 3)
places = {'face': [box(0.842, 0.868, -0.030, 0.030)], 'brow': [box(0.893, 0.905, -0.030, 0.030)],
          'arms': [box(0.600, 0.680, -0.132, -0.112), box(0.600, 0.680, 0.112, 0.132)], 'block': [box(0.020, 0.065, -0.060, 0.060)],
          'band': [box(0.460, 0.520, -0.012, 0.012)], 'whole': [box(0.815, 0.905, -0.040, 0.040)]}
for name, bs in places.items():
    px = np.concatenate(bs); L = lab(px); C = np.hypot(L[:, 1], L[:, 2])
    srt = np.sort(L[:, 0]); n = max(1, len(srt) // 10)
    print('%-5s mean rgb %3.0f %3.0f %3.0f | L* %5.1f  C* %5.1f  hue %5.1f deg | darkest tenth L* %5.1f, lightest tenth L* %5.1f, spread %5.1f' % (
        name, *(px.mean(0) * 255), L[:, 0].mean(), C.mean(), np.degrees(np.arctan2(L[:, 2].mean(), L[:, 1].mean())), srt[:n].mean(), srt[-n:].mean(), srt[-n:].mean() - srt[:n].mean()) + ' | brightest 1%% L* %5.1f, median L* %5.1f, difference %5.1f' % (srt[-max(1, len(srt) // 100):].mean(), np.median(srt), srt[-max(1, len(srt) // 100):].mean() - np.median(srt)))

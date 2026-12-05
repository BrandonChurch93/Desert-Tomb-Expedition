"""pass R, point 4 (eyeline.py): the darkest row over each eye against the cheek's median, by code, no mark drawn.
For each eye (its middle given as shares of H: height over the soles, and across from the mid column) the mean L* of every pixel row
across the eye's breadth (+-0.011 H) is taken from the eye's middle up to 0.026 H over it (lid, socket, brow); the darkest row is given,
and the cheek's median L* (a box 0.018 to 0.034 H under the eye's middle, same breadth).
usage: eyeline.py <picture> <soles row> <H px> <mid col> <eye height> <eye across left> <eye across right>"""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return 116 * f[..., 1] - 16
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float) / 255.0
s, H, m, ez = float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
L = lab(im); print(sys.argv[1])
for name, ax in (('eye on the picture\'s left', float(sys.argv[6])), ('eye on the picture\'s right', float(sys.argv[7]))):
    c0, c1 = int(round(m + (ax - 0.011) * H)), int(round(m + (ax + 0.011) * H))
    r_eye = int(round(s - ez * H)); r_top = int(round(s - (ez + 0.026) * H))
    rows = L[r_top:r_eye + 1, c0:c1].mean(1); k = int(np.argmin(rows))
    cheek = np.median(L[int(round(s - (ez - 0.018) * H)):int(round(s - (ez - 0.034) * H)), c0:c1])
    eyerow = L[r_eye - 2:r_eye + 3, c0:c1].mean()
    print('  %s: darkest row L* %.1f, %.4f H over the eye\'s middle; cheek median L* %.1f; darkest row minus cheek %.1f; the eye\'s own middle rows L* %.1f | rows from the top down: %s' % (
        name, rows[k], (r_eye - (r_top + k)) / H, cheek, rows[k] - cheek, eyerow, ' '.join('%.0f' % x for x in rows[::2])))

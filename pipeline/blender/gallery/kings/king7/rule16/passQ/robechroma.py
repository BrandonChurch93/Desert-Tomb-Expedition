"""pass Q, point B: the share of the robe's pixels with chroma over 30 (CIELAB), by code, no mark drawn.
Regions, the robe's two fields left and right of the centre band, 0.26 to 0.50 H:
- close film (2720x1530): columns 1250..1325 and 1390..1500, rows 790..1100 (as robelab.py, found by projecting the robe's front through the close camera)
- T-E's frame (front film or the T-E crop): rows of 0.50 H .. 0.26 H over the soles, columns mid -85..-30 and mid +30..+85 (H = 1210 px)
Also given: the field's median L* (darker part by Otsu, red left out), the share of red pixels (hue under 42 deg, chroma over 18, L* over 14) and of blue ones.
usage: robechroma.py close <close film> | te <picture> <soles row> <H px> <mid col>"""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def otsu(x):
    h, e = np.histogram(x, 128); c = (e[:-1] + e[1:]) / 2; w0 = np.cumsum(h); w1 = w0[-1] - w0
    m0 = np.cumsum(h * c) / np.maximum(w0, 1); m1 = (np.sum(h * c) - np.cumsum(h * c)) / np.maximum(w1, 1)
    return c[np.argmax(w0 * w1 * (m0 - m1) ** 2)]
mode, p = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(p).convert('RGB'), float) / 255.0
reg = np.zeros(im.shape[:2], bool)
if mode == 'close':
    reg[790:1100, 1250:1325] = True; reg[790:1100, 1390:1500] = True
else:
    s, H, m = int(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5])
    r0, r1 = int(round(s - 0.50 * H)), int(round(s - 0.26 * H))
    reg[r0:r1, m - 85:m - 30] = True; reg[r0:r1, m + 30:m + 85] = True
L = lab(im); C = np.hypot(L[..., 1], L[..., 2]); hue = np.degrees(np.arctan2(L[..., 2], L[..., 1]))
red = (hue < 42) & (hue > -20) & (C > 18) & (L[..., 0] > 14)
blue = (im[..., 2] > im[..., 0] * 1.15) & (im[..., 2] > im[..., 1] * 1.05) & (L[..., 0] > 8)
l = L[..., 0][reg & ~red]; t = otsu(l); fld = l[l <= t]; rim = l[l > t]
n = reg.sum()
print('%s: robe pixels %d | chroma over 30: %.1f %% | field median L* %.1f, rim mean L* %.1f, rim minus field (means) %.1f | red %.2f %%, blue %.2f %% | robe mean L* %.1f chroma %.1f' % (
    p.split('/')[-1], n, 100.0 * (C[reg] > 30).sum() / n, np.median(fld), rim.mean(), rim.mean() - fld.mean(), 100.0 * (red & reg).sum() / n, 100.0 * (blue & reg).sum() / n, L[..., 0][reg].mean(), C[reg].mean()))

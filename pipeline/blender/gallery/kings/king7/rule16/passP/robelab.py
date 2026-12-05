"""pass P, point 4: the robe at the close film, by code, no mark drawn.
Fields: the robe's front left and right of the centre band, 0.26 to 0.50 H (their place found by projecting points of the robe's front
through the close camera: columns 1250..1325 and 1390..1500, rows 790..1100 of the 2720x1530 close film).
- studs: pixels whose hue is red (CIELAB hue under 42 degrees, chroma over 18, L* over 14).
- rim and field: the other pixels, parted by Otsu's threshold on L*; rim = the lighter part, field = the darker. Mean L* of each, and
  the 90th percentile of the rim against the median of the field.
- studs counted on one row: rows of the picture where the red count peaks; the peak nearest 0.40 H (row 917); connected red spots in a
  strip of +-7 rows round it, over both fields (spots of 5 pixels or more).
usage: robelab.py <close film> [...]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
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
for p in sys.argv[1:]:
    im = np.asarray(Image.open(p).convert('RGB'), float) / 255.0
    L = lab(im); C = np.hypot(L[..., 1], L[..., 2]); hue = np.degrees(np.arctan2(L[..., 2], L[..., 1]))
    red = (hue < 42) & (hue > -20) & (C > 18) & (L[..., 0] > 14)
    reg = np.zeros(red.shape, bool); reg[790:1100, 1250:1325] = True; reg[790:1100, 1390:1500] = True
    rest = reg & ~ndi.binary_dilation(red, iterations=1)
    l = L[..., 0][rest]; t = otsu(l); rim, fld = l[l > t], l[l <= t]
    print(p.split('/')[-1])
    print('  rim  L* mean %.1f (90th percentile %.1f; share of the robe %.0f %%; chroma %.1f) | field L* mean %.1f (median %.1f) | rim minus field: means %.1f; 90th pct of rim minus median of field %.1f' % (
        rim.mean(), np.percentile(rim, 90), 100.0 * len(rim) / len(l), C[rest][l > t].mean(), fld.mean(), np.median(fld), rim.mean() - fld.mean(), np.percentile(rim, 90) - np.median(fld)))
    rr = (red & reg).sum(1).astype(float); rs = ndi.uniform_filter1d(rr, 5)
    pk = [r for r in range(800, 1090) if rs[r] == rs[r - 8:r + 9].max() and rs[r] > 0.3 * rs[790:1100].max()]
    r0 = min(pk, key=lambda r: abs(r - 917)) if pk else 917
    lab_, n = ndi.label((red & reg)[r0 - 7:r0 + 8]); sizes = ndi.sum(np.ones_like(lab_), lab_, range(1, n + 1)) if n else []
    cnt = int(np.sum(np.array(sizes) >= 5))
    sl = L[..., 0][red & reg]
    print('  studs: rows of studs found at %s (pitch %.1f px); on the row at %d (%.3f H): %d studs counted in the two fields; the studs\' L* %.1f, chroma %.1f, hue %.0f' % (
        pk[:6], float(np.median(np.diff(pk))) if len(pk) > 1 else 0, r0, 0.40 + (917 - r0) / 1280.0, cnt, sl.mean() if len(sl) else 0, C[red & reg].mean() if len(sl) else 0, hue[red & reg].mean() if len(sl) else 0))

"""pass M, point 5: the collar ring's lower (outer) rim beside the centre band, in the picture, by code, no marks. In columns
0.030 to 0.045 H off the mid line, going down from 0.775 H, the first row where at least 5 pixels in a row are not gold-coloured
(chroma under the given limit: the enamel's black field) is where the ring ends and the robe's enamel begins. The same rule on
T-E's picture and on our front still. argv: picture, soles row, px per H, mid column, chroma limit"""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float); soles, H, mid, lim = (float(a) for a in sys.argv[2:6])
c = im / 255.0; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]); xyz = c @ M.T / np.array([0.9505, 1.0, 1.089])
f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
a = 500 * (f[..., 0] - f[..., 1]); b = 200 * (f[..., 1] - f[..., 2]); C = np.hypot(a, b)
r0, r1 = int(soles - 0.775 * H), int(soles - 0.68 * H)
for sgn in (-1, 1):
    res = []
    for off in (0.030, 0.035, 0.040, 0.045):
        x = int(round(mid + sgn * off * H)); col = (C[r0:r1, x - 1:x + 2].mean(1) < lim).astype(int)
        run = np.convolve(col, np.ones(5, int), 'valid') == 5; k = np.nonzero(run)[0]
        res.append('%.3f: %.4f' % (off, (soles - (r0 + k[0])) / H) if len(k) else '%.3f: none' % off)
    print(("viewer's left " if sgn < 0 else "viewer's right") + ' of the band, off the mid line: rim at ' + ', '.join(res))

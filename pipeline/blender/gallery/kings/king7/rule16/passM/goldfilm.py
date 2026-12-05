"""pass M, point 4: the bare gold in the front still by code, ours beside the neighbour (king 8) in the same picture. No marks.
In boxes given in the picture's own pixels (2720x1530), the pixels that are gold-coloured (CIELAB chroma over 18, hue 45 to 100
degrees, lightness over 12) are taken; of them the brightest tenth and the darkest tenth by lightness; printed: their mean
lightness, chroma and hue, and the same for all.
usage: goldfilm.py <front still> [name:l,t,r,b[+l,t,r,b...] ...]"""
import sys, numpy as np
from PIL import Image
def lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    L = 116 * f[:, 1] - 16; a = 500 * (f[:, 0] - f[:, 1]); b = 200 * (f[:, 1] - f[:, 2])
    return L, np.hypot(a, b), np.degrees(np.arctan2(b, a)) % 360
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float)
DEF = ['ours_head:1296,300,1424,440', 'ours_upper_arms:1196,520,1262,700+1466,520,1530,700', 'ours_block:1262,1244,1478,1380',
       'ours_all_bare:1296,300,1424,440+1196,520,1262,700+1466,520,1530,700+1262,1244,1478,1380',
       'k8_face:40,190,270,330', 'k8_arms:0,560,390,720', 'k8_feet:0,1270,300,1400', 'k8_all_bare:40,190,270,330+0,560,390,720+0,1270,300,1400']
for a in (sys.argv[2:] or DEF):
    name, r = a.split(':')
    px = []
    for b in r.split('+'):
        l, t, rr, bb = (int(x) for x in b.split(','))
        px.append(im[t:bb, l:rr].reshape(-1, 3))
    px = np.concatenate(px)
    L, C, h = lab(px)
    m = (C > 18) & (h > 45) & (h < 100) & (L > 12)
    L, C, h, p = L[m], C[m], h[m], px[m]
    lo, hi = np.percentile(L, 10), np.percentile(L, 90)
    f = lambda s: 'L %5.1f C %5.1f h %5.1f rgb %3.0f,%3.0f,%3.0f' % (L[s].mean(), C[s].mean(), h[s].mean(), *p[s].mean(0))
    print('%-16s gold px %6d (%.2f of the boxes) | brightest tenth %s | darkest tenth %s | all %s' % (name, m.sum(), m.mean(), f(L >= hi), f(L <= lo), f(L > -1)))

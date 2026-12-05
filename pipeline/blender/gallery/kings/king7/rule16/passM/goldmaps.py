"""pass M, point 4: the gold in the maps themselves, ours beside the neighbours' (read only): medians and tenths of the albedo,
the roughness, the metalness and the baked shade (ORM: R = occlusion, G = roughness, B = metalness) on the texels that are metal."""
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
for k in sys.argv[1:]:
    d = 'public/assets/gallery/kings/%s/' % k
    al = np.asarray(Image.open(d + k + '_albedo.png').convert('RGB'), float)
    orm = np.asarray(Image.open(d + k + '_orm.png').convert('RGB').resize(al.shape[1::-1]), float)
    a = al.reshape(-1, 3); o = orm.reshape(-1, 3)
    L, C, h = lab(a)
    m = (o[:, 2] > 200) & (C > 25) & (h > 55) & (h < 100)  # metal, and yellow: the bare gold
    print(k, 'texels', len(a), 'metal and yellow share %.3f' % m.mean())
    print('   albedo median rgb', np.median(a[m], 0).round(0), ' L %.1f C %.1f h %.1f' % (np.median(L[m]), np.median(C[m]), np.median(h[m])),
          ' L tenths %.1f / %.1f' % (np.percentile(L[m], 10), np.percentile(L[m], 90)), ' C tenths %.1f / %.1f' % (np.percentile(C[m], 10), np.percentile(C[m], 90)))
    print('   roughness median %.3f tenths %.3f / %.3f; occlusion median %.3f tenths %.3f / %.3f' % tuple(x / 255 for x in (
        np.median(o[m, 1]), np.percentile(o[m, 1], 10), np.percentile(o[m, 1], 90), np.median(o[m, 0]), np.percentile(o[m, 0], 10), np.percentile(o[m, 0], 90))))

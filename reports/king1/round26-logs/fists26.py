"""fists26.py <name=still> ...: round 26, the fists in clay and in gold by numbers (hands camera; nothing is drawn on a picture).
The box is laid by code: the skin's own points that stand furthest forward between the forearms (x over -3.42 m, height -0.86..-0.58 m) seen through the still's own camera.
Per state: L* 5th / 50th / 95th percentile, highlight ratio (99th over 50th percentile of linear light), edge (mean L* step per pixel), hard% (pixels over 6 L* per pixel)."""
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, '.'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import glbio
from k1lib import weld, components
from cause25 import lstar, S
j, pr = glbio.load('/home/user/workspace/dte/public/assets/gallery/bay1/king_left1.glb'); d = pr[0]; P, I = d['POSITION'].astype(float), d['I']
_, wid = weld(P); lab = components(wid[I], int(wid.max()) + 1)[wid]; a = np.abs(P[:, 2] + 75.4)
nose = int(np.argmax(np.where((a < 0.01) & (P[:, 1] > -0.06) & (P[:, 1] < -0.02), P[:, 0], -99))); skin = lab == lab[nose]
m = skin & (P[:, 0] > -3.42) & (P[:, 1] > -0.86) & (P[:, 1] < -0.58)
states = [s.split('=') for s in sys.argv[1:]]
cam = json.load(open(S + states[0][1] + '.json'))['camera']; p = cam['pos']; f = 765 / np.tan(np.radians(cam['vfovDeg'] / 2))
dd = p[0] - P[m, 0]; rows = 765 - (P[m, 1] - p[1]) / dd * f; cols = 1360 - (P[m, 2] - p[2]) / dd * f
r0, r1, c0, c1 = [int(round(v)) for v in (np.percentile(rows, 2), np.percentile(rows, 98), np.percentile(cols, 2), np.percentile(cols, 98))]
r0, r1, c0, c1 = max(r0, 0), min(r1, 1530), max(c0, 0), min(c1, 2720)
print('fists box by code: %d points, world y %.3f..%.3f z %.3f..%.3f; rows %d..%d cols %d..%d; %.2f mm to the pixel' % (m.sum(), P[m, 1].min(), P[m, 1].max(), P[m, 2].min() + 75.4, P[m, 2].max() + 75.4, r0, r1, c0, c1, np.median(dd) / f * 1000))
res = {}
for n, s in states:
    L = lstar(s); e = np.hypot(ndimage.sobel(L, 0) / 8, ndimage.sobel(L, 1) / 8)[r0:r1, c0:c1]; l = L[r0:r1, c0:c1]
    Y = np.where(l > 8, ((l + 16) / 116) ** 3, l / 903.3)
    res[n] = dict(L5=round(float(np.percentile(l, 5)), 1), L50=round(float(np.percentile(l, 50)), 1), L95=round(float(np.percentile(l, 95)), 1), highlight=round(float(np.percentile(Y, 99) / np.percentile(Y, 50)), 2), edge=round(float(e.mean()), 2), hard=round(float((e > 6).mean() * 100), 2))
    print('  %-8s L* %5.1f / %5.1f / %5.1f  highlight %.2f  edge %.2f  hard%% %.2f' % (n, res[n]['L5'], res[n]['L50'], res[n]['L95'], res[n]['highlight'], res[n]['edge'], res[n]['hard']))
json.dump({'box rows cols': [r0, r1, c0, c1], 'states': res}, open('r24/fists26.json', 'w'), indent=1)

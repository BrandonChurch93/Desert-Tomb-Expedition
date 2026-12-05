"""pass N: T-E's outline rows read again from its picture by code, no marks (te_k7.png: soles row 1350, 1210 px = H, mid column
367). The ground behind the figure is an even grey; a pixel belongs to the figure when its colour lies farther from the row's
own ground (median of the row's first and last 40 pixels) than a limit. Outline = first and last such pixel with at least 3 in a row."""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open('/home/user/workspace/dte/out/work/king7_goon/te_k7.png').convert('RGB'), float)
lim = float(sys.argv[1]) if len(sys.argv) > 1 else 24.0
for r in [float(a) for a in sys.argv[2:]]:
    y = int(round(1350 - r * 1210)); row = im[y - 1:y + 2].mean(0)
    bg = np.median(np.concatenate([row[:40], row[-40:]]), 0); d = np.abs(row - bg).sum(1) > lim
    run = d[:-2] & d[1:-1] & d[2:]; k = np.nonzero(run)[0]
    print('%.3f  left %+.4f right %+.4f width %.4f   ground rgb %s' % (r, (k[0] - 367) / 1210, (k[-1] + 2 - 367) / 1210, (k[-1] + 2 - k[0]) / 1210, bg.round()))

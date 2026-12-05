# pass I: breadth of the blade standing free over the shoulder, by level rows, as shares of the height (clay at T-E's level frame)
import sys, numpy as np
from PIL import Image
for n in sys.argv[1:]:
    im = np.asarray(Image.open(n).convert('RGB')).astype(float)
    bg = im[5:40, 5:40].reshape(-1, 3).mean(0)
    d = np.abs(im - bg).sum(2) > 30
    rows = np.nonzero(d.any(1))[0]; top, bot = rows[0], rows[-1]; H = bot - top
    cols = np.nonzero(d.any(0))[0]; mid = (cols[0] + cols[-1]) / 2
    out = []
    for f in (0.81, 0.80, 0.79, 0.78, 0.77, 0.76, 0.75):
        row = int(round(bot - f * H)); r = []; s = None
        for x, v in enumerate(d[row]):
            if v and s is None: s = x
            if not v and s is not None:
                if x - s > 3: r.append((round(float(s - mid) / H, 3), round(float(x - s) / H, 3)))
                s = None
        out.append((f, r))
    print(n, 'H px', H)
    for f, r in out: print('  ', f, r)

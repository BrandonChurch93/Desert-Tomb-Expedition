"""pass N: the outline's breadth in a grey clay still (dark ground), row by row as a share of the figure's height in the picture.
usage: clayrows.py <clay.png> <rows...>   (no marks are drawn; numbers only)"""
import sys
import numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('L')).astype(float)
m = im > 60
rows_any = np.where(m.any(axis=1))[0]
top, bot = rows_any[0], rows_any[-1]
Hpx = bot - top + 1
cols = np.where(m.any(axis=0))[0]
print('top', top, 'soles', bot, 'H px', Hpx)
for r in sys.argv[2:]:
    y = int(round(bot - float(r) * Hpx))
    xs = np.where(m[y])[0]
    print(r, 'width %.4f' % ((xs[-1] - xs[0] + 1) / Hpx), 'left', xs[0], 'right', xs[-1])

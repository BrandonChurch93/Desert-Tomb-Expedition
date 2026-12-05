"""pass O, step 4: the centre band's width over the robe's width at mid height, read from a front picture by code, no marks.
usage: bandrow.py <picture> <soles row> <px per H> <mid column> <rows of H ...>
At each row the robe's outline is found as in terows.py (colour off the row's own ground). The band is the run of gold pixels
that holds the picture's mid column: from the mid column outward, as long as the pixel is gold (red over blue by more than 45 and
lightness over 70 of 255), allowing gaps of up to 4 pixels; rows where the start pixel is not gold are left out of the median. Prints the band's width, the robe's width and their ratio."""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float)
sole, pxh, mid = float(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4])
off = int(round(0.004 * pxh))  # the walk starts a little off the mid column (a scratch may lie on it)
out = []
for r in [float(a) for a in sys.argv[5:]]:
    y = int(round(sole - r * pxh)); row = im[y - 1:y + 2].mean(0)
    bg = np.median(np.concatenate([row[:40], row[-40:]]), 0); d = np.abs(row - bg).sum(1) > 24
    d[:int(mid - 0.22 * pxh)] = False; d[int(mid + 0.22 * pxh):] = False  # the figure only (a neighbour's edge may stand in the picture)
    run = d[:-2] & d[1:-1] & d[2:]; k = np.nonzero(run)[0]; robe = (k[-1] + 2 - k[0]) / pxh
    gold = ((row[:, 0] - row[:, 2]) > 45) & (row.mean(1) > 70)
    def walk(step):
        x, gap = mid + off, 0
        last = mid + off
        while 0 < x < len(gold) - 1 and gap <= 4:
            x += step
            if gold[x]: last, gap = x, 0
            else: gap += 1
        return last
    a, b = walk(-1), walk(1); band = (b - a + 1) / pxh
    if gold[mid + off]: out.append(band / robe)
    print('%.3f H: band %.4f H (%+.4f to %+.4f), robe %.4f H, band over robe %.3f' % (r, band, (a - mid) / pxh, (b - mid) / pxh, robe, band / robe))
print('median band over robe %.3f' % float(np.median(out)))

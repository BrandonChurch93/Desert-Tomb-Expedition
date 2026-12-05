"""pass R, point 6 (lookwhere.py): where on the look film do the pixels outside King 7's box change (by more than 2/255), and what lies there?
The changed pixels are gathered into connected patches (after a 9 px closing); for each of the largest patches: its box in shares of the frame,
its pixel count, the mean colour of the picture there (gold-coloured or not), and whether the change is lighter or darker. No mark drawn.
usage: lookwhere.py <before> <after>"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); b = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
Hh, W = a.shape[:2]; d = np.abs(a - b).max(-1); out = np.ones((Hh, W), bool); out[0:1232, 2121:] = False
ch = (d > 2) & out
lab, n = ndi.label(ndi.binary_closing(ch, np.ones((9, 9))) | ch)
sizes = ndi.sum(ch, lab, range(1, n + 1)); order = np.argsort(-sizes)
gold_all = (a[..., 0] > a[..., 1]) & (a[..., 1] > a[..., 2]) & (a[..., 0] - a[..., 2] > 50)
print(f'changed by more than 2/255 outside the box: {int(ch.sum())} pixels in {n} patches; on gold-coloured pixels (r>g>b, r-b>50): {int((ch & gold_all).sum())}; on blue-dominant: {int((ch & (a[..., 2] > a[..., 0])).sum())}; other: {int((ch & ~gold_all & ~(a[..., 2] > a[..., 0])).sum())}')
print(f'by signed change of the mean of the three channels: lighter {int((ch & ((b - a).mean(-1) > 0)).sum())}, darker {int((ch & ((b - a).mean(-1) < 0)).sum())}')
for k in order[:12]:
    m = (lab == k + 1) & ch; ys, xs = np.nonzero(m)
    print('  patch of %5d px: columns %.3f to %.3f, rows %.3f to %.3f of the frame; picture there rgb %3.0f %3.0f %3.0f; mean change %+.1f/255, largest %d' % (
        m.sum(), xs.min() / W, xs.max() / W, ys.min() / Hh, ys.max() / Hh, *a[m].mean(0), (b[m] - a[m]).mean(), d[m].max()))

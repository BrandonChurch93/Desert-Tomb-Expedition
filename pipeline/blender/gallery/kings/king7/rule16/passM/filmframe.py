"""pass M: where our figure stands in the front still, by code, no marks: gold-coloured pixels (as in goldfilm.py) between the two
pillars (columns 1150 to 1570); the top row and the lowest row of gold in a band about the mid line give the figure's height in px
(top = 1.005 H by the mesh), the block's lowest rows give the mid column. Prints: top row, soles row, px per H, mid column.
With rows given as shares of H it also prints the outline's breadth there (first to last gold or dark pixel that is not wall: only
where the figure is gold at both edges this is his breadth)."""
import sys, numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'), float)
def lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.9505, 1.0, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    L = 116 * f[..., 1] - 16; a = 500 * (f[..., 0] - f[..., 1]); b = 200 * (f[..., 1] - f[..., 2])
    return L, np.hypot(a, b), np.degrees(np.arctan2(b, a)) % 360
x0, x1 = 1150, 1570
L, C, h = lab(im[:, x0:x1])
g = (C > 30) & (h > 50) & (h < 100) & (L > 35)
rows = np.nonzero(g[:, 150:270].sum(1) > 6)[0]
top = rows[0]
gb = (C > 42) & (L > 35) & (h > 50) & (h < 100)  # the block's gold is deeper than the plinth's stone (chroma under 40)
blk = np.nonzero(gb[:, 150:270].mean(1) > 0.6)[0]; soles = blk[-1]
H = (soles - top) / 1.005
cols = np.nonzero(gb[soles - int(0.05 * H):soles - int(0.02 * H)].any(0))[0]; mid = x0 + (cols[0] + cols[-1]) / 2
print('top row %d soles row %d px per H %.1f mid column %.1f' % (top, soles, H, mid))
for a in sys.argv[2:]:
    z = float(a); r = int(round(soles - z * H))
    xs = np.nonzero(gb[r - 1:r + 2].any(0))[0]
    print('  %.3f H row %d: gold from %d to %d: %.4f H' % (z, r, x0 + xs[0], x0 + xs[-1], (xs[-1] - xs[0]) / H))

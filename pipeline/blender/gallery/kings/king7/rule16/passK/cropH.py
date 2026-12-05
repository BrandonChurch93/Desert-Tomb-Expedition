# pass K: crop a clay still at T-E's level frame to a window given in shares of H (lateral from the mid line, heights over the soles)
import sys, numpy as np
from PIL import Image
src, out, l, r, z0, z1 = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:7])
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(float)
bg = a[5:40, 5:40].reshape(-1, 3).mean(0); d = np.abs(a - bg).sum(2) > 30
rows = np.nonzero(d.any(1))[0]; top, bot = rows[0], rows[-1]; H = (bot - top) / (float(sys.argv[7]) if len(sys.argv) > 7 else 1.0)
feet = d[bot - int(0.03 * H):bot]; cols = np.nonzero(feet.any(0))[0]; mid = (cols[0] + cols[-1]) / 2
box = (int(mid + l * H), int(bot - z1 * H), int(mid + r * H), int(bot - z0 * H))
im.crop(box).save(out); print(out, 'H px', round(H, 1), 'mid', mid, box)

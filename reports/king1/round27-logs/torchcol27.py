"""torchcol27.py <prefix> ...: the torch pass, frames 2, 8 (torch level with the king) and 14: L* down the picture's middle column (mean of 21 columns), rows about the middle.
The camera looks at the mouth, so the middle row is the mouth; about 0.73 mm of height a row. Numbers only; nothing is drawn."""
import sys
import numpy as np
from PIL import Image
def L(n):
    a = np.asarray(Image.open('../stills/' + n + '.png').convert('RGB')).astype(float) / 255
    a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4); Y = a @ np.array([0.2126, 0.7152, 0.0722])
    return np.where(Y > 0.008856, 116 * np.cbrt(Y) - 16, 903.3 * Y)
for f in (2, 8, 14):
    print('frame', f, 'rows from the middle -24..+30 (every second row)')
    for p in sys.argv[1:]:
        im = L('%s_%02d' % (p, f)); H, W = im.shape
        col = im[H // 2 - 24:H // 2 + 32, W // 2 - 10:W // 2 + 11].mean(1); d = np.abs(np.diff(col)); lo = col[18:26].argmin() + 18
        up = next((i - lo for i in range(lo, len(col)) if col[i] >= 72), None)
        print('%-12s' % p, ' '.join('%2.0f' % v for v in col[::2]), '| largest row-to-row step %.1f at row %+d; upper rim %.1f; parting %.1f at row %+d; rows from the parting back to 72 L*: %s' % (d.max(), d.argmax() - 24, col[10:18].max(), col[lo], lo - 24, up))

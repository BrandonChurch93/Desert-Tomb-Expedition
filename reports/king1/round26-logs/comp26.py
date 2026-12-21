"""comp26.py <out.png> strips <centre column> <still> x N | stack <top row> <still> x 2: one unmarked 2720x1530 picture of native crops (no scaling, no marks).
strips: N equal columns (2720 / N wide each) of the named stills about the same centre column (or its own: name@column), full height. stack: two bands of 765 rows (from the given top row), full width, one over the other."""
import sys
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'
out, kind, v = sys.argv[1], sys.argv[2], int(sys.argv[3]); names = sys.argv[4:]; c = Image.new('RGB', (2720, 1530))
for i, n in enumerate(names):
    n, _, cc = n.partition('@'); cx = int(cc) if cc else v
    im = Image.open(S + n + '.png').convert('RGB'); assert im.size == (2720, 1530), im.size
    if kind == 'strips': w = 2720 // len(names); c.paste(im.crop((cx - w // 2, 0, cx - w // 2 + w, 1530)), (w * i, 0))
    else: c.paste(im.crop((0, v, 2720, v + 765)), (0, 765 * i))
c.save(out); print(out, c.size)

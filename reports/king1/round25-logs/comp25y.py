"""comp25y.py <out.png> <centre column> <still name> x4: one unmarked 2720x1530 picture of four native strips (no scaling, no marks), each 680 columns of the named still about the same centre column, full height."""
import sys
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'
out, cx = sys.argv[1], int(sys.argv[2]); c = Image.new('RGB', (2720, 1530))
for i, n in enumerate(sys.argv[3:7]):
    im = Image.open(S + n + '.png').convert('RGB'); assert im.size == (2720, 1530), im.size
    c.paste(im.crop((cx - 340, 0, cx + 340, 1530)), (680 * i, 0))
c.save(out); print(out, c.size)

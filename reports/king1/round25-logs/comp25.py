"""comp25.py <out.png> <view> <tag before> <tag after> [centre column, default 1360]: one unmarked 2720x1530 picture of four native strips
(no scaling, no marks), each 680 columns of the still about the same centre column, full height: clay before | clay after | gold before | gold after."""
import sys
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'
out, view, ta, tb = sys.argv[1:5]; cx = int(sys.argv[5]) if len(sys.argv) > 5 else 1360
c = Image.new('RGB', (2720, 1530))
for i, n in enumerate(('k1_%s_clay_%s' % (ta, view), 'k1_%s_clay_%s' % (tb, view), 'k1_%s_%s' % (ta, view), 'k1_%s_%s' % (tb, view))):
    im = Image.open(S + n + '.png').convert('RGB'); assert im.size == (2720, 1530), im.size
    c.paste(im.crop((cx - 340, 0, cx + 340, 1530)), (680 * i, 0))
c.save(out); print(out, c.size)

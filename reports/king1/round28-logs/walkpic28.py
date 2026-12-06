"""walkpic28.py <out.png> <frames a,b,..> <cell w> <cell h> <dx> <dy> <prefix> ...: the walk side by side, unmarked. One row a state (in the order given), one column a frame;
each cell is a native cut of that frame about the frame's middle moved by dx, dy (the camera looks at the king's chest, so the chest is at the middle). No scaling, no marks."""
import sys
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'
out, fr, w, h, dx, dy, names = sys.argv[1], [int(x) for x in sys.argv[2].split(',')], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), sys.argv[7:]
c = Image.new('RGB', (w * len(fr), h * len(names)))
for j, n in enumerate(names):
    for i, f in enumerate(fr):
        im = Image.open(S + '%s_%02d.png' % (n, f)).convert('RGB'); W, H = im.size
        x0, y0 = W // 2 + dx - w // 2, H // 2 + dy - h // 2
        c.paste(im.crop((x0, y0, x0 + w, y0 + h)), (w * i, h * j))
c.save(out); print(out, c.size)

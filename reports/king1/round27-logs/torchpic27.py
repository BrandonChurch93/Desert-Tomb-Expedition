"""torchpic27.py <out.png> <frames a,b,c,...> <prefix> ...: the torch pass side by side, unmarked. One row a state (in the order given), one column a frame;
each cell is the native middle of that frame (the camera looks at the mouth, so the mouth is at the middle), no scaling, no marks."""
import sys
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'
out, fr, names = sys.argv[1], [int(x) for x in sys.argv[2].split(',')], sys.argv[3:]
w, h = 2720 // len(fr), 1530 // len(names) if len(names) > 2 else 765
c = Image.new('RGB', (w * len(fr), h * len(names)))
for j, n in enumerate(names):
    for i, f in enumerate(fr):
        im = Image.open(S + '%s_%02d.png' % (n, f)).convert('RGB'); W, H = im.size
        c.paste(im.crop((W // 2 - w // 2, H // 2 - h // 2, W // 2 - w // 2 + w, H // 2 - h // 2 + h)), (w * i, h * j))
c.save(out); print(out, c.size)

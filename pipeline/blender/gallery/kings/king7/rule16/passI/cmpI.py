"""Side by side, unmarked: T-E's crop (unless the first argument after the out file is 'note') and the given pictures, each scaled to one height.
usage: cmpI.py <out.png> <height> <picture> ...   (a picture may be given as path:left,top,right,bottom to crop it first)"""
import sys
from PIL import Image
out, h, pics = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = []
for p in pics:
    box = None
    if ':' in p:
        p, b = p.split(':'); box = tuple(int(x) for x in b.split(','))
    im = Image.open(p).convert('RGB')
    if box: im = im.crop(box)
    ims.append(im.resize((round(im.width * h / im.height), h), Image.LANCZOS))
W = sum(i.width for i in ims)
c = Image.new('RGB', (W, h), (18, 18, 20)); x = 0
for i in ims:
    c.paste(i, (x, 0)); x += i.width
c.save(out); print(out, c.size)

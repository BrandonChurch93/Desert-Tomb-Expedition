"""comp28.py <out.png> <cell width> <cell height> <picture[@centre column[,top row]]> ...: one unmarked picture of native crops side by side (no scaling, no marks, no gaps).
A picture is a still's name (out/work/stills) or a path. Each cell is cut about its own centre column (default the picture's middle) from its top row (default: middle band)."""
import sys, os
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'
out, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); names = sys.argv[4:]; c = Image.new('RGB', (w * len(names), h))
for i, n in enumerate(names):
    n, _, cc = n.partition('@'); im = Image.open(n if os.path.exists(n) else S + n + '.png').convert('RGB'); W, H = im.size
    cx, _, top = cc.partition(','); cx = int(cx) if cx else W // 2; top = int(top) if top else (H - h) // 2
    x0 = cx - w // 2
    c.paste(im.crop((x0, top, x0 + w, top + h)), (w * i, 0))
c.save(out); print(out, c.size, os.path.getsize(out))

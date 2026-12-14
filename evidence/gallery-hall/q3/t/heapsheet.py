# heapsheet.py <before_dir> <after_dir> <out.jpg>: unmarked crops round the sand heap, before (left) and after (right), three views; ref crop on top-left? no: ref saved apart
import sys
from PIL import Image
b, a, out = sys.argv[1:4]
crops = {'gallery-s08-rough': (440, 330, 840, 555), 'gallery-back-rough': (400, 380, 880, 650), 'gallery-fwd-rough': (400, 400, 880, 670)}
W, H = 640, 360
sheet = Image.new('RGB', (W * 2, H * 3))
for r, (n, box) in enumerate(crops.items()):
    for c, d in enumerate([b, a]):
        im = Image.open(f'{d}/{n}.png').convert('RGB').crop(box).resize((W, H), Image.LANCZOS)
        sheet.paste(im, (c * W, r * H))
sheet.save(out, quality=90)

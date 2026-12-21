"""comp30.py <out.png> <cell width> <columns> <still> ...: whole stills (nothing cut off, nothing drawn on them), each scaled to the cell width, set side by side in rows, a plain dark gap between."""
import sys
from PIL import Image
out, cw, cols = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ims = [Image.open(f).convert('RGB') for f in sys.argv[4:]]
ims = [im if im.width == cw else im.resize((cw, round(im.height * cw / im.width)), Image.LANCZOS) for im in ims]; ch = max(im.height for im in ims); g = 12; rows = (len(ims) + cols - 1) // cols
C = Image.new('RGB', (cols * cw + (cols - 1) * g, rows * ch + (rows - 1) * g), (16, 16, 16))
for i, im in enumerate(ims): C.paste(im, ((i % cols) * (cw + g), (i // cols) * (ch + g)))
C.save(out); print(out, C.size)

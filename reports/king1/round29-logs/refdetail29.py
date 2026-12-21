"""refdetail29.py <out.png> <front still> ...: the fists of the approved T-D beside the same part of each front still, unmarked.
First cell: T-D's own pixels about King 1's fists (cut 296 x 216 about column 440, row 596), enlarged 1.2 times (lanczos) so the fists stand about as large as in the stills.
Other cells: native cuts (356 x 258 about column 1365, row 620) of the front stills in the order given. No marks, no lines."""
import sys
from PIL import Image
TD = '/home/user/.perplexity/attachments/6dad0c7312784143a4db43758848cf21/T-D.png'
out, ins = sys.argv[1], sys.argv[2:]; w, h = 356, 258
t = Image.open(TD).convert('RGB').crop((440 - 148, 596 - 108, 440 + 148, 596 + 108)).resize((w, h), Image.LANCZOS)
c = Image.new('RGB', (w * (len(ins) + 1), h)); c.paste(t, (0, 0))
for i, p in enumerate(ins): c.paste(Image.open(p).convert('RGB').crop((1365 - w // 2, 620 - h // 2, 1365 + w // 2, 620 + h // 2)), (w * (i + 1), 0))
c.save(out); print(out, c.size)

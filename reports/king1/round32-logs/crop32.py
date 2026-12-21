"""crop32.py <out.png> <cam eye|front> <scale> <png> ...: my own diagnosis only (not proof, not sent): the window about both fists of each still, enlarged, side by side, unmarked."""
import sys, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
import fistlum29, diff32cam
out, cam, sc = sys.argv[1], sys.argv[2], int(sys.argv[3]); ims = []
for p in sys.argv[4:]:
    im = Image.open(p).convert('RGB'); W, H = im.size
    if not ims:
        M = fistlum29.labels('shape31/WH3e/king_left1.glb', cam, W, H); m = (M == 1) | (M == 2) if not isinstance(M, dict) else (M[1] | M[2]); ys, xs = np.nonzero(m); pad = int(0.6 * max(np.ptp(xs), np.ptp(ys)))
        box = (max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad, W), min(ys.max() + pad, H))
    c = im.crop(box); ims.append(c.resize((c.size[0] * sc, c.size[1] * sc), Image.LANCZOS))
C = Image.new('RGB', (sum(i.size[0] for i in ims) + 8 * (len(ims) - 1), ims[0].size[1]), 0); x = 0
for i in ims: C.paste(i, (x, 0)); x += i.size[0] + 8
C.save(out); print(out, C.size, box)

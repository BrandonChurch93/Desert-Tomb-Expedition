"""crop33.py <out> <px,py,pz> <lx,ly,lz> <fov> <scale> <pad> <png> ...: my own enlargements about the two fists for DIAGNOSIS only (never proof, never sent): the same box cut from each still, set side by side, unmarked."""
import sys, numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
out, eye, tgt, fov, sc, pad = sys.argv[1], np.array(eval('[' + sys.argv[2] + ']'), float), np.array(eval('[' + sys.argv[3] + ']'), float), float(sys.argv[4]), int(sys.argv[5]), float(sys.argv[6]); ims = []
C = np.array([[-3.33, -0.70, -75.52], [-3.55, -0.70, -75.25]])   # about the middles of the far and the near fist (from the model)
for p in sys.argv[7:]:
    im = Image.open(p).convert('RGB'); W, H = im.size; fw = tgt - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (H / 2) / np.tan(np.radians(fov) / 2)
    Q = C - eye; z = Q @ fw; sx, sy = W / 2 + f * (Q @ rt) / z, H / 2 - f * (Q @ up) / z; r = pad * f / z.mean()
    box = (int(max(sx.min() - r, 0)), int(max(sy.min() - r, 0)), int(min(sx.max() + r, W)), int(min(sy.max() + r, H))); c = im.crop(box); ims.append(c.resize((c.size[0] * sc, c.size[1] * sc), Image.LANCZOS))
G = Image.new('RGB', (sum(i.size[0] for i in ims) + 8 * (len(ims) - 1), ims[0].size[1]), 0); x = 0
for i in ims: G.paste(i, (x, 0)); x += i.size[0] + 8
G.save(out); print(out, G.size, box)

"""clay29.py <out.png> <glb> ...: my own look only (kept under view/, never sent): both fists of each glb as flat-shaded clay, close, from straight ahead,
from the walk's side and from above. No marks."""
import sys, numpy as np
from PIL import Image
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
src = open('/home/user/workspace/dte/out/work/king1/clayprev28.py').read().split("out = sys.argv[1]")[0]
exec(src)
out = sys.argv[1]; gl = sys.argv[2:]; S = 640; c = Image.new('RGB', (S * len(gl), S * 3))
tgt = np.array([-3.36, -0.62, -75.4])
for i, g in enumerate(gl):
    j, prims = load_glb(g)
    c.paste(view(prims, np.array([1.5, -0.62, -75.4]), tgt, S, 0.33), (S * i, 0))
    c.paste(view(prims, np.array([0.0, -2.014, -72.0]), tgt, S, 0.33), (S * i, S))
    c.paste(view(prims, np.array([-1.0, 1.2, -73.8]), tgt, S, 0.33), (S * i, 2 * S))
c.save(out); print(out, c.size)

"""cells33.py <composite> <cols> <still> ...: checks by code that each cell of a comp30.py composite equals its still pixel for pixel (native size, nothing drawn); appends to r33_cells.log."""
import sys, hashlib, numpy as np
from PIL import Image
c = np.asarray(Image.open(sys.argv[1]).convert('RGB')); cols = int(sys.argv[2]); g = 12; ok = []
for i, f in enumerate(sys.argv[3:]):
    s = np.asarray(Image.open(f).convert('RGB')); h, w = s.shape[:2]; x, y = (i % cols) * (w + g), (i // cols) * (h + g); ok.append(bool((c[y:y + h, x:x + w] == s).all()))
l = '%s %dx%d sha256 %s cells equal to stills: %s (%s)' % (sys.argv[1].split('/')[-1], c.shape[1], c.shape[0], hashlib.sha256(open(sys.argv[1], 'rb').read()).hexdigest(), all(ok), ', '.join(f.split('/')[-1] for f in sys.argv[3:]))
open('/home/user/workspace/dte/out/work/king1/r33_cells.log', 'a').write(l + '\n'); print(l[:200])

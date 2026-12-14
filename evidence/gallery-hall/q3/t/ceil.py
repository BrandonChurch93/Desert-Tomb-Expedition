# ceil.py <img>...: median and 95th percentile R/G/B of the ceiling strip (x 0.44-0.56 of the width) at bands of the height. No picture is drawn on.
import sys, numpy as np
from PIL import Image
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert('RGB')).astype(float); h, w = a.shape[:2]
    out = []
    for y in (0.02, 0.08, 0.14, 0.20, 0.23, 0.26, 0.29):
        b = a[int(y*h):int((y+0.03)*h), int(0.44*w):int(0.56*w)].reshape(-1, 3)
        m = np.median(b, axis=0); p = np.percentile(b, 95, axis=0)
        out.append(f"y{y:.2f} {m[0]:.0f}/{m[1]:.0f}/{m[2]:.0f} (p95 {p[0]:.0f}/{p[1]:.0f}/{p[2]:.0f})")
    print(f.split('/')[-1], '|', ' | '.join(out))

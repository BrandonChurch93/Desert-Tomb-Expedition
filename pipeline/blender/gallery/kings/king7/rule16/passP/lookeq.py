"""pass P, the ruling: at the look view, is every pixel outside King 7's own box equal before and after?
King 7's own box: the hall's own box for his slot (stagingClipBox of right_1 in the loader: x 3.05..4.45, y -2.85..0.9, z -76.1..-74.7),
its eight corners projected by code through the look camera (eye (0.000,-2.014,-71.277) to (0.000,-0.918,-81.217), vertical field
61.84 degrees, 2720x1530); the box on the picture = the bounding rectangle of the eight points, plus PAD pixels (argument, default 0).
No mark is drawn; nothing is saved but numbers. usage: lookeq.py <before.png> <after.png> [pad]"""
import sys, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); b = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
pad = int(sys.argv[3]) if len(sys.argv) > 3 else 0
eye, tgt, fov, W, Hh = np.array([0.0, -2.014, -71.277]), np.array([0.0, -0.918, -81.217]), 61.84, 2720, 1530
fw = tgt - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1.0, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
fo = (Hh / 2) / np.tan(np.radians(fov) / 2)
pts = []
for x in (3.05, 4.45):
    for y in (-2.85, 0.9):
        for z in (-76.1, -74.7):
            d = np.array([x, y, z]) - eye; pts.append((W / 2 + fo * (d @ rt) / (d @ fw), Hh / 2 - fo * (d @ up) / (d @ fw)))
pts = np.array(pts)
x0, x1 = int(np.floor(pts[:, 0].min())) - pad, int(np.ceil(pts[:, 0].max())) + pad
y0, y1 = int(np.floor(pts[:, 1].min())) - pad, int(np.ceil(pts[:, 1].max())) + pad
x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(Hh, y1)
print('King 7 box on the look picture: columns %d to %d, rows %d to %d (pad %d)' % (x0, x1, y0, y1, pad))
d = np.abs(a - b).max(2); out = np.ones(d.shape, bool); out[y0:y1, x0:x1] = False
n = int(out.sum()); ch = d[out] > 0
print('outside the box: %d pixels; changed: %d = %.4f %%; by more than 2/255: %d = %.4f %%; by more than 8/255: %d; largest change %d/255; mean change %.4f/255' % (
    n, ch.sum(), 100.0 * ch.sum() / n, (d[out] > 2).sum(), 100.0 * (d[out] > 2).sum() / n, (d[out] > 8).sum(), d[out].max(), d[out].mean()))
ins = d[y0:y1, x0:x1]
print('inside the box: changed %.2f %% of its pixels; mean change %.2f/255' % (100.0 * (ins > 0).mean(), ins.mean()))
if ch.any():
    ys, xs = np.nonzero(out & (d > 2))
    if len(xs):
        print('changed by more than 2/255 outside: columns %d to %d, rows %d to %d; by thirds of the breadth: %s' % (xs.min(), xs.max(), ys.min(), ys.max(), [int(((xs >= W * k // 3) & (xs < W * (k + 1) // 3)).sum()) for k in range(3)]))
        # how far from the box do they lie?
        dx = np.maximum(0, np.maximum(x0 - xs, xs - (x1 - 1))); dy = np.maximum(0, np.maximum(y0 - ys, ys - (y1 - 1))); dist = np.hypot(dx, dy)
        print('their distance from the box: median %.0f px, 95 %% within %.0f px, farthest %.0f px' % (np.median(dist), np.percentile(dist, 95), dist.max()))

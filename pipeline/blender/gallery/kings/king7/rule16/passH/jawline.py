"""Outline of the lower face and neck, row by row (half widths left and right of the figure's mid column), T-E's crop and clay stills (a) in the same
frame (730x1530; soles row 1350, 1210 px a H). By code, no marks. usage: jawline.py <clay a> ..."""
import sys, numpy as np
from PIL import Image
def fgmask(path, clay):
    im = np.asarray(Image.open(path).convert("RGB")).astype(float)
    if clay: return im.mean(-1) > 60
    mx, mn = im.max(-1), im.min(-1); lum = im.mean(-1)
    g = np.median(im[200:400, 60:160].reshape(-1, 3), 0)  # the ground beside the head
    return (mx - mn > 28) | (np.abs(lum - g.mean()) > 30)
def run(fg, f, mid):
    y = int(round(1350 - f * 1210)); row = fg[y - 1:y + 2].mean(0) > 0.5
    lo = hi = mid
    while lo > 0 and row[lo - 1]: lo -= 1
    while hi < 729 and row[hi + 1]: hi += 1
    return (mid - lo) / 1210.0, (hi - mid) / 1210.0
rows = [round(0.870 - 0.004 * i, 3) for i in range(24)]
T = fgmask("/home/user/workspace/dte/out/work/king7_goon/te_k7.png", False)
C = [(a.split("/")[-1], fgmask(a, True)) for a in sys.argv[1:]]
print("row H | T-E left right width |", " | ".join(n + " left right width (diff)" for n, _ in C))
for f in rows:
    l, r = run(T, f, 367); s = f"{f:.3f} | {l:.4f} {r:.4f} {l + r:.4f} |"
    for n, c in C:
        a, b = run(c, f, 364); s += f" {a:.4f} {b:.4f} {a + b:.4f} ({a + b - l - r:+.4f}) |"
    print(s)

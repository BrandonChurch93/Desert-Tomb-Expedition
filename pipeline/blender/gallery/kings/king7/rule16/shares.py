"""Share of red, gold and dark in the robe's scale fields: T-E and a close still. No marks: boxes are read by code only.
usage: shares.py <close still 2720x1530> ..."""
import sys, numpy as np, colorsys
from PIL import Image
def classify(a):
    a = a.astype(float) / 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    v = mx; s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    d = np.maximum(mx - mn, 1e-6)
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60.0
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    red = ((h < 16) | (h > 345)) & (s > 0.55) & (v > 0.30)
    gold = (h >= 16) & (h < 62) & (s > 0.30) & (v > 0.38) & ~red
    dark = (lum < 0.16) & ~red & ~gold
    other = ~(red | gold | dark)
    return red, gold, dark, other, lum
def shares(path, boxes):
    im = np.asarray(Image.open(path).convert("RGB"))
    tot = np.zeros(4); n = 0; lums = []; cols = {k: [] for k in "rgd"}
    for (x0, y0, x1, y1) in boxes:
        c = im[y0:y1, x0:x1]
        red, gold, dark, other, lum = classify(c)
        tot += [red.sum(), gold.sum(), dark.sum(), other.sum()]; n += red.size; lums.append(lum.ravel())
        for k, m in zip("rgd", (red, gold, dark)):
            if m.any(): cols[k].append(c[m])
    out = {"red": tot[0] / n, "gold": tot[1] / n, "dark": tot[2] / n, "other": tot[3] / n, "mean lum": float(np.concatenate(lums).mean()),
           "median rgb": {k: [int(x) for x in np.median(np.concatenate(v), 0)] if v else None for k, v in cols.items()}}
    return out
TE = "/home/user/workspace/dte/out/work/king7_goon/te_k7.png"
# T-E: the scale fields left and right of the mid band, under the arms (boxes inside the fields, clear of outline and band)
te_boxes = [(240, 730, 345, 1200), (398, 730, 495, 1200)]
print("T-E", {k: (round(v, 3) if isinstance(v, float) else v) for k, v in shares(TE, te_boxes).items()})
# close still: the same two fields (film still pixels)
cl_boxes = [(950 + 300, 100 + 640, 950 + 372, 100 + 1150), (950 + 445, 100 + 640, 950 + 545, 100 + 1150)]
for p in sys.argv[1:]:
    print(p.split("/")[-1], {k: (round(v, 3) if isinstance(v, float) else v) for k, v in shares(p, cl_boxes).items()})

"""Outline widths of head and neck, row by row, T-E's crop and a clay still (a) in the same frame (730x1530). By code, no marks."""
import sys, numpy as np
from PIL import Image
def spans(path, clay):
    im = np.asarray(Image.open(path).convert("RGB")).astype(float)
    if clay:
        fg = im.mean(-1) > 60
    else:
        r, g, b = im[..., 0], im[..., 1], im[..., 2]
        fg = (r - b > 45) | ((r + g + b) / 3 < 38)  # gold, or the robe's black (the ground is an even grey)
    out = {}
    for f in (0.90, 0.885, 0.872, 0.86, 0.85, 0.84, 0.829, 0.82, 0.812, 0.805, 0.797, 0.79, 0.782, 0.775):
        y = int(round(1350 - f * 1210))
        row = fg[y - 1:y + 2].mean(0) > 0.5
        # the run of foreground that holds the picture's middle column of the figure (x near 368)
        xs = np.where(row)[0]
        c = 368
        if not row[c]:
            c = xs[np.argmin(np.abs(xs - 368))] if len(xs) else 368
        lo = c
        while lo > 0 and row[lo - 1]: lo -= 1
        hi = c
        while hi < 729 and row[hi + 1]: hi += 1
        out[f] = ((hi - lo + 1) / 1210.0, (lo + hi) / 2)
    return out
te = spans("/home/user/workspace/dte/out/work/king7_goon/te_k7.png", False)
cl = spans(sys.argv[1], True)
for f in te:
    print(f"row {f:.3f} H: T-E {te[f][0]:.4f} (mid col {te[f][1]:.0f})  clay {cl[f][0]:.4f} (mid col {cl[f][1]:.0f})  diff {(cl[f][0]-te[f][0]):+.4f}")

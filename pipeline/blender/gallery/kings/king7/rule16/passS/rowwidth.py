"""pass S: outline width of the head by row, T-E's crop against a clay view G (T-E's own frame at four times the size), by code.
T-E: figure = pixel differing from the sheet's grey ground; clay: figure = pixel lighter than the dark ground. Prints share of H.
usage: rowwidth.py <tag> [tag2]"""
import sys, numpy as np
from PIL import Image
te = np.asarray(Image.open('out/work/king7_goon/te_k7.png').convert('RGB')).astype(float)
bg = np.median(te[200:400, 20:120].reshape(-1, 3), axis=0)
mt = (np.abs(te - bg).sum(-1) > 60)
def span(m, r, mid):
    xs = np.where(m[r])[0]
    if not len(xs): return 0, 0
    # contiguous run through the middle column
    a = mid
    while a > 0 and m[r, a - 1]: a -= 1
    b = mid
    while b < m.shape[1] - 1 and m[r, b + 1]: b += 1
    return a, b
gs = []
for t in sys.argv[1:]:
    g = np.asarray(Image.open(f'out/work/king7_J/{t}_G.png').convert('L')).astype(float); gs.append(g > 60)
print('row H   T-E width (left right of mid) |', ' | '.join(sys.argv[1:]))
for hf in (0.900, 0.890, 0.880, 0.870, 0.860, 0.850, 0.845, 0.840, 0.835, 0.830, 0.825, 0.820, 0.815, 0.810, 0.805, 0.800, 0.790, 0.780):
    r = round(1350 - hf * 1210); a, b = span(mt, r, 367)
    s = f'{hf:.3f}  {(b - a) / 1210:.3f} ({(367 - a) / 1210:.3f} {(b - 367) / 1210:.3f})'
    for m in gs:
        rg = round((r - 190) * 4); mid = round((367 - 262) * 4); a2, b2 = span(m, rg, mid)
        s += f' | {(b2 - a2) / 4 / 1210:.3f} ({(mid - a2) / 4 / 1210:.3f} {(b2 - mid) / 4 / 1210:.3f})'
    print(s)

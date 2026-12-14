# cmp.py A B [A B ...]: differing pixels between two unmarked pictures of the same size; mean signed change, greatest change.
import sys
import numpy as np
from PIL import Image
a = sys.argv[1:]
for i in range(0, len(a), 2):
    x = np.asarray(Image.open(a[i]).convert('RGB')).astype(np.int16); y = np.asarray(Image.open(a[i+1]).convert('RGB')).astype(np.int16)
    if x.shape != y.shape: print('SIZE DIFFERS', a[i], x.shape, a[i+1], y.shape); continue
    d = y - x; px = int((np.abs(d).max(axis=2) > 0).sum())
    where = ''
    if 0 < px <= 12:
        ys, xs = np.nonzero(np.abs(d).max(axis=2)); where = ' at ' + ' '.join(f'({int(u)},{int(v)}:{d[v,u].tolist()})' for u, v in zip(xs, ys))
    print(f'{a[i].split("/")[-1]} -> {a[i+1].split("/")[-2]}/{a[i+1].split("/")[-1]}: {px} px differ of {x.shape[0]*x.shape[1]}, mean {d.mean():+.3f}, greatest {int(np.abs(d).max())}{where}')

import sys
from PIL import Image
import numpy as np
d,a,b=sys.argv[1],sys.argv[2],sys.argv[3]
for v in sys.argv[4:]:
    A=np.asarray(Image.open(f"{d}/{v}@{a}.png").convert('RGB')).astype(int)
    B=np.asarray(Image.open(f"{d}/{v}@{b}.png").convert('RGB')).astype(int)
    ys,xs=np.nonzero((A!=B).any(axis=2))
    out=[f"({x},{y}) {'.'.join(map(str,A[y,x]))}>{'.'.join(map(str,B[y,x]))}" for x,y in list(zip(xs,ys))[:30]]
    print(v,a,'vs',b,len(xs),'px:',' '.join(out))

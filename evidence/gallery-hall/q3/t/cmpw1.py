# cmpw1.py <dirA> <tagA> <dirB> <tagB> [views...]: pixel difference B minus A, per channel (max, mean abs), unmarked, by code.
import sys, glob, os, numpy as np
from PIL import Image
da, ta, db, tb = sys.argv[1:5]
views = sys.argv[5:] or sorted({os.path.basename(f).split('@')[0] for f in glob.glob(f'{da}/*@{ta}.png')})
for v in views:
    fa, fb = f'{da}/{v}@{ta}.png', f'{db}/{v}@{tb}.png'
    if not (os.path.exists(fa) and os.path.exists(fb)): print(f'{v:14s} missing'); continue
    a = np.asarray(Image.open(fa).convert('RGB')).astype(np.int32); b = np.asarray(Image.open(fb).convert('RGB')).astype(np.int32)
    d = b - a; ad = np.abs(d); m = ad.max(axis=2)
    print(f'{v:14s} px changed {int((m>0).sum()):7d} ({(m>0).mean()*100:5.2f}%)  max R,G,B {ad[...,0].max()},{ad[...,1].max()},{ad[...,2].max()}  mean|d| R,G,B {ad[...,0].mean():.4f},{ad[...,1].mean():.4f},{ad[...,2].mean():.4f}  mean d {d[...,0].mean():+.4f},{d[...,1].mean():+.4f},{d[...,2].mean():+.4f}  px>1: {int((m>1).sum())}  px>2: {int((m>2).sum())}')

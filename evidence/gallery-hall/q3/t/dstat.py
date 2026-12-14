import sys, numpy as np
from PIL import Image
d=sys.argv[1]
def L(n): return np.asarray(Image.open(f'{d}/near-lit-{n}.png').convert('RGB')).astype(np.int32)
base=L(sys.argv[2])
for n in sys.argv[3:]:
    a=L(n); df=np.abs(a-base); m=df.max(axis=2)
    ch=(m>0)
    sg=(a-base)[ch].mean(axis=0) if ch.any() else [0,0,0]
    print(f'{n:28s} changed {ch.mean()*100:5.1f}%  mean|d| {df.mean():.3f}  p50 {np.percentile(m[ch],50) if ch.any() else 0:.0f} p99 {np.percentile(m[ch],99) if ch.any() else 0:.0f} max {m.max()}  signed {np.round(sg,2)}  >2: {(m>2).mean()*100:.1f}% >6: {(m>6).mean()*100:.1f}%')

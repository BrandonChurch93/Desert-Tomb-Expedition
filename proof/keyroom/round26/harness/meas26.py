# Round 26, git-ignored: pairs drawn at the same instant of the live run (live frame = material; "other" = the same instant redrawn
# with the posts' flag off = original). Nothing is drawn on a picture.
import json, numpy as np, re, os, sys, glob
from PIL import Image
src=open('out/work/keyroom_r23/who23.py').read(); exec(re.search(r"def lab_l\(rgb\):.*?(?=\n\S)", src, re.S).group(0))
tag=sys.argv[1]; D='out/work/keyroom_r26/run/%s/'%tag
R=json.load(open(D+'result.json')); F={f[0]:f for f in R['frames']}
def load(f): return np.asarray(Image.open(f).convert('RGB')).astype(np.float64)
marks=[(m['n'],m['what']) for m in R['marks']]
def leg(n):
    w='before'
    for mn,what in marks:
        if n>=mn-1: w=what
    return w
ms=[f[6] for f in R['frames'] if f[0]<70]; d=np.diff(ms)
print('frames drawn by the live loop: %d; seconds a frame: median %.2f, min %.2f, max %.2f; ticks a frame: %s'%(len(F),np.median(d)/1000,d.min()/1000,d.max()/1000,sorted(set(np.diff([f[1] for f in R['frames']]).tolist()))))
rows=[]
for p in sorted(glob.glob(D+'f*.other.png')):
    n=int(os.path.basename(p)[1:5]); m=load(D+'f%04d.png'%n); o=load(p); f=F[n]
    mv=np.abs(o-m).max(axis=2)>4; any_=np.abs(o-m).max(axis=2)>0
    Lo=lab_l(o); Lm=lab_l(m); W=o.shape[1]
    co=(o>=250).any(axis=2); cm=(m>=250).any(axis=2)
    def half(sl):
        k=mv[sl]
        return 'none' if not k.sum() else '%d px L %.1f to %.1f'%(k.sum(),Lo[sl][k].mean(),Lm[sl][k].mean())
    rows.append(dict(n=n,tick=f[1],x=f[2],z=f[3],yaw=f[4],moved=100*mv.mean(),any=100*any_.mean(),clip_o=int((co&mv).sum()),clip_m=int((cm&mv).sum()),clipall_o=int(co.sum()),clipall_m=int(cm.sum()),left=half(np.s_[:, :W//2]),right=half(np.s_[:, W//2:]),leg=leg(n)))
    r=rows[-1]
    print('frame %3d tick %d z %.3f x %.3f yaw %s [%s]: moved over 4 of 255 %.3f %% (any %.3f %%); clipped among moved %d to %d; clipped in whole picture %d to %d; picture-left half %s; right half %s'%(n,r['tick'],r['z'],r['x'],('%.3f'%r['yaw'] if r['yaw'] is not None else 'between marks'),r['leg'],r['moved'],r['any'],r['clip_o'],r['clip_m'],r['clipall_o'],r['clipall_m'],r['left'],r['right']))
json.dump(rows,open(D+'pairs.json','w'),indent=1)

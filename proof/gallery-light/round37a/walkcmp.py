# walkcmp.py <label> [base=main-6081cefe]: per frame of the 1.65 m walk, pixels changed by >= 8 against the baseline's
# same frame; totals for the far-aisle frames (yaw 0), the left-wall frames (yaw > 45) and the right-wall frames (yaw < -45).
import sys, json, numpy as np
from PIL import Image
L=sys.argv[1]; B=sys.argv[2] if len(sys.argv)>2 else 'main-6081cefe'; import os
d='out/work/r37/walkfull/'
def recs(l): return {json.loads(x)['i']:json.loads(x) for x in open('out/work/r37/mov/'+l+'/records.jsonl')}
ra,rb=recs(L),recs(B); grp={'far aisle':[], 'left near wall':[], 'right near wall':[], 'turning':[]}
import math
for i in sorted(ra):
    if i not in rb: continue
    a=np.asarray(Image.open(f'{d}{L}/w{i:03d}.png').convert('RGB')).astype(int); b=np.asarray(Image.open(f'{d}{B}/w{i:03d}.png').convert('RGB')).astype(int)
    n=int((np.abs(a-b).max(axis=2)>=8).sum()); r=ra[i]; yaw=math.degrees(math.atan2(-(r['lookAt'][0]-r['pos'][0]), -(r['lookAt'][2]-r['pos'][2])))
    k='far aisle' if abs(yaw)<1 else 'left near wall' if yaw>45 else 'right near wall' if yaw<-45 else 'turning'
    grp[k].append((i,n,(a.mean()-b.mean())))
for k,v in grp.items():
    if v: print(L,'vs',B,k,'frames',len(v),'changed px min/median/max',min(x[1] for x in v),int(np.median([x[1] for x in v])),max(x[1] for x in v),'of 230400; mean level step',round(float(np.mean([x[2] for x in v])),3))
ms=lambda r:[x['drawMs'] for x in r.values()]
print(L,'draw ms mean',round(np.mean(ms(ra))),'median',int(np.median(ms(ra))),'|',B,'mean',round(np.mean(ms(rb))),'median',int(np.median(ms(rb))),'| calls',ra[0].get('calls'),rb[0].get('calls'),'triangles',ra[0].get('triangles'),rb[0].get('triangles'))

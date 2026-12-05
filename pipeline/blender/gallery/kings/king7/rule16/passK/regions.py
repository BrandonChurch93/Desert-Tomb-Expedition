# pass K, point 6: medians of plain gold regions (band, forearm, block, brow), T-E and a close film still; boxes read by code only
import sys, numpy as np
from PIL import Image
te=np.asarray(Image.open('/home/user/workspace/dte/out/work/king7_goon/te_k7.png').convert('RGB')).astype(float)
def md(a,b,o=(0,0)):
    x0,y0,x1,y1=b; p=a[y0+o[1]:y1+o[1],x0+o[0]:x1+o[0]].reshape(-1,3); return [int(v) for v in np.median(p,0)], 'p90', [int(v) for v in np.percentile(p,90,0)], 'p10', [int(v) for v in np.percentile(p,10,0)]
print('T-E band ', md(te,(352,800,382,1150)))
print('T-E arm  ', md(te,(215,560,330,600)))
print('T-E block', md(te,(260,1240,480,1330)))
print('T-E brow ', md(te,(330,205,405,235)))
for p in sys.argv[1:]:
    k=np.asarray(Image.open(p).convert('RGB')).astype(float); o=(1040,180)
    print(p.split('/')[-1])
    print('  band ', md(k,(290,500,336,1100),o))
    print('  arm  ', md(k,(185,540,293,580),o))
    print('  block', md(k,(239,1147,441,1255),o))
    print('  brow ', md(k,(293,148,360,169),o))

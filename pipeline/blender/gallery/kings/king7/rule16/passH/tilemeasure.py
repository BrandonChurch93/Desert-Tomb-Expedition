# measure only (no picture written): the scale tile the bake uses, as cut from the generated sheet (sheet_tile.tile_maps),
# against the tile drawn by code (K7_RIM1 4.2 mm, K7_RIM2 0, drop 11.5 mm, ring 2.6 mm): gold share, and the gold's runs across a row
import sys, os, numpy as np
from PIL import Image
P='out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7'; sys.path.insert(0,P)
import sheet_tile
H=3.5; CELL_W=0.0265*H; ROW_P=0.0237*H; px=4000.0
w=int(round(CELL_W*px)); h=int(round(2*ROW_P*px))
a=np.asarray(Image.open(sheet_tile.GENERATED).convert('RGB'),dtype=np.float64)[::-1]/255.0
col,dat,info=sheet_tile.tile_maps(a,w,h,(0.93,0.595,0.177),(0.38,0.02,0.01),(0.009,0.006,0.004))
gs=dat[...,0]
x=(np.arange(w)+0.5)/w*CELL_W; y=(np.arange(h)+0.5)/h*2*ROW_P
X,Y=np.meshgrid(x,y); R=CELL_W*0.5
d_in=np.full(X.shape,-1.0); d_drop=np.full(X.shape,9.0); done=np.zeros(X.shape,bool)
for r in range(5,-3,-1):
    cy=r*ROW_P; off=0.5*CELL_W if r%2 else 0.0
    for k in range(-1,3):
        cx=k*CELL_W+off; dx,dy=X-cx,Y-cy; rad=np.hypot(dx,dy)
        inside=np.where(dy>=0,(np.abs(dx)<=R)&(dy<=ROW_P*1.2),rad<=R)
        d=np.where(dy>=0,R-np.abs(dx),R-rad); take=inside&~done
        d_in[take]=d[take]; d_drop[take]=np.hypot(dx,dy+0.004)[take]; done|=take
gc=((d_in<0.0042)|((d_drop>=0.0115)&(d_drop<0.0141))).astype(float)
def runs(g):
    g2=np.concatenate([g,g]); dd=np.diff(np.concatenate(([0],(g2>0.5).astype(np.int8),[0]))); st=np.where(dd==1)[0]; en=np.where(dd==-1)[0]
    return [round((e-s)*1000/px,1) for s,e in zip(st,en) if s<len(g) and s>0]
print('tile %d x %d px, 0.25 mm a px'%(w,h))
print('gold share of the tile: from the sheet %.4f ; drawn by code %.4f'%(float((gs>0.5).mean()),float(gc.mean())))
for nm,g in (('sheet',gs),('code',gc)):
    allr=[]; n2=0; rows=0
    for row in range(0,h,4):
        r=runs(g[row]); allr+=r; rows+=1
    allr=np.array(allr)
    print('%s tile: gold runs along level rows: count a row %.2f, median breadth %.1f mm, tenth %.1f, ninetieth %.1f'%(nm,len(allr)/rows,np.median(allr),np.percentile(allr,10),np.percentile(allr,90)))
    # dark gaps between two gold runs that are narrower than 6 mm (the dark centre of a doubled line)
    gaps=[]
    for row in range(0,h,4):
        g2=np.concatenate([g[row],g[row]])>0.5; dd=np.diff(np.concatenate(([1],g2.astype(np.int8),[1]))); st=np.where(dd==-1)[0]; en=np.where(dd==1)[0]
        gaps+=[(e-s)*1000/px for s,e in zip(st,en) if 0<s<len(g[row])]
    gaps=np.array(gaps); print('   dark gaps between gold runs narrower than 6 mm: %.2f a row (median %.1f mm)'%((gaps<6).sum()/rows, np.median(gaps[gaps<6]) if (gaps<6).any() else 0))
print('sheet info',info)

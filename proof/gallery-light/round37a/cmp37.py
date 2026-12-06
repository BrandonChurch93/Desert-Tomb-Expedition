# cmp37.py <picture> [baseline picture]: readings by code at the LOOK's fitted eye (world/layout.json camera LOOK as the
# engine holds it: p 0,-2.014,-71.277; lookAt 0,-0.918,-81.217; vfov 61.84). Nothing is drawn on any picture.
#  - ceiling band (|x|<1.5 m on the plane y=3.0): mean L*, median, p99, and dots = p99-median, near/mid/far by z
#  - the sand's fall (the line x=0, z=-85 from y=-3.2 to 2.9): L* on the line less L* 0.5..1.2 m to either side (line excess)
#  - far aisle (floor plane y=-3.5, |x|<1.6, z -88..-100) and the air between the far pillars (screen region over it)
#  - with a baseline: pixels changed by >= 8 (largest channel step) and where
import sys, json, numpy as np
from PIL import Image
def lstar(rgb):
    c=rgb/255.0; c=np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4); y=c@np.array([0.2126,0.7152,0.0722])
    return np.where(y>0.008856,116*np.cbrt(y)-16,903.3*y)
im=Image.open(sys.argv[1]).convert('RGB'); 
if im.size!=(1360,765): im=im.resize((1360,765),Image.LANCZOS)
A=np.asarray(im).astype(np.float64); L=lstar(A); H,W=L.shape
p=np.array([0,-2.014,-71.277]); at=np.array([0,-0.918,-81.217]); f=at-p; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f)
t=np.tan(np.radians(61.84/2)); xs=((np.arange(W)+0.5)/W*2-1)*t*W/H; ys=(1-(np.arange(H)+0.5)/H*2)*t
D=f[None,None,:]+xs[None,:,None]*r[None,None,:]+ys[:,None,None]*u[None,None,:]
def plane(y0):
    k=(y0-p[1])/D[...,1]; ok=k>0; X=p[0]+k*D[...,0]; Z=p[2]+k*D[...,2]; return ok,X,Z
out={}
ok,X,Z=plane(3.0)
for name,z0,z1 in (('near',-73,-78),('mid',-78,-86),('far',-86,-100)):
    m=ok&(np.abs(X)<1.5)&(Z<z0)&(Z>=z1); v=L[m]
    out['ceiling_'+name]={'px':int(m.sum()),'mean':round(float(v.mean()),2),'median':round(float(np.median(v)),2),'p99':round(float(np.percentile(v,99)),2),'dots':round(float(np.percentile(v,99)-np.median(v)),2)}
def proj(P):
    d=np.array(P)-p; z=d@f; return (d@r)/z/(t*W/H), (d@u)/z/t
ex=[]
for y in np.linspace(-2.9,2.6,56):
    cx,cy=proj([0,y,-85.0]); px=(cx+1)/2*W; py=(1-cy)/2*H
    sx,_=proj([1.0,y,-85.0]); m_per=((sx+1)/2*W-px)  # px per metre there
    row=int(round(py)); 
    if row<0 or row>=H: continue
    on=L[row,int(px-0.1*m_per):int(px+0.1*m_per)+1].mean()
    side=np.concatenate([L[row,int(px-1.2*m_per):int(px-0.5*m_per)],L[row,int(px+0.5*m_per):int(px+1.2*m_per)]]).mean()
    ex.append(on-side)
out['fall_line_excess']={'mean':round(float(np.mean(ex)),2),'max':round(float(np.max(ex)),2),'rows':len(ex)}
ok,X,Z=plane(-3.5)
m=ok&(np.abs(X)<1.6)&(Z<-88)&(Z>-100); out['far_aisle_floor']={'px':int(m.sum()),'mean':round(float(L[m].mean()),2)}
x0,y0=proj([-1.6,-3.4,-90]); x1,y1=proj([1.6,0.5,-90]); c0,c1=int((x0+1)/2*W),int((x1+1)/2*W); r0,r1=int((1-y1)/2*H),int((1-y0)/2*H)
v=L[r0:r1,c0:c1]; out['far_air']={'box':[c0,r0,c1,r1],'mean':round(float(v.mean()),2),'p90':round(float(np.percentile(v,90)),2)}
if len(sys.argv)>2:
    B=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(np.float64)
    if B.shape==A.shape:
        d=np.abs(A-B).max(axis=2); ch=d>=8; yy,xx=np.nonzero(ch)
        out['changed_vs_baseline']={'px':int(ch.sum()),'max_step':int(d.max()),'box':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())] if ch.any() else None,'top_quarter_px':int(ch[:H//4].sum()),'outside_middle_third_px':int(ch[:, :W//3].sum()+ch[:, 2*W//3:].sum())}
print(sys.argv[1].split('/')[-1]); print(json.dumps(out))

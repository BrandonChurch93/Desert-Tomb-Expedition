import sys, numpy as np
from PIL import Image
def lstar(rgb):
    c=rgb/255.0; c=np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4); y=c@np.array([0.2126,0.7152,0.0722])
    return np.where(y>0.008856,116*np.cbrt(y)-16,903.3*y)
for f in sys.argv[1:]:
    im=Image.open(f).convert('RGB')
    if im.size!=(1360,765): im=im.resize((1360,765),Image.LANCZOS)
    A=np.asarray(im).astype(float); L=lstar(A); H,W=L.shape
    p=np.array([0,-2.014,-71.277]); at=np.array([0,-0.918,-81.217]); fw=at-p; fw/=np.linalg.norm(fw); r=np.cross(fw,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,fw)
    t=np.tan(np.radians(61.84/2)); xs=((np.arange(W)+0.5)/W*2-1)*t*W/H; ys=(1-(np.arange(H)+0.5)/H*2)*t
    D=fw[None,None,:]+xs[None,:,None]*r[None,None,:]+ys[:,None,None]*u[None,None,:]
    k=(3.0-p[1])/D[...,1]; X=p[0]+k*D[...,0]; Z=p[2]+k*D[...,2]
    for nm,z0,z1 in (('z-74..-78',-74,-78),('z-78..-82',-78,-82),('z-82..-86',-82,-86),('z-86..-92',-86,-92)):
        m=(k>0)&(np.abs(X)<1.5)&(Z<z0)&(Z>=z1); v=A[m]; l=L[m]
        g=v[l<=np.median(l)].mean(axis=0); s=v[l>=np.percentile(l,97)].mean(axis=0)
        print(f.split('/')[-1][:40],nm,'px',int(m.sum()),'ground rgb',g.round(0),'star rgb',s.round(0),'share of px with L*>30:',round(float((l>30).mean()*100),1),'%')

# weight sanity by code: where on the head's front the lift falls (no picture): for a grid of world points, the mean lift in 8-bit steps
import sys, numpy as np
from PIL import Image
sys.path.insert(0,'/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, raster
R='/home/user/workspace/dte/'; W=R+'out/work/king1/'
a=np.asarray(Image.open(W+'orig_maps/king_left1_orm.png').convert('RGB')).astype(int); b=np.asarray(Image.open(W+sys.argv[1]+'/king_left1_orm.png').convert('RGB')).astype(int)
dd=(b-a)[...,1]
j,pr=load_glb(R+'public/assets/gallery/bay1/king_left1.glb'); d=pr[0]; P,I,U=d['POSITION'],d['I'],d['TEXCOORD_0']
rows,cols,val,ins=raster(U,I[(P[I][:,:,1].min(1)>-0.4)],P.astype(np.float32),4096)
y=val[:,1]; z=val[:,2]+75.4; x=val[:,0]; v=dd[rows,cols]
print('changed texels total',(dd!=0).sum(),'of them laid by a triangle above y -0.4',(v!=0).sum(), 'y range of changed %.3f..%.3f, |a| max %.3f, x min %.3f'%(y[v!=0].min(),y[v!=0].max(),abs(z[v!=0]).max(),x[v!=0].min()))
f=x>-3.72
print('     a:'+''.join('%5.0f'%(c*1000) for c in np.arange(-0.19,0.20,0.02)))
for yy in np.arange(0.16,-0.28,-0.02):
    s='y %+.2f '%yy
    for c in np.arange(-0.19,0.20,0.02):
        m=f&(abs(y-yy)<0.01)&(abs(z-c)<0.01); s+='%5s'%('.' if m.sum()==0 else '%d'%round(v[m].mean()))
    print(s)

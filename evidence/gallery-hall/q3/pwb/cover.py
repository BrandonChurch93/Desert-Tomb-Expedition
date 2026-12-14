# Counts, by code, the share of a 1280x720 view in which the floor lies behind fully opaque sand (local y >= 0.047).
import json,struct,numpy as np,sys
b=open('public/assets/gallery/architecture/sand.glb','rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); bin0=b[20+l+8:]
def acc(i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; off=bv.get('byteOffset',0)+a.get('byteOffset',0)
    n={'SCALAR':1,'VEC3':3}[a['type']]; dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
    return np.frombuffer(bin0,dt,a['count']*n,off).reshape(-1,n) if n>1 else np.frombuffer(bin0,dt,a['count'],off)
pr=j['meshes'][0]['primitives'][0]; P=acc(pr['attributes']['POSITION']).astype(np.float64); I=acc(pr['indices']).reshape(-1,3)
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
y0=P[:,1].copy(); T=P.copy()
lip=ss(0.048,0.0,P[:,1])*ss(0.30,0.85,np.abs(P[:,0]))
T[:,0]-=np.sign(P[:,0])*0.52*lip; T[:,1]=np.maximum(T[:,1],0.005*lip)
O=np.array([0,-3.5,-87.35]); W=T+O
def view(name,eye,tgt,vfov,Wd=1280,Hd=720):
    eye=np.array(eye,float); tgt=np.array(tgt,float); f=tgt-eye; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f)
    t=np.tan(np.radians(vfov)/2); asp=Wd/Hd
    d=W-eye; zc=d@f; xc=(d@r)/(zc*t*asp); yc=(d@u)/(zc*t)
    sx=(xc*0.5+0.5)*Wd; sy=(0.5-yc*0.5)*Hd
    mask=np.zeros((Hd,Wd),bool); allsand=np.zeros((Hd,Wd),bool)
    for a,b_,c in I:
        if min(zc[a],zc[b_],zc[c])<0.1: continue
        x=np.array([sx[a],sx[b_],sx[c]]); y=np.array([sy[a],sy[b_],sy[c]])
        area=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if area>=0: continue   # screen y is down: front faces (counter-clockwise in GL) have negative area here
        x0=max(int(np.floor(x.min())),0); x1=min(int(np.ceil(x.max())),Wd-1); y0_=max(int(np.floor(y.min())),0); y1=min(int(np.ceil(y.max())),Hd-1)
        if x1<x0 or y1<y0_: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+0.5,np.arange(y0_,y1+1)+0.5)
        w0=((x[1]-gx)*(y[2]-gy)-(x[2]-gx)*(y[1]-gy))/area; w1=((x[2]-gx)*(y[0]-gy)-(x[0]-gx)*(y[2]-gy))/area; w2=1-w0-w1
        ins=(w0>=0)&(w1>=0)&(w2>=0)
        # perspective-correct local y
        iz=np.array([1/zc[a],1/zc[b_],1/zc[c]]); den=w0*iz[0]+w1*iz[1]+w2*iz[2]
        yl=(w0*iz[0]*y0[a]+w1*iz[1]*y0[b_]+w2*iz[2]*y0[c])/den
        allsand[y0_:y1+1,x0:x1+1]|=ins
        mask[y0_:y1+1,x0:x1+1]|=ins&(yl>=0.047)
    # floor behind: the pixel's ray reaches y=-3.5 inside the floor's rectangle
    px=(np.arange(Wd)+0.5)/Wd*2-1; py=1-(np.arange(Hd)+0.5)/Hd*2
    X,Y=np.meshgrid(px,py); D=f[None,None,:]+X[...,None]*t*asp*r[None,None,:]+Y[...,None]*t*u[None,None,:]
    tt=(-3.5-eye[1])/np.where(D[...,1]<0,D[...,1],-1e-9); hit=eye+tt[...,None]*D
    floor=(D[...,1]<0)&(np.abs(hit[...,0])<=4.4)&(np.abs(hit[...,2]+87.35)<=17.15)
    n=Wd*Hd
    print(f"{name}: floor quad {floor.sum()/n*100:.1f}% of view; any sand {allsand.sum()/n*100:.1f}%; opaque sand {mask.sum()/n*100:.1f}%; floor behind opaque sand {(mask&floor).sum()/n*100:.1f}% (= {(mask&floor).sum()/max(floor.sum(),1)*100:.1f}% of the floor quad)")
view('near-door',[0,-1.85,-78.0],[0,-1.6,-70.3],43)
view('gallery-fwd',[0,-1.85,-73.0],[0,-1.6,-92.0],43)
view('gallery-back',[0,-1.85,-96.0],[0,-1.6,-72.0],43)

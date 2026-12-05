# measures the robe's mesh spacing in a glb against the scales' step and the rim's breadth (no picture)
import json,struct,sys,numpy as np
p=sys.argv[1] if len(sys.argv)>1 else 'public/assets/gallery/kings/king7/king7.glb'
d=open(p,'rb').read()
jl=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+jl]); bin0=20+jl+8
def acc(i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]
    off=bin0+bv.get('byteOffset',0)+a.get('byteOffset',0)
    n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    dt={5123:'<u2',5125:'<u4',5126:'<f4',5121:'u1'}[a['componentType']]
    return np.frombuffer(d,dt,a['count']*n,off).reshape(a['count'],n)
pr=j['meshes'][0]['primitives'][0]
P=acc(pr['attributes']['POSITION']).astype(float); I=acc(pr['indices']).reshape(-1,3).astype(int)
ext=P.max(0)-P.min(0); up=int(np.argmax(ext)); H=ext[up]; z=(P[:,up]-P[:,up].min())/H
print('vertices',len(P),'triangles',len(I),'height %.4f m'%H)
zc=z[I].mean(1)
for lo,hi in ((0.15,0.45),(0.60,0.70)):
    T=I[(zc>lo)&(zc<hi)]
    D=np.concatenate([P[T[:,a]]-P[T[:,b]] for a,b in ((0,1),(1,2),(2,0))])
    L=np.linalg.norm(D,axis=1); u=np.abs(D[:,up])/np.maximum(L,1e-9)
    print('rows %.2f-%.2f H: triangles %d; level edges median %.2f mm; upright edges median %.2f mm'%(lo,hi,len(T),1000*np.median(L[u<0.3]),1000*np.median(L[u>0.9])))
print("scale: width %.1f mm, row pitch %.1f mm, step at each scale's edge %s mm, rim breadth %.1f mm (K7_RIM1, metres)"%(0.0265*H*1000,0.0237*H*1000,sys.argv[2] if len(sys.argv)>2 else '13.0',0.0042*1000))

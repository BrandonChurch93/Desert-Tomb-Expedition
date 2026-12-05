# measures the robe's texel size in the baked maps (mm a texel) from the glb's own mesh and UVs; no picture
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
UV=acc(pr['attributes']['TEXCOORD_0']).astype(float)
RES=2048
ext=P.max(0)-P.min(0); up=int(np.argmax(ext)); H=ext[up]; z=(P[:,up]-P[:,up].min())/H
zc=z[I].mean(1)
def area3(T): return 0.5*np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)
def area2(T):
    a=UV[T[:,1]]-UV[T[:,0]]; b=UV[T[:,2]]-UV[T[:,0]]; return 0.5*np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0])
for name,lo,hi in (('robe field',0.15,0.45),('robe upper',0.50,0.66),('head',0.82,0.93)):
    T=I[(zc>lo)&(zc<hi)]; A3=area3(T); A2=area2(T)*RES*RES
    ok=A2>1e-9; t=np.sqrt(A3[ok]/A2[ok])*1000
    print('%s (rows %.2f-%.2f H): mm a texel median %.2f, tenth %.2f, ninetieth %.2f; whole %.2f'%(name,lo,hi,np.median(t),np.percentile(t,10),np.percentile(t,90),1000*np.sqrt(A3.sum()/A2.sum())))
    # stretch: mm a texel along the level and along the upright direction
    e1=P[T[:,1]]-P[T[:,0]]; e2=P[T[:,2]]-P[T[:,0]]; u1=(UV[T[:,1]]-UV[T[:,0]])*RES; u2=(UV[T[:,2]]-UV[T[:,0]])*RES
    det=u1[:,0]*u2[:,1]-u1[:,1]*u2[:,0]; g=np.abs(det)>1e-9
    dPdu=(e1[g]*u2[g,1:2]-e2[g]*u1[g,1:2])/det[g,None]; dPdv=(-e1[g]*u2[g,0:1]+e2[g]*u1[g,0:1])/det[g,None]
    print('   mm a texel along the map\'s u: median %.2f; along the map\'s v: median %.2f'%(1000*np.median(np.linalg.norm(dPdu,axis=1)),1000*np.median(np.linalg.norm(dPdv,axis=1))))
print('rim (K7_RIM1) 4.2 mm; two rims side by side 8.4 mm; dot radius 11.5 mm, ring 2.6 mm')

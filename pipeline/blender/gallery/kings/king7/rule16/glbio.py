import json,struct,numpy as np
def load(p):
    d=open(p,'rb').read()
    jl=struct.unpack('<I',d[12:16])[0]
    j=json.loads(d[20:20+jl]); bo=20+jl+8
    def acc(i):
        a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]
        n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
        off=bo+bv.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(d,dt,a['count']*n,off).reshape(-1,n).copy()
    return j,[acc(i) for i in range(len(j['accessors']))]
def view(P,N,I,path,yaw,ymin=2.45,size=700):
    from PIL import Image,ImageDraw
    c,s=np.cos(yaw),np.sin(yaw)
    X=P[:,0]*c+P[:,2]*s; Z=-P[:,0]*s+P[:,2]*c; Y=P[:,1]
    Nz=-N[:,0]*s+N[:,2]*c; Nx=N[:,0]*c+N[:,2]*s
    sh=np.clip(0.25+0.75*np.clip(Nz*0.7+Nx*0.4+N[:,1]*0.4,0,1),0,1)
    m=(Y[I]>ymin).all(1); F=I[m]
    order=np.argsort(Z[F].mean(1))
    sc=size/1.15
    im=Image.new('RGB',(size,size),(20,20,24)); dr=ImageDraw.Draw(im)
    for f in F[order]:
        pts=[(size/2+X[v]*sc,size-(Y[v]-ymin)*sc-10) for v in f]
        g=int(255*sh[f].mean()); dr.polygon(pts,fill=(g,int(g*0.85),int(g*0.5)))
    im.save(path)

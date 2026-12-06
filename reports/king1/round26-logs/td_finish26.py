"""td_finish26.py: T-D's first figure (front) against my gallery-camera stills, the face's finish by the same numbers as metal26.py
(highlight ratio = 99th over 50th percentile of linear light; chroma C* median; edge = mean L* step per pixel; hard% = pixels over 6 L* per pixel).
T-D box by proportion: band foot row 286, under the chin row 416 (130 rows for 0.409 m = 3.15 mm to the pixel), heights as metal26.py, about column 460.
My stills are scaled to T-D's 3.15 mm to the pixel before measuring. T-D stands in its own light, so this compares the kind of finish, not the amount of light.
No picture is drawn on."""
from PIL import Image; import numpy as np, json
from scipy import ndimage
R='/home/user/workspace/dte/'
def lab(im):
    a=np.asarray(im.convert('RGB'),float)/255; lin=np.where(a<=0.04045,a/12.92,((a+0.055)/1.055)**2.4)
    X=lin@np.array([0.4124,0.3576,0.1805])/0.95047; Y=lin@np.array([0.2126,0.7152,0.0722]); Z=lin@np.array([0.0193,0.1192,0.9505])/1.08883
    fn=lambda t: np.where(t>0.008856,np.cbrt(t),7.787*t+16/116)
    return 116*fn(Y)-16, np.hypot(500*(fn(X)-fn(Y)),200*(fn(Y)-fn(Z))), Y
def stats(im, b):
    L,C,Y=lab(im); E=np.hypot(ndimage.sobel(L,0)/8,ndimage.sobel(L,1)/8); g=lambda A:A[b[0]:b[1],b[2]:b[3]].ravel(); L,C,Y,E=g(L),g(C),g(Y),g(E)
    return 'L* 5/50/95/99 %5.1f /%5.1f /%5.1f /%5.1f  highlight %.2f  chroma %.1f  edge %.2f  hard%% %5.2f  (%d pixels)'%(*np.percentile(L,[5,50,95,99]),np.percentile(Y,99)/np.percentile(Y,50),np.median(C),E.mean(),(E>6).mean()*100,L.size)
REG=(('face',(-0.200,0.140,-0.110,0.110,-3.60)),('nose bridge',(-0.010,0.100,-0.022,0.022,-3.545)),('lips',(-0.132,-0.098,-0.045,0.045,-3.55)),('chin',(-0.200,-0.140,-0.050,0.050,-3.555)))
td=Image.open(R+'references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png')
mm=0.409/130; r=lambda y: int(round(286+(0.147-y)/mm)); c=lambda z: int(round(460+z/mm))
for n,(y0,y1,z0,z1,x) in REG: print('T-D             %-12s %s'%(n,stats(td,(r(y1),r(y0),c(z0),c(z1)))))
S=R+'out/work/stills/'
for n,s in (('clay','k1_r26o_clay_front'),('original','k1_r26o_front'),('candidate 0.45','k1_r26s_S45_front'),('comparison 0.52','k1_r26s_S52_front')):
    im=Image.open(S+s+'.png').convert('RGB'); k=2.56/3.15; im2=im.resize((round(2720*k),round(1530*k)),Image.LANCZOS)
    cam=json.load(open(S+s+'.json'))['camera']; p=cam['pos']; f=765/np.tan(np.radians(cam['vfovDeg']/2))
    def box(y0,y1,z0,z1,x):
        d=p[0]-x; rr=sorted([765-(y1-p[1])/d*f,765-(y0-p[1])/d*f]); cc=sorted([1360-z0/d*f,1360-z1/d*f]); return tuple(int(round(v*k)) for v in (rr[0],rr[1],cc[0],cc[1]))
    for rn,b in REG: print('%-15s %-12s %s'%(n,rn,stats(im2,box(*b))))

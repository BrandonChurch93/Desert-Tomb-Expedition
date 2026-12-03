import numpy as np, json
from PIL import Image
im=np.asarray(Image.open('references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png').convert('RGB')).astype(float)
top,sole,cx=71,1356,1060.5; H=sole-top
r,g,b=im[...,0],im[...,1],im[...,2]
blue=(b>r+25)&(b>80)&(g>r-10)
out={}
for name,(x0,x1) in {'left':(cx-0.10*H,cx-0.02*H),'right':(cx+0.02*H,cx+0.10*H)}.items():
    rows=[]
    for y in range(top,sole):
        xs=np.nonzero(blue[y,int(x0):int(x1)])[0]
        if len(xs)>=4:
            rows.append((round((sole-y)/H,4), round((xs.mean()+int(x0)-cx)/H,4), round((xs.max()-xs.min())/H,4)))
    # extrema of centre x
    ext=[]
    zs=[q[0] for q in rows]; xsm=np.array([q[1] for q in rows])
    k=7; sm=np.convolve(xsm,np.ones(k)/k,mode='same')
    for i in range(k,len(sm)-k):
        w=sm[i-k:i+k+1]
        if (sm[i]==w.max() or sm[i]==w.min()) and (not ext or abs(zs[i]-ext[-1][0])>0.012):
            ext.append((zs[i],round(float(sm[i]),4)))
    out[name]=ext
    print(name,len(rows),ext)
# colours
for nm,m in (('lapis',blue&(g<b*0.55)),('turq',blue&(g>b*0.8))):
    px=im[top:sole,int(cx-0.1*H):int(cx+0.1*H)][m[top:sole,int(cx-0.1*H):int(cx+0.1*H)]]
    print(nm,len(px),np.median(px,axis=0))
# central strip lines: dark thin columns near centre at z=0.3H
y=int(sole-0.3*H); row=im[y-3:y+3,int(cx-0.04*H):int(cx+0.04*H)].mean(axis=(0,2)); print(np.round(row).astype(int).tolist())

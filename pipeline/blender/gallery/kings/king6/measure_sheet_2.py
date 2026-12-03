# second measuring pass on the sheet (no mark on any picture): outline by row, beard, tower, cap band
import numpy as np, json
from PIL import Image
im=np.asarray(Image.open('references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png').convert('RGB')).astype(float)
top,sole,cx=71,1356,1060.5; H=sole-top
r,g,b=im[...,0],im[...,1],im[...,2]
bg=im[top:top+300, int(cx-0.2*H):int(cx-0.17*H)].reshape(-1,3).mean(0); print('bg',bg)
fig=((r-b)>28)|((np.abs(im-bg).sum(-1))>70)
def span(zf, x0=-0.2, x1=0.2):
    y=int(round(sole-zf*H)); row=fig[y, int(cx+x0*H):int(cx+x1*H)]
    xs=np.nonzero(row)[0]
    if not len(xs): return None
    return ((xs.min()+int(cx+x0*H)-cx)/H, (xs.max()+int(cx+x0*H)-cx)/H)
print('outline half widths, shoulders:')
for zf in (0.74,0.73,0.72,0.715,0.71,0.705,0.70,0.695,0.69,0.68,0.67,0.66,0.64,0.62,0.60):
    s=span(zf); print(zf, None if s is None else (round(s[0],4), round(s[1],4)))
print('tower/cap rows:')
for zf in (0.995,0.99,0.985,0.98,0.97,0.96,0.955,0.95,0.94,0.93,0.925,0.92,0.91,0.905,0.90,0.895,0.89,0.87,0.85,0.84,0.83):
    s=span(zf,-0.1,0.1); print(zf, None if s is None else (round(s[0],4), round(s[1],4), round(s[1]-s[0],4)))
# merlons: runs of figure pixels along the top rows
for zf in (0.996,0.992,0.975,0.966,0.945,0.935):
    y=int(round(sole-zf*H)); row=fig[y, int(cx-0.07*H):int(cx+0.07*H)].astype(int)
    d=np.diff(np.concatenate([[0],row,[0]])); st=np.nonzero(d==1)[0]; en=np.nonzero(d==-1)[0]
    print('runs',zf,[(round((a-0.07*H)/H,4),round((e-0.07*H)/H,4)) for a,e in zip(st,en) if e-a>3])
# foot rows
print('feet:')
for zf in (0.11,0.10,0.094,0.09,0.085,0.08,0.07,0.06,0.05,0.04,0.03,0.02,0.01,0.004):
    s=span(zf); print(zf, None if s is None else (round(s[0],4), round(s[1],4), round(s[1]-s[0],4)))
# beard: texture measure -- local contrast high on the beard; use the luminance edge density between x
lum=im.mean(-1)
gx=np.abs(np.diff(lum,axis=1))
print('beard (rough: columns where fine texture is dense):')
for zf in (0.78,0.77,0.76,0.75,0.74,0.73,0.72,0.715,0.71,0.705):
    y=int(round(sole-zf*H)); band=gx[y-4:y+5, int(cx-0.08*H):int(cx+0.08*H)].mean(0)
    k=9; sm=np.convolve(band,np.ones(k)/k,mode='same'); xs=np.nonzero(sm>9.0)[0]
    print(zf, None if not len(xs) else (round((xs.min()-0.08*H)/H,4), round((xs.max()-0.08*H)/H,4), round((xs.max()-xs.min())/H,4)))

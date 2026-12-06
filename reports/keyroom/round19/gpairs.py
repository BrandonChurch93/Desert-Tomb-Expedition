# Round 19, git-ignored: gameplay film stills side by side, unmarked (mid-close, jam, mid-reopen), whole view at half size and the far door at full size.
from PIL import Image
S='out/work/stills/keyroom_r19g_%s_%s.png'; O='out/work/keyroom_r19/look/'
box={'fit':(1380,560,1820,1240),'test':(1560,400,2140,1360)}
for cam in ('fit','test'):
    ims=[Image.open(S%(p,cam)).convert('RGB') for p in ('half','jam0','reopen')]
    w=Image.new('RGB',(1360*3+16,765),(0,0,0))
    for i,im in enumerate(ims): w.paste(im.resize((1360,765),Image.LANCZOS),(i*1368,0))
    w.save(O+'gameplay_%s_midclose_jam_midreopen.png'%cam)
    b=box[cam]; cw,ch=b[2]-b[0],b[3]-b[1]
    d=Image.new('RGB',(cw*3+16,ch),(0,0,0))
    for i,im in enumerate(ims): d.paste(im.crop(b),(i*(cw+8),0))
    d.save(O+'gameplay_fardoor_%s_midclose_jam_midreopen.png'%cam)
    # MEASURED: mean absolute difference of the far door's box, mid-close against mid-reopen (0..255)
    a,c=ims[0].crop(b),ims[2].crop(b); pa,pc=a.tobytes(),c.tobytes()
    print(cam,'far door box, mid-close vs mid-reopen, mean abs diff',round(sum(abs(x-y) for x,y in zip(pa,pc))/len(pa),2))

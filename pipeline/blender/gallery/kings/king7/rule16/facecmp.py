import sys
from PIL import Image
G='/home/user/workspace/dte/out/work/king7_G/'; t=sys.argv[1]
a=Image.open(G+t+'_a.png'); te=Image.open('/home/user/workspace/dte/out/work/king7_goon/te_k7.png'); b=Image.open(G+t+'_b.png')
box=(238,130,498,440)
x=a.crop(box).resize((650,775),Image.LANCZOS); y=te.crop(box).resize((650,775),Image.LANCZOS)
bw,bh=b.size; z=b.crop((int(bw*0.22),int(bh*0.03),int(bw*0.72),int(bh*0.33))); z=z.resize((int(z.width*775/z.height),775),Image.LANCZOS)
w=Image.new('RGB',(1300+z.width,775)); w.paste(x,(0,0)); w.paste(y,(650,0)); w.paste(z,(1300,0)); w.save(G+t+'_face_cmp.png')

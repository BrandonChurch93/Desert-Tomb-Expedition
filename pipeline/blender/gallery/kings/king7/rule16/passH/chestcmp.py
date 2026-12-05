import sys
from PIL import Image
G='/home/user/workspace/dte/out/work/'; t=sys.argv[1]; src=sys.argv[2] if len(sys.argv)>2 else G+'king7_G/'
a=Image.open(src+t+'_a.png'); te=Image.open(G+'king7_goon/te_k7.png')
box=(220,380,520,560)
x=te.crop(box).resize((900,540),Image.LANCZOS); y=a.crop(box).resize((900,540),Image.LANCZOS)
w=Image.new('RGB',(1800,540)); w.paste(x,(0,0)); w.paste(y,(900,0)); w.save(G+'king7_H/'+t+'_chest_cmp.png')

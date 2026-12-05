import sys
from PIL import Image
G='/home/user/workspace/dte/out/work/'; t=sys.argv[1]; src=G+(sys.argv[2] if len(sys.argv)>2 else 'king7_H/')
a=Image.open(src+t+'_a.png'); te=Image.open(G+'king7_goon/te_k7.png'); b=Image.open(src+t+'_b.png')
box=(282,262,452,402)
x=te.crop(box).resize((765,630),Image.LANCZOS); y=a.crop(box).resize((765,630),Image.LANCZOS)
bw,bh=b.size; z=b.crop((341,236,501,376)); z=z.resize((int(z.width*630/z.height),630),Image.LANCZOS)
w=Image.new('RGB',(1530+z.width,630)); w.paste(x,(0,0)); w.paste(y,(765,0)); w.paste(z,(1530,0)); w.save(G+'king7_H/'+t+'_lowface.png'); print(w.size, b.size)

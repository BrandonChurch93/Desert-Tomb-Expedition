import sys
from PIL import Image
G='/home/user/workspace/dte/out/work/'; t=sys.argv[1]
te=Image.open(G+'king7_goon/te_k7.png'); a=Image.open(G+'king7_H/'+t+'_a.png'); b=Image.open(G+'king7_H/'+t+'_b.png')
x=te.crop((282,215,452,385)).resize((680,680),Image.LANCZOS); y=a.crop((279,215,449,385)).resize((680,680),Image.LANCZOS)
hb=b.crop((331,226,511,406)).resize((680,680),Image.LANCZOS)
w=Image.new('RGB',(2040,680)); w.paste(x,(0,0)); w.paste(y,(680,0)); w.paste(hb,(1360,0)); w.save(G+'king7_H/'+t+'_head.png')

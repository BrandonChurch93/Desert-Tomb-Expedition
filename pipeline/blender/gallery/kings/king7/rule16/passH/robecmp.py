import sys
from PIL import Image
G='/home/user/workspace/dte/out/work/'
te=Image.open(G+'king7_goon/te_k7.png')
t=te.crop((398,800,495,960)).resize((97*5,160*5),Image.LANCZOS)
ims=[Image.open(p) for p in sys.argv[2:]]
w=Image.new('RGB',(485+500*len(ims),800)); w.paste(t,(0,0))
for i,im in enumerate(ims): w.paste(im.crop((1395,810,1495,970)).resize((500,800),Image.LANCZOS),(485+500*i,0))
w.save(sys.argv[1])

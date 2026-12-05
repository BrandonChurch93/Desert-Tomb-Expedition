import sys
from PIL import Image
G='/home/user/workspace/dte/out/work/'
te=Image.open(G+'king7_goon/te_k7.png'); box=(1250,296,1430,476)
ims=[Image.open(p) for p in sys.argv[2:]]
t=te.crop((282,215,452,385)).resize((640,640),Image.LANCZOS)
w=Image.new('RGB',(640*(1+len(ims)),640)); w.paste(t,(0,0))
for i,im in enumerate(ims): w.paste(im.crop(box).resize((640,640),Image.LANCZOS),(640*(i+1),0))
w.save(sys.argv[1])

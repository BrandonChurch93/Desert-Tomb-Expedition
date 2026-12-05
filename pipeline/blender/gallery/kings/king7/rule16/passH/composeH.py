# usage: compose.py <tag>  -> side-by-side composites, unmarked, under out/work/king7_H/attach/
import sys, os, hashlib, shutil
from PIL import Image
T=sys.argv[1]; G="/home/user/workspace/dte/out/work/king7_H/"; S="/home/user/workspace/dte/out/work/stills/"; R="/home/user/workspace/dte/references/approved/"
A=G+"attach/"; os.makedirs(A,exist_ok=True)
def side(a,b,out,h=1530):
    a=a.convert("RGB"); b=b.convert("RGB")
    a=a.resize((int(a.width*h/a.height),h),Image.LANCZOS); b=b.resize((int(b.width*h/b.height),h),Image.LANCZOS)
    w=Image.new("RGB",(a.width+b.width,h)); w.paste(a,(0,0)); w.paste(b,(a.width,0)); w.save(out); return out
c=Image.open(S+"gallery.king7.close.film.2720x1530.png"); te=Image.open("/home/user/workspace/dte/out/work/king7_goon/te_k7.png")
side(c,te,A+f"king7_{T}_close_beside_T-E.png")
side(Image.open(S+"gallery.look.film.2720x1530.png"),Image.open(R+"Desert Tomb Expedition - R2 1B - 2720x1530.png"),A+f"king7_{T}_look_beside_LOOK.png",1020)
side(Image.open(S+"gallery.test.film.2720x1530.png"),Image.open(R+"Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png"),A+f"king7_{T}_test_beside_S08.png",1020)
for v in ("gallery.king7.close","gallery.look","gallery.test"):
    src=S+v+".film.2720x1530.png"; dst=A+f"king7_{T}_{v}.film.2720x1530.png"; shutil.copyfile(src,dst)
    print(hashlib.sha256(open(src,"rb").read()).hexdigest(), "out/work/stills/"+v+".film.2720x1530.png", hashlib.sha256(open(dst,"rb").read()).hexdigest()==hashlib.sha256(open(src,"rb").read()).hexdigest())

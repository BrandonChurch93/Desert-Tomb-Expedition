# Makes look copies of the scene pictures: the picture untouched, downscaled to 1600 wide,
# with a ruler in a margin OUTSIDE the picture edge (ticks in full-size pixels). Nothing is drawn on the picture.
import json, sys
from PIL import Image, ImageDraw, ImageFont
REPO="/home/user/workspace/repos/Desert-Tomb-Expedition"
inv=json.load(open(f"{REPO}/planning/Desert Tomb Expedition - World Inventory.json"))
idx={p['code']:p for p in inv['picture_index']}
def path(code): p=idx[code]; return f"{REPO}/{p['folder']}/{p['file']}"
def look(code, crop=None, outw=1600):
    im=Image.open(path(code)).convert("RGB")
    x0,y0,w,h=crop if crop else (0,0,im.width,im.height)
    im=im.crop((x0,y0,x0+w,y0+h)); s=outw/w
    im=im.resize((outw,round(h*s)),Image.LANCZOS)
    M=44; out=Image.new("RGB",(im.width+2*M,im.height+2*M),(255,255,255)); out.paste(im,(M,M))
    d=ImageDraw.Draw(out); f=ImageFont.load_default()
    step=100 if w>1400 else 50
    for X in range((x0//step+1)*step if x0%step else x0, x0+w+1, step):
        px=M+(X-x0)*s; big=(X%(2*step)==0)
        for yy in ((M-(14 if big else 7),M-1),(M+im.height+1,M+im.height+(14 if big else 7))): d.line([(px,yy[0]),(px,yy[1])],fill=(0,0,0))
        if big: d.text((px-10,2),str(X),fill=(0,0,0),font=f); d.text((px-10,M+im.height+18),str(X),fill=(0,0,0),font=f)
    for Y in range((y0//step+1)*step if y0%step else y0, y0+h+1, step):
        py=M+(Y-y0)*s; big=(Y%(2*step)==0)
        for xx in ((M-(14 if big else 7),M-1),(M+im.width+1,M+im.width+(14 if big else 7))): d.line([(xx[0],py),(xx[1],py)],fill=(0,0,0))
        if big: d.text((2,py-5),str(Y),fill=(0,0,0),font=f); d.text((M+im.width+16,py-5),str(Y),fill=(0,0,0),font=f)
    name=f"look/{code}"+(f"_{x0}_{y0}_{w}_{h}" if crop else "")+".jpg"
    out.save(name,quality=88); return name
if __name__=="__main__":
    for a in sys.argv[1:]:
        parts=a.split(":"); print(look(parts[0], tuple(int(v) for v in parts[1].split(",")) if len(parts)>1 else None))

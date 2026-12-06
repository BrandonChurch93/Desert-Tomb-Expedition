# Round 26, git-ignored: clips from the frames the live loop drew. No lines, marks or labels. 15 frames a second = 4 ticks a frame
# at 60 ticks a second, so each clip plays at the walk's own speed.
import json, os, subprocess, sys, glob
from PIL import Image
R='out/work/keyroom_r26/run/'; V='out/work/keyroom_r26/view/'
def frame(tag,n):
    for e in ('png','jpg'):
        p=R+'%s/f%04d.%s'%(tag,n,e)
        if os.path.exists(p): return p
    return None
def enc(name, images, fps, size):
    p=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%size,'-r',str(fps),'-i','-','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',V+name],stdin=subprocess.PIPE)
    k=0
    for im in images: p.stdin.write(im.tobytes()); k+=1
    p.stdin.close(); p.wait(); print(name,k,'frames',os.path.getsize(V+name),'bytes')
def one(tag,upto=None):
    F=json.load(open(R+tag+'/result.json'))['frames']
    for f in F:
        if upto is not None and f[0]>upto: break
        p=frame(tag,f[0])
        if p: yield f, Image.open(p).convert('RGB')
what=sys.argv[1]
if what=='single':
    tag=sys.argv[2]; upto=int(sys.argv[3]) if len(sys.argv)>3 else None
    enc('clip-live-%s-1360x764.mp4'%tag,(im.crop((0,0,1360,764)) for f,im in one(tag,upto)),15,(1360,764))
if what=='side':
    a,b=sys.argv[2],sys.argv[3]  # left, right; paired by tick, then by nearest place and heading
    A=list(one(a)); B={}
    FB=json.load(open(R+b+'/result.json'))['frames']
    def gen():
        used=[]
        for f,im in A:
            best=min(FB,key=lambda g:(abs(g[3]-f[3])+abs(g[2]-f[2])+abs(g[4]-f[4]), abs(g[0]-f[0])))
            if abs(best[3]-f[3])+abs(best[2]-f[2])+abs(best[4]-f[4])>1e-3: continue
            p=frame(b,best[0])
            if not p: continue
            used.append((f[0],f[1],best[0],best[1]))
            w=Image.new('RGB',(1360,382)); w.paste(im.resize((680,382),Image.LANCZOS),(0,0)); w.paste(Image.open(p).convert('RGB').resize((680,382),Image.LANCZOS),(680,0)); yield w
        json.dump(used,open(V+'clip-side-pairs.json','w'))
        print('paired frames',len(used),'same tick',sum(1 for u in used if u[1]==u[3]))
    enc('clip-live-side-%s-left-%s-right-1360x382.mp4'%(a,b),gen(),15,(1360,382))

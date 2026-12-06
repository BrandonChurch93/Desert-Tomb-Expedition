# Round 26, git-ignored: one stand at the run's starting place (z -75.895, facing the opening), each picture drawn by the live loop.
# Live play against the canned hands mount; the mount's light and its meshes apart. The posts' treated faces = the pixels the
# posts' flag moves at this same place (frame 0 pair of the live run). Nothing is drawn on a picture.
import json, numpy as np, re
from PIL import Image
src=open('out/work/keyroom_r23/who23.py').read(); exec(re.search(r"def lab_l\(rgb\):.*?(?=\n\S)", src, re.S).group(0))
D='out/work/keyroom_r26/run/hands/'; R=json.load(open(D+'result.json'))
def load(f): return np.asarray(Image.open(f).convert('RGB')).astype(np.float64)
o=load('out/work/keyroom_r26/run/live/f0000.other.png'); m=load('out/work/keyroom_r26/run/live/f0000.png')
posts=np.abs(o-m).max(axis=2)>4; W=o.shape[1]; left=np.zeros_like(posts); left[:, :W//2]=posts[:, :W//2]; right=posts&~left
print('posts treated faces at this place: %d px in the picture-left half (the post at +x), %d px in the right half (the post at -x)'%(left.sum(),right.sum()))
P={h['name']:load(D+'f%04d.png'%h['frame']) for h in R['hands']}
for h in R['hands']:
    s=h['state']; print('%s: frame %d tick %d; hands mesh shown %s; torch mesh shown %s; flame light %.3f shown %s; stand-in light %s'%(h['name'],h['frame'],h['tick'],s['handsMesh']['shown'],s['torchMesh']['shown'],s['handsFlameLight']['intensity'],s['handsFlameLight']['shown'],'never made' if s['standInLight'] is None else s['standInLight']))
def cmp(a,b):
    A=P[a]; B=P[b]; mv=np.abs(A-B).max(axis=2)>4; La=lab_l(A); Lb=lab_l(B)
    print('%s -> %s: moved over 4 of 255 %.3f %%; on the posts faces: +x post L %.1f to %.1f, -x post L %.1f to %.1f; posts-face pixels moved %d of %d; clipped-channel pixels on posts faces %d to %d; whole picture L %.1f to %.1f'%(a,b,100*mv.mean(),La[left].mean(),Lb[left].mean(),La[right].mean(),Lb[right].mean(),(mv&posts).sum(),posts.sum(),((A>=250).any(axis=2)&posts).sum(),((B>=250).any(axis=2)&posts).sum(),La.mean(),Lb.mean()))
on='posts-flag-on/'; off='posts-flag-off/'
cmp(on+'live-as-played',on+'after-unmount')
cmp(on+'live-as-played',on+'canned-mount-light-and-mesh')
cmp(on+'live-as-played',on+'canned-mount-light-only-meshes-hidden-by-harness')
cmp(on+'live-as-played',on+'canned-mount-mesh-only-light-zeroed-by-harness')
if off+'live-as-played' in P:
    cmp(off+'live-as-played',on+'live-as-played')
    cmp(off+'canned-mount-light-and-mesh',on+'canned-mount-light-and-mesh')
    cmp(off+'live-as-played',off+'canned-mount-light-and-mesh')

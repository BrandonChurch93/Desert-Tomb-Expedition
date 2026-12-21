"""diff27.py <view> <still A> <still B> [glb of B]: round 27, what changed between two stills of one camera (nothing drawn or written as a picture).
Pixels whose largest channel differs by more than 4 and more than 12 levels (of 255): inside the lower lip-to-chin place (that state's triangles laid through the camera,
grown by 6 pixels) and outside it in the whole frame; the outside's box. Two builds of one state give the noise floor."""
import sys, json, numpy as np
from scipy import ndimage
_a = sys.argv; sys.argv = ['x', 'none']
exec(open('/home/user/workspace/dte/out/work/king1/lip27.py').read().split("view = sys.argv[1]")[0])
view, SA, SB = _a[1], _a[2], _a[3]; glb = _a[4] if len(_a) > 4 else INST
cam = LOOK if view == 'look' else json.load(open(S + SB + '.json'))['camera']
cam = {'pos': cam['pos'], 'lookAt': cam['lookAt'], 'vfovDeg': cam['vfovDeg']}
a = np.asarray(Image.open(S + SA + '.png').convert('RGB')).astype(int); b = np.asarray(Image.open(S + SB + '.png').convert('RGB')).astype(int); D = np.abs(a - b).max(-1); H, W = D.shape
P, F = place(glb); c, r, zc, f = project(P, cam, W, H)
from PIL import ImageDraw
m = Image.new('1', (W, H), 0); dr = ImageDraw.Draw(m)
for t in F: dr.polygon([(c[t[0]], r[t[0]]), (c[t[1]], r[t[1]]), (c[t[2]], r[t[2]])], fill=1)
m = ndimage.binary_dilation(np.asarray(m), iterations=6)
o = {'view': view, 'A': SA, 'B': SB, 'place_pixels': int(m.sum()), 'inside_over4': int((D[m] > 4).sum()), 'inside_over12': int((D[m] > 12).sum()), 'inside_max': int(D[m].max()),
     'outside_over4': int((D[~m] > 4).sum()), 'outside_over12': int((D[~m] > 12).sum()), 'outside_max': int(D[~m].max()), 'outside_pixels': int((~m).sum())}
ys, xs = np.nonzero((D > 12) & ~m)
o['outside_over12_box'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None
print(json.dumps(o))
open('/home/user/workspace/dte/out/work/king1/r24/diff27.jsonl', 'a').write(json.dumps(o) + '\n')

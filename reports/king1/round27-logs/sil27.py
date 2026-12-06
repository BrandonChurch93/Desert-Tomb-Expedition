"""sil27.py <glb A> <glb B>: round 27, the figure's outline by code (nothing drawn on a picture). Every triangle of both files is laid through each camera
at twice the still's size (5440 x 3060); the two filled outlines are compared: pixels that differ, and where on the statue they lie."""
import sys, json, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
CAMS = {'gallery.look': {'pos': [0, -2.014, -71.277], 'lookAt': [0, -0.918, -81.217], 'vfovDeg': 61.84},
        'head': {'pos': [1.5, 0.16, -75.4], 'lookAt': [-3.85, 0.16, -75.4], 'vfovDeg': 15.5},
        'head34': {'pos': [0.532, 0.16, -72.331], 'lookAt': [-3.85, 0.16, -75.40], 'vfovDeg': 15.5},
        'headside': {'pos': [-3.35, 0.16, -73.43], 'lookAt': [-3.70, 0.16, -75.40], 'vfovDeg': 41.0}}
W, H = 5440, 3060


def mask(glb, cam):
    j, prims = load_glb(glb)
    im = Image.new('1', (W, H), 0); dr = ImageDraw.Draw(im)
    p = np.array(cam['pos'], float); l = np.array(cam['lookAt'], float)
    fw = l - p; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (H / 2) / np.tan(np.radians(cam['vfovDeg'] / 2))
    for d in prims:
        P = d['POSITION'].astype(np.float64); q = P - p; zc = q @ fw
        c = W / 2 + f * (q @ rt) / zc; r = H / 2 - f * (q @ up) / zc
        for t in d['I']:
            if zc[t].min() <= 0.05: continue
            dr.polygon([(c[t[0]], r[t[0]]), (c[t[1]], r[t[1]]), (c[t[2]], r[t[2]])], fill=1)
    return np.asarray(im)


out = {}
for n, cam in CAMS.items():
    a, b = mask(sys.argv[1], cam), mask(sys.argv[2], cam)
    d = a != b; ys, xs = np.nonzero(d)
    out[n] = {'figure_pixels_at_2x': int(a.sum()), 'differ_at_2x': int(d.sum()), 'box_at_still_scale': [float(xs.min() / 2), float(ys.min() / 2), float(xs.max() / 2), float(ys.max() / 2)] if d.sum() else None}
    print(n, json.dumps(out[n]))
json.dump(out, open('/home/user/workspace/dte/out/work/king1/r24/sil27.json', 'w'), indent=1)

"""clay32.py <name> : the clay sheet (clay_maps/king_left1_orm.png: occlusion 255, roughness 235, metal 0) with trial treatment <name> laid in by its own factor
(treated / untreated occlusion of maps32/<name> against maps30/M2_205), nothing else changed; writes maps32/<name>clay/ (albedo and normal are links to clay_maps). Trial, not installed."""
import sys, os, json, hashlib, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
W = '/home/user/workspace/dte/out/work/king1/'; n = sys.argv[1]; D = W + 'maps32/%sclay/' % n
u = np.asarray(Image.open(W + 'maps30/M2_205/king_left1_orm.png').convert('RGB')).astype(np.float64)[..., 0]
t = np.asarray(Image.open(W + 'maps32/%s/king_left1_orm.png' % n).convert('RGB')).astype(np.float64)[..., 0]
c = np.asarray(Image.open(W + 'clay_maps/king_left1_orm.png').convert('RGB')).copy()
if c.shape[:2] != u.shape: sys.exit('sizes differ: clay %s, gold %s' % (c.shape, u.shape))
ch = t != u; new = c.copy(); new[..., 0][ch] = np.clip(np.round(c[..., 0][ch] * t[ch] / np.maximum(u[ch], 1)), 0, 255).astype(np.uint8)
if os.statvfs(W).f_bavail * os.statvfs(W).f_frsize < 600e6 + 1e6: sys.exit('not written: free room under reserve')
os.makedirs(D, exist_ok=True)
for m in ('albedo', 'normal'):
    p = D + 'king_left1_%s.png' % m
    if not os.path.lexists(p): os.symlink(W + 'clay_maps/king_left1_%s.png' % m, p)
Image.fromarray(new).save(D + 'king_left1_orm.png', optimize=True)
b = open(D + 'king_left1_orm.png', 'rb').read()
j = {'what': 'clay sheet (occlusion 255, roughness 235, metal 0) with the treatment %s laid in by its own factor (treated / untreated occlusion), nothing else changed' % n,
     'texels_changed': int(ch.sum()), 'other_channels_equal': bool((new[..., 1:] == c[..., 1:]).all()), 'occlusion_changed_q10_50_90': [float(x) for x in np.percentile(new[..., 0][ch], [10, 50, 90])], 'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}
json.dump(j, open(D + 'clay.json', 'w'), indent=1); print(json.dumps(j))

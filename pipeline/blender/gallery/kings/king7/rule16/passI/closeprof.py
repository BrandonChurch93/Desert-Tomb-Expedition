"""What the hall's cameras see of the outline, by code, no picture saved: the mesh drawn as a filled shape from the close view's place
(eye [-0.90,-1.75,-74.50] to [3.65,-0.95,-75.40], 50 degrees) and from T-E's frame; breadth of each row over the figure's height in
that view, at the same shares of the height, beside T-E's own. Also the mesh's breadth (across) and depth (front to back) by height.
usage: closeprof.py <verts.npz> ..."""
import sys, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_I')
_a, sys.argv = sys.argv[1:], sys.argv[:1]
import silh, silh2
def cam_mask(v, f, loc, tgt, fov_v, res=(2720, 1530)):
    loc, tgt = np.array(loc, float), np.array(tgt, float)
    fw = tgt - loc; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 0, 1.0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    d = v - loc; x, y, z = d @ rt, d @ up, d @ fw
    fo = (res[1] / 2) / np.tan(np.radians(fov_v) / 2)
    col = res[0] / 2 + fo * x / z; row = res[1] / 2 - fo * y / z
    im = Image.new('L', res, 0); dr = ImageDraw.Draw(im); P = np.stack([col, row], 1)
    for t in f:
        dr.polygon([tuple(P[t[0]]), tuple(P[t[1]]), tuple(P[t[2]])], fill=255)
    return np.asarray(im) > 127
def prof(m):
    rows = np.nonzero(m.any(1))[0]; top, bot = rows[0], rows[-1]; hp = bot - top + 1.0
    def at(s):
        r = int(round(bot - s * hp)); w = [np.ptp(np.nonzero(m[q])[0]) + 1 for q in range(r - 2, r + 3) if m[q].any()]
        return float(np.median(w)) / hp if w else float('nan')
    return at, hp
S = [0.95, 0.90, 0.88, 0.86, 0.84, 0.82, 0.80, 0.78, 0.76, 0.74, 0.72, 0.70, 0.66, 0.62, 0.58, 0.54, 0.50, 0.45, 0.40, 0.35, 0.30, 0.25, 0.20, 0.15, 0.11, 0.08, 0.04]
te = silh2.runs(silh.mask_te(silh.TE), 367)
print('share of the height: ' + ' '.join('%5.2f' % s for s in S))
print('T-E (its own frame):  ' + ' '.join('%5.3f' % float(np.nanmedian(te['O'][int(1350 - s * 1210) - 2:int(1350 - s * 1210) + 3])) for s in S))
for a in _a:
    d = np.load(a); v = d['v'].astype(float); f = d['f']
    at, hp = prof(silh2.mesh_mask(a)); print('%-22s' % (a.split('/')[-1][:14] + ' T-E frame') + ' '.join('%5.3f' % at(s) for s in S))
    at, hp = prof(cam_mask(v, f, (-0.90, 74.50, -1.75), (3.65, 75.40, -0.95), 50.0)); print('%-22s' % (a.split('/')[-1][:14] + ' close ') + ' '.join('%5.3f' % at(s) for s in S), ' (%.0f px tall)' % hp)
    at, hp = prof(cam_mask(v, f, (0.047, 70.048, -1.911), (-0.011, 80.006, -1.001), 56.35)); print('%-22s' % (a.split('/')[-1][:14] + ' look ') + ' '.join('%5.3f' % at(s) for s in S), ' (%.0f px tall)' % hp)
    z0 = v[:, 2].min(); H = v[:, 2].max() - z0
    print('%-22s' % 'mesh across / H' + ' '.join('%5.3f' % (np.ptp(v[np.abs((v[:, 2] - z0) / H - s) < 0.006][:, 1]) / H) for s in S))
    print('%-22s' % 'mesh depth / H' + ' '.join('%5.3f' % (np.ptp(v[np.abs((v[:, 2] - z0) / H - s) < 0.006][:, 0]) / H) for s in S))

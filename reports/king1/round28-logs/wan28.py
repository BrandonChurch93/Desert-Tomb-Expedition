"""wan28.py: round 28, state W (fists shorter along their rods) against the control C, by numbers only (no picture written).
Stills: whole-frame pixel difference (count over 4 and over 12 levels of 255 in any channel, largest, the box that holds every pixel over 12).
Walk: the same per frame, and each state's seconds per frame as the render logs give them (last column)."""
import sys, json, os, numpy as np
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'; W = '/home/user/workspace/dte/out/work/king1/'
def d(a, b):
    A = np.asarray(Image.open(S + a + '.png').convert('RGB')).astype(int); B = np.asarray(Image.open(S + b + '.png').convert('RGB')).astype(int)
    if A.shape != B.shape: return {'A': a, 'B': b, 'error': 'sizes differ %s %s' % (A.shape, B.shape)}
    m = np.abs(A - B).max(2); ys, xs = np.nonzero(m > 12)
    return {'A': a, 'B': b, 'size': [A.shape[1], A.shape[0]], 'over4': int((m > 4).sum()), 'over12': int((m > 12).sum()), 'max': int(m.max()),
            'box_over12': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None, 'share_over12_pct': round(100.0 * (m > 12).mean(), 3)}
def times(s):
    p = W + 'r28_walk_%s.log' % s; t = []
    for l in open(p):
        f = l.split()
        if len(f) >= 5 and f[0].endswith('.png'):
            try: t.append(float(f[-1]))
            except ValueError: pass
    return t
out = {'stills': [], 'walk': []}
for v in ('look', 'head', 'front'):
    if os.path.exists(S + 'k1_r28_W_%s.png' % v) and os.path.exists(S + 'k1_r28_C_%s.png' % v):
        o = d('k1_r28_C_' + v, 'k1_r28_W_' + v); out['stills'].append(o); print(json.dumps(o))
n = int(sys.argv[1]) if len(sys.argv) > 1 else 0
for i in range(n):
    if os.path.exists(S + 'k1_r28w_W_%02d.png' % i): out['walk'].append(d('k1_r28w_C_%02d' % i, 'k1_r28w_W_%02d' % i))
if out['walk']:
    a = lambda f: np.array([r[f] for r in out['walk']], float); bx = [r['box_over12'] for r in out['walk'] if r['box_over12']]
    print('walk C vs W, %d frames: over4 mean %.0f max %d; over12 mean %.0f max %d (share of frame mean %.3f%%); largest %d; box of all over12: x %d..%d, y %d..%d' % (
        len(out['walk']), a('over4').mean(), a('over4').max(), a('over12').mean(), a('over12').max(), a('share_over12_pct').mean(), a('max').max(),
        min(b[0] for b in bx), max(b[2] for b in bx), min(b[1] for b in bx), max(b[3] for b in bx)))
for s in ('C', 'W', 'S', 'U'):
    if os.path.exists(W + 'r28_walk_%s.log' % s):
        t = times(s)
        if t: out.setdefault('seconds_per_frame', {})[s] = t; print('walk %s: %d frames, seconds a frame mean %.2f, least %.1f, most %.1f' % (s, len(t), np.mean(t), min(t), max(t)))
json.dump(out, open(W + 'r24/wan28.json', 'w'), indent=1)

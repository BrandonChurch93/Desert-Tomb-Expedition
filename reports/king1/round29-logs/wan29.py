"""wan29.py <state A> <state B> [more B ...]: round 29, a state against another by numbers only (no picture written). A and B are C, W (round 28's stills and walk,
drawn by the same tree in the king's part: see the notes) or WA, WB2, WAB (round 29's).
Stills (look, front, eye): whole-frame pixel difference (count over 4 and over 12 levels of 255 in any channel, largest, the box that holds every pixel over 12).
Walk: the same for each of the 20 frames; and each state's seconds a frame and load seconds as the render logs and still records give them."""
import sys, json, os, numpy as np
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'; W = '/home/user/workspace/dte/out/work/king1/'
R = lambda s: 'r28' if s in ('C', 'W') else 'r29'
def d(a, b):
    A = np.asarray(Image.open(S + a + '.png').convert('RGB')).astype(int); B = np.asarray(Image.open(S + b + '.png').convert('RGB')).astype(int)
    if A.shape != B.shape: return {'A': a, 'B': b, 'error': 'sizes differ %s %s' % (A.shape, B.shape)}
    m = np.abs(A - B).max(2); ys, xs = np.nonzero(m > 12)
    return {'A': a, 'B': b, 'size': [A.shape[1], A.shape[0]], 'over4': int((m > 4).sum()), 'over12': int((m > 12).sum()), 'max': int(m.max()),
            'box_over12': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None, 'share_over12_pct': round(100.0 * (m > 12).mean(), 3)}
def times(s):
    p = W + '%s_walk_%s.log' % (R(s), s); t = []
    if not os.path.exists(p): return t
    for l in open(p):
        f = l.split()
        if len(f) >= 5 and f[0].endswith('.png'):
            try: t.append(float(f[-1]))
            except ValueError: pass
    return t
a = sys.argv[1]; out = {}
for b in sys.argv[2:]:
    o = {'stills': [], 'walk': []}
    for v in ('look', 'front'):
        pa, pb = 'k1_%s_%s_%s' % (R(a), a, v), 'k1_%s_%s_%s' % (R(b), b, v)
        if os.path.exists(S + pa + '.png') and os.path.exists(S + pb + '.png'): r = d(pa, pb); o['stills'].append(r); print(json.dumps(r))
    pa, pb = 'k1_r29e_' + a, 'k1_r29e_' + b
    if os.path.exists(S + pa + '.png') and os.path.exists(S + pb + '.png'): r = d(pa, pb); o['stills'].append(r); print(json.dumps(r))
    for i in range(20):
        pa, pb = 'k1_%sw_%s_%02d' % (R(a), a, i), 'k1_%sw_%s_%02d' % (R(b), b, i)
        if os.path.exists(S + pa + '.png') and os.path.exists(S + pb + '.png'): o['walk'].append(d(pa, pb))
    if o['walk']:
        f = lambda k: np.array([r[k] for r in o['walk']], float); bx = [r['box_over12'] for r in o['walk'] if r['box_over12']]
        print('walk %s vs %s, %d frames: over4 mean %.0f max %d; over12 mean %.0f max %d (share of frame mean %.3f%%); largest %d; box of all over12: x %d..%d, y %d..%d' % (
            a, b, len(o['walk']), f('over4').mean(), f('over4').max(), f('over12').mean(), f('over12').max(), f('share_over12_pct').mean(), f('max').max(),
            min(x[0] for x in bx), max(x[2] for x in bx), min(x[1] for x in bx), max(x[3] for x in bx)))
    out[a + '_vs_' + b] = o
sec = {}
for s in sys.argv[1:]:
    t = times(s)
    if t: sec[s] = t; print('walk %s: %d frames, seconds a frame mean %.2f, least %.1f, most %.1f' % (s, len(t), np.mean(t), min(t), max(t)))
    for v in ('look', 'front'):
        p = S + 'k1_%s_%s_%s.json' % (R(s), s, v)
        if os.path.exists(p):
            j = json.load(open(p)); print('  %s %s: %s' % (s, v, {k: j[k] for k in j if any(w in k.lower() for w in ('second', 'load', 'codehash', 'sample'))}))
out['seconds_per_frame'] = sec
json.dump(out, open(W + 'r24/wan29_%s.json' % '_'.join(sys.argv[1:]), 'w'), indent=1)

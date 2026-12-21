"""lip27.py <view|torch> <name=still[@glb]> ... : round 27, the lower lip-to-chin place by numbers only (nothing is drawn on a picture).
For each still: the skin's triangles of that state's own glb that lie in the place (height -0.160..-0.1155 m, within 36 mm of the middle line, the front skin, facing the camera)
are laid through the still's own camera; inside that mask: L* (median, 99th, max), the L* step per pixel (Sobel/8: 99th, max, share of pixels over 6 = 'hard'),
and where the brightest 2 per cent lie on the statue (height, distance off the middle line), found by laying each triangle's own heights into the picture.
view = head, head34, headside (front.mjs's cameras, read from the still's json), look (the engine's gallery camera), torch (name=<prefix>: every frame of torch27.mjs, each with its own camera)."""
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, weld, components
R = '/home/user/workspace/dte/'; S = R + 'out/work/stills/'; CZ = -75.4
INST = R + 'out/work/king1/shape27/C/king_left1.glb'   # the installed file, taken from git (the chain swaps the one under public/ while it renders)
LOOK = {'pos': [0, -2.014, -71.277], 'lookAt': [0, -0.918, -81.217], 'vfovDeg': 61.84}
Y0, Y1, A = -0.160, -0.1155, 0.036


def lstar(path):
    a = np.asarray(Image.open(path).convert('RGB'), np.float64) / 255
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    Y = lin @ np.array([0.2126, 0.7152, 0.0722])
    return np.where(Y > 0.008856, 116 * np.cbrt(Y) - 16, 903.3 * Y)


def project(P, cam, W, H):
    p = np.array(cam['pos'], float); l = np.array(cam['lookAt'], float)
    fw = l - p; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
    q = P - p; zc = q @ fw; f = (H / 2) / np.tan(np.radians(cam['vfovDeg'] / 2))
    return W / 2 + f * (q @ rt) / zc, H / 2 - f * (q @ up) / zc, zc, f


_cache = {}
def place(glb):
    if glb not in _cache:
        j, prims = load_glb(glb); d = prims[0]; P, I, N = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64)
        _, wid = weld(P); lab = components(wid[I], int(wid.max()) + 1)[wid]; a = np.abs(P[:, 2] - CZ)
        nose = int(np.argmax(np.where((a < 0.01) & (P[:, 1] > -0.06) & (P[:, 1] < -0.02), P[:, 0], -99))); skin = lab == lab[nose]
        v = skin & (a < A) & (P[:, 1] > Y0) & (P[:, 1] < Y1) & (P[:, 0] > -3.585)
        F = I[v[I].all(1)]
        _cache[glb] = (P, F)
    return _cache[glb]


def measure(still, glb, cam):
    L = lstar(S + still + '.png'); H, W = L.shape
    P, F = place(glb)
    c, r, zc, f = project(P, cam, W, H)
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); cen = P[F].mean(1)
    F = F[(fn * (np.array(cam['pos']) - cen)).sum(1) > 0]
    mask = np.zeros((H, W), bool); ym = np.zeros((H, W)); zm = np.zeros((H, W))
    for t in F:
        x, y = c[t], r[t]
        c0, c1, r0, r1 = int(np.floor(x.min())), int(np.ceil(x.max())) + 1, int(np.floor(y.min())), int(np.ceil(y.max())) + 1
        if c0 < 0 or r0 < 0 or c1 > W or r1 > H: continue
        gx, gy = np.meshgrid(np.arange(c0, c1) + 0.0, np.arange(r0, r1) + 0.0)
        den = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if abs(den) < 1e-9: continue
        w0 = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / den
        w1 = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / den
        w2 = 1 - w0 - w1; ins = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
        sub = (slice(r0, r1), slice(c0, c1))
        mask[sub] |= ins
        ym[sub] = np.where(ins, w0 * P[t[0], 1] + w1 * P[t[1], 1] + w2 * P[t[2], 1], ym[sub])
        zm[sub] = np.where(ins, w0 * (P[t[0], 2] - CZ) + w1 * (P[t[1], 2] - CZ) + w2 * (P[t[2], 2] - CZ), zm[sub])
    gm = np.hypot(ndimage.sobel(L, 0), ndimage.sobel(L, 1)) / 8
    inner = ndimage.binary_erosion(mask, iterations=1) if mask.sum() > 400 else mask
    Lm, Gm = L[mask], gm[inner]
    thr = np.percentile(Lm, 98); hot = mask & (L >= thr); wgt = L[hot] - thr + 1e-3
    mmpx = float(np.median(zc[F.ravel()]) / f * 1000)
    return {'pixels': int(mask.sum()), 'mm_per_px': round(mmpx, 2), 'L_med': round(float(np.median(Lm)), 1), 'L_p99': round(float(np.percentile(Lm, 99)), 1), 'L_max': round(float(Lm.max()), 1),
            'step_p99': round(float(np.percentile(Gm, 99)), 2), 'step_max': round(float(Gm.max()), 2), 'hard_pct': round(float((Gm > 6).mean() * 100), 2),
            'step_p99_per_mm': round(float(np.percentile(Gm, 99) / mmpx), 2),
            'hot_y': round(float((ym[hot] * wgt).sum() / wgt.sum()), 4), 'hot_z': round(float((zm[hot] * wgt).sum() / wgt.sum()), 4), 'hot_y_spread_mm': round(float(ym[hot].std() * 1000), 1)}


view = sys.argv[1]; out = {'view': view, 'states': {}}
keys = ['pixels', 'mm_per_px', 'L_med', 'L_p99', 'L_max', 'step_p99', 'step_max', 'hard_pct', 'step_p99_per_mm', 'hot_y', 'hot_z', 'hot_y_spread_mm']
if view != 'torch':
    print('view', view); print('%-10s' % 'state' + ''.join('%11s' % k[:10] for k in keys))
    for a in sys.argv[2:]:
        n, s = a.split('='); s, _, g = s.partition('@'); g = g or INST
        cam = LOOK if view == 'look' else json.load(open(S + s + '.json'))['camera']
        cam = {'pos': cam['pos'], 'lookAt': cam['lookAt'], 'vfovDeg': cam['vfovDeg']}
        o = measure(s, g, cam); out['states'][n] = dict(o, still=s)
        print('%-10s' % n + ''.join('%11s' % o[k] for k in keys))
else:
    for a in sys.argv[2:]:
        n, s = a.split('='); s, _, g = s.partition('@'); g = g or INST
        fr = json.load(open(S + s + '.json'))['frames']; rows = []
        print('torch pass', n); print('%-6s %8s' % ('frame', 'cam z') + ''.join('%11s' % k[:10] for k in keys))
        for q in fr:
            cam = q['camera']; o = measure('%s_%02d' % (s, q['i']), g, {'pos': cam['pos'], 'lookAt': cam['lookAt'], 'vfovDeg': cam['vfovDeg']}); rows.append(dict(o, i=q['i'], z=q['z']))
            print('%-6d %8.3f' % (q['i'], q['z']) + ''.join('%11s' % o[k] for k in keys))
        hy = np.array([r_['hot_y'] for r_ in rows]); hz = np.array([r_['hot_z'] for r_ in rows]); lm = np.array([r_['L_max'] for r_ in rows]); l99 = np.array([r_['L_p99'] for r_ in rows]); sp = np.array([r_['step_p99'] for r_ in rows])
        jump = np.hypot(np.diff(hy), np.diff(hz)) * 1000
        summ = {'frames': len(rows), 'hot_jump_mm_max': round(float(jump.max()), 1), 'hot_jump_mm_median': round(float(np.median(jump)), 1), 'hot_jump_at_frame': int(np.argmax(jump)) + 1,
                'L_p99_frame_to_frame_max': round(float(np.abs(np.diff(l99)).max()), 1), 'L_p99_range': [float(l99.min()), float(l99.max())], 'L_max_range': [float(lm.min()), float(lm.max())],
                'step_p99_max': float(sp.max()), 'step_p99_mean': round(float(sp.mean()), 2), 'hard_pct_max': float(max(r_['hard_pct'] for r_ in rows)), 'hard_pct_mean': round(float(np.mean([r_['hard_pct'] for r_ in rows])), 2)}
        print('  summary', json.dumps(summ)); out['states'][n] = {'frames': rows, 'summary': summ}
json.dump(out, open('/home/user/workspace/dte/out/work/king1/r24/lip27_%s.json' % (view if len(sys.argv) < 99 else view), 'w'), indent=1)

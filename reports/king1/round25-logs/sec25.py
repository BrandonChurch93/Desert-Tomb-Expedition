# sec25.py <glb> : round 25, by code from the mesh: level cuts (in plan) and upright cuts through the face's front skin; prints millimetres behind the cut's foremost point
# and the skin's turn from straight ahead in degrees, so that the cheek's turn into the jaw can be read as numbers.
import sys, numpy as np, glbio
j, p = glbio.load(sys.argv[1]); P = p[0]['POSITION'].astype(float); I = p[0]['I']; CZ = -75.4
def cut(axis, val, other, lo, hi, step):
    a = P[I][:, :, axis] - val
    m = (a.min(1) < 0) & (a.max(1) > 0); T = P[I[m]]; a = a[m]
    pts = []
    for k in range(3):
        i0, i1 = k, (k + 1) % 3
        s = (a[:, i0] * a[:, i1]) < 0
        t = a[s, i0] / (a[s, i0] - a[s, i1])
        pts.append(T[s, i0] + t[:, None] * (T[s, i1] - T[s, i0]))
    pts = np.concatenate(pts)
    u = pts[:, other] - (CZ if other == 2 else 0)
    xs = []
    for c in np.arange(lo, hi + 1e-9, step):
        s = np.abs(u - c) < step * 0.5
        xs.append(pts[s, 0].max() if s.any() else np.nan)
    return np.arange(lo, hi + 1e-9, step), np.array(xs)
def row(tag, u, x):
    d = (np.nanmax(x) - x) * 1e3
    turn = np.degrees(np.arctan2(-np.gradient(x, u), 1.0))
    print(tag); print('   at mm   ', ' '.join('%6.0f' % (v * 1e3) for v in u)); print('   behind mm', ' '.join('%6.1f' % v for v in d)); print('   turn deg ', ' '.join('%6.1f' % v for v in turn))
for y in (-0.06, -0.10, -0.14, -0.17, -0.19):
    u, x = cut(1, y, 2, 0.0, 0.15, 0.01); row('in plan at height %.2f (across from the middle line; turn = from straight ahead toward the side)' % y, u, x)
for z in (0.0, 0.04, 0.08, 0.11):
    u, x = cut(2, CZ + z, 1, -0.24, -0.06, 0.01); row('upright cut %.2f m from the middle line (by height; turn = from straight ahead, + looks up, - looks down)' % z, u, -x if False else x)

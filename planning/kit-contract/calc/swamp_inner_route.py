# One-off look (not a kept measurement): by which route do the few pixels of inner rooms
# come into the straight line of sight of the Swamp's LOOK camera?
import sys, numpy as np, math
src = open('<manager's machine>/kitgen/calc/stop1_sight.py').read()
head = src.split("\nHOME = P['area']")[0]
sys.argv = ['x', 'swamp', '<manager's machine>/repos/Swamp-Temple-Expedition']
exec(head)
g = AREAS['2']
cam = [c for c in g['cameras'] if 'R2 A2' in c['picture']][0]
ids, dist = render(cam)
p, f, r, u, F = basis(cam)
for area in ('6', '7a', '8'):
    m = AREA_OF[ids] == area
    ys_, xs_ = np.nonzero(m)
    print('area', area, 'pixels', int(m.sum()), 'x', xs_.min(), xs_.max(), 'y', ys_.min(), ys_.max())
    # where do those rays cross the plane z = -2.0 (the top blocks and the tree stand about there)
    X = (xs_ + 0.5 - W / 2) / F
    Y = (H / 2 - (ys_ + 0.5)) / F
    d = f[None, :] + X[:, None] * r[None, :] + Y[:, None] * u[None, :]
    for zplane in (16.4, 0.0, -2.0):
        t = (zplane - p[2]) / d[:, 2]
        q = p[None, :] + t[:, None] * d
        print('   at z = %5.1f: x from %.2f to %.2f, y from %.2f to %.2f' % (zplane, q[:, 0].min(), q[:, 0].max(), q[:, 1].min(), q[:, 1].max()))
    names = {}
    for v in np.unique(ids[m]):
        names[SOLIDS[v]['name']] = (int((ids == v).sum()), SOLIDS[v]['c'].tolist(), (SOLIDS[v]['h'] * 2).tolist())
    print('   ', names)

#!/usr/bin/env python3
"""Swamp log run: which starts from the sill get a body past the three swinging logs and the piers.
CALCULATED from world/layout.json figures; not run in a build. Top view (x across the corridor, z along it).
Body: a circle of radius bodyWidth/2. Logs: boxes that swing in x. Walls and piers: fixed boxes."""
import math, sys
R = 0.2            # half of walk.bodyWidthM
V = 1.3            # walk.walkSpeedMps
A = 0.8            # swing to each side
T = 3.0            # there and back
LOGS = [(-2.4, 0), (-4.4, 1), (-6.4, 2)]   # centre z, index (each opposite to the one before)
HALF_Z = 0.8       # log 1.6 long
WALL = 1.25        # wall faces at x = +-1.25 (corridor 2.5 wide)
PIER = (1.10, 1.25, -7.7, -7.2)            # right pier: x0, x1, z0, z1 (left one mirrored)
def circle_box(cx, cz, x0, x1, z0, z1, r):
    px = min(max(cx, x0), x1); pz = min(max(cz, z0), z1)
    return (cx - px) ** 2 + (cz - pz) ** 2 < r * r - 1e-12
def pos_on(path, d):
    for (x0, z0), (x1, z1) in zip(path, path[1:]):
        L = math.hypot(x1 - x0, z1 - z0)
        if d <= L: 
            f = d / L if L else 0
            return x0 + f * (x1 - x0), z0 + f * (z1 - z0)
        d -= L
    return path[-1]
def length(path): return sum(math.hypot(b[0]-a[0], b[1]-a[1]) for a, b in zip(path, path[1:]))
def run(path, half_x, piers=True, dt=0.002, ds=0.01, phase=0.0, amp=A, period=T):
    ok = []
    Ltot = length(path)
    n = int(round(period / ds))
    for k in range(n):
        s = k * ds; t = 0.0; hit = None
        while t * V <= Ltot:
            x, z = pos_on(path, t * V)
            if abs(x) + R > WALL + 1e-9 and z < -1.0: hit = 'wall'; break
            if piers:
                x0, x1, z0, z1 = PIER
                if circle_box(x, z, x0, x1, z0, z1, R) or circle_box(x, z, -x1, -x0, z0, z1, R): hit = 'pier'; break
            for cz, i in LOGS:
                lx = amp * math.sin(2 * math.pi * (s + t) / period + phase + i * math.pi)
                if circle_box(x, z, lx - half_x, lx + half_x, cz - HALF_Z, cz + HALF_Z, R): hit = 'log%d' % (i + 1); break
            if hit: break
            t += dt
        ok.append(hit is None)
    # longest unbroken cyclic run
    best = 0; cur = 0
    for v in ok + ok:
        cur = cur + 1 if v else 0
        best = max(best, cur)
    best = min(best, n)
    return best * ds, sum(ok) * ds
def lane(xw, xin=None, z_in0=-6.95, z_in1=-7.2, start=(0.0, -0.6)):
    p = [start, (xw, -1.4)]
    if xin is None: p += [(xw, -8.2)]
    else: p += [(xw, z_in0), (xin, z_in1), (xin, -7.95), (0.0, -9.0)]
    return p
if __name__ == '__main__':
    print('axis, no piers            :', run([(0, -0.6), (0, -8.2)], 0.225, piers=False))
    for xw in (1.05, 1.0, 0.9, 0.8):
        print(f'straight x={xw}, piers off :', run(lane(xw), 0.225, piers=False))
    print('straight x=1.05, spikes, piers off:', run(lane(1.05), 0.325, piers=False))
    print('straight x=0.90 (clears pier), piers on:', run(lane(0.90), 0.225), ' spikes:', run(lane(0.90), 0.325))
    for z0, z1 in ((-6.95, -7.2), (-6.8, -7.1), (-7.0, -7.25), (-6.6, -7.0)):
        print(f'wall 1.05 then step in to 0.90 between z {z0} and {z1}:', run(lane(1.05, 0.90, z0, z1), 0.225), ' spikes:', run(lane(1.05, 0.90, z0, z1), 0.325))

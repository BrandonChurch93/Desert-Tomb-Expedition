#!/usr/bin/env python3
"""Swamp log run, second calculation (sixth check): the logs with their spikes.
CALCULATED from world/layout.json and world/inventory.json figures; not run in a build.
Top view. Body: a circle of radius 0.2 (walk.bodyWidthM 0.4). A log with spikes of reach s is a box
0.45 + 2 s wide; its length is 1.6 (spikes taken as standing round the log, not on its two ends),
and 1.6 + 2 s where the line says 'ends too'.
Prints the longest unbroken run of starts that get through (seconds), for starts 0.01 s apart."""
import math, itertools
from logs_pass import circle_box, pos_on, length, lane, R, V, WALL, PIER
T = 3.0
LOGZ = [-2.4, -4.4, -6.4]
def run(path, half_x, half_z=0.8, phases=(0.0, math.pi, 2 * math.pi), amp=0.8, ds=0.01, dt=0.004, v=V, logz=None):
    logz = LOGZ if logz is None else logz
    Ltot = length(path); n = int(round(T / ds)); ok = []
    pts = []
    t = 0.0
    while t * v <= Ltot:
        pts.append((t,) + pos_on(path, t * v)); t += dt
    # wall and pier are the same for every start
    for (t, x, z) in pts:
        if abs(x) + R > WALL + 1e-9 and z < -1.0: return 0.0
        x0, x1, z0, z1 = PIER
        if circle_box(x, z, x0, x1, z0, z1, R) or circle_box(x, z, -x1, -x0, z0, z1, R): return 0.0
    near = [[(t, x, z) for (t, x, z) in pts if cz - half_z - R <= z <= cz + half_z + R] for cz in logz]
    for k in range(n):
        s = k * ds; hit = False
        for i, cz in enumerate(logz):
            for (t, x, z) in near[i]:
                lx = amp * math.sin(2 * math.pi * (s + t) / T + phases[i])
                if circle_box(x, z, lx - half_x, lx + half_x, cz - half_z, cz + half_z, R): hit = True; break
            if hit: break
        ok.append(not hit)
    best = cur = 0
    for val in ok + ok:
        cur = cur + 1 if val else 0; best = max(best, cur)
    return min(best, n) * ds
def best_phase(path, half_x, half_z=0.8, amp=0.8):
    # tune the phase of logs 2 and 3 against log 1, in steps of 0.05 s
    best = (0.0, None)
    steps = [i * 0.05 for i in range(int(T / 0.05))]
    for a in steps:
        for b in steps:
            w = run(path, half_x, half_z, (0.0, 2 * math.pi * a / T, 2 * math.pi * b / T), amp, ds=0.02, dt=0.01)
            if w > best[0]: best = (w, (a, b))
    a, b = best[1]
    return run(path, half_x, half_z, (0.0, 2 * math.pi * a / T, 2 * math.pi * b / T), amp), best[1]
if __name__ == '__main__':
    straight = lane(0.90)
    step = lane(1.05, 0.90, -6.6, -7.0)
    print('walk speed', V, 'm/s; body radius', R)
    for s in (0.0, 0.10, 0.15, 0.20, 0.25):
        hx = 0.225 + s
        reach = 0.8 + hx
        print(f'spikes {s:.2f} m: log {2*hx:.2f} wide; at full swing its side is {WALL - reach:+.3f} m from the wall')
        print('   straight line 0.90 from the axis, layout phases :', run(straight, hx), ' ends too:', run(straight, hx, 0.8 + s))
        print('   wall 1.05, step in between z -6.6 and -7.0      :', run(step, hx), ' ends too:', run(step, hx, 0.8 + s))
    print('one log alone (the most any phase can give):')
    for s in (0.0, 0.10, 0.15, 0.20, 0.25):
        hx = 0.225 + s
        w = run(straight, hx, phases=(0.0,), logz=[-2.4])
        w2 = run(step, hx, phases=(0.0,), logz=[-6.4])
        print(f'   spikes {s:.2f}: straight {w}; the third log alone on the step-in line {w2}')
    print('phases tuned (logs 2 and 3 against log 1, steps of 0.05 s), spikes 0.15:')
    for name, path in (('straight 0.90', straight), ('wall then step in', step)):
        print('  ', name, best_phase(path, 0.375))
    print('swing brought in, spikes 0.15, layout phases:')
    for amp in (0.8, 0.75, 0.7, 0.65, 0.6):
        print(f'   swing {amp:.2f}: straight {run(straight, 0.375, amp=amp)}  step in {run(step, 0.375, amp=amp)}')

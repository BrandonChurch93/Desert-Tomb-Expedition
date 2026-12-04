#!/usr/bin/env python3
"""The seventh pass: the wave against the boat's line out. Reads the layout, prints the fixed points.
Usage: wave.py <layout.json> [ratio] [birth front z] [birth boat metre]"""
import json, math, sys
L = json.load(open(sys.argv[1]))
ratio = float(sys.argv[2]) if len(sys.argv) > 2 else 2.1
z0 = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
mb = float(sys.argv[4]) if len(sys.argv) > 4 else 1.2
a9 = [a for a in L['areas'] if a['id'] == '9'][0]
boat = [s for s in a9['solids'] if s['name'] == 'Flat boat, waiting'][0]
line = [(p[0], p[2]) for p in boat['line']]
half = boat['size'][2] / 2
seg = [math.dist(line[i], line[i+1]) for i in range(len(line)-1)]
total = sum(seg)
def at(m):
    m = max(0, min(total, m)); i = 0
    while i < len(seg)-1 and m > seg[i]: m -= seg[i]; i += 1
    t = m / seg[i]; a, b = line[i], line[i+1]
    return (a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)
def front(m): return z0 + ratio * (m - mb) if m >= mb else None
print('boat line', [round(s, 3) for s in seg], 'total', round(total, 3))
cum = 0
for i, s in enumerate(seg):
    cum += s; print('  metre', round(cum, 2), 'at', line[i+1])
for m in (0, 1.2, 5, 10.5, 13.86, 16.86, 19.5, 21.0, 21.66, 25, 30, total):
    x, z = at(m); f = front(m)
    print(f'm {m:6.2f}  t {m/1.3:5.1f} s  centre x {x:5.2f} z {z:6.2f}  temple-side end z {z-half:6.2f}  front {"-" if f is None else round(f,2)}  off the end {"-" if f is None else round(z-half-f,2)}')
# where the front meets the temple-side end, and where it leaves the far end
lo, hi = mb, total
for name, off in (('meets the temple-side end', -half), ('leaves the far end', half)):
    a, b = mb, total + 30
    for _ in range(60):
        mid = (a+b)/2
        zz = at(mid)[1] + off
        if front(mid) < zz: a = mid
        else: b = mid
    print(name, 'at m', round(a, 2), 't', round(a/1.3, 1), 's, z', round(front(a), 2))

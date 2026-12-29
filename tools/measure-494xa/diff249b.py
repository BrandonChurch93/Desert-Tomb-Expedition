#!/usr/bin/env python3
# Job 494xa, LIST 249: per piece, mean and max of the per-frame mean absolute grey difference (0-255, at 640x360) between two film check copies, and brightness.
# Usage: diff249b.py <older.mp4> <newer.mp4> "name:first-last,name:first-last"; frames outside the named ranges are summed as "all other".
import subprocess, sys
import numpy as np
a, b, spec = sys.argv[1], sys.argv[2], sys.argv[3]
W, H = 640, 360
def frames(f):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=area,format=gray', '-vsync', '0', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    while True:
        d = p.stdout.read(W * H)
        if len(d) < W * H: break
        yield np.frombuffer(d, np.uint8).astype(np.int16)
diff = []; ma = []; mb = []; big = []
for x, y in zip(frames(a), frames(b)):
    dd = np.abs(x - y)
    diff.append(float(dd.mean())); ma.append(float(x.mean())); mb.append(float(y.mean())); big.append(float((dd > 24).mean() * 100))
diff = np.array(diff); ma = np.array(ma); mb = np.array(mb); big = np.array(big)
rest = np.ones(len(diff), bool)
for part in spec.split(','):
    name, r = part.split(':'); s, e = [int(v) for v in r.split('-')]
    rest[s:e+1] = False
    print(f'{name}: frames {s}-{e} | mean diff {diff[s:e+1].mean():.2f} max {diff[s:e+1].max():.2f} | share of picture changed by over 24 grey: mean {big[s:e+1].mean():.2f} % max {big[s:e+1].max():.2f} % | brightness {ma[s:e+1].mean():.1f} -> {mb[s:e+1].mean():.1f}')
if rest.any(): print(f'all other ({int(rest.sum())} frames): mean diff {diff[rest].mean():.2f} max {diff[rest].max():.2f} | share changed by over 24 grey: mean {big[rest].mean():.3f} % max {big[rest].max():.2f} % | brightness {ma[rest].mean():.1f} -> {mb[rest].mean():.1f}')

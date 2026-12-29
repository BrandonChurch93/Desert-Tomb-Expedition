#!/usr/bin/env python3
# Job 494xa, LIST 249: per-frame mean absolute grey difference (0-255) between two film check copies, at 320x180, and the frame ranges where they differ.
# Usage: diff249.py <older.mp4> <newer.mp4> [threshold, default 3.0]
import subprocess, sys
import numpy as np
a, b = sys.argv[1], sys.argv[2]; th = float(sys.argv[3]) if len(sys.argv) > 3 else 3.0
W, H = 320, 180
def frames(f):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=area,format=gray', '-vsync', '0', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    while True:
        d = p.stdout.read(W * H)
        if len(d) < W * H: break
        yield np.frombuffer(d, np.uint8).astype(np.int16)
diff = []; ma = []; mb = []
for x, y in zip(frames(a), frames(b)):
    diff.append(float(np.abs(x - y).mean())); ma.append(float(x.mean())); mb.append(float(y.mean()))
diff = np.array(diff); ma = np.array(ma); mb = np.array(mb)
print('frames compared', len(diff), '| threshold', th, '| frames over it', int((diff > th).sum()), '| median diff', round(float(np.median(diff)), 2))
runs = []; s = None
for i, v in enumerate(diff > th):
    if v and s is None: s = i
    if not v and s is not None: runs.append((s, i - 1)); s = None
if s is not None: runs.append((s, len(diff) - 1))
merged = []
for r in runs:
    if merged and r[0] - merged[-1][1] <= 30: merged[-1] = (merged[-1][0], r[1])
    else: merged.append(r)
for s, e in merged:
    print(f'differ: frames {s}-{e} ({e - s + 1} frames, {s/60:.3f}-{(e+1)/60:.3f} s) | mean diff {diff[s:e+1].mean():.1f} | brightness older {ma[s:e+1].mean():.1f} -> newer {mb[s:e+1].mean():.1f}')
out = diff.copy()
for s, e in merged: out[s:e+1] = 0
print('outside those ranges: max diff', round(float(out.max()), 2), 'mean', round(float(out.mean()), 3))

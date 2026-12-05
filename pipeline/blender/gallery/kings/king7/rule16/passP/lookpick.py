"""pass P, small faults: what part of the mesh lies at a place of the look film? The clay's vertices (world, z up) are projected by
code through the look camera (engine eye (0,-2.014,-71.277) to (0,-0.918,-81.217), 61.84 degrees; engine (x,y,z) = world (x,z,-y));
the nearest vertices to the given picture place are named (height as share of H, across from the axis, depth). No mark, no picture.
usage: lookpick.py <verts.npz> <col> <row> [radius px]"""
import sys, numpy as np
z = np.load(sys.argv[1]); v = z['v'].astype(float); col, row = float(sys.argv[2]), float(sys.argv[3]); rad = float(sys.argv[4]) if len(sys.argv) > 4 else 8.0
eye, tgt, fov, W, Hh = np.array([0.0, 71.277, -2.014]), np.array([0.0, 81.217, -0.918]), 61.84, 2720, 1530
fw = tgt - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 0, 1.0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
fo = (Hh / 2) / np.tan(np.radians(fov) / 2); d = v - eye; dep = d @ fw
c = W / 2 + fo * (d @ rt) / dep; r = Hh / 2 - fo * (d @ up) / dep
print('the figure on the look picture: columns %.0f to %.0f, rows %.0f to %.0f' % (c.min(), c.max(), r.min(), r.max()))
m = np.hypot(c - col, r - row) < rad
idx = np.nonzero(m)[0]; idx = idx[np.argsort(dep[idx])][:12]
for i in idx:
    print('  vertex %6d at picture (%.0f, %.0f) depth %.3f m: height %.4f H, across %+.4f H (x %.3f), front-back y %.3f' % (i, c[i], r[i], dep[i], (v[i, 2] + 2.8) / 3.5, (v[i, 1] - 75.4) / 3.5, v[i, 0], v[i, 1]))

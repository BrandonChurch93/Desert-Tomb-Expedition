"""pass O: widths of the figure at given heights, straight from the clay try's mesh (npz of world vertices: x depth, y across,
z up; soles at z -2.8, H 3.5 m). Orthographic, no picture: the widest pair of vertices within 0.004 H of each height.
usage: meshrows.py <verts.npz> <rows of H ...>"""
import sys, numpy as np
v = np.load(sys.argv[1])['v']; H = 3.5; zl = (v[:, 2] + 2.8) / H
for r in [float(a) for a in sys.argv[2:]]:
    m = np.abs(zl - r) < 0.004
    print('%.3f H: across %.4f H (%.4f to %.4f of the axis 75.4), depth %.4f H' % (r, (v[m, 1].max() - v[m, 1].min()) / H, (v[m, 1].min() - 75.4) / H, (v[m, 1].max() - 75.4) / H, (v[m, 0].max() - v[m, 0].min()) / H))

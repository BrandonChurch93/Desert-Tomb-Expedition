"""pass O, step 1: which frame is right for the jaw's rows, by code (no picture, no marks).
The rows (headrows.py) put the mesh into T-E's frame: a camera 14 m before the axis, level with 0.4835 H (the picture's middle row).
The unmarked head pair used clay view g: a camera 14 m before the axis, level with 0.865 H. A point d before the axis and z above
a camera's level shows at z * D / (D - d): so the same point stands at different heights in the two frames. Prints, for landmarks of
the head, the height each frame shows (share of H) and the difference.  usage: frames.py <verts.npz>"""
import sys, numpy as np
d = np.load(sys.argv[1]); v = d['v'].astype(float); z0, z1 = v[:, 2].min(), v[:, 2].max(); H = z1 - z0
low = v[v[:, 2] < z0 + 0.3 * H]; cx, cy = np.median(low[:, 0]), np.median(low[:, 1]); D = 14.0
zz = (v[:, 2] - z0) / H; lat = (v[:, 1] - cy) / H; fwd = (cx - v[:, 0])
def show(name, i):
    dd = fwd[i]; h = zz[i]
    ha = 0.4835 + (h - 0.4835) * D / (D - dd); hg = 0.865 + (h - 0.865) * D / (D - dd)
    wa = abs(lat[i]) * D / (D - dd)
    print('%-34s mesh %.4f H, %.3f m before the axis: T-E frame %.4f, head-level frame %.4f, difference %+.4f H' % (name, h, dd, ha, hg, ha - hg))
mid = np.abs(lat) < 0.010
k = np.nonzero(mid & (zz > 0.795) & (zz < 0.830))[0]; show("chin's front (mid strip)", k[np.argmax(fwd[k])])
k = np.nonzero(mid & (zz > 0.835) & (zz < 0.875))[0]; show("nose's tip (mid strip)", k[np.argmax(fwd[k])])
for r in (0.835, 0.825, 0.815):
    k = np.nonzero((np.abs(zz - r) < 0.002) & (np.abs(lat) < 0.07))[0]; show("outline's widest point, row %.3f" % r, k[np.argmax(np.abs(lat[k]))])
k = np.nonzero((zz > 0.84) & (zz < 0.90))[0]; show("ear's outermost point", k[np.argmax(np.abs(lat[k]))])

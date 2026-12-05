"""Mid-line profile of the face from the clay step's vertices (<tag>_verts.npz): how far the skin stands before the neck's front, row by row. No picture.
usage: midprofile.py <verts.npz> [half width in H, default 0.004]"""
import sys, numpy as np
v = np.load(sys.argv[1])["v"].astype(float); hw = float(sys.argv[2]) if len(sys.argv) > 2 else 0.004
z0, z1 = v[:, 2].min(), v[:, 2].max(); H = z1 - z0
low = v[v[:, 2] < z0 + 0.3 * H]; cy = np.median(low[:, 1])
# the figure faces -x: the front is the least x
head = v[(v[:, 2] > z0 + 0.78 * H) & (v[:, 2] < z0 + 0.93 * H)]
cy = 0.5 * (head[:, 1].min() + head[:, 1].max())
m = head[np.abs(head[:, 1] - cy) < hw * H]
ref = None
for f in np.arange(0.900, 0.783, -0.003):
    b = m[(m[:, 2] >= z0 + (f - 0.0015) * H) & (m[:, 2] < z0 + (f + 0.0015) * H)]
    if not len(b): continue
    x = b[:, 0].min()
    if ref is None: ref = x
    print(f"{f:.3f} H  front {-(x - ref) / H:+.4f} H")

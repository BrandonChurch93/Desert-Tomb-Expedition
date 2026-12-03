"""King 7, round 9: the ridge across the foot form's front, read from the mesh (geom.npz of a build) at the sheet's columns.

python3 measure_foot_ridge_mesh.py [build folder]  ->  prints, and writes FOOT_RIDGE.md beside the sheet's numbers (sheet_foot_top.json)

On each column the mesh is cut by the upright plane at that distance from the axis; the front's profile is the foremost point of
the cut at every 0.001 H of height; the ridge is the height between 0.012 and 0.036 H at which the profile turns most (the change
of direction over 0.003 H to each side).
"""
import json
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
d = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "out", "work", "king7")
g = np.load(os.path.join(d, "geom.npz"))
v = g["verts"].astype(float)
H = 3.5
z0 = v[:, 2].min()
x, y, z = v[:, 0] / H, v[:, 1] / H, (v[:, 2] - z0) / H
sheet = {round(a, 3): r for a, r, _ in json.load(open(os.path.join(HERE, "sheet_foot_top.json")))["ridge"]}
t3 = v[g["tris"]]  # (n, 3, 3)
t3 = np.stack([t3[:, :, 0] / H, t3[:, :, 1] / H, (t3[:, :, 2] - z0) / H], axis=2)
t3 = t3[(t3[:, :, 2].min(axis=1) < 0.075)]


def section(a):
    """The front's profile on the plane across = a: for every 0.001 H of height, the foremost point of the mesh there."""
    pts = []
    for tri in t3[(t3[:, :, 0].min(axis=1) <= a) & (t3[:, :, 0].max(axis=1) >= a)]:
        cut = []
        for i in range(3):
            p, q = tri[i], tri[(i + 1) % 3]
            if (p[0] - a) * (q[0] - a) <= 0 and p[0] != q[0]:
                u = (a - p[0]) / (q[0] - p[0])
                cut.append(p + (q - p) * u)
        if len(cut) >= 2:
            for u in np.linspace(0, 1, 9):
                c = cut[0] + (cut[1] - cut[0]) * u
                pts.append((c[2], c[1]))
    prof = {}
    for zz, yy in pts:
        k = round(zz, 3)
        prof[k] = min(prof.get(k, 1e9), yy)
    return sorted(prof.items())


rows = []
for a in (-0.075, -0.06, -0.045, -0.03, 0.03, 0.045, 0.06, 0.075):
    prof = section(a)
    best = (0.0, None)
    for i in range(3, len(prof) - 3):
        (za, ya), (zb, yb), (zc, yc) = prof[i - 3], prof[i], prof[i + 3]
        if not 0.012 <= zb <= 0.036:
            continue
        t = abs(math.atan2(yb - ya, zb - za) - math.atan2(yc - yb, zc - zb))
        if best[0] < t < math.radians(90.0):  # a turn over 90 degrees is a jump to another part, not the ridge
            best = (t, zb)
    rows.append((a, sheet.get(round(a, 3)), best[1], math.degrees(best[0])))
out = ["# King 7: the ridge across the foot form's front, sheet against mesh (round 9)", "",
       "Fractions of H. Sheet: `measure_foot_top.py` (the sharpest rise of light). Mesh: `measure_foot_ridge_mesh.py` (where the front's profile turns most).",
       "The sheet's +0.075 column reads the gash, not the ridge.", "",
       "| across | sheet | mesh | mesh minus sheet | the profile's turn (degrees) |", "|---|---|---|---|---|"]
for a, s, mz, t in rows:
    out.append(f"| {a:+.3f} | {s:.4f} | {mz:.4f} | {mz - s:+.4f} | {t:.0f} |" if mz is not None else f"| {a:+.3f} | {s:.4f} | none | | |")
print("\n".join(out))
if len(sys.argv) <= 1:
    open(os.path.join(HERE, "FOOT_RIDGE.md"), "w").write("\n".join(out) + "\n")

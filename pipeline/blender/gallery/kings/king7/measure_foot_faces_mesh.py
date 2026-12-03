"""King 7, round 10: the foot block's faces on the mesh, measured as measure_foot_faces.py measures the sheet.

python3 measure_foot_faces_mesh.py [build folder]   (reads geom.npz; prints one line of JSON)

  corner: at 0.045, 0.060 and 0.075 H the gold's section at that level (the triangles cut by the level); the front face is what
          lies within 0.002 H of the section's foremost point, and the corner's radius is the half width less the front face's
          half width. The left side is the clean one; on the right the gash's columns are left out below 0.07 H, so the right
          reads the radius or more;
  gash:   the vertices within half the gash's breadth of its line against those one to three breadths away: how much further
          back they lie (its depth), and the line's ends as built.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
folder = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, "out", "work", "king7")
g = np.load(os.path.join(folder, "geom.npz"))
v, H = g["verts"], 3.5
cy = float(np.median(v[(v[:, 2] > 0.2 * H) & (v[:, 2] < 0.4 * H), 1]))
out = {"corner": [], "gash": {}}
tr, mt = g["tris"], g["mats"]
tv = v[tr[mt == 0]]  # the gold's triangles


def section(z):
    """the points where the gold's triangles cross the level z"""
    pts = []
    z = z + 2e-4  # a ring of the mesh lies exactly on some levels: cut a hair above it
    lo, hi = tv[:, :, 2].min(axis=1), tv[:, :, 2].max(axis=1)
    for t_ in tv[(lo < z) & (hi > z)]:
        for i in range(3):
            p0, p1 = t_[i], t_[(i + 1) % 3]
            if (p0[2] - z) * (p1[2] - z) < 0:
                pts.append(p0 + (p1 - p0) * (z - p0[2]) / (p1[2] - p0[2]))
    return np.array(pts)


for f in (0.045, 0.060, 0.075):
    s = section(f * H)
    s = s[(s[:, 1] < cy - 0.02 * H) & (np.abs(s[:, 0]) < 0.12 * H) & ~((s[:, 0] > 0.03 * H) & (s[:, 0] < 0.095 * H) & (f < 0.07))]  # not the gash's own cut
    s = np.vstack([s, section(f * H)[(section(f * H)[:, 1] < cy - 0.02 * H) & (np.abs(section(f * H)[:, 0]) > 0.095 * H) & (np.abs(section(f * H)[:, 0]) < 0.12 * H)]]) if False else s
    front = s[s[:, 1] < s[:, 1].min() + 0.002 * H]
    full = section(f * H)
    full = full[(full[:, 1] < cy) & (np.abs(full[:, 0]) < 0.12 * H)]
    out["corner"].append({"height": f, "left": round(float((-full[:, 0].min() + front[:, 0].min()) / H), 4), "right_or_more": round(float((full[:, 0].max() - front[:, 0].max()) / H), 4),
                          "front_face_half": [round(float(-front[:, 0].min() / H), 4), round(float(front[:, 0].max() / H), 4)]})
a, b = np.array([0.0357, 0.0132]) * H, np.array([0.0870, 0.0613]) * H
d = (b - a) / np.linalg.norm(b - a)
s = v[(v[:, 1] < cy - 0.02 * H) & (v[:, 2] < 0.075 * H) & (v[:, 0] > 0)]
p = s[:, [0, 2]] - a
t = np.clip(p @ d, 0, np.linalg.norm(b - a))
dist = np.linalg.norm(p - np.outer(t, d), axis=1)
mid = (t > 0.25 * np.linalg.norm(b - a)) & (t < 0.75 * np.linalg.norm(b - a))
inner, outer = s[mid & (dist < 0.0006 * H)], s[mid & (dist > 0.0042 * H) & (dist < 0.012 * H)]
if len(inner) and len(outer):
    # the face slopes, so compare each cut vertex with the uncut ones at its own height
    dep = [vi[1] - outer[np.argsort(np.abs(outer[:, 2] - vi[2]))[:6], 1].mean() for vi in inner]
    out["gash"] = {"vertices_on_the_line": int(len(inner)), "depth": round(float(np.median(dep)) / H, 4), "depth_deepest": round(float(np.max(dep)) / H, 4),
                   "breadth": round(float(2 * dist[(dist < 0.004 * H) & mid & (s[:, 1] > 0)].max() / H), 4) if False else None}
else:
    out["gash"] = {"vertices_on_the_line": int(len(inner))}
print(json.dumps(out))

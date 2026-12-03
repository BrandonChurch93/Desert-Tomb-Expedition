"""King 7, round 11: how flat the foot block's front face is, measured on the mesh by code.

python3 measure_foot_plane.py [geom.npz ...]   (each a build's geom.npz; prints one line of JSON for each)

The front of the foot block has two faces: the upright band under the ridge and the sloped instep over it. For each, the
vertices of the gold's front-facing triangles are taken inside the flat span (between the rounded upright edges, clear of the
ridge's own rounded edge and of the blend into the hem), a plane is fitted to them by least squares (SVD), and the largest and
the root-mean-square distance from it are given in millimetres. "clear" leaves out the span where round 10 cut the gash into
the mesh (right of 0.030 H), so that the face's own waviness is read apart from the cut.

The plane fits leave the ridge out, and the ridge is where round 10's face wavered. So a second measure runs over the whole
front, ridge and all (0.008 to 0.080 H): the front surface is cut by upright sections at 41 places across the flat span, each
read at 73 heights (the foremost point of the gold there). On a face made of planes every section is the same line; "sections"
gives the largest and the root-mean-square distance, in millimetres along the depth, of any section from the mean section.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
H = 3.5
SPAN = 0.045           # half the flat span measured (fraction of H); the left upright edge begins to round at 0.048 H
BAND = (0.008, 0.028)  # the upright band (fractions of H)
SLOPE = (0.038, 0.080)  # the sloped instep


def plane_dev(p):
    c = p.mean(axis=0)
    _, _, vt = np.linalg.svd(p - c, full_matrices=False)
    d = (p - c) @ vt[2]
    return float(np.abs(d).max() * 1000), float(np.sqrt((d ** 2).mean()) * 1000), [round(float(x), 4) for x in vt[2]]


def measure(path):
    g = np.load(path)
    v, tr, mt = g["verts"], g["tris"], g["mats"]
    tv = v[tr[mt == 0]]
    n = np.cross(tv[:, 1] - tv[:, 0], tv[:, 2] - tv[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    cy = float(np.median(v[(v[:, 2] > 0.2 * H) & (v[:, 2] < 0.4 * H), 1]))
    out = {"file": os.path.relpath(path, REPO), "half_span_H": SPAN}
    for name, (z0, z1) in (("band", BAND), ("slope", SLOPE)):
        for tag, x0, x1 in (("whole", -SPAN, SPAN), ("clear", -SPAN, 0.030)):
            ok = (n[:, 1] < -0.3) & (tv[:, :, 1].max(axis=1) < cy - 0.02 * H)
            ok &= (tv[:, :, 0].min(axis=1) >= x0 * H) & (tv[:, :, 0].max(axis=1) <= x1 * H)
            ok &= (tv[:, :, 2].min(axis=1) >= z0 * H) & (tv[:, :, 2].max(axis=1) <= z1 * H)
            p = np.unique(tv[ok].reshape(-1, 3), axis=0)
            if len(p) < 8:
                out[name + "_" + tag] = None
                continue
            mx, rms, nrm = plane_dev(p)
            out[name + "_" + tag] = {"vertices": int(len(p)), "max_mm": round(mx, 3), "rms_mm": round(rms, 3), "normal": nrm}
    # the sections: the foremost gold at (x, z), for a net of x and z over the whole front
    keep = (tv[:, :, 1].min(axis=1) < cy - 0.02 * H) & (tv[:, :, 2].min(axis=1) < 0.09 * H) & (np.abs(tv[:, :, 0]).min(axis=1) < 0.06 * H) & (n[:, 1] < -0.05)
    t = tv[keep]
    a, b, c = t[:, 0], t[:, 1], t[:, 2]
    den = (b[:, 2] - c[:, 2]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 2] - c[:, 2])
    den = np.where(np.abs(den) < 1e-14, np.nan, den)
    zs = np.linspace(0.008 * H, 0.080 * H, 73)
    for tag, x0, x1 in (("whole", -SPAN, SPAN), ("clear", -SPAN, 0.030)):
        xs = np.linspace(x0 * H, x1 * H, 41)
        Y = np.full((len(xs), len(zs)), np.nan)
        for i, x in enumerate(xs):
            for j, z in enumerate(zs):
                l1 = ((b[:, 2] - c[:, 2]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (z - c[:, 2])) / den
                l2 = ((c[:, 2] - a[:, 2]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (z - c[:, 2])) / den
                l3 = 1 - l1 - l2
                hit = (l1 >= -1e-9) & (l2 >= -1e-9) & (l3 >= -1e-9)
                if hit.any():
                    Y[i, j] = (l1[hit] * a[hit, 1] + l2[hit] * b[hit, 1] + l3[hit] * c[hit, 1]).min()
        d = Y - np.nanmean(Y, axis=0)[None, :]
        out["sections_" + tag] = {"max_mm": round(float(np.nanmax(np.abs(d)) * 1000), 3), "rms_mm": round(float(np.sqrt(np.nanmean(d ** 2)) * 1000), 3),
                                  "read": int(np.isfinite(Y).sum()), "of": int(Y.size)}
    return out


if __name__ == "__main__":
    files = sys.argv[1:] or [os.path.join(REPO, "out", "work", "king7", "geom.npz")]
    for f in files:
        print(json.dumps(measure(f)))

"""The two sight tests of cover_012.py, word for word: the first place a straight sight line meets a box turned about y, or an upright round thing."""
import math
import numpy as np
def hit_box(o, D, centre, size, turn):
    t = math.radians(turn or 0)
    axes = (np.array([math.cos(t), 0, -math.sin(t)]), np.array([0, 1.0, 0]), np.array([math.sin(t), 0, math.cos(t)]))
    oc = o - np.array(centre, float)
    t0 = np.full(len(D), -np.inf); t1 = np.full(len(D), np.inf)
    for axis, h in zip(axes, (size[0] / 2, size[1] / 2, size[2] / 2)):
        oo = oc @ axis; dd = D @ axis
        with np.errstate(divide='ignore', invalid='ignore'):
            a = (-h - oo) / dd; b = (h - oo) / dd
        lo = np.minimum(a, b); hi = np.maximum(a, b)
        par = np.abs(dd) < 1e-12
        lo = np.where(par, -np.inf if abs(oo) <= h else np.inf, lo); hi = np.where(par, np.inf if abs(oo) <= h else -np.inf, hi)
        t0 = np.maximum(t0, lo); t1 = np.minimum(t1, hi)
    return np.where((t1 >= t0) & (t1 > 0), np.maximum(t0, 0), np.inf)
def hit_cyl(o, D, centre, size):
    r = size[0] / 2; h = size[1] / 2
    ox, oz = o[0] - centre[0], o[2] - centre[2]
    qa = D[:, 0] ** 2 + D[:, 2] ** 2; qb = 2 * (ox * D[:, 0] + oz * D[:, 2]); qc = ox * ox + oz * oz - r * r
    disc = qb * qb - 4 * qa * qc
    with np.errstate(divide='ignore', invalid='ignore'):
        sq = np.sqrt(np.where(disc >= 0, disc, 0)); t0 = (-qb - sq) / (2 * qa); t1 = (-qb + sq) / (2 * qa)
    # the round wall, then the two flat ends
    best = np.full(len(D), np.inf)
    for t in (t0, t1):
        y = o[1] + t * D[:, 1]
        ok = (disc >= 0) & (t > 0) & (np.abs(y - centre[1]) <= h)
        best = np.where(ok & (t < best), t, best)
    for cap in (centre[1] - h, centre[1] + h):
        with np.errstate(divide='ignore', invalid='ignore'):
            t = (cap - o[1]) / D[:, 1]
        x = o[0] + t * D[:, 0] - centre[0]; z = o[2] + t * D[:, 2] - centre[2]
        ok = (t > 0) & (x * x + z * z <= r * r)
        best = np.where(ok & (t < best), t, best)
    return best

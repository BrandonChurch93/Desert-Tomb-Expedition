"""Surface of an area's fixed solids, from world/layout.json alone (no Blender).

Two measures, in square metres:
  raw      every face of every box and cylinder whose 'moves' is false, whole
  inside   the same faces cut to the area's bounds box; a face that lies on a bounds plane and
           faces out is dropped. This is the rule build_hall.py uses for the test hall
           (there by whole faces; here faces are cut exactly).
Neither removes faces hidden where two solids touch or a face buried in another solid.
Rotation is three.js order YXZ (turn_y, tilt_x, tilt_z), as build_hall.py reads it.
"""
import math

SEG = 48
EPS = 1e-4


def _rot(s):
    ay = math.radians(s.get("turn_y_deg", 0) or 0)
    ax = math.radians(s.get("tilt_x_deg", 0) or 0)
    az = math.radians(s.get("tilt_z_deg", 0) or 0)
    cy, sy, cx, sx, cz, sz = math.cos(ay), math.sin(ay), math.cos(ax), math.sin(ax), math.cos(az), math.sin(az)
    ry = ((cy, 0, sy), (0, 1, 0), (-sy, 0, cy))
    rx = ((1, 0, 0), (0, cx, -sx), (0, sx, cx))
    rz = ((cz, -sz, 0), (sz, cz, 0), (0, 0, 1))

    def mul(a, b):
        return tuple(tuple(sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)) for i in range(3))
    return mul(mul(ry, rx), rz)


def _faces(s):
    """polygons (lists of points) of the solid, in layout metres"""
    r = _rot(s)
    c = s["centre"]
    x, y, z = s["size"]

    def place(p):
        return tuple(c[i] + r[i][0] * p[0] + r[i][1] * p[1] + r[i][2] * p[2] for i in range(3))
    out = []
    if s["shape"] == "box":
        hx, hy, hz = x / 2, y / 2, z / 2
        for ax, sign in ((0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)):
            h = (hx, hy, hz)
            u, v = [i for i in range(3) if i != ax]
            quad = []
            for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = [0, 0, 0]
                p[ax] = sign * h[ax]
                p[u] = su * h[u]
                p[v] = sv * h[v]
                quad.append(place(p))
            out.append(quad)
    elif s["shape"] == "cylinder":
        ring = [(x / 2 * math.cos(2 * math.pi * i / SEG), z / 2 * math.sin(2 * math.pi * i / SEG)) for i in range(SEG)]
        out.append([place((px, y / 2, pz)) for px, pz in ring])
        out.append([place((px, -y / 2, pz)) for px, pz in ring])
        for i in range(SEG):
            (ax_, az_), (bx_, bz_) = ring[i], ring[(i + 1) % SEG]
            out.append([place((ax_, -y / 2, az_)), place((bx_, -y / 2, bz_)), place((bx_, y / 2, bz_)), place((ax_, y / 2, az_))])
    else:
        raise ValueError(s["shape"])
    return out


def _poly_area(poly):
    if len(poly) < 3:
        return 0.0
    sx = sy = sz = 0.0
    o = poly[0]
    for i in range(1, len(poly) - 1):
        a = [poly[i][k] - o[k] for k in range(3)]
        b = [poly[i + 1][k] - o[k] for k in range(3)]
        sx += a[1] * b[2] - a[2] * b[1]
        sy += a[2] * b[0] - a[0] * b[2]
        sz += a[0] * b[1] - a[1] * b[0]
    return 0.5 * math.sqrt(sx * sx + sy * sy + sz * sz)


def _clip(poly, axis, limit, keep_below):
    out = []
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ia = (a[axis] <= limit + 1e-12) if keep_below else (a[axis] >= limit - 1e-12)
        ib = (b[axis] <= limit + 1e-12) if keep_below else (b[axis] >= limit - 1e-12)
        if ia:
            out.append(a)
        if ia != ib and abs(b[axis] - a[axis]) > 1e-15:
            t = (limit - a[axis]) / (b[axis] - a[axis])
            out.append(tuple(a[k] + t * (b[k] - a[k]) for k in range(3)))
    return out


def area_surface(area):
    lo, hi = area["bounds"]["min"], area["bounds"]["max"]
    raw = inside = 0.0
    for s in area["solids"]:
        if s.get("moves"):
            continue
        for poly in _faces(s):
            raw += _poly_area(poly)
            p = poly
            for ax in range(3):
                p = _clip(p, ax, hi[ax], True)
                p = _clip(p, ax, lo[ax], False)
                if len(p) < 3:
                    break
            if len(p) < 3:
                continue
            ar = _poly_area(p)
            if ar <= 0:
                continue
            # on a bounds plane and facing out: centre of the solid lies on the inner side
            drop = False
            for ax in range(3):
                vals = [q[ax] for q in p]
                if max(vals) - min(vals) < EPS:
                    if abs(vals[0] - lo[ax]) < EPS and s["centre"][ax] > lo[ax]:
                        drop = True
                    if abs(vals[0] - hi[ax]) < EPS and s["centre"][ax] < hi[ax]:
                        drop = True
            if not drop:
                inside += ar
    return {"raw_m2": raw, "inside_bounds_m2": inside}


if __name__ == "__main__":
    import json
    import os
    here = os.path.dirname(os.path.abspath(__file__))
    L = json.load(open(os.path.join(here, "..", "..", "..", "world", "layout.json")))
    for a in L["areas"]:
        r = area_surface(a)
        b = a["bounds"]
        print("%-9s raw %9.1f  inside bounds %8.1f  bounds %.1f x %.1f x %.1f m" % (a.get("unit"), r["raw_m2"], r["inside_bounds_m2"],
              b["max"][0] - b["min"][0], b["max"][1] - b["min"][1], b["max"][2] - b["min"][2]))

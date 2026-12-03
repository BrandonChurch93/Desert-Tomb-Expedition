"""King 3: the mace's shaft against the body's axis, on the sheet and on front stills with maps, by code (the lead's mail of
Dec 3, 2026, 14:43 MST, point 4).

  cd pipeline/blender/gallery/kings/king3 && python3 measure_mace_shaft.py <maps still> [<maps still> ...]

No line is drawn. The body's axis is the picture's upright (the king stands upright on his sheet and in the stills). Between
the fist and the shoulder the shaft crosses the robe on the viewer's left: in each pixel row from 0.575 to 0.655 H above the
soles the gold runs 0.008 to 0.032 H broad with turquoise on a side, 0.03 to 0.11 H left of the centre line, are taken (the
masks of measure_arm_inner.py); the lattice's cords are narrower or do not follow one line. A straight line that runs up and
outward, 10 to 30 degrees from the upright, is laid through the runs' middles so that the most rows lie within 0.004 H of it, then fitted to those rows by least squares. The angle is the
line's lean from the upright, in the picture's plane; where the line crosses row 0.60 is given too. Writes mace_shaft.json.
"""
import json, math, os, sys
import numpy as np
import measure_arm_inner as m

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")


def read(path, px, cx, so):
    fig, teal = m.masks(path, px, cx, so)
    pts = []
    for y in range(int(so - 0.655 * px), int(so - 0.575 * px)):
        x0, x1 = int(cx - 0.11 * px), int(cx - 0.03 * px)
        t = teal[y - 1:y + 2, x0 - 8:x1 + 8].any(axis=0); g = fig[y, x0 - 8:x1 + 8] & ~t
        i = 0
        while i < len(g):
            if g[i]:
                j = i
                while j < len(g) and g[j]:
                    j += 1
                w = (j - i) / px
                if 0.008 <= w <= 0.032 and (t[max(0, i - 3):i].any() or t[j:j + 3].any()):
                    pts.append((((i + j - 1) / 2.0 + x0 - 8 - cx) / px, (so - y) / px, w))
                i = j
            else:
                i += 1
    P = np.array(pts)
    best = None
    rng = np.random.default_rng(3)
    for _ in range(4000):
        a, b = P[rng.integers(len(P))], P[rng.integers(len(P))]
        if abs(a[1] - b[1]) < 0.03:
            continue
        k = (a[0] - b[0]) / (a[1] - b[1])
        if not (math.tan(math.radians(10.0)) <= -k <= math.tan(math.radians(30.0))):      # the shaft runs up and outward, 10 to 30 degrees from the upright
            continue
        d = np.abs(P[:, 0] - (a[0] + k * (P[:, 1] - a[1])))
        n = len(np.unique(P[d < 0.004, 1]))
        if best is None or n > best[0]:
            best = (n, d < 0.004)
    Q = P[best[1]]
    k, c = np.polyfit(Q[:, 1], Q[:, 0], 1)
    return {"rows_on_the_line": int(best[0]), "rows_read": int(len(np.unique(P[:, 1]))), "lean_from_upright_deg": round(float(np.degrees(np.arctan(-k))), 2),
            "x_at_row_0.60_H": round(float(k * 0.60 + c), 4), "x_at_row_0.65_H": round(float(k * 0.65 + c), 4), "shaft_breadth_H(median)": round(float(np.median(Q[:, 2])), 4)}


if __name__ == "__main__":
    out = {"sheet": read(SHEET, 1309.0, 1701.5, 1365.0)}
    for p in sys.argv[1:]:
        out[os.path.basename(p)] = read(p, 1323.0, 1355.9, 1430.0)
    json.dump(out, open(os.path.join(HERE, "mace_shaft.json"), "w"), indent=1)
    for k_, v_ in out.items():
        print(k_, v_)

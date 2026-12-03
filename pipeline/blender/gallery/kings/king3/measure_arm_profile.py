"""King 3: what lies along rows 0.65, 0.62, 0.60 and 0.55 on the viewer's right, on the sheet and on front stills with maps,
by code (the lead's mail of Dec 3, 2026, 15:31 MST, point 3).

  cd pipeline/blender/gallery/kings/king3 && python3 measure_arm_profile.py <maps still> [<maps still> ...]

No line is drawn. Along each row, from 0.03 to 0.20 H right of the centre line, each pixel is named: T turquoise (the robe's
field, the mask of measure_arm_inner.py), G gold or other lit figure, d dark figure (mean of RGB under 0.22: a shadowed
slot or side), - outside the figure. The runs broader than 0.003 H are printed as (name, from, to) in H. On the sheet the
spear's shaft is the gold run with turquoise on its inner side and a dark slot on its outer side; the arm runs from that
slot to the figure's outer edge. The mesh's own runs by part: measure_arm_rows.py. Writes arm_profile.json.
"""
import json, os, sys
import numpy as np
from PIL import Image
import measure_arm_inner as m

HERE = os.path.dirname(os.path.abspath(__file__))


def read(p, px, cx, so):
    fig, teal = m.masks(p, px, cx, so)
    a = np.asarray(Image.open(p).convert("RGB"), float) / 255
    out = {}
    for row in (0.65, 0.62, 0.60, 0.55):
        y = int(so - row * px)
        t = teal[y - 2:y + 3].any(axis=0)
        runs = []
        for xi in range(int(cx + 0.03 * px), int(cx + 0.20 * px)):
            c = "T" if t[xi] else ("-" if not fig[y, xi] else ("d" if a[y, xi].mean() < 0.22 else "G"))
            xh = (xi - cx) / px
            if runs and runs[-1][0] == c:
                runs[-1][2] = xh
            else:
                runs.append([c, xh, xh])
        out["row_%.2f" % row] = [(c, round(x0, 3), round(x1, 3)) for c, x0, x1 in runs if x1 - x0 > 0.003 or c == "-"]
    return out


if __name__ == "__main__":
    res = {"sheet": read(m.SHEET, 1309.0, 1701.5, 1365.0)}
    for p in sys.argv[1:]:
        res[os.path.basename(p)] = read(p, 1323.0, 1355.9, 1430.0)
    json.dump(res, open(os.path.join(HERE, "arm_profile.json"), "w"), indent=1)
    for k, v in res.items():
        for r, runs in v.items():
            print(k, r, runs)

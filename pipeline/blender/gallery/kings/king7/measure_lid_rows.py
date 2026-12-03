"""King 7, round 14: the rows of light through each shut eye, on the sheet and on front stills ("sheet" framing), to find why
the right lid's line does not read. No line is drawn.

python3 measure_lid_rows.py [still.png ...]

For each eye (0.008 to 0.036 H out from the axis) the light of each row between 0.856 and 0.900 H (the mean across the eye's
breadth) is given as a share of the brightest row of that window, every 0.002 H, from the top row down. Also, across the
eye's breadth in three parts (inner, middle, outer third): the same for the rows 0.864 to 0.880 H.
"""
import contextlib
import io
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
HPX, BOT, AXIS = 1223.0, 1359, 1695


def rows(lum, HPX=HPX, BOT=BOT, AXIS=AXIS):
    row = lambda f: int(round(BOT - f * HPX))
    col = lambda a: int(round(AXIS + a * HPX))
    out = {}
    fs = np.arange(0.900, 0.8559, -0.002)
    for name, (a0, a1) in (("left", (-0.036, -0.008)), ("right", (0.008, 0.036))):
        def prof(b0, b1):
            c0, c1 = sorted((col(b0), col(b1)))
            return np.array([lum[row(f) - 1:row(f) + 2, c0:c1 + 1].mean() for f in fs])
        p = prof(a0, a1)
        thirds = [a0 + (a1 - a0) * t for t in (0.0, 1 / 3, 2 / 3, 1.0)]
        inner_first = thirds if abs(thirds[0]) < abs(thirds[-1]) else thirds[::-1]
        out[name] = {"rows_from_0.900_down_every_0.002": (p / p.max()).round(2).tolist(), "brightest_at_H": round(float(fs[int(np.argmax(p))]), 3),
                     "thirds_inner_middle_outer": [(lambda q: (q / q.max()).round(2).tolist())(prof(inner_first[i], inner_first[i + 1])) for i in range(3)]}
    return out


if __name__ == "__main__":
    with contextlib.redirect_stdout(io.StringIO()):
        import measure_sheet as ms
    res = {"sheet": rows(ms.sub_lum.astype(float), float(ms.Hpx), ms.bot, ms.axis)}
    for p in sys.argv[1:]:
        im = np.asarray(Image.open(p).convert("RGB"), dtype=float) / 255.0
        res[os.path.basename(p)] = rows(0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2])
    for k, v in res.items():
        print(k)
        for e, d in v.items():
            print("  ", e, "brightest", d["brightest_at_H"], d["rows_from_0.900_down_every_0.002"])
            for t, q in zip(("inner", "middle", "outer"), d["thirds_inner_middle_outer"]):
                print("      ", t, q)

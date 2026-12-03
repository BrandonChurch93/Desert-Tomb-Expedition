"""King 7, round 14: the daggers' blades on the sheet and on a front still, read the same way. No line is drawn.

python3 measure_blades.py [still.png ...]   (stills made by render_king7.py with the framing "sheet", 2720x1530)

Each blade's mid line runs from its tip (sheet_measure.json) down toward its fist, 19 degrees from the upright (the build's
BLADE_TILT). Between 0.050 and 0.100 H under the tip (the blade's broad part) the light is read across the blade, every
0.0008 H out to 0.030 H on both sides, and averaged along the blade. Given, for each blade:
  width_H: between the two outer edges (the strongest step of light on each side, 0.008 to 0.028 H out);
  ridge_at_H: where the strongest step of light inside (within 0.006 H of the mid line) lies;
  facets: the mean light of the two facets (0.003 to 0.009 H out on each side), and the darker over the brighter
          (1.0 = the blade reads flat; lower = the ridge reads more strongly).
"""
import contextlib
import io
import json
import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
S = json.load(open(os.path.join(HERE, "sheet_measure.json")))
HPX, BOT, AXIS = 1223.0, 1359, 1695
TILT = math.radians(19.0)


def measure(lum, HPX=HPX, BOT=BOT, AXIS=AXIS):
    out = {}
    offs = np.arange(-0.030, 0.0301, 0.0008)
    for name, (tx, tz) in (("sheet_left", S["blade_tips_frac_H"]["sheet_left"]), ("sheet_right", S["blade_tips_frac_H"]["sheet_right"])):
        sg = -1.0 if tx < 0 else 1.0
        d = (-sg * math.sin(TILT), -math.cos(TILT))  # from the tip down toward the fist (across, up)
        p = (-d[1], d[0])  # across the blade
        prof = np.zeros(len(offs))
        n = 0
        for t in np.arange(0.050, 0.1001, 0.002):
            for i, o in enumerate(offs):
                a, f = tx + d[0] * t + p[0] * o, tz + d[1] * t + p[1] * o
                prof[i] += lum[int(round(BOT - f * HPX)), int(round(AXIS + a * HPX))]
            n += 1
        prof /= n
        g = np.abs(np.diff(prof))
        mid = 0.5 * (offs[1:] + offs[:-1])
        def edge(lo, hi):
            m = (mid >= lo) & (mid <= hi)
            return float(mid[m][np.argmax(g[m])])
        e0, e1 = edge(-0.028, -0.008), edge(0.008, 0.028)
        rd = edge(-0.006, 0.006)
        fa = float(prof[(offs >= -0.009) & (offs <= -0.003)].mean())
        fb = float(prof[(offs >= 0.003) & (offs <= 0.009)].mean())
        out[name] = {"width_H": round(e1 - e0, 4), "ridge_at_H": round(rd, 4), "facets": [round(fa, 3), round(fb, 3)],
                     "darker_over_brighter": round(min(fa, fb) / max(fa, fb), 3),
                     "profile": [round(float(v), 2) for v in prof[::3]]}
    return out


if __name__ == "__main__":
    with contextlib.redirect_stdout(io.StringIO()):
        import measure_sheet as ms
    res = {"sheet": measure(ms.sub_lum.astype(float), float(ms.Hpx), ms.bot, ms.axis)}
    for q in sys.argv[1:]:
        im = np.asarray(Image.open(q).convert("RGB"), dtype=float) / 255.0
        res[os.path.basename(q)] = measure(0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2])
    for k, v in res.items():
        print(k)
        for b, r in v.items():
            print("  ", b, json.dumps(r))

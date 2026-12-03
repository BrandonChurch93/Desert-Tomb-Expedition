"""King 7, round 16: the blades' outline on the sheet and on a front still, read the same way. No line is drawn.

python3 measure_blade_outline.py [still.png ...]   (front stills by render_king7.py, 2720x1530)

Each blade's mid line runs from its tip (sheet_measure.json) down toward its fist, 19 degrees from the upright (as
measure_blades.py). Every 0.010 H from 0.010 to 0.150 H under the tip the light is read across the blade (every 0.0006 H out to
0.030 H on both sides, averaged over 0.006 H along the blade); the blade's two outer edges there are the outermost strong step of
light on each side (at least half the strongest). Given: the breadth at each station (fraction of H), the greatest breadth and where it lies, and `fullness`: the
mean breadth from the tip to the greatest breadth over that greatest breadth (0.5 = a wedge with straight edges; a leaf with
curved edges lies well over it).
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "sheet_measure.json")))
TILT = math.radians(19.0)
W = np.array([0.2126, 0.7152, 0.0722])


def outline(lum, HPX, BOT, AXIS):
    out = {}
    offs = np.arange(-0.030, 0.0301, 0.0006)
    mid = 0.5 * (offs[1:] + offs[:-1])
    for name in ("sheet_left", "sheet_right"):
        tx, tz = S["blade_tips_frac_H"][name]
        sg = -1.0 if tx < 0 else 1.0
        d = (-sg * math.sin(TILT), -math.cos(TILT))
        p = (-d[1], d[0])
        ws = []
        for t0 in np.arange(0.010, 0.1501, 0.010):
            prof = np.zeros(len(offs))
            for t in np.arange(t0 - 0.003, t0 + 0.0031, 0.001):
                for i, o in enumerate(offs):
                    a, f = tx + d[0] * t + p[0] * o, tz + d[1] * t + p[1] * o
                    prof[i] += lum[int(round(BOT - f * HPX)), int(round(AXIS + a * HPX))]
            g = np.abs(np.diff(prof))
            lo, hi = mid < -0.002, mid > 0.002
            # the outer edge: the outermost step that is at least half as strong as the strongest on that side (the strongest
            # alone is sometimes the ridge)
            e_hi = float(mid[hi][np.nonzero(g[hi] >= 0.5 * g[hi].max())[0].max()])
            e_lo = float(mid[lo][np.nonzero(g[lo] >= 0.5 * g[lo].max())[0].min()])
            ws.append(round(e_hi - e_lo, 4))
        k = int(np.argmax(ws[:12]))
        out[name] = {"breadth_H": ws, "greatest": ws[k], "at_H_under_tip": round(0.010 * (k + 1), 3),
                     "fullness": round(float(np.mean(ws[:k + 1])) / ws[k], 3)}
    return out


if __name__ == "__main__":
    root = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
    sh = np.asarray(Image.open(os.path.join(root, "references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")).convert("RGB")).astype(float) @ W
    print("sheet", json.dumps(outline(sh, 1223.0, 1359, 1512 + 183)))
    for pth in sys.argv[1:]:
        im = np.asarray(Image.open(pth).convert("RGB")).astype(float) @ W
        print(os.path.basename(pth), json.dumps(outline(im, 1223.0, 1359, 1695)))

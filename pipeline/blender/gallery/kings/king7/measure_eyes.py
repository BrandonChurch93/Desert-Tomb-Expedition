"""King 7, round 11: how strongly the shut eyes read, measured the same way on the sheet and on a front still. No line is drawn.

python3 measure_eyes.py [still.png ...]   (stills made by render_king7.py with the framing "sheet", 2720x1530)

For each eye (sheet left and sheet right of the axis, 0.008 to 0.036 H out), between 0.860 and 0.902 H, the light of each row
(the mean across the eye's breadth) is read. The crease is the darkest row between 0.876 and 0.900 H; the lid is the brightest
row within 0.012 H under it; the lid line is the darkest row within 0.012 H under the lid. Given, for each eye:
  crease_over_lid, line_over_lid: those rows' light over the lid's (1.0 = no reading at all; lower = reads more strongly);
  reach_H: from the lid line up to the crease, as a fraction of H (how large the eye reads);
  swing: (brightest - darkest) / median of the rows, over the whole window.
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


def measure(lum, HPX=HPX, BOT=BOT, AXIS=AXIS):
    row = lambda f: int(round(BOT - f * HPX))
    col = lambda a: int(round(AXIS + a * HPX))
    out = {}
    fs = np.arange(0.860, 0.9021, 1.0 / HPX)
    for name, (a0, a1) in (("left", (-0.036, -0.008)), ("right", (0.008, 0.036))):
        prof = np.array([lum[row(f), col(a0):col(a1) + 1].mean() for f in fs])
        n12 = int(round(0.012 * HPX))
        cr_zone = (fs >= 0.876) & (fs <= 0.900)
        i_cr = int(np.argmin(np.where(cr_zone, prof, 9e9)))
        i_lid = max(0, i_cr - n12) + int(np.argmax(prof[max(0, i_cr - n12):i_cr + 1]))
        i_ln = max(0, i_lid - n12) + int(np.argmin(prof[max(0, i_lid - n12):i_lid + 1]))
        out[name] = {"lid_at_H": round(float(fs[i_lid]), 4), "crease_at_H": round(float(fs[i_cr]), 4), "line_at_H": round(float(fs[i_ln]), 4),
                     "crease_over_lid": round(float(prof[i_cr] / prof[i_lid]), 3), "line_over_lid": round(float(prof[i_ln] / prof[i_lid]), 3),
                     "reach_H": round(float(fs[i_cr] - fs[i_ln]), 4), "swing": round(float((prof.max() - prof.min()) / np.median(prof)), 3)}
    out["mean"] = {k: round(float(np.mean([out["left"][k], out["right"][k]])), 4) for k in ("crease_over_lid", "line_over_lid", "reach_H", "swing")}
    return out


if __name__ == "__main__":
    with contextlib.redirect_stdout(io.StringIO()):
        import measure_sheet as ms
    res = {"sheet": measure(ms.sub_lum.astype(float), float(ms.Hpx), ms.bot, ms.axis)}
    for p in sys.argv[1:]:
        im = np.asarray(Image.open(p).convert("RGB"), dtype=float) / 255.0
        res[os.path.basename(p)] = measure(0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2])
    print(json.dumps(res, indent=1))

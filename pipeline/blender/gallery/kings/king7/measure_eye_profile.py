"""King 7, round 15: one sound measure of the eyes, the same on the sheet and on a front still. No line is drawn.

python3 measure_eye_profile.py [still.png ...]   (stills made by render_king7.py with the framing "sheet", 2720x1530)

Round 14 found that measure_eyes.py picks its rows by their light (the crease as the darkest row, the lid as the brightest
under it, the line as the darkest under that), so on mirror gold it took other rows on the still than on the sheet. This
measure picks no row. For each eye (0.008 to 0.036 H out from the axis) it reads the light of every row from 0.856 to 0.904 H in
steps of 0.002 H (the mean across the eye's breadth, over the median of the window) and gives:
  corr: the correlation of that row profile with the sheet's (1.0 = the same shape of light and dark up the eye);
  rms: the root mean square of the difference of the two profiles;
  dark_from, dark_to: the lowest and highest row whose light is under 0.90 of the window's median (where the eye's dark band
    begins above the cheek and ends under the brow), in H;
  ball: the brightest row's light between dark_from + 0.004 and dark_to - 0.004 (a lit lid ball inside the band; the sheet has
    none: its band stays under the cheek's light all the way up).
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
FS = np.arange(0.856, 0.9041, 0.002)
EYES = (("left", (-0.036, -0.008)), ("right", (0.008, 0.036)))


def profile(lum, HPX, BOT, AXIS):
    row = lambda f: int(round(BOT - f * HPX))
    col = lambda a: int(round(AXIS + a * HPX))
    out = {}
    for name, (a0, a1) in EYES:
        p = np.array([lum[row(f) - 1:row(f) + 2, col(a0):col(a1) + 1].mean() for f in FS])
        out[name] = p / np.median(p)
    return out


def numbers(p, ref):
    dark = np.where(p < 0.90)[0]
    lo, hi = (float(FS[dark[0]]), float(FS[dark[-1]])) if len(dark) else (None, None)
    inner = (FS >= lo + 0.004) & (FS <= hi - 0.004) if len(dark) else np.zeros(len(FS), bool)
    return {"corr": round(float(np.corrcoef(p, ref)[0, 1]), 3), "rms": round(float(np.sqrt(np.mean((p - ref) ** 2))), 3),
            "dark_from": lo, "dark_to": hi, "ball": round(float(p[inner].max()), 2) if inner.any() else None}


if __name__ == "__main__":
    with contextlib.redirect_stdout(io.StringIO()):
        import measure_sheet as ms
    sheet = profile(ms.sub_lum.astype(float), float(ms.Hpx), ms.bot, ms.axis)
    res = {"sheet": {e: numbers(sheet[e], sheet[e]) for e, _ in EYES}}
    profs = {"sheet": sheet}
    for path in sys.argv[1:]:
        im = np.asarray(Image.open(path).convert("RGB"), dtype=float) / 255.0
        pr = profile(0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2], 1223.0, 1359, 1695)
        profs[os.path.basename(path)] = pr
        res[os.path.basename(path)] = {e: numbers(pr[e], sheet[e]) for e, _ in EYES}
    if os.environ.get("K7_PROFILE"):
        for i, f in enumerate(FS):
            print(f"{f:.3f} " + " ".join(f"{profs[k][e][i]:6.2f}" for k in profs for e, _ in EYES))
    for k, v in res.items():
        print(k, json.dumps(v))

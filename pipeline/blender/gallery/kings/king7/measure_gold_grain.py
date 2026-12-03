"""King 7, round 15: the gold's marks on the foot block's front, the same way on the sheet and on a front still. No line is drawn.

python3 measure_gold_grain.py [still.png ...]   (stills made by render_king7.py with the framing "sheet", 2720x1530; the
sheet and these stills both hold the figure at 1223 px to H, 2.86 mm to a pixel)

The patch: 0.015 to 0.065 H up, from 0.050 H left of the axis to 0.020 H right of it (plain gold, clear of the gash). Its light
less its own blur over 8 px (the block's own shading falls out). Given:
  mark_across_mm, mark_up_mm: twice the shift at which the patch's likeness to itself falls to one half, across and up
    (the breadth and the height of a mark);
  grain: mark_up over mark_across (1.0 = round marks; above 1 = marks drawn out up and down, a brushing);
  swing: the standard deviation of that light over the patch's mean light (how strongly the marks read).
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
MM = 3500.0 / 1223.0


def blur(x, s):
    f = np.fft.fft2(np.pad(x, 32, mode="reflect"))
    for ax in (0, 1):
        k = np.fft.fftfreq(f.shape[ax])
        g = np.exp(-2.0 * (np.pi * k * s) ** 2)
        f = f * (g[:, None] if ax == 0 else g[None, :])
    return np.real(np.fft.ifft2(f))[32:-32, 32:-32]


def half(hp, axis):
    n = hp.shape[axis]
    c = []
    for d in range(0, 16):
        a = hp[d:, :] if axis == 0 else hp[:, d:]
        b = hp[:n - d, :] if axis == 0 else hp[:, :n - d]
        c.append(float((a * b).mean()))
    c = np.array(c) / c[0]
    i = int(np.argmax(c < 0.5))
    if c[i] >= 0.5:
        return 16.0
    return (i - 1) + (c[i - 1] - 0.5) / (c[i - 1] - c[i])


def measure(lum, HPX, BOT, AXIS):
    r0, r1 = int(round(BOT - 0.065 * HPX)), int(round(BOT - 0.015 * HPX))
    c0, c1 = int(round(AXIS - 0.050 * HPX)), int(round(AXIS + 0.020 * HPX))
    p = lum[r0:r1, c0:c1]
    hp = p - blur(p, 8.0)
    ax, up = 2.0 * half(hp, 1) * MM, 2.0 * half(hp, 0) * MM
    return {"mark_across_mm": round(ax, 1), "mark_up_mm": round(up, 1), "grain": round(up / ax, 2), "swing": round(float(hp.std() / p.mean()), 4),
            "mean_light": round(float(p.mean()), 3)}


if __name__ == "__main__":
    with contextlib.redirect_stdout(io.StringIO()):
        import measure_sheet as ms
    print("sheet", json.dumps(measure(ms.sub_lum.astype(float), float(ms.Hpx), ms.bot, ms.axis)))
    for path in sys.argv[1:]:
        im = np.asarray(Image.open(path).convert("RGB"), dtype=float) / 255.0
        print(os.path.basename(path), json.dumps(measure(0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2], 1223.0, 1359, 1695)))

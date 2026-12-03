"""King 7, round 13: how the fists' fingers read, measured the same way on the sheet and on a front still. No line is drawn.

python3 measure_fists.py [still.png ...]   (front stills; the figure is found by code; with no still: the sheet alone)

For each fist (sheet left and sheet right of the axis), a window is searched: across 0.030 to 0.105 H out from the axis, 0.590 to
0.705 H up. In it every upright strip 0.016 H broad is read: the light of each row (the mean across the strip), less its own
running mean over 0.030 H. The fingers of a closed fist lie one over the other along that strip, so the gaps between them are
dark rows between lighter ones. For the strip that reads strongest, given:
  grooves: the dark rows (valleys) deeper than 3 % of the strip's median light, at least 0.006 H apart;
  depth: their mean depth, as a share of the strip's median light;
  swing: the standard deviation of the strip's rows (after the running mean is taken off) over its median.
The sheet's figure: soles, H and axis from sheet_measure.json. A still's figure: the rows and columns the figure fills
(found from the picture's corner tone), its soles the lowest row, its axis the middle of the robe at 0.2 to 0.4 H.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SM = json.load(open(os.path.join(HERE, "sheet_measure.json")))


def lum_of(path):
    a = np.asarray(Image.open(path).convert("RGB"), dtype=np.float64) / 255.0
    return a @ np.array([0.2126, 0.7152, 0.0722])


def find_figure(l):
    bg = np.median(np.concatenate([l[:40, :200].ravel(), l[:40, -200:].ravel()]))
    m = l > max(0.45, bg + 0.25)
    cols = np.nonzero(m.sum(axis=0) > 0.3 * m.sum(axis=0).max())[0]
    c0, c1 = cols[0], cols[-1]
    rows = np.nonzero(m[:, c0:c1].sum(axis=1) > 8)[0]
    top, bot = rows[0], rows[-1]
    Hpx = float(bot - top)
    band = m[int(bot - 0.4 * Hpx):int(bot - 0.2 * Hpx)]
    xs = np.nonzero(band.sum(axis=0) > 0.5 * band.shape[0])[0]
    return Hpx, float(bot), float((xs[0] + xs[-1]) / 2.0)


def measure(l, Hpx, bot, axis):
    out = {}
    sw = max(3, int(round(0.016 * Hpx)))
    r0, r1 = int(round(bot - 0.705 * Hpx)), int(round(bot - 0.590 * Hpx))
    k = max(3, int(round(0.030 * Hpx)) | 1)
    gap = max(2, int(round(0.006 * Hpx)))
    for name, sg in (("sheet left", -1.0), ("sheet right", 1.0)):
        best = None
        for a in np.arange(0.030, 0.105 - 0.016, 0.002):
            c = int(round(axis + sg * a * Hpx)) if sg > 0 else int(round(axis + sg * (a + 0.016) * Hpx))
            col = l[r0:r1, c:c + sw].mean(axis=1)
            for z0 in range(0, len(col) - int(0.055 * Hpx), max(1, int(0.004 * Hpx))):
                seg = col[z0:z0 + int(0.055 * Hpx)]   # a fist's four fingers stand 0.05 H high
                med = float(np.median(seg))
                if med < 0.12:
                    continue
                pad = np.pad(seg, k // 2, mode="edge")
                hp = seg - np.convolve(pad, np.ones(k) / k, mode="valid")
                vals = []
                i = 1
                while i < len(hp) - 1:
                    if hp[i] <= hp[i - 1] and hp[i] <= hp[i + 1] and hp[i] < -0.03 * med:
                        j = i + int(np.argmin(hp[i:i + gap]))
                        vals.append(float(-hp[j] / med))
                        i = j + gap
                    else:
                        i += 1
                vals = sorted(vals, reverse=True)[:3]   # four fingers: three gaps
                score = sum(vals)
                if best is None or score > best[0]:
                    best = (score, {"grooves": len(vals), "depth": round(float(np.mean(vals)), 3) if vals else 0.0, "swing": round(float(hp.std() / med), 3),
                                    "strip_from_axis_H": round(float(a), 3), "strip_foot_H": round(float((bot - (r0 + z0 + len(seg))) / Hpx), 3)})
        out[name] = best[1] if best else None
    return out


if __name__ == "__main__":
    res = {"sheet": measure(lum_of(os.path.join(REPO, SM["sheet"])), float(SM["H_px"]), float(SM["soles_row_px"]), float(SM["axis_col_px"]))}
    for p in sys.argv[1:]:
        l = lum_of(p)
        Hpx, bot, axis = find_figure(l)
        res[os.path.relpath(os.path.abspath(p), REPO)] = {"figure": {"H_px": Hpx, "soles_row": bot, "axis_col": axis}} | measure(l, Hpx, bot, axis)
    print(json.dumps(res, indent=1))

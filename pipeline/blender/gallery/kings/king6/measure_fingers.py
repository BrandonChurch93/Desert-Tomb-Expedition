"""King 6: the fingers' thickness on the sheet and on a front still, by the creases between the four fingers.

Along upright strips through each fist's fingers (the rod's fist on the viewer's left, the rope's on the right) the
luminance falls in the crease between two fingers. The strip's profile is smoothed over 0.0015 H; its minima that
stand 4 % under the profile's own running mean are the creases. Three creases next to one another, nearly evenly
spaced, give the finger's thickness (their mean spacing); the four fingers' height is four times that.

    python3 measure_fingers.py [front still]      -> fingers_table.json
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[4]
SHEET = REPO / "references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png"
# where the fingers stand, in H from the middle line and from the sole (read from sheet_table.json's fists)
FISTS = {"rod": {"x": (-0.090, -0.060), "z": (0.585, 0.665)}, "rope": {"x": (0.040, 0.075), "z": (0.565, 0.645)}}


def frame(im, sheet):
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    if sheet:
        return a, 71.0, 1285.0, 1060.5
    bg = a[5, 5]
    m = np.abs(a - bg).sum(axis=2) > 30
    rows = np.nonzero(m.any(axis=1))[0]
    cols = np.nonzero(m.any(axis=0))[0]
    return a, float(rows[0]), float(rows[-1] - rows[0]), 0.5 * (cols[0] + cols[-1])


def creases(a, top, hpx, cx, box):
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]) / 255.0
    y0, y1 = int(top + (1.0 - box["z"][1]) * hpx), int(top + (1.0 - box["z"][0]) * hpx)
    k = max(1, int(round(0.0015 * hpx)))
    out = []
    step = max(2, int(round(0.004 * hpx)))
    for xs in range(int(cx + box["x"][0] * hpx), int(cx + box["x"][1] * hpx) - step, step):
        p = lum[y0:y1, xs:xs + step].mean(axis=1)
        p = np.convolve(p, np.ones(k) / k, mode="same")
        run = np.convolve(p, np.ones(8 * k) / (8 * k), mode="same")
        mins = [i for i in range(2, len(p) - 2) if p[i] <= p[i - 1] and p[i] < p[i + 1] and p[i] < 0.96 * run[i]]
        # keep runs of three creases whose two spacings differ by less than a third
        best = None
        for i in range(len(mins) - 2):
            d1, d2 = mins[i + 1] - mins[i], mins[i + 2] - mins[i + 1]
            if 0.008 * hpx < d1 < 0.022 * hpx and 0.008 * hpx < d2 < 0.022 * hpx and abs(d1 - d2) < 0.34 * max(d1, d2):
                depth = float(np.mean([run[j] - p[j] for j in mins[i:i + 3]]))
                if best is None or depth > best[0]:
                    best = (depth, [round(1.0 - (y0 + j - top) / hpx, 4) for j in mins[i:i + 3]], round(0.5 * (d1 + d2) / hpx, 4))
        if best:
            out.append({"x": round(float((xs + 0.5 * step - cx) / hpx), 4), "creases_at": best[1], "finger": best[2], "depth": round(best[0], 3)})
    return out


def read(im, sheet):
    a, top, hpx, cx = frame(im, sheet)
    res = {}
    for name, box in FISTS.items():
        rows = creases(a, top, hpx, cx, box)
        res[name] = {"strips": rows, "finger_median": round(float(np.median([r["finger"] for r in rows])), 4) if rows else None,
                     "four_fingers": round(4 * float(np.median([r["finger"] for r in rows])), 4) if rows else None}
    return res


def main():
    out = {"sheet": read(Image.open(SHEET), True)}
    if len(sys.argv) > 1:
        out["still"] = read(Image.open(sys.argv[1]), False)
        out["still"]["file"] = sys.argv[1]
    (HERE / "fingers_table.json").write_text(json.dumps(out, indent=1) + "\n")
    for k, v in out.items():
        for name in FISTS:
            r = v[name]
            print(f"{k:6s} {name:5s} finger {r['finger_median']}  four fingers {r['four_fingers']}  strips {[(s['x'], s['finger'], s['creases_at']) for s in r['strips']]}")


if __name__ == "__main__":
    main()

"""King 6: the size of the beard's curls on the sheet, by code (the lead's follow-up of Dec 3, 9:52 AM MT).

  python3 pipeline/blender/gallery/kings/king6/measure_curls.py        -> curls_table.json

The beard's field is cut in windows (cheek, beside the mouth, under the mouth, the hanging end); in each the
luminance has its slow change taken out, and its autocorrelation is read along the rows and along the columns: the
first peak after the first trough is the distance from one curl to the next, in H.
"""
import json, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")
TOP, SOLE, CX = 71, 1356, 1060.5
H = float(SOLE - TOP)
WINDOWS = {  # name: (x0, x1, z0, z1) in H, x from the middle line, viewer's right +
    "cheek_left": (-0.044, -0.026, 0.762, 0.790), "cheek_right": (0.026, 0.044, 0.762, 0.790),
    "under_the_mouth": (-0.022, 0.022, 0.742, 0.760), "hanging_end": (-0.022, 0.022, 0.715, 0.740),
}


def first_peak(ac):
    i = 1
    while i < len(ac) - 1 and ac[i] > ac[i + 1]:
        i += 1                      # down to the first trough
    j = i
    while j < len(ac) - 1 and ac[j] < ac[j + 1]:
        j += 1                      # up to the next peak
    return (j, float(ac[j])) if j < len(ac) - 1 else (None, 0.0)


def measure():
    im = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float64)
    lum = im @ np.array([0.2126, 0.7152, 0.0722])
    out = {}
    for name, (x0, x1, z0, z1) in WINDOWS.items():
        a = lum[int(round(SOLE - z1 * H)):int(round(SOLE - z0 * H)), int(round(CX + x0 * H)):int(round(CX + x1 * H))]
        a = a - gaussian_filter(a, 5.0)
        a = a - a.mean()
        res = {}
        for axis, label in ((1, "across"), (0, "down")):
            n = a.shape[axis]
            ac = []
            for lag in range(0, min(n // 2, 24)):
                p = a[:, : n - lag] * a[:, lag:] if axis == 1 else a[: n - lag, :] * a[lag:, :]
                ac.append(p.mean())
            ac = np.array(ac) / ac[0]
            lag, val = first_peak(ac)
            res[label] = {"pixels": lag, "in_H": None if lag is None else round(lag / H, 4), "peak": round(val, 3)}
        out[name] = res
    return out


if __name__ == "__main__":
    r = measure()
    json.dump(r, open(os.path.join(HERE, "curls_table.json"), "w"), indent=1)
    for k, v in r.items():
        print(k, v)

"""King 6: the beard on its sheet (the lead's follow-up of Dec 3, 9:12 AM MT). No line is drawn on any picture; nothing
is saved but numbers.

  python3 pipeline/blender/gallery/kings/king6/measure_beard.py            # the sheet -> beard_table.json

The beard is the one finely carved field under the face: its curls and strands give it a fine grain that the smooth
cheeks above it and the smooth chest under it do not have. The grain is the mean size of the brightness's step from
pixel to pixel in a window of 7 px. Row by row, from the middle outward, the beard reaches as far as the grain stays
above half of the beard's own median grain. In fractions of H (soles to the crown's top): the half width to each side
at each height, the upper edge on the cheek, the lowest row (the tip), and the bare place round the mouth.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(ROOT, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")
TOP, SOLE, CX = 71, 1356, 1060.5           # measure_sheet.py: King 6, the second figure from the left


def box(a, k):
    c = np.cumsum(np.cumsum(np.pad(a, ((k, k), (k, k)), mode="edge"), axis=0), axis=1)
    n = 2 * k + 1
    return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n])[: a.shape[0] - 1, : a.shape[1] - 1] / (n * n)


def measure(path=SHEET, top=TOP, sole=SOLE, cx=CX):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    H = float(sole - top)
    lum = im @ np.array([0.2126, 0.7152, 0.0722])
    gx = np.abs(np.diff(lum, axis=1))[:-1, :]
    gy = np.abs(np.diff(lum, axis=0))[:, :-1]
    grain = box(gx + gy, 3)
    gr = np.zeros_like(lum)
    gr[: grain.shape[0], : grain.shape[1]] = grain

    def row(zf):
        return int(round(sole - zf * H))

    core = gr[row(0.740):row(0.720), int(cx - 0.015 * H):int(cx + 0.015 * H)]
    ref = float(np.median(core))
    thr = 0.5 * ref
    out = {"grain_median_in_the_beard": round(ref, 2), "threshold": round(thr, 2), "rows": []}
    for zf in [round(0.800 - 0.004 * i, 3) for i in range(0, 28)]:
        y = row(zf)
        line = gr[y - 1:y + 2].mean(axis=0)
        c = int(round(cx))
        # from the middle outward; the bare lips and the nose are smooth, so start from the first grainy pixel
        def reach(step):
            x = c
            lim = int(0.075 * H)
            first = None
            gap = 0
            last = None
            for i in range(lim):
                xx = c + step * i
                if line[xx] > thr:
                    if first is None:
                        first = i
                    last = i
                    gap = 0
                elif first is not None:
                    gap += 1
                    if gap > 5:
                        break
            return (first, last)
        l, r = reach(-1), reach(1)
        out["rows"].append({"z": zf,
                            "left_inner": None if l[0] is None else round(l[0] / H, 4), "left_outer": None if l[1] is None else round(l[1] / H, 4),
                            "right_inner": None if r[0] is None else round(r[0] / H, 4), "right_outer": None if r[1] is None else round(r[1] / H, 4)})
    return out


if __name__ == "__main__":
    res = measure()
    json.dump(res, open(os.path.join(HERE, "beard_table.json"), "w"), indent=1)
    print(res["grain_median_in_the_beard"], res["threshold"])
    for r in res["rows"]:
        print(r)

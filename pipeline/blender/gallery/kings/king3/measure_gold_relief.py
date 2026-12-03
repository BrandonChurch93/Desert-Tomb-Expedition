"""King 3: how deep the gold's beaten planes read, on the sheet and on stills with maps, by code (the lead's mail of
Dec 3, 2026, 13:56 MST, point 5).

  python3 pipeline/blender/gallery/kings/king3/measure_gold_relief.py <maps still> [<maps still> ...]

No line is drawn. On each upper arm a patch of bare gold is read (rows 0.57 to 0.63 H above the soles; 0.105 to 0.155 H
from the centre line on the viewer's left, 0.115 to 0.160 H on the viewer's right, clear of the spear). The luminance is
taken through two band passes, each the difference of two blurs: the planes' scale (0.006 H less 0.024 H: forms 2 to 8 cm
across on a 3.5 m king) and the fine marks' scale (0.0015 H less 0.006 H). The number is the standard deviation of the
band over the patch's mean luminance: how strongly light breaks on the planes. It is a reading of pictures under their own
lights (the sheet's painted light, the still's neutral light), not a depth in metres; it serves to set the planes' depth
between two stills of the same light. Writes gold_relief.json beside this file.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
PATCH = {"viewer_left": (-0.155, -0.105), "viewer_right": (0.115, 0.160)}
ROWS = (0.57, 0.63)


def read(path, px, cx, soles):
    a = np.asarray(Image.open(path).convert("RGB"), np.float64) / 255.0
    a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    lum = a @ np.array([0.2126, 0.7152, 0.0722])
    out = {}
    for nm, (x0, x1) in PATCH.items():
        ys = slice(int(soles - ROWS[1] * px), int(soles - ROWS[0] * px)); xs = slice(int(cx + x0 * px), int(cx + x1 * px))
        m = float(lum[ys, xs].mean())
        row = {"mean_luminance": round(m, 4)}
        for band, (s0, s1) in (("planes", (0.006, 0.024)), ("fine", (0.0015, 0.006))):
            bp = ndi.gaussian_filter(lum, s0 * px) - ndi.gaussian_filter(lum, s1 * px)
            row[band] = round(float(bp[ys, xs].std()) / m, 4)
        out[nm] = row
    out["planes_mean"] = round(0.5 * (out["viewer_left"]["planes"] + out["viewer_right"]["planes"]), 4)
    out["fine_mean"] = round(0.5 * (out["viewer_left"]["fine"] + out["viewer_right"]["fine"]), 4)
    return out


def main():
    res = {"sheet": read(SHEET, 1309.0, 1701.5, 1365.0)}
    for p in sys.argv[1:]:
        res[os.path.basename(p)] = read(p, 1323.0, 1355.9, 1430.0)
    for n, r in res.items():
        print("%-16s planes %.4f (left %.4f, right %.4f)  fine %.4f" % (n[:16], r["planes_mean"], r["viewer_left"]["planes"], r["viewer_right"]["planes"], r["fine_mean"]))
    with open(os.path.join(HERE, "gold_relief.json"), "w", encoding="utf-8") as fh:
        json.dump(res, fh, indent=1); fh.write("\n")


if __name__ == "__main__":
    main()

"""King 7, round 8: the large form, sheet against mesh, by code. No line is drawn on any picture.

python3 pipeline/blender/gallery/kings/king7/measure_form.py [geom dir]   ->  prints, and writes FORM.md beside itself

Both outlines are read the same way: the sheet's figure mask (measure_sheet.py) and the built mesh's front mask
(filled in memory at the sheet's scale, never saved). Fractions of H; across is from the figure's axis.
  1. the shoulder line: the outline's top in columns from the neck out to the arm's edge;
  2. the arm's outer edge row by row from the elbows up (how square the cap of the upper arm is);
  3. the robe's width row by row from under the elbows to the hem (the taper), and the foot block's rows.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
sys.path.insert(0, HERE)
import measure_sheet as ms  # noqa: E402

H, PX = 3.5, 1223


def built_mask(d):
    g = np.load(os.path.join(d, "geom.npz"))
    V, T = g["verts"], g["tris"]
    Wpx, Hpx = PX, int(PX * 1.06)
    im = Image.new("L", (Wpx, Hpx), 0)
    dr = ImageDraw.Draw(im)
    X = V[:, 0] / H * PX + Wpx / 2
    Y = Hpx - 20 - V[:, 2] / H * PX
    for a, b, c in T:
        dr.polygon([(X[a], Y[a]), (X[b], Y[b]), (X[c], Y[c])], fill=255)
    return np.asarray(im) > 0, Wpx / 2.0, Hpx - 20, PX


def reader(mask, axis, bot, hpx):
    def edges(f):
        y = int(round(bot - f * hpx))
        xs = np.where(mask[y])[0]
        return ((xs[0] - axis) / hpx, (xs[-1] - axis) / hpx) if len(xs) else (0.0, 0.0)

    def top(a, f_lo=0.55, f_hi=0.83):
        """Height of the outline's top in the column a (fraction of H from the axis), looked for between f_lo and f_hi."""
        c = int(round(axis + a * hpx))
        y0, y1 = int(round(bot - f_hi * hpx)), int(round(bot - f_lo * hpx))
        ys = np.where(mask[y0:y1, c])[0]
        return (bot - (y0 + ys[0])) / hpx if len(ys) else float("nan")

    return edges, top


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, "out", "work", "king7")
    s_edges, s_top = reader(ms.mask, ms.axis, ms.bot, ms.Hpx)
    bm_, ax, bot, hpx = built_mask(d)
    b_edges, b_top = reader(bm_, ax, bot, hpx)
    md = ["# King 7: the large form, sheet against mesh, measured by code (round 8)", "",
          "Fractions of H. `measure_form.py`; both outlines read the same way, no mark on any picture.", "",
          "## The shoulder line: the outline's top, column by column from the neck outward (mean of both sides)", "",
          "The crossed blades stand in some of these columns on both the sheet and the mesh (tips near 0.79 to 0.80 H).", "",
          "| across | sheet left | sheet right | mesh left | mesh right | mesh minus sheet (mean) |", "|---|---|---|---|---|---|"]
    for a in (0.045, 0.055, 0.065, 0.075, 0.085, 0.095, 0.105, 0.115, 0.120, 0.125, 0.130, 0.135, 0.140):
        sl, sr, bl, br = s_top(-a), s_top(a), b_top(-a), b_top(a)
        md.append(f"| {a:.3f} | {sl:.3f} | {sr:.3f} | {bl:.3f} | {br:.3f} | {np.nanmean([bl, br]) - np.nanmean([sl, sr]):+.3f} |")
    md += ["", "## The arm's outer edge, row by row (half of the width; how square the cap of the upper arm is)", "",
           "| height | sheet left | sheet right | mesh left | mesh right | mesh minus sheet (width) |", "|---|---|---|---|---|---|"]
    for f in (0.735, 0.730, 0.725, 0.720, 0.715, 0.710, 0.700, 0.690, 0.680, 0.660, 0.640, 0.620, 0.600, 0.580, 0.560, 0.545):
        (sl, sr), (bl, br) = s_edges(f), b_edges(f)
        md.append(f"| {f:.3f} | {sl:+.3f} | {sr:+.3f} | {bl:+.3f} | {br:+.3f} | {(br - bl) - (sr - sl):+.3f} |")
    md += ["", "## The robe and the foot block: width row by row", "",
           "| height | sheet width | mesh width | mesh minus sheet |", "|---|---|---|---|"]
    for f in (0.52, 0.50, 0.46, 0.42, 0.38, 0.34, 0.30, 0.26, 0.22, 0.18, 0.15, 0.13, 0.115, 0.105, 0.095, 0.08, 0.06, 0.04, 0.025, 0.015, 0.006):
        (sl, sr), (bl, br) = s_edges(f), b_edges(f)
        md.append(f"| {f:.3f} | {sr - sl:.3f} | {br - bl:.3f} | {(br - bl) - (sr - sl):+.3f} |")
    md.append("")
    out = "\n".join(md)
    print(out)
    if len(sys.argv) <= 1:
        open(os.path.join(HERE, "FORM.md"), "w").write(out)


if __name__ == "__main__":
    main()

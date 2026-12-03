"""King 3: the sheet's eye opening, measured by code (the lead's mail of 13:13 MST, point 4). No line is drawn.

    python3 pipeline/blender/gallery/kings/king3/measure_sheet_lids.py        -> sheet_lids.json

On the sheet `T-D` each eye is a dull ball between two bright lids: the upper lid's lit roll above it, the lower lid's lit
rim below it. Per pixel column of an eye the luminance is read down the column; the upper edge of the opening is where it
falls from the upper lid's crest half way to the darkest row between the crests, the lower edge where it rises half way to
the lower rim's crest. The opening's height is the median of those heights over the middle third of the eye; its breadth is
the run of columns, through the eye's middle, in which both crests stand at least CONTRAST over the dark between them
and the opening is at least CORNER of its middle's height.
The eye is about 28 px broad on the sheet, so one pixel is 0.04 of the ratio: the number is good to about +-0.05.
"""
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
PX_PER_H, CX, SOLES_Y = 1309.0, 1701.5, 1365.0          # the sheet's scale for the third king (measure_sheet.py)
EYE_ROW_H = 0.7996
UP = 6                                                  # the picture is read 6 times enlarged (bicubic), for parts of a pixel
CONTRAST = 0.05
CORNER = 0.35


def main():
    im = Image.open(SHEET).convert("RGB")
    cy = SOLES_Y - EYE_ROW_H * PX_PER_H
    x0, y0, w, h = int(CX - 70), int(cy - 14), 140, 44
    big = im.crop((x0, y0, x0 + w, y0 + h)).resize((w * UP, h * UP), Image.BICUBIC)
    lum = (np.asarray(big, np.float64) / 255.0) @ np.array([0.2126, 0.7152, 0.0722])
    from scipy.ndimage import gaussian_filter
    lum = gaussian_filter(lum, UP * 0.6)
    out = {"sheet": os.path.relpath(SHEET, REPO), "method": __doc__.split("\n\n")[2].replace("\n", " "), "eyes": {}}
    # the eyes' middles on the sheet, in its pixels: read off an unmarked enlarged crop of the eye row (the face is turned a
    # little, so they do not lie evenly about the figure's centre line); the row is then set by code to the darkest row there
    for name, (px, py) in (("his right (the picture's left)", (1682.3, 327.5)), ("his left (the picture's right)", (1743.5, 327.0))):
        ex, ey = int(round((px - x0) * UP)), int(round((py - y0) * UP))
        ey = ey - 2 * UP + int(np.argmin(lum[ey - 2 * UP:ey + 2 * UP + 1, ex - UP:ex + UP + 1].mean(axis=1)))
        cols = {}
        for x in range(max(0, ex - 22 * UP), min(lum.shape[1], ex + 22 * UP)):
            p = lum[:, x]
            lo_a, lo_b = max(0, ey - 5 * UP), min(len(p), ey + 5 * UP)
            yd = lo_a + int(np.argmin(p[lo_a:lo_b]))
            ya = max(0, yd - 9 * UP); yu = ya + int(np.argmax(p[ya:yd + 1]))
            yb = min(len(p), yd + 9 * UP); yl = yd + int(np.argmax(p[yd:yb]))
            if p[yu] - p[yd] < CONTRAST or p[yl] - p[yd] < CONTRAST:
                continue
            tu, tl = 0.5 * (p[yu] + p[yd]), 0.5 * (p[yl] + p[yd])
            e_u = next((y for y in range(yu, yd + 1) if p[y] <= tu), yd)
            e_l = next((y for y in range(yl, yd - 1, -1) if p[y] <= tl), yd)
            cols[x] = (e_u, e_l)
        mid_h = float(np.median([cols[x][1] - cols[x][0] for x in range(ex - 2 * UP, ex + 2 * UP + 1) if x in cols]))
        run = [ex]
        for step in (-1, 1):                     # to the corners: where the opening is lower than CORNER of its middle's height
            x = ex + step
            while x in cols and cols[x][1] - cols[x][0] >= CORNER * mid_h:
                run.append(x); x += step
        run.sort()
        breadth = (run[-1] - run[0] + 1) / UP
        third = [x for x in run if abs(x - 0.5 * (run[0] + run[-1])) <= breadth * UP / 6.0]
        height = float(np.median([cols[x][1] - cols[x][0] for x in third if x in cols])) / UP if all(x in cols for x in third[:1]) else 0.0
        out["eyes"][name] = {"middle_px": [round(float(x0 + ex / UP), 1), round(float(y0 + ey / UP), 1)], "breadth_px": round(float(breadth), 2), "height_px": round(height, 2),
                             "breadth_H": round(float(breadth / PX_PER_H), 4), "height_H": round(float(height / PX_PER_H), 4), "height_over_breadth": round(float(height / breadth), 3)}
        print(name, out["eyes"][name])
    r = [e["height_over_breadth"] for e in out["eyes"].values()]
    out["height_over_breadth_mean"] = round(float(np.mean(r)), 3)
    out["good_to"] = 0.05
    print("the sheet's opening, height over breadth:", out["height_over_breadth_mean"])
    with open(os.path.join(HERE, "sheet_lids.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=2); fh.write("\n")


if __name__ == "__main__":
    main()

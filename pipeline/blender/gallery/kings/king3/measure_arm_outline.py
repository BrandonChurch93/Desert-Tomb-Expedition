"""King 3: the arms' outer outline on the sheet and on clay stills, by code (the lead's mail of Dec 3, 2026, 13:13 MST, point 2).

  python3 pipeline/blender/gallery/kings/king3/measure_arm_outline.py <clay still> [<clay still> ...]

No line is drawn. For rows from the shoulder down to under the elbow (fractions of H above the soles) the figure's outer
edge is read on each side: its distance from the figure's centre line, in H. The sheet's figure is the mask of
measure_sheet.py (saturation over 0.30, value over 0.16, the largest piece about the third king); a clay still's figure is
what stands brighter than its dark ground. Scales and centre lines: the sheet 1309 px to H, centre x 1701.5, soles y 1365;
the clay stills 1323 px to H, centre x 1355.9, soles y 1430 (sheet_table.json, render_king3.py). Also the lowest row of the
arm outside the robe (the forearm's under side at the elbow), 0.15 H to 0.185 H from the centre line.
Writes arm_outline.json beside this file.
"""
import colorsys, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
ROWS = (0.66, 0.64, 0.62, 0.60, 0.58, 0.56, 0.54, 0.52, 0.50, 0.48)


def sheet_mask():
    a = np.asarray(Image.open(SHEET).convert("RGB"), np.float64) / 255.0
    mx, mn = a.max(axis=2), a.min(axis=2)
    S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-9), 0.0)
    fig = ndi.binary_fill_holes(ndi.binary_closing((S > 0.30) & (mx > 0.16), iterations=2))
    lab, n = ndi.label(fig)
    return lab == lab[int(1365 - 0.3 * 1309), 1701]


def clay_mask(path):
    a = np.asarray(Image.open(path).convert("RGB"), np.float64) / 255.0
    lum = a @ np.array([0.2126, 0.7152, 0.0722])
    ground = float(np.median(lum[:, :200]))
    fig = ndi.binary_fill_holes(lum > ground + 0.05)
    lab, n = ndi.label(fig)
    return lab == lab[int(1430 - 0.3 * 1323), 1356]


def read(fig, px, cx, soles):
    out = {"outer_edge_from_centre_H(viewer_left, viewer_right)": {}}
    for f in ROWS:
        y = int(round(soles - f * px)); xs = np.where(fig[y - 2:y + 3].any(axis=0))[0]
        out["outer_edge_from_centre_H(viewer_left, viewer_right)"]["%.2f" % f] = [round(float(cx - xs[0]) / px, 4), round(float(xs[-1] - cx) / px, 4)]
    low = []
    for sgn in (-1, 1):
        ys = []
        for d in np.arange(0.15, 0.185, 0.005):
            x = int(round(cx + sgn * d * px)); col = np.where(fig[int(soles - 0.60 * px):int(soles - 0.40 * px), x])[0]
            if len(col):
                ys.append((soles - (int(soles - 0.60 * px) + col[-1])) / px)
        low.append(round(float(np.median(ys)), 4) if ys else None)
    out["arm_under_side_y_H(viewer_left, viewer_right)"] = low
    return out


def main():
    res = {"sheet": read(sheet_mask(), 1309.0, 1701.5, 1365.0)}
    for p in sys.argv[1:]:
        res[os.path.basename(p)] = read(clay_mask(p), 1323.0, 1355.9, 1430.0)
    k = "outer_edge_from_centre_H(viewer_left, viewer_right)"
    print("row    " + "   ".join("%-18s" % n[:18] for n in res))
    for f in ROWS:
        print("%.2f   " % f + "   ".join("%-18s" % str(res[n][k]["%.2f" % f]) for n in res))
    print("under  " + "   ".join("%-18s" % str(res[n]["arm_under_side_y_H(viewer_left, viewer_right)"]) for n in res))
    for n in list(res)[1:]:
        d = [abs(res[n][k]["%.2f" % f][i] - res["sheet"][k]["%.2f" % f][i]) for f in ROWS for i in (0, 1)]
        res[n]["mean_abs_difference_from_sheet_H"] = round(float(np.mean(d)), 4); print(n, "mean |difference| from the sheet:", res[n]["mean_abs_difference_from_sheet_H"], "H")
    with open(os.path.join(HERE, "arm_outline.json"), "w", encoding="utf-8") as fh:
        json.dump(res, fh, indent=2); fh.write("\n")


if __name__ == "__main__":
    main()

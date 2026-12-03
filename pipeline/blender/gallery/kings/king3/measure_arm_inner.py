"""King 3: the arms' breadth as it shows from the front, on the sheet and on stills with maps, by code (the lead's mail of
Dec 3, 2026, 13:56 MST, point 2).

  python3 pipeline/blender/gallery/kings/king3/measure_arm_inner.py <maps still> [<maps still> ...]

No line is drawn. For rows from the shoulder down to the elbow (fractions of H above the soles) and for each side: the
figure's outer edge, the robe's outermost turquoise pixel on that side (hue 0.40 to 0.58, saturation over 0.25, value over
0.2, as measure_sheet.py), and the gold between them, in H. On the viewer's right the spear's shaft lies against the robe's
edge on the sheet and on the mesh alike (it is built to the sheet's line), so that the gold run there holds the shaft too:
both are read from pictures the same way, and the mesh's own number in BUILT_TABLE.md (from the robe's vertices, without the
shaft) is not the sheet's. Scales as measure_arm_outline.py. Writes arm_inner.json beside this file.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
ROWS = (0.65, 0.64, 0.62, 0.60, 0.58, 0.56, 0.55, 0.54, 0.52)


def masks(path, px, cx, soles):
    a = np.asarray(Image.open(path).convert("RGB"), np.float64) / 255.0
    mx, mn = a.max(axis=2), a.min(axis=2)
    S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-9), 0.0)
    fig = ndi.binary_fill_holes(ndi.binary_closing((S > 0.30) & (mx > 0.16), iterations=2))
    lab, n = ndi.label(fig)
    fig = lab == lab[int(soles - 0.3 * px), int(cx)]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    d = np.maximum(mx - mn, 1e-9)
    hue = np.where(mx == r, ((g - b) / d) % 6.0, np.where(mx == g, (b - r) / d + 2.0, (r - g) / d + 4.0)) / 6.0
    teal = (hue > 0.40) & (hue < 0.58) & (S > 0.25) & (mx > 0.2) & fig
    return fig, ndi.binary_opening(teal, iterations=1)


def read(path, px, cx, soles):
    fig, teal = masks(path, px, cx, soles)
    out = {}
    for f in ROWS:
        y = int(round(soles - f * px))
        xs = np.where(fig[y - 2:y + 3].any(axis=0))[0]; ts = np.where(teal[y - 2:y + 3].any(axis=0))[0]
        if not len(xs) or not len(ts):
            continue
        out["%.2f" % f] = {"outer(left, right)": [round((cx - xs[0]) / px, 4), round((xs[-1] - cx) / px, 4)],
                           "robe_edge(left, right)": [round((cx - ts[0]) / px, 4), round((ts[-1] - cx) / px, 4)],
                           "gold_between(left, right)": [round((ts[0] - xs[0]) / px, 4), round((xs[-1] - ts[-1]) / px, 4)]}
    return out


def main():
    res = {"sheet": read(SHEET, 1309.0, 1701.5, 1365.0)}
    for p in sys.argv[1:]:
        res[os.path.basename(p)] = read(p, 1323.0, 1355.9, 1430.0)
    for k in ("outer(left, right)", "robe_edge(left, right)", "gold_between(left, right)"):
        print(k); print("row    " + "   ".join("%-18s" % n[:18] for n in res))
        for f in ROWS:
            print("%.2f   " % f + "   ".join("%-18s" % str(res[n].get("%.2f" % f, {}).get(k)) for n in res))
    with open(os.path.join(HERE, "arm_inner.json"), "w", encoding="utf-8") as fh:
        json.dump(res, fh, indent=2); fh.write("\n")


if __name__ == "__main__":
    main()

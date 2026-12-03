"""King 3: the lattice's cords on the sheet and on a maps still, by code: their width in H and their colour.

On a patch of the robe that nothing crosses (viewer's left half, below the fists), each pixel is sorted by hue into
turquoise, red, or gold. From the shares: w = the cord's width as a share of the lattice's pitch (the distance between
two parallel cords), since a lattice of two families of cords of width w covers 1 - (1 - w)^2 of the cloth. The pitch
is the sheet's: diamond 0.0314 H wide and 0.039 H tall -> 0.0245 H between parallel cords. Nothing is drawn.

  python3 pipeline/blender/gallery/kings/king3/measure_lattice.py [maps still, front]
Writes lattice_check.json.
"""
import colorsys
import json
import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
S = json.load(open(os.path.join(HERE, "sheet_table.json")))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
DW, DH = S["diamond_w(level diagonal)"], S["diamond_h(upright diagonal)"]
PITCH = DW * DH / math.hypot(DW, DH)          # between two parallel cords, in H
Y0, Y1, X0, X1 = 0.22, 0.42, -0.070, -0.012   # the patch, in H above the soles and from the figure's middle (viewer's left)


def classify(im, cx, soles, hpx):
    ya, yb = int(round(soles - Y1 * hpx)), int(round(soles - Y0 * hpx))
    xa, xb = int(round(cx + X0 * hpx)), int(round(cx + X1 * hpx))
    p = im[ya:yb, xa:xb].astype(np.float64) / 255.0
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    mx, mn = p.max(axis=2), p.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    hue = np.zeros_like(mx)
    d = np.maximum(mx - mn, 1e-6)
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60.0
    teal = (hue > 120) & (hue < 220) & (sat > 0.12)
    red = ((hue < 14) | (hue > 335)) & (sat > 0.45)
    gold = ~teal & ~red
    def med(m):
        return [int(round(float(np.median(p[..., i][m]) * 255))) for i in range(3)] if m.any() else None
    def hrun(m):
        runs = []
        for row in m:
            n = 0
            for v in row:
                if v:
                    n += 1
                elif n:
                    runs.append(n); n = 0
        return float(np.median(runs)) / hpx if runs else None
    sh = {"turquoise": float(teal.mean()), "red": float(red.mean()), "gold_and_dark": float(gold.mean())}
    w_all = 1.0 - math.sqrt(max(0.0, sh["turquoise"]))
    out = {
        "patch_px": [xa, xb, ya, yb], "H_px": round(float(hpx), 1),
        "share": {k: round(v, 3) for k, v in sh.items()},
        "cord_w_all(gold and red), share_of_pitch": round(w_all, 3), "cord_w_all_H": round(w_all * PITCH, 4),
        "red_as_cord_w_H(if the red ran along the cords)": round((1.0 - math.sqrt(max(0.0, 1.0 - sh["red"]))) * PITCH, 4),
        "level_run_median_H": {"turquoise": hrun(teal) and round(hrun(teal), 4), "red": hrun(red) and round(hrun(red), 4), "gold_and_dark": hrun(gold) and round(hrun(gold), 4)},
        "median_srgb": {"turquoise": med(teal), "red": med(red), "gold_and_dark": med(gold)},
        "gold_split": {"bright(max > 0.62)": round(float((gold & (mx > 0.62)).mean()), 3), "mid": round(float((gold & (mx <= 0.62) & (mx > 0.38)).mean()), 3), "dark(max <= 0.38)": round(float((gold & (mx <= 0.38)).mean()), 3)},
    }
    return out


out = {"pitch_between_parallel_cords_H": round(PITCH, 4), "patch_H": {"y": [Y0, Y1], "x_from_middle": [X0, X1]}}
im = np.asarray(Image.open(SHEET).convert("RGB"))
F = S["_frame"]
out["sheet"] = classify(im, F["centre_x_px"], F["soles_row_px"], F["H_px"])
if len(sys.argv) > 1:
    st = np.asarray(Image.open(sys.argv[1]).convert("RGB"))
    r, g, b = st[..., 0].astype(float), st[..., 1].astype(float), st[..., 2].astype(float)
    fig = ((r > 90) & (r > 1.15 * b) & (r >= g)) | ((g > 1.12 * r) & (b > 1.02 * r) & (g > 60))
    cols = np.where(fig.sum(axis=0) > 3)[0]
    rows = np.where(fig[:, cols.min():cols.max() + 1].sum(axis=1) > 3)[0]
    out["maps_still"] = classify(st, 0.5 * (cols.min() + cols.max()), rows.max(), rows.max() - rows.min())
    out["maps_still"]["file"] = os.path.basename(sys.argv[1])
json.dump(out, open(os.path.join(HERE, "lattice_check.json"), "w"), indent=1)
print(json.dumps(out, indent=1))

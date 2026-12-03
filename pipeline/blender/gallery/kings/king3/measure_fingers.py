"""King 3: the fingers' thickness on the sheet and on a clay still, by code. Nothing is drawn on either picture.

In each fist a few columns are read from its top to its bottom; the dark creases between the fingers are the local
minima of the brightness along a column, and the distance between neighbouring creases is one finger's thickness.
The fists' places come from sheet_table.json (sheet) and built_table.json (still); the still's frame from lattice_check.json.

  python3 measure_fingers.py out/work/king3/king3_clay_front.png   ->  fingers_check.json
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[4]
S = json.loads((HERE / "sheet_table.json").read_text())
B = json.loads((HERE / "built_table.json").read_text())
B = B.get("built", B)
fr = S["_frame"] if "_frame" in S else {"centre_x_px": 1701.5, "soles_row_px": 1365.0, "H_px": 1309.0}


def read(lum, cx, soles, hp, T, x_guess):
    out = {}
    for nm in ("viewer_left", "viewer_right"):
        top, bot = T[f"fist_top_y({nm})"], T[f"fist_bottom_y({nm})"]
        xc = T.get(f"fist_centre_x_off({nm})", x_guess[nm])
        gaps, cols = [], {}
        for dx in (-0.016, -0.012, -0.008, -0.004, 0.0, 0.004, 0.008, 0.012, 0.016):
            x = int(round(cx + (xc + dx) * hp))
            y0, y1 = int(round(soles - top * hp)), int(round(soles - bot * hp))
            p = np.convolve(lum[y0:y1, x - 3:x + 4].mean(axis=1), np.ones(5) / 5, mode="same")
            mins = [i for i in range(3, len(p) - 3) if p[i] == p[i - 3:i + 4].min() and p[i] < np.median(p) - 0.03]
            ys = [round((soles - (y0 + i)) / hp, 4) for i in mins]
            cols["%+.3f" % dx] = ys
            gaps += [round(a - b, 4) for a, b in zip(ys[:-1], ys[1:]) if 0.008 < a - b < 0.035]
        out[nm] = {"creases_y_by_column": cols, "gaps": gaps, "finger_thickness_H(median gap)": round(float(np.median(gaps)), 4) if gaps else None}
    return out


LUM = np.array([0.2126, 0.7152, 0.0722])
sheet = np.asarray(Image.open(REPO / "references" / "approved" / "Desert Tomb Expedition - DS K1 - 2720x1530.png").convert("RGB")).astype(float) / 255.0 @ LUM
guess = {nm: B[f"fist_centre_x_off({nm})"] for nm in ("viewer_left", "viewer_right")}
res = {"sheet": read(sheet, fr["centre_x_px"], fr["soles_row_px"], fr["H_px"], S, guess)}
if len(sys.argv) > 1:
    m = json.loads((HERE / "lattice_check.json").read_text())["maps_still"]
    hp = float(m["H_px"])
    still = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float) / 255.0 @ LUM
    res["still"] = dict(read(still, m["patch_px"][1] + 0.012 * hp, m["patch_px"][3] + 0.22 * hp, hp, B, guess), file=Path(sys.argv[1]).name)
(HERE / "fingers_check.json").write_text(json.dumps(res, indent=1) + "\n")
for k, v in res.items():
    print(k, {nm: (v[nm]["finger_thickness_H(median gap)"], len(v[nm]["gaps"])) for nm in ("viewer_left", "viewer_right")})

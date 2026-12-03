"""Follow-up 13: the sheet's values that the last report gave as UNKNOWN, measured on T-D by code. No picture is
opened by eye for it and nothing is drawn on any picture.

Run:  python3 measure_sheet_13.py [a maps still framed as the sheet]
- the eye's opening: down the middle of each eye (11 columns wide) the lightness has two dark lines, the upper lid's
  edge and the lower lid's, with the lit eyeball between; their distance is the opening's height. Above the upper
  line the lid's plate reaches to the dark line under the brow.
- the gold face's width between the beard's blue (or the backdrop) at four heights, on the sheet and, with a second
  argument, on a maps still framed as the sheet (the same rows and the same test).
- the fingers' pitch on the fist that holds the roll: down its fingers' ends the dark gaps between the fingers.
- the gold's lightness on the bare arm: 5th, 50th and 95th part, as the wear's contrast.
Writes sheet_table_13.json beside this file.
"""
import json, os, sys
import colorsys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
T = json.load(open(os.path.join(HERE, "sheet_table.json")))
H, CX, SOLE = T["H_px"], T["centre_x_px"], T["sole_y_px"]
D = 0.055 * H                                    # the eyes' distance (sheet_table_6.json)
LUM = np.array([0.2126, 0.7152, 0.0722])


def load(p):
    return np.asarray(Image.open(p).convert("RGB")).astype(float) / 255


def minima(prof, lo, hi):
    return [i for i in range(max(1, lo), min(len(prof) - 1, hi)) if prof[i] <= prof[i - 1] and prof[i] < prof[i + 1]]


def eye(a, sx):
    l = a @ LUM
    x, y0 = int(round(CX + sx * D / 2)), int(round(SOLE - 0.8995 * H))
    prof = l[y0 - 16:y0 + 17, x - 5:x + 6].mean(1)
    peak = 13 + int(np.argmax(prof[13:25]))                      # the lit eyeball
    up = max((i for i in minima(prof, 8, peak)), default=None)   # the upper lid's edge: the nearest dark line above
    low = min((i for i in minima(prof, peak + 1, 28)), default=None)
    crease = int(np.argmin(prof[5:up - 1])) + 5 if up else None  # the dark line under the brow
    return {"eyeball_row_from_eyes_line_px": peak - 16, "opening_px": low - up, "opening_d": round((low - up) / D, 3),
            "opening_H": round((low - up) / H, 4), "lid_plate_px": up - crease, "lid_plate_d": round((up - crease) / D, 3),
            "eyeball_lightness": round(float(prof[peak]), 3), "lid_lines_lightness": [round(float(prof[up]), 3), round(float(prof[low]), 3)]}


def face_width(a, f):
    y = int(round(SOLE - f * H))
    row = a[y - 1:y + 2].mean(0)
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in row[CX - 140:CX + 141]])
    gold = (hsv[:, 0] > 0.04) & (hsv[:, 0] < 0.17) & (hsv[:, 1] > 0.35) & (hsv[:, 2] > 0.18)
    c = 140
    lo = c
    while lo > 0 and (gold[lo - 1] or gold[max(0, lo - 3):lo].any()):
        lo -= 1
    hi = c
    while hi < 280 and (gold[hi + 1] or gold[hi + 1:hi + 4].any()):
        hi += 1
    return round((hi - lo) / H, 4)


def main():
    a = load(SHEET)
    out = {"eye_left_of_picture": eye(a, -1), "eye_right_of_picture": eye(a, 1)}
    rows = (0.885, 0.870, 0.852, 0.840)
    out["gold_face_width_H"] = {"sheet": {str(f): face_width(a, f) for f in rows}}
    if len(sys.argv) > 1:
        b = load(sys.argv[1])
        out["gold_face_width_H"]["maps_still"] = {str(f): face_width(b, f) for f in rows}
    l = a @ LUM
    # the fingers' ends of the fist round the roll: a strip 6 columns wide down them
    x, y0, y1 = CX + 88, int(SOLE - 0.665 * H), int(SOLE - 0.600 * H)
    prof = l[y0:y1, x - 3:x + 3].mean(1)
    sm = np.convolve(prof, np.ones(3) / 3, "same")
    gaps = [i for i in minima(sm, 2, len(sm) - 2) if sm[i] < np.median(sm) - 0.03]
    out["fingers_fist_round_the_roll"] = {"gaps_rows_px": gaps, "pitch_px": round(float(np.mean(np.diff(gaps))), 2) if len(gaps) > 1 else None,
                                         "pitch_H": round(float(np.mean(np.diff(gaps))) / H, 4) if len(gaps) > 1 else None}
    arm = l[int(SOLE - 0.60 * H):int(SOLE - 0.55 * H), CX - 150:CX - 60].ravel()
    p = np.percentile(arm, [5, 50, 95])
    out["gold_arm_lightness"] = {"p05": round(float(p[0]), 3), "p50": round(float(p[1]), 3), "p95": round(float(p[2]), 3), "p05_over_p50": round(float(p[0] / p[1]), 3)}
    if len(sys.argv) > 1:
        lb = b @ LUM
        arm = lb[int(SOLE - 0.60 * H):int(SOLE - 0.55 * H), CX - 150:CX - 60].ravel()
        p = np.percentile(arm, [5, 50, 95])
        out["gold_arm_lightness_maps_still"] = {"p05": round(float(p[0]), 3), "p50": round(float(p[1]), 3), "p95": round(float(p[2]), 3), "p05_over_p50": round(float(p[0] / p[1]), 3)}
    json.dump(out, open(os.path.join(HERE, "sheet_table_13.json"), "w"), indent=1)
    print(json.dumps(out, indent=1))


main()

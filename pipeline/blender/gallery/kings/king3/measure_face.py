"""King 3: the face against the sheet's, feature by feature, measured by code (the lead's follow-up of Dec 3, 2026, 09:12 MST).

The same reading on the sheet's king and on a front still of the figure (clay, grey, soft light; framed as the sheet):
rows of the brow's shadow, the eyes, the nose's lower edge, the mouth and the chin from the darkest rows of the face's
middle strip; the eyes' middles and widths from the dark lid lines; the nose's width from the shadow under it; the mouth's
width from its dark line; the face's width between the cheek pieces at four rows (the jowls). All in fractions of H.
No line is drawn on any picture.

Run:  python3 pipeline/blender/gallery/kings/king3/measure_face.py [front still.png]   -> face_check.json
"""
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
ST = json.load(open(os.path.join(HERE, "sheet_table.json")))
LUM = np.array([0.2126, 0.7152, 0.0722])


def frame_of_still(path):
    """The front stills of render_king3.py come from one fixed camera, clay and maps alike. Their frame (soles' row, H in
    pixels, the figure's middle) is the one measure_lattice.py found on the maps still (lattice_check.json)."""
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.float32) / 255.0
    m = json.load(open(os.path.join(HERE, "lattice_check.json")))["maps_still"]
    hp = float(m["H_px"])
    return a, m["patch_px"][1] + 0.012 * hp, m["patch_px"][3] + 0.22 * hp, hp


def smooth(v, k):
    return np.convolve(v, np.ones(k) / k, mode="same")


def read_face(a, cx, soles, Hp, tag):
    lum = a @ LUM
    X = lambda f: int(round(cx + f * Hp))
    Y = lambda f: int(round(soles - f * Hp))
    fy = lambda row: round((soles - row) / Hp, 4)
    out = {}
    # the middle strip's rows
    strip = lum[:, X(-0.010):X(0.010)].mean(axis=1)
    strip_s = smooth(strip, max(3, int(0.003 * Hp)))

    def darkest(f_hi, f_lo):
        y0, y1 = Y(f_hi), Y(f_lo)
        return y0 + int(np.argmin(strip_s[y0:y1]))

    def brightest(f_hi, f_lo):
        y0, y1 = Y(f_hi), Y(f_lo)
        return y0 + int(np.argmax(strip_s[y0:y1]))
    nose = darkest(0.782, 0.760)
    mouth = darkest(0.760, 0.742)
    out["nose_bottom_y"] = fy(nose)
    out["mouth_y"] = fy(mouth)
    out["nose_to_mouth"] = round(out["nose_bottom_y"] - out["mouth_y"], 4)
    out["chin_boss_y(brightest below the mouth)"] = fy(brightest(0.748, 0.728))
    # the eyes: on each side, the dark lid line's rows and reach
    face_med = float(np.median(lum[Y(0.80):Y(0.74), X(-0.035):X(0.035)]))
    for side, (xa, xb) in (("viewer_left", (-0.046, -0.008)), ("viewer_right", (0.008, 0.046))):
        reg = lum[Y(0.812):Y(0.788), X(xa):X(xb)] / face_med
        rs = smooth(reg.mean(axis=1), 3)
        ey = int(np.argmin(rs))
        row = smooth(reg[max(0, ey - 2):ey + 3].mean(axis=0), 3)
        thr = 0.5 * (row.min() + np.median(row))
        idx = np.nonzero(row < thr)[0]
        # the longest run of dark pixels
        runs, s0 = [], idx[0]
        for i in range(1, len(idx)):
            if idx[i] != idx[i - 1] + 1:
                runs.append((s0, idx[i - 1])); s0 = idx[i]
        runs.append((s0, idx[-1]))
        r0, r1 = max(runs, key=lambda r: r[1] - r[0])
        out["eye_y(%s)" % side] = fy(Y(0.812) + ey)
        out["eye_w(%s)" % side] = round((r1 - r0 + 1) / Hp, 4)
        out["eye_middle_x(%s)" % side] = round((X(xa) + 0.5 * (r0 + r1) - cx) / Hp, 4)
    out["eyes_apart(middle to middle)"] = round(out["eye_middle_x(viewer_right)"] - out["eye_middle_x(viewer_left)"], 4)
    # the brow: the darkest row above each eye's middle (the shadow under the brow's ridge) and the brightest above it (the ridge)
    for side in ("viewer_left", "viewer_right"):
        xm = X(out["eye_middle_x(%s)" % side])
        col = smooth(lum[:, xm - 4:xm + 5].mean(axis=1), 3)
        e_row = Y(out["eye_y(%s)" % side])
        y0 = Y(out["eye_y(%s)" % side] + 0.022)
        ridge = y0 + int(np.argmax(col[y0:e_row - 2]))
        out["brow_ridge_y(%s)" % side] = fy(ridge)
        out["brow_above_eye(%s)" % side] = round(out["brow_ridge_y(%s)" % side] - out["eye_y(%s)" % side], 4)

    # widths of a dark run through the middle at a row
    def dark_run_w(row, half, reach):
        r = smooth(lum[row - half:row + half + 1, X(-reach):X(reach)].mean(axis=0), 3)
        c = len(r) // 2
        thr = 0.5 * (r[c - 3:c + 4].min() + np.median(r))
        l = c
        while l > 0 and r[l - 1] < thr:
            l -= 1
        rr = c
        while rr < len(r) - 1 and r[rr + 1] < thr:
            rr += 1
        return round((rr - l + 1) / Hp, 4)
    out["nose_w(shadow under it)"] = dark_run_w(nose, 2, 0.04)
    out["mouth_w(dark line)"] = dark_run_w(mouth, 1, 0.05)

    # the face between the cheek pieces: from the cheek outward to the first dark gap (the shadow beside the cheek piece)
    def face_w(f):
        row = Y(f)
        r = smooth(lum[row - 2:row + 3, :].mean(axis=0), 3)
        ref = float(np.median(r[X(-0.03):X(0.03)]))
        ws = []
        for sgn in (-1, 1):
            x = X(sgn * 0.030)
            lim = X(sgn * 0.075)
            while x != lim and r[x] > 0.45 * ref:
                x += sgn
            ws.append(abs(x - cx) / Hp)
        return round(ws[0] + ws[1], 4), round(ws[0], 4), round(ws[1], 4)
    for f, name in ((0.790, "under the eyes"), (0.768, "at the nose's lower edge"), (0.753, "at the mouth"), (0.740, "at the jowls"), (0.732, "above the chin")):
        w, wl, wr = face_w(f)
        out["face_w(%s, %.3f H)" % (name, f)] = w
    out["jowl_over_eyes(face_w at the jowls / under the eyes)"] = round(out["face_w(at the jowls, 0.740 H)"] / out["face_w(under the eyes, 0.790 H)"], 3)
    return out


sheet = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float32) / 255.0
fr = ST["_frame"]
res = {"sheet": read_face(sheet, fr["centre_x_px"], fr["soles_row_px"], fr["H_px"], "sheet")}
if len(sys.argv) > 1:
    a, cx, bottom, Hp = frame_of_still(sys.argv[1])
    res["still"] = read_face(a, cx, bottom, Hp, "still")
    res["still"]["_frame"] = {"file": os.path.basename(sys.argv[1]), "H_px": Hp, "soles_row_px": bottom, "centre_x_px": cx}
json.dump(res, open(os.path.join(HERE, "face_check.json"), "w"), indent=1)
keys = [k for k in res["sheet"] if not k.startswith("_")]
print("| row | sheet | still | diff |")
for k in keys:
    s = res["sheet"][k]
    b = res.get("still", {}).get(k)
    print("| %s | %s | %s | %s |" % (k, s, b, "" if b is None else "%+.4f" % (b - s)))

"""King 6: the face on its sheet: brow, sockets, cheeks, mouth (the lead's follow-up of Dec 3, 9:12 AM MT, point 5).
No line is drawn on any picture; nothing is saved but numbers.

  python3 pipeline/blender/gallery/kings/king6/measure_face.py [a front still of the maps]   -> face_table.json

With a still the same rows are read on it as well (the figure found as in measure_sheet_4.py), sheet beside built.

In fractions of H (soles to the crown's top), from the figure's middle line:
  brow      the first row under the bright forehead where the gold over each eye turns dark (the brow's upper edge),
            and the row where it is darkest;
  sockets   the dark field of each eye at the eye's middle column: its upper and lower row;
  nose      the dark underside of the nose on the middle line: its upper and lower row, and how wide the dark is;
  mouth     the dark line between the lips on the middle line, how wide it runs to each side, and the lower lip's
            lower edge (the next dark row under the bright lip);
  cheeks    where the beard's carved field begins on the cheek, column by column (its grain, as in measure_beard.py):
            the slant of the beard's upper edge from the mouth's corner to the ear.
"""
import json, os
import numpy as np
from PIL import Image
from measure_beard import SHEET, TOP, SOLE, CX, box

HERE = os.path.dirname(os.path.abspath(__file__))


def measure(path=SHEET, TOP=TOP, SOLE=SOLE, CX=CX):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    lum = im @ np.array([0.2126, 0.7152, 0.0722])
    H = float(SOLE - TOP)
    row = lambda zf: int(round(SOLE - zf * H))
    col = lambda xf: int(round(CX + xf * H))
    zs = [round(0.840 - 0.001 * i, 3) for i in range(0, 86)]

    def prof(xf, hw=0.004):
        return np.array([lum[row(z), col(xf - hw):col(xf + hw) + 1].mean() for z in zs])

    out = {}
    # brow and socket at each eye's middle column
    for name, xf in (("left", -0.0214), ("right", 0.0214)):
        p = prof(xf)
        i0 = int(np.argmax(p[:12]))                  # the bright forehead under the cap's band
        fore = p[i0]
        i1 = next((i for i in range(i0, len(p)) if p[i] < 0.6 * fore), None)
        if i1 is None:                               # no row under the forehead is dark: said, not hidden
            out["eye_" + name] = {"forehead_brightest_z": zs[i0], "dark_from_z": None, "dark_to_z": None, "darkest_z": None}
            continue
        j = i1
        while j < len(p) and p[j] < 0.6 * fore:
            j += 1
        seg = p[i1:j]
        out["eye_" + name] = {"forehead_brightest_z": zs[i0], "dark_from_z": zs[i1], "dark_to_z": zs[j - 1],
                              "darkest_z": zs[i1 + int(np.argmin(seg))]}
    # the nose's underside and the mouth on the middle line
    p = prof(0.0, 0.003)
    bridge = float(np.median(p[(np.array(zs) < 0.815) & (np.array(zs) > 0.795)]))
    dark = p < 0.6 * bridge
    runs, s = [], None
    for i, d in enumerate(dark):
        if zs[i] > 0.800:
            continue
        if d and s is None:
            s = i
        if not d and s is not None:
            runs.append((zs[s], zs[i - 1]))
            s = None
    out["middle_line_dark_runs_z"] = runs[:4]

    def width_of_dark(zf, thr):
        y = row(zf)
        line = lum[y - 1:y + 2].mean(axis=0)
        c = int(round(CX))
        l = r = 0
        while line[c - l - 1] < thr and l < 0.04 * H:
            l += 1
        while line[c + r + 1] < thr and r < 0.04 * H:
            r += 1
        return [round(l / H, 4), round(r / H, 4)]

    if runs:
        zn = 0.5 * (runs[0][0] + runs[0][1])
        out["nose_underside"] = {"z": round(zn, 4), "dark_half_width_left_right": width_of_dark(zn, 0.6 * bridge)}
    if len(runs) > 1:
        zm = 0.5 * (runs[1][0] + runs[1][1])
        out["lip_line"] = {"z": round(zm, 4), "dark_half_width_left_right": width_of_dark(zm, 0.6 * bridge)}
    if len(runs) > 2:
        out["under_the_lower_lip"] = {"z_from_to": runs[2]}
    # the beard's upper edge on the cheek, column by column
    gx = np.abs(np.diff(lum, axis=1))[:-1, :]
    gy = np.abs(np.diff(lum, axis=0))[:, :-1]
    gr = box(gx + gy, 3)
    ref = float(np.median(gr[row(0.740):row(0.720), col(-0.015):col(0.015)]))
    edge = []
    for xf in (0.018, 0.022, 0.026, 0.030, 0.034, 0.038, 0.042):
        both = []
        for sgn in (-1, 1):
            z_hit = None
            for z in [round(0.806 - 0.001 * i, 3) for i in range(0, 50)]:
                y = row(z)
                if all(gr[y + k, col(sgn * xf)] > 0.5 * ref for k in range(0, 5)):
                    z_hit = z
                    break
            both.append(z_hit)
        edge.append({"x": xf, "beard_begins_z_left": both[0], "beard_begins_z_right": both[1]})
    out["beard_upper_edge"] = edge
    return out


if __name__ == "__main__":
    import sys
    res = {"sheet": measure()}
    if len(sys.argv) > 1:
        from measure_sheet_4 import figures
        st = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(np.float64)
        x0, x1, top, sole = figures(st)[1][0]
        res["maps_still"] = dict(measure(sys.argv[1], top, sole, 0.5 * (x0 + x1)), file=os.path.basename(sys.argv[1]))
    json.dump(res, open(os.path.join(HERE, "face_table.json"), "w"), indent=1)
    for name, d in res.items():
        for k, v in d.items():
            print(name, k, v)

"""King 6: the eyes' and the mouth's rows on a front still, against the sheet (follow-up 14, items 2 and 3).

Measured by code on the picture's own pixels; nothing is drawn on a picture. Heights and widths in H (crown top to
soles). All from brightness (Rec. 709 luminance of the sRGB values).

  eye (at each eye's middle column, 0.0214 H from the middle line, rows 0.001 H apart, 0.006 H wide):
    forehead        the brightest row between 0.837 and 0.828 H
    lid_band        the rows under the brow that are under 0.6 of the forehead, down to the first row over it
    lid_edge        the first row under that band that is over 0.6 of the forehead (the upper lid's bright edge)
    ball            the rows from under the lid's edge down to the lower lid's bright row: their span and their
                    median over the forehead
    lower_lid       the brightest row between 0.812 and 0.804 H
  mouth (on the middle line, 0.006 H wide):
    under_nose      the dark rows (under 0.6 of the nose's bridge) between 0.795 and 0.778 H
    lip_line        the dark rows between 0.776 and 0.769 H
    lower_lip       the bright rows under the lip line (over 0.6 of the bridge) down to the next dark row: its height
    under_lip       the dark rows under the lower lip, down to 0.758 H
    lower_lip_width the run, through the middle, of the lower lip's middle row that is over 0.6 of its brightest

Usage: python3 measure_mouth.py [front still ...]   (the sheet is always measured)
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from measure_beard import SHEET, TOP, SOLE, CX

HERE = os.path.dirname(os.path.abspath(__file__))


def runs(zs, flags):
    out, s = [], None
    for i, f in enumerate(flags):
        if f and s is None:
            s = i
        if (not f or i == len(flags) - 1) and s is not None:
            e = i if f else i - 1
            out.append([zs[s], zs[e]])
            s = None
    return out


def measure(path=SHEET, top=TOP, sole=SOLE, cx=CX):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    lum = im @ np.array([0.2126, 0.7152, 0.0722])
    H = float(sole - top)
    row = lambda z: int(round(sole - z * H))
    col = lambda x: int(round(cx + x * H))
    out = {"pixels_to_one_H": H}
    zs = [round(0.837 - 0.001 * i, 3) for i in range(0, 36)]            # 0.837 down to 0.802
    for name, xf in (("left", -0.0214), ("right", 0.0214)):
        p = np.array([lum[row(z), col(xf - 0.003):col(xf + 0.003) + 1].mean() for z in zs])
        i0 = int(np.argmax(p[:10]))
        fore = float(p[i0])
        dark = p < 0.6 * fore
        d = {"forehead_z": zs[i0]}
        i1 = next((i for i in range(i0, len(p)) if dark[i] and zs[i] <= 0.827), None)
        if i1 is None:
            d.update({"lid_band": None, "lid_edge_z": None, "ball": None})
        else:
            j = i1
            while j < len(p) and dark[j]:
                j += 1
            d["lid_band"] = [zs[i1], zs[j - 1]]
            d["lid_edge_z"] = zs[j] if j < len(p) else None
            lo = [i for i, z in enumerate(zs) if 0.804 <= z <= 0.812]
            k = lo[int(np.argmax(p[lo]))]
            d["lower_lid_z"] = zs[k]
            if j + 1 < k:
                seg = p[j + 1:k]
                d["ball"] = {"from_z": zs[j + 1], "to_z": zs[k - 1], "height": round(zs[j + 1] - zs[k - 1] + 0.001, 4),
                             "median_over_forehead": round(float(np.median(seg)) / fore, 3)}
            else:
                d["ball"] = None
        d["darkest_over_forehead"] = round(float(p[(np.array(zs) <= 0.827) & (np.array(zs) >= 0.806)].min()) / fore, 3)
        out["eye_" + name] = d
    zs = [round(0.800 - 0.001 * i, 3) for i in range(0, 45)]             # 0.800 down to 0.756
    p = np.array([lum[row(z), col(-0.003):col(0.003) + 1].mean() for z in zs])
    zb = [round(0.815 - 0.001 * i, 3) for i in range(0, 20)]
    bridge = float(np.median([lum[row(z), col(-0.003):col(0.003) + 1].mean() for z in zb]))
    dark = p < 0.6 * bridge
    za = np.array(zs)
    out["under_nose_dark_rows"] = runs(zs, list(dark & (za <= 0.795) & (za >= 0.778)))
    ll = runs(zs, list(dark & (za <= 0.776) & (za >= 0.769)))
    out["lip_line_dark_rows"] = ll
    if ll:
        i = zs.index(ll[-1][1]) + 1
        j = i
        while j < len(p) and not dark[j]:
            j += 1
        if j < len(p) and zs[j] >= 0.758:
            out["lower_lip"] = {"from_z": zs[i], "to_z": zs[j - 1], "height": round(zs[i] - zs[j - 1] + 0.001, 4)}
            k = j
            while k < len(p) and dark[k]:
                k += 1
            out["under_lip_dark_rows"] = [zs[j], zs[k - 1]]
        else:
            out["lower_lip"] = {"from_z": zs[i], "to_z": None, "height": None}
            out["under_lip_dark_rows"] = None
        zm = zs[i] - 0.002 if out["lower_lip"]["height"] is None else 0.5 * (zs[i] + zs[j - 1])
        xs = np.arange(-0.030, 0.0301, 0.001)
        r = np.array([lum[row(zm) - 1:row(zm) + 2, col(x) - 1:col(x) + 2].mean() for x in xs])
        c0 = len(xs) // 2
        thr = 0.6 * r[c0 - 6:c0 + 7].max()
        a = c0
        while a > 0 and r[a - 1] >= thr:
            a -= 1
        b = c0
        while b < len(xs) - 1 and r[b + 1] >= thr:
            b += 1
        out["lower_lip_width"] = {"z": round(float(zm), 4), "from_x": round(float(xs[a]), 3), "to_x": round(float(xs[b]), 3),
                                  "width": round(float(xs[b] - xs[a]), 3)}
    return out


if __name__ == "__main__":
    res = {"sheet": measure()}
    from measure_sheet_4 import figures
    for pth in sys.argv[1:]:
        st = np.asarray(Image.open(pth).convert("RGB")).astype(np.float64)
        x0, x1, top, sole = figures(st)[1][0]
        res[os.path.basename(pth)] = measure(pth, top, sole, 0.5 * (x0 + x1))
    json.dump(res, open(os.path.join(HERE, "mouth_table.json"), "w"), indent=1)
    for name, d in res.items():
        for k, v in d.items():
            print(name, k, json.dumps(v))

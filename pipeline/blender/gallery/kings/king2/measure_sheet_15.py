"""Follow-up 15: the eye's opening on the sheet T-D, measured again by code (no picture marked, nothing drawn).

measure_sheet_13.py took the bright band between two dark lines as the lit eyeball. Read again: that bright band is
the upper lid's roll (it catches the sheet's light from above); the dark line over it is the lid's crease, the dark
line under it is the lid's edge; the eyeball lies under the edge, in the lid's shade, down to the lower lid's bright
rim. So the 6 pixels (0.094 d) of follow-up 13 were the upper lid's plate, not the opening.

Down each eye (11 columns about its middle): the roll's bright peak; the darkest row within 5 rows under it (the
upper lid's edge); the lower lid's rim: the first row under the edge that is brighter than the eyeball's own level
by a third of the step from the edge's dark to the roll's peak. The opening is from the edge to that rim.
Across: the columns, out from the middle, in which an edge and a rim are found at least 2 rows apart.
Writes sheet_table_15.json. d is the eyes' distance as before (64 pixels, 0.055 H).
"""
import json, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "../../../../.."))
cfg = json.load(open(os.path.join(ROOT, "config/showcase.json")))
L = np.asarray(Image.open(os.path.join(ROOT, cfg["keys"]["T-D"]["file"])).convert("RGB")).astype(float).sum(2) / 3
Hpx, CX, SOLE, D = 1164, 1062, 1365, 64.0
Y_EYES = int(round(SOLE - 0.8995 * Hpx))        # 318: the eyes' line of sheet_table.json


def column(x, half=1):
    col = L[Y_EYES - 8:Y_EYES + 22, x - half:x + half + 1].mean(1)
    peak = int(np.argmax(col[4:12])) + 4                 # the lid's roll
    edge = peak + 1 + int(np.argmin(col[peak + 1:peak + 6]))
    ball = float(np.median(col[edge + 2:edge + 7]))
    step = (col[peak] - col[edge]) / 3.0
    rim = None
    for y in range(edge + 3, min(edge + 16, len(col))):
        if col[y] > ball + step:
            rim = y; break
    crease = peak - 1 - int(np.argmin(col[peak - 4:peak][::-1]))
    return peak, edge, rim, crease, col


out = {}
for nm, cx in (("left on the sheet", CX - 29), ("right on the sheet", CX + 35)):
    peak, edge, rim, crease, col = column(cx, 5)
    hs = {}
    for x in range(cx - 30, cx + 31):
        p, e, r, c, _ = column(x, 1)
        if r is not None and abs(e - edge) <= 4 and col[peak] - col[edge] > 15:
            hs[x] = r - e
    xs = [cx]
    for sg in (-1, 1):
        x = cx + sg
        while x in hs and hs[x] >= 2:
            xs.append(x); x += sg
    w = max(xs) - min(xs) + 1
    out[nm] = {"column_x": cx, "roll_peak_row": Y_EYES - 8 + peak, "upper_edge_row": Y_EYES - 8 + edge,
               "lower_rim_row": (Y_EYES - 8 + rim) if rim is not None else None,
               "opening_px": (rim - edge) if rim is not None else None,
               "opening_d": round((rim - edge) / D, 3) if rim is not None else None,
               "opening_H": round((rim - edge) / Hpx, 4) if rim is not None else None,
               "lid_plate_px": edge - crease, "lid_plate_d": round((edge - crease) / D, 3),
               "width_px": w, "width_d": round(w / D, 3)}
    print("K2 sheet, the eye %s: %s" % (nm, json.dumps(out[nm])))
json.dump(out, open(os.path.join(HERE, "sheet_table_15.json"), "w"), indent=1)

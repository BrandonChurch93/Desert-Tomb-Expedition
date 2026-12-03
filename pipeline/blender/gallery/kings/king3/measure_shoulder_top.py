"""King 3: the outline's height across each shoulder, on the sheet and on clay stills, by code (the lead's mail of Dec 3,
2026, 14:43 MST, point 2).

  python3 pipeline/blender/gallery/kings/king3/measure_shoulder_top.py <clay still> [<clay still> ...]

No line is drawn. For columns from 0.11 H to 0.17 H from the figure's centre line, on each side, the figure's mask is
followed upward from row 0.60 H (inside the upper arm) to the first row that is ground: the outline's height over that
column, in H above the soles. A column where the mace's head or the spear stands on the shoulder reads their top and is
left out (a height over 0.70 H). Masks, scales and centre lines are measure_arm_outline.py's. Writes shoulder_top.json.
"""
import json, os, sys
import numpy as np
import measure_arm_outline as ao

HERE = os.path.dirname(os.path.abspath(__file__))
COLS = (0.11, 0.12, 0.13, 0.14, 0.15, 0.16, 0.17)


def read(fig, px, cx, soles):
    out = {}
    for name, sgn in (("viewer_left", -1), ("viewer_right", 1)):
        row = []
        for d in COLS:
            x = int(round(cx + sgn * d * px)); y = int(round(soles - 0.60 * px))
            if not fig[y, x]:
                row.append(None); continue
            while y > 0 and fig[y - 1, x]:
                y -= 1
            h = (soles - y) / px
            row.append(round(float(h), 4) if h < 0.70 else None)
        out[name] = row
    return out


def main():
    res = {"columns_from_centre_H": list(COLS), "sheet": read(ao.sheet_mask(), 1309.0, 1701.5, 1365.0)}
    for p in sys.argv[1:]:
        res[os.path.basename(p)] = read(ao.clay_mask(p), 1323.0, 1355.9, 1430.0)
    for n in res:
        if n != "columns_from_centre_H":
            print("%-16s left %s  right %s" % (n[:16], res[n]["viewer_left"], res[n]["viewer_right"]))
    with open(os.path.join(HERE, "shoulder_top.json"), "w", encoding="utf-8") as fh:
        json.dump(res, fh, indent=1); fh.write("\n")


if __name__ == "__main__":
    main()

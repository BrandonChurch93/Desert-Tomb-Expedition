"""King 6: the tower on the crown, measured on the sheet by code (the lead, Dec 3, 9:52 AM MT): its height, its width
row by row (so its tiers and their steps), and the battlements at its top (runs of gold and gap along a row).

  python3 pipeline/blender/gallery/kings/king6/measure_tower.py [a front still of the maps]   -> tower_table.json

A pixel is the figure's when it stands off the backdrop's colour (taken beside the tower, in the same row).
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")


def measure(path, top, sole, cx):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    H = float(sole - top)
    rows = []
    for zf in [round(0.998 - 0.002 * i, 3) for i in range(0, 50)]:
        y = int(round(sole - zf * H))
        line = im[y]
        bg = np.median(np.concatenate([line[int(cx - 0.11 * H):int(cx - 0.08 * H)], line[int(cx + 0.08 * H):int(cx + 0.11 * H)]]), axis=0)
        fig = np.abs(line - bg).sum(axis=1) > 45
        xs = np.arange(int(cx - 0.075 * H), int(cx + 0.075 * H))
        on = fig[xs]
        if not on.any():
            rows.append({"z": zf, "width": 0.0})
            continue
        x0, x1 = xs[on][0], xs[on][-1]
        runs, cur, start = [], bool(on[0]), 0
        for i in range(1, len(on) + 1):
            if i == len(on) or bool(on[i]) != cur:
                if cur:
                    runs.append(round((i - start) / H, 4))
                if i < len(on):
                    cur, start = bool(on[i]), i
        rows.append({"z": zf, "left": round((x0 - cx) / H, 4), "right": round((x1 - cx) / H, 4), "width": round((x1 - x0 + 1) / H, 4),
                     "gold_runs": runs if len(runs) > 1 else None})
    steps = [(a["z"], a["width"], b["width"]) for a, b in zip(rows[:-1], rows[1:]) if b["width"] - a["width"] > 0.0035 and a["width"] > 0]
    return {"rows": rows, "steps_height_width_above_width_below": steps}


if __name__ == "__main__":
    out = {"sheet": measure(SHEET, 71, 1356, 1060.5)}
    if len(sys.argv) > 1:
        sys.path.insert(0, HERE)
        from measure_sheet_4 import figures
        st = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(np.float64)
        x0, x1, top, sole = figures(st)[1][0]
        out["maps_still"] = dict(measure(sys.argv[1], top, sole, 0.5 * (x0 + x1)), file=os.path.basename(sys.argv[1]))
    json.dump(out, open(os.path.join(HERE, "tower_table.json"), "w"), indent=1)
    for name, d in out.items():
        print(name, "steps", d["steps_height_width_above_width_below"])
        print(name, "widths", [(r["z"], r["width"]) for r in d["rows"][::3]])
        print(name, "runs near the top", [(r["z"], r.get("gold_runs")) for r in d["rows"][:8]])

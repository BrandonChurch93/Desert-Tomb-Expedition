"""King 6, follow-up 8 (Dec 3, 10:32 AM MT): the foot block's outline on the sheet, row by row from the hem to the sole,
read as measure_widths.py reads the rows above it (a pixel is the figure's when it differs from the wall's colour in
its own row), and set beside the mesh's rows of widths_built.json (measure_mesh_widths.py). Draws nothing.
Writes foot_table.json. Run: python3 measure_foot.py
"""
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")
TOP, SOLE, CX = 71, 1356, 1060.5
H = float(SOLE - TOP)
THR, GAP = 0.075, 8


def main():
    im = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float32) / 255.0
    built = {}
    p = os.path.join(HERE, "widths_built.json")
    if os.path.exists(p):
        built = json.load(open(p)).get("profile_built", {})
    rows = {}
    for f in [round(0.100 - 0.005 * i, 3) for i in range(0, 20)]:
        y = int(round(SOLE - f * H))
        row = im[y - 1:y + 2].mean(0)
        wall = np.median(np.concatenate([row[int(CX) - 285:int(CX) - 235], row[int(CX) + 235:int(CX) + 285]]), axis=0)
        m = np.abs(row - wall).max(-1) > THR

        def edge(step):
            x, miss, last = int(CX), 0, int(CX)
            while 0 < x < im.shape[1] - 1 and miss <= GAP and abs(x - CX) < 232:
                if m[x]:
                    last, miss = x, 0
                else:
                    miss += 1
                x += step
            return last
        l, r = edge(-1), edge(+1)
        b = built.get(f"{f:.3f}")
        rows[f"{f:.3f}"] = {"sheet_left": round((l - CX) / H, 4), "sheet_right": round((r - CX) / H, 4), "sheet": round((r - l + 1) / H, 4),
                            "built": b, "diff": None if b is None else round(b - (r - l + 1) / H, 4)}
        print(f"  {f:.3f} H  sheet {rows[f'{f:.3f}']['sheet']:.4f} ({rows[f'{f:.3f}']['sheet_left']:+.4f} {rows[f'{f:.3f}']['sheet_right']:+.4f})  built {b}  diff {rows[f'{f:.3f}']['diff']}")
    json.dump({"sheet": os.path.basename(SHEET), "rows": rows}, open(os.path.join(HERE, "foot_table.json"), "w"), indent=1)


if __name__ == "__main__":
    main()

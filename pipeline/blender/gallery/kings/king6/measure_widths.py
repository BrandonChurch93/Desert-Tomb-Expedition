"""King 6 on its sheet: the outline's width by height, measured again with a mask that keeps the pale dust.

The first pass (measure_sheet.py) took the figure as warm gold, blue inlay or bright pixels. Dust in half shadow on the
shoulders' upper faces is neither, so the shoulders were read too narrow. Here a pixel belongs to the figure when it
differs from the wall's colour in its own row (the wall is read beside the figure, in the same row).
No line is drawn on any picture. Writes widths_table.json. Run: python3 measure_widths.py
"""
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")
TOP, SOLE, CX = 71, 1356, 1060.5       # from sheet_table.json (crown's top row, sole row, centre)
H = float(SOLE - TOP)
THR = 0.075
GAP = 8


def main():
    im = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float32) / 255.0
    out = {}
    for f in [round(0.74 - 0.005 * i, 3) for i in range(0, 131)]:
        y = int(round(SOLE - f * H))
        row = im[y - 1:y + 2].mean(0)
        wall = np.median(np.concatenate([row[int(CX) - 285:int(CX) - 235], row[int(CX) + 235:int(CX) + 285]]), axis=0)
        m = np.abs(row - wall).max(-1) > THR
        # walk out from the centre, bridging small gaps
        def edge(step):
            x = int(CX)
            miss = 0
            last = x
            while 0 < x < im.shape[1] - 1 and miss <= GAP and abs(x - CX) < 232:
                if m[x]:
                    last, miss = x, 0
                else:
                    miss += 1
                x += step
            return last
        l, r = edge(-1), edge(+1)
        out[f] = {"left": round((l - CX) / H, 4), "right": round((r - CX) / H, 4), "width": round((r - l + 1) / H, 4)}
    names = {"shoulder": 0.705, "shoulder_low": 0.69, "upper_arm": 0.62, "elbow": 0.55, "hip": 0.40, "knee": 0.22, "hem": 0.10}
    table = {k: out[v] | {"height": v} for k, v in names.items()}
    for k, v in table.items():
        print(f"  {k:14s} at {v['height']:.3f}H  width {v['width']:.4f}  left {v['left']:+.4f} right {v['right']:+.4f}")
    json.dump({"sheet": os.path.basename(SHEET), "threshold": THR, "named": table, "profile": {f"{k:.3f}": v for k, v in out.items()}},
              open(os.path.join(HERE, "widths_table.json"), "w"), indent=1)
    prof = [(k, round(0.5 * v["width"], 4)) for k, v in out.items()]
    print("half widths:", [p for p in prof if abs((p[0] * 1000) % 20) < 1e-6 or p[0] > 0.66])


if __name__ == "__main__":
    main()

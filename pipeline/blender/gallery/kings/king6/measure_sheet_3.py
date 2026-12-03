"""King 6 on its sheet, third measuring pass (the lead's follow-up of Dec 3, 8:03 AM MT). No line is drawn on any
picture; nothing is saved but numbers.

  python3 pipeline/blender/gallery/kings/king6/measure_sheet_3.py            # the sheet -> sheet_table_3.json
  python3 pipeline/blender/gallery/kings/king6/measure_sheet_3.py <still>    # the same code on a front still of the
                                                                             # figure with its maps -> built_table_3.json

Measured, in fractions of H (soles to the crown's top), on the zigzag: the blue band's width across the band (the
row's blue extent times the cosine of the band's lean, on rows in the middle of a run between two turns), and which
stone lies at each height (lapis or turquoise). The shoulder line is measured by measure_shoulder.py from the two
outline tables; the foot block's sizes are in sheet_table.json (measure_sheet.py) and built_table.json.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(ROOT, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")


def frame(path):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    if path == SHEET:
        top, sole, cx = 71, 1356, 1060.5           # measure_sheet.py: King 6, the second figure from the left
        x0, x1 = int(cx - 0.19 * (sole - top)), int(cx + 0.19 * (sole - top))
        bg = np.median(im[top:sole, x0 - 40:x0 - 10].reshape(-1, 3), axis=0)
        fig = np.abs(im - bg).sum(axis=2) > 60
        fig[:, :x0] = False
        fig[:, x1:] = False
    else:
        bg = im[5, 5]
        fig = np.abs(im - bg).sum(axis=2) > 30
        rows = np.nonzero(fig.any(axis=1))[0]
        cols = np.nonzero(fig.any(axis=0))[0]
        top, sole, cx = int(rows[0]), int(rows[-1]), 0.5 * (cols[0] + cols[-1])
    return im, fig, top, sole, cx


def measure(path):
    im, fig, top, sole, cx = frame(path)
    H = float(sole - top)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]

    def row(zf):
        return int(round(sole - zf * H))

    def half(zf):
        xs = np.nonzero(fig[row(zf)])[0]
        return (xs.max() - xs.min()) / 2.0 / H if len(xs) else 0.0

    out = {}
    # ---- the zigzag --------------------------------------------------------------------------------------------
    blue = (b > r + 25) & (b > 80) & (g > r - 10)
    stone = b > r - 5                      # every pixel that is not gold: blue stone, dark stone and the joints
    lapis = blue & (g < 0.55 * b)
    turq = blue & (g > 0.8 * b)
    bands = {}
    for name, (xa, xb) in {"left": (cx - 0.105 * H, cx - 0.015 * H), "right": (cx + 0.015 * H, cx + 0.105 * H)}.items():
        xa, xb = int(xa), int(xb)
        rows, ext = [], []
        for y in range(row(0.47), row(0.10)):
            xs = np.nonzero(blue[y, xa:xb])[0]
            if len(xs) >= 4:
                run = int(blue[y, xa + xs.min():xa + xs.max() + 1].sum())
                a_, b_ = xs.min() + xa, xs.max() + xa          # from the blue run outward while the pixels are not gold
                while a_ > xa and stone[y, a_ - 1]:
                    a_ -= 1
                while b_ < xb and stone[y, b_ + 1]:
                    b_ += 1
                ext.append((b_ - a_ + 1) / H)
                rows.append(((sole - y) / H, (xs.mean() + xa - cx) / H, run / H,
                             int(lapis[y, xa:xb].sum()), int(turq[y, xa:xb].sum())))
        z = np.array([q[0] for q in rows]); xm = np.array([q[1] for q in rows]); run = np.array([q[2] for q in rows])
        sm = np.convolve(xm, np.ones(9) / 9, mode="same")
        slope = np.gradient(sm, z)                       # dx/dz of the band's middle line
        mid = np.abs(slope) > 0.6                        # rows inside a run, away from the turns
        cosv = 1.0 / np.sqrt(1.0 + slope ** 2)
        across = run[mid] * cosv[mid]
        between = np.array(ext)[mid] * cosv[mid]         # the band between its two gold edges, across the band
        stones = []
        for z0 in np.arange(0.46, 0.10, -0.01):
            sel = [q for q in rows if z0 - 0.01 < q[0] <= z0]
            la, tu = sum(q[3] for q in sel), sum(q[4] for q in sel)
            stones.append((round(float(z0), 2), "lapis" if la > 1.3 * tu else ("turquoise" if tu > 1.3 * la else "both")))
        bands[name] = {"rows": len(rows), "band_between_gold_edges_across_median": round(float(np.median(between)), 4),
                       "band_between_gold_edges_across_p25_p75": [round(float(np.percentile(between, 25)), 4), round(float(np.percentile(between, 75)), 4)],
                       "band_width_across_median": round(float(np.median(across)), 4),
                       "band_width_across_p25_p75": [round(float(np.percentile(across, 25)), 4), round(float(np.percentile(across, 75)), 4)],
                       "stone_by_height": stones}
    out["zigzag"] = bands
    return out


if __name__ == "__main__":
    if len(sys.argv) > 1:
        res, name = measure(os.path.abspath(sys.argv[1])), "built_table_3.json"
    else:
        res, name = measure(SHEET), "sheet_table_3.json"
    json.dump(res, open(os.path.join(HERE, name), "w"), indent=1)
    print(json.dumps(res)[:3000])

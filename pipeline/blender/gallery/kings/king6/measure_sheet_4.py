"""King 6: the gold beside Kings 5 and 7, and the zigzag's two stones across the band, on the sheet (the lead's
follow-up of Dec 3, 9:12 AM MT). No line is drawn on any picture; nothing is saved but numbers.

  python3 pipeline/blender/gallery/kings/king6/measure_sheet_4.py [a front still of the maps]   -> sheet_table_4.json

Gold: the four figures are found by the columns that hold gold pixels (r > g > b, r - b > 60 of 255). In each figure's
body field (0.12 H to 0.62 H, the middle 60 % of its width) the gold pixels' colour is read in linear light: the median
of the mid tones (between the 35th and the 75th hundredth of luminance, clear of the deep reflections and of the
highlights), given as a ratio to its red; and how far the highlights stand over the middle tone (p99 / p50 and
p90 / p50 of the luminance), a rough sign of polish: a smoother gold has smaller, brighter highlights.

Zigzag: row by row through King 6's bands, each run of blue pixels (lapis or turquoise, rule as in measure_lapis.py)
is read from the figure's middle line outward: which stone lies inside, which outside, and how wide each is.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(ROOT, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")


def lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def figures(im):
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    gold = (r > g) & (g > b) & (r - b > 60)
    col = gold.sum(axis=0).astype(float)
    k = np.ones(41) / 41.0
    on = np.convolve(col, k, mode="same") > 0.04 * im.shape[0]
    segs, s = [], None
    for i, v in enumerate(on):
        if v and s is None:
            s = i
        if not v and s is not None:
            if i - s > 120:
                segs.append((s, i))
            s = None
    if s is not None:
        segs.append((s, len(on)))
    out = []
    for x0, x1 in segs:
        rows = np.nonzero(gold[:, x0:x1].sum(axis=1) > 0.05 * (x1 - x0))[0]
        out.append((x0, x1, int(rows[0]), int(rows[-1])))
    return gold, out


def gold_of(im, gold, fig):
    x0, x1, top, sole = fig
    H = sole - top
    cx = 0.5 * (x0 + x1)
    w = x1 - x0
    ya, yb = int(sole - 0.62 * H), int(sole - 0.12 * H)
    xa, xb = int(cx - 0.30 * w), int(cx + 0.30 * w)
    px = im[ya:yb, xa:xb][gold[ya:yb, xa:xb]]
    L = lin(px)
    lum = L @ np.array([0.2126, 0.7152, 0.0722])
    p = np.percentile(lum, [10, 35, 50, 75, 90, 99])
    mid = L[(lum >= p[1]) & (lum <= p[3])]
    med = np.median(mid, axis=0)
    return {"columns": [int(x0), int(x1)], "crown_row": int(top), "sole_row": int(sole), "gold_pixels": int(len(px)),
            "mid_tone_linear_median": [round(float(v), 4) for v in med],
            "mid_tone_ratio_to_red": [1.0, round(float(med[1] / med[0]), 3), round(float(med[2] / med[0]), 3)],
            "mid_tone_srgb_median": [int(v) for v in np.median(px[(lum >= p[1]) & (lum <= p[3])], axis=0)],
            "luminance_p10_p50_p90_p99": [round(float(p[0]), 4), round(float(p[2]), 4), round(float(p[4]), 4), round(float(p[5]), 4)],
            "highlight_p99_over_p50": round(float(p[5] / p[2]), 2), "highlight_p90_over_p50": round(float(p[4] / p[2]), 2),
            "shade_p10_over_p50": round(float(p[0] / p[2]), 2)}


def zigzag(im, top, sole, cx):
    H = float(sole - top)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    blue = (b > r + 25) & (b > 80) & (g > r - 10)
    lap = blue & (g < 0.55 * b)
    tur = blue & (g > 0.8 * b)
    res = {}
    for name, sgn in (("left", -1), ("right", 1)):
        bins = {}
        for y in range(int(sole - 0.71 * H), int(sole - 0.10 * H)):
            zf = (sole - y) / H
            xs = [int(round(cx + sgn * i)) for i in range(int(0.015 * H), int(0.16 * H))]
            row_b = blue[y, xs]
            i = 0
            n = len(xs)
            while i < n:
                if not row_b[i]:
                    i += 1
                    continue
                j, gap, last = i, 0, i
                while j < n and gap <= 2:
                    if row_b[j]:
                        last, gap = j, 0
                    else:
                        gap += 1
                    j += 1
                run = xs[i:last + 1]
                i = last + 1
                if len(run) < 5:
                    continue
                il = [k for k, xx in enumerate(run) if lap[y, xx]]
                it = [k for k, xx in enumerate(run) if tur[y, xx]]
                d = bins.setdefault(round(int(zf / 0.03) * 0.03, 2), {"lapis_only": 0, "turquoise_only": 0, "lapis_inside": 0, "lapis_outside": 0, "wl": [], "wt": [], "w": []})
                d["w"].append(len(run))
                if len(il) >= 2 and len(it) >= 2:
                    d["lapis_inside" if np.mean(il) < np.mean(it) else "lapis_outside"] += 1
                    d["wl"].append(len(il)); d["wt"].append(len(it))
                elif len(il) >= 2:
                    d["lapis_only"] += 1
                elif len(it) >= 2:
                    d["turquoise_only"] += 1
        rows = []
        for zf in sorted(bins, reverse=True):
            d = bins[zf]
            rows.append({"z": zf, "runs": len(d["w"]), "lapis_only": d["lapis_only"], "turquoise_only": d["turquoise_only"],
                         "both_lapis_inside": d["lapis_inside"], "both_lapis_outside": d["lapis_outside"],
                         "run_px_median": float(np.median(d["w"])),
                         "lapis_px_median_where_both": float(np.median(d["wl"])) if d["wl"] else None,
                         "turquoise_px_median_where_both": float(np.median(d["wt"])) if d["wt"] else None})
        res[name] = rows
    res["pixels"] = {"lapis": int(lap[int(sole - 0.71 * H):int(sole - 0.10 * H), int(cx - 0.16 * H):int(cx + 0.16 * H)].sum()),
                     "turquoise": int(tur[int(sole - 0.71 * H):int(sole - 0.10 * H), int(cx - 0.16 * H):int(cx + 0.16 * H)].sum())}
    return res


if __name__ == "__main__":
    im = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float64)
    gold, figs = figures(im)
    out = {"sheet": {"kings": {}}}
    for n, f in enumerate(figs):
        out["sheet"]["kings"][str(5 + n)] = gold_of(im, gold, f)
    out["sheet"]["zigzag_king6"] = zigzag(im, 71, 1356, 1060.5)
    if len(sys.argv) > 1:
        st = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(np.float64)
        g2, f2 = figures(st)
        if f2:
            out["maps_still"] = {"file": os.path.basename(sys.argv[1]), "gold": gold_of(st, g2, f2[0])}
            x0, x1, top, sole = f2[0]
            out["maps_still"]["zigzag"] = zigzag(st, top, sole, 0.5 * (x0 + x1))
    json.dump(out, open(os.path.join(HERE, "sheet_table_4.json"), "w"), indent=1)
    for k, v in out["sheet"]["kings"].items():
        print("KING", k, v)
    for side in ("left", "right"):
        for r in out["sheet"]["zigzag_king6"][side]:
            print("ZZ", side, r)
    print("ZZ pixels", out["sheet"]["zigzag_king6"]["pixels"])
    if "maps_still" in out:
        print("MAPS", out["maps_still"]["gold"])
        print("MAPS ZZ pixels", out["maps_still"]["zigzag"]["pixels"])

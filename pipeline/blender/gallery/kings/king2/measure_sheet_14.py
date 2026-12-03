"""Follow-up 14: the head's large form on the sheet T-D, by code. Nothing is drawn on any picture.

Run:  python3 measure_sheet_14.py [a maps still framed as the sheet]
Per row from 0.800 H to 0.905 H (every 0.005 H), in parts of H from the figure's middle:
- gold: the run of gold pixels that holds the middle (the bare face between the beard's sides, or between the backdrop);
- blue: the outermost pixels of blue hue (200 to 260 degrees) on that row, the beard and the moustache.
From these: the height at which the beard first reaches the face's sides (the beard's rise toward the ears), the bare
gold face's width at each height, and the bare face's length (cap's lower edge 0.937 H to the lowest row whose middle
is gold) against its greatest width.
Writes sheet_table_14.json beside this file.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
T = json.load(open(os.path.join(HERE, "sheet_table.json")))
H, CX, SOLE = T["H_px"], T["centre_x_px"], T["sole_y_px"]


def hsv(a):
    mx, mn = a.max(-1), a.min(-1)
    d = mx - mn
    h = np.zeros(mx.shape)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = d > 1e-6
    hr = (((g - b) / np.where(m, d, 1)) % 6); hg = ((b - r) / np.where(m, d, 1)) + 2; hb = ((r - g) / np.where(m, d, 1)) + 4
    h = np.where(mx == r, hr, np.where(mx == g, hg, hb)) * 60
    return np.where(m, h, 0), np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def rows(path):
    a = np.asarray(Image.open(path).convert("RGB")).astype(float) / 255
    hh, ss, vv = hsv(a)
    blue = (hh > 200) & (hh < 262) & (ss > 0.18) & (vv > 0.08)
    gold = (hh > 18) & (hh < 62) & (ss > 0.35) & (vv > 0.18)
    out = {}
    half = int(0.085 * H)
    for i in range(22):
        f = 0.800 + 0.005 * i
        y = int(round(SOLE - f * H))
        b = blue[y - 1:y + 2, CX - half:CX + half + 1].sum(0) >= 2
        g = gold[y - 1:y + 2, CX - half:CX + half + 1].sum(0) >= 2
        xs = np.nonzero(b)[0]
        # the gold run that holds the middle (a gap of up to 3 pixels is bridged: the nose's shadow, a lip's line)
        c = half; lo = hi = None
        if g[c - 3:c + 4].any():
            lo = hi = c
            miss = 0
            while lo > 0 and miss < 4:
                lo -= 1; miss = 0 if g[lo] else miss + 1
            lo += miss
            miss = 0
            while hi < 2 * half and miss < 4:
                hi += 1; miss = 0 if g[hi] else miss + 1
            hi -= miss
        out["%.3f" % f] = {"gold_width_H": None if lo is None else round((hi - lo + 1) / H, 4),
                           "blue_width_H": None if len(xs) < 3 else round((xs[-1] - xs[0] + 1) / H, 4),
                           "blue_pixels": int(b.sum())}
    return out


def summary(r):
    keys = sorted(r)
    side = [k for k in keys if (r[k]["blue_width_H"] or 0) > 0.085 and r[k]["blue_pixels"] > 12]
    gw = [(r[k]["gold_width_H"] or 0, k) for k in keys]
    low = min((k for k in keys if (r[k]["gold_width_H"] or 0) > 0.02), default=None)
    wmax = max(gw)
    return {"beard_reaches_the_sides_up_to_H": side[-1] if side else None,
            "bare_gold_face_lowest_row_H": low, "bare_gold_face_widest_H": wmax[0], "widest_at_H": wmax[1],
            "bare_face_length_from_cap_edge_0.937_H": None if low is None else round(0.937 - float(low), 3),
            "length_over_width": None if low is None or not wmax[0] else round((0.937 - float(low)) / wmax[0], 2)}


out = {"sheet": rows(SHEET)}
out["sheet_summary"] = summary(out["sheet"])
if len(sys.argv) > 1:
    out["maps_still"] = rows(sys.argv[1])
    out["maps_still_summary"] = summary(out["maps_still"])
json.dump(out, open(os.path.join(HERE, "sheet_table_14.json"), "w"), indent=1)
for k in sorted(out["sheet"]):
    m = out.get("maps_still", {}).get(k, {})
    print(k, "sheet gold %s blue %s (%d)" % (out["sheet"][k]["gold_width_H"], out["sheet"][k]["blue_width_H"], out["sheet"][k]["blue_pixels"]),
          "| still gold %s blue %s (%s)" % (m.get("gold_width_H"), m.get("blue_width_H"), m.get("blue_pixels")))
print(json.dumps(out["sheet_summary"])); print(json.dumps(out.get("maps_still_summary")))

"""King 6, follow-up 8 (Dec 3, 10:32 AM MT): the zigzag bands on the sheet and on a front still of the maps, by the same code.

Reads: where the stone begins and ends, the band's breadth (the run of stone across a row, and that run turned
square to the band by the slope between its turns), the turns (height, distance from the middle line), the amplitude
and the period, the chevrons over the arms, the centre band's two lines, and the sRGB medians of lapis and turquoise.
With the albedo's file as a third argument it also gives the medians of the stones' texels in the albedo itself.

    python3 measure_zigzag_2.py [front still of the maps] [albedo png]
Writes zigzag_table.json beside this file. Draws nothing.
"""
import json, sys, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = "references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png"


def frame_of_still(im):
    a = im.astype(int)
    bg = a[5, 5]
    m = np.abs(a - bg).sum(axis=2) > 30
    rows = np.nonzero(m.any(axis=1))[0]
    cols = np.nonzero(m.any(axis=0))[0]
    return int(rows[0]), int(rows[-1]), 0.5 * (cols[0] + cols[-1])


def stone_mask(im):
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    return (b > r + 25) & (b > 80) & (g > r - 10)


def read(im, top, sole, cx):
    H = float(sole - top)
    blue = stone_mask(im)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    res = {}
    for name, (x0, x1) in {"viewer_left": (cx - 0.105 * H, cx - 0.015 * H), "viewer_right": (cx + 0.015 * H, cx + 0.105 * H)}.items():
        x0, x1 = int(x0), int(x1)
        rows = []
        for y in range(top, sole):
            xs = np.nonzero(blue[y, x0:x1])[0]
            if len(xs) >= 3:
                # the longest run of stone in the row (gaps up to 5 pixels, 0.004 H, belong to the band)
                runs, s = [], xs[0]
                for a_, b_ in zip(xs[:-1], xs[1:]):
                    if b_ - a_ > 5:      # joints between the pieces and glints on them are not the band's edge
                        runs.append((s, a_)); s = b_
                runs.append((s, xs[-1]))
                s, e = max(runs, key=lambda q: q[1] - q[0])
                rows.append(((sole - y) / H, abs((0.5 * (s + e) + x0 - cx)) / H, (e - s + 1) / H, len(runs)))
        if not rows:
            continue
        zs = np.array([q[0] for q in rows]); xm = np.array([q[1] for q in rows]); wr = np.array([q[2] for q in rows])
        k = 9
        sm = np.convolve(xm, np.ones(k) / k, mode="same")
        turns = []
        for i in range(k, len(sm) - k):
            w = sm[i - k:i + k + 1]
            if (sm[i] == w.max() or sm[i] == w.min()) and (not turns or abs(zs[i] - turns[-1][0]) > 0.02):
                turns.append((round(float(zs[i]), 4), round(float(sm[i]), 4)))
        # the breadth square to the band: midway between two turns the row's run times the slope's cosine
        breadth = []
        for (za, xa), (zb, xb) in zip(turns[:-1], turns[1:]):
            zmid = 0.5 * (za + zb)
            sel = np.abs(zs - zmid) < 0.25 * abs(za - zb)
            if sel.sum() >= 3:
                run = float(np.median(wr[sel]))
                cosv = abs(za - zb) / float(np.hypot(za - zb, xa - xb))
                breadth.append((round(zmid, 4), round(run, 4), round(run * cosv, 4)))
        outer = [x for _, x in turns if x > np.mean([q[1] for q in turns])]
        inner = [x for _, x in turns if x <= np.mean([q[1] for q in turns])]
        dz = [abs(a[0] - b[0]) for a, b in zip(turns[:-1], turns[1:])]
        below = [d for (a, b), d in zip(zip(turns[:-1], turns[1:]), dz) if max(a[0], b[0]) < 0.52]
        res[name] = {
            "stone_begins_at": round(float(zs.max()), 4), "stone_ends_at": round(float(zs.min()), 4),
            "turns_height_and_distance": turns,
            "outer_turns_median": round(float(np.median(outer)), 4) if outer else None,
            "inner_turns_median": round(float(np.median(inner)), 4) if inner else None,
            "amplitude_of_the_middle_line": round(float(np.median(outer) - np.median(inner)), 4) if outer and inner else None,
            "outer_edge_p98": round(float(np.percentile(xm + 0.5 * wr, 98)), 4), "inner_edge_p2": round(float(np.percentile(xm - 0.5 * wr, 2)), 4),
            "period_two_turns_below_arms": round(2 * float(np.median(below)), 4) if below else None,
            "breadth_mid_run_and_square": breadth,
            "breadth_square_median": round(float(np.median([q[2] for q in breadth])), 4) if breadth else None,
            "run_across_row_median_below_arms": round(float(np.median(wr[zs < 0.50])), 4),
            "chevron_rows_over_0.60": [(round(float(z), 3), round(float(x), 4), round(float(w), 4)) for z, x, w in zip(zs, xm, wr) if z > 0.60][::6],
        }
    # the centre band: the two fine lines are the darkest columns each side of the middle line, 0.15 to 0.45 H
    ya, yb = int(sole - 0.45 * H), int(sole - 0.15 * H)
    lum = (0.2126 * r + 0.7152 * g + 0.0722 * b)[ya:yb]
    lines = {}
    for name, sg in (("viewer_left", -1), ("viewer_right", 1)):
        cols = [(float(np.median(lum[:, int(round(cx + sg * d * H))])), d) for d in np.arange(0.008, 0.027, 1.0 / H)]
        base = float(np.median([c[0] for c in cols]))
        dv, dd = min(cols)
        lines[name] = {"line_at": round(float(dd), 4), "darker_than_the_strip_by": round(1.0 - dv / base, 3)}
    res["centre_band"] = {"lines": lines, "width": round(lines["viewer_left"]["line_at"] + lines["viewer_right"]["line_at"], 4)}
    # the stones' colours (sRGB, 0 to 255): lapis is the dark blue stone, turquoise the light one
    reg = (slice(top, sole), slice(int(cx - 0.11 * H), int(cx + 0.11 * H)))
    for nm, m in (("lapis", blue & (g < b * 0.62)), ("turquoise", blue & (g > b * 0.80))):
        px = im[reg][m[reg]]
        res[nm + "_srgb_median"] = [int(v) for v in np.median(px, axis=0)] if len(px) else None
        res[nm + "_pixels"] = int(len(px))
    return res


def main():
    out = {}
    sh = np.asarray(Image.open(SHEET).convert("RGB")).astype(float)
    out["sheet"] = read(sh, 71, 1356, 1060.5)
    if len(sys.argv) > 1:
        st = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float)
        top, sole, cx = frame_of_still(st)
        out["maps_still"] = read(st, top, sole, cx)
        out["maps_still"]["file"] = sys.argv[1]
    if len(sys.argv) > 2:
        al = np.asarray(Image.open(sys.argv[2]).convert("RGB")).astype(float)
        r, g, b = al[..., 0], al[..., 1], al[..., 2]
        blue = (b > r + 25) & (b > 60)
        out["albedo"] = {"file": sys.argv[2]}
        for nm, m in (("lapis", blue & (g < b * 0.50)), ("turquoise", blue & (g > b * 0.50))):  # the map: the hall's flame colour is taken out
            px = al[m]
            out["albedo"][nm + "_srgb_median"] = [int(v) for v in np.median(px, axis=0)] if len(px) else None
            out["albedo"][nm + "_texels"] = int(len(px))
    json.dump(out, open(os.path.join(HERE, "zigzag_table.json"), "w"), indent=1)
    for k, v in out.items():
        print("==", k)
        for kk, vv in v.items():
            print("  ", kk, json.dumps(vv)[:900])


main()

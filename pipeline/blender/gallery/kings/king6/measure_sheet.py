"""Measure King 6 on its sheet (keys T-E) by code. No line is drawn on any picture.

King 6 is the second figure from the left on
references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png
(tower crown, beard, staff and coil of rope, gold robe with blue zigzag).

Run from the repo root:
  python3 pipeline/blender/gallery/kings/king6/measure_sheet.py
Writes pipeline/blender/gallery/kings/king6/sheet_table.json and prints the table.
Rows are in sheet pixels (2720x1530). Fractions are of H, soles to the crown's top.
"""
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png")
X0, X1 = 820, 1300
GAP = 16  # the column of the sheet that holds the second figure from the left


def load():
    im = np.asarray(Image.open(SHEET).convert("RGB")).astype(np.float32) / 255.0
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mx, mn = im.max(-1), im.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-5)
    return im, r, g, b, mx, sat


def runs(mask_row):
    """Return (left, right) of the widest run of True in a 1D mask, or None."""
    # bridge gaps of up to GAP pixels (dark seams and black reflections inside the gold), then take the widest run
    m = np.array(mask_row, dtype=bool)
    idx = np.where(m)[0]
    for a, c in zip(idx[:-1], idx[1:]):
        if 1 < c - a <= GAP:
            m[a:c] = True
    mask_row = m
    best, start = None, None
    for i, v in enumerate(list(mask_row) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if best is None or i - start > best[1] - best[0]:
                best = (start, i - 1)
            start = None
    return best


def main():
    im, r, g, b, val, sat = load()
    # Figure: warm gold (r > b by a margin) or blue inlay, against a neutral grey wall and a grey stone plinth.
    # The wall reads r-b near 0.04 to 0.08 and value under 0.40; dusted gold (the tower, the foot block's top) reads
    # r-b near 0.18 and value over 0.7; clean gold reads saturation over 0.45. The plinth's stone is pale and nearly
    # neutral, so the soles are found apart: the last row that still holds a wide run of clean gold.
    warm = (r - b > 0.13) & (val > 0.25)
    blue = (b - r > 0.10) & (val > 0.25)
    fig = warm | blue | (val > 0.50)
    strong = (sat > 0.45) & (r - b > 0.20)
    span = {}
    for y in range(0, 1530):
        rr = runs(fig[y, X0:X1])
        if rr and rr[1] - rr[0] >= 12:
            span[y] = (rr[0] + X0, rr[1] + X0)
    ys = sorted(span)
    # the figure is one connected column of rows; take the longest consecutive block
    blocks, cur = [], [ys[0]]
    for y in ys[1:]:
        if y - cur[-1] <= 3:
            cur.append(y)
        else:
            blocks.append(cur)
            cur = [y]
    blocks.append(cur)
    body = max(blocks, key=len)
    top = body[0]
    sole = max(y for y in body if y > top + 800 and strong[y, X0:X1].sum() >= 120)
    body = [y for y in body if y <= sole]
    H = float(sole - top)
    cx = float(np.median([0.5 * (span[y][0] + span[y][1]) for y in body]))

    def w(y):
        a, c = span[y]
        return c - a + 1

    def frac(y):
        return round((sole - y) / H, 4)

    def wf(px):
        return round(px / H, 4)

    widths = {y: w(y) for y in body}

    # --- landmarks from the outline (width profile), top to bottom ---
    # tower: from the top down to the first row where the width jumps by > 25 % within 6 rows (the cap's flared top)
    cap_top = None
    for y in body[70:400]:
        if widths[y] > 1.25 * np.median([widths[k] for k in range(y - 30, y - 6)]):
            cap_top = y
            break
    tower_w_top = int(max(widths[y] for y in range(top + 20, top + 45)))
    tower_w_base = int(np.median([widths[y] for y in range(cap_top - 26, cap_top - 6)]))
    cap_w_top = int(max(widths[y] for y in range(cap_top, cap_top + 30)))
    # cap bottom at the sides: the narrowest row between the cap top and the ears (the cap tapers down to the head)
    seg = list(range(cap_top + 30, cap_top + 140))
    cap_side_bottom = min(seg, key=lambda y: widths[y])
    cap_w_bottom = widths[cap_side_bottom]
    # head width with the ears: widest row in the 70 rows under the cap's side bottom
    seg = list(range(cap_side_bottom, cap_side_bottom + 70))
    ear_row = max(seg, key=lambda y: widths[y])
    head_w_ears = widths[ear_row]
    # beard bottom / neck: the narrowest row between the ears and the shoulders
    seg = list(range(ear_row + 20, ear_row + 150))
    neck_row = min(seg, key=lambda y: widths[y])
    neck_w = widths[neck_row]
    # shoulders: first row under the neck where the width passes 85 % of the widest row of the trunk
    w_max_row = max([y for y in body if y < top + 0.6 * H], key=lambda y: widths[y])
    w_max = widths[w_max_row]
    sh_row = next(y for y in range(neck_row, w_max_row) if widths[y] >= 0.85 * w_max)
    # hem: the robe ends in a step; under it stands the foot block. Find the narrowest row in the lowest 20 % above the foot block.
    seg = list(range(int(top + 0.80 * H), int(top + 0.95 * H)))
    hem_row = min(seg, key=lambda y: widths[y])
    hem_w = widths[hem_row]
    foot_w = int(np.median([widths[y] for y in range(hem_row + 20, int(sole - 0.035 * H))]))
    hips_row = int(top + 0.60 * H)
    knee_row = int(top + 0.78 * H)

    # --- the blue zigzag: rows and count of turns ---
    bl = blue[:, X0:X1]
    blue_rows = [y for y in body if bl[y].sum() >= 3]
    zig_top, zig_bottom = blue_rows[0], blue_rows[-1]
    # left band (viewer's left of the centre line): mean x of blue per row, then count direction changes
    def band_turns(side):
        xs = []
        for y in range(int(top + 0.47 * H), zig_bottom):
            cols = np.where(blue[y, X0:X1])[0] + X0
            cols = cols[cols < cx] if side < 0 else cols[cols > cx]
            if len(cols) >= 3:
                xs.append((y, float(np.median(cols))))
        if len(xs) < 20:
            return 0, None, None
        arr = np.array([x for _, x in xs])
        k = 9
        sm = np.convolve(arr, np.ones(k) / k, mode="valid")
        d = np.sign(np.diff(sm))
        d = d[d != 0]
        turns = int((d[1:] != d[:-1]).sum())
        return turns, float(arr.min()), float(arr.max())

    turns_l, zl_min, zl_max = band_turns(-1)
    turns_r, zr_min, zr_max = band_turns(+1)

    # --- the staff: a thin bright vertical bar left of the figure's centre, above the shoulder outline ---
    # above the shoulder row the staff stands free against the wall: a short run left of the neck
    staff_top = None
    staff_x = None
    for y in range(ear_row, sh_row + 40):
        row = fig[y, X0:int(cx)]
        # runs in this row
        start = None
        for i, v in enumerate(list(row) + [False]):
            if v and start is None:
                start = i
            elif not v and start is not None:
                if 6 <= i - start <= 30 and (i + X0) < cx - 40:
                    staff_top = y
                    staff_x = (start + X0, i - 1 + X0)
                start = None
            if staff_top:
                break
        if staff_top:
            break

    table = {
        "sheet": os.path.relpath(SHEET, REPO),
        "figure": "second from the left",
        "px": {"crown_top_row": top, "sole_row": sole, "H": H, "centre_x": cx},
        "heights_frac_of_H": {
            "crown_top": 1.0,
            "tower_base_cap_top": frac(cap_top),
            "cap_bottom_at_sides": frac(cap_side_bottom),
            "ears_widest_row": frac(ear_row),
            "neck_narrowest_row_beard_bottom": frac(neck_row),
            "shoulders_row_85pct_width": frac(sh_row),
            "widest_row_elbows": frac(w_max_row),
            "zigzag_top": frac(zig_top),
            "zigzag_bottom": frac(zig_bottom),
            "hem": frac(hem_row),
            "soles": 0.0,
            "staff_top": frac(staff_top) if staff_top else None,
        },
        "widths_frac_of_H": {
            "tower_top": wf(tower_w_top),
            "tower_base": wf(tower_w_base),
            "cap_top": wf(cap_w_top),
            "cap_bottom": wf(cap_w_bottom),
            "head_with_ears": wf(head_w_ears),
            "neck_beard_narrowest": wf(neck_w),
            "shoulders_elbows_widest": wf(w_max),
            "robe_at_hips_0.40H": wf(widths[hips_row]),
            "robe_at_knees_0.22H": wf(widths[knee_row]),
            "hem": wf(hem_w),
            "foot_block": wf(foot_w),
            "staff": wf(staff_x[1] - staff_x[0] + 1) if staff_x else None,
        },
        "zigzag": {"turns_left_band_below_arms": turns_l, "turns_right_band_below_arms": turns_r,
                   "left_band_x_range_frac": [wf(cx - zl_max), wf(cx - zl_min)] if zl_min else None,
                   "right_band_x_range_frac": [wf(zr_min - cx), wf(zr_max - cx)] if zr_min else None},
        "outline_profile_frac": [[frac(y), wf(widths[y]), wf(span[y][0] - cx), wf(span[y][1] - cx)] for y in body[::16]],
    }
    with open(os.path.join(HERE, "sheet_table.json"), "w") as f:
        json.dump(table, f, indent=1)
    for k in ("px", "heights_frac_of_H", "widths_frac_of_H", "zigzag"):
        print(k)
        for kk, vv in table[k].items():
            print(f"  {kk:38s} {vv}")
    print("outline_profile (height frac, width frac, left, right)")
    for row in table["outline_profile_frac"]:
        print("  ", row)


if __name__ == "__main__":
    main()

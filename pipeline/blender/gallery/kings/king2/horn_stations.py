"""King 2: the horn's thickness at five stations, read from a mask of the horn seen from the front (the sheet's
right horn, or the mesh's, drawn as a mask by code). The same lines are read on both, so the numbers compare.
No picture is opened and no mark is drawn. Thickness is a run of the mask along the stated line, as a fraction of H.

  1  over the top of the first turn: the column at 0.093 H from the centre line, down from the top edge
  2  the first turn's lower limb:    the column at 0.099 H, up from the lower edge
  3  the sweep, where it leaves:     the column at 0.142 H, down from the top edge
  4  the sweep, before the hook:     the column at 0.155 H, down from the top edge
  5  the hook near the tip:          the row at height 0.945 H, inward from the outer edge
"""
import numpy as np

STATIONS = (("1 over the top (x 0.093)", "col", 0.093, +1), ("2 lower limb (x 0.099)", "col", 0.099, -1),
            ("3 sweep, leaving (x 0.142)", "col", 0.142, +1), ("4 sweep, before the hook (x 0.155)", "col", 0.155, +1),
            ("5 hook (height 0.945)", "row", 0.945, -1))
CUT_X, CUT_F = 87.0 / 1164.0, 0.8986      # the mask keeps what lies outside the cap's top width and above the brow


def run(line, step, gap=0):
    """The run of the mask from its first pixel along the line; a break of up to `gap` pixels does not end it."""
    idx = np.where(line)[0]
    if len(idx) == 0:
        return 0
    i = idx.min() if step > 0 else idx.max()
    n, last, miss = 0, 0, 0
    while 0 <= i < len(line) and miss <= gap:
        n += 1
        if line[i]:
            last, miss = n, 0
        else:
            miss += 1
        i += step
    return last


def stations(mask, cx, hpx, y_sole):
    """mask[y, x] of the right horn; cx the centre line's column; y_sole the soles' row; hpx the pixels of H."""
    out = {}
    for name, kind, v, step in STATIONS:
        if kind == "col":
            # station 1: a dark groove of up to 0.008 H on the sheet's horn is not the hole of the curl
            n = run(mask[:, int(round(cx + v * hpx))], step, gap=int(0.008 * hpx) if name.startswith("1") else 0)
        else:
            n = run(mask[int(round(y_sole - v * hpx)), :], step)
        out[name] = round(n / hpx, 4)
    ys = np.where(mask.any(1))[0]; xs = np.where(mask.any(0))[0]
    col = xs.max()
    out["top"] = round((y_sole - ys.min()) / hpx, 4); out["bottom"] = round((y_sole - ys.max()) / hpx, 4)
    out["reach"] = round((col - cx) / hpx, 4)
    tip_rows = np.where(mask[:, col - 2:col + 1].any(1))[0]
    out["tip_lowest"] = round((y_sole - tip_rows.max()) / hpx, 4)
    sweep = mask[:, int(round(cx + 0.150 * hpx))]
    out["sweep_top_at_x_0.150"] = round((y_sole - np.where(sweep)[0].min()) / hpx, 4) if sweep.any() else None
    # Follow-up 7: the large form. The horn's area seen from the front (parts of H squared: its mass), and row by row
    # the runs of the mask outward from the cap's side (start and end, as distances from the centre line).
    out["area_front_H2"] = round(float(mask.sum()) / (hpx * hpx), 5)
    rows = {}
    for h in (0.925, 0.935, 0.945, 0.955, 0.965, 0.975, 0.985):
        line = mask[int(round(y_sole - h * hpx)), :]
        idx = np.where(line)[0]
        runs, start = [], None
        for i in range(len(line)):
            if line[i] and start is None:
                start = i
            if start is not None and (i == len(line) - 1 or not line[i + 1]):
                runs.append([round((start - cx) / hpx, 4), round((i + 1 - cx) / hpx, 4)]); start = None
        rows[str(h)] = [r for r in runs if r[1] - r[0] > 0.003]
    out["rows_runs_from_centre"] = rows
    return out

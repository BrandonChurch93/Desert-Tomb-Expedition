"""Second measuring pass on the sheet T-D for King 2 (the lead's follow-up 2): the cap's dome and edge, the horns'
reach, the feet under the hem, the count of scales across the robe and the cape. Read by code; no mark is drawn.

Run:  python3 pipeline/blender/gallery/kings/king2/measure_sheet_2.py
Writes pipeline/blender/gallery/kings/king2/sheet_table_2.json
"""
import json, os, sys
import numpy as np
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as M   # the first pass: masks and the figure's frame (it writes its own table again, unchanged)

main, gold, inlay, CX, Hpx, y_sole = M.main, M.gold, M.inlay, M.CX, M.Hpx, M.y_sole
f, w = M.f, M.w
out = {}

# Cap: the first row of the figure in each of the head's columns (the top's outline), the dome's rise over the edge.
tops = {dx: int(np.where(main[:, CX + dx])[0].min()) for dx in (-70, -60, -40, -20, 0, 20, 40, 60, 70)}
out["cap_top_outline_height"] = {str(dx): f(y) for dx, y in tops.items()}
# The cap's side: the run of the figure through the centre column, row by row, from the top down to the brow.
runs = {}
for y in range(M.y_cap_top + 2, M.y_brow + 1, 6):
    a, b = M.crun(y, CX)
    runs[f(y)] = w(b - a + 1)
out["cap_width_by_height_incl_horn_roots"] = runs
# The lower edge: the darkest row (the shadow under the edge) in the middle and at the cap's sides.
def edge_row(c0, c1):
    rows = range(M.y_cap_top + 60, M.y_cap_top + 150)
    return M.y_cap_top + 60 + int(np.argmin([M.V[y, c0:c1].mean() for y in rows]))
out["cap_lower_edge_height"] = {"middle": f(edge_row(CX - 12, CX + 12)), "left_side": f(edge_row(CX - 62, CX - 50)),
                                "right_side": f(edge_row(CX + 50, CX + 62))}

# Horns: all of the figure beside the cap, above the brow.
half_cap = int(0.5 * M.cap_w_top) + 3
for name, sl in (("left", slice(0, CX - half_cap)), ("right", slice(CX + half_cap, main.shape[1]))):
    m = np.zeros_like(main); m[:M.y_brow + 12, sl] = main[:M.y_brow + 12, sl]
    ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
    col_root = (CX - half_cap - 4) if name == "left" else (CX + half_cap + 4)
    root = np.where(m[:, col_root])[0]
    top_x = int(np.where(m[ys.min()])[0].mean())
    out["horn_" + name] = {"top": f(int(ys.min())), "bottom": f(int(ys.max())), "reach_from_centre": w(int(max(abs(xs.min() - CX), abs(xs.max() - CX)))),
                           "top_at_x_from_centre": w(abs(top_x - CX)), "thickness_at_root": w(int(root.max() - root.min() + 1)) if len(root) else None,
                           "area_px": int(m.sum())}
    # the outer tip: the horn's outermost column and the rows it holds
    col = xs.min() if name == "left" else xs.max()
    out["horn_" + name]["tip_height"] = f(int(np.where(m[:, col])[0].mean()))

# Feet under the hem: the gap between them and each foot's width, row by row.
feet = {}
for y in range(M.y_hem + 8, y_sole - 6, 8):
    row = gold[y]
    lab, n = ndimage.label(row)
    seg = [(int(np.where(lab == i)[0].min()), int(np.where(lab == i)[0].max())) for i in range(1, n + 1)]
    seg = [s for s in seg if s[1] - s[0] > 20]
    if len(seg) >= 2:
        feet[f(y)] = {"left_foot": w(seg[0][1] - seg[0][0] + 1), "gap": w(seg[1][0] - seg[0][1] - 1), "right_foot": w(seg[-1][1] - seg[-1][0] + 1)}
    elif len(seg) == 1:
        feet[f(y)] = {"one_run": w(seg[0][1] - seg[0][0] + 1)}
out["feet_by_height"] = feet
out["hem_height"] = f(M.y_hem)

# Scales across: runs of stone (not gold) along a row, parted by the gold rims.
def count_runs(y, c0, c1):
    row = inlay[y, c0:c1] & ~gold[y, c0:c1]
    lab, n = ndimage.label(ndimage.binary_opening(row, iterations=1))
    return sum(1 for i in range(1, n + 1) if (lab == i).sum() >= 6)
robe_counts = [count_runs(y, 120, 420) for y in range(M.y_arm_bot + 20, M.y_hem - 10)]
out["robe_scales_across_front"] = {"median": float(np.median(robe_counts)), "max": int(max(robe_counts))}
cape_counts = [count_runs(y, 40, 500) for y in range(M.y_cape_bot - 60, M.y_cape_bot - 10)]
out["cape_scales_across_lowest_rows_incl_gap_at_arms"] = {"median": float(np.median(cape_counts)), "max": int(max(cape_counts))}
# Rows: gold rim rows down the robe's centre column strip (dips of stone share).
strip = (inlay[:, CX - 40:CX + 40] & ~gold[:, CX - 40:CX + 40]).mean(1)
sm = ndimage.uniform_filter1d(strip, 5)
ys = range(M.y_arm_bot + 5, M.y_hem + 1)
dips = [y for y in ys if sm[y] < sm[y - 1] and sm[y] <= sm[y + 1] and sm[y] < 0.8 * np.median(sm[M.y_arm_bot:M.y_hem])]
rows = [d for i, d in enumerate(dips) if i == 0 or d - dips[i - 1] > 14]
out["robe_rows_arms_to_hem"] = {"count_of_rim_rows": len(rows), "pitch_px_median": float(np.median(np.diff(rows))) if len(rows) > 2 else None,
                                "scale_width_px": round(M.hip_w / max(1.0, np.median(robe_counts)), 1)}
json.dump(out, open(os.path.join(HERE, "sheet_table_2.json"), "w"), indent=1)
print(json.dumps(out, indent=1))

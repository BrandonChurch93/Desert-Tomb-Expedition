"""King 3: the crown's rays on the sheet and on a front still, by code: count, length and taper.

Arcs are walked round the fan's centre at fractions of the tips' radius R. On each arc the gold runs are counted and their
widths taken (in H). Where the runs are 17 the rays stand free; the smallest radius at which they do is the rim of the
solid plate behind the head, and R less that radius is the rays' free length. The widths along the radius are the taper.

Run:  python3 pipeline/blender/gallery/kings/king3/measure_rays.py [front maps still 2720x1530]
Writes rays_check.json beside this file. No picture is drawn on.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
S = json.load(open(os.path.join(HERE, "sheet_table.json")))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
R = S["ray_tip_radius(from_fan_centre)"]
KX = S["ray_span_w"] / (2.0 * R)
FRACS = [0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.98]


def gold(a):
    r, g, b = a[..., 0].astype(float), a[..., 1].astype(float), a[..., 2].astype(float)
    return (r > 115) & (r - b > 45) & (r >= g)          # lit gold: the ground behind the fan is dark grey on both pictures


def read(path, cx, soles, hpx, x_off):
    m = gold(np.asarray(Image.open(path).convert("RGB")))
    cz = 1.0 - R
    rows = {}
    for f in FRACS:
        r = f * R
        n = int(np.pi * r * hpx * 4)
        th = np.linspace(0.0, np.pi, n)
        x = np.round(cx + (x_off + KX * r * np.cos(th)) * hpx).astype(int)
        y = np.round(soles - (cz + r * np.sin(th)) * hpx).astype(int)
        ok = (x >= 0) & (x < m.shape[1]) & (y >= 0) & (y < m.shape[0])
        v = np.zeros(n, bool)
        v[ok] = m[y[ok], x[ok]]
        # runs of gold along the arc; the arc's step is r * dtheta (the fan's narrowing sideways is left out: under 6 %)
        runs, start = [], None
        for i, on in enumerate(v):
            if on and start is None:
                start = i
            if not on and start is not None:
                runs.append((start, i))
                start = None
        if start is not None:
            runs.append((start, n))
        step = np.pi * r / n
        w = [round((b - a) * step, 4) for a, b in runs if (b - a) * step > 0.002]
        rows["%.2f R" % f] = {"runs": len(w), "median_w": round(float(np.median(w)), 4) if w else None,
                              "gold_share_of_arc": round(float(v.mean()), 3),
                              # a ray's width from the arc's lit share: holds where shading splits a ray into two runs
                              "w_by_share": round(float(v.mean()) * np.pi * r / (S["ray_count"] - 1), 4)}       # 15 whole rays and two halves on the half circle
    free = [f for f in FRACS if rows["%.2f R" % f]["runs"] >= S["ray_count"]]
    # the plate's rim: the largest radius at which the arc is not yet split into the rays
    solid = [f for f in FRACS if rows["%.2f R" % f]["runs"] < S["ray_count"] and rows["%.2f R" % f]["gold_share_of_arc"] > 0.80]
    out = {"file": os.path.basename(path), "tip_radius_R": R, "arcs": rows,
           "rays_free_from": None if not free else round(min(free) * R, 4),
           "plate_solid_to": None if not solid else round(max(solid) * R, 4)}
    if free:
        out["free_length"] = round(R - min(free) * R, 4)
        ws = [rows["%.2f R" % f]["median_w"] for f in free]
        out["widest"] = {"w": max(ws), "at": "%.2f R" % free[int(np.argmax(ws))]}
    return out


F = S["_frame"]
res = {"sheet": read(SHEET, F["centre_x_px"], F["soles_row_px"], F["H_px"], S["ray_centre_x_off"])}
if len(sys.argv) > 1:
    L = json.load(open(os.path.join(HERE, "lattice_check.json")))["maps_still"]
    hp = float(L["H_px"])
    res["still"] = read(sys.argv[1], L["patch_px"][1] + 0.012 * hp, L["patch_px"][3] + 0.22 * hp, hp, 0.0)
json.dump(res, open(os.path.join(HERE, "rays_check.json"), "w"), indent=1)
keys = ["sheet"] + (["still"] if "still" in res else [])
print("| arc | " + " | ".join("%s runs / median w / w by share" % k for k in keys) + " |")
for f in FRACS:
    k = "%.2f R" % f
    print("| %s | " % k + " | ".join("%s / %s / %s" % (res[q]["arcs"][k]["runs"], res[q]["arcs"][k]["median_w"], res[q]["arcs"][k]["w_by_share"]) for q in keys) + " |")
for q in keys:
    print(q, {k: v for k, v in res[q].items() if k not in ("arcs",)})

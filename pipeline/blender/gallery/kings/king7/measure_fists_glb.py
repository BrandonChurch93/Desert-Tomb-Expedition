"""King 7, round 14: how far the fists and the blades stand into the aisle, read from the exported model by code.

python3 measure_fists_glb.py [king7.glb ...]

The figure faces the aisle (-X); its axis stands at x = 3.85, its soles at y = -2.80 (world/layout.json), H = 3.5 m.
Given, for each model: the front-most point between the hands' rows (0.5765 to 0.7155 H, sheet_measure.json), in metres before
the axis; and each blade's tip (the highest point within 0.03 H of the sheet's tip across), in metres before the axis.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from measure_foot_front_glb import read_glb  # noqa: E402

H, AX, SOLE, ZC = 3.5, 3.85, -2.80, -75.4
S = json.load(open(os.path.join(HERE, "sheet_measure.json")))
for p in sys.argv[1:]:
    prims, _ = read_glb(p)
    P = np.concatenate([q["POSITION"] for q in prims])
    f = (P[:, 1] - SOLE) / H
    m = (f >= S["fists"]["hands_rows_frac_H"][0]) & (f <= S["fists"]["hands_rows_frac_H"][1])
    res = {"model": p, "front-most point at the hands' rows, m before the axis": round(float(AX - P[m, 0].min()), 4)}
    across = (P[:, 2] - ZC) / H
    for name, (ta, tf) in S["blade_tips_frac_H"].items():
        best = None
        for sg in (1.0, -1.0):  # the sheet's left may be +Z or -Z in the world: take the side whose top lies nearer the sheet's tip
            mm = (np.abs(across - sg * ta) < 0.03) & (f > tf - 0.05)
            if mm.any():
                i = np.argmax(np.where(mm, f, -9))
                if best is None or abs(f[i] - tf) < abs(best[1] - tf):
                    best = (round(float(AX - P[i, 0]), 4), round(float(f[i]), 4))
        res[f"blade tip {name}: m before the axis, its height (H)"] = best
    print(json.dumps(res))

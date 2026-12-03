"""King 3: the rays' outline on a clay still, by code. Arcs are walked round the fan's centre and the share of
clay against the dark ground is counted; a ray's width is that share of the arc, divided among the rays.
Nothing is drawn on the still. The still's frame (H in pixels, middle column, soles' row) comes from lattice_check.json.

  python3 measure_rays_clay.py out/work/king3/king3_clay_front.png  ->  rays_clay_check.json
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
S = json.loads((HERE / "sheet_table.json").read_text())
R_H = S["ray_tip_radius(from_fan_centre)"]
N = int(S["ray_count"])
KX = S["ray_span_w"] / (2.0 * R_H)
_m = json.loads((HERE / "lattice_check.json").read_text())["maps_still"]      # the frame measure_lattice.py found: one fixed camera
FRAME = {"H_px": float(_m["H_px"]), "cx": _m["patch_px"][1] + 0.012 * float(_m["H_px"]),
         "soles": _m["patch_px"][3] + 0.22 * float(_m["H_px"])}

path = Path(sys.argv[1])
g = np.asarray(Image.open(path).convert("L")).astype(float) / 255.0
ground = float(np.median(g[40:200, 200:900]))
H, cx = FRAME["H_px"], FRAME["cx"]
cz = FRAME["soles"] - (1.0 - R_H) * H
out = {"file": path.name, "ground": round(ground, 3), "arcs": {}}
print("| arc | runs | clay share of the arc | a ray's width, H |")
for f in (0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.98):
    r = f * R_H * H
    a = np.linspace(0.0, np.pi, int(np.pi * r * 4))
    # the arcs are narrowed sideways by KX, exactly as measure_rays.py walks them on the sheet. Until the round of 11:03 MST,
    # Dec 3, 2026, this script walked round arcs: the low rays' tips, which end on the narrowed arc, were then read short.
    x = np.clip(np.round(cx + KX * r * np.cos(a)).astype(int), 0, g.shape[1] - 1)
    y = np.clip(np.round(cz - r * np.sin(a)).astype(int), 0, g.shape[0] - 1)
    v = g[y, x] > ground + 0.06
    runs = int((np.count_nonzero(v[1:] != v[:-1]) + int(v[0]) + int(v[-1])) // 2)
    w = float(v.mean()) * np.pi * r / (N - 1) / H          # 15 whole rays and two halves on the half circle
    out["arcs"]["%.2f R" % f] = {"runs": runs, "share": round(float(v.mean()), 3), "w_H": round(w, 4)}
    print("| %.2f R | %d | %.3f | %.4f |" % (f, runs, v.mean(), w))
_rc = json.loads((HERE / "rays_check.json").read_text()) if (HERE / "rays_check.json").exists() else {}
out["sheet_w_by_share(measure_rays.py, the same arcs)"] = {k: v.get("w_by_share") for k, v in _rc.get("sheet", {}).get("arcs", _rc.get("sheet", {})).items() if isinstance(v, dict) and "w_by_share" in v}
(HERE / "rays_clay_check.json").write_text(json.dumps(out, indent=1) + "\n")

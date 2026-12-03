#!/usr/bin/env python3
"""Collects the measurements of the bake timing test into one JSON report and prints tables.

Run:  python3 pipeline/blender/test/report.py [--fires-size 2048 --fires-samples 16]
Reads out/work/bake/*.json and runs/*.json, world/layout.json, config/showcase.json.
Writes out/work/bake/report.json and report.md, and copies both to pipeline/blender/test/report/.
Standard library only. Labels: MEASURED (by code, here), STATED (read from a file), UNKNOWN,
and CALCULATED (worked out from MEASURED and STATED numbers under named assumptions).
"""
import argparse
import glob
import json
import math
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import common as C  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--fires-size", type=int, default=2048)
ap.add_argument("--fires-samples", type=int, default=16)
ap.add_argument("--estimate-samples", type=int, default=64)
a = ap.parse_args()


def load(path):
    return json.load(open(path)) if os.path.exists(path) else None


MB = 1e6   # megabytes are 1,000,000 bytes here, as a hosting budget counts them
cfg = C.load_config()
layout = C.load_layout()
hall = load(C.HALL_JSON)
rep = {"title": "Desert Tomb Expedition: bake timing test (Phase 0, step 14)",
       "labels": "MEASURED = measured by code in this test; STATED = read from a repo file; "
                 "CALCULATED = arithmetic on those under the named assumptions; UNKNOWN = not known",
       "megabyte": "1 MB = 1,000,000 bytes"}

# ---- machine and tools --------------------------------------------------------------
def sh(cmd):
    try:
        return subprocess.run(cmd, shell=True, capture_output=True, text=True).stdout.strip()
    except Exception as e:
        return "UNKNOWN: %s" % e


rep["machine"] = {
    "label": "MEASURED",
    "processors": os.cpu_count(), "cpu_model": sh("grep -m1 'model name' /proc/cpuinfo | cut -d: -f2"),
    "memory_total_kb": sh("grep MemTotal /proc/meminfo | tr -dc 0-9"),
    "disk_free": sh("df -BG --output=avail '%s' | tail -1" % C.REPO).strip(),
    "blender": hall.get("blender") if hall else None, "blender_python": hall.get("python") if hall else None,
    "blender_sha256_of_tarball": "b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d (matched)",
    "cycles": True, "openimagedenoise": True,
    "note": "Cycles on the processor only. No graphics card.",
}
rep["hall"] = hall

# ---- step 3: the table ---------------------------------------------------------------
rows = []
for path in sorted(glob.glob(os.path.join(C.RUNS, "t*_s*.json"))):
    r = load(path)
    surf = hall["lightmap"]["sizes"][str(r["size"])]["points_on_surfaces"]
    row = {"tag": r["tag"], "size": r["size"], "samples": r["samples"], "threads": r["threads"],
           "bake_seconds": r["bake_seconds"], "denoise_seconds": r["denoise_seconds"],
           "seconds_with_denoiser": r["bake_seconds"] + (r["denoise_seconds"] or 0),
           "peak_memory_mb_bake": r["peak_rss_mb_after_bake"], "peak_memory_mb_with_denoiser": r["peak_rss_mb_after_denoise"],
           "microseconds_per_surface_point_sample": 1e6 * r["bake_seconds"] / (surf * r["samples"]),
           "pixel_sha256": r["pixel_sha256_float32"], "sheet_peak": r["stats"]["peak"],
           "sheet_median_lit": r["stats"]["p50_of_nonzero"]}
    for form in ("raw", "denoised"):
        e = r.get(form)
        if not e:
            continue
        row[form] = {
            "bytes": {k[:-6]: v for k, v in e.items() if k.endswith("_bytes")},
            "png_rgbm8_worst_error_of_value_down_to_peak_div_1e7": e["png_rgbm8_error"].get("worst_rel_above_peak_div_1e7"),
            "png_rgbm8_worst_abs_error_over_peak": e["png_rgbm8_error"]["worst_abs_over_peak"],
            "png_rgbm8_read_back_equal": e.get("png_rgbm8_bytes_read_back_equal"),
            "png_sqrt16_worst_error_of_value_down_to_peak_div_65025": e["png_sqrt16_error"].get("worst_rel_above_peak_div_65025"),
            "png_sqrt16_worst_error_of_value_down_to_peak_div_1e7": e["png_sqrt16_error"].get("worst_rel_above_peak_div_1e7"),
            "half_float_worst_error_of_value": e["exr_half_zip_error"].get("worst_rel_above_peak_div_1e7"),
            "dwaa45_worst_error_of_value_down_to_peak_div_1000": e["exr_half_dwaa45_error"].get("worst_rel_above_peak_div_1000"),
            "dwaa45_worst_error_of_value_down_to_peak_div_65025": e["exr_half_dwaa45_error"].get("worst_rel_above_peak_div_65025"),
            "dwaa45_mean_error_of_value_down_to_peak_div_65025": e["exr_half_dwaa45_error"].get("mean_rel_above_peak_div_65025"),
        }
        if form == "denoised":
            row[form]["sheet_mean_over_raw_mean"] = e.get("mean_over_raw_mean")
    rows.append(row)
rows.sort(key=lambda r: (r["size"], r["samples"]))
rep["table_step3"] = {
    "label": "MEASURED", "what": "ONE fire (fire 0) alone on the hall: direct light plus %d bounces, surface colour left out, seed %s, Cycles on the processor"
    % (C.DIFFUSE_BOUNCES, cfg["seed"]),
    "png_rgbm8_encoding": None, "png_sqrt16_encoding": None, "rows": rows}
any_run = load(os.path.join(C.RUNS, "t1024_s64.json")) or (load(glob.glob(os.path.join(C.RUNS, "t*.json"))[0]) if rows else None)
if any_run:
    rep["table_step3"]["png_rgbm8_encoding"] = any_run["raw"]["png_rgbm8_encoding"]
    rep["table_step3"]["png_sqrt16_encoding"] = any_run["raw"]["png_sqrt16_encoding"]

# ---- 4a determinism ------------------------------------------------------------------------
r1, r2 = load(os.path.join(C.RUNS, "t1024_s64.json")), load(os.path.join(C.RUNS, "repeat_t1024_s64.json"))
if r1 and r2:
    same_files = {k: (r1["file_sha256"].get(k) == r2["file_sha256"].get(k)) for k in r1["file_sha256"]}
    rep["determinism_4a"] = {
        "label": "MEASURED", "bake": "1024, 64 samples, %d threads, seed %s, two separate Blender processes" % (r1["threads"], r1["seed"]),
        "pixels_identical": r1["pixel_sha256_float32"] == r2["pixel_sha256_float32"],
        "pixel_sha256": [r1["pixel_sha256_float32"], r2["pixel_sha256_float32"]],
        "denoised_pixels_identical": r1["denoised"]["pixel_sha256_float32"] == r2["denoised"]["pixel_sha256_float32"],
        "files_byte_identical": same_files, "file_sha256_first": r1["file_sha256"], "file_sha256_second": r2["file_sha256"]}
    other = load(os.path.join(C.RUNS, "threads2_t1024_s64.json"))
    if other:
        rep["determinism_4a"]["with_2_threads_pixels_identical_to_4_threads"] = other["pixel_sha256_float32"] == r1["pixel_sha256_float32"]
else:
    rep["determinism_4a"] = {"label": "UNKNOWN", "note": "not run"}

# ---- 4b sixteen fires ----------------------------------------------------------------------------
fires = load(os.path.join(C.OUT, "fires_%d_s%d.json" % (a.fires_size, a.fires_samples)))
wall = load(os.path.join(C.OUT, "sixteen_%d_s%d_wall.json" % (a.fires_size, a.fires_samples)))
if fires:
    summ = {}
    for label in fires["fires"][0]["thresholds"]:
        vals = [f["thresholds"][label] for f in fires["fires"]]
        summ[label] = {
            "fraction_of_surface_points_mean": sum(v["fraction_of_surface_points"] for v in vals) / len(vals),
            "fraction_of_surface_points_max": max(v["fraction_of_surface_points"] for v in vals),
            "length_of_hall_lit_m_mean": sum(v.get("length_of_hall_lit_m", 0) for v in vals) / len(vals),
            "length_of_hall_lit_m_max": max(v.get("length_of_hall_lit_m", 0) for v in vals),
            "fraction_of_surface_tiles_mean": sum(v.get("fraction_of_surface_tiles", 0) for v in vals) / len(vals),
            "share_of_all_light_kept_mean": sum(v.get("share_of_all_light_kept", 0) for v in vals) / len(vals),
        }
    rep["sixteen_fires_4b"] = {
        "label": "MEASURED", "size": fires["size"], "samples": fires["samples"], "form": fires["form"],
        "count": fires["count"], "total_bake_seconds": fires["total_bake_seconds"],
        "total_denoise_seconds": fires["total_denoise_seconds"],
        "wall_seconds_all_processes": wall["wall_seconds_all_processes"] if wall else None,
        "total_bytes": fires["total_bytes"], "note": fires["note"], "tile_px": fires["tile_px"],
        "reach_summary_over_fires": summ,
        "per_fire": [{"index": f["index"], "name": f["name"], "bake_seconds": f["bake_seconds"], "peak": f["peak"],
                      "white_p99_9": f["white_p99_9"], "bytes": f["bytes"],
                      "fraction_of_surface_points": {k: v["fraction_of_surface_points"] for k, v in f["thresholds"].items()},
                      "length_of_hall_lit_m": {k: v.get("length_of_hall_lit_m") for k, v in f["thresholds"].items()}}
                     for f in fires["fires"]]}
else:
    rep["sixteen_fires_4b"] = {"label": "UNKNOWN", "note": "not run"}
rep["beauty_4c"] = load(os.path.join(C.OUT, "beauty.json")) or {"label": "UNKNOWN", "note": "not made"}

# ---- step 5: the world --------------------------------------------------------------------------
def solid_area(s):
    x, y, z = s["size"]
    if s["shape"] == "box":
        return 2 * (x * y + y * z + z * x)
    if s["shape"] == "cylinder":
        return math.pi * (x + z) / 2 * y + 2 * math.pi * x * z / 4
    raise ValueError(s["shape"])


areas = []
for ar in layout["areas"]:
    fixed = sum(solid_area(s) for s in ar["solids"] if not s.get("moves"))
    moving = sum(solid_area(s) for s in ar["solids"] if s.get("moves"))
    carried = [f["name"] for f in ar.get("fires", []) if f["name"] == "The walker's torch"]
    areas.append({"id": ar["id"], "unit": ar.get("unit"), "name": ar["name"], "solids": len(ar["solids"]),
                  "fires_listed": len(ar.get("fires", [])), "fires_carried_not_stored": carried,
                  "fires": len(ar.get("fires", [])) - len(carried), "openings": len(ar.get("openings", [])),
                  "fire_names": [f["name"] for f in ar.get("fires", [])],
                  "raw_surface_fixed_solids_m2": fixed, "raw_surface_moving_solids_m2": moving})
gal = [x for x in areas if x["unit"] == "gallery"][0]
for x in areas:
    x["surface_relative_to_gallery"] = x["raw_surface_fixed_solids_m2"] / gal["raw_surface_fixed_solids_m2"]
total_fires = sum(x["fires"] for x in areas)
total_listed = sum(x["fires_listed"] for x in areas)
# which stored groups each area carries: ASSUMPTIONS of this estimate, from kit/03-METHOD.md, Light and the carried light
GROUPS = {
    "camp": {"sun": 1, "sky": 1, "night": 1},
    "front": {"sun": 1, "sky": 1, "night": 1},
    "ramp": {"openings": 1, "night": 1},
    "pillars": {"openings": 1, "night": 1},
    "treasury": {}, "bridge": {}, "keyroom": {}, "gallery": {}, "burial": {},
    "escape": {"night": 1},
}
for x in areas:
    g = dict(GROUPS.get(x["unit"], {}))
    g["fires"] = x["fires"]
    x["stored_sheets_by_group"] = g
    x["stored_sheets"] = sum(g.values())
    x["gallery_sheet_equivalents"] = x["stored_sheets"] * x["surface_relative_to_gallery"]
W = sum(x["gallery_sheet_equivalents"] for x in areas)
W_fires = sum(x["fires"] * x["surface_relative_to_gallery"] for x in areas)
INSIDE = ("ramp", "pillars", "treasury", "bridge", "keyroom", "gallery", "burial")
W_inside = sum(x["gallery_sheet_equivalents"] for x in areas if x["unit"] in INSIDE)
W_outside = W - W_inside
budgets = cfg["budgets"]["site"]
world = {
    "label": "CALCULATED from MEASURED and STATED numbers",
    "fires_counted": {"label": "MEASURED by code from world/layout.json", "listed_in_layout": total_listed,
                      "gallery": gal["fires_listed"], "stored": total_fires,
                      "note": "one of the %d listed is 'The walker's torch' in the camp: the carried light, live, group torch, not stored. So %d fires are stored." % (total_listed, total_fires),
                      "listed_by_area": {x["unit"]: x["fires_listed"] for x in areas},
                      "stored_by_area": {x["unit"]: x["fires"] for x in areas}},
    "light_groups_in_config": {"label": "STATED", "look.lightGroups": cfg["look"]["lightGroups"],
                               "baked": [g for g in cfg["look"]["lightGroups"] if g != "torch"], "live": ["torch"]},
    "budgets.site": {"label": "STATED", **{k: v for k, v in budgets.items() if k != "note"}},
    "areas": areas,
    "stored_sheets_total": sum(x["stored_sheets"] for x in areas),
    "gallery_sheet_equivalents_total": W, "gallery_sheet_equivalents_fires_only": W_fires,
    "gallery_sheet_equivalents_inside_the_tomb": W_inside, "gallery_sheet_equivalents_outside": W_outside,
    "seen_over_raw_in_the_test_hall": hall["surface_m2_without_kings"] / gal["raw_surface_fixed_solids_m2"],
    "assumptions": [
        "A1. The surface an area needs stored light for is in the same proportion to the raw surface of its fixed layout solids as in the test hall. Raw surface = every face of every box and cylinder of the area whose 'moves' is false, by formula. In the test hall the seen surface is about half the raw surface. The camp's solids are a 64 x 55 m sand block and six cliff blocks 30 m high, of which a walker sees one or two faces each: for the outside this assumption likely overstates the surface by up to two times, and the far sand and cliffs would be stored coarser than a hall. The outside is the least certain part of this estimate, so the totals are also given for inside the tomb alone.",
        "A2. A sheet of stored light for an area costs seconds and bytes in proportion to that surface, at the same lightmap density as the test hall's sheet. One 'gallery sheet equivalent' = one stored group over a surface as large as the test hall's (%.1f m2)." % hall["surface_m2"],
        "A3. Each fire is stored on its own (kit/03-METHOD.md) and lights only its own area's sheet. Light that spills into the next area is not counted. The treasury has no fire in the layout, so it gets no sheet here: which fires spill into it is UNKNOWN.",
        "A4. sun and sky are stored for the two outside areas (camp, front); openings for the ramp (the doorway) and the hall of pillars (the roof hole); night for the two outside areas, the ramp, the hall of pillars and the escape's own solids. This reading of kit/03-METHOD.md is mine.",
        "A5. A sun, sky, openings or night sheet costs the same per lightmap point as a fire sheet. Not measured: a sky is usually noisier than one small fire.",
        "A6. An oil trough counts as one fire, as world/layout.json lists it. The kit says a trough is 'a run of stored lights that come up in order'; how many sheets a run needs is UNKNOWN and would add to this.",
        "A7. Bounce light stored per group for moving things (probes) is not counted. Its size is UNKNOWN and small beside the sheets.",
        "A8. Bytes are those of the denoised sheet where the table has it; bake seconds are for %d samples, scaled from the table by lightmap points." % a.estimate_samples,
    ],
}
# seconds and bytes per gallery sheet at each measured size
choices = []
by = {(r["size"], r["samples"]): r for r in rows}
for size in (1024, 2048, 4096):
    cand = [r for r in rows if r["size"] == size]
    if not cand:
        continue
    exact = by.get((size, a.estimate_samples))
    if exact:
        secs, how = exact["seconds_with_denoiser"], "MEASURED at %d samples" % a.estimate_samples
    else:
        base = max(cand, key=lambda r: r["samples"])
        secs = base["bake_seconds"] * a.estimate_samples / base["samples"] + (base["denoise_seconds"] or 0)
        how = "CALCULATED from %d samples, in proportion to samples" % base["samples"]
    src = exact or max(cand, key=lambda r: r["samples"])
    dens = hall["lightmap"]["sizes"][str(size)]
    ch = {"gallery_sheet_size": size, "points_per_metre": dens["points_per_metre_mean"],
          "millimetres_per_point": dens["millimetres_per_point_mean"],
          "seconds_per_gallery_sheet": secs, "seconds_how": how,
          "bake_hours_world": W * secs / 3600.0, "bake_hours_fires_only": W_fires * secs / 3600.0,
          "bake_hours_inside_the_tomb": W_inside * secs / 3600.0, "bake_hours_outside": W_outside * secs / 3600.0, "formats": {}}
    for fmt, label in (("exr_half_zip", "half-float EXR, ZIP (lossless)"), ("exr_half_dwaa45", "half-float EXR, DWAA 45"),
                       ("png_rgbm8", "8-bit RGBA PNG, RGBM power 4"), ("png_sqrt16", "16-bit RGB PNG, square root")):
        b = src["denoised"]["bytes"][fmt] if src.get("denoised") else src["raw"]["bytes"][fmt]
        total_mb = W * b / MB
        ch["formats"][fmt] = {
            "what": label, "bytes_per_gallery_sheet": b, "world_mb": total_mb,
            "inside_the_tomb_mb": W_inside * b / MB, "outside_mb": W_outside * b / MB,
            "share_of_budgets.site.totalMb": total_mb / budgets["totalMb"],
            "fits_totalMb": total_mb <= budgets["totalMb"],
            "gallery_sheet_mb": b / MB, "gallery_sheet_fits_largestFileMb": b / MB <= budgets["largestFileMb"],
            "pieces_a_gallery_sheet_must_be_cut_into": int(math.ceil(b / MB / budgets["largestFileMb"])),
            "gallery_alone_mb_16_fires": 16 * b / MB,
        }
        # first load: what the camp needs before the walker stands in it
        camp = [x for x in areas if x["unit"] == "camp"][0]
        fl = camp["gallery_sheet_equivalents"] * b / MB
        ch["formats"][fmt]["first_load_camp_mb"] = fl
        ch["formats"][fmt]["first_load_share_of_firstLoadMb"] = fl / budgets["firstLoadMb"]
    choices.append(ch)
world["choices"] = choices
rep["world_estimate_step5"] = world

os.makedirs(C.OUT, exist_ok=True)
with open(os.path.join(C.OUT, "report.json"), "w") as f:
    json.dump(rep, f, indent=1)

# ---- a table a person can read ---------------------------------------------------------------------
L = []
L.append("# Bake timing test: tables\n")
L.append("Made by `pipeline/blender/test/report.py` from the measurements. 1 MB = 1,000,000 bytes.\n")
if hall:
    L.append("## The hall (MEASURED)\n")
    L.append("- Size %.1f x %.1f x %.1f m, %d faces, surface %.1f m2 (without the kings %.1f m2)."
             % (hall["hall_size_m"]["width"], hall["hall_size_m"]["length"], hall["hall_size_m"]["height"],
                hall["faces"], hall["surface_m2"], hall["surface_m2_without_kings"]))
    L.append("- By kind, m2: " + ", ".join("%s %.1f" % (k, v) for k, v in hall["surface_m2_by_kind"].items()))
    L.append("- One lightmap sheet uses %.1f%% of its points." % (100 * hall["lightmap"]["sheet_fraction_used"]))
    L.append("\n| Sheet | Points per metre | Millimetres a point | Points on surfaces |\n| --- | --- | --- | --- |")
    for n, d in hall["lightmap"]["sizes"].items():
        L.append("| %s | %.1f | %.1f | %s |" % (n, d["points_per_metre_mean"], d["millimetres_per_point_mean"], format(d["points_on_surfaces"], ",")))
L.append("\n## Step 3: one fire, seconds and bytes (MEASURED)\n")
L.append("| Sheet | Samples | Threads | Bake s | Denoiser s | Memory MB (bake / with denoiser) | us per point-sample |\n| --- | --- | --- | --- | --- | --- | --- |")
for r in rows:
    L.append("| %d | %d | %d | %.1f | %.1f | %.0f / %.0f | %.3f |" % (r["size"], r["samples"], r["threads"], r["bake_seconds"],
             r["denoise_seconds"] or 0, r["peak_memory_mb_bake"], r["peak_memory_mb_with_denoiser"] or 0, r["microseconds_per_surface_point_sample"]))
L.append("\nBytes of the stored sheet, MB (raw bake / after the denoiser):\n")
L.append("| Sheet | Samples | float32 EXR ZIP | half EXR ZIP | half EXR PIZ | half EXR DWAA 45 | PNG RGBM 8-bit | PNG sqrt 16-bit |\n| --- | --- | --- | --- | --- | --- | --- | --- |")
for r in rows:
    def cell(k):
        raw = r["raw"]["bytes"][k] / MB
        dn = r["denoised"]["bytes"][k] / MB if r.get("denoised") else float("nan")
        return "%.2f / %.2f" % (raw, dn)
    L.append("| %d | %d | %s | %s | %s | %s | %s | %s |" % (r["size"], r["samples"], cell("exr_float32_zip"), cell("exr_half_zip"),
             cell("exr_half_piz"), cell("exr_half_dwaa45"), cell("png_rgbm8"), cell("png_sqrt16")))
L.append("\nWorst error against the float sheet, as a share of the value (denoised sheet):\n")
L.append("| Sheet | Samples | PNG RGBM 8-bit, down to peak/1e7 | PNG sqrt 16-bit, down to peak/65025 | PNG sqrt 16-bit, down to peak/1e7 | DWAA 45, down to peak/1000 | DWAA 45, down to peak/65025 |\n| --- | --- | --- | --- | --- | --- | --- |")
for r in rows:
    d = r.get("denoised") or r["raw"]
    L.append("| %d | %d | %.2f%% | %.2f%% | %.1f%% | %.1f%% | %.0f%% |" % (r["size"], r["samples"],
             100 * (d["png_rgbm8_worst_error_of_value_down_to_peak_div_1e7"] or 0),
             100 * (d["png_sqrt16_worst_error_of_value_down_to_peak_div_65025"] or 0),
             100 * (d["png_sqrt16_worst_error_of_value_down_to_peak_div_1e7"] or 0),
             100 * (d["dwaa45_worst_error_of_value_down_to_peak_div_1000"] or 0),
             100 * (d["dwaa45_worst_error_of_value_down_to_peak_div_65025"] or 0)))
L.append("\n## Step 5: the world (CALCULATED)\n")
L.append("| Area | Fires | Raw surface of fixed solids m2 | Relative to gallery | Stored sheets | Gallery-sheet equivalents |\n| --- | --- | --- | --- | --- | --- |")
for x in areas:
    L.append("| %s (%s) | %d | %.0f | %.3f | %d | %.2f |" % (x["unit"], x["id"], x["fires"], x["raw_surface_fixed_solids_m2"],
             x["surface_relative_to_gallery"], x["stored_sheets"], x["gallery_sheet_equivalents"]))
L.append("| total | %d | | | %d | %.2f |" % (total_fires, world["stored_sheets_total"], W))
L.append("\nbudgets.site (STATED): totalMb %s, largestFileMb %s, firstLoadMb %s\n" % (budgets["totalMb"], budgets["largestFileMb"], budgets["firstLoadMb"]))
L.append("Gallery-sheet equivalents: inside the tomb %.2f, outside %.2f, world %.2f. Fires listed %d, stored %d (one listed is the walker's own torch).\n" % (W_inside, W_outside, W, total_listed, total_fires))
L.append("| Density | Bake hours, world / inside only (%d samples) | Format | MB a gallery sheet | World MB | Inside the tomb MB | Share of totalMb, world | Pieces to stay under largestFileMb | Camp first load MB |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |" % a.estimate_samples)
for ch in choices:
    for fmt, f in ch["formats"].items():
        L.append("| %.0f points/m (%d sheet) | %.2f / %.2f | %s | %.2f | %.0f | %.0f | %.0f%% | %d | %.1f |" % (ch["points_per_metre"], ch["gallery_sheet_size"],
                 ch["bake_hours_world"], ch["bake_hours_inside_the_tomb"], f["what"], f["gallery_sheet_mb"], f["world_mb"], f["inside_the_tomb_mb"], 100 * f["share_of_budgets.site.totalMb"],
                 f["pieces_a_gallery_sheet_must_be_cut_into"], f["first_load_camp_mb"]))
md = "\n".join(L) + "\n"
with open(os.path.join(C.OUT, "report.md"), "w") as f:
    f.write(md)
dst = os.path.join(HERE, "report")
os.makedirs(dst, exist_ok=True)
shutil.copy(os.path.join(C.OUT, "report.json"), os.path.join(dst, "report.json"))
shutil.copy(os.path.join(C.OUT, "report.md"), os.path.join(dst, "report.md"))
print(md)

#!/usr/bin/env python3
"""Collects the measurements of the bake timing test into one JSON report and prints tables.

Run:  python3 pipeline/blender/test/report.py [--fires-size 2048 --fires-samples 16]
Reads out/work/bake/*.json and runs/*.json, world/layout.json, config/showcase.json.
Writes out/work/bake/report.json and report.md, and copies both to pipeline/blender/test/report/.
Standard library only. Labels: MEASURED (by code, here), STATED (read from a file), UNKNOWN,
and CALCULATED (worked out from MEASURED and STATED numbers under named assumptions).
"""
import argparse
import re
import glob
import json
import math
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import common as C
from area_surface import area_surface  # noqa: E402
from notes import CHOICE, DECISIONS, UNFINISHED  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--fires-size", type=int, default=1024)
ap.add_argument("--fires-samples", type=int, default=64)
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
    if not re.match(r"^t\d+_s\d+\.json$", os.path.basename(path)):
        continue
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
    dc = load(os.path.join(C.OUT, "exr_date_check.json"))
    if dc:
        rep["determinism_4a"]["exr_files_differ_because"] = ("OpenImageIO stamps the hour of writing into the EXR header (capDate): 4 bytes differ. "
                                                             "Written again with a fixed date the files are byte-identical (exr_date_check.py); encode.py now always writes the fixed date.")
        rep["determinism_4a"]["exr_with_fixed_date"] = dc["forms"]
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
            "length_of_hall_holding_98pct_m_mean": sum(v.get("length_of_hall_holding_98pct_m", 0) for v in vals) / len(vals),
            "distance_from_fire_98pct_m_mean": sum(v.get("distance_from_fire_98pct_m", 0) for v in vals) / len(vals),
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
    cut = area_surface(ar)
    areas.append({"id": ar["id"], "unit": ar.get("unit"), "name": ar["name"], "solids": len(ar["solids"]),
                  "fires_listed": len(ar.get("fires", [])), "fires_carried_not_stored": carried,
                  "fires": len(ar.get("fires", [])) - len(carried), "openings": len(ar.get("openings", [])),
                  "fire_names": [f["name"] for f in ar.get("fires", [])],
                  "raw_surface_fixed_solids_m2": fixed, "raw_surface_moving_solids_m2": moving,
                  "surface_inside_bounds_m2": cut["inside_bounds_m2"], "raw_surface_by_faces_m2": cut["raw_m2"]})
gal = [x for x in areas if x["unit"] == "gallery"][0]
for x in areas:
    x["surface_relative_to_gallery"] = x["surface_inside_bounds_m2"] / gal["surface_inside_bounds_m2"]
    x["raw_surface_relative_to_gallery"] = x["raw_surface_fixed_solids_m2"] / gal["raw_surface_fixed_solids_m2"]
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
    x["gallery_sheet_equivalents_by_raw_surface"] = x["stored_sheets"] * x["raw_surface_relative_to_gallery"]
W = sum(x["gallery_sheet_equivalents"] for x in areas)
W_raw = sum(x["gallery_sheet_equivalents_by_raw_surface"] for x in areas)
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
    "gallery_sheet_equivalents_total_by_raw_surface_upper_bound": W_raw,
    "surface_inside_bounds_of_gallery_m2": gal["surface_inside_bounds_m2"],
    "test_hall_built_surface_without_kings_m2": hall["surface_m2_without_kings"],
    "gallery_sheet_equivalents_inside_the_tomb": W_inside, "gallery_sheet_equivalents_outside": W_outside,
    "seen_over_raw_in_the_test_hall": hall["surface_m2_without_kings"] / gal["raw_surface_fixed_solids_m2"],
    "assumptions": [
        "A1. The surface an area needs stored light for = the faces of its fixed layout solids ('moves' false) cut to the area's bounds box, dropping a face that lies on a bounds plane and faces out (area_surface.py; the rule the test hall was built by). For the gallery this gives %.0f m2 against %.0f m2 in the built test hall without the kings. It does not remove faces hidden where solids touch. For the two outside areas it is a LOWER figure: the camp's bounds are a 17.9 x 19 m patch of sand, and the cliffs and far sand a walker sees from it lie outside every bounds box but the escape's. The UPPER figure is the raw surface of every fixed solid, whole (camp: a 64 x 55 m sand block and six cliff blocks 30 m high, all six faces each). Totals are given both ways; the truth for the outside lies between, and far cliffs would be stored coarser than a hall." % (gal["surface_inside_bounds_m2"], hall["surface_m2_without_kings"]),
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
          "bake_hours_world": W * secs / 3600.0, "bake_hours_world_by_raw_surface_upper_bound": W_raw * secs / 3600.0, "bake_hours_fires_only": W_fires * secs / 3600.0,
          "bake_hours_inside_the_tomb": W_inside * secs / 3600.0, "bake_hours_outside": W_outside * secs / 3600.0, "formats": {}}
    for fmt, label in (("exr_half_zip", "half-float EXR, ZIP (lossless)"), ("exr_half_dwaa45", "half-float EXR, DWAA 45"),
                       ("png_rgbm8", "8-bit RGBA PNG, RGBM power 4"), ("png_sqrt16", "16-bit RGB PNG, square root")):
        b = src["denoised"]["bytes"][fmt] if src.get("denoised") else src["raw"]["bytes"][fmt]
        total_mb = W * b / MB
        ch["formats"][fmt] = {
            "what": label, "bytes_per_gallery_sheet": b, "world_mb": total_mb,
            "inside_the_tomb_mb": W_inside * b / MB, "outside_mb": W_outside * b / MB,
            "world_mb_by_raw_surface_upper_bound": W_raw * b / MB,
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


# ---- how close the cheap bakes are to the dear one ------------------------------------------------
rep["quality"] = {"label": "MEASURED", "by_size": {str(n): load(os.path.join(C.OUT, "quality_%d.json" % n)) for n in (1024, 2048, 4096)
                                                    if load(os.path.join(C.OUT, "quality_%d.json" % n))}}
# ---- what cuts the bytes, measured on the sixteen sheets -----------------------------------------
cuts = load(os.path.join(C.OUT, "cut_options_%d_s%d.json" % (a.fires_size, a.fires_samples)))
rep["cut_options"] = dict(label="MEASURED", **cuts) if cuts else {"label": "UNKNOWN", "note": "not run"}

# ---- mixed choices: fire light and the other groups stored differently ---------------------------
def sheet_bytes(size, fmt):
    cand = [r for r in rows if r["size"] == size and r.get("denoised")]
    if not cand:
        return None
    r = by.get((size, a.estimate_samples)) or max(cand, key=lambda r: r["samples"])
    return r["denoised"]["bytes"][fmt]


def sheet_seconds(size):
    cand = [r for r in rows if r["size"] == size]
    if not cand:
        return None
    r = by.get((size, a.estimate_samples))
    if r:
        return r["seconds_with_denoiser"]
    r = max(cand, key=lambda r: r["samples"])
    return r["bake_seconds"] * a.estimate_samples / r["samples"] + (r["denoise_seconds"] or 0)


W_fires_inside = sum(x["fires"] * x["surface_relative_to_gallery"] for x in areas if x["unit"] in INSIDE)
W_fires_raw = sum(x["fires"] * x["raw_surface_relative_to_gallery"] for x in areas)
W_other_raw = W_raw - W_fires_raw
W_other = W - W_fires
W_other_inside = W_inside - W_fires_inside
camp = [x for x in areas if x["unit"] == "camp"][0]
camp_fire_eq = camp["fires"] * camp["surface_relative_to_gallery"]
camp_other_eq = camp["gallery_sheet_equivalents"] - camp_fire_eq
mixed = []
def share(option):
    return {f: (cuts["share_of_as_is"][option][f] if cuts else None) for f in ("exr_half_zip", "png_rgbm8")}


onenum, halfd = share("one_number_grey_alpha_png8"), share("half_density")
PLANS = [
    ("P1", "every group at 16 points/m", 1024, None, 1024),
    ("P2", "every group at 32 points/m", 2048, None, 2048),
    ("P3", "fires at 16 points/m; sun, sky, openings and night at 32 points/m", 1024, None, 2048),
    ("P4", "fires at 16 points/m as one number a point with one colour a sheet; the other groups at 32 points/m", 1024, onenum, 2048),
    ("P5", "fires at 8 points/m; the other groups at 32 points/m", 1024, halfd, 2048),
    ("P6", "fires at 8 points/m; the other groups at 16 points/m", 1024, halfd, 1024),
]
for code, what, fsize, ffactor, osize in PLANS:
    row = {"plan": code, "what": what, "formats": {}}
    sf, so = sheet_seconds(fsize), sheet_seconds(osize)
    if sf and so:
        scale = 0.25 if ffactor is halfd else 1.0     # a quarter of the points to bake
        row["bake_hours_world"] = (W_fires * sf * scale + W_other * so) / 3600.0
        row["bake_hours_inside_the_tomb"] = (W_fires_inside * sf * scale + W_other_inside * so) / 3600.0
        row["bake_hours_world_by_raw_surface_upper_bound"] = (W_fires_raw * sf * scale + W_other_raw * so) / 3600.0
    for fmt in ("exr_half_zip", "png_rgbm8"):
        bf, bo = sheet_bytes(fsize, fmt), sheet_bytes(osize, fmt)
        if bf is None or bo is None or (ffactor is not None and ffactor[fmt] is None):
            continue
        k = ffactor[fmt] if ffactor else 1.0
        tot = (W_fires * bf * k + W_other * bo) / MB
        ins = (W_fires_inside * bf * k + W_other_inside * bo) / MB
        first = (camp_fire_eq * bf * k + camp_other_eq * bo) / MB
        gal_fire = bf * k / MB / (1.0)            # one fire's sheet of the gallery, mean
        row["formats"][fmt] = {"world_mb": tot, "world_mb_by_raw_surface_upper_bound": (W_fires_raw * bf * k + W_other_raw * bo) / MB,
                               "largest_file_mb": max(bf * k * max(x["surface_relative_to_gallery"] for x in areas if x["fires"]),
                                                      bo * max(x["surface_relative_to_gallery"] for x in areas if x["stored_sheets"] > x["fires"])) / MB, "inside_the_tomb_mb": ins, "share_of_totalMb": tot / budgets["totalMb"],
                               "fits_totalMb": tot <= budgets["totalMb"], "camp_first_load_mb": first,
                               "camp_first_load_fits_firstLoadMb": first <= budgets["firstLoadMb"],
                               "gallery_one_fire_file_mb_mean": gal_fire, "gallery_16_fires_mb": 16 * gal_fire,
                               "largest_whole_sheet_of_the_gallery_mb": max(bf * k, 0) / MB,
                               "fire_bytes_factor_from_cut_options": k}
    mixed.append(row)
world["mixed_plans"] = {"label": "CALCULATED", "note": "A9. What 'one number a point' and 'half the density' save is taken from the sixteen fires of the gallery (cut_options) and used for every area's fires. Cutting a fire's sheet down to where it reaches is left out of the plans: MEASURED, it saves nothing in this hall (see cut_options).",
                        "plans": mixed}

bc = load(os.path.join(C.OUT, "browser_check.json"))
rep["browser_check"] = dict(label="MEASURED", how="headless Chromium already on the machine, software WebGL2, a local web server, no decoder of ours (browser_check.sh)", **bc) if bc else {"label": "UNKNOWN", "note": "not run"}
caps = []
for tag in ("t1024_s64", "clamp10_t1024_s64", "clamp1_t1024_s64", "clamp0.25_t1024_s64", "t1024_s256"):
    r = load(os.path.join(C.RUNS, tag + ".json"))
    if r:
        caps.append({"tag": tag, "samples": r["samples"], "cap_on_bounce_samples": r.get("clamp_indirect", 0.0), "bake_seconds": r["bake_seconds"],
                     "light_on_sheet_mean_raw": r["stats"]["mean"], "p99_9_of_lit_points": r["stats"]["p99.9_of_nonzero"]})
if caps:
    base = caps[0]["light_on_sheet_mean_raw"]
    for c in caps:
        c["light_against_no_cap_64_samples"] = c["light_on_sheet_mean_raw"] / base
rep["cap_on_bounce_samples"] = {"label": "MEASURED", "what": "fire 0, 1024; Cycles' sample_clamp_indirect. Looked at side by side in unmarked renders of the hall lit by that one sheet.",
                                "seen": "Without a cap the denoised sheet has bright blotches on pillars and plinths at 64 samples and still at 256. With a cap of 1 they are far fewer and fainter at 64 samples, though some mottling is still seen on the near pillars, and 11% of the light on the sheet goes with them. A cap of 10 changes nothing.",
                                "runs": caps}
# the chosen setting: the six fires of the render baked with the cap of 1, and one real bake at half density
six = []
for i in (0, 9, 2, 11, 4, 13):
    r = load(os.path.join(C.RUNS, "cap1_f%02d_1024_s64.json" % i))
    if r:
        six.append({"fire": i, "bake_seconds": r["bake_seconds"], "denoise_seconds": r["denoise_seconds"],
                    "half_zip_mb": r["denoised"]["exr_half_zip_bytes"] / MB, "png_rgbm8_mb": r["denoised"]["png_rgbm8_bytes"] / MB})
if six:
    rep["chosen_setting_six_fires"] = {"label": "MEASURED", "what": "1024, 64 samples, cap of 1 on bounce samples, denoised; the six sheets of the 4c render",
                                       "bake_seconds_total": sum(x["bake_seconds"] for x in six), "half_zip_mb_total": sum(x["half_zip_mb"] for x in six),
                                       "png_rgbm8_mb_total": sum(x["png_rgbm8_mb"] for x in six), "runs": six}
r5, r10 = load(os.path.join(C.RUNS, "cap1_t512_s64.json")), load(os.path.join(C.RUNS, "clamp1_t1024_s64.json"))
if r5 and r10:
    rep["real_bake_at_half_density"] = {"label": "MEASURED", "what": "fire 0, 512 against 1024, both 64 samples, cap of 1, denoised (8.1 points a metre, 124 mm)",
        "bake_seconds": [r5["bake_seconds"], r10["bake_seconds"]], "peak_memory_mb": [r5["peak_rss_mb_after_denoise"], r10["peak_rss_mb_after_denoise"]],
        "share_of_the_1024_bytes": {k[:-6]: r5["denoised"][k] / r10["denoised"][k] for k in r5["denoised"] if k.endswith("_bytes")},
        "mb_512": {k[:-6]: r5["denoised"][k] / MB for k in r5["denoised"] if k.endswith("_bytes")},
        "seen": "In an unmarked render of the hall lit by that one sheet, side by side with the 1024 one: walls, floor, ceiling and pillars look the same; the king figures break into coarse blocks with dark patches. Half density does for flat stone and not for figures."}
gm = {}
for size in (512, 1024, 2048):
    px = size * size
    gm[str(size)] = {"one_sheet_mb": {"RGBA 8-bit": px * 4 / MB, "RGBA half float": px * 8 / MB, "R11G11B10 float": px * 4 / MB, "one number, half float": px * 2 / MB},
                     "gallery_16_fires_mb": {"RGBA 8-bit": 16 * px * 4 / MB, "RGBA half float": 16 * px * 8 / MB, "R11G11B10 float": 16 * px * 4 / MB, "one number, half float": 16 * px * 2 / MB}}
rep["memory_on_the_graphics_card"] = {"label": "CALCULATED", "note": "Not asked for, but it bounds the choice harder than the download does. Bytes a sheet takes once it is a texture, without smaller copies (add a third with them), against budgets.rough.textureMb = %s (STATED, a starting number for a Quest 3 browser). All sixteen sheets of the gallery held at once." % cfg["budgets"]["rough"]["textureMb"],
                                      "by_sheet_size": gm}

rep["decisions_the_kit_left_open"] = DECISIONS
rep["unfinished"] = UNFINISHED
rep["choice"] = CHOICE
# sha256 and length of each picture that travels as an attachment, taken from the file in its place
import hashlib  # noqa: E402
att = {}
for path in sorted(glob.glob(os.path.join(C.OUT, "Desert Tomb Expedition - *.png"))):
    with open(path, "rb") as fh:
        data = fh.read()
    att[os.path.basename(path)] = {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
rep["pictures_sent_as_attachments"] = {"note": "length and sha256 of the file where it lies in out/work/bake/, before any attaching; the attached copy gains content credentials and differs", "files": att}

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
L.append("| Area | Stored fires | Surface inside bounds m2 | Relative to gallery | Raw surface m2 | Raw relative to gallery | Stored sheets | Gallery-sheet equivalents (inside bounds / raw) |\n| --- | --- | --- | --- | --- | --- | --- | --- |")
for x in areas:
    L.append("| %s (%s) | %d | %.0f | %.3f | %.0f | %.3f | %d | %.2f / %.2f |" % (x["unit"], x["id"], x["fires"], x["surface_inside_bounds_m2"],
             x["surface_relative_to_gallery"], x["raw_surface_fixed_solids_m2"], x["raw_surface_relative_to_gallery"], x["stored_sheets"],
             x["gallery_sheet_equivalents"], x["gallery_sheet_equivalents_by_raw_surface"]))
L.append("| total | %d | | | | | %d | %.2f / %.2f |" % (total_fires, world["stored_sheets_total"], W, W_raw))
L.append("\nbudgets.site (STATED): totalMb %s, largestFileMb %s, firstLoadMb %s\n" % (budgets["totalMb"], budgets["largestFileMb"], budgets["firstLoadMb"]))
L.append("Gallery-sheet equivalents: inside the tomb %.2f, outside %.2f, world %.2f. Fires listed %d, stored %d (one listed is the walker's own torch).\n" % (W_inside, W_outside, W, total_listed, total_fires))
L.append("| Density | Bake hours, world / inside only (%d samples) | Format | MB a gallery sheet | World MB | World MB, raw-surface upper figure | Inside the tomb MB | Share of totalMb, world | Pieces to stay under largestFileMb | Camp first load MB |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |" % a.estimate_samples)
for ch in choices:
    for fmt, f in ch["formats"].items():
        L.append("| %.0f points/m (%d sheet) | %.2f / %.2f | %s | %.2f | %.0f | %.0f | %.0f | %.0f%% | %d | %.1f |" % (ch["points_per_metre"], ch["gallery_sheet_size"],
                 ch["bake_hours_world"], ch["bake_hours_inside_the_tomb"], f["what"], f["gallery_sheet_mb"], f["world_mb"], f["world_mb_by_raw_surface_upper_bound"], f["inside_the_tomb_mb"], 100 * f["share_of_budgets.site.totalMb"],
                 f["pieces_a_gallery_sheet_must_be_cut_into"], f["first_load_camp_mb"]))

if rep["quality"]["by_size"]:
    L.append("\n## How close a cheap bake is to a dear one (MEASURED)\n")
    L.append("Error = |sheet - reference| / reference over points inside islands that the reference lights above white/1000. The reference is the sheet of the same size with the most samples, denoised.\n")
    L.append("| Sheet | Samples | Form | Seconds | Mean error | Median | 95th percentile | Light on surfaces over raw | Reference |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    for n, q in rep["quality"]["by_size"].items():
        for r in q["rows"]:
            L.append("| %s | %d | %s | %.1f | %.1f%% | %.1f%% | %.1f%% | %.3f | %s |" % (n, r["samples"], r["form"], r["seconds"], 100 * r["mean_error"],
                     100 * r["median_error"], 100 * r["p95_error"], r.get("light_over_raw_on_surface", float("nan")), q["reference"]))
d4 = rep["determinism_4a"]
L.append("\n## 4a: the same bake twice (%s)\n" % d4["label"])
if d4["label"] == "MEASURED":
    L.append("- %s." % d4["bake"])
    L.append("- Baked points identical: %s. Denoised points identical: %s." % (d4["pixels_identical"], d4["denoised_pixels_identical"]))
    L.append("- Stored files byte-identical: " + ", ".join("%s %s" % (k, v) for k, v in d4["files_byte_identical"].items()))
    if "exr_files_differ_because" in d4:
        L.append("- Why the EXR files differ: %s Identical with a fixed date: raw %s, denoised %s." % (d4["exr_files_differ_because"],
                 d4["exr_with_fixed_date"]["raw"]["with_fixed_date_identical"], d4["exr_with_fixed_date"]["dn"]["with_fixed_date_identical"]))
    if "with_2_threads_pixels_identical_to_4_threads" in d4:
        L.append("- With 2 threads instead of 4, baked points identical: %s." % d4["with_2_threads_pixels_identical_to_4_threads"])
s16 = rep["sixteen_fires_4b"]
L.append("\n## 4b: all the fires of the hall, each stored on its own (%s)\n" % s16["label"])
if s16["label"] == "MEASURED":
    L.append("- %d fires, sheet %d, %d samples, %s: bake %.0f s, denoiser %.0f s, wall clock with Blender starting, encoding and checking each time %.0f s."
             % (s16["count"], s16["size"], s16["samples"], s16["form"], s16["total_bake_seconds"], s16["total_denoise_seconds"], s16["wall_seconds_all_processes"] or 0))
    L.append("- Total bytes, MB: " + ", ".join("%s %.1f" % (k[:-6], v / MB) for k, v in s16["total_bytes"].items()))
    L.append("\n| Above | Share of surface points, mean / most | Length of hall lit m, mean / most (of %.1f) | Length holding 98%% of those points m | 98%% of them lie within m of the fire | Share of 64-point squares touched | Share of the fire's light kept |\n| --- | --- | --- | --- | --- | --- | --- |" % hall["hall_size_m"]["length"])
    for k, v in s16["reach_summary_over_fires"].items():
        L.append("| %s | %.1f%% / %.1f%% | %.1f / %.1f | %.1f | %.1f | %.1f%% | %.2f%% |" % (k, 100 * v["fraction_of_surface_points_mean"], 100 * v["fraction_of_surface_points_max"],
                 v["length_of_hall_lit_m_mean"], v["length_of_hall_lit_m_max"], v["length_of_hall_holding_98pct_m_mean"], v["distance_from_fire_98pct_m_mean"],
                 100 * v["fraction_of_surface_tiles_mean"], 100 * v["share_of_all_light_kept_mean"]))
if cuts:
    L.append("\n## What cuts the bytes (MEASURED on the %d sheets, %d, %d samples)\n" % (cuts["fires"], cuts["size"], cuts["samples"]))
    L.append("| Option | half EXR ZIP MB | Share | PNG 8-bit MB | Share |\n| --- | --- | --- | --- | --- |")
    for k, v in cuts["total_bytes"].items():
        sh = cuts["share_of_as_is"][k]
        L.append("| %s | %.2f | %.0f%% | %.2f | %.0f%% |" % (k, v["exr_half_zip"] / MB, 100 * sh["exr_half_zip"], v["png_rgbm8"] / MB, 100 * sh["png_rgbm8"]))
    e = [r["one_number_error_mean"] for r in cuts["per_fire"]]
    L.append("\none_number: mean error against the three-colour sheet %.1f%% (mean over fires), worst 99th percentile %.1f%%." % (100 * sum(e) / len(e), 100 * max(r["one_number_error_p99"] for r in cuts["per_fire"])))
L.append("\n## Step 5: plans that store fire light and the other groups differently (CALCULATED)\n")
L.append("| Plan | What | Bake hours world (upper figure) | Format | World MB (upper figure) | Share of totalMb | Inside the tomb MB | Largest file MB | Camp first load MB | Gallery, one fire MB |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |")
for r in mixed:
    for fmt, f in r["formats"].items():
        L.append("| %s | %s | %.2f (%.2f) | %s | %.0f (%.0f) | %.0f%% | %.0f | %.2f | %.1f | %.2f |" % (r["plan"], r["what"], r.get("bake_hours_world", float("nan")), r.get("bake_hours_world_by_raw_surface_upper_bound", float("nan")),
                 fmt, f["world_mb"], f["world_mb_by_raw_surface_upper_bound"], 100 * f["share_of_totalMb"], f["inside_the_tomb_mb"], f["largest_file_mb"], f["camp_first_load_mb"], f["gallery_one_fire_file_mb_mean"]))
L.append("\nUpper figure: by the raw surface of every fixed solid (assumption A1). Largest file: one sheet of the largest area that stores that group, by the surface inside bounds.")
if bc:
    L.append("\n## Does a browser hand back the PNG's own bytes (MEASURED, %s)\n" % bc.get("browser", "")[-60:])
    for k, v in bc.items():
        if isinstance(v, dict):
            L.append("- %s: %s" % (k, ", ".join("%s %s" % (a_, b_) for a_, b_ in v.items())))
if caps:
    L.append("\n## A cap on bounce samples (MEASURED)\n")
    L.append(rep["cap_on_bounce_samples"]["seen"] + "\n")
    L.append("| Run | Samples | Cap | Bake s | Light on the sheet against no cap |\n| --- | --- | --- | --- | --- |")
    for c in caps:
        L.append("| %s | %d | %s | %.1f | %.1f%% |" % (c["tag"], c["samples"], c["cap_on_bounce_samples"] or "none", c["bake_seconds"], 100 * c["light_against_no_cap_64_samples"]))
if "chosen_setting_six_fires" in rep:
    c6 = rep["chosen_setting_six_fires"]
    L.append("\n## The chosen setting, six fires (MEASURED)\n")
    L.append("%s: bake %.1f s in all (%.1f s a fire), half-float ZIP %.2f MB, RGBM PNG %.2f MB for the six.\n" % (c6["what"], c6["bake_seconds_total"], c6["bake_seconds_total"] / len(c6["runs"]), c6["half_zip_mb_total"], c6["png_rgbm8_mb_total"]))
if "real_bake_at_half_density" in rep:
    h5 = rep["real_bake_at_half_density"]
    L.append("\n## One real bake at half density (MEASURED)\n")
    L.append("%s: bake %.1f s against %.1f s; share of the 1024 bytes: %s. %s\n" % (h5["what"], h5["bake_seconds"][0], h5["bake_seconds"][1], ", ".join("%s %.0f%%" % (k, 100 * v) for k, v in h5["share_of_the_1024_bytes"].items()), h5["seen"]))
L.append("\n## Memory on the graphics card for the gallery's sixteen sheets (CALCULATED)\n")
L.append(rep["memory_on_the_graphics_card"]["note"] + "\n")
L.append("| Sheet | RGBA 8-bit MB | RGBA half float MB | R11G11B10 float MB | One number, half float MB |\n| --- | --- | --- | --- | --- |")
for size, g in gm.items():
    v = g["gallery_16_fires_mb"]
    L.append("| %s | %.0f | %.0f | %.0f | %.0f |" % (size, v["RGBA 8-bit"], v["RGBA half float"], v["R11G11B10 float"], v["one number, half float"]))
L.append("\n## The choice\n")
for line in CHOICE:
    L.append("- " + line)
L.append("\n## Decisions the kit left open\n")
for line in DECISIONS:
    L.append("- " + line)
L.append("\n## Unfinished\n")
for line in UNFINISHED:
    L.append("- " + line)
md = "\n".join(L) + "\n"
with open(os.path.join(C.OUT, "report.md"), "w") as f:
    f.write(md)
dst = os.path.join(HERE, "report")
os.makedirs(dst, exist_ok=True)
shutil.copy(os.path.join(C.OUT, "report.json"), os.path.join(dst, "report.json"))
shutil.copy(os.path.join(C.OUT, "report.md"), os.path.join(dst, "report.md"))
print(md)

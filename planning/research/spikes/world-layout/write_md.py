# Writes the part C document from the layout JSON and the camera fits.
import json, math, os, glob, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(HERE + "/../..")
d = json.load(open(OUT + "/planning/Desert Tomb Expedition - World Layout.json")); fits = json.load(open(HERE + "/fits.json"))
now = subprocess.check_output("TZ=America/Boise date '+%B %-d, %Y, %-I:%M %p MT'", shell=True, text=True).strip()
SPEED = 1.3
def mmss(s): s = int(round(s)); return f"{s//60}:{s%60:02d}"
rows = []; runL = 0; runT = 0; tot = {}
for a in d["areas"]:
    p = a["path"]; Lm = sum(math.dist(p[i]["p"], p[i+1]["p"]) for i in range(len(p) - 1)); stops = [q["stop_s"] for q in p if q["stop_s"] > 0]
    walk = Lm / SPEED; st = sum(stops); runL += Lm; runT += walk + st
    b = a["bounds"]; sz = [b["max"][i] - b["min"][i] for i in range(3)]
    size = f"{sz[2]:.1f} long, {sz[0]:.1f} wide, {sz[1]:.1f} high" if a["id"] != "9" else "reuses areas 8 to 2"
    rows.append((a["id"], a["name"], size, Lm, walk, len(stops), st, walk + st, runL, runT)); tot[a["id"]] = (Lm, walk, st)
inL = sum(v[0] for k, v in tot.items() if k != "9"); inW = sum(v[1] for k, v in tot.items() if k != "9"); inS = sum(v[2] for k, v in tot.items() if k != "9")
oL, oW, oS = tot["9"]; sheets = sorted(os.path.basename(f) for f in glob.glob(OUT + "/planning/world-layout-sheets/*.jpg"))
NAMES = {"P01": "01 The dig camp", "P02": "02 The tomb front", "P03": "03 The entry ramp", "P04": "04 The hall of pillars", "P05": "05 The treasury", "P06": "06 The blade bridge", "P07": "07 The key room", "P08": "08 The gallery of kings", "P09": "09 The scorpion", "P10": "10 The burial chamber", "P11": "11 The mask", "P12": "12 The escape, inside", "13a": "13a The front falls", "13b": "13b The last view", "LOOK": "LOOK The gallery of kings (look pick)"}
o = []; w = o.append
w("# Desert Tomb Expedition - World Layout"); w("")
w(f"Written {now}. Parts A, B and C of the World Layout Brief, third pass: the manager's rulings (`MANAGER-RULINGS.md`) are applied, the bend is 35 degrees, 13 is retired and 13a, 13b and the look pick have cameras and match sheets. Part D is cancelled."); w("")
w("## What this is"); w("")
w("- One layout of the whole route in metres, as grey boxes, with a camera for each of scene pictures 01 to 12, for the two ending pictures 13a and 13b" + (" and a camera for the look pick (LOOK)." if any(c["picture"] == "LOOK" for a in d["areas"] for c in a["cameras"]) else "."))
w("- What the second pass changed: the canyon is 20 m with one bend of 35 degrees (third pass); the camp stands on open sand about 30 m from the canyon mouth; the burial chamber and all in it are scaled 1.25 (the mask stays life size); the hall's far door frame is 4.0 x 6.0; the bridge's far doorway has its gilded surround and sun disc; no fire inside the tomb burns before the walker lights it (the torch is lit at the camp lamp; an oil gutter and basin light the bridge bowls); the walk ends at the canyon mouth looking out to the camp lamp.")
w("- For the kit, each area carries `unit`, `bounds`, `floor_level`, `doors` and, where there is an obstacle, `obstacle_start` (where a walker is set back to).")
w("- Frame: metres, +y up, right-handed. The origin is the centre of the tomb doorway threshold on the floor. The walker goes in along -z; +x is the walker's right. Eye height 1.65.")
w("- The layout file: `planning/Desert Tomb Expedition - World Layout.json`. The grey-box page and scripts: `spikes/world-layout/` (`patch3.py` makes `build.py` from the first-pass builder and the rulings; `build.py` writes the JSON and solves the cameras, `page.html` draws it, `render.mjs` renders it, `compose.py` makes the camera match sheets, `sheets.py` makes the Plan and Section and checks the labels, `write_md.py` writes this file).")
w("- Labels: a size is ESTIMATED (the World Inventory's estimate, or read off a picture), STATED (written in a brief) or CHOSEN (picked here). A claim is MEASURED (through a solved camera), STATED or UNKNOWN. Every CHOSEN that matters is in the choices list.")
w(f"- Counts: {len(d['areas'])} areas, {sum(len(a['solids']) for a in d['areas'])} solids, {sum(len(a['fires']) for a in d['areas'])} fires, {sum(len(a['cameras']) for a in d['areas'])} cameras, {len(d['choices'])} choices, {len(d['differences'])} differences.")
w(""); w("## Sheets"); w(""); w("All in `planning/world-layout-sheets/`."); w("")
for s in sheets: w(f"- {s}")
w(""); w("## Table of areas"); w("")
w(f"Walk time is path length at {SPEED} metres a second. Stop seconds are my estimates (CHOSEN), not measurements. Running totals include every area above."); w("")
w("| Area | Size (m) | Walk (m) | Walk time (s) | Stops | Stop time (s) | Area time | Running length (m) | Running time |"); w("|---|---|---|---|---|---|---|---|---|")
for (i, n, size, Lm, walk, ns, st, t, rl, rt) in rows: w(f"| {i} {n} | {size} | {Lm:.1f} | {walk:.0f} | {ns} | {st} | {mmss(t)} | {rl:.0f} | {mmss(rt)} |")
w(""); w("Totals:"); w("")
w("| Part | Length (m) | Walking | Stops | In all |"); w("|---|---|---|---|---|")
w(f"| The way in (areas 1 to 8, with the treasury) | {inL:.0f} | {mmss(inW)} | {mmss(inS)} | {mmss(inW + inS)} |")
w(f"| The escape (area 9) | {oL:.0f} | {mmss(oW)} | {mmss(oS)} | {mmss(oW + oS)} |")
w(f"| Whole route | {inL + oL:.0f} | {mmss(inW + oW)} | {mmss(inS + oS)} | {mmss(inW + inS + oW + oS)} |")
w("")
w(f"- Without the treasury side room the way in is {inL - tot['4a'][0]:.0f} m, {mmss(inW + inS - tot['4a'][1] - tot['4a'][2])} in all.")
w(f"- The escape at the running speed, 2.6 metres a second: {mmss(oL / 2.6)} of running, {mmss(oL / 2.6 + oS)} with its stops.")
w("- A longer route is not a fault (ruled): nothing is shortened to fit the film. The stop times cover only walking and the short actions; puzzles, the fight and looking round come on top.")
w(""); w("## Cameras"); w("")
w("Pass mark: main lines within about 5 percent of picture width (136 px of 2720). Errors are in full-size pixels. \"Used\" landmarks went into the solve; \"checked\" ones did not and are the honest test."); w("")
w("| Picture | Result | Used: mean, worst (px) | Checked: worst (px) |"); w("|---|---|---|---|")
for c, n in NAMES.items():
    f = fits[c]; w(f"| {c} {n.split(' ', 1)[1]} | {f['verdict']} | {f['mean_px']:.0f}, {f['worst_px']:.0f} on {f['n_fit']} | {('%.0f on %d' % (f['check_worst_px'], f['n_chk'])) if f['check_worst_px'] is not None else 'none'} |")
w(""); w("The reasons, picture by picture (the full text is in each camera's `fit` in the JSON):"); w("")
for a in d["areas"]:
    for c in a["cameras"]: w(f"- {c['picture']}: {c['fit']}")
w(""); w("## The bend and the sight line"); w("")
sl = d["sight_line"]; ov = json.load(open(HERE + "/overlap-check.json"))
w(f"- The canyon bends 35 degrees, 8 m in from the mouth. MEASURED by casting rays in plan through the cliff blocks: no straight line from the carved front reaches nearer the mouth than {sl['from_the_tomb_front_m_inside_the_mouth']} m inside it; from the court end of the straight leg, {sl['from_the_court_end_of_the_straight_m_inside_the_mouth']} m. (At 30 degrees these were about 1 m and 0.3 m.)")
w(""); w("## Retired"); w("")
for x in d["retired"]: w(f"- {x}")
w(""); w("## Sheet label check"); w("")
for r in ov: w(f"- {r['sheet']}: {r['labels']} labels, {r['markers']} markers; label on label overlaps {r['label_label_overlaps']}, label on marker overlaps {r['label_marker_overlaps']}, labels not placed {r['labels_not_placed']}. No grid; rulers in the outside margins only.")
w(""); w("## Choices, as ruled"); w(""); w("Each is in the JSON under `choices`, now with `ruled`: the manager's ruling. Nothing is left open.") ; w("")
for i, c in enumerate(d["choices"], 1):
    w(f"{i}. {c['what']} Options: " + "; or ".join(f"({chr(97+j)}) {x}" for j, x in enumerate(c["options"])) + f". Recommended: {c['recommended']}. Ruled: {c['ruled']}")
w(""); w("## Differences (for the kit's Settled differences)"); w("")
for x in d["differences"]: w(f"- {x}")
w(""); w("## What could not be determined"); w("")
for x in d["could_not_determine"]: w(f"- {x}")
w(""); w("## Fires"); w("")
fires = [f for a in d["areas"] for f in a["fires"]]
w("- Burning on arrival: " + ", ".join(f["name"] for f in fires if f["state"] == "burning on arrival") + " (outside the tomb). No fire inside the tomb burns before the walker lights it (ruled).")
w("- The walker's torch is lit at the camp lamp. The ramp brazier is unlit on arrival and lit with the torch.")
w("- Blade bridge: the walker touches the torch to a small oil basin on the near ledge; fire runs along a stone oil gutter on the left wall to the two fire bowls on the far ledge. The gutter and basin are not pictured (the manager's call).")
w(f"- Gallery: {sum(1 for f in fires if 'on_planned_path' in f)} torches, one on each pillar after the first, all lit by the walker's touch; {sum(1 for f in fires if f.get('on_planned_path'))} are stops on the planned path, the other {sum(1 for f in fires if f.get('on_planned_path') is False)} may be lit, not on the planned path.")
w(f"- Every fire has `lit_by` in the JSON ({len(fires)} fires).")
w(""); w("## Area 9, the escape"); w("")
w("- Its own path (the burial chamber back out through the court and the canyon to the canyon mouth) and cameras P12, 13a and 13b. The walk ends at the canyon mouth, looking out over open sand to the camp lamp. No boxes are copied; it lists what changes in each reused area:")
for ch in d["areas"][-1]["changes"]: w(f"- Area {ch['area']}: {ch['what']}")
open(OUT + "/planning/Desert Tomb Expedition - World Layout.md", "w").write("\n".join(o) + "\n")
print(f"RUN escape at 2.6: {mmss(oL / 2.6)} running, {mmss(oL / 2.6 + oS)} with stops"); print(f"in {inL:.0f} m walk {mmss(inW)} stops {mmss(inS)} total {mmss(inW+inS)} | escape {oL:.0f} m {mmss(oW)} + {oS} s = {mmss(oW+oS)} | all {inL+oL:.0f} m walk {mmss(inW+oW)} stops {mmss(inS+oS)} total {mmss(inW+inS+oW+oS)}")

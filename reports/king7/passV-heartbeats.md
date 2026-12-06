# King 7, pass V: heartbeats (in work; row stays `stand-in`)

Brief arrived 21:11 MST (Dec 5 2026), limit 23:11. Saved word for word (git-ignored): `out/work/king7_V/brief-king7-pass-V.md`.
MEASURED = read from disk or by code this pass. STATED = said by a brief or an earlier report. Picture readings are marked as such.

## Heartbeat 1, 21:21 MST (pushed in `09621216`; heading first written as 21:24, mended)

**Disk and source first (all MEASURED on disk at 21:20):**
- Submitted pass U stills survive in place, sha256 as mailed: front film `93849b6fd3a22668…` (`out/work/king7_L/gallery.king7.front.U22.png`), close `d7332dd7eea6264d…`, look `3a6a134a6b746cb3…`, clay U16 `b89803d92ccbc5b0…`, clay-only U18 `f1f925616973f538…`, pair `7b920572ddc5f5fd…`; the seven attach copies in `out/work/king7_U/attach/final/` survive with the same sums.
- Original U18 survives: clay views `out/work/king7_J/U18_{G,q,p}.png`, its mesh `U18_verts.npz`, its built blend `out/work/king7_U/king7_U18.blend`, its values `xb_U18.txt`, `xs_U18.txt`, its numbers `head_U18.txt`; its shape blend is now kept under its own name, `out/work/king7_J/king7_shape_U18.blend` (29.0 MB, sha256 `74ea5631934bf233…`).
- Pushed outputs and inputs: remote `agent/king7-rule16-to-bar` = `388df58a`, remote `agent/king7-mpfb` = `e1110991`; the working tree's nine files under `public/assets/gallery/kings/king7/` equal HEAD (`git status`: 0 changed).
- Reclaimed: only 20 Blender backup files `*.blend1` (each a one-save-old copy that Blender writes beside a `.blend` of the same name; 315 MB; list `out/work/king7_V/reclaimed_list.txt`; none used by a running job, none a planning file, kept still or sole copy). Free: 519 MB -> 822 MB.
- Where the 25 GB are: `.git` 8.0 GB (30 packs 6.56 GiB + 1.25 GiB loose objects; only 0.8 MB of it is prunable without a repack; a repack needs free room and rewrites the source's store: NOT done, I ask first), `out/work` 6.1 GB (kept stills, sent copies, briefs, kept blends), `/usr` 5.3 GB, `.tools` 1.3 GB (Blender), `references` 0.8 GB, `dist` 381 MB, browser cache 419 MB.
- **The 10 GB the still tool warns under cannot be reached on this machine. So: no film this pass.** The head is developed in code and grey clay only (a clay take is two short Blender jobs, about 35 MB of scratch that the next take overwrites); manifest, recipe and proof go out for rendering on a supplied isolated machine.

**A thing I must tell plainly (pass U, about 20:52, when the disk ran full):** I deleted 31 old built blends (passes B to R) and the kept film stills of 43 intermediate tags in `out/work/king7_L` that were looked at by me but never sent (F1 F2 M1 M2 M3 N2 N3 N4 N5 O1 OF P1 QE1 to QE5 QF1 QTA QX1 R1 R5 to R12 RF S1 S2 S8 S10 S11 S13 T1 T1b T2 T3 T4 T20 T30). Those were sole copies. Every film that was SENT survives as its attach copy (`out/work/king7_{L..U}/attach/`), and L3 M4 P3 QB0 QF2 RG S14 T31 U20 U21 U22 B1 remain in `king7_L`. The deleted ones can be made again only by chain and still from the env files on the scripts branch. That was beyond "quickly regenerated scratch"; under this brief I delete nothing of that kind.

**One real gate for render processes (MEASURED):** `out/work/king7_V/rgate.sh <command>`: a job runs only while it holds one of two lock files (flock); a third waits; under 400 MB free it is refused; takes and releases are logged in `out/work/king7_V/gate/gate.log`. Proof with four jobs started at once: most at once 2 (`gate/proof_gate.log`). Every Blender job of this pass goes through it (`iterV.sh`); no still is run.

**Head (clay only, from U18's values; U18 stays clay-only, the films stay U16's head):** three new fields in `bake_king7.py`, all off by default: `K7_V_EYE` (one eye plane inside the opening, replacing hollow + ball + lid line; the lid mound, slit, bag and lower lid ring are switched off with it), `K7_V_MOUTH_FADE` / `K7_V_MOUTH_EASE` (the mouth's line runs out toward its ends; the ends eased), `K7_V_EAR_THIN` (the ear's plate thinner front to back toward its outer edge; outline kept), and `K7_V_CONCHA_SOFT` (picture reading of clay U18: a dark crack along the ear's front edge and a dark sliver at the eye's outer corner; by code the ear's set-back stopped at one turn of the surface). Clay takes V1 and V2 are running now (two jobs, through the gate).

Not touched: `surface.ts`, the room, other kings, placement, `ASSETS.md`, `CREDITS.md`, `parts/PARTS.json`, rows; the gold compromise stays U22's. Sheets 0, paid calls 0.

## Heartbeat 2, 21:34 MST (pushed in `7702998d`)

Lead's note of 21:22 saved word for word (`out/work/king7_V/lead-note-pass-V-2122-keep-all-recovery-inventory.md`) and followed: nothing more is deleted; no repack, prune, clean or reset; no film on this disk; every Blender job through the two-slot gate.

**Recovery inventory (read-only): `reports/king7/passV-recovery-inventory.md`**, made by `rule16/passV/recovery_inventory.py` (it reads the disk and git, writes that one file, deletes and renders nothing). MEASURED by it at 21:32:
- Still logs (tag, view): 165. Good runs: 158 (each log ends with the sha256 of the file the still tool wrote; so the bytes of every film ever taken ARE on record, which I had not known when I wrote heartbeat 1). Failed runs, no picture made: 7.
- Of the 158 good films, a file with exactly the log's sha256 is on this disk for 105: 104 in place, 1 only as a sent copy (G4b close, in `king7_G/attach/`).
- **No file with those bytes on this disk: 53 films of 40 tags**: F1 F2 K5 M1 M2 M3 O1 OF P1 QE1 QE2 QE3 QE4 QE5 QF1 QTA QX1 R1 R5 R6 R7 R8 R9 R10 R11 R12 RF S1 S2 S8 S10 S11 S13 T1 T1b T2 T3 T4 T20 T30. The table gives for each: view (the camera, a named view of `src/core/engine.ts`), time, the lost file's full sha256, the asset commit naming the tag where one exists (M1 `aa0ab490`, M2 `680362cc`, M3 `bb9b8c84`), else the nearest asset commits before and after, and the env files on the scripts branch with the commit that first holds them. Anything made again is a reconstruction; it is the recovered original only if its sha256 equals the one in the table.
- Correction to heartbeat 1 (STATED there from my notes, now MEASURED): I wrote 43 tags; by the logs it is 40 tags (53 films). N2 to N5, which I named as lost, are on disk with the logs' bytes; K5 (an older pass) has a good log and no file.
- Film stills tracked on either branch: 0 (stills are git-ignored work files). What the lead holds from prior deliveries I cannot see from here (UNKNOWN); the copies kept here under `attach/` are 360 files, 343 distinct; the 53 film-size ones that equal no original in place are listed (pairs, clay sheets, rule-16 rounds).
- Built scenes: 38 chain outputs show a kept built scene; 5 are in place (S14 T31 U20 U21 U22), 33 are missing. I counted 31 when I deleted and did not list them: the names of those 31 are UNKNOWN beyond this evidence (the difference of 2 may be scenes never kept or lost earlier). Each is rebuilt by `build_king7.py` with the env files listed: a reconstruction.

**Head, clay only (U18 as the comparison; takes V1 to V6; all jobs through the gate, `gate/gate.log`):**
- By code (`eyecheck.py`): the base's lids are the mouth of a pocket, a second layer 0.010 to 0.017 H behind the skin. Picture reading of clay U18 and V1 to V3: a dark sliver at the eye's outer corner in the three-quarter and profile views. New field `K7_V_EYE_BAG` presses that pocket flat behind the skin (MEASURED on V5: 450 vertices; behind the eye's plane the second layer is now 0.001 to 0.002 H back instead of 0.017).
- `K7_V_EYE`: the eye is one plane set back under the upper lid, following the skin's own tilt (least squares through the skin round the opening); lid mound, slit, bag and lower lid ring off. Picture reading of V3: one almond plane per eye instead of U18's stacked bands; the outline still reads as a drawn rim; being worked on (V5, V6).
- Mouth (`K7_V_MOUTH_FADE` 0.009, `K7_V_MOUTH_EASE` 10): picture reading of V3: the line runs out toward its ends, no cut bar ends.
- Ear (`K7_V_EAR_THIN` 0.5, `K7_V_CONCHA_SOFT` 1): picture reading of V3: the dark crack along the ear's front edge is gone; the plate is thinner toward its edge; from the side the ear now reads as a narrow leaf, shallower than T-E's (not settled).

Disk: 760 to 820 MB free; a clay take overwrites its own scratch. Sheets 0, paid calls 0, no still, no film.

## Heartbeat 3, 21:45 MST

In work; rows stay `stand-in`. No still, no film, nothing deleted, no repack/prune/clean/reset. Every Blender job through the one gate (`rule16/passV/rgate.sh`; at most two at once by its lock files, checked by process list at 21:37: two Blender processes).

**Clay takes V7 to V10 (from U18's values; U18 stays the comparison and stays clay-only):**
- MEASURED (`head_<tag>.txt`, orbit region 0.874 to 0.890 H, 0.008 to 0.036 beside): share of the surface facing up (the shelves of the stacked bands) U18 31.1 % -> V8 6.2 % -> V10 4.6 %; share turned less than half to the front U18 39.4 % -> V10 16.2 %. Dome, jaw, mid line rows: equal to U18 to the last digit except the eye rows (not touched).
- MEASURED (`eyecheck.py` V8): inside the opening the front layer lies 21 to 24 thousandths of H behind the nose's tip across the whole opening, the second layer within 0.3 to 3 thousandths behind it (U18: 10 to 17).
- MEASURED (new `lidloop.py`, U18 mesh): the base's own lid fold (where the surface turns under into the pocket) lies at 1.03 to 1.31 of my outline above and 1.25 to 1.9 below: the step of takes V7 to V10 was drawn right on the upper fold.
- Picture reading (mine, clay, unmarked, U18 above the takes): V9/V10: each eye is one smooth almond plane under an upper edge; the stacked bands are gone; left over are small dark notches along the upper edge and a thin dark line at the outer lower corner in the three-quarter view. Mouth: line runs out toward its ends. Ear: no dark crack at its front edge; with the thinning now along the plate's own normal the ear keeps its side-view breadth better than V1 to V6 but is still slimmer than U18's (half breadth of the head at ear height 0.064 to 0.065 against 0.065 to 0.068, MEASURED).
- Running now: V11, V12 with the outline drawn inside the base's fold (so the step is cut in the pocket's back wall alone), lids out to 1.45 / 1.6 of the outline laid on the eye's plane (`K7_V_EYE_FLAT`), depth-only ease (`K7_V_EYE_DEASE`).

**Recipe:** `rule16/passV/chainV.sh` written (build -> bake -> head mask, maps' finish -> light -> triangle count; every Blender job through the gate; refuses under 2000 MB free). NOT run here. The recipe file with revisions, env files, sha256 and the film commands for an isolated machine comes with the final.

Disk:   611 MB free. Sheets 0, paid calls 0.

## Heartbeat 4, 22:02 MST

In work; rows stay `stand-in`. No still, no film, nothing deleted, no repack/prune/clean/reset. Every Blender job through the one gate.

**Clay takes V11 to V18 (U18 the comparison; clay-only):**
- MEASURED (new `eyevis.py`: the eye sampled every 0.5 mm along the front axis, front-most face at each sample): in every take from V10 on, samples showing a back 5 to 10 of 43 769 (0.01 to 0.02 %); no neighbouring samples more than 4 thousandths of H apart in depth. So the thin dark arcs I read in the clay pictures at the eye's upper inner and lower outer edge were not a hole and not a cliff.
- Found: they are shading. The pressed pocket lies folded under the lids; at the fold's edge a smooth vertex normal is the mean of a face turned to the front and one turned away. New field `K7_V_EYE_SHARP` makes those edges sharp (MEASURED V17: 199 edges of 7240). Picture reading of V17 against V15 (same shape without it): the dark line at the outer lower corner is gone in the three-quarter view; a shorter dark arc is left at the upper inner edge (there the base's fold lies inside my step; V19, V20 with a smaller outline are running).
- MEASURED V17 orbit region: up-facing share 2.8 % (U18 31.1 %), turned less than half to the front 15.4 % (U18 39.4 %).
- MEASURED ear (new `earcheck.py`, +y side, along the plate's own normal): rim thickness U18 19.4 mm -> V17 13.7 mm; whole ear 27.7 -> 20.6 mm; breadth front to back 86.9 mm and height 218.1 mm unchanged; stands out 0.0677 -> 0.0654 H. (V6, thinned front to back, had lost breadth: 80.9 mm; that way is dropped.)
- Picture reading at head size (U18 above V17, V18, unmarked): open almond eyes of one plane each where U18 has stacked bands; mouth line runs out toward its ends; ear without the dark crack. Not solved: in the profile view a small dark ragged spot stands at the eye (U18 has it too); the eye's plane reads as a soft full almond, not yet as a plane clearly set back under the upper lid as T-E's.

**Recipe written:** `reports/king7/passV-recipe.md` (revisions, the nine files' sha256, env files for U22 / U18 / V takes, gate, clay, chain, films for an isolated machine, gates) and `rule16/passV/layoutV.sh` (lays the scripts out on another machine from git alone; dry run MEASURED: 465 files mapped, all equal to the branch except the bake script before this push). `chainV.sh` not run.

Disk:   529 MB free. Sheets 0, paid calls 0.

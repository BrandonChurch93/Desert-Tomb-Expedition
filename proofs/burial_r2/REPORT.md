# Burial R2 — Production Film Eye, Autopilot Gaze, & R1 Trial B Visibility Audit

## Summary (MEASURED vs STATED vs UNKNOWN)

### MEASURED
1. **Four Burial discovery eyes traced cleanly and separately**:
   - **Production Film Shot `S11`** (`src/capture/filmShots.ts:254-267`, `burial.mask` / `mask`):
     - Original camera (`startPos: [0.35, -1.45, -109.75] -> endPos: [0.15, -1.55, -110.35]`) stood on the `+x` side onto which the black granite lid slides (`x ∈ [0.0, +1.50], y ∈ [-2.25, -2.00]`).
     - Pixel-exact unoccluded mask coverage in original `S11` (960×540, magenta-albedo differential):
       - Start: **0 px (0.000%)**
       - Mid: **2 px (0.000%)**
       - End: **151 px (0.029%)** (32×13 px sliver behind the sliding lid)
     - `auditFilmShot()` missed this occlusion because line 520 skips movable solids (`solid.moves`).
     - Revised open-side `S11` on `agent/burial-r2-film-gaze` (`4bc077fb88731d6ca41d0e8ef2564ef51247a021`): moved shot origin to the genuinely open `-x` side (`startPos: [-0.82, -1.48, -109.95] -> endPos: [-0.54, -1.76, -110.72]`, `lookAt: [0, -2.45..-2.475, -111.188]`, `vfov: 48.0°`).
     - Pixel-exact unoccluded mask coverage in revised `S11`:
       - Start: **4,503 px (0.869%)**, bbox `[429, 228, 550, 332]`
       - Mid: **8,557 px (1.651%)**, bbox `[410, 169, 889, 356]`
       - End: **21,110 px (4.072%)**, bbox `[374, 184, 636, 402]` (263×219 px, full face & beaded collar cleanly framed)
   - **Expedition / Scripted Autopilot Eye** (`?mode=autopilot`, `src/core/engine.ts:stepBlockoutAutopilot`, eye height `1.65 m` at `[-1.312, -1.35, -110.25]` -> `[-1.312, -1.35, -111.125]`):
     - Unchanged negative control (`origin/main`): stands on the open `-x` side with clear geometric sightline (`+0.418 m` west-rim clearance, 0/5 landmarks blocked), but stares straight at the North gold wall (`yaw = 0..+35.9°`, `pitch = -5.73°`). Visible mask coverage: **0 px (0.000%)** at approach, lid opening, lid open, and pickup.
     - Revised scripted autopilot gaze on `agent/burial-r2-film-gaze` (`applyAutopilotBurialGaze(dt)`, `42 deg/s` smooth slew toward `[0, -2.475, -111.188]` only during `areaId === '8' && sarcophagusLidOpenProgress > 0 && !maskLifted`, then easing pitch back to `-5.73°` at `48 deg/s` on escape):
       - **First visual resolve (measured from rendered uncut frames in `burial_r2_revised_eye_uncut.mp4`)**: **tick `20800`** (`346.67 s` from walk start / **`+3.43 s` after lid start `t=20594`**) — west edge of golden mask & collar emerges from beneath the sliding granite lid.
       - **Full face + collar clear of lid**: **tick `20900`** (`348.33 s` / `+5.10 s` after lid start).
       - **Visible mask coverage across stages** (geometric z-buffer projection at 960×540 matching rendered poses):
         - Approach (`t=20450`): **0.000%** (lid closed)
         - Lid start (`t=20594`): **0.000%** (lid closed)
         - Lid 100% open (`t=20954..20956`): **~2.506%** frame (`~88.5%` of mask face/collar unoccluded; whole face, eyes, nemes, and beaded collar legible alongside gold wall, flame trough, and sliding lid)
         - Pickup approach (`t=20970`): **~2.981%** frame (`~87.6%` unoccluded)
         - After pickup (`t=20988..21032`, `maskLifted=true`): **0.000%** (wrapped mummy head cleanly revealed; gaze smoothly returns to escape path)
   - **Interactive / Manual Walker & VR** (`?mode=live`, `src/walk/live-step.ts`, `stepBlockoutLive`, WebXR `beginSession`):
     - **100% UNAFFECTED.** `src/walk/live-step.ts` has zero diff. Verified live in Chromium (`?mode=live&tier=rough&scene=blockout`): `posDelta = [0, 0, 0]`, `yawDelta = 0`, `pitchDelta = 0` (`passed: true`).
     - Escape & traversal regression suite: `npx vitest run src/capture/filmShots.test.ts src/walk/ src/world/burial/ src/scene/roomCulling.test.ts` -> **12 test files, 157/157 passed** (including all 28 escape step-2 tests).
   - **Isolated Diagnostic Close-Up** (`burial.mask.close`, `src/core/engine.ts:2267`):
     - Explicitly a **diagnostic-only** camera (`[-0.34, -2.02, -110.93]` looking at `[0, -2.47, -111.188]`), NOT eye-level and NOT a production film shot. Left completely untouched.

2. **Original Material vs Retained R1 Trial B (tested ONLY after visibility check)**:
   - Tested in both the **revised open-side Film `S11` shot** (`plate1_film_s11_orig_vs_rev_and_r1.png`) and the **revised eye-level autopilot reveal** (`plate2_eye_level_autopilot_neg_vs_rev_and_r1.png`) with unchanged room geometry, lighting, mask, lid, and mummy.
   - In both real film/eye-level views, the retained R1 Trial B material (`agent/burial-mask-r1-art` / `agent/burial-mask-r1-port`, still held as a trial) reads with crisper lapis eye-lining and brows, richer mineral-inlay separation in the beaded collar, and cleaner brushed-gold specular rolloff across the brow and cheekbones than the original material.

### STATED (Written Direction & Discrepancy Note)
- `src/capture/filmShots.ts` defines `S11` (`burial.mask` / `mask`) as a slow descent over the open sarcophagus to reveal the golden burial mask; the written shot intent is to show the mask, whereas the `+x` start/end coordinates placed the camera behind the `+x`-sliding lid. Moving `S11` to the open `-x` side fulfills the written shot direction without moving the mask, lid, mummy, or tomb.
- `src/walk/scripted.ts` (`buildFullRouteScript`) walks the scripted autopilot to the open `-x` side (`x = -1.312`) to push the lid and lift the mask, but previously never aimed pitch/yaw down into the sarcophagus during the lid-open dwell. Adding `applyAutopilotBurialGaze(dt)` exclusively inside `stepBlockoutAutopilot` keeps all human/live/VR head controls untouched.

### UNKNOWN / NOT CLAIMED
- No full film render was run (per brief: "No full render").
- R1 Trial B remains a trial on its existing R1 branches (`agent/burial-mask-r1-{art,port,proofs}`); it was NOT merged into `agent/burial-r2-film-gaze` or `main`.

## Evidence Classification & Artifacts

| Artifact | Evidence Class | Route / Status |
|---|---|---|
| `plate1_film_s11_orig_vs_rev_and_r1.png` | Production Film (`S11`) — Neg Ctrl (`+x` lid-blocked) vs Revised (`-x` open) Orig vs R1 Trial B | Film shot `S11` (code on `agent/burial-r2-film-gaze`) |
| `plate2_eye_level_autopilot_neg_vs_rev_and_r1.png` | Eye-Level Autopilot (`1.65 m`) — Neg Ctrl vs Revised Gaze (First Resolve, Lid Open Orig vs R1 Trial B, After Pickup) | Autopilot only (`?mode=live` & VR unaffected) |
| `plate3_full_room_and_diagnostic_separation.png` | Eye-Level Full-Room Still (`burial.walker`) vs Diagnostic Close-Up (`burial.mask.close`) | Room & diagnostic unchanged |
| `burial_r2_revised_eye_uncut.mp4` | Uncut Short Moving Eye-Level Footage (`t=20580..21040`, 15 fps, 960×540) | Autopilot gaze only |
| `burial_r2_coverage.json` & `burial_r2_exact_medium.json` | Machine-measured pixel coverage (`S11`), tick states, and `?mode=live` isolation check | Verification logs |

## Branches & Verified Reference Hashes
- Code branch (isolated film/autopilot gaze only): `agent/burial-r2-film-gaze` (`4bc077fb88731d6ca41d0e8ef2564ef51247a021`)
- Proofs branch: `agent/burial-r2-proofs`
- Preserved prior branches (untouched): `agent/burial-mask-r1-{art,port,proofs}`, `agent/treasury-figure-r15-{art,proofs}`, `agent/treasury-figure-r16-{port,proofs}`
- Verified references (unchanged): `S10.png` (`05bcbb30...`), `T-F.png` (`e8fa662e...`), `04-LOOK.md` (`5c907eba...`)

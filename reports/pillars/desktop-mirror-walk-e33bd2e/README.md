# Desktop walk through the mirrors at e33bd2e: what a real keyboard and mouse did

- Branch of this proof: `agent/mirror-walk-proof-e33bd2e`, made from `e33bd2e090c053ef0b5bc886282248d0f14cdec9` (the integrated branch as briefed). No file of the build is changed; this folder is the only addition.
- Date: Sunday, December 6, 2026. The walk ran from 1:52:00 PM MT to 2:17:23 PM MT (both read from the clock and written in `trace.jsonl`).
- Labels: MEASURED = read from the running page, a file or the clock by code; STATED = what a document says or what was seen by eye, side by side, unmarked; UNKNOWN = not established.

## Result

- MEASURED. One unbroken walk from the normal camp start reached the hall of pillars, turned all four mirrors, saw the beam reach the seal and the far door open, crossed the blade bridge, took the key, jammed the gears in the key room and walked out of its far entrance into the gallery of kings. Every input was a real keyboard or mouse event of the browser. No set-back happened anywhere (`setBackCount` 0 at the end), the page raised 0 errors and 0 warnings.
- MEASURED. Where control stops: it did not stop. The planned route ended at tick 6323, area 7 (the gallery of kings), walker at x -0.01, z -70.802, state `keyroom_unlocked`. The last walk step still arrived, so the keys still answered there. Nothing beyond that place was tried, so what lies further is UNKNOWN from this run.
- MEASURED. The three things to compare, each from two stills at the same camera:
  - Mirror turning: the first mirror's state went false to true at tick 3246 on key E; 12.661 % of the pixels changed between `05-mirror1-before.png` and `06-mirror1-after.png`, all of them in columns 475 to 809. Mirror 2 (by mouse click) 28.856 %, mirror 3 (by mouse release) 11.448 %.
  - Seal lighting: `sunBeamHitsSeal` went false to true at tick 3934 when the fourth mirror was used. The mean luminance of the box x 480 to 640, y 180 to 300 (where the seal sits in that view) went from 24.63 to 50.44 in the first still after, then 47.17, 38.23 and 45.67 as the door leaves parted.
  - Door moving: `pillarsFarDoorOpenProgress` read 0.067, 0.133 and 0.2 at the three stills after the beam (12 ticks apart each), and 1 by tick 4130. Against the still before, 19.892 %, 21.793 %, 23.064 % and 28.38 % of the pixels changed. The tomb front slab (area 2) changed 32.482 % between its two stills.
- STATED (seen by eye, pairs side by side, unmarked: 04, 05/06, 07/08, 11/14/15, 21). The mirror head is drawn turned in the still after; a pale beam is drawn and lands on the door seal; the two leaves part with the seal split between them; the open doorway shows the bridge room and its blades.

## What this run is not

- MEASURED. The browser is the project's own launcher (`tools/lib/browser.mjs`, `launch({})`, flags as it sets them, none changed): a headless Chrome for Testing 159.0.8154.6 drawing in software (GL renderer "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)...))"). Two short probes before the walk measured about 2 drawn frames a second. The world clock is 60 ticks a second and steps at most `clock.maxCatchUpTicks` ticks for a drawn frame, so a slow machine runs slow and never skips: 6310 ticks (about 105 s of world time) took 1523 s, about 4.1 ticks a second. This run therefore shows that the controls and the mechanisms work in order; it says nothing about how the walk feels at full speed on a graphics card. That is UNKNOWN.
- MEASURED. The page was opened at its plain address with no query. It reported mode `live`, scene `blockout`, tier `rough`, 1280x720, seed 1922. No setting was changed. Whether tier `rough` is what Brandon would get on his own desktop is UNKNOWN.
- The inputs were real events, but a script chose them. It read the walker's position and heading from the page's read-only state (`window.__DTE__.state()`) to steer with the arrow keys, and it read the blade angles from the same state to choose when to step past each blade. A person steers by eye and times the blades by eye; this run does not prove that the blades can be timed by eye. Nothing was written to the state: no teleport, no seeded inventory, no state override.
- Pointer lock: the first mouse click on the canvas locked the pointer (0 to 1 in the trace). The mouse look was measured with the button held (80 px right, 80 px left: yaw -1.391 to -1.591 and back, 0.0025 rad a pixel).

## Findings worth a look

1. MEASURED. Releasing the mouse button after a drag-look used the mirror the walker stood at (mirror 3 went false to true on the release at tick 3703, with no key E). A look by dragging therefore also counts as a use. Whether that is meant is UNKNOWN.
2. MEASURED. `stateId` read `camp_arrival` from the camp start until the fourth mirror was used at tick 3934 (through taking the tools, lighting the torch, opening the tomb door and walking the ramp), then went to `pillars_mirrors_aligned`. Whether a consumer depends on the states in between is UNKNOWN.
3. MEASURED. One key E at the tomb front set `doorSealBrushed`, `doorSunDiscFitted` and `doorSunDiscTurned` together (tick 1750); one key E at the oil basin lit the basin and the far bowls together (tick 4510).
4. STATED, against `kit/04-LOOK.md` and the hall target S04 (`references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`, sha256 0e3ec7aa..., opened beside `04-hall-entrance-before.png`, both unmarked):
   - The kit says the beam "runs from mirror to mirror, pale gold, level, and onto the door seal, which shines because the beam is on it". A beam and a brighter seal are present after the fourth mirror (see the box numbers above).
   - The kit says every room starts dark and that the sun shaft from the roof hole is the only light in the hall before the walker acts. In `04-hall-entrance-before.png`, with the lit torch carried, the hall reads evenly bright and yellow-orange, the far end is a large flat banded orange surface, and no white shaft from a roof hole is readable from that place. The target shows a dark stone hall, one white shaft, bright pale mirror faces and a gold sun disc on a stone door.
   - The mirror faces are drawn dark brown, not bright metal. Pale round soft sprites float in the air. The pillars are saturated yellow with a flat banded print.
   - The oil troughs are unlit, which agrees with "every fire starts unlit"; the target shows them burning.
   - The page reported scene `blockout`, tier `rough`, so these are observations of that state, not a look review.
5. MEASURED, coarse only (the cameras differ, so this is not the project's matched patch measure): mean luminance of 15 equal patches (3 rows of 5), target S04 `[60,59,117,67,56 | 59,84,109,127,56 | 53,96,119,114,76]`, whole frame 83.5, 2.1 % under 16, 0.48 % at 250 or above; `04-hall-entrance-before.png` `[97,124,120,123,56 | 78,81,124,61,49 | 89,113,109,112,53]`, whole frame 92.6, 4.9 % under 16, 0 % at 250 or above. `tools/patch-compare.mjs` refused the pair (1280x720 against 2720x1530); nothing was resampled to force it. The gallery targets (LOOK, S08) were not compared: the walk ended at the gallery's entrance and no gallery test view was taken. That part is not done.

## Camera provenance (every still)

- The live walker's own camera, as the page drew it. Position: the walker's x and z from the state; eye height walker y + 1.65 m (`walk.eyeHeightM`). Heading: `yaw` and `pitch` in radians from the state (pitch stayed -0.1). Field of view 70 degrees across (`formats.captureFovDegrees`), 42.996 degrees up and down at 1280x720.
- Each still is a `page.screenshot` of the 1280x720 viewport. Nothing is drawn on any still and none was changed after capture. Each still's pose, tick span and mechanism state are a row of `trace.jsonl` (`"step":"still"`).
- Hashes the page reported: codeHash 8b879b11da30a22903bbd670d1c4812c7fb6d449ec7097e8a85178babf1b5dd7, configSha256 3cb6d3a78abf70d2d363d69993e79aee499a359dd4b2a828a8473fe72c5ee6d1, layoutSha256 fdea3955bcf55985610412e52e3affc91f98e8cb96579e3e20d25ab2d31a906e.
- Stills opened by eye for this report: 04, 05, 06, 07, 08, 11, 14, 15, 21. The others were only measured or hashed.

## Stills (SHA-256 in `stills/SHA256SUMS.txt`, 21 files)

| still | ticks | what |
|---|---|---|
| 01-camp-start | 16-28 | camp, before any input |
| 02-tomb-door-before / 03-tomb-door-after | 1738-1750 / 2290-2303 | tomb front slab, same camera |
| 04-hall-entrance-before | 3078-3090 | hall from its entrance, no mirror turned |
| 05-mirror1-before / 06-mirror1-after | 3230-3246 / 3254-3266 | first mirror, key E |
| 07-mirror2-before / 08-mirror2-after | 3483-3495 / 3503-3515 | second mirror, mouse click |
| 09-mirror3-before / 10-mirror3-after | 3643-3659 / 3711-3719 | third mirror, mouse release |
| 11-seal-door-before | 3918-3934 | seal and far door before the fourth mirror |
| 12, 13, 14-seal-door-during-a, b, c | 3934-3946, 3946-3958, 3958-3970 | beam on the seal, door progress 0.067, 0.133, 0.2 |
| 15-seal-door-after | 4130-4142 | far door open |
| 16-bridge-near-ledge, 17-bridge-extended, 18-bridge-far-ledge | 4394-4410, 5199-5211, 5736-5752 | blade bridge |
| 19-keyroom-entered, 20-keyroom-jammed | 5821-5833, 6139-6151 | key room |
| 21-past-keyroom | 6323-6338 | where the planned route ended, area 7 |

## Departures and incidents

- Dependencies: the existing `node_modules` lacked two packages this commit needs (`@fontsource/gelasio` 5.3.0, imported by `src/hands/font.ts`, and `iwer` 2.9.2). `npm ci` from the lockfile added them (256 MB to 265 MB). This is the one departure from "existing dependencies". No build was run; the page was served by the dev server and stopped after the walk.
- Fetch: a plain fetch of the remote began pulling every branch and took free space from 16 G to 4.6 G. It was stopped, its own temporary pack was removed (back to 16 G), and the commit was then fetched alone at depth 1. Nothing else was deleted.
- Disk gate: 16 G free of 25 G before the work, 15 G after (MEASURED). Passed.
- Two short probe runs before the walk counted drawn frames with a counter on the page's frame callback; the walk itself had none. `meshInventory()` was not called, because it writes flags.
- The other worker's simulated first gallery torch was not touched or repeated. `agent/walk-cues-006` was not touched.

## Files here

- `stills/`: the 21 unmarked stills and `SHA256SUMS.txt`.
- `trace.jsonl`: every step as logged while it ran (the browser's path is cut to its file name; nothing else is edited).
- `compare.json`: the pair numbers above.
- `scripts/`: record copies of the driver (`drive.mjs`), the pair comparison (`compare.mjs`), the box reader (`box.mjs`) and the table maker (`compact.mjs`). They ran from `out/work/mirror-walk/`; their relative imports are written for that place.

## Compact trace

| tick | area | walker x, z | control (real event) | what the state read showed |
|---|---|---|---|---|
| 0 | 1 | | page opened at http://127.0.0.1:5199/ | mode live, tier rough, 1280x720, seed 1922 |
| 16 | 1 | 25.556, 55.011 | none yet | start state camp_arrival; tools torch=camp_crate, prybar=camp_crate, disc=camp_crate, brush=rides_at, key=pedestal, mask=sarcophagus |
| 16-28 | 1 | 25.556, 55.011 | screenshot `01-camp-start.png` | eye y 0.45, yaw 1.384, pitch -0.1; mirrors [false,false,false,false], beam false, far door 0 |
| 88 | 1 | 23.652, 54.98 | W + Shift + arrow keys toward 22.99, 54.95 (crate) | arrived, 14 drawn frames |
| 88 | 1 | 23.652, 54.98 | key E (pick up 1) | torch: "camp_crate" -> "other_hand" |
| 88 | 1 | 23.652, 54.98 | key E (pick up 2) | disc: "camp_crate" -> "main_hand" |
| 88 | 1 | 23.652, 54.98 | key E (pick up 3) | prybar: "camp_crate" -> "main_hand"; disc: "main_hand" -> "rides_at" |
| 196 | 1 | 24.053, 53.84 | W + Shift + arrow keys toward 24.36, 53 (oil lamp) | arrived, 24 drawn frames |
| 196 | 1 | 24.053, 53.84 | key E (light torch) | torch: "other_hand" -> "other_hand+lit" |
| 458 | 1 | 18.554, 46.811 | W + Shift + arrow keys toward 18, 46 (canyon) | arrived, 67 drawn frames |
| 774 | 1 | 10.637, 36.759 | W + Shift + arrow keys toward 10, 36 (canyon) | arrived, 81 drawn frames |
| 1011 | 1 | 5.049, 29.308 | W + Shift + arrow keys toward 4.5, 28.5 (canyon) | arrived, 60 drawn frames |
| 1218 | 2 | 0.534, 22.775 | W + Shift + arrow keys toward 0, 22 (canyon) | arrived, 52 drawn frames |
| 1528 | 2 | 0.009, 10.934 | W + Shift + arrow keys toward 0, 10 (canyon) | arrived, 78 drawn frames |
| 1738 | 2 | 0.02, 2.796 | W + Shift + arrow keys toward 0, 1.8 (canyon) | arrived, 53 drawn frames |
| 1738-1750 | 2 | 0.02, 2.796 | screenshot `02-tomb-door-before.png` | eye y 1.171, yaw -0.03, pitch -0.1; mirrors [false,false,false,false], beam false, far door 0 |
| 1750 | 2 | 0.02, 2.796 | key E (tomb door seal) | doorSealBrushed: false -> true; doorSunDiscFitted: false -> true; doorSunDiscTurned: false -> true; doorSealCheck allowed=true, missing=[] |
| 1750-2290 | 2 | 0.02, 2.796 | no key held (waiting) | tomb door opening |
| 2290-2303 | 2 | 0.02, 2.796 | screenshot `03-tomb-door-after.png` | eye y 1.171, yaw -0.03, pitch -0.1; mirrors [false,false,false,false], beam false, far door 0 |
| 2412 | 3 | -0.001, -1.208 | W + Shift + arrow keys toward 0, -2 (ramp) | arrived, 27 drawn frames |
| 2569 | 3 | -1.002, -7.231 | W + Shift + arrow keys toward -1.1, -8 (ramp) | arrived, 40 drawn frames |
| 2816 | 3 | -0.556, -17.224 | W + Shift + arrow keys toward -0.5, -18 (ramp) | arrived, 62 drawn frames |
| 3078 | 3 | -0.063, -27.779 | W + Shift + arrow keys toward 0, -28.5 (ramp) | arrived, 66 drawn frames |
| 3078 | 3 | -0.063, -27.779 | (note) entered hall | setBackCount 0 |
| 3078 | 3 | -0.063, -27.779 | arrow keys, turn (hall entrance, toward far door) | yaw -0.03 rad |
| 3078-3090 | 3 | -0.063, -27.779 | screenshot `04-hall-entrance-before.png` | eye y -1.822, yaw -0.03, pitch -0.1; mirrors [false,false,false,false], beam false, far door 0 |
| 3198 | 4 | 1.066, -31.864 | W + Shift + arrow keys toward 1.2, -32.34 (mirror_near_right) | arrived, 27 drawn frames |
| 3230 | 4 | 1.066, -31.864 | arrow keys, turn (toward mirror_near_right) | yaw -1.077 rad |
| 3230-3246 | 4 | 1.066, -31.864 | screenshot `05-mirror1-before.png` | eye y -1.85, yaw -1.077, pitch -0.1; mirrors [false,false,false,false], beam false, far door 0 |
| 3246 | 4 | 1.066, -31.864 | key E (use mirror_near_right) | mirrorsAligned: [false,false,false,false] -> [true,false,false,false] |
| 3254-3266 | 4 | 1.066, -31.864 | screenshot `06-mirror1-after.png` | eye y -1.85, yaw -1.077, pitch -0.1; mirrors [true,false,false,false], beam false, far door 0 |
| 3459 | 4 | -0.907, -37.543 | W + Shift + arrow keys toward -1.07, -38 (mirror_left) | arrived, 49 drawn frames |
| 3483 | 4 | -0.907, -37.543 | arrow keys, turn (toward mirror_left) | yaw 1.017 rad |
| 3483-3495 | 4 | -0.907, -37.543 | screenshot `07-mirror2-before.png` | eye y -1.85, yaw 1.017, pitch -0.1; mirrors [true,false,false,false], beam false, far door 0 |
| 3495 | 4 | -0.907, -37.543 | mouse click on the canvas (use mirror_left by mouse click) | mirrorsAligned: [true,false,false,false] -> [true,true,false,false]; pointerLock: 0 -> 1 |
| 3503-3515 | 4 | -0.907, -37.543 | screenshot `08-mirror2-after.png` | eye y -1.85, yaw 1.017, pitch -0.1; mirrors [true,true,false,false], beam false, far door 0 |
| 3639 | 4 | 0.767, -38.229 | W + Shift + arrow keys toward 1.2, -38.38 (mirror_far_right) | arrived, 31 drawn frames |
| 3643 | 4 | 0.767, -38.229 | arrow keys, turn (toward mirror_far_right) | yaw -1.391 rad |
| 3643-3659 | 4 | 0.767, -38.229 | screenshot `09-mirror3-before.png` | eye y -1.85, yaw -1.391, pitch -0.1; mirrors [true,true,false,false], beam false, far door 0 |
| | 4 | | mouse button held, 80 px right, then 80 px left | yaw -1.391 -> -1.591 -> -1.391 rad (0.0025 rad a pixel); mirrors during the drag [true,true,false,false] |
| 3703 | 4 | 0.767, -38.229 | mouse button released (mirror_far_right) | mirrorsAligned: [true,true,false,false] -> [true,true,true,false] |
| 3711-3719 | 4 | 0.767, -38.229 | screenshot `10-mirror3-after.png` | eye y -1.85, yaw -1.391, pitch -0.1; mirrors [true,true,true,false], beam false, far door 0 |
| 3914 | 4 | 1.195, -44.534 | W + Shift + arrow keys toward 1.2, -44.99 (mirror_small_far) | arrived, 49 drawn frames |
| 3918 | 4 | 1.195, -44.534 | arrow keys, turn (toward far door seal) | yaw 0.049 rad |
| 3918-3934 | 4 | 1.195, -44.534 | screenshot `11-seal-door-before.png` | eye y -1.85, yaw 0.049, pitch -0.1; mirrors [true,true,true,false], beam false, far door 0 |
| 3934 | 4 | 1.195, -44.534 | key E (use mirror_small_far) | mirrorsAligned: [true,true,true,false] -> [true,true,true,true]; sunBeamHitsSeal: false -> true; stateId: "camp_arrival" -> "pillars_mirrors_aligned" |
| 3934-3946 | 4 | 1.195, -44.534 | screenshot `12-seal-door-during-a.png` | eye y -1.85, yaw 0.049, pitch -0.1; mirrors [true,true,true,true], beam true, far door 0.067 |
| 3946-3958 | 4 | 1.195, -44.534 | screenshot `13-seal-door-during-b.png` | eye y -1.85, yaw 0.049, pitch -0.1; mirrors [true,true,true,true], beam true, far door 0.133 |
| 3958-3970 | 4 | 1.195, -44.534 | screenshot `14-seal-door-during-c.png` | eye y -1.85, yaw 0.049, pitch -0.1; mirrors [true,true,true,true], beam true, far door 0.2 |
| 3970-4130 | 4 | 1.195, -44.534 | no key held (waiting) | far door opening |
| 4130-4142 | 4 | 1.195, -44.534 | screenshot `15-seal-door-after.png` | eye y -1.85, yaw 0.049, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 4302 | 4 | 0.092, -51.023 | W + Shift + arrow keys toward 0, -51.5 (to far door) | arrived, 40 drawn frames |
| 4394 | 5 | 0.009, -54.571 | W + Shift + arrow keys toward 0, -55 (near ledge) | arrived, 23 drawn frames |
| 4394 | 5 | 0.009, -54.571 | (note) on bridge near ledge |  |
| 4394-4410 | 5 | 0.009, -54.571 | screenshot `16-bridge-near-ledge.png` | eye y -1.85, yaw 0.049, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 4510 | 5 | -1.372, -55.063 | W + arrow keys toward -1.75, -55.2 (oil basin) | arrived, 25 drawn frames |
| 4510 | 5 | -1.372, -55.063 | key E (light oil basin) | bridgeOilBasinLit: false -> true; bridgeFarBowlsLit: false -> true; stateId: "pillars_mirrors_aligned" -> "bridge_lit" |
| 4734 | 5 | 1.378, -55.37 | W + arrow keys toward 1.8, -55.4 (pull chain) | arrived, 52 drawn frames |
| 4734 | 5 | 1.378, -55.37 | key E (pull chain) | bridgeChainPulled: false -> true; stateId: "bridge_lit" -> "bridge_extended" |
| 4734-5135 | 5 | 1.378, -55.37 | no key held (waiting) | bridge swinging |
| 5199 | 5 | 1.378, -55.37 | arrow keys, turn (along the bridge) | yaw 0.153 rad |
| 5199-5211 | 5 | 1.378, -55.37 | screenshot `17-bridge-extended.png` | eye y -1.85, yaw 0.153, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 5307 | 5 | 0.173, -55.403 | W + arrow keys toward 0, -55.4 (centre on ledge) | arrived, 23 drawn frames |
| 5411 | 5 | 0.006, -56.772 | W + arrow keys toward 0, -56.85 (before blade 0) | arrived, 26 drawn frames |
| 5415 | 5 | 0.006, -56.772 | no key held, waiting for blade 1 | blade at x 1.36 m and moving away: go |
| 5447 | 5 | 0.008, -57.81 | W + Shift + arrow keys toward 0, -57.95 (past blade 0) | arrived, 8 drawn frames |
| 5467 | 5 | -0.007, -58.243 | W + arrow keys toward 0, -58.35 (before blade 1) | arrived, 5 drawn frames |
| 5471 | 5 | -0.007, -58.243 | no key held, waiting for blade 2 | blade at x -1.73 m and moving away: go |
| 5507 | 5 | -0.001, -59.368 | W + Shift + arrow keys toward 0, -59.45 (past blade 1) | arrived, 9 drawn frames |
| 5527 | 5 | 0.002, -59.801 | W + arrow keys toward 0, -59.85 (before blade 2) | arrived, 5 drawn frames |
| 5607 | 5 | 0.002, -59.801 | no key held, waiting for blade 3 | blade at x 1.23 m and moving away: go |
| 5639 | 5 | -0.005, -60.84 | W + Shift + arrow keys toward 0, -60.95 (past blade 2) | arrived, 8 drawn frames |
| 5659 | 5 | 0.006, -61.273 | W + arrow keys toward 0, -61.35 (before blade 3) | arrived, 5 drawn frames |
| 5663 | 5 | 0.006, -61.273 | no key held, waiting for blade 4 | blade at x -1.64 m and moving away: go |
| 5695 | 5 | -0.005, -62.312 | W + Shift + arrow keys toward 0, -62.45 (past blade 3) | arrived, 8 drawn frames |
| 5736 | 5 | -0.007, -63.826 | W + Shift + arrow keys toward 0, -64 (far ledge) | arrived, 11 drawn frames |
| 5736 | 5 | -0.007, -63.826 | (note) far ledge reached | setBackCount 0 |
| 5736-5752 | 5 | -0.007, -63.826 | screenshot `18-bridge-far-ledge.png` | eye y -1.85, yaw -0.056, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 5821 | 6 | 0.001, -66.553 | W + Shift + arrow keys toward 0, -66.8 (key room entry) | arrived, 18 drawn frames |
| 5821-5833 | 6 | 0.001, -66.553 | screenshot `19-keyroom-entered.png` | eye y -1.85, yaw -0.056, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 5877 | 6 | -0.352, -67.042 | W + arrow keys toward -0.5, -67.2 (pedestal) | arrived, 11 drawn frames |
| 5877 | 6 | -0.352, -67.042 | key E (take key) | prybar: "main_hand" -> "rides_at"; key: "pedestal" -> "rides_at"; keyTaken: false -> true; keyRoomTrapActive: false -> true; keyRoomDoorsDropped: false -> true; stateId: "bridge_extended" -> "keyroom_trap_active" |
| 5939 | 6 | -1.752, -68.56 | W + Shift + arrow keys toward -1.9, -68.8 (gear recess) | arrived, 16 drawn frames |
| 5939 | 6 | -1.752, -68.56 | key E (jam gears) | keyRoomTrapActive: true -> false; keyRoomDoorsLockedOpen: false -> true; keyRoomGearsJammed: false -> true; stateId: "keyroom_trap_active" -> "keyroom_unlocked" |
| 5939-6139 | 6 | -1.752, -68.56 | no key held (waiting) | key room doors reopening |
| 6139-6151 | 6 | -1.752, -68.56 | screenshot `20-keyroom-jammed.png` | eye y -1.85, yaw 0.572, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 6251 | 6 | -0.162, -69.429 | W + Shift + arrow keys toward 0, -69.5 (far entrance) | arrived, 25 drawn frames |
| 6323 | 7 | -0.01, -70.802 | W + Shift + arrow keys toward 0, -71 (into area 7) | arrived, 18 drawn frames |
| 6323 | 7 | -0.01, -70.802 | (note) END OF PLANNED ROUTE: past the Key Room far entrance | setBackCount 0 |
| 6323-6338 | 7 | -0.01, -70.802 | screenshot `21-past-keyroom.png` | eye y -1.85, yaw -0.056, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| | | | run summary | last stage "done"; 1116 walked frames; 1523 s of wall time; 6310 ticks; page errors 0; warnings 0 |

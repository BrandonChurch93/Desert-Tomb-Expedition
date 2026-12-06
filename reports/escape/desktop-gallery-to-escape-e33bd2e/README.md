# Desktop walk from the gallery entrance to the burial mask and back out at e33bd2e: what a real keyboard and mouse did

- Branch of this proof: `agent/mirror-walk-proof-e33bd2e`, made from `e33bd2e090c053ef0b5bc886282248d0f14cdec9`. No file of the build is changed; this folder is the only addition of this round. Round 1 (camp to the gallery entrance) is in `reports/pillars/desktop-mirror-walk-e33bd2e/` and is not repeated here.
- Date: Sunday, December 6, 2026. The page was opened at 2:30:37 PM MT. The earlier route was walked again from the normal camp start, by the saved driver, with no stills. Round 2 began at 2:54:35 PM MT (tick 6105) and the planned route ended at 3:30:26 PM MT (tick 13477). All three times are read from the clock and written in `trace.jsonl`.
- Labels: MEASURED = read from the running page, a file or the clock by code; STATED = what a document or the source says, or what was seen by eye, side by side, unmarked; UNKNOWN = not established.

## Result

- MEASURED. Control never stopped. One unbroken walk went from the camp through the gallery of kings into the burial chamber, took the mask, walked back through the gallery, the key room, the blade bridge, the hall of pillars, the ramp and the canyon, and stood at the camp again at tick 13477 (area 1, x 23.769, z 53.447). 0 set-backs, 0 failed walk steps, 0 page errors, 0 warnings.
- MEASURED. The first genuine stop is not a place where the keys stop. It is this: **the escape never starts by ordinary controls.** At the end of the walk `escapeActive` was false, `maskLifted` false, every `escapeSandLevelM` room 0, `stateId` still `keyroom_unlocked` (it never changed after the key room), while the mask's place read `main_hand`. The walker carried the mask out of an undisturbed tomb in daylight.
- MEASURED. Four designed steps (five tries) got no answer from key E or from a mouse click, each tried where the layout puts it:

| designed step | tick | walker x, z | key E | mouse click |
|---|---|---|---|---|
| `light_gallery_torches` (right torch at pillar 2, lit torch carried) | 6385 | 2.146, -77.043 | no change | no change |
| `strike_scorpion` (3.58 m in plan from its place at 0, -98.8) | 7102 | 0.9, -95.331 | no change | no change |
| `strike_scorpion` (2.11 m in plan, twice) | 7170 | 0.561, -96.765 | no change | no change |
| `light_burial_oil` (between the short troughs) | 7930 | 0.019, -105.5 | no change | no change |
| `unlock_sarcophagus` (lock at z -108.85, 1.77 m ahead; key reads `rides_at`) | 8003 | -0.011, -107.081 | no change | no change |

- MEASURED. The scorpion: `scorpionEmerged` went false to true at tick 7074 when the walker crossed z -94.85, and its place went from (-2.3, -2.9, -103.4) to (0, -2.9, -98.8). Hits stayed 0 of 4 and `scorpionDefeated` stayed false to the end. The walker stood 2.11 m from it for 180 ticks with no key held: `scorpionTailRaised` read false, true, false at the three reads; no strike landed and no set-back came. The walker then passed it on lane x 2.05 going in and on lane x 0.9 coming back, untouched both times.
- MEASURED. The mask: one key E at tick 8075, from x 0.002, z -108.142 (3.05 m in plan from the mask at z -111.188), moved the mask from `sarcophagus` to `main_hand`. At that moment `sarcophagusUnlocked` was false and `sarcophagusLidOpenProgress` was 0: the mask came through a shut, locked lid. The two stills either side of that press, `28-burial-mask-before.png` and `29-burial-mask-after.png`, are byte-identical (same SHA-256), so nothing in the picture shows that the mask was taken. The same holds for the torch pair 22 and 23.
- MEASURED. The return crossing of the blade bridge: four blades, met in the order 3, 2, 1, 0, in one attempt with no set-back (ticks 9794 to 10236).
- STATED, from reading the source at this revision. `interactLive` in `src/walk/live-step.ts` has no branch for the gallery torches, the scorpion strike, the burial oil, the sarcophagus lock or lid, or lifting the mask. Those exist only as scripted actions in `src/walk/simulation.ts` (`light_gallery_torches`, `strike_scorpion`, `take_scorpion_hit`, `light_burial_oil`, `unlock_sarcophagus`, `lift_mask`), and `maskLifted` and `escapeActive` are set only by the scripted `lift_mask` (lines 758 to 760). The live pick-up takes any tool that lies at `camp_crate`, `ground`, `pedestal` or `sarcophagus` (line 225) within reach, which is why key E took the mask. This agrees with every MEASURED row above.
- STATED. `src/walk/STATE-TABLE.md` gives the end state as `escape_canyon_mouth` at [4.589, -1.2, 28.553], "the walk ends at the canyon mouth and does not go on to the camp". MEASURED: the walker passed x 3.976, z 27.694 at tick 12627 in state `keyroom_unlocked` and walked on to the camp unhindered.

So the distinct prerequisite for an ordinary desktop escape is the live answer to those designed steps (torches, scorpion strike and hit, oil, lock, lid, lifting the mask). The route itself is walkable both ways.

## Controls

- MEASURED. Every input was a real browser event: `page.keyboard` down and up for W, Shift, the arrow keys and E, and `page.mouse` clicks on the canvas. Nothing was written to the state: no teleport, no seeded inventory, no saved-state start, no scripted action, no setting changed.
- MEASURED. Walking, running, turning and the collision of the walker answered everywhere on the route, in both directions. In round 2 key E answered for the mask only, and no mouse click changed anything.
- STATED (`src/main.ts`). The desktop controls at this revision are the move and turn keys, Shift to run, E to use, Q to drop, a canvas click to use and lock the pointer, and a drag to look. No other key exists, so there was no other ordinary control to try on the designed steps.
- UNKNOWN. Whether a different standing place would make any of those steps answer. The source reading says no; only the places in the table were tried.

## Image quality

These are observations of the state the page reported (scene `blockout`, tier `rough`, 1280x720, drawn in software), seen by eye, unmarked, against `kit/04-LOOK.md`. They are not a look review, and they say nothing about how the keys behave.

- STATED. The kit says "Every room starts dark and the walker lights it" and "Each of the gallery's sixteen torches is lit by the walker's touch". With 0 of 16 torches lit (MEASURED) and the lit torch carried, the gallery in stills 24, 25 and 30 reads evenly lit from end to end: statues, painted walls and the far doorway are all plain to see. The upper wall is a flat deep blue field.
- STATED. In `24-gallery-before-trigger.png`, taken before the trigger line was crossed (`scorpionEmerged` false, MEASURED), the scorpion already stands in plain view in the aisle left of the burial doorway. Whether it is meant to be hidden until it emerges is UNKNOWN.
- STATED. The kit says of the burial chamber "Fire runs along the back wall and in the troughs by the steps... the brightest and richest moment of the walk". With `burialOilLit` false (MEASURED), stills 27 and 28 show no fire, which agrees with "every fire starts unlit", yet the gold back wall, the sun disc, the sarcophagus and the grave goods are all readable in a warm amber light. The kit's "dark" is not what the stills show.
- STATED. The kit says "Nothing in this world glows by itself except fire: not the gold, not the door seal, not the scorpion." The scorpion is drawn black and glossy with small highlights and does not glow (stills 25, 26, 30).
- STATED. The kit says that by the escape the sun has set, the sun shaft and the mirror beam are gone, and outside is night. Stills 33, 34 and 35 show the white shaft and the pale beam still in the hall, an orange daylit canyon and a daylit camp; stills 31 and 32 show the bridge whole with its fires burning. No pouring sand, dust, chips or breakage is drawn anywhere. That agrees with the state (escape never active); it is not a fault of the drawing.
- STATED. In none of the 14 stills is a hand, the carried lit torch or the carried mask drawn in the walker's view.
- UNKNOWN. How any of this looks at another tier or on a graphics card. No target picture was measured against these stills: `tools/patch-compare.mjs` refuses unequal sizes and nothing was resampled.

## Human timing

- MEASURED. The world clock is 60 ticks a second and steps at most `clock.maxCatchUpTicks` (4) ticks for a drawn frame. This run drew about 2 frames a second: 13465 ticks (about 224 s of world time) took 3589 s, about 3.8 ticks a second. A slow machine runs the world slow and never skips, so the order of events is sound, but the feel at full speed is UNKNOWN from this run.
- MEASURED, logged on every row of `trace.jsonl` as `readsState`:
  - Steering (every walk and turn step) read the walker's position and heading from the page's read-only state (`window.__DTE__.state()`) to choose which arrow key to hold. It read nothing for timing.
  - The four blade waits on the return crossing read the blade angle from the state and stepped when the blade was more than 1.2 m off the walkway and moving away. They were not judged from the picture.
  - Key E and the mouse clicks read nothing: each was sent once the walker stood at its place.
  - The lane change round the scorpion was planned from the layout, not timed.
- UNKNOWN. Whether a person can time the blades by eye in either direction, and whether a person finds the mask's reach (3.05 m worked; 4.1 m and 5.7 m did not, MEASURED at ticks 8003 and 7930, where key E changed nothing).
- UNKNOWN. Whether standing by the scorpion longer than 180 ticks draws a strike. The source reading says the hit is a scripted action only.

## Camera provenance (every still)

- The live walker's own camera, as the page drew it. Position: the walker's x and z from the state; eye height walker y + 1.65 m (`walk.eyeHeightM`). Heading: `yaw` and `pitch` in radians from the state (pitch stayed -0.1). Field of view 70 degrees across (`formats.captureFovDegrees`), 42.996 degrees up and down at 1280x720.
- Each still is a `page.screenshot` of the 1280x720 viewport. Nothing is drawn on any still and none was changed after capture. Each still's pose, tick span and mechanism state are a row of `trace.jsonl` (`"step":"still"`).
- Browser: the project's own launcher (`tools/lib/browser.mjs`, `launch({})`, flags unchanged), headless Chrome for Testing 159.0.8154.6, drawing in software (SwiftShader). Page `http://127.0.0.1:5199/` with no query, served by the dev server from this revision; mode `live`, scene `blockout`, tier `rough`, seed 1922.
- Hashes the page reported: codeHash 8b879b11da30a22903bbd670d1c4812c7fb6d449ec7097e8a85178babf1b5dd7, configSha256 3cb6d3a78abf70d2d363d69993e79aee499a359dd4b2a828a8473fe72c5ee6d1, layoutSha256 fdea3955bcf55985610412e52e3affc91f98e8cb96579e3e20d25ab2d31a906e. They are the same three as in round 1.
- All 14 stills were opened by eye for this report, unmarked.

## Stills (SHA-256 in `stills/SHA256SUMS.txt`, 14 files, numbered on from round 1)

| still | ticks | walker x, z | what |
|---|---|---|---|
| 22-gallery-torch-before / 23-gallery-torch-after-attempt | 6369-6385 / 6393-6401 | 2.146, -77.043 | right torch at pillar 2, before and after key E and a click; byte-identical |
| 24-gallery-before-trigger | 6990-7006 | 0.886, -93.86 | far end of the gallery before the trigger line |
| 25-gallery-scorpion-after-trigger | 7094-7102 | 0.9, -95.331 | after `scorpionEmerged` went true |
| 26-gallery-scorpion-close | 7350-7366 | 0.561, -96.765 | after three strike tries and 180 ticks standing |
| 27-burial-entered | 7914-7930 | 0.019, -105.5 | burial chamber from its doorway, oil unlit |
| 28-burial-mask-before / 29-burial-mask-after | 8064-8075 / 8081-8097 | 0.002, -108.142 | either side of the key E that took the mask; byte-identical |
| 30-return-gallery-from-burial-door | 8430-8442 | 0.006, -104.167 | the way back, scorpion undefeated in the aisle |
| 31-return-bridge-far-ledge | 9702-9714 | 0.012, -64.22 | before the return crossing |
| 32-return-bridge-near-ledge | 10352-10368 | 0.009, -55.387 | after the return crossing, looking back |
| 33-return-hall-from-far-door | 10573-10589 | 0.016, -51.754 | hall of pillars on the way out |
| 34-return-outside-tomb-door | 11921-11933 | -0.021, 2.019 | outside the tomb door, down the canyon |
| 35-return-camp | 13458-13477 | 23.769, 53.447 | back at the camp, end of the planned route |

## Departures and limits

- No still of the earlier route was taken again (the driver logs "still not taken" for each). No file sent before is sent again.
- No state write, no saved-state start, no change to the build, the settings, the audio, the references or `main`. No clone, no build; the dev server served the existing checkout and was stopped after the walk. Free space 15 G of 25 G before and after (MEASURED).
- One run only. Nothing here was repeated to see whether it holds twice.
- `agent/walk-cues-006` was not touched. The other worker's simulated first gallery torch was not touched or repeated; this round only pressed the ordinary controls at a real torch.

## Files here

- `stills/`: the 14 unmarked stills and `SHA256SUMS.txt`.
- `trace.jsonl`: every step as logged while it ran, from the camp start (the browser's path is cut to its file name; nothing else is edited).
- `scripts/drive2.mjs`: record copy of the driver. It ran from `out/work/gallery-walk/`; its relative imports are written for that place.
- `scripts/compact2.mjs`: makes the table below from `trace.jsonl` (`FROM_TICK=6105 node scripts/compact2.mjs`).

## Compact trace, round 2 (from tick 6105)

Blades are numbered 0 to 3 from the hall side. Walk rows held Shift on the run steps; the trace does not record which, the driver does. The distances inside the driver's labels ("3.3 m", "1.65 m", "5.5 m", "4 m") were written for the aimed standing places; the distances measured from where the walker stopped are in the Result table (3.58 m, 1.77 m) and under Human timing (5.7 m, 4.1 m).

| tick | area | walker x, z | control (real event) | what the state read showed |
|---|---|---|---|---|
| 0 | 1 | | page opened at http://127.0.0.1:5199/ | mode live, tier rough, 1280x720, seed 1922 |
| 6105 | 7 | -0.013, -70.771 | W (+ Shift on the run steps) + arrow keys toward 0, -71 (into area 7) | arrived, 16 drawn frames |
| 6105 | 7 | -0.013, -70.771 | (note) ROUND 2 BEGINS: past the Key Room far entrance, same place round 1 ended | setBackCount 0 |
| 6193 | 7 | 0.808, -74.132 | W (+ Shift on the run steps) + arrow keys toward 0.9, -74.5 (gallery, right of centre) | arrived, 22 drawn frames |
| 6341 | 7 | 2.146, -77.043 | W (+ Shift on the run steps) + arrow keys toward 2.3, -77.35 (right torch at pillar 2) | arrived, 37 drawn frames |
| 6369 | 7 | 2.146, -77.043 | arrow keys, turn (toward the right torch at pillar 2) | yaw -1.26 rad |
| 6369-6385 | 7 | 2.146, -77.043 | screenshot `22-gallery-torch-before.png` | eye y -1.85, yaw -1.26, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 6385 | 7 | 2.146, -77.043 | key E (light the gallery torch at right pillar 2 with the carried torch (key E)) | no change |
| 6385 | 7 | 2.146, -77.043 | mouse click on the canvas (light the gallery torch at right pillar 2 with the carried torch (mouse click)) | no change |
| 6385 | 7 | 2.146, -77.043 | key E, then mouse click: light the gallery torch at right pillar 2 with the carried torch | designed step `light_gallery_torches`: no answer; by E: no change; by click: no change |
| 6393-6401 | 7 | 2.146, -77.043 | screenshot `23-gallery-torch-after-attempt.png` | eye y -1.85, yaw -1.26, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 6542 | 7 | 1.175, -77.065 | W (+ Shift on the run steps) + arrow keys toward 0.9, -77.04 (gallery aisle (to lane x 0.9)) | arrived, 36 drawn frames |
| 6986 | 7 | 0.886, -93.86 | W (+ Shift on the run steps) + arrow keys toward 0.9, -94.2 (gallery aisle (lane x 0.9)) | arrived, 111 drawn frames |
| 6990 | 7 | 0.886, -93.86 | arrow keys, turn (toward the far end) | yaw 0.127 rad |
| 6990-7006 | 7 | 0.886, -93.86 | screenshot `24-gallery-before-trigger.png` | eye y -1.85, yaw 0.127, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 7074 | 7 | 0.9, -95.331 | W (+ Shift on the run steps) + arrow keys toward 0.9, -95.6 (across the trigger line) | arrived, 17 drawn frames |
| 7074 | 7 | 0.9, -95.331 | (note) crossed the scorpion trigger line | scorpionEmerged: false -> true; scorpionPosition: [-2.3,-2.9,-103.4] -> [0,-2.9,-98.8]; scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 7086 | 7 | 0.9, -95.331 | arrow keys, turn (toward the scorpion fight place) | yaw 0.232 rad |
| 7094-7102 | 7 | 0.9, -95.331 | screenshot `25-gallery-scorpion-after-trigger.png` | eye y -1.85, yaw 0.232, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 7102 | 7 | 0.9, -95.331 | key E (strike the scorpion from 3.3 m (key E)) | no change |
| 7102 | 7 | 0.9, -95.331 | mouse click on the canvas (strike the scorpion from 3.3 m (mouse click)) | no change |
| 7102 | 7 | 0.9, -95.331 | key E, then mouse click: strike the scorpion from 3.3 m | designed step `strike_scorpion`: no answer; by E: no change; by click: no change |
| 7170 | 7 | 0.561, -96.765 | W (+ Shift on the run steps) + arrow keys toward 0.5, -97 (closer to the scorpion) | arrived, 17 drawn frames |
| 7170 | 7 | 0.561, -96.765 | (note) approach to the scorpion | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 7170 | 7 | 0.561, -96.765 | arrow keys, turn (toward the scorpion) | yaw 0.232 rad |
| 7170 | 7 | 0.561, -96.765 | key E (strike the scorpion from close (key E)) | no change |
| 7170 | 7 | 0.561, -96.765 | mouse click on the canvas (strike the scorpion from close (mouse click)) | no change |
| 7170 | 7 | 0.561, -96.765 | key E, then mouse click: strike the scorpion from close | designed step `strike_scorpion`: no answer; by E: no change; by click: no change |
| 7170 | 7 | 0.561, -96.765 | key E (strike the scorpion from close, again (key E)) | no change |
| 7170 | 7 | 0.561, -96.765 | mouse click on the canvas (strike the scorpion from close, again (mouse click)) | no change |
| 7170 | 7 | 0.561, -96.765 | key E, then mouse click: strike the scorpion from close, again | designed step `strike_scorpion`: no answer; by E: no change; by click: no change |
| 7170-7230 | 7 | 0.561, -96.765 | no key held (waiting) | standing by the scorpion, no key held |
| 7230 | 7 | 0.561, -96.765 | (note) by the scorpion | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 7230-7290 | 7 | 0.561, -96.765 | no key held (waiting) | standing by the scorpion, no key held |
| 7290 | 7 | 0.561, -96.765 | (note) by the scorpion | scorpion emerged true, defeated false, hits 0/4, tail raised true; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 7290-7350 | 7 | 0.561, -96.765 | no key held (waiting) | standing by the scorpion, no key held |
| 7350 | 7 | 0.561, -96.765 | (note) by the scorpion | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 7350-7366 | 7 | 0.561, -96.765 | screenshot `26-gallery-scorpion-close.png` | eye y -1.85, yaw 0.232, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 7478 | 7 | 1.768, -96.766 | W (+ Shift on the run steps) + arrow keys toward 2.05, -96.76 (past the scorpion (to lane x 2.05)) | arrived, 28 drawn frames |
| 7686 | 7 | 2.039, -103.335 | W (+ Shift on the run steps) + arrow keys toward 2.05, -103.6 (past the scorpion (lane x 2.05)) | arrived, 52 drawn frames |
| 7686 | 7 | 2.039, -103.335 | (note) past the scorpion | scorpion emerged true, defeated false, hits 0/4, tail raised true; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 7814 | 7 | 0.179, -104.042 | W (+ Shift on the run steps) + arrow keys toward 0, -104.1 (before the burial doorway) | arrived, 32 drawn frames |
| 7910 | 8 | 0.019, -105.5 | W (+ Shift on the run steps) + arrow keys toward 0, -105.7 (through the burial doorway) | arrived, 24 drawn frames |
| 7910 | 8 | 0.019, -105.5 | (note) in the burial chamber | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 7914 | 8 | 0.019, -105.5 | arrow keys, turn (toward the sarcophagus) | yaw 0.023 rad |
| 7914-7930 | 8 | 0.019, -105.5 | screenshot `27-burial-entered.png` | eye y -1.85, yaw 0.023, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 7930 | 8 | 0.019, -105.5 | key E (light the burial oil from between the short troughs, 5.5 m from the mask (key E)) | no change |
| 7930 | 8 | 0.019, -105.5 | mouse click on the canvas (light the burial oil from between the short troughs, 5.5 m from the mask (mouse click)) | no change |
| 7930 | 8 | 0.019, -105.5 | key E, then mouse click: light the burial oil from between the short troughs, 5.5 m from the mask | designed step `light_burial_oil`: no answer; by E: no change; by click: no change |
| 8003 | 8 | -0.011, -107.081 | W (+ Shift on the run steps) + arrow keys toward 0, -107.2 (to the foot of the steps) | arrived, 19 drawn frames |
| 8003 | 8 | -0.011, -107.081 | (note) foot of the steps |  |
| 8003 | 8 | -0.011, -107.081 | key E (unlock the sarcophagus, lock about 1.65 m ahead, mask about 4 m ahead (key E)) | no change |
| 8003 | 8 | -0.011, -107.081 | mouse click on the canvas (unlock the sarcophagus, lock about 1.65 m ahead, mask about 4 m ahead (mouse click)) | no change |
| 8003 | 8 | -0.011, -107.081 | key E, then mouse click: unlock the sarcophagus, lock about 1.65 m ahead, mask about 4 m ahead | designed step `unlock_sarcophagus`: no answer; by E: no change; by click: no change |
| 8052 | 8 | 0.002, -108.142 | W (+ Shift on the run steps) + arrow keys toward 0, -108.25 (onto the raised floor, to the foot of the sarcophagus) | arrived, 13 drawn frames |
| 8052 | 8 | 0.002, -108.142 | (note) foot of the sarcophagus |  |
| 8056 | 8 | 0.002, -108.142 | arrow keys, turn (toward the mask) | yaw 0.023 rad |
| 8064-8075 | 8 | 0.002, -108.142 | screenshot `28-burial-mask-before.png` | eye y -1.35, yaw 0.023, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 8075 | 8 | 0.002, -108.142 | key E (key E within reach of the mask, press 1) | mask: "sarcophagus" -> "main_hand" |
| 8075 | 8 | 0.002, -108.142 | (result of press 1) | mask main_hand; maskLifted false; escapeActive false; lid 0; unlocked false |
| 8081-8097 | 8 | 0.002, -108.142 | screenshot `29-burial-mask-after.png` | eye y -1.35, yaw 0.023, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 8098-8158 | 8 | 0.002, -108.142 | no key held (waiting) | after the mask press, no key held |
| 8158 | 8 | 0.002, -108.142 | (note) after the mask press | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 8158-8218 | 8 | 0.002, -108.142 | no key held (waiting) | after the mask press, no key held |
| 8218 | 8 | 0.002, -108.142 | (note) after the mask press | scorpion emerged true, defeated false, hits 0/4, tail raised true; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 8354 | 8 | -0.013, -107.197 | W (+ Shift on the run steps) + arrow keys toward 0, -107 (return, off the raised floor) | arrived, 33 drawn frames |
| 8430 | 7 | 0.006, -104.167 | W (+ Shift on the run steps) + arrow keys toward 0, -104 (return, through the burial doorway) | arrived, 19 drawn frames |
| 8430 | 7 | 0.006, -104.167 | (note) return milestone: back in the gallery | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 8430 | 7 | 0.006, -104.167 | arrow keys, turn (toward the key room) | yaw 3.059 rad |
| 8430-8442 | 7 | 0.006, -104.167 | screenshot `30-return-gallery-from-burial-door.png` | eye y -1.85, yaw 3.059, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 8522 | 7 | 0.609, -104.143 | W (+ Shift on the run steps) + arrow keys toward 0.9, -104.17 (return, gallery aisle (to lane x 0.9)) | arrived, 20 drawn frames |
| 9314 | 7 | 0.906, -72.281 | W (+ Shift on the run steps) + arrow keys toward 0.9, -72 (return, gallery aisle (lane x 0.9)) | arrived, 198 drawn frames |
| 9394 | 7 | 0.1, -71.052 | W (+ Shift on the run steps) + arrow keys toward 0, -70.9 (return, before the key room far door) | arrived, 20 drawn frames |
| 9470 | 6 | 0.006, -69.588 | W (+ Shift on the run steps) + arrow keys toward 0, -69.4 (return, into the key room) | arrived, 19 drawn frames |
| 9470 | 6 | 0.006, -69.588 | (note) return milestone: back in the key room | scorpion emerged true, defeated false, hits 0/4, tail raised true; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 9542 | 6 | 0.515, -68.213 | W (+ Shift on the run steps) + arrow keys toward 0.6, -68 (return, past the pedestal) | arrived, 18 drawn frames |
| 9630 | 6 | 0.047, -66.64 | W (+ Shift on the run steps) + arrow keys toward 0, -66.5 (return, to the key room entry door) | arrived, 22 drawn frames |
| 9698 | 5 | 0.012, -64.22 | W (+ Shift on the run steps) + arrow keys toward 0, -64 (return, far ledge of the bridge) | arrived, 17 drawn frames |
| 9698 | 5 | 0.012, -64.22 | (note) return milestone: far ledge, before the return crossing | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 9702 | 5 | 0.012, -64.22 | arrow keys, turn (along the bridge, toward the hall) | yaw 3.164 rad |
| 9702-9714 | 5 | 0.012, -64.22 | screenshot `31-return-bridge-far-ledge.png` | eye y -1.85, yaw 3.164, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 9794 | 5 | -0.003, -62.488 | W (+ Shift on the run steps) + arrow keys toward 0, -62.45 (return, before blade 3) | arrived, 20 drawn frames |
| 9798 | 5 | -0.003, -62.488 | no key held, waiting for blade 3 (blades numbered 0 to 3 from the hall side; timed by reading the blade angle from the state) | blade at x -1.74 m and moving away: go |
| 9830 | 5 | 0.006, -61.449 | W (+ Shift on the run steps) + arrow keys toward 0, -61.35 (return, past blade 3) | arrived, 8 drawn frames |
| 9850 | 5 | 0.006, -61.016 | W (+ Shift on the run steps) + arrow keys toward 0, -60.95 (return, before blade 2) | arrived, 5 drawn frames |
| 9914 | 5 | 0.006, -61.016 | no key held, waiting for blade 2 (blades numbered 0 to 3 from the hall side; timed by reading the blade angle from the state) | blade at x -1.29 m and moving away: go |
| 9946 | 5 | 0.008, -59.977 | W (+ Shift on the run steps) + arrow keys toward 0, -59.85 (return, past blade 2) | arrived, 8 drawn frames |
| 9966 | 5 | 0.006, -59.544 | W (+ Shift on the run steps) + arrow keys toward 0, -59.45 (return, before blade 1) | arrived, 5 drawn frames |
| 10030 | 5 | 0.006, -59.544 | no key held, waiting for blade 1 (blades numbered 0 to 3 from the hall side; timed by reading the blade angle from the state) | blade at x -1.25 m and moving away: go |
| 10066 | 5 | -0.002, -58.418 | W (+ Shift on the run steps) + arrow keys toward 0, -58.35 (return, past blade 1) | arrived, 9 drawn frames |
| 10086 | 5 | 0.004, -57.985 | W (+ Shift on the run steps) + arrow keys toward 0, -57.95 (return, before blade 0) | arrived, 5 drawn frames |
| 10160 | 5 | 0.004, -57.985 | no key held, waiting for blade 0 (blades numbered 0 to 3 from the hall side; timed by reading the blade angle from the state) | blade at x 1.3 m and moving away: go |
| 10192 | 5 | 0.004, -56.946 | W (+ Shift on the run steps) + arrow keys toward 0, -56.85 (return, past blade 0) | arrived, 8 drawn frames |
| 10236 | 5 | 0.009, -55.387 | W (+ Shift on the run steps) + arrow keys toward 0, -55.2 (return, near ledge) | arrived, 11 drawn frames |
| 10236 | 5 | 0.009, -55.387 | (note) return milestone: near ledge, after the return crossing (attempts 1) | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 10352 | 5 | 0.009, -55.387 | arrow keys, turn (back along the bridge) | yaw 0.023 rad |
| 10352-10368 | 5 | 0.009, -55.387 | screenshot `32-return-bridge-near-ledge.png` | eye y -1.85, yaw 0.023, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 10520 | 5 | -0.031, -53.833 | W (+ Shift on the run steps) + arrow keys toward 0, -53.6 (return, to the hall far door) | arrived, 37 drawn frames |
| 10573 | 4 | 0.016, -51.754 | W (+ Shift on the run steps) + arrow keys toward 0, -51.5 (return, into the hall) | arrived, 13 drawn frames |
| 10573 | 4 | 0.016, -51.754 | (note) return milestone: back in the hall | scorpion emerged true, defeated false, hits 0/4, tail raised true; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 10573 | 4 | 0.016, -51.754 | arrow keys, turn (toward the hall entrance) | yaw 3.164 rad |
| 10573-10589 | 4 | 0.016, -51.754 | screenshot `33-return-hall-from-far-door.png` | eye y -1.85, yaw 3.164, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 10589 | 4 | 0.016, -51.754 | W (+ Shift on the run steps) + arrow keys toward 0, -51.75 (return, hall aisle (to lane x 0)) | arrived, 0 drawn frames |
| 11115 | 4 | 0.008, -29.328 | W (+ Shift on the run steps) + arrow keys toward 0, -29 (return, hall aisle (lane x 0)) | arrived, 132 drawn frames |
| 11151 | 4 | 0.031, -28.288 | W (+ Shift on the run steps) + arrow keys toward 0, -27.5 (return, ramp) | arrived, 8 drawn frames |
| 11388 | 3 | -0.49, -18.735 | W (+ Shift on the run steps) + arrow keys toward -0.5, -18 (return, ramp) | arrived, 60 drawn frames |
| 11635 | 3 | -1.076, -8.752 | W (+ Shift on the run steps) + arrow keys toward -1.1, -8 (return, ramp) | arrived, 62 drawn frames |
| 11794 | 3 | -0.135, -2.725 | W (+ Shift on the run steps) + arrow keys toward 0, -2 (return, ramp) | arrived, 40 drawn frames |
| 11921 | 2 | -0.021, 2.019 | W (+ Shift on the run steps) + arrow keys toward 0, 2.8 (return, ramp) | arrived, 32 drawn frames |
| 11921 | 2 | -0.021, 2.019 | (note) return milestone: outside the tomb door | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 11921 | 2 | -0.021, 2.019 | arrow keys, turn (down the canyon) | yaw 3.164 rad |
| 11921-11933 | 2 | -0.021, 2.019 | screenshot `34-return-outside-tomb-door.png` | eye y 1.304, yaw 3.164, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 12117 | 2 | 0.023, 9.012 | W (+ Shift on the run steps) + arrow keys toward 0, 10 (return, canyon) | arrived, 48 drawn frames |
| 12419 | 2 | 0.037, 21.07 | W (+ Shift on the run steps) + arrow keys toward 0, 22 (return, canyon) | arrived, 76 drawn frames |
| 12627 | 2 | 3.976, 27.694 | W (+ Shift on the run steps) + arrow keys toward 4.5, 28.5 (return, canyon) | arrived, 52 drawn frames |
| 12861 | 1 | 9.427, 35.186 | W (+ Shift on the run steps) + arrow keys toward 10, 36 (return, canyon) | arrived, 61 drawn frames |
| 13179 | 1 | 17.361, 45.252 | W (+ Shift on the run steps) + arrow keys toward 18, 46 (return, canyon) | arrived, 82 drawn frames |
| 13458 | 1 | 23.769, 53.447 | W (+ Shift on the run steps) + arrow keys toward 24.5, 54 (return, canyon) | arrived, 72 drawn frames |
| 13458 | 1 | 23.769, 53.447 | (note) return milestone: back at the camp | scorpion emerged true, defeated false, hits 0/4, tail raised true; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| 13458-13477 | 1 | 23.769, 53.447 | screenshot `35-return-camp.png` | eye y 0.45, yaw 4.107, pitch -0.1; mirrors [true,true,true,true], beam true, far door 1 |
| 13477 | 1 | 23.769, 53.447 | (note) END OF PLANNED ROUTE: back at the camp | scorpion emerged true, defeated false, hits 0/4, tail raised false; torches lit 0; mask lifted false; escapeActive false; setBackCount 0 |
| | | | run summary | last stage "done"; 2742 walked frames; 3589 s of wall time; 13465 ticks; page errors 0; warnings 0 |

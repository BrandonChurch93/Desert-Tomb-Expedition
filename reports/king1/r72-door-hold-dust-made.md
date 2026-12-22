KING 1 (HALL OF PILLARS) REPORT 72, Mon Dec 21, 11:04 PM MT. Candidate: the door-hold cue's dust as a made card.

Branch `candidate/door-hold-dust-made-538mi @ 5b2ef910`, pushed. Sits on my stack `764c4b48` (494mn, ms, mu, mw) plus join `504fd4c0`, merges only.

Built: made card and baked map (`public/assets/shared/door_hold/`, by the Entry Ramp's script, unchanged), loader `src/world/pillars/doorHoldDust.ts`, row `pillars.door-hold-dust`, ASSETS section, 6 tests, page tool. The 28 code-made points stay as flagged fallback. No light touched.

Hook lines in `src/scenes/blockoutCore.ts` (+13, −1; Gallery Hall edits it too): one import; one field after `doorHoldDustSeeds`; the load call in `startPrefetchChain()`; `hide()` in `updateDoorHoldCue`; at its end `pts.visible = true` became `show(arr)` and `pts.visible = !this.doorHoldDustMade`.

MEASURED:
- Built page, live play, rough, emulated Quest 3, hall's far door holding (`bridge.glb` refused), 11 checks of 11. Files served: made grains drawn 1, flagged and drawn 0; points drawn 0; units pillars and world flagged and drawn 0; 2 askings. Section arrives: neither drawn.
- Dust files refused: points flagged and drawn 1, asked again; served: made grains took over 30.4 s later, then nothing more asked.
- By-folder tests 245 files, 1,309 of 1,309; tsc 0; gate 14 PASS, 0 FAIL.

STATED: a grain was a square point, now a round soft card 0.055 m wide; no claim on look. The cue serves all five doors.

UNKNOWN: headset; preview and film detail; the other four doors on the page.

Note: `reports/king1/candidate-door-hold-dust.md` on the branch.

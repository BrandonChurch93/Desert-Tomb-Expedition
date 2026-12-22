# Trial merge: 494lv (desktop letting go stops short of a solid) with 494ly (the camp's cans are walk-over)

For the lead's answer of 3:23 PM MT, Dec 21, 2026, items 2 and 3. Branch `agent/camp-trial-494lv-494ly-538mk`:
`candidate/camp-cans-walk-over-538mk @ 4048fe50` (494ly, on Escape's 494lr @ 78c604fe) merged with
`candidate/desktop-drop-solid-538mi @ 2445567c` (494lv); the merge was clean. A trial, not a candidate: it is not the
merge of record. One new file, `src/world/camp/campCornersAndDrop.test.ts` (7 tests). Builder:
`/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.

Desktop keys are the production listeners of `bindDesktopControls` (W, S, A, D, Shift, E, Q, the mouse) wired as
`src/main.ts` and the engine wire them, on the live step, in node; not a page. The headset software session is the
emulator (iwer 2.9.2, Quest 3 profile, rough tier) through `tools/lib/emulator.mjs`; not a headset.

Gates (MEASURED, on the trial merge): `npx tsc --noEmit -p .` exit 0; the test file 7 tests, exit 0;
`npx vitest run src` 228 files, 1170 tests, exit 0, 220 s.

## Item 2: the two corners stay solid; a walker held there backs out and goes round (MEASURED)

| corner | held at | desktop keys | headset software session |
|---|---|---|---|
| crate stack with the tent, from [20.5, 53.9] | [19.595, 51.626], against the tent and the crate stack | S 60 frames at a walk: back 1.303 m to [20.049, 52.848], touching nothing; round by [21.0, 51.9]: 138 frames, 0 without a move, 0.285 m from [19.0, 50.0] | stick forward 60 ticks: 0.010 m; stick back 60 ticks: 1.300 m to [20.050, 52.853]; round by [21.0, 51.9]: 25 + 96 ticks, arrived, 0.275 m |
| map table with the closed crate, from [25.5, 53.0] | [24.895, 52.991], against the map table and the closed crate at the right edge | S 60 frames: back 1.300 m to [26.055, 53.580], touching nothing; round by [24.303, 53.293], [22.6, 53.2]: 186 frames, 0 without a move, 0.279 m | stick forward: 0.003 m; stick back: 1.300 m to [26.057, 53.581]; round by the same points: 35 + 39 + 112 ticks, arrived, 0.289 m |

## Item 2: the old stop [20.870, -1.200, 51.906], re-tested with 494ly (MEASURED)

- Placed there, looking at [19.0, 50.0], 60 ticks at a walk, desktop keys and the emulator's stick alike: forward
  0.273 m, back 1.300 m, left 1.291 m, right 1.300 m. Before 494ly (2:23 PM record) forward was 0.000 m and right 0.281 m.
- Not held: he moves in every frame (least 4.0 mm in a frame going forward). Running straight to [19.0, 50.0] he
  arrives: 94 frames on desktop keys, 86 ticks in the emulator.
- From the tool crate ([22.9, 54.0], [23.5, 54.5]) straight: arrives, 162 and 176 frames on desktop keys, 154 and
  169 ticks in the emulator, 0 frames without a move.

## Item 3: pick up, drop with Q, pick up again beside the cans (MEASURED, desktop keys)

- Walked: from the entry to beside the tool crate, E: "Picked up torch". To a stand 0.797 m from the cans' middle,
  looking at it. Q: "Dropped torch"; it lies at [21.017, -1.120, 51.592], 0.750 m ahead, in no solid that stops a
  walker. E: "Picked up torch", in the hand again.
- Placed round the cans, 8 ways, at 0.75 m and at 0.45 m, the torch, the pry bar and the disc: 36 lettings go (12
  stands left out, his body would be in the crate stack). Taken again by E: 36 of 36. Lying in a solid that stops
  a walker: 0. Stopped short of 0.75 m by a solid ahead (the crate stack): 3.

## What went worse, plainly

- With the cans walk-over, the Q drop no longer stops short of them. The thing lies over the cans' collider in 27
  of the 36, and inside the box round both drawn cans in 30 of the 36 and in the walked run. By a ray test on the
  model's own triangles, none of the 8 distinct landing points is inside a can's metal (they fall between or beside
  the two cans); 222 of 576 sample points of that box at the thing's height are, so other stands can put it inside
  a can. How it looks: UNKNOWN, no picture taken. E takes it again wherever it lies (reach 3.2 m, no line of sight).
- At the old stop a walker going forward at a walk is slowed, not stopped: he slides along the crate stack's east
  end at about a fifth of his pace for 69 frames (1.15 s) with the look left alone, then walks on.
- The headset's own letting go (a hand opening) is another path than Q and was not part of this trial.
- A real Quest 3: UNKNOWN.

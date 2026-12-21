# Candidate: a thing let go never rests inside the camp's two cans (Ruling 538mq)

Branch `candidate/drop-clear-of-cans-538mq` (working branch `agent/drop-clear-of-cans-538mq`), cut from
`agent/camp-trial-494lv-494ly-538mk @ 77880acb800c8b7b9190cc931ab51baf733cd3ae`: the trial merge `d2c49295` of
494ly (`candidate/camp-cans-walk-over-538mk @ 4048fe50b9cb24f5f90b2e4f2ff33c34cae92c0d`) with 494lv
(`candidate/desktop-drop-solid-538mi @ 2445567c85fe82ea74929eb1a9c9c4334b835340`), plus the trial's own test and
note. As Ruling 538mq (lead, shortly after 4:05 PM MT, Dec 21, 2026) orders: "a small candidate on 494lv + 494ly".
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## The defect

MEASURED on the trial merge (reported 3:43 PM): with the cans walk-over (494ly) the Q drop no longer saw them. Of 36
lettings go round the cans, 30 came to rest inside the upright box round the drawn cans.

## What this candidate changes (one file of code, `src/walk/live-step.ts`, +51 -4)

The rule: for a thing let go, the cans as they are drawn are solid again. Their volume is the layout's own box
(0.6 m by 0.3 m, middle [20.984, 51.558]) turned the way the model is drawn (35 degrees). The walker is not touched:
he walks over as in 494lv + 494ly; no line of `src/scenes/colliders.ts` changes.

Inside my `if (!by) { ... }` block of `dropHeldLive` (the Q key):

- 680-681: two lines of comment.
- 683-684: `const cans = drawnWalkOverCans(colliders); let onCans = false;`
- 688-690 (was one line): the sweep's point is also tried against the cans' drawn box; the thing stops 0.1 m short
  of it, as it does of any solid. A walker who stands on the cans himself is not stopped by them.
- 694: `if (!inCans) onCans = false;`
- 696-697 (were two lines): the resting place goes through `restClearOfCans(...)`.

Outside that block (each line listed, as the standing rule asks):

- 618-655, new, above `dropHeldLive`: three helpers of my own. `drawnWalkOverCans(colliders)` picks the camp's
  walk-over cans out of the collider list (area 1, prop, category floor, name "Metal cans (2)") as a box turned as
  drawn; `CANS_CLEAR_M = 0.06`; `restClearOfCans(x, z, y, n, colliders)` gives the place itself when it is 0.06 m or
  more from that box, else the nearest ground beside the box, or, where a solid stands there (the crate stack), the
  nearest free point of a ring 0.45 m round the cans' middle.
- 729-731 (was one line), the last `else` of the hand branch, the headset's hand-open release. The ruling says "The
  same rule holds for the headset hand-open release"; that release is not in the `!by` block, so these three lines
  are a hook outside my block:
  `// Ruling 538mq: ...`
  `const [restX, restZ] = restClearOfCans(at[0], at[2], floorHeightAt(at[0], at[2]), n, colliders);`
  `dropTool(s.tools, held, [restX, floorHeightAt(restX, restZ) + 0.08, restZ]);`
  The holder, the riding place, the shaft and the out-of-reach branches above it are untouched.

Where the list holds no such cans, both paths read exactly as before.

## Tests

- `src/world/camp/campCornersAndDrop.test.ts` (the trial's test, now 11 tests; +190 -5): the walked drop and the
  36-drop table now also assert the ruling; four new tests under "Ruling 538mq".
- `src/walk/desktop-drop-solid.test.ts` (494lv's own test, 8 tests; +31 -5): the camp-wide sweep counts the cans as
  drawn as a solid on the line.

## Proof (all MEASURED, node, the live step and the production key listeners, unless said)

1. The 36-drop table again (8 ways, at 0.75 m and 0.45 m, each thing of the crate; 12 stands left out, his body would
   be in the crate stack): taken again by E 36 of 36; resting inside can metal 0 (ray test, 2328 triangles of the
   shipped model); within the cans' drawn volume 0; in a solid that stops a walker 0.
2. The ray test over the whole box (0.02 m apart, every 0.04 m of height): 5520 points, 1605 inside can metal; of
   those, outside the volume the letting go now treats as solid: 0. So a thing that rests 0.06 m outside that volume
   rests in no metal.
3. Q from every stand within 1.3 m of the cans (0.1 m apart, 24 looks each): 405 stands (8 of them on the cans
   themselves), 9720 lettings go; resting inside can metal 0; within the drawn volume 0; in a solid 0; taken again by
   E 9720 of 9720.
4. The hand-open release in node (`dropHeldLive` with a hand, the session's own call): 3784 openings over the box and
   0.2 m round it (0.02 m apart; the hand 0.6 m over the sand and lowered to 0.2 m over it). 406 had the hand in the
   crate stack at its own height (out of reach, the old rule, unchanged). Of the other 3378: resting inside can
   metal 0; within the drawn volume 0; in a solid 0; taken again by a hand 3378 of 3378.
5. Away from the cans nothing changes: a hand opened over open sand lets the thing fall straight down; Q puts it
   0.75 m ahead.
6. The hand-open release in the Quest 3 software session (emulator iwer 2.9.2, profile metaQuest3, rough tier, the
   page's own session path; `out/work/restart_dec21/trial/xr-mq-hand-release.mjs`, record
   `xr-mq-hand-release-record.txt`, 9078 bytes, sha256 7c119eb5...; local evidence, not on this branch): 30 of 30
   checks, 484 ticks. The pry bar taken from the tool crate by a closed hand, walked by the stick to 0.6 m from the
   cans, and the hand opened: over the cans' middle, over each can, lowered into the cans at their middle, lowered
   into one can's metal (the hand itself in metal by the ray test), at the box's long edge, by a tracked hand's pinch
   over the middle, and standing on the cans. Every time: "drop", the thing on the ground 0.060 m outside the cans'
   drawn box, inside can metal false, and the same hand takes it again. The control over open sand 0.288 m from the
   box: straight down, 0.000 m aside. He still walks onto the cans by the stick (0.119 m inside their box, feet at
   y -1.200). The emulator is not a headset.

## Gates

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src`: 228 files, 1174 tests, exit 0, 230 s (the trial was 228 files, 1170 tests).
- The three files of this candidate alone and `src/walk/session-input.test.ts`, `src/world/camp/campCansWalkOver.test.ts`: in that run, all green.

MEASURED on this tree; logs are local evidence under `out/work/restart_dec21/trial/` (not on this branch).

## What went worse, plainly

- Lines outside my block: the three lines of the hand branch (729-731) and the helpers above the function (618-655).
  The hand-open rule cannot be made inside the `!by` block.
- The upright box round the drawn cans still holds resting places: 12 of the 36 lie in its corners. Those corners
  are outside the drawn volume and hold no metal (proof 2). If the upright box itself is meant to stay empty, that is
  a wider margin, one number.
- All 36 of the table now stop short of 0.75 m (the pry bar's rows: 0.040 m to 0.490 m ahead). Let go toward the cans
  from close by, the thing lands near his feet.
- A thing can come to rest off the line of his look or aside of the open hand: it is set down beside the cans at
  once, with no slide. Q: 10 of 9720 lay farther than 0.75 m from him (farthest 0.780 m). Hand: 1336 of 3378 came to
  rest aside of the hand (farthest 0.298 m).
- The Q sweep steps 0.01 m: a line that clips a corner of the box by less than that passes and gives the full 0.75 m
  (1 of 1712 in the camp-wide sweep). The resting place is clear of the box either way.
- MEASURED and not changed here: the walk's own collider box for the cans is turned the other way than the cans are
  drawn (844 of the 1605 metal points lie outside it). The walker passes over it anyway since 494ly. It is in
  `src/scenes/colliders.ts`, shared; told to the lead.
- Two hand openings (of 3378) rest the thing outside the crate stack and nearer its face than 1 mm. That is the
  hand's old rule; no can is in it.
- First emulator run: 26 of 27. The one miss was my script's own control point, which lay at his belt, so the thing
  rode on him (the old holster rule). Point moved, run again: 30 of 30.
- A headset: UNKNOWN. The scripted performer's own drop (`src/walk/simulation.ts`) is not touched.

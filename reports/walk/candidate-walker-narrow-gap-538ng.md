# Candidate: the walker neither enters nor sticks in a gap narrower than himself (Ruling 538ng)

Branch `candidate/walker-narrow-gap-538ng` (working branch `agent/walker-narrow-gap-538ng`), cut from
`join/candidate-494ld @ 1e695e917e86d85bbddc3fd2e035877e8da151af`, the newest join by commit date at 6:41 PM MST,
Dec 21, 2026 (2026-12-22T01:22:29Z; MEASURED by the GitHub API). As Ruling 538ng (lead, 6:21 PM) orders: "fix the
squeeze as its own candidate in the shared walker (resolveHorizontalCollision), cut from the newest join the Joiner
has passed: failing-first test at the 0.302 m gap; the walker must neither enter nor stick in a gap narrower than
itself; re-run every keys-only play-through that exists (camp and burial at least), because the walker is shared."
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## The defect

MEASURED on `candidate/cans-turned-538my @ a2ba6372` (494nb): the camp's crate stack and the two cans, as they are
drawn, stand 0.302 m apart. His body is 0.400 m wide. W + Shift from [20.984, 50.558] with the mouse on
[20.450, 52.000] went through the gap in 47 frames; his middle came 0.102 m from the stack's box, so his body was
0.098 m inside the drawn crates. The cause: `resolveHorizontalCollision` made one pass over the solids and pushed him
out of one at a time; the push out of the later solid put him back into the earlier one, and that was not looked at
again.

## What this candidate changes

Two files of code, one new test file. `git diff --numstat 1e695e91 7da65944`: `src/scenes/colliders.ts` +68 -12,
`src/walk/live-step.ts` +1 -1, `src/scenes/narrow-gap.test.ts` +381 (new).

`src/scenes/colliders.ts` (shared):

- 379-450, `pushOutOnce(...)`: the old loop of `resolveHorizontalCollision`, moved into a function of its own, line
  for line. Three things are new in it: the parameter `least` (390) and line 422, which on a later pass lets a reach
  of a thousandth of a millimetre or less be (on the first pass `least` is 0 and the line does nothing); `pushed`
  (395, 446, 449), the longest push of the pass; the name goes out through `hit(c)` instead of straight into the list.
- 452-460: three numbers. `WALKER_SETTLED_M = 1e-6`, `WALKER_IN_SOLID_M = 1e-4`, `WALKER_PASSES = 16`. None has a key
  in `config/showcase.json`: the builder's numbers.
- 462-506, `resolveHorizontalCollision(x, y, z, bodyRadius, bodyHeight, colliders, from?)`: a seventh, optional
  parameter `from?: { x: number; z: number }`.
  - Without `from` it is one pass, as it always was. The two callers that do not pass it are untouched and get the
    same answer to the last bit: the hand-in-a-solid test (`src/walk/live-step.ts:983`) and the loose map
    (`src/world/camp/campMap.ts:266`).
  - With `from` it is a walker's step. The pass is taken again while it still pushes, up to 16 passes. If the passes
    settle, he stands where they put him. If they do not (a neck whose two sides push him to and fro) and his body is
    in a solid there, he stays at `from`, where his body was in none. If his body was already in a solid at `from`
    (he was put there, or a solid moved onto him), he is not held: he gets the passes' place, so that he can always
    walk out.
  - `collidedWith` holds each solid once, in the order first met; where the first pass settles it is the old list.

`src/walk/live-step.ts` (shared), one hook line outside my own files:

- 188, in `moveTo`: `resolveHorizontalCollision(x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders, { x: w.x, z: w.z })`
  (was the same call without the last argument). Every walk through the live step goes through this line: the
  desktop keys and the headset's stick alike.

Where the first pass leaves his body in no solid, his place is the first pass's own, to the last bit (measured
below). Nothing in `world/layout.json`, `config/*` or `kit/*` is touched.

## Tests

`src/scenes/narrow-gap.test.ts`, new, 8 tests. All of it is driven through the production listeners of
`bindDesktopControls` (W, A, S, D, Shift, the mouse) and `stepLiveTicks`, in node. The stack and the cans are built
in the test from the layout's own rows, turned as drawn and both solid (as 494nb makes them), so the test stands on
any tree.

Failing first (MEASURED): the same test file on `join/candidate-494ld @ 1e695e91` without the fix: 5 failed, 3
passed, exit 1. "from the south, W + Shift ...: THROUGH the gap, 47 frames; his middle no nearer the stack's box than
0.102 m ...; his body's deepest reach into a box 0.098 m". An earlier wording of the test on
`join/candidate-494lb @ c7079b60` failed the same way, 5 of 8, exit 1.

## Proof (all MEASURED on this candidate, node, the production key listeners and the live step)

1. The gap is 0.302 m in plan; his body 0.400 m.
2. He does not enter it. From the south ([20.984, 50.558], mouse on [20.450, 52.000]) and from the north (the
   reverse), at a run and at a walk, 400 frames each: not through; held at [21.019, 51.106] (south) and
   [20.453, 51.622] (north); his middle no nearer the stack's box than 0.200 m and no nearer the cans' box than
   0.200 m; his body's deepest reach into a box 0.000 m.
3. He does not stick in it. From where he was held: S for 60 frames takes him back 1.300 m (both sides); A and D for
   60 frames move him 1.154 m and 1.197 m (south), 0.620 m and 1.169 m (north); the way round the cans by keys reaches
   the far side in 65 frames (south) and 76 frames (north), none of them without a move.
4. Any narrow gap. Two posts 1.0 m by 0.6 m on open sand, gaps of 0.10, 0.20, 0.302, 0.35, 0.38 and 0.39 m, the
   posts square, turned 20 degrees (both ways of turning) and turned -35 degrees as drawn, five starts, run and walk:
   240 walks; through the gap 0; his body's deepest reach into a post 0.000 m; in 12 he slid round a post's far side
   to the point; in the other 228 he was held and S backed him out each time.
5. A gap he fits. Gaps of 0.45, 0.50, 0.60 and 0.80 m: 48 walks, through the gap 48, deepest reach 0.000 m.
6. Put inside a gap (0.200, 0.302, 0.390 m; his middle in the gap's middle, his body in both posts) he is not
   trapped: W along it brings him out and to the point in 48, 50 and 55 frames.
7. Corners. A square corner and a corner of 50 degrees between two long walls: W + Shift into the point holds him
   with his body in neither wall (0.000 m; without the fix 0.033 m in the 50-degree corner); S takes him back
   1.300 m; along a wall with the mouse on a point behind it he slides 1.890 m in 60 frames, as without the fix.
8. The rest of the tomb. Every area's bounds, places 0.1 m apart: 181981 places; his body can stand at 119338; from
   each, a step eight ways at a walk (0.022 m) and at a run (0.043 m): 1909408 steps. The new code gives the same
   place as the old one pass, to the last bit, after 1909407, and the same solids named after all of those. It
   differs after 1 step, at the gallery's end wall beside the giant scorpion's box, where the old pass left his body
   0.009 m in a solid. The new code leaves his body in a solid after 0 steps.

## Play-throughs by keys alone (MEASURED)

- Camp, `src/world/camp/campPlayThrough.test.ts`, on the trial stack `agent/walker-trial-all-538ng @ 4e21d30b`
  (the camp stack `agent/camp-trial-all-538ne @ 0c11c23c` merged with this candidate, which brings join 494ld with
  it): 8 of 8, exit 0.
- Burial Chamber, `src/world/burial/burialPlayThrough.test.ts` of `evidence/burial-playthrough-538nd @ 03e50382`:
  - on its own base (join 494mc) without the fix: 8 of 8, exit 0;
  - on its own base with this fix picked on top (`agent/burial-own-base-fix-538ng`): 8 of 8, exit 0;
  - on join 494ld without the fix: 7 of 8 fail, exit 1; on join 494ld with the fix: the same 7 fail, at the same
    places ("to [0, -18], held at [0.000, -0.639, -5.113]", on the entry ramp). That play-through no longer runs on
    the newest join, with or without this candidate. The cause lies in what was joined after 494mc; UNKNOWN which
    candidate. It is the Burial builder's file.
- No other keys-only play-through file was found in `src` on 494ld or under `refs/heads/evidence/*`. The key-driven
  and hand-play tests already joined (`src/walk/hand-play-areas456.test.ts`, `src/walk/live-ramp.test.ts` among
  them) run in the gate's suite below.

## Gates (MEASURED)

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src` on this candidate's tree: 241 files, 1288 tests, all passed, exit 0, 233.23 s.
- `npx vitest run src/scenes/narrow-gap.test.ts`: 8 of 8, exit 0.
- Trial stack `agent/walker-trial-all-538ng @ 4e21d30b`, `npx vitest run src`: 248 files, 1350 tests; 1347 passed, 3
  failed, exit 1, 249.85 s. The three: `src/walk/live-ramp.test.ts` (1) and `src/walk/live-states.test.ts` (2). The
  same three fail on the same stack without this fix (a local trial merge, `b30c2969`). See "what went worse".

## Other necks in the layout (MEASURED on the trial stack, by code from the collider list; a trial, not in the tree)

233 solids stop a walker. 118 pairs of them stand between 0.005 m and 0.400 m apart within his height: 0.005 m to
0.360 m, half of them 0.150 m or less. Nearly all are a thing standing close to a wall (a torch on its pillar, a
plinth by the gallery wall, a column by an oil trough, a jar by a chest). Among them: loose rocks at the canyon mouth
0.040 m and 0.080 m apart; the tent and the crates beside it 0.082 m and 0.083 m; the brazier and the ramp's wall
0.150 m; the lamp on the map table and the crate at the right edge 0.317 m; the stack and the cans 0.302 m. Whether
he used to slip into any of the others in play is UNKNOWN; the walks above were made at the stack and the cans and
between posts, not at each of the 118.

## What went worse, plainly

- The fix is in the walker's own step only. The hand-in-a-solid test and the loose map's place keep the single pass.
  I chose that so that no other caller's answer moves; nobody ruled on it.
- In a neck he now stops dead: he does not creep along one side. At the mouth of the stack-and-cans gap W alone
  leaves him standing; A, D or S move him.
- The headset was not run for this candidate. The same line serves the headset's stick. How it is in a headset:
  UNKNOWN.
- The Burial play-through does not run on join 494ld, with or without this candidate (above).
- The trial merge of the camp stack with join 494ld had one conflict, in `src/walk/live-step.ts` after
  `afterEachLiveTick?.()`: `candidate/walk-state-ids-538mh @ 12e13df3` puts `followLiveStates(sim)` there and the
  join has the gallery's state lines, the scorpion's strike and its solid there. I kept both, the join's lines first.
  So kept, three tests fail (above), with and without this fix. This candidate does not touch those lines. It is the
  Joiner's to settle when 538mh is joined.
- The first run of the new test showed my own slip: a second pass moved his place by the last bit of the sum beside
  a single wall (1250 of 1909408 steps). Line 422 is the cure; the count is now 1, and that one is a true neck.
- The grid is 0.1 m and one step deep. It did not itself find the stack-and-cans mouth on the trial stack (it found
  the tent-and-stack slot). The walks in proofs 2 to 4 are what show the gap shut.

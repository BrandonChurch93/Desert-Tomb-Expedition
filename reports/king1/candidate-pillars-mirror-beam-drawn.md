# Candidate: the mirror turn and the beam of the Hall of Pillars, checked by code and put right

Branch `candidate/pillars-mirror-beam-drawn-494kc`. King 1's builder, Dec 21, 2026, Mountain Time.
Lead's order after 12:40 PM, item 7: "Check the drawn mirror turn and beam by code, not with marked pictures."
No picture was opened or marked. Every number here is read from the built unit's own meshes.

## What it stacks on

Treasury `696ee4d3`, mirrors `c707be7e`, small scorpions `6d842fa1`, gutter run `a65d4dca`, key message proof
`9f7bf10f`, fire race `5af2f3b0`, then this. All on `join/candidate-494kj @ 8887e721`.

## What the check found (MEASURED on the fire race head, before any change)

The page draws every mirror at 0 degrees until its press, then at 45 degrees (`src/scenes/blockoutCore.ts`,
`setMirrorAngle(i, aligned ? PI / 4 : 0)`), the same for all four. The drawn beam runs roof hole, mirror 1,
mirror 2, mirror 3, mirror 4, seal. For the plate to throw that beam on it has to face half way between the light
coming in and the light going out:

| Mirror | Drawn when turned | Needed for the drawn beam | Plate off the true bounce |
|---|---|---|---|
| 1 near right | 45.0 deg | -153.9 deg | 28.7 deg |
| 2 left | 45.0 deg | 65.0 deg | 20.0 deg |
| 3 far right | 45.0 deg | -132.1 deg | 2.9 deg |
| 4 small far | 45.0 deg | -82.5 deg | 54.0 deg |

(The plate is taken either way round, whichever is nearer.) And the beam was all or nothing: no leg was drawn
until the fourth mirror was turned, then all four at once. The walk state table, line 141, has "Sun beam jumps
mirror to mirror onto seal".

The turn itself is one frame: the plate is at 0 on one frame and at its turned angle on the next. MEASURED.
No turning time is drawn. Not changed here.

## What is built

- `src/world/pillars/spec.ts`: `PILLARS_MIRROR_BEAM` (the beam's points, moved out of `geometry.ts` unchanged),
  `pillarsMirrorAlignedYaw(index)` (the half-way angle, worked out from those points) and
  `pillarsBeamLegs(mirrorsAligned)` (leg k is lit when mirrors 0 to k are all turned).
- `src/world/pillars/index.ts`: `setBeamLegs(legs)` and `getBeamLegsDrawn()`. The beam mesh is its four legs one
  after another; the unit draws the first `legs` of them. A unit never told the legs draws all four or none
  with `setBeamActive`, as before. No light is shown or hidden.
- Each turned mirror is now drawn at its own half-way angle. Level with the floor that is exact. What is left
  is the up-and-down tilt a stand does not have: 21.9, 0.1, 0.1 and 15.3 degrees.

## Hook lines in shared files (Ruling 538ma: mine, minimal, listed)

`src/scenes/blockoutCore.ts`:
- line 75, import: `pillarsBeamLegs, pillarsMirrorAlignedYaw` added to the existing spec import.
- line 2737, new: `this.pillarsUnit.setBeamLegs(pillarsBeamLegs(m.mirrorsAligned));`
- line 2741, changed: `Math.PI * 0.25` to `pillarsMirrorAlignedYaw(i)`.

## What the tests show (MEASURED, live presses at each mirror's stand, the page's own calls given to the unit)

6 new tests in `src/walk/hand-play-areas456.test.ts` (42 of 42 in the file):

1. Turned in the order of the light: after press k the drawn plates of mirrors 1 to k face -153.9, 65.0, -132.1,
   -82.5 degrees, the rest 0; the beam mesh draws 1, 2, 3, 4 legs; the seal glows only after the fourth.
2. Turned in the order 4, 2, 1, 3: legs drawn 0, 0, 2, 4. The beam waits at the first mirror not yet turned.
3. The drawn door leaves: 1.4 m / 180 at the press tick, 0.7 m at 1.5 s, 1.4 m each at 3.05 s; the seal's glow is
   above 1 at the press and 0 by 1.5 s; the beam still draws 4 legs.
4. Escape night: no leg drawn.
5. The beam's point on each mirror is on that mirror's stand line (under 1 mm); its end is at the seal's centre across and up (under 1 mm), 0.04 m in front of it.

- By folder, two workers: `src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core
  src/perform src/world/mechanisms`: 59 files, 395 of 395.
- `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.

## Not checked

- The turn and the beam in a browser or a headset: UNKNOWN. The three `blockoutCore.ts` lines are type-checked,
  not run in a test.
- How the mirrors look at their new angles: UNKNOWN. No look work was done and no picture was compared.
- Sounds: left for the sound pass.

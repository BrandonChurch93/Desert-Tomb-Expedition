# Candidate: the camp's cans are walk-over; the pocket at the crate stack is gone (Ruling 538mk)

Branch `candidate/camp-cans-walk-over-538mk` (working branch `agent/camp-cans-walk-over-538mk`), cut on top of
Escape's `candidate/escape-gallery-sand-cone-walkover-494kn @ 78c604fe8df62226f4e88334c42185187cf77b55` (494lr,
STATED by Escape's builder to be that exact commit), which is `join/candidate-494kn @ 0493e925` plus one commit.
Cut there because both changes sit on the same lines of `src/scenes/colliders.ts`; Escape's builder was told before
the edit and answered "go ahead". Builder: `/root/king6_mpfb_figure_builder`.
Every figure is marked MEASURED, STATED or UNKNOWN. State of the unit: staging in code.

## The defect

MEASURED (emulator, iwer 2.9.2, Quest 3 profile, rough tier; reported 2:23 PM): a straight walk from beside the tool
crate ([22.9, 54.0] or [23.5, 54.5]) toward [19.0, 50.0] was held at [20.870, -1.200, 51.906], the inside corner
between "Metal cans (2)" and the east end of "Closed crates, stack of 3 right of the tent". Held, not stuck.

## What this candidate changes (one file of code, `src/scenes/colliders.ts`, +4 -1)

The lead's choice of two; I took the cans walk-over, as Escape's 494lr made the gallery's sand cone. A filler solid
would close the corner but leave the straight walker held on the cans' own end (500 starts of the sweep were).

- Lines 87-88, new: a comment and `const CAMP_WALK_OVER_CANS = 'Metal cans (2)';`
- Line 98, new: `const walkOverCans = area.id === '1' && s.kind === 'prop' && s.name === CAMP_WALK_OVER_CANS;`
- Line 105, changed: `category: walkOverSandCone || walkOverCans ? 'floor' : classifySolid(s.kind),`
  (was `walkOverSandCone ? 'floor' : classifySolid(s.kind)`).

No line of `world/layout.json`, no drawn thing, no other file of code. The cans are drawn as before; a walker now
passes over the place where they stand (they are 0.35 m high).

## Proof

`src/world/camp/campCansWalkOver.test.ts` (6 tests, MEASURED, node, the live step against the layout's solids):

- The layout's cans and crate stack are where the stop was measured; only the cans' collider changes (floor); every
  other prop of the camp is an obstacle as before.
- The emulator harness's straight walk written out on the live step: from [22.9, 54.0] arrives at [19.219, 50.144]
  after 154 ticks; from [23.5, 54.5] arrives at [19.241, 50.156] after 169 ticks.
- Desktop keys through the production listeners of `bindDesktopControls` (W and Shift held, the mouse turning the
  look as `src/main.ts` does): with the mouse kept on the waypoint he arrives in 162 and 176 frames (0.300 and
  0.287 m short); with the mouse left alone after the first aim he is never held (0 frames without a move) and
  passes the waypoint at 0.366 and 0.334 m. In all four runs: 0 frames with a step back (a move against his look),
  45 to 54 frames with his body over the cans' collider, eye y 0.450 to 0.450.
- Crossing the cans (the lead's follow-up of 2:51 PM), the straight walk read tick by tick, from [22.9, 54.0],
  [23.5, 54.5] and the old stop [20.870, 51.906]: 0 ticks with a step back, 0 ticks ending farther from the
  waypoint; his body is over the cans' collider for 45, 47 and 45 ticks, his own point for 15, 16 and 15; feet y
  -1.200 throughout; eye y 0.450 throughout, change 0.000 m; the eye's least distance from the cans as drawn 1.267 m.
- The 3,111-start sweep (0.1 m apart, x 20 to 26, z 51 to 56, each walked straight to [19.0, 50.0]):

  | | before (494kn + G6, 2:17 PM) | after |
  |---|---|---|
  | arrived | 788 | 2103 |
  | held, all places | 2323 | 1008 |
  | held at the judge's stop [20.87, 51.91] | 814 | 0 |
  | held on the cans' end [21.45 to 21.47, 51.73 to 51.77] | 500 | 0 |
  | held at [19.60, 51.63] | 892 | 891 |
  | held at [24.90, 52.99] | 117 | 117 |

  The two places left are not the cans. [19.60, 51.63] is the corner between the crate stack's long north face and
  the tent: starts north of the stack, whose straight line to the waypoint goes through the stack. [24.90, 52.99]
  is the corner between the map table and "Closed crate at the right edge". Neither was in the ruling; neither can
  be made walk-over without walking through a crate, a tent or a table. Not changed.

## The headset software session (MEASURED; emulator, iwer 2.9.2, Quest 3 profile, rough tier; not a headset)

Through the kit's `tools/lib/emulator.mjs`, on `dist/` built from this tree, the left stick held forward with run:

- From [22.9, 54.0] straight toward [19.0, 50.0]: arrived at [19.219, -1.200, 50.144] after 154 ticks, 0.262 m
  short. From [23.5, 54.5]: arrived at [19.241, -1.200, 50.156] after 169 ticks, 0.287 m short. The harness's own
  `walkTo` gives the same ticks and places. The same ticks and places as the node test.
- From the entry [25.556, 55.011]: 59 ticks to [23.167, 54.101] beside the tool crate, then 156 ticks straight to
  [19.220, 50.140]. A walker placed at the old stop [20.870, 51.906]: 86 ticks straight to [19.226, 50.147].
- Read at every tick (one tick to a frame), head at 1.6 m, both walks: 0 ticks with a step back, 0 ticks ending
  farther from the waypoint; his feet come within 0.023 m of the cans' middle; feet y -1.200 throughout; eye y
  0.400 throughout, change 0.000 m, over the cans too. The floor's height is a rule of the place (`floorHeightAt`),
  not of the colliders, so a floor collider lifts nothing.
- The view and the drawn cans. The cans as drawn, from the shipped model's own box
  (`public/assets/camp/camp_metal_cans.glb`, read by code): x 20.751 to 21.224, y -1.203 to -0.817, z 51.323 to
  51.783. The walk's camera has its near plane at 0.05 m (`src/core/engine.ts`). The eye's least distance from that
  box over both walks: 1.217 m (desktop, eye 1.65 m: 1.267 m). The view does not pass through a drawn can.
  Stood on the cans' middle with the head lowered: head at 1.0 m, 0.617 m away; at 0.6 m, 0.217 m; at 0.4 m,
  0.017 m, which is inside the near plane: there the view cuts into the cans. So a wearer whose head is lower than
  about 0.43 m above his floor while over the cans would see into them. A real wearer: UNKNOWN.

Records: `out/work/restart_dec21/xr-stop/xr-cans-walk-over-record.txt` (1211 bytes, sha256
a34c602fd9c74c0b05da27bf28a74886f095001d0e96e1943bf3ade06022ef1b), `xr-cans-eye-record.txt` (2223 bytes, sha256
30f54e4776b1ef06537b43dfb48a8ba24d3c24491615c8aaedf2e58d7831f2b5). Not on this branch (no caches on code branches).

## Pixels (MEASURED)

`node tools/still.mjs --view camp.test|camp.fit --tier film --size 1360x765`, before (the base 78c604fe, code
83ae9a88c8b56dab...) and after (this change, code db3cbe828be54327...), compared pixel by pixel by code, unmarked:

| view | pixels | different | pixels sha256, before and after |
|---|---|---|---|
| camp.test | 1,040,400 | 0 | 471c7793fc8ead73c0f2be2cd0e63c23fd84214d563d61ec13b068ca2c54eff1 |
| camp.fit | 1,040,400 | 0 | 94869d069580e49cef47199ea1108a127629a0aebbdf85976e621dc7a5ddb78b |

Stills at `out/work/stills/cans_{before,after}_camp_{test,fit}.png` (1237081 and 1274631 bytes; the before and
after files are the same bytes). Taken before the test file's last additions; no test file is drawn.

Gates (MEASURED, on this branch):

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src/world/camp/campCansWalkOver.test.ts`: 6 tests, exit 0.
- `npx vitest run src`: 226 files, 1155 tests, exit 0, 227 s.

## What went worse, plainly

- The sweep still has 1008 starts held, at two other corners (above). A straight walker is held wherever a solid's
  face stands square across his line; that is the solids doing their work, and a person walks round. If the lead
  wants those two looked at, that is a new order.
- The cans are now walked through, not round: the walker's place passes over two drawn cans (0.023 m from their
  middle on the straight walk) with no rise of the eye. The view stays 1.2 m above them standing; a wearer with his
  head under about 0.43 m there would see into them. How it reads on a real Quest 3 is UNKNOWN.
- `src/hands/wallClearance.ts` and the hidden collider helpers of the blockout read only walls and obstacles, so
  the cans drop out of both (by CODE; not measured): a held thing is no longer kept clear of the cans.
- The desktop drop of G7 (494lv, not in this branch) would no longer stop short of the cans. Not tried merged: UNKNOWN.
- A real Quest 3: UNKNOWN. The emulator is not a headset.

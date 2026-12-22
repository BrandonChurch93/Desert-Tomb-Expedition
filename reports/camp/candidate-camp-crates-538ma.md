# Candidate: the closed crates levered open with the pry bar (Dig Camp, area 1, ruling 538ma)

Base: the map candidate `candidate/camp-map-538ma` @ `dd33ea153433ee10820f2f6be47d96c2d8c02e11`, which is one commit on `join/candidate-494kc` @ `d4721a3418de9c2eed93a629e05642ce03c01213`. This candidate is one commit on top of the map, because both touch the same press and the nearer of map and crate answers it.
Each claim is marked MEASURED (by me, on this base), STATED (by someone else) or UNKNOWN.

## What is asked

- `kit/02-SUBJECT.md` line 245: "Opens crates and chests, presses the trap stone, jams the ceiling gears, levers stone | The pry bar | A lid tips back."
- `src/walk/STATE-TABLE.md` line 40: "Closed camp crates (optional) | Lever closed crate lid with pry bar. | Crate lid opens. | `[OPEN POINT]` Contents not settled."
- Contents: empty crates with straw is the logged default (STATED by the lead, order of Dec 21).

## What was missing on the base

MEASURED: `campClosedCratesOpened` was in the state and never set by anything. No press reached the closed crates.

## What this candidate adds

- Five closed crates one by one (the layout gives a stack of three and two single ones). Three can be opened: the top crate of the stack, the crate left of the tent, the crate at the right edge. The two under the stack cannot: a crate stands on them.
- A press within 1.8 m in plan of a shut crate (a tracked hand within 0.35 m of its box), with the pry bar in a hand or on the belt: the lid is levered open and stays open; `campClosedCratesOpened` counts them. Without the pry bar: the press is answered `camp_crate_blocked` ("Missing: prybar") and nothing opens.
- Order in the press: tools in reach first, then the lamp, then the crate. Between the loose map and a crate the nearer one answers.
- The lid is the model's own: `camp_closed_crates.glb` is one mesh of plank pieces; each crate's three top slats (and the inner box's top, which shows between them) are taken out of the loaded mesh as a lid on a hinge at its far long edge. Shut, every triangle is where it was. Open, the lid is tipped back 100 degrees.
- Inside: the model's inner box shown from the inside without its top, and a straw bed. The straw is the one thing made in code (state: staging in code): 192 triangles per crate, two straw tones, no texture.
- Not needed to finish; no message is tied to it.

## Files

Inside `src/world/camp/`:

- `campCrates.ts` (new, 154 lines): the crates, reach and the rules of the press.
- `crateLids.ts` (new, 379 lines): cuts the lids from the loaded mesh, builds the straw, mounts them.
- `index.ts` (+40): `setCrateLids(open)` on the camp unit; mounts the lids when the crates' model has loaded.
- `campCrates.test.ts` (new, 366 lines, 6 tests); `campMap.test.ts` (+3: at the table's end the next press now opens the crate there).

## Hook lines outside the camp folder (ruling 538ma), every line added on top of the map candidate

`src/scenes/mechanisms.ts` (+4):

```
  /** The five closed camp crates one by one (`CAMP_CRATE_LIDS` order): true once its lid is levered open. */
  campCrateLidsOpen: boolean[];
    campCrateLidsOpen: [false, false, false, false, false],
    campCrateLidsOpen: [...m.campCrateLidsOpen],
```

`src/walk/live-step.ts` (+6, one of them blank):

```
import { campCrateContestDistance, pressCampCrate } from '../world/camp/campCrates';
      campCrateContestDistance(s.mechanisms, s.tools.inventory, s.walker, by), // a shut crate the pry bar could open now
  // 2b. A shut camp crate in reach: levered open with the pry bar, or answered as blocked without it
  const cratePress = pressCampCrate(s.mechanisms, s.tools.inventory, s.walker, by);
  if (cratePress) return cratePress;
```

`src/scenes/blockoutCore.ts` (+1; as for the map, `syncFromMechanisms` lives here on 494kc, not in `blockout.ts`):

```
    this.campUnit?.setCrateLids(m.campCrateLidsOpen);
```

## Measured

The model, read by the same loader class the browser uses (`GLTFLoader`), log lines `CAMPCRATE`:

- `camp_closed_crates.glb`: 2560 triangles = 2446 left + 114 in three lids (38 each: three slats of 12 and the inner box's top of 2). Position numbers kept as `Int16Array`.
- Top of the stack: lid top y -0.310, hinge (19.830, -0.310, 51.218); open it rises 0.452 m; inside y -0.726 to -0.324; straw y -0.684 to -0.648.
- Left of the tent: lid top y -0.760, hinge (18.989, -0.760, 53.933); rises 0.452 m; inside y -1.176 to -0.774; straw y -1.134 to -1.098.
- Right edge: lid top y -0.760, hinge (25.049, -0.760, 52.133); rises 0.452 m; inside y -1.176 to -0.774; straw y -1.134 to -1.100.
- The camp unit, given the real model through its own load path (the other loaders stubbed): lids shut, open and shut again as told; told before the model arrives, shown so when it has.

Hand-driven play (`stepLiveTicks`, `interactLive` on a fresh `WalkSimulation`; no scripted performer):

- Start to the far side of the stack in 317 ticks, stands (20.600, 50.401), 1.133 m from the top crate's middle; nearest tool 4.037 m off, the map 4.004 m. Press without the pry bar: `camp_crate_blocked` (Missing: prybar). Nothing opens.
- Then the three tools, `light_torch` at the lamp, pry bar on the belt (`rides_at`).
- Top of the stack: press `pry_camp_crate`.
- Left of the tent (walked round the stack): press `pry_camp_crate`.
- Right edge, standing (24.296, 53.120): first press `pickup_map` (the map was nearer), second `pry_camp_crate`.
- `campClosedCratesOpened` 3; lids `[false,false,true,true,true]`; one more press: `none`. Tools all still with the walker, torch lit.
- Tracked hand, pry bar on the belt: 0.8 m over the lid `none`; on the lid `pry_camp_crate`.

## Gates

All MEASURED on this branch (494kc `d4721a34` + the map commit `dd33ea15` + this commit's tree), Dec 21, 2026:

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src/world/camp/campCrates.test.ts`: exit 0, 6 tests.
- `npx vitest run src`: exit 0, 222 files, 1144 tests, 216 s (the map candidate alone: 221 files, 1138 tests).
- Not run: the whole `npx vitest run`, the build, a browser, a headset. No picture was made.

## What went worse, plainly

- The lid snaps to open in one step. It does not move over time, and there is no sound.
- No picture, no browser run, no headset run. What an open crate looks like has not been seen by anyone: the inside is the model's inner box turned inside out, with whatever the baked picture has on it there. UNKNOWN.
- The straw is plain: a bumpy two-tone surface made in code, not a model and not textured.
- Tipped lids against their neighbours, MEASURED from the layout's boxes only (not the models): the lid left of the tent comes within 0.016 m of the tent's box; the end of the right-edge lid nearest the table lies 0.02 m (at the hinge) to 0.06 m (tipped back) inside the table's box in plan, and below the table box's top (-0.45) for its lower 0.31 m; the crate's own corner already lies 0.031 m inside that box. Whether the models touch is UNKNOWN. The open lid has no collider.
- Whether the walker sees any words for `camp_crate_blocked` is the engine's matter and was not tested. UNKNOWN.
- The two lower crates of the stack never open.
- The new meshes are pushed into the loaded asset's own `meshes` list (typed read-only, so by a cast) so that the unit's night look and shadow switch reach them.
- The lid's heights below a crate's top (0.010, 0.024, 0.026 m and the inner box's floor at 0.426 m) are written as numbers measured from this model. A changed model makes the test fail (38 and 10 triangles are checked) and the crates stay as they are, shut.
- This candidate stands on the map candidate. If the map is turned down, the crates must be cut again from 494kc.
- Whole `npx vitest run` and the build were not run (standing rule).

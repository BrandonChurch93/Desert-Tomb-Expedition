# Candidate: the loose map in hand-driven play (Dig Camp, area 1, ruling 538ma)

Base: `join/candidate-494kc` @ `d4721a3418de9c2eed93a629e05642ce03c01213`.
Each claim is marked MEASURED (by me, on this base), STATED (by someone else) or UNKNOWN.

## What the kit asks

`kit/09` item 11: "The map, the jars, the coins and the gold scorpion jewel can be picked up, dropped and left; none gets a message; none is needed to finish".

## What was missing on the base

MEASURED: on 494kc the map could not be taken by a person. `campMapRead` was set only by the scripted performer (`simulation.ts`, `move_to` to `camp_map_read`). The scripted performer does not count as hand-driven play (lead order, Dec 21).

## What this candidate adds

State of the unit: the map mechanic is now in the live step and interact paths (desktop keys and tracked hands). The map's model is the same loaded `camp_flat_map.glb`; no model, texture or look was changed.

- Take: a press takes the map when it is the nearest thing in reach (3.2 m in plan by key, the reach a tool has; 0.35 m from a tracked hand). It goes to the main hand if free, else the other hand; a tool in the way goes to its belt place. Taking it sets `campMapRead`.
- Carry: the map goes with the walker each tick, held ahead and tilted 50 degrees.
- Let go: facing the table within reach lays it back at rest; otherwise it lies on the floor ahead, 0.014 m above it; inside the table's footprint it is pushed out to the near side; over the blade bridge's shaft it falls out of reach.
- No message is tied to the map. It is not needed to finish.
- An unlit torch in hand at the lamp is lit first; the map waits for the next press.
- Ruling 505m is kept: while the open crate's model has not settled and its tools are hidden, a press beside the crate still does nothing. The hidden tools count as nearer things; the map is taken only when it is nearer than they are.

## Files

Inside `src/world/camp/`:

- `spec.ts` (+14): `CampMapLocation`, `CAMP_MAP_REST`, `CAMP_MAP_HALF_LONG_M`, `CAMP_MAP_HALF_SHORT_M`, `CAMP_MAP_LIE_ABOVE_M`, `CAMP_MAP_REST_TURN_RAD`, `CAMP_MAP_HELD_TILT_RAD`.
- `campMap.ts` (new, 299 lines): the rules.
- `index.ts` (+55): `setMap(location, position, yaw)` on the camp unit; moves the loaded flat map's group.
- `campMap.test.ts` (new, 397 lines, 10 tests).

## Hook lines outside the camp folder (ruling 538ma), every line

Plain note: the ruling names `src/scenes/blockout.ts`. On 494kc that file is an 89-line wrapper; `syncFromMechanisms` lives in `src/scenes/blockoutCore.ts`, and the browser uses `BlockoutSceneCore`. So the third hook is in `blockoutCore.ts`. `blockout.ts` is not touched.

`src/scenes/mechanisms.ts` (+9):

```
import { CAMP_MAP_REST, type CampMapLocation } from '../world/camp/spec';
  /** The loose map: where it is, the centre of its sheet, and its turn away from the pose it lies in on the table. */
  campMapLocation: CampMapLocation;
  campMapPosition: Vec3;
  campMapYaw: number;
    campMapLocation: 'table',
    campMapPosition: [CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]],
    campMapYaw: 0,
    campMapPosition: [...m.campMapPosition],
```

`src/walk/live-step.ts` (+24):

```
import { campHiddenCrateToolM, campMapWinsPress, carryCampMap, dropCampMap, takeCampMap } from '../world/camp/campMap';
    // The loose map goes with the hand that holds it (kit/09 item 11: no message, not needed to finish).
    carryCampMap(s.tools, s.mechanisms, s.walker, n.eyeHeightM, colliders, {
      bridgeSwingProgress: s.mechanisms.bridgeSwingProgress,
      segmentsBroken: s.mechanisms.escapeActive ? s.mechanisms.escapeBridgeSegmentsBroken : 0,
    });
    // The loose map on the camp table (or where it was let go) is taken like a tool when it is the nearest thing.
    // An unlit torch in hand at the lamp is lit first: that press is needed, the map is not.
    const torchWaitsAtLamp = !by && !s.tools.inventory.torch.lit &&
      (s.tools.inventory.torch.location === 'main_hand' || s.tools.inventory.torch.location === 'other_hand') &&
      Math.hypot(24.36 - pos[0], 52.154 - pos[2]) < 3.0;
    // Crate tools hidden until their crate's model settles (Ruling 505m) still stand in the map's way.
    const mapRivalM = Math.min(bestId ? bestDist : Number.POSITIVE_INFINITY,
      opts?.canTakeCampCrateTools && !opts.canTakeCampCrateTools() ? campHiddenCrateToolM(s.tools, s.walker, by) : Number.POSITIVE_INFINITY);
    if (!torchWaitsAtLamp && campMapWinsPress(s.mechanisms, s.walker, mapRivalM, by) &&
        takeCampMap(s.tools, s.mechanisms, s.walker, n.eyeHeightM, by)) {
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
      return { action: 'pickup_map', detail: 'Picked up map' };
    }
  const mapDrop = dropCampMap(s.mechanisms, s.walker, colliders, {
    bridgeSwingProgress: s.mechanisms.bridgeSwingProgress,
    segmentsBroken: s.mechanisms.escapeActive ? s.mechanisms.escapeBridgeSegmentsBroken : 0,
  }, by);
  if (mapDrop) return mapDrop;
```

`src/scenes/blockoutCore.ts` (+3, one of them blank):

```
    // Area 1 (camp): the loose map lies where the walk has it, or goes with the hand that holds it
    this.campUnit?.setMap(m.campMapLocation, m.campMapPosition, m.campMapYaw);
```

## Hand-driven play, MEASURED

All through `stepLiveTicks`, `interactLive` and `dropHeldLive` on a fresh `WalkSimulation`; no scripted performer. Log lines start `CAMPMAP` in the test output.

- Walked from the start to the reading place in 96 ticks, stood at (24.330, 53.330). Press: `pickup_map`. `campMapRead` true. Map in the main hand.
- Carried to (27.446, 56.938), let go: `drop`. Map on the ground at (27.936, -1.186, 57.505).
- Messages 2 s after were the same three as for a twin walker that never touched the map.
- Then three presses at the crate took the three tools, a press at the lamp gave `light_torch`, the walker went 17.470 m from the map and stood a minute: no message, map still where it was let go.
- With the tools first: at the table the first press is `light_torch`, the second `pickup_map`; facing the table, letting go gives `place_on_table` and the map is back at rest.
- Tracked hand: take `pickup_map`; let go at (25.396, 54.681) gives `drop` at that place.
- Let go 0.75 m off the bridge's side: `drop_unreachable`, map at y -15.486.
- Crate tools hidden (Ruling 505m): press beside the crate, map 2.849 m off: `none`; press at the reading place: `pickup_map`.
- `camp_flat_map.glb`: one node `camp_flat_map_mesh`, centre (23.973, -0.436, 52.558), half box 0.363 x 0.010 x 0.274 m.

## Gates

MEASURED on this branch, Dec 21, 2026 (Mountain Time), after the last source change:

| Gate | Result |
|---|---|
| `npx tsc --noEmit -p .` | exit 0 |
| `npx vitest run src/world/camp/campMap.test.ts src/world/camp/crate-tools.test.ts` | exit 0, 2 files, 15 tests |
| `npx vitest run src` | exit 0, 221 files, 1138 tests, 216 s |

Not run: the whole `npx vitest run` (it starts the build), the build, any browser or headset run.

## What went worse, plainly

- My first full run of `npx vitest run src` on this base failed one test that was green before my change: `src/world/camp/crate-tools.test.ts:283` (Ruling 505m: the take key does nothing while the crate's tools are hidden) got `pickup_map` instead of `none`, because the map was in reach from beside the crate. Fixed by the three `mapRivalM` lines above and `campHiddenCrateToolM` in `campMap.ts`; a test for it is added.
- The map stones and the rolled maps stay on the table when the map is lifted. The stones then sit about a sheet's thickness above the table top with nothing under them.
- The carried map rides at a fixed place ahead of the walker. It is not fitted to the hand model's fingers.
- No browser run, no headset run and no picture of this. The evidence is code and tests only.
- The camp unit's `setMap` is tested with a stand-in group in place of the loaded model (the tests stub the loaders). The real loaded model moving in the browser is UNKNOWN.
- What is drawn on the map is not touched by this candidate.
- The lamp's place and reach (24.36, 52.154, 3.0 m) are written as numbers in the `live-step.ts` hook, copied from the lamp step a few lines below in the same file, not read from one shared name.
- Whole `npx vitest run` and the build were not run (standing rule); only `npx vitest run src` and `npx tsc --noEmit -p .`.

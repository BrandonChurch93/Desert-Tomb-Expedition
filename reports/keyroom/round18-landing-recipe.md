# Key room: the round 17 look on current main, the smallest exact recipe

Round 18. For the lead. Nothing here is merged into `main` by the builder; the trial lives on the builder's own branch `agent/keyroom-landing-r18` (only that agent ref was pushed, with no force, and no commit was discarded).

## What main holds, and what the recipe carries

MEASURED by git. `main` holds the key room as it stood before the look rounds (`src/world/keyroom/` has no `forms.ts` and no `look.ts`): none of look rounds 1 to 17 is on `main`. `main` moved twice during the round: `36cddee3` (the trial's base), `dedc068e`, `aad794d5`. Since the merge base `f0fcff70` it has changed none of the ten paths below. It changed the eleventh, `src/core/fitViews.test.ts`, once (`aad794d5`, the scorpion camera's test), in a place apart from the key room's three lines.

Round 17's key room is `agent/keyroom-look` at `8e16f8e2b1872680d116e6ef1999e96038c77c45`. No asset, no map, no Blender script, no layout, no config, no engine line. On `main` at `aad794d594e7b86e992ec2134d3e0a917ec3777e`:

```sh
git restore --source=8e16f8e2b1872680d116e6ef1999e96038c77c45 --worktree -- \
  src/world/keyroom/forms.ts \
  src/world/keyroom/geometry.ts \
  src/world/keyroom/index.ts \
  src/world/keyroom/keyroom.test.ts \
  src/world/keyroom/look.ts \
  src/world/keyroom/materials.ts \
  src/world/keyroom/spec.ts \
  src/world/corridors/corridorsLoader.ts \
  src/world/exterior/horizonLoader.ts \
  kit/sheets/keyroom.md
# the eleventh path: three lines, the fit camera the test expects (p 0.307, -1.85, -65.683; look at -0.824, -1.85, -69.52; lens 71.06)
git show 36cddee39ac278dc1aa7f76dbea0aa85ef8a724d:src/core/fitViews.test.ts > /tmp/fv_base.ts
git show 8e16f8e2b1872680d116e6ef1999e96038c77c45:src/core/fitViews.test.ts > /tmp/fv_keyroom.ts
git merge-file src/core/fitViews.test.ts /tmp/fv_base.ts /tmp/fv_keyroom.ts   # exit 0, no conflict
git hash-object src/core/fitViews.test.ts   # 726aeea1079f938c1a72db01309aa1ce92264e67
```

(`src/world/keyroom/textures.ts` is the same blob on both sides and is not carried.) The ten blobs to expect for round 17 (git blob ids, MEASURED; `fitViews.test.ts` as above):

```
e1d3d8bc103769dc1305483c1727085172c9410a kit/sheets/keyroom.md
4347dadcfd4a5677ad6a6927c84bcc6aa3efcbbe src/core/fitViews.test.ts
459bbdaae5fda46889c66fb686bf585e99c00b35 src/world/corridors/corridorsLoader.ts
213f47963377bfa37909cb4d07f229ad24eac969 src/world/exterior/horizonLoader.ts
c9f0aea30882aca57f2307067d9aa6dacd9f9978 src/world/keyroom/forms.ts
a407dd4bc630f54a3ea7f5501658cc9e406c62a8 src/world/keyroom/geometry.ts
b5318ea0030015f533ea4d6b2ec3f076cae42193 src/world/keyroom/index.ts
908e2dacd7dc649d40904993b633d1860efd8ce3 src/world/keyroom/keyroom.test.ts
fd9e545982469b88da48e3181ab3f283f0a779ba src/world/keyroom/look.ts
e7ee069294afa8485d75bf3128af6b09b45a4705 src/world/keyroom/materials.ts
3e7b3cd14eb091f8bc162d59ca85b312146d8bd1 src/world/keyroom/spec.ts
```

The four paths outside the key room's folder are the standing lines earlier rounds were given leave for:

- `src/core/fitViews.test.ts`, 3 lines. The camera itself is in `src/world/keyroom/spec.ts`; `engine.ts` reads it from there and is not touched.
- `src/world/corridors/corridorsLoader.ts`, 33 lines added: the corridor kit's two sconces that stand inside the key room (at the right torch, and at the far torch in the box x -1.648 to -1.332, y -1.98 to -1.48, z -70.051 to -69.749) are left undrawn. No other triangle of the kit changes.
- `src/world/exterior/horizonLoader.ts`, 48 lines added: the horizon's ground triangles that lie behind the tomb's front are left undrawn inside.
- `kit/sheets/keyroom.md`: the unit's sheet (rows stay `stand-in`).

## The same landing in separable steps

Built by git on `main` 36cddee3. Each step is the restore above with that step's commit as the source:

| step | commit | what it is | files changed against the step before |
| --- | --- | --- | --- |
| 0 | `2d50040716d3043b5ddafc1b5839a1abf1fd7409` | look rounds 1 to 16 (the files of `d5c09cfc`) | all eleven, against main |
| 1 | `ec08e9f9028d1c67912bf3eb8441cc3ef19cfd64` | round 17, lining and walls | forms, geometry, keyroom.test, look, materials (1 line), spec |
| 2 | `9c2e4bf82178d8f8b5d5c17191dc420fb276c31e` | round 17, floor and door: the eleven paths equal `8e16f8e2` | forms (25 lines), geometry (2 places), materials (11 lines) |
| 3 | `8dfe44f829707a0c8bc3d71545a3c7b07320d81d` | round 18, wheels and back wall (`look.ts` of `c7cc5240`) | look (10 lines), blob `c1c6d61a2adf6d7a225d20c0f146246246fd70f6` |
| merge | `39f2d0ce83adecbd29ffdc8ca3703e8c4f754b1f` | step 3 with main `aad794d5` (two parents; no conflict) | none of the ten; `fitViews.test.ts` merged |

Step 1, lining and walls: the inner lining 0.6 m before the far wall with its tall recess and the far torch's slot (`KEYROOM_LINING`, `KEYROOM_INNER_BACK_Z` in `spec.ts`; the far wall's facing in `geometry.ts`), the far torch back on the layout's far wall, the right wall's larger blocks and its shade away from its torch (`blockShare`, `rightWallShare`), the back wall's and the recess's shares, the sill 2.1 m long, the webs, haze and motes moved to the lining; and what round 17 set with them and measured only together with them: spikes 21 by 4, wheels 1.3 and 0.86 m, the slab's front, the two fires' shares, the clearance test.

Step 2, floor and door: the five heaps of broken stone at the walls' feet (`keyroom_rubble_and_sand`, which held no vertex before) in the walls' shade colour, and the gold relief on the entry slab's bridge face (`KEYROOM_FORMS.entryRelief`, `entryGiltRelief`, in the named mesh `keyroom_door_entry_gilt_leaves`).

The order cannot be turned: two of the heaps stand at the lining's foot and read `KEYROOM_INNER_BACK_Z`. The other way about (floor and door without the lining) needs two numbers written out and is not exact; it is not offered. To take the lining back alone: `KEYROOM_LINING.backM` 0 is not enough by itself (the torch's slot and the recess are holes in the facing); revert step 1's `spec.ts` and far-wall facing together.

Step 3, wheels and back wall, one file. The wheels drew gold because the recess's share of the two fires on the bronze (`bronzeRecessShare`) faded out from 0.14 m inside the recess, and the nearer wheel (0.86 m across, turned) stood in the fade. The fade now lies just outside the recess's mouth (the spikes begin 0.5 m further out) and the share is 0.55 (0.6 before). The back wall's share left of the tall recess (`backWallShare`) is 0.47 (0.8 before). Both are named approximations of shade; neither adds light. The right wall, the floor and the heaps are not touched: MEASURED in `reports/keyroom/round18-measures.md`.

## Checks, each run alone

All MEASURED. No assertion was changed; no fix was made by the builder.

| where | typecheck | clean build | dist-check | `npm test`, by itself | walk | film triangles / draws |
| --- | --- | --- | --- | --- | --- | --- |
| baseline: plain main `36cddee3`, no key room look | not run | 0 | not run | exit 1: 2 failed, 561 passed | not run | not run |
| step 1 `ec08e9f9` on main `36cddee3` | 0 | not run | not run | not run whole; the key room's own tests pass | not run | 31,987 / 35 |
| step 2 `9c2e4bf8` on main `36cddee3` | 0 | 0 | 0 | exit 1: 1 failed, 566 passed | 43 PASS | 32,483 / 35 |
| round 18 on its own branch, `c7cc5240` (base `f0fcff70`) | 0 | 0 | 0 | exit 1: 1 failed, 554 passed | 43 PASS | 32,483 / 35 |
| the merge `39f2d0ce` on main `aad794d5` | 0 | 0 | 0 | exit 1: 1 failed, 578 passed | 43 PASS | 32,483 / 35 |

The failures, and whose they are:

- Baseline, plain main `36cddee3` (22:51 to 22:54): two fail. `src/core/fitViews.test.ts` line 28, and `tools/still-fresh.test.mjs` with 34 pixels. Neither is touched by the recipe.
- Step 2 on main `36cddee3`: `src/core/fitViews.test.ts` line 28, the same untouched assertion. It expects the string `s09.endPos, s09.endLookAt, s09.vfovDeg` in `src/core/engine.ts`; main's `e4d96928` took that string out of `engine.ts` (git grep on plain `36cddee3`: 0 matches), so the line fails on plain main with or without the key room. The freshness check passed inside this run.
- Main repaired that line itself in `aad794d5`. On the merge it passes, with the key room's three lines beside it.
- What still fails on the merge: `tools/still-fresh.test.mjs`, untouched, 1 pixel. It also failed on round 18's own branch (1 pixel) and in both of round 17's runs (1 and 33 pixels), and passed alone and inside step 2's run. It is not the key room's: `reports/keyroom/round18-freshness.md`. Main's `f39181fe` (the audit owner's separate fix) is in the merge's base; the check failed there all the same, once in one run.
- Main moved once more after the merge was made (`48221df3`, seen at 22:50). That commit is not followed here.

Film fit stills of the trial, 2720 by 1530, unmarked, on `agent/keyroom-look-proofs-r18` under `proof/keyroom/round18/landing-trial/`: `keyroom_r18_main_k2_fit.png` (step 2) and `keyroom_r18_main_m2_fit.png` (the merge). MEASURED: step 2's still against round 17's original, and the merge's against round 18's original, each differ in 7,789 pixels, all inside the one patch named below, and nowhere else. So the look lands on main pixel for pixel outside that block.

To run a step's checks again (nothing else running; one still at a time):

```sh
git fetch origin agent/keyroom-landing-r18 && git checkout --detach 39f2d0ce83adecbd29ffdc8ca3703e8c4f754b1f
npx tsc --noEmit -p . && rm -rf dist && npm run build && npm run dist-check
npm test
npm run walk
npm run still -- --view keyroom.fit --tier film --size 2720x1530 --name keyroom_landing_fit
```

## One thing main itself draws into the key room's fit frame

MEASURED: the film fit still on step 2 (main 36cddee3) differs from round 17's original in 7,789 pixels, all in one patch at the frame's right edge (rows 891 to 1009, columns 2617 to 2719 of 2720 by 1530): a block striped black and white. STATED from code: it is the hands' iron wall holder `holder_keyroom` (`src/hands/tools.ts`, at 1.25, -2.0, -66.8, "on the right wall of the key room"), which main's `b5b22b23` turned a quarter turn to face into the room (`src/scenes/blockout.ts`, 4 lines). It is not in the recipe's paths and is not changed here. The picture: `landing-trial/keyroom_r18_main_k2_fit.png` on the proof branch. Whether it should show beside the key room's own torch is the lead's to rule.

## What stays as it was (S07 and `kit/04-LOOK.md` hold where a brief differs)

- Physics: `world/layout.json`, `config/`, `src/core/engine.ts`, `src/walk/`, `src/scenes/` are not in the recipe. The lining has no collider. The walk's stands and its way to the far door (x 0) lie outside it. NOT REACHED, and said plainly: a free walker can step into the lining's drawn masonry left and right of the recess (the layout's room is 4.0 m deep, the drawn one 3.4 m); closing that needs a layout addendum, which is the lead's.
- The real slab: MEASURED by code at 31 heights from rest to the floor, the drawn slab is the layout's box (x -2.1 to 0.9, z -69.25 to -66.75; 0.000 m off at every height), 0.125 m before the lining's face, 0.363 m at least before the far flame. Table: `reports/keyroom/round18-slab-travel.txt`. The engine's own states: rest (`mechanisms.keyroom`), 0.7 m down (`keyroom.fit`, `keyroom.test`), and the walk up to 0.75 m, where it sets the walker back (2.4 m less the eye's 1.65 m, after 20 s). Below 0.75 m no engine view or tool draws the slab; those heights are by code only, and no picture of them is offered. From 2.4 m of drop the tips pass under the floor by up to 0.7 m: main's own lower limit (-3.5), unchanged here, and never reached in the walk.
- The slot: the far torch stands in a real opening through the lining (0.9 m wide, 2.3 m high, the lining's whole depth), not a painted patch.
- The shared far torch: one fire, the layout's `Wall torch, far wall`, on the layout's far wall (z -69.9, the layout's own). Drawn 0.04 m right of the layout's x and its flame 0.65 m lower, by the lead's ruling of round 13 (S07 over the layout's ESTIMATED height). The corridor kit's sconce at that place is left undrawn so the fire is drawn once.
- `kit/04-LOOK.md`: no fill light and no light with nothing behind it; both fires start unlit and the walker lights them; nothing glows but fire. Where the look uses colour in place of traced shadow it is a named approximation in `look.ts` (`krWallBounce`, zero with both fires out; `backWallShare`, `recessShare`, `rightWallShare`, `slabFront`, the door relief's vertex shade, and the others listed in round 17's measures).
- Rows stay `stand-in`. Limits: 35,000 triangles, 35 draws.

## The forced shut-door picture

`proof/keyroom/round17/diagnostic-override/` on `agent/keyroom-look-proofs-r17` holds the entry door's relief drawn with the door held shut by one local line that was never committed. It is a DIAGNOSTIC OVERRIDE, not a mounted proof: in `bridge.fit` the engine opens that door. No engine view shows the relief; that is NOT REACHED.

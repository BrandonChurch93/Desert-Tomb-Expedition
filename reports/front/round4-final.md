# final

Front, round 4 (entrance). State of the unit: stand-in. No row changed, no state promoted. This report is over 250 words; the mail carries the short form.

Three branches, kept apart:

| Branch | Tip | Holds |
|---|---|---|
| `agent/front-bent-sweep-r4` (from R3 diagnostics `38636d7f`) | `660b148d` | diagnostics only: `src/world/front/bentWallSweep.test.ts`, `reports/front/round4-bent-sweep.md` |
| `agent/front-collision-trial-r4` (from `660b148d`) | `d817e8ff` | the trial: `src/world/front/collisionTrial.test.ts`, `reports/front/round4-collision-trial.patch` (not applied), `reports/front/round4-collision-trial.md` |
| `agent/front-quality-r4` (from R3 art `909362bf`) | pass h `7448bc4c`, then this report | art only: `src/world/front/shade.ts`, one call in `src/world/front/index.ts` |

R3 art and the R3 bent-wall test and note are kept as they were (each R4 branch descends from its R3 tip; no R1 to R3 proof still was removed).

## 1. The walker body against the bent faces

Whole text: `reports/front/round4-bent-sweep.md` on `agent/front-bent-sweep-r4`. Scope of every number: the collision test as `src/scenes/colliders.ts` has it, the engine's own walker stepped in a test at 60 Hz, floor band, body radius 0.2 m, areas 1 and 2. Not walked in a browser.

- MEASURED: it is a rotation error. The collision test holds each bent cliff mirrored about its own centre; the line where the body stops lies 70 degrees (2 x 35) from the drawn face.
- MEASURED: not a probe offset. There is no probe: the body is tested at its own centre (`src/walk/live-step.ts` line 74), radius 0.2 m.
- MEASURED: not the normal push-out. Control: both straight canyon walls stop the centre 0.2 m off the drawn face at z 12, 14, 16, 18, 20.
- MEASURED: pressed into each bent face at 1 to 7 m from the bend, the centre ends 0.961 to 3.795 m inside drawn rock (left: held by an unturned fill box behind the face; right: held by the straight cliff's end at four stations, by nothing at 5, 6, 7 m).
- MEASURED: hugging a side through both bends, in and back, four walks: 2.887, 4, 3.58, 3.646 m into drawn rock; one of them goes out through the right cliff.
- MEASURED: on the layout's centre line, in (1,522 ticks) and back (1,523): pushed on 0 ticks, body edge no nearer a drawn bent face than 1.044 m. The centre line does not show the error.
- MEASURED: the mirrored right cliff closes 2.06 m2 of open court (x 1.15..3.25, z 6.35..9.75); the mirrored left cliff closes 9.67 m2 outside the mouth; straight canyon 0.
- STATED (read in code, not run): the film's walk moves by script with no collision test.

## 2. Collision trial (separate, minimal, not applied)

Whole text: `reports/front/round4-collision-trial.md` on `agent/front-collision-trial-r4`. The fix is a patch file of four signs in `src/scenes/colliders.ts` (lines 262, 263, 295, 296). I did not edit shared code: my standing rule forbids `src/scenes/`. `git apply --check` exit 0.

- MEASURED: original entrance and return walk, original against trial: 1,744 ticks each, places differ by 0 m.
- MEASURED: neighbouring walls: straight canyon walls, left court wall, recess cliffs, seated figures, door: 0 m. Right court wall: 2 of 4 presses differ, up to 1.742 m, because the original met the mirrored cliff where nothing is drawn.
- MEASURED: under the trial both bent faces stop the centre 0.2 m off the drawn face at all 14 stations; hugging walks go at most 0.001 m into drawn rock.
- MEASURED: 225 solids, 10 turned; the other 215 are answered exactly as before. The 10: the two bent cliffs, seven camp solids, one scorpion in area 7.
- UNKNOWN: how the camp's art draws its seven turned solids. If it was fitted to the collision as it is, the patch moves their collision off their art. That is the risk of applying it.
- MEASURED: going in with the side key held, the body is held once in each bend's corner until the key is let go (the original holds in the first corner too).

## 3. Art pass (cameras, figures, path, sun unchanged)

Numbers are mean sRGB of fixed regions of the 2720x1530 stills, MEASURED by code. Approach view regions: slot walls x 100..900 and 1800..2600, y 300..1100.

| | R3 | R4 pass h | S02 key |
|---|---|---|---|
| slot wall, left | (26, 6, 2) | (18.0, 10.7, 10.5) | (15, 10, 12) |
| slot wall, right | (30, 7, 2) | (21.0, 12.7, 12.5) | (13, 10, 12) |
| approach, pixels under 16 luma | 70.4 % | 57.3 % | 48 % |
| near view, left court wall | (60.8, 19, 4.9) | (50.4, 25.5, 16.6) | not measured |
| near view, right court wall | (94.2, 21, 4) | (89.1, 28.3, 12.1) | not measured |

- Slot walls: shaded rock in the slot is drawn off pure red toward the key's near-neutral dark, with fill by material. Slot floor sand in shade (65, 42, 28); key's shadowed foreground sand (59, 34, 32).
- Shadow crossing: the rim shadow's edge now wanders, and its soft band is wider. STATED from the code's law, not measured in a picture: half-breadth 0.010 + 0.015 t against R3's 0.004 + 0.006 t (0.078 against 0.031 at t = 4.55). Sunlit sand throws light 2.4 m into the shade and 3.2 m up the stone; dust lies at the stone's foot; loose rocks take part of the rock's shade light.
- Clay still of the near view: byte for byte the R3 one (MEASURED). No geometry changed.
- The sun was not turned (`FRONT_SUN_DIR` unchanged).

## 4. Failed views, and what went worse, plainly

- No render failed: every still exit 0.
- Trials that failed and were dropped (half size, not kept): a grey dust band with milky bounce; mauve court walls; a lilac dressed panel; a slot too blue (16, 15, 18); loose rocks turned grey.
- The near view's right court wall is still a saturated red. Pass h moved it a little, (94, 25, 7) to (89, 28, 12). A stronger pull went mauve.
- The slot walls are now darker than the swatch range in `kit/04-LOOK.md` (#3A1F18..#542E23), though nearer the S02 key. That is a choice between two sources; I took the key.
- In the approach pair the R4 slot walls show little form: the key has lit rock edges and rubble that this has not.
- The cliff above the door is saturated orange-red; the key's is pale sandstone. Not touched.
- The courtyard shadow is still drawn, not computed, and falls from the right; the key's falls from the left. The door and statues do not take it.
- Where wall meets sand is still a hard crease in the near view. Strata lines read as ledges.

## 5. Not reached

- The soft band's width measured in a picture: tried by code, the scan was not clean.
- The run speed walked: 2.6 m/s gives a step of 0.0433 m, under the 0.2 m radius (MEASURED from `config/showcase.json`; not stepped).
- The collision patch in a browser; any walk past area 2 under it.
- The bent leg past z 22 as built art; a start from the camp's own point (camp solids hold the body there).

## 6. Gates (exit codes, MEASURED)

- `agent/front-quality-r4` at `7448bc4c`: typecheck 0; build 0 (code `2854d851ce90`); dist-check 0; `npx vitest run src/world/front` 0 (1 file, 5 tests).
- Neighbours at 1360x765, `camp.test` and `ramp.test`: pixels equal the baseline (camp `cb83810d…a2e8`, ramp `b67e63d2…2a3d`).
- `agent/front-bent-sweep-r4`: `bentWallSweep.test.ts` 0 (7 tests). `agent/front-collision-trial-r4`: `collisionTrial.test.ts` 0 (6 tests).

## 7. Stills (unmarked; proof-only branch `agent/front-quality-r1-proof`, commit `21051890`, folder `proof/front_r4/`)

| File | Bytes | sha256 | Shows |
|---|---|---|---|
| `r4h_pairs.png` | 2225779 | 8b5def3f59794f58db0c221ba4be2995c43867dc6d385cd25960eab09e673156 | R3 left, R4 right; approach above, near below |
| `r4h_s02_pair.png` | 2149582 | f44a25688a71444984a4f4c0c980b56d65c1229542fb7be89d14c802ed4d1811 | S02 key left, R4 approach right |
| `r4g_crossing_pair.png` | 975009 | 02bb7627e2af14d587f8b1b28a322244a9dda43d7acdd2a8725c98d339b1325f | near view's shadow crossing, R3 left, R4 pass g right |
| `r4h_exterior_front.png` | 1618183 | 23758e879d8b269688272cdf86ae15328305e812551e54073f1bc0921f40413c | approach view |
| `r4h_front_test.png` | 2454702 | ee576fd92baa1e243db46b46e8670dcc36922f85f23937c3319e68c287d5be49 | near view |
| `r4h_front_test_clay.png` | 905904 | 2ad65eda332d007d96d887c22b34aefbe19fec45d5d733a2d487d711b3158936 | near view, clay |
| `r4hn_camp_test.png` | 734218 | 351f00835a56c15b1569e6db5fe16a455df98e9050eb6bd974e556bcc6dd341a | neighbour |
| `r4hn_ramp_test.png` | 1285422 | 96f5fd94fcf9048b15040a89b4e493abdac02e87bf29ae0a4acf704a0863e395 | neighbour |

Earlier R4 passes d, e, g stay in the same folder. No main write, no sound, no paid call.

# final: front quality round 1 (canyon and tomb front)

Written 22:01 sandbox clock, Dec 5 2026. Over 250 words. Each claim is marked MEASURED, STATED or UNKNOWN.

Row stays `stand-in`. The work is staging in code. Nothing is promoted. No licence line. Nothing is on main.

## Branches and commits

- Code: `agent/front-quality-r1`, from shared main `87c5db46`. Stills were drawn from `4ff0bac7`; this report is
  the commit after it. Changed against `87c5db46` (MEASURED, `git diff --name-only`): `src/world/front/forms.ts`
  (new), `src/world/front/index.ts`, `src/world/front/textures.ts`, `reports/front/*`. Nothing else.
- Figure trial, kept: `56798f62` on the same branch (tube-built seated figures drawn in place of the hero's).
- Proof only, never merged: `agent/front-quality-r1-proof`, commit `afb4ba7d`.
- Camp landing manifest: `agent/camp-look` `788cd393`, `reports/camp/round17-landing-manifest.md`.

## Cameras (MEASURED, `src/core/engine.ts`; not changed)

- `front.test`: position [0.0, 0.95, 9.4], look-at [0.0, 1.05, 0.55], vertical field 44.0 degrees, reading light
  `bright`, no cast shadows.
- `exterior.front`: `setCamera([0.043, 0.45, 16.882], [-0.136, 0.585, 6.885], 54.9)`, light `default`. Place and
  aim are the layout's S02 camera; the layout's field is 32.71 degrees, so this view is wider than S02.

## Stills (2720x1530, film tier; originals in `out/work/stills/` under the same names)

| path on the proof branch | bytes | SHA-256 of the original |
| --- | --- | --- |
| `proof/front_r1/r1_front_test.png` | 2663265 | 2a7238e4b3457935643eaeb35f63b53bf88effee5e3c8168b1e6a448321b97fa |
| `proof/front_r1/r1_exterior_front.png` | 1892997 | 85fe39ad81b70f150a173fde5e4d653ccac0b7fc248b2fbd173793fbe5cf98d5 |
| `proof/front_r1/r1_front_test_clay.png` | 1019163 | 085a2783604167e1bbe4c311edcc0727a3ebe491c8c324b4d9ace8b5576e97b5 |
| `proof/front_r1/base_front_test.png` (unchanged shared entrance) | 2682270 | 8f1e91c3dbee50606bed5017823e5e14680a34956370c5b36f8fc6c545346ed2 |
| `proof/front_r1/base_front_test_clay.png` (unchanged) | 801474 | 46e84ef9368a831360b2d617a430f5d95ab48c40775533968180581eb382c604 |
| `proof/front_r1/base_exterior_front.png` (unchanged) | 2816106 | 8eb34de141556289b615ec9dd5f60fa347f9e30e94c223f5a5d6a1a2e3a5676b |
| `proof/front_r1/r1_ckpt_front_test_clay.png` (figure trial, 56798f62) | 1230716 | 9784b8a7c74c18870c48093b6dcf315b5aa202ce0a9e60240de41bd01552b267 |
| `proof/front_r1/r1_exterior_front_clay.png` (of no use, see below) | 53407 | 96af8d99fa5e2ba4d5a35d004ab919f8f6072cdba5009fdc274242e116400016 |
| `proof/front_r1/base_exterior_front_clay.png` (of no use) | 53251 | da638fd234ae3cf163a6a1e796b04c4b5510d858ff3dadb08506df9fbc8880ee |

MEASURED: the two painted `r1_` files read back from the proof branch have the SHA-256 of their originals.
S02: `references/approved/Desert Tomb Expedition - SR2 02 Tomb Front - 2720x1530.png`,
SHA-256 f33dfd62b5033e336ac2eaaed3f2a052fa70517083a6699ac6962a30ae97481d (MEASURED, matches).

## What the stills show (said only of the stills)

- `r1_front_test.png`: the entrance stands inside warm banded rock on both sides and above; there is no open sky
  and no roof slab. The two shared hero figures and the hero door slab are in place. A flat carved wall with a
  frieze of eleven stars; the doorway is cut into it. Pale sand with fine ripples runs level across the picture.
  The baseline shows the same figures and door against a free slab with open sky.
- `r1_exterior_front.png`: two dark rock walls fill the left and right thirds; between them the lit court, the
  carved wall, both figures and banded rock above. Two loose rocks lie on pale sand in the slot. The baseline
  shows the facade as a slab standing alone on open dunes.
- `r1_front_test_clay.png`: rock faces broken by upright folds at both sides; soft, few sharp edges.

## Recipe (all inside `src/world/front/`)

1. `forms.ts`: three meshes built in code, separate from the figures: `front_forms_facade`, `front_forms_cliff`,
   `front_forms_sand`. One flag, `FRONT_FIGURE_TRIAL = false`, keeps the tube-built figures out; the code is kept.
2. Rock: one function of place (`rockRecess`: upright fractures, level beds of uneven thickness, broken blocks)
   drives the cliff face, the two splayed flanks, the rock over the frieze, the court's walls, the mouth, and the
   slot canyon's straight leg (x ±1.25, z 10 to 22).
3. Paint: colour by vertex (beds, stains, pale worn edges, dark creases, sand lodged on ledges) times a near-white
   grain texture (`weatheredStone`, `beddedRock` in `textures.ts`). The slot's walls are painted darker by half.
4. Sand: `frontSandHeight` = the walker's floor plus dunes of ±0.04 m, ripples, and a right bank.
5. `index.ts`: hides the stand-ins and the hero's facade and drift that the forms replace. Hero figures, hero door
   slab and its motion, seal socket, loose rocks stay.

## Sand against the walkable surface (MEASURED by code, then the test file removed)

Walker's floor is `floorHeightAt` in `src/scenes/colliders.ts`, not changed. Over 22,190 points of the court
(walker half-width 0.2 m, figure and flank boxes left out): mean gap 0.040 m; drawn sand at most 0.022 m below
the floor; at most 0.354 m above, at x 3.30, z 1.35, by the right wall. Door path |x| ≤ 0.4: +0.060 / −0.017 m.
The earlier 0.8 m hollow is gone.

## Gates (MEASURED)

| gate | exit |
| --- | --- |
| `npm run -s typecheck` | 0 |
| `npm run build` (fresh, before the stills) | 0 |
| `npm run -s dist-check` | 0 |
| `npx vitest run src/world/front` (5 of 5) | 0 |
| four film stills | 0 each |

Triangles for the whole unit: rough 41,166, preview 85,560, film 149,050 (limit 200,000). Forms at film: facade
20,734, rock 76,960, sand 35,552.

## Known misses (STATED unless marked)

- Rock is soft: banded and folded, without S02's sharp ledges, open cracks and fallen blocks.
- The carved wall is flat and plain; its flanks read as rounded columns, not S02's broad weathered splays.
- Sand does not bury the right figure to the lap. MEASURED: the walker's floor has no rise to the right, though
  the layout has a high-drift box there; I kept to the walker's floor.
- Light is the shared reading light: no cast shadows, no shaft of sun, no dust. S02's shadowed slot is only
  painted on.
- The door slab is the hero's moulded one with a spiked sun; S02 has a plain slab with a ringed disc.
- A thin upright rod at the right figure's chest is in baseline and new stills alike. UNKNOWN whose.
- `exterior.front.clay` draws a blank surface in baseline and new alike. MEASURED: the engine matches the name
  `exterior.front` exactly, so the clay name takes another path. Those two proof files show no entrance.

## Not reached

- A compliant sculpt of the seated figures from MPFB's CC0 base. No Blender on this machine (MEASURED). The route
  is on `origin/agent/king6-mpfb` (`pipeline/blender/gallery/build_king_mpfb.py`,
  `pipeline/blender/gallery/kings/king6/build_king6.py`); nothing from it is merged.
- Walls for the canyon's bent leg (z beyond 22): the hero load hides the stand-in canyon walls and I did not
  build that leg.
- Pixel hashes of `camp.test` and `ramp.test` against main. Only the file list above stands for "rest of world
  untouched".

## What went worse, plainly

- About the first half hour went into tube-built figures that Addendum 007 Part B rules out. They are switched off.
- The first painted trials had dark orange sand, smeared rock and a dark roof slab; three more trials went on that.
- I pushed two clay approach stills to the proof branch before looking at them; they are blank.

# final

Front, round 5 (entrance). State of the unit: stand-in; the round-5 work is staging in code. No row changed, no state promoted. This report is over 250 words; the mail carries the short form.

Branches, kept apart (R3 and R4 branches and proof stills are as they were; each R5 branch descends from an R4 tip):

| Branch | Tip | Holds |
|---|---|---|
| `agent/front-form-r5` (from R4 report `8bf6b783`) | art `57aa6515`, then this report | art only, inside `src/world/front/`: `r5.ts`, `forms.ts`, `shade.ts`, `r5.test.ts` |
| `agent/front-bent-fix-r5` (from R4 trial `d817e8ff`) | `72008fa9` | collision only: `reports/front/round5-bent-fix.patch` (not applied), `src/world/front/bentFix.test.ts`, `reports/front/round5-bent-fix.md`, walk script and four records |
| `agent/front-quality-r1-proof` | `ca3ea92e` | stills only, folder `proof/front_r5/` |

The global four-sign patch of R4 stays unapplied. Nothing under `src/scenes/` is changed on any branch.

## 1. Form and material, kept apart

Two switches in `src/world/front/r5.ts`: `FRONT_R5_FORM` and `FRONT_R5_MATERIAL`. To keep one, set the other `false`. The separation is by switch, not by commit.

- Form (geometry): a lintel course over the frieze, y 3.7 to 4.36, 0.2 m proud, upper edge broken in slanting lengths, right corner lost, small spalls on the lower edge; the cliff above set back on a ledge in level beds with two joints; the slot's rim at the court mouth stands back in courses; foot ledges at the court and slot walls; sand banked at the wall feet; loose stones there.
- Material (colour and light): pale stone over the entrance from y 3.62 up, fading 6.5 to 11 m; strata cut to 0.3 there; two thin drawn joints; warm light on the slot rim; sand darkened within 0.32 m of the walls.
- MEASURED (`r5.test.ts`): banked sand highest 0.110 m, 0 m where a walker's centre can stand; rim stands back 0 to 0.377 m and never inside the layout's 1.25 m line; pale stone 0 below y 3.6.
- MEASURED: both switches off, full size: both stills are byte for byte R4h (`23758e87…413c`, `ee576fd9…be49`).
- Door, figures, both cameras, scale, route and `FRONT_SUN_DIR`: not edited (STATED from the diff: three source files and one test, all in `src/world/front/`).

## 2. Matched cameras (MEASURED by code; mean sRGB of fixed regions)

Approach view, regions at 2720 px: cliff over the door x 1180..1580, y 40..400; lintel course x 1180..1580, y 440..480.

| | R4h | form only | material only | both |
|---|---|---|---|---|
| cliff over the door | (120.5, 34.9, 8.8) | (119.1, 34.2, 8.6) | (160.9, 99.2, 42.9) | (159.5, 98.1, 42.5) |
| course over the frieze | (105.7, 26.8, 5.5) | (119.3, 32.8, 7.1) | (149.6, 89.0, 35.3) | (160.3, 91.3, 33.4) |
| slot wall left / right | (18.0, 10.7, 10.5) / (21.0, 12.7, 12.5) | not measured | not measured | (18.4, 11.0, 10.8) / (21.2, 12.9, 12.6) |
| pixels under 16 luma | 57.3 % | not measured | not measured | 54.1 % |

S02 key, own region, from the earlier measure: cliff (228, 165, 112), door wall (229, 162, 107). Ours: door wall (157, 95, 38) in R4h and R5. So the cliff has gone from red to a warm tan, and is still darker and more orange than the key's.

What the pictures show (the pictures decide; see the stills table):

- `r5g_pairs.png`: in R4h the cliff over the door is one red-orange block with a straight lower edge. In R5 it is paler, a broken course sits over the frieze, and the rock above steps back in beds. The slot rim on the left has a lit, uneven edge; stones lie at the wall feet.
- `r5_form_mat_pairs.png`: form alone gives the broken course and the beds in the old red; material alone gives the pale colour on the old block. Neither alone answers "orange block"; it takes both.
- `r5g_s02_pair.png`: the key's cliff is paler, crisper and chipped in facets; ours is softer.

## 3. Walked approach and return (walker's eye, floor + 1.65 m, film tier, 1360x765, unmarked)

Stations on the centre line: approach from z 13.5, 10.6, 6 looking to the door; return from z 2.5 and 7.5 looking out; plus under the lintel from z 3 and the rim from z 8.5. These are still frames at stations, not a recorded motion.

- The return found a fault the two matched cameras cannot see: R5's rim light lit the whole court wall that faces the door. MEASURED on the return frame from z 2.5, wall right of the slot: R4h (31.5, 15.6, 10.7); R5 before the correction (168.9, 108.6, 55.5); after it (31.5, 15.6, 10.7). Corrected in `57aa6515` (the light is kept to within 2 m of the centre line). What remains is a pale band beside the slot on each side.
- `r5_walk_approach_strip.png`, `r5_walk_return_strip.png`, `r5_lintel_rim_pairs.png`: R4h left, R5 right.

## 4. Costs (MEASURED, 960x540, as the still tool reports them; software drawing)

| tier, view | samples | draw calls | draw calls a sample | triangles a sample R4h → R5 | seconds R4h → R5 |
|---|---|---|---|---|---|
| rough, approach | 1 | 524 | 46 | 103,355 → 110,125 | 18.64 → 17.90 |
| rough, court | 1 | 511 | 45 | 103,343 → 110,113 | 6.64 → 6.89 |
| film, approach | 16 | 1,229 | 46 | 103,355 → 110,125 | 22.69 → 23.23 |
| film, court | 16 | 1,201 | 45 | 103,343 → 110,113 | 11.96 → 13.32 |

Draw calls are the same; triangles rise by 6,770 a sample (6.6 %). Seconds are one run each on a software drawer; they are not a frame-rate. The costs were taken before the rim-light correction, which changes one shader line and no geometry (STATED). No headset or real graphics card was used: UNKNOWN there.

## 5. Controls (MEASURED)

- `camp.test` and `ramp.test`, 1360x765, on the final code: byte for byte the baseline files (camp `351f0083…341a`, pixels `cb83810d…a2e8`; ramp `96f5fd94…e395`, pixels `b67e63d2…2a3d`).
- Both switches off equals R4h: section 1.

## 6. Collision (separate branch; whole text `reports/front/round5-bent-fix.md` on `agent/front-bent-fix-r5`)

A reversible patch file limited to the two named bent canyon solids (`src/scenes/colliders.ts`, +14/−4, sha256 `7ddf4c44…f8bf`; `git apply --check` exit 0; undo `git apply -R`). It was applied only in my working tree, uncommitted, to make a test build, then reverted.

- MEASURED, real browser walk from the camp start, walking and running: pressed into each bent face 5 m from the bend, without the patch the centre ends 2.547 to 2.654 m inside drawn rock; with it, held 0.200 m off the face (body radius 0.2 m), all four cases. Centre line camp → mouth → bend → court mouth → back: all 15 legs reached in all four runs.
- MEASURED, engine test: 264 colliders, 2 differ; no camp or creature collider changes; of 7,306 seeded points on camp ground none changes; camp start to court mouth and back is the same tick for tick with and without.

## 7. Failed views, and what went worse, plainly

- Two stations failed as views, the same in R4h and R5 (identical files): approach from z 20 and return from z 11 show two flat fields and no floor. From z 18 a flat red slab fills the right half of the frame, in R4h and R5 alike (the two files differ only in what shows past it). Looking out from the court, the slot reads as two flat faces. Cause UNKNOWN; not looked into; it is in R4h, so not R5's doing.
- The course over the door still reads as one beam, not chipped blocks. The rock above it is soft and blurred, warmer than the key's, and goes orange higher up.
- From z 13.5 on the walk in, the lit rim reads as two pale smooth posts, not broken rock; the breaks show only close to.
- "Sun-catching" rim: it is not the sun. The drawn sun leaves both rims in shadow; the warmth is a drawn light off the court. From the court side it is a pale band on the wall, flat.
- Shadow still drawn, not computed. Right court wall still saturated red. The orange strip on the left wall is unchanged.
- Foot ledges and stones have no collider; they lie within the body's reach of the wall line only.
- The stills in heartbeats 3 and 4 were made before the rim-light correction. MEASURED after it: court view byte for byte the same; approach view differs in 8,501 of 4,161,600 pixels by at most 10 of 255; material-only approach in 1,085 of 1,040,400 pixels by at most 1. The clay still was made before it too; the correction changes no geometry (STATED).
- Collision: the patch reads two solids by name and stops working silently if a name changes; the other eight turned solids stay as they are. Browser steering polls, so browser runs are not tick-identical; software drawing ran slower than real time. My first heartbeat said 17 legs; it is 15 legs and 2 presses.
- Material only and form only were viewed at half size, not full.

## 8. Not reached

- A headset session; a recorded moving walk; the walk through the door.
- Browser presses at stations other than 5 m from the bend.
- Crisp faceted chips as in S02; a computed shadow.
- Why the outer slot views fail.

## 9. Gates (exit codes, MEASURED)

- `agent/front-form-r5` at `57aa6515`: typecheck 0; `npx vitest run src/world/front` 0 (2 files, 8 tests); build 0 (code `ca58d7c88038`); dist-check 0.
- Every still and frame job: exit 0 (`final.log`, `final2.log`, kept in the ignored work folder).
- `agent/front-bent-fix-r5`: `bentFix.test.ts` 0 (4 tests); four browser walks exit 0.

## 10. Stills (unmarked; proof-only branch `agent/front-quality-r1-proof`, folder `proof/front_r5/`)

| File | Bytes | sha256 | Shows |
|---|---|---|---|
| `r5g_pairs.png` | 2063955 | 6d68a482d6c8d2172b0f5a8ac5eda8ac410f5037f755ce1763ed9621024f0f69 | R4h left, R5 right; approach above, court below |
| `r5_form_mat_pairs.png` | 1870995 | 6598f4cab4a2da452cc1ad87e65fa65f57da2e87f80a36c7d4fcfd87303e2447 | form only left, material only right; approach above, court below (half size) |
| `r5g_s02_pair.png` | 2172097 | 480e3ce3c5312ecd6851eea509d46979fe28c731557ffda15edd872034c8e9e3 | S02 key left, R5 approach right |
| `r5x_clay_pair.png` | 356488 | 1dfc4e3cf3d7a64faf14b704dda7c1bfc3039d5354aab550824d964d383b3f71 | court view in clay, R4h left, R5 right (form) |
| `r5_walk_approach_strip.png` | 1574733 | 377d7df0dea484a3835d610ce3ad3e28cda5c23e3cef3732e81d139c4164ae63 | walker's eye to the door from z 13.5, 10.6, 6; R4h left, R5 right |
| `r5_walk_return_strip.png` | 787708 | 9d2aa0745d8e26a8db1ac9dc62e9a25e696a9a137cbd47e93350df4224d4d17f | walker's eye looking out from z 2.5, 7.5; R4h left, R5 right |
| `r5_lintel_rim_pairs.png` | 1001746 | dc24431109242a6f5a8244178a14fcfc884a4e8a5b722db8ccb9c2527dd0a0ca | from z 3 up at the lintel (above), from z 8.5 at the right rim (below); R4h left, R5 right |
| `r5_failed_views.png` | 185934 | 12e898ac71027a076e26091be95f76309b6325e17ecbce2c3d8a59f8616be141 | failed views, R5 (R4h files identical for the first two): from z 20 in, from z 11 out, from z 18 in |
| `r5g_exterior_front.png` | 1705847 | c0876d42afd181ba8537ff494b697d7db779bea9d7ec1183f97ef93091f121d6 | R5 approach, 2720x1530 |
| `r5g_front_test.png` | 2501008 | 6b81133a133375806ffe2ccb49fc4c69144061055cc2d03bc8aab5d66f84d328 | R5 court, 2720x1530 (same file as `r5x_front_test.png`) |
| `r5x_front_test_clay.png` | 936558 | 7dfce9e910bc7808c752c9ace485730e02d39a172cf8a446116f950307a205d1 | R5 court in clay, 2720x1530 |
| `r5form_exterior_front.png` | 603228 | ad77da58482be24b5038ef5aa5d65ca646d10441edbbb6121b2b936738cac29c | form only, approach, 1360x765 |
| `r5form_front_test.png` | 870544 | c3447335cfb8837e46b9c1aebd16e8f637baa29fa4bc12ac86921da6fdda5303 | form only, court |
| `r5matg_exterior_front.png` | 610250 | f164854dbedd18beb6524d00b7716f5e58bee3c6accbd446829de2faa1c6bf45 | material only, approach, final code |
| `r5matg_front_test.png` | 870211 | d76a26d2f9e74fa657e01a9fce07c9ad1b92323a83f27b6ac50c35f1b4835756 | material only, court, final code |
| `r5off_exterior_front.png` | 1618183 | 23758e879d8b269688272cdf86ae15328305e812551e54073f1bc0921f40413c | both switches off, approach: same file as R4h |
| `r5off_front_test.png` | 2454702 | ee576fd92baa1e243db46b46e8670dcc36922f85f23937c3319e68c287d5be49 | both switches off, court: same file as R4h |
| `r5g_camp_test.png` | 734218 | 351f00835a56c15b1569e6db5fe16a455df98e9050eb6bd974e556bcc6dd341a | neighbour, final code |
| `r5g_ramp_test.png` | 1285422 | 96f5fd94fcf9048b15040a89b4e493abdac02e87bf29ae0a4acf704a0863e395 | neighbour, final code |
| `r5_walk_run_press_pairs.png` | 271318 | c8ce4b049d140088b7983d3af09107b82d07b121b2c72065976b94c11fb6ebaf | browser walk, running, pressed into the bent faces: without the patch left, with it right |

R4h originals stay in `proof/front_r4/`. No main write, no sound, no paid call, no score, no deployment.

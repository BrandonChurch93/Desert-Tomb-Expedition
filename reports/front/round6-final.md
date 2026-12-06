# final

Front, round 6 (entrance). State of the unit: stand-in; the round-6 work is staging in code. No row changed, no state promoted. This report is over 250 words; the mail carries the short form.

Branches (R5 `agent/front-form-r5` `c30ba62c` and `agent/front-bent-fix-r5` `72008fa9` are as they were; R6 descends from the R5 tip):

| Branch | Tip | Holds |
|---|---|---|
| `agent/front-stones-r6` | art `94994e0a`, then this report | part-1 report `reports/front/round6-eye-positions.md` (`d4fb1de3`); art only inside `src/world/front/`: `r6.ts`, `stones.ts`, `r6.test.ts` (new), `forms.ts`, `shade.ts` |
| `agent/front-quality-r1-proof` | `51cb50ca` | stills only, folder `proof/front_r6/` |

Not edited (STATED from the diff: five files, all in `src/world/front/`): the two installed canyon contacts, the centre walk, camp, ramp, `FRONT_SUN_DIR`, both film cameras, the door, the figures. No main write.

## 1. The obstructed eye positions (whole text: `reports/front/round6-eye-positions.md`)

- MEASURED on unchanged main `cfc01721` built alone, real walking camera and artist's path at the same stations: the first drawn surface at z 20 (0.163 / 0.196 m), z 18 (0.284 / 0.331 m) and z 11 facing out (0.991 / 0.939 m) is the camp unit's `camp_canyon_cliffs_hero`, world transform the identity on both paths; eye height 0.45 and near 0.05 agree; the angle differs (43.0 against 54.9).
- Reading: not a camera fault; actual penetration by the camp's cliff mesh across the centre line in three bands (z about 11.9 to 13.9, 17.7 to 19.9, 22.5 to 22.8). Not the front module, not round 5 (the R5 build measures the same).
- This fault is still there in R6: it is the camp's mesh, and it is the subject of the separate route-repair job.

## 2. The stones (one switch, `FRONT_R6_STONES` in `r6.ts`)

- Form (STATED): 123 separate convex stones, each a block with corners knocked off at random, leaning and turned, set to overlap: a field over the door (x ±2.3, y 4.4 to 9.9), a panel each side of it (red, the cliff's own), a broken ledge course, and two columns of dark blocks at each rim of the slot's court mouth. The wall's own rim stands back 0.42 m behind the rim stones (none past run 11.7).
- Local material response (STATED): colour by vertex for each stone: its own tone; paler fresh faces where a facet lies along none of the block's faces; sand lodged on tops; darker under-faces and feet; shade painted where another stone stands between the place and the sun (tested by ray against the other stones' hulls, with `FRONT_SUN_DIR` as it is); the rock behind the stones 50 % darker, so gaps read as joints.
- The drawn rim light of R5 is cut down, not broadened: gone 1 m into the slot, at most 0.55 of its R5 strength on the court side.
- MEASURED (`r6.test.ts`): 14,733 triangles a seed; no stone point nearer the centre line than 1.270 m (wall line 1.25); no stone that reaches below y 0.95 stands further into the court than z 9.820 (the body's edge reaches 9.8); lowest stone over the door y 3.882; same seed, same stones. The stones are joined into the cliff's one mesh: no draw call added (see costs).
- Two faults found by the gates and cut back before the commit: the first trial went over the rough triangle budget (208,938 against 200,000) and let a low rim stone reach z 9.58.

## 3. Fixed views (MEASURED by code; mean sRGB of fixed regions, approach view at 2720 px)

| | R5 | R6 | S02 key (own region, earlier measure) |
|---|---|---|---|
| cliff over the door, x 1180..1580, y 40..400 | (159.5, 98.1, 42.5), luma spread 23.8 | (127.4, 79.5, 36.8), luma spread 32.3 | (228, 165, 112) |
| course over the frieze, x 1180..1580, y 440..480 | (160.3, 91.3, 33.4) | (159.0, 90.3, 32.9) | |
| slot wall left / right | (18.4, 11.0, 10.8) / (21.2, 12.9, 12.6) | (18.4, 11.0, 10.8) / (21.1, 12.8, 12.6) | |
| pixels under 16 luma | 54.1 % | 59.4 % | |

What the pictures show (the pictures decide):

- `r6_pairs.png`, approach: R5's two pale smooth posts at the slot's rim are gone; in their place stand dark, stepped blocks with a broken outline against the lit court. Over the door, where R5 had one soft pale face, there are pale blocks of mixed size with dark joints and lit edges; a grey column of them on the left stands in shade, a red column on the right in sun.
- `r6_pairs.png`, court: only the lowest stones show, along the top edge of the frame, with dark undersides; the rest of the frame is as R5.
- `r6_s02_pair.png`: the key shows one rock face, cracked and weathered, pale and sunlit; ours shows a stack of separate blocks, darker and more orange. More broken than R5, but a different kind of thing from the key.
- `r6_clay_pair.png`: the court view in clay, R5 left, R6 right: the form alone.

## 4. A real moving walk (MEASURED; live mode, rough tier, 960x540, the page's own walking camera)

- The walker was run by the browser's own keys from the camp start through the mouth and the bend to (0, 17.4), then down the slot into the court, round before the door and back out: (0, 10.5), (0.6, 7), (0, 3.2), (−0.8, 6.5), (0, 10.5), (0, 17.4). Every leg reached. A frame was taken about every 6 ticks while the walker moved: 69 frames, unmarked.
- The same walk on the build with the switch off (R5 as it was): 115 frames.
- `r6_walk_strip.png`: 10 pairs of frames at the nearest places on the two walks, R5 left, R6 right. `r6_walk.mp4`, `r5_walk.mp4`: the frames in order (they are frames taken during motion, not a screen recording; software drawing ran slower than real time).
- What the frames show: on the way in, the stones over the door show above the lintel from the slot and pass out of the top of the frame by the court mouth; in the court the frames are as R5. Looking back out from the court, R5's two pale smooth posts at the slot's mouth are stacked blocks in R6, still pale where the court's light reaches them. Further out, both walks show flat orange fields where the camp's cliff stands across the eye (section 1); R6 does not change that.

## 5. Costs (MEASURED, 960x540, as the still tool reports them; software drawing)

| tier, view | samples | draw calls | draw calls a sample | triangles a sample R5 → R6 | seconds R5 → R6 |
|---|---|---|---|---|---|
| rough, approach | 1 | 524 | 46 | 110,125 → 125,066 | 17.90 → 18.17 |
| rough, court | 1 | 511 | 45 | 110,113 → 125,054 | 6.89 → 6.59 |
| film, approach | 16 | 1,229 | 46 | 110,125 → 125,066 | 23.23 → 23.41 |
| film, court | 16 | 1,201 | 45 | 110,113 → 125,054 | 13.32 → 12.04 |

Draw calls are the same as R5; triangles rise by 14,941 a sample (13.6 %). Seconds are one run each on a software drawer; they are not a frame-rate.

No headset or real graphics card was used: UNKNOWN there.

## 6. Controls (MEASURED)

- `camp.test` and `ramp.test`, 1360x765, on the R6 code: byte for byte the baseline files (camp `351f0083…341a`, ramp `96f5fd94…e395`).
- Switch off, full size: both stills are byte for byte R5 (`c0876d42…21d6`, `6b81133a…d328`).
- R5 itself: branch tips unchanged; R5 proof stills untouched.

## 7. What went worse, plainly

- The stones read as stacked blocks, a dry-stone wall. S02 has no such wall: it has a living rock face with cracks and chipped beds. This answers "broken, overlapping stone shapes" and loses likeness to the key in kind.
- The face over the door is darker than R5 (127 against 160 in red; the key is 228): the joints and the darkened rock behind take light away.
- The left column over the door is grey, not warm: it stands in the drawn sun's shadow and takes the sky's fill.
- The blocks are convex and still box-like; the breaks are facets on corners, not cracks through a stone. The shade between stones is painted by vertex, so it is soft and coarse; it is not a computed shadow.
- In the court view almost nothing of the work shows: the stones start at y 3.9 and the frame's top is just above the lintel.
- The rim stones have no collider. They stand outside the wall's line (MEASURED), so a walker cannot reach them; nothing stops a hand.
- The obstructed positions at z 20, 18 and 11 are not cured here; they are the camp's mesh.
- An older camp still of mine named `r6_camp_test.png` (camp look, round 6, Dec 5) lay where this round's neighbour still was written. It was copied aside before the job reached it and put back; this round's neighbour stills are named `r6f_…`.
- The R5 (switch-off) walk has 115 frames against 69 because my steering overshot two marks: at the court mouth the walker turned about between z 10.29 and 10.81 twelve times before the leg was given up (MEASURED from the track: it moved 0.52 m between readings each way, so it was not stopped). The two walks are therefore not frame for frame the same; the strip pairs the nearest places.
- The walk is at the rough tier, 960x540; the fixed views are at the film tier.

## 8. Not reached

- A headset session; a screen recording at real speed; the walk through the door.
- Cracks within a stone; a computed contact shadow; a rock face like the key's (one face, cracked) rather than blocks.
- Form only and material only apart: R6 has one switch for both.
- The same moving walk at the film tier.

## 9. Gates (exit codes, MEASURED)

- `agent/front-stones-r6` at `94994e0a`: typecheck 0; `npx vitest run src/world/front` 0 (3 files, 11 tests); build 0 (code `632341949fd8`); dist-check 0 (PASS).
- Every still, cost and walk job: exit 0 (three full-size stills, two neighbours, four cost stills, two switch-off stills, two walks; logs kept in the ignored work folder). The switch-off build was made in the working tree and put back; the tree is clean at `94994e0a`.

## 10. Stills (unmarked; proof-only branch `agent/front-quality-r1-proof`, folder `proof/front_r6/`)

| File | Bytes | sha256 | Shows |
|---|---|---|---|
| `r6_pairs.png` | 1792745 | 2612d763577d8d3f45e3ec4bb165e2ad9e08ab0a28080bc7c5a831b145d68cb9 | R5 left, R6 right; approach above, court below |
| `r6_s02_pair.png` | 2172193 | 464f522e086a7e96c5c6b9807e2acb8917c2d1008589159afe5c7c4dab77fb93 | S02 key left, R6 approach right |
| `r6_clay_pair.png` | 330677 | fca4657177f85dabd4ec88d1dc72ca2ddab0a076f119af2417eaba701d527072 | court view in clay, R5 left, R6 right (form) |
| `r6_walk_strip.png` | 3036773 | 3fbfa283cbdd5dbd40a3297fc8ff49074c3b98c3ad68bd77d0f470a8f6aaf3b1 | frames taken during the moving walk at the nearest places, R5 (switch off) left, R6 right, in the order walked |
| `r6_walk.mp4` | 1138186 | bc12cf117fe8bb6984701bddb162f7c455986331007ae33ce340cc74c7dff344 | the R6 moving walk, its frames in order (6 a second) |
| `r5_walk.mp4` | 1611119 | 7332556d24b0b09b0247fb507399509d65bedb8ea95130c5d2c7e56c983bd66c | the same walk with the switch off (R5), its frames in order |
| `r6_exterior_front.png` | 1697799 | 0b69af5859b0980a693a789fb176683f9abf597abd72c58495271ea90e2ca031 | R6 approach, 2720x1530 |
| `r6_front_test.png` | 2503385 | f4b1f1fcea96506f2f0308b014fd249668083c737067378bb567311e2bb46939 | R6 court, 2720x1530 |
| `r6_front_test_clay.png` | 936628 | ad975fe2f14618095886bffea12463ebceaf4b2147096c4dd580483c433308d7 | R6 court in clay, 2720x1530 |
| `r6off_exterior_front.png` | 1705847 | c0876d42afd181ba8537ff494b697d7db779bea9d7ec1183f97ef93091f121d6 | switch off, approach, 2720x1530 |
| `r6off_front_test.png` | 2501008 | 6b81133a133375806ffe2ccb49fc4c69144061055cc2d03bc8aab5d66f84d328 | switch off, court, 2720x1530 |
| `r6f_camp_test.png` | 734218 | 351f00835a56c15b1569e6db5fe16a455df98e9050eb6bd974e556bcc6dd341a | neighbour, R6 code |
| `r6f_ramp_test.png` | 1285422 | 96f5fd94fcf9048b15040a89b4e493abdac02e87bf29ae0a4acf704a0863e395 | neighbour, R6 code |
| `main_eye_pairs.png` | 375316 | bcd27980dabfc2fb51011bfecd107138ff18e119c57e5c6486775e1630ca691b | part 1, unchanged main: walking camera left, artist's path right; z 20 in, z 18 in, z 11 out |

R5 originals stay in `proof/front_r5/`. No main write, no sound, no paid call, no score, no deployment.

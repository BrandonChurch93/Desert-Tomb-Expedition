# final

Canyon R6, loose rocks of Area 2: drawn footprint against real collision, on the keyboard. Received 09:46 MT, limit 11:46 MT. About 1,100 words with the tables and hashes, well over the usual 250. Each claim is MEASURED unless marked STATED or UNKNOWN. Brief saved word for word: `out/work/canyon_r6/brief-canyon_r6-01.md`.

## answer

- The drawn rocks and their collision agree. Every stop on the keyboard was at a rock that is drawn there, with 0.02–0.06 m of air between the walker's body and the drawn rock.
- No contact fix and no sand fix is necessary for agreement. None made. No code changed.
- Why it reads as a snag (STATED reading of the measures): the rocks leave 0.68 m of the 2.1 m slot open to the walker's centre; a box's flat face stops a head-on walker dead, with no slide; and at the stop the rock is under the picture's lower edge.

## which rock

UNKNOWN. No record of the burial trial's snag in Area 2 reached me (looked on `agent/burial-r6-jackal-door` to `991983c7`; its failed-trial receipt is about the burial chamber). So all eight loose rocks were measured; rocks 5, 6, 7, 8 stand in the slot's mouth (z 10.4–11.7), rock 6 nearest the route's middle.

## drawn footprint against collision (build `57d1f4d48d94`, mesh `front_loose_rocks_hero`)

- Collision: each rock is an upright box from `world/layout.json`; the walker is a round body of radius 0.2 m. All eight boxes stop it, the 0.18 m tall one too.
- Each drawn rock is centred on its box within 0.01 m (rock 6: 0.03 m).
- Boxes 3.59 m²; drawn rock in the walker's band 2.56 m²; drawn outside every box 0.026 m². The difference is the boxes' corners: the rocks are rounded.
- Standing against a box, air to the drawn rock: median 0.04 m, largest 0.28 m at a corner. Deepest the body can enter a drawn rock: 0.06 m (rock 6's drawn end reaches 0.12 m past its box in z).
- Sand under the rocks rises at most 0.09 m above the floor; it buries no part of a rock that the body meets.
- The finished rocks are the same at every measured point on older main (build `787af9e4252e`) and at film tier.

## keyboard lanes (real keys, live page, W held on a straight line; start within 0.05 m of the lane)

| start x | walking in | walking out | running |
|---|---|---|---|
| −1.0 | stopped at rock 8 | not run | not run |
| −0.8 | slid past rock 8, stopped at rock 6 | stopped at rock 5 | not run |
| −0.6 | stopped at rock 6 | slid past rock 5, stopped at rock 6 | not run |
| −0.4, −0.3 | slid to x −0.20, passed | slid to x −0.20, passed | −0.3: passed both ways |
| −0.2, −0.1, 0, 0.3 | passed, no slide | passed, no slide | 0: passed both ways |
| 0.5 | slid to x 0.45, passed | slid to x 0.45, passed | passed both ways |
| 0.8 | stopped at rock 7 | stopped at rock 7 | not run |

- At all seven stops on my branch the centre stood 0.20 m from the box and the body 0.02–0.06 m from the drawn rock.
- Open lane for the centre at z 10.8–11.0: x −0.20 to 0.48 by the boxes, measured on the keys as −0.20 to 0.45. The route's middle, x 0, passes both ways, walking and running.
- Older main, four lanes (−0.4, −0.2, 0, 0.5), walking: same results.
- Three pictures taken at a stop, looking the way it walked, show sand at the foot of the picture and no rock where the walker is held; the same stops looking down show the rock at the feet.

## art, kept separate

The two views were drawn again in the page's first capture state, film tier (STATED: I take that state as the brief's "daylight"). Correction: my R5 return pictures were drawn after `front.test`, in its brighter light, and the R5 report did not say so.

- Round 4 against candidate: inward, no point differs by more than 2/255. Return, 6671 points (0.64 %) differ; 95 % of them lie where the first surface is `camp_sand_terrain_court` (0.6 % of the view, mean colour (196, 113, 36) to (200, 131, 52)), the rest beside it.
- Against S02 and `kit/04-LOOK.md` (item 10; "the canyon walls and the near sand are almost black"), round 4 and candidate alike do not match in light:

| | darker than 40/255 | lowest third, luminance |
|---|---|---|
| S02 | 63 % | 40 |
| inward | 21 % | 92 |
| return | 48 % | 122 |

- What the pictures show: S02 has near-black walls, a lit tomb front, long shadows, one pale rippled sand. Ours show orange-brown walls, no long shadows, and a floor in two flat tones with a hard edge between them: `front_canyon_court_ground` (187, 84, 14) and `front_sand_drifts_hero` (190, 143, 68).
- Both meshes and the light are outside my paths, and a remedy would be the floor or lighting change the brief rules out. None made.

## kept fixed

No file changed but reports. No cliff point, collider, fog, light, camera or walker change. No gates run, since no code changed. Probes: lanes on my branch exit 0, lanes on older main exit 0, three scans exit 0, two art draws exit 0.

## not reached

- The burial trial's own record of where it snagged.
- Lanes at film tier (only the rocks' shape was compared there); slanted approaches; running lanes beyond three.
- Any fix, test or patch. If the lane is to be widened, that is a change to `world/layout.json` and the rock art together, not mine to make.

## what went worse, plainly

- Check-in 1 measured the blockout rocks, which the page shows only for its first 12 s; corrected in check-in 2.
- Two lane runs were thrown away, about 20 minutes, both my probe's faults (wrong facing; turns finer than a mouse step). Kept under `out/work/canyon_r6/keep/`.
- A whole-repository fetch filled the disk. About 170 MB free; no build fits.
- My R5 return pictures were in `front.test`'s light, unsaid in the R5 report. The R4-to-candidate difference is the same 0.64 % in either light.

## evidence, `agent/front-quality-r1-proof` at `a21df60f7446f239ca869641cd9fe652bb442055`, `proof/canyon_r6/` (53 files)

| path | bytes | sha256 |
|---|---|---|
| `MANIFEST.sha256.txt` | 6916 | `6f7cec88c240b2e2193a2960c70ebb87d52a00633df3a0c0298a667dba3de03c` |
| `measures/lanes_rc.txt` | 2935 | `520782dff7c07109309f5ca15417c65192055fe472b8ecf9c5173dde116e4d68` |
| `measures/lanes_main.txt` | 1087 | `bc25ed64e7830ce2adb70f10b17349f0b7f1dde8a2c026a72d0993f04abc0dd9` |
| `measures/footprint_rc_finished.txt` | 1975 | `17a30097776ae24d10a3cc7c6bed783218b142ed89ce9740b9c7e3ec2f17f953` |
| `measures/walker_zone_rc_finished.txt` | 1809 | `2b31fbd702dd6aa856bbb50417f0301dfe41c821f8c9e6ba01bf3c56e0449a07` |
| `measures/finished_rocks_same.txt` | 461 | `16d4408cd4049d15db192bb217484f74bf89ff39aa328e31ce89a0a8d443d823` |
| `measures/art_light_measures.txt` | 1053 | `da90336d3cbd3dea50e8e502540fa466e89ea1b67e6864f2ab449967f2aad55c` |
| `measures/art_first_mesh_and_colour.txt` | 2632 | `87b5c08aca02c565123e19189c9a0ad3af7ac70b5195b6f36a37b7f5096576ae` |
| `sheets/stopped_in_walk_x-0.6_ahead_and_down.png` | 793916 | `d4ee70af263c8d023583eeaaf738aadb5d052db11b3a3dbe4c5a32244bfc9c64` |
| `sheets/stopped_in_x0.8_and_out_x-0.6_ahead_and_down.png` | 1252205 | `05fa6cb29a2f774d7ec39c9b62f13160a2efeefd509511194db9da62f2af4036` |
| `art/art_inward_run16_S02_r4_candidate_first_state.png` | 1045866 | `1e05a7765779e226dc6509eb87bc877e60ccfc1b9513589727ed4ffdbfbccdf8` |
| `art/art_return_run4_S02_r4_candidate_first_state.png` | 968754 | `91b50ef7a9f12d5211ef4ba110c09ffe37ea64c38acc904b34b652ae320fef62` |

Rows stay `stand-in`. Nothing promoted.

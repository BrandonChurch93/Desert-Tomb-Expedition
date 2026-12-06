# Front quality round 1: clay checkpoint

Branch `agent/front-quality-r1`, from shared main `87c5db46`. Row stays `stand-in`. The work is staging in code.
Nothing is promoted. No licence line. Written 21:36 sandbox clock, Dec 5 2026. Over 250 words.

## Exact camera (MEASURED, `src/core/engine.ts`, `PHASE4_CAMERAS`, view `front.test`; not changed)

- position [0.0, 0.95, 9.4], look-at [0.0, 1.05, 0.55], vertical field 44.0 degrees, 2720x1530, film tier, clay
  by the suffix `.clay`.
- It is not the layout's S02 camera ([0.043, 0.45, 16.882] to [-0.136, 0.585, 6.885], 32.71 degrees). S02's dark
  canyon walls stand between those two places, so they cannot frame `front.test`.

## Stills (proof-only branch `agent/front-quality-r1-proof`, commit `4cd77d11`, never merged)

| path on the proof branch | bytes | SHA-256 of the original |
| --- | --- | --- |
| `proof/front_r1/base_front_test_clay.png` | 801474 | 46e84ef9368a831360b2d617a430f5d95ab48c40775533968180581eb382c604 |
| `proof/front_r1/base_front_test.png` | 2682270 | 8f1e91c3dbee50606bed5017823e5e14680a34956370c5b36f8fc6c545346ed2 |
| `proof/front_r1/r1_ckpt_front_test_clay.png` | 1230716 | 9784b8a7c74c18870c48093b6dcf315b5aa202ce0a9e60240de41bd01552b267 |

Originals: `out/work/stills/` under the same file names. The two `base_` stills are the unchanged shared entrance
at `87c5db46`. S02: `references/approved/Desert Tomb Expedition - SR2 02 Tomb Front - 2720x1530.png`,
SHA-256 f33dfd62b5033e336ac2eaaed3f2a052fa70517083a6699ac6962a30ae97481d (MEASURED, matches the attachment).

## Largest form faults of the baseline, against S02 (STATED, by eye, side by side, unmarked)

1. No rock. The facade is a free slab against open sky: no court walls, no cliff over the recess.
2. Guardians are slender figures, arms held apart, hands in the air, a full ring of spikes behind the head.
   S02: heavy blocks about 1.5 m across the shoulders, forearms on the thighs, a close cap with side flaps,
   a half fan of flat rays.
3. Facade is two plain piers under a heavy overhang. S02: splayed weathered flanks, a plain wall with a plainly
   cut doorway, a star frieze under a low rock lip.
4. Sand is one smooth mound. S02: the drift banks to the right and buries the right figure to the lap; the left
   figure's legs stand clear.

## What the new clay still shows

- Two seated figures of heavy build, sloping shoulders, arms close to the trunk, hands on the knees, a cap with
  side flaps, a half fan of rays behind each head. The left one's legs show to near the feet; the right one is in
  sand to the lap.
- A flat carved wall with a star frieze of eleven stars, the doorway an opening cut 16 cm into it.
- Fractured rock at both sides and above, and the court's two walls.
- Sand that rises from left to right.

## How (all inside `src/world/front/`)

- New `forms.ts`: four meshes built in code (guardians, carved face, rock, sand). `index.ts` adds them and hides
  the first stand-ins they replace and the hero file's figures, facade and drift.
- Kept as they are: the hero door slab and its motion, the seal socket, the loose rocks, camera, layout,
  collision, light.

## Known misses at this checkpoint (STATED unless marked)

- The door slab is the hero file's: three nested mouldings and a spiked sun. S02 has a plain slab with a ringed
  disc. Not touched, by the brief.
- Figures still read as built from tubes: the arm stands apart from the trunk by a seam, the chest is nearly flat,
  the rays are round rods where S02 has flat slats.
- Rock is fractured but soft between the breaks; level beds do not read in clay.
- The left hollow in the sand is lower than the walker's floor (by up to about 0.8 m by the code; not yet measured
  in the scene). A walker there would stand above the drawn sand.
- A thin upright rod shows at the right figure's chest in both the baseline and the new still. UNKNOWN whose it is;
  not mine, not touched.
- No canyon walls yet (entrance first).

## Gates so far (MEASURED)

- `npm run -s typecheck`: exit 0. `npx vitest run src/world/front`: 5 tests, exit 0.
- Triangles of the unit by its own count before the last sand change: rough 58,502; preview 119,360; film 206,056
  (over the 200,000 limit). The sand's mesh was then made coarser and the unit's test holds again; new counts
  come with the final report.

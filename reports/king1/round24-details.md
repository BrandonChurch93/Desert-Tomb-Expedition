# King 1, round 24: details

Mountain Time, Saturday December 5, 2026. Each claim is MEASURED, STATED or UNKNOWN. Rows stay `stand-in`. Nothing here says the king or his look is reached.

## Where things are

- Work branch `agent/king1-robe-crown`. `origin/main` merged at the round's start (`7b8e2001`, main then at `a4281dcf`); main has since moved on and was not merged again.
- Shape and installed files of the stills: `33c32fe9` (shape `5107d95a`, `2a55aae7`, `c5a2612a`, `d6b5c9ff`; installs `6b08e0ed`, `61fa2c40`, `33c32fe9`). Later commits hold reports only.
- Files changed since the merge (MEASURED, `git diff --name-only 7b8e2001..HEAD`): `pipeline/kings/king1/shape_king1.py`, `public/assets/gallery/bay1/` (the king's glb, three maps, manifest, sheets, five fire sheets), `reports/king1/`. No loader, no shared gold, no lens, no scene exposure, no other king, no `surface.ts`, no file importing `bpy`.
- `left_1` in `surface.ts`, unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

## Proof, by git (pictures only, never merged; no history rewritten)

- `agent/king1-proofs-round23` = `5a311a546fffecb154e2e8f1d32b3fda4a15c7a2`
- `agent/king1-proofs-round24` = `agent/king1-proofs` = `51534774b53e02910c9dd1c1a12c1c7b52717e32` (earlier proof commits `2767f2da`, `5ce7002d`, `5a311a54` are its parents, kept)

Each sha256 below was read back from git and equals the file in place (MEASURED). All 2720x1530, unmarked.

| path | bytes | sha256 |
|---|---|---|
| proofs/king1/round23/k1_r23_final_look.png | 5,691,412 | 47683c4b130ea9b2cadf1461f44bffa6142718ac642d474a17f55e40970082ee |
| proofs/king1/round24/k1_r24_clay_TD_front_profile.png (checkpoint, from `6b08e0ed`) | 3,525,324 | b027643e3993b72f8781dc8146e4a95c43fa45763c8d40aab562dde1f15d12db |
| proofs/king1/round24/k1_r24_final_clay_TD_front_profile.png | 3,526,162 | 61c19b8e41d81b5d12cd772b9b8bcf3ca8c742a0acc299880e00ae5049971b99 |
| proofs/king1/round24/k1_r24_final_clay_hands.png | 1,325,352 | d262870d7278c97b13eb205dcceda8168f2924e1455acafc4a61b9d806e0e7b1 |
| proofs/king1/round24/k1_r24_final_film_TD_front_profile.png | 4,301,325 | e0dc130a934f681e65fbd5d0fe1de86581860bd52e06b53b4d7a35298c47f25b |
| proofs/king1/round24/k1_r24_final_film_front.png | 6,107,891 | 4ece757d6a672d8b11bbd92da8d5e9f8cabc122ad9cb446c85035aa0a554172e |
| proofs/king1/round24/k1_r24_final_film_hands.png | 3,752,043 | 620dd2419acf265e5f7794567a294a7ed5cec2dbde227a2a5b3951539a64e358 |

The comparisons read left to right: T-D, mine from the front, mine in profile; heads above, faces nearer below. Baseline camera not moved.

Stills kept in place only (`out/work/stills/`, not sent), sha256:

- k1_r24g_clay_front.png a2b76778cbd709c93d9609f6c92fa2a48e4f0bc20b1dcd8a36fc612ccd7c2e95
- k1_r24g_clay_head.png 0f8b2882d96df1ea53dcfecb5365ee7dad1a28ea68e10a77d36d3d586db50992
- k1_r24g_clay_headside.png a94cfe640f56cbf318ee6165b24cf474c9b6eb184fec245851ddcec0c0eb9d06
- k1_r24g_head.png ae95e9ff66f1b8dce396b9caa6d4711f149c6cacd118f3edd40674ecb00159a6
- k1_r24g_headside.png 995cf09054c728b494e7be3d0715baf50be1b01fae70c28eafbd1e1d4211c4e9

All round 23 originals are kept; nothing was remade or removed.

## What was shaped (all in `shape_king1.py`)

- Lid: the ball under the lids is one low dome (`EYE24_DOME`), each lid has its own edge with the ball stepped behind it (`EYE24_EDGE`, `EYE24_STEP`), the rim's points sit on the almond, the brow is softer.
- Under the nose: MEASURED cause of the two flat planes: 229 points drawn to one pole per nostril, edges to 36 mm. They are now laid out evenly inside their outline (`NOSE24_SPREAD`), each nostril a soft dimple (`NOSE24_DIMPLE`): longest edge 19 mm, no backward triangle.
- Nose in profile (the lead's 9:46 note): MEASURED on the middle line the ridge lay flat from the brow and then rose 26 mm in 30 mm to a ball on its end. Now a straight ridge with a round end (`NOSE24_RIDGE`, `NOSE24_UNDER`), and the skin between nose and lip filled (`NOSE24_LIP`): 33 mm behind the tip, was 47.
- Low neck: the first try (scaling the width, `NECK24_LOW`) is left off and said so in the file: it thinned the throat and left the back wide. Now no point of the neck's skin passes T-D's half width at its height (`NECK24_COLUMN`).
- Jaw: chin's swell narrower, the jaw line rises sooner, less fullness on the lower cheeks (`JAW24`).
- Mouth: smaller, corners a little up. An evening of the lips' rows was tried and left off (it made the parting worse; said in the file).
- Hands: each finger as wide as its spacing all round, end joints fuller (`HAND24_CLOSE`), so the fingers lie against one another and shut the rod in. Pose, wrists and rods untouched (the rod's foot ends inside the fist, as before).

## Measures (MEASURED unless marked)

Head and neck width by height, level cuts through the shape's own triangles (`wid24.py`), metres, mine / T-D (T-D read from its sheet by code in round 23):

| height | -0.10 | -0.14 | -0.18 | -0.20 | -0.24 | -0.28 |
|---|---|---|---|---|---|---|
| mine | 0.361 | 0.313 | 0.292 | 0.299 | 0.297 | 0.348 |
| T-D | 0.354 | 0.331 | 0.306 | 0.289 | 0.291 | 0.349 |

Round 23's widths were taken from points, not cuts, so they do not compare line for line with these.

- Film, straight ahead, L* brightest tenth / darkest tenth, median: face 81.4 / 25.0, 51.6 (T-D 87.2 / 28.0, 43.8; round 23: 80.3 / 22.6, 49.3); arms and chest 73.9 / 20.4, 47.7 (T-D 88.6 / 23.2, 45.7).
- 66,456 triangles (round 23: 66,315). `king_left1.glb` 2,808,912 bytes; maps 3,820,474, 2,679,261 and 3,023,600 bytes.
- typecheck exit 0; dist-check PASS (378 files, 396,890,232 bytes).

## My reading against T-D and `kit/04-LOOK.md` (STATED)

- Clay: calmer than round 23. Lidded almond eyes with a crease, one soft shadow under the nose, a straight ridge with a round end in profile, a column of a neck into the collar, closed fists.
- Film: not calm yet. In polished gold the face is a hard mask: dark slits under heavy brows, a broad nose, a dark band over the upper lip from the walker's low eye.
- Not reached: the eyes are smaller than T-D's and show no ball; the nose from the front is a broad wedge where T-D's is a narrow ridge with clear wings; the cheek-to-jaw turn is still broader and flatter; the lips' parting is ragged close up; the forehead is tall and square under the band; the band's stones are faceted; the fists are paler and smoother than the hammered arms; a ragged edge shows where the wrists cross; nothing of the rod shows under a fist.
- `kit/04-LOOK.md` asks for hammered, polished gold with hard highlights, old and untouched, and "nothing twice". No surface value was changed this round.

## Disk (MEASURED, free MB on `/` read each second)

- Before any film still, a clay job of the same engine, tier and size (fresh build and four stills) was watched: free 2,129 MB at its start, 2,109 MB at the lowest.
- Budget set from that: each film still may take 150 MB at its peak; 1,500 MB is kept; a still is not started if free less 150 is under 1,500; the job stops itself under 1,000 MB.
- Film stills, one at a time: front (free 2,096 before, 2,082 after), head (2,082, 2,078), profile (2,078, 2,074), hands (2,074, 2,066). Lowest during the job 2,060 MB.
- No Blender ran. Git's automatic packing was off for my commits (`git -c gc.auto=0`); the round's proof pictures are about 28 MB of objects. 2,042 MB free after the last proof commit.
- No look still, no whole film, no 4K. The still tool itself prints "work.freeDiskGb asks 10 GB -- SHORT" at this level.

## The freshness check (`tools/still-fresh.test.mjs`, Task 80, unchanged)

| run | what ran beside | result | log (`reports/king1/round24-logs/`) |
|---|---|---|---|
| round 23, whole suite | my measure jobs | fails, "expected 75 to be +0", line 42 | gate_r23f_test.log |
| round 23, the file alone | nothing | 1 passed | gate_r23f_stillfresh2.log |
| round 24, the file alone, 10:19 PM | nothing | 1 passed, 214 s | gate_r24_stillfresh_alone.log |
| round 24, whole suite, 10:23 PM | nothing | fails, "expected 50 to be +0", line 42 (562 of 564 pass) | gate_r24_test_alone.log |
| round 24, the file alone, 10:27 PM | four counting loops, one per core | fails, "expected 1 to be +0", line 42 | gate_r24_stillfresh_loaded.log |
| round 24, the file alone, 10:33 PM | nothing | 1 passed, 211 s | gate_r24_stillfresh_alone2.log |

Line 42 is the first comparison: `gallery.look` drawn after `gallery.look.clay` in one engine, against `gallery.look` from a fresh engine, 128x72, film tier.

- MEASURED: alone it passed three times of three; in the whole suite or beside a busy machine it failed three times of three. It fails without any measure job of mine, and it fails by itself when the machine is merely busy, so neither my measure jobs nor the other test files are needed for the failure. The count differs each time (75, 50, 1). Six runs are few: this shows what goes with the failure, not its cause.
- UNKNOWN: what in the engine's still depends on timing or load. I did not look into the engine; the test and the engine are not mine to change.
- The suite's other failure, `src/core/fitViews.test.ts:28`, asks `engine.ts` for the text `s09.endPos, s09.endLookAt, s09.vfovDeg`, which the engine lacks. MEASURED by search: already so at the main I merged (`a4281dcf`); main changed that test afterwards (`aad794d5`). My branch does not differ from the merged main under `src/core` or `tools`.

Portable steps (Linux, 4 cores here; node v20.20.2, vitest 3.2.4; the check opens the built page and rebuilds `dist/` itself if the inputs changed):

```
git fetch origin agent/king1-robe-crown && git checkout 33c32fe9 && npm ci
# 1. alone: nothing else running
npx vitest run tools/still-fresh.test.mjs
# 2. the whole suite, nothing else running
npm test
# 3. alone, with every core kept busy
for i in $(seq 1 $(nproc)); do timeout 900 sh -c 'while :; do :; done' & done
npx vitest run tools/still-fresh.test.mjs
pkill -f 'while :; do :; done'
```

## Reports kept (unchanged copies, in the repo under `reports/king1/round24-logs/`), sha256

- budget_r24g.log 2706a79a9984b46d555a3f63b854e7b4c072bf4365c96fa50a62239cf0113e8c
- disk_r24g_clay.log 34294f9accf1491fd79daecff0a8d1b27e466e666e654f712e37853ce7e4b612
- disk_r24g_film.log 52d1c23652c2b5b473fdde0bb882061f865f101f2199e2b5820fb99ee53c3b9c
- gate_r23f_stillfresh2.log 2dac28ccfd41ba70b8343ea9bcefaea2b94b87bc66fccfb56cb7ccd483bdf092
- gate_r23f_test.log 288d7dbda5d106ba091115567054c61679af63dab5ea614fa757db6959f7644c
- gate_r24_stillfresh_alone.log 5f3e5bd2652ba2025823deec72b7f9296bb7ef2da72076c2457a5000ffcd0438
- gate_r24_stillfresh_alone2.log e69ab0a1073b039a691457835da16e5acdac412f32a3f2601eb5102b9364a127
- gate_r24_stillfresh_loaded.log b9d3eeea50532fb55c758a84ef7f6cb6e8b84b43846b037a9373896bcaa7ce37
- gate_r24_test_alone.log b237de3213185c8788b0b8324ee97fc518a33e4563dadf2749b0cbfc70b03d46
- gate_r24g_distcheck.log 1638171a52ef2db0670e7dbeb3567ff21db4722eaf880ccba9ea1ce6deaccb6a
- gate_r24g_typecheck.log b95d28d299c5052b64b914fa0bf2caa1bd9e36a1d6109469db5df59ae4215d76
- measure24.out 47ca4cbbd877368462dbad724a21502e2d5abc9072647b55fdaca58d86476f4a

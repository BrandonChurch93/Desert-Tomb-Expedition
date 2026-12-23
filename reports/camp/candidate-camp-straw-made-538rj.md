# Candidate: the straw in an opened camp crate is the open crate's made straw (Ruling 538rj; merge code 494rt by Ruling 538ro, named 494rk in 538rj)

Branch `candidate/camp-straw-made-538rj` (from `agent/camp-straw-made-538rj`), cut on the 90th merge
`join/candidate-494qr @ e32419fb75271df87fc59ffb801f0f78b3ca944c`. Code commit
`fc8eb2fb3d5306277173929e2d724c242f398c07`. `git merge-tree --write-tree` of that commit onto the 91st merge
(eb8db8f4), the 92nd (40d7aa99), the 93rd (58249213), the 94th
(`join/candidate-494rr @ 60a820013219eaa3348fd3b09b862963efd8d410`, the newest on origin at 5:23 PM MST) and onto
Hands' re-cut 494rm (04736912) exits 0 each time: no conflict (MEASURED). The files under `src/world/camp` do not
differ between the 90th and the 94th merge (MEASURED, `git diff --quiet`). The gates and proofs below were run on the
90th merge, not on the 94th.

## What it is

Before: when a lid of one of the camp's three closed crates was levered open, the straw inside was a bed made by code
(a bumped grid, 0.06 m deep give or take 0.018 m by its constants, coloured by vertex colours, no picture on it). The
page's own stand-in count flags such a mesh, so the closed crates' row turned to a flagged row once a lid opened.

Now: the straw is cut by code out of the made model of the open crate, `camp_open_crate.glb` (55,996 B, already loaded
by the camp for the open crate), and laid into each opened crate with that model's own picture coordinates and that
model's own material (shared, not copied). No file is added. Without the open crate's model no straw is drawn at all:
nothing code-made stands in its place and the opened crate shows its plain inside.

Three files (`git diff --numstat e32419fb fc8eb2fb`, MEASURED):

| file | added | removed |
|---|---|---|
| `src/world/camp/crateLids.ts` | 200 | 55 |
| `src/world/camp/index.ts` | 3 | 11 |
| `src/world/camp/campCrates.test.ts` | 74 | 12 |

The ruling names the first two. The third is my own test of the same crates; it had to follow, because it tested the
code-made bed that is gone.

- `crateLids.ts`: `scatter`, `buildStrawBed` and the vertex colours are gone. New: `cutMadeStraw(source, placement)`
  finds, in the open crate's mesh, the connected piece of at least 24 faces whose every face looks up (the most faces
  wins); `layMadeStraw(straw, bed)` scales it to the opened crate's inside and lifts it 0.035 m off the floor, keeping
  the model's `uv` (also set as `uv1`). `mountCrateLids(..., strawFrom)` takes the open crate's mesh or `null`.
- `index.ts`: the code-made straw material and an import that only it used are gone; the open crate's first mesh is
  handed to `mountCrateLids`.
- `campCrates.test.ts`: loads the real `camp_open_crate.glb`; asserts 208 faces per bed, every uv pair one of the
  model's, the material is the open crate's own and holds a picture, no `color` attribute, the straw between 0.03 and
  0.10 m above the crate's floor; and a new test that without the open crate's model no straw is drawn.

Measured by that test (`crates-test.log`): each bed 208 faces; 0.035 to 0.092 m above the floor on the stack's top
crate, 0.035 to 0.094 m on the other two.

Every emulator number below is from the headset emulator (iwer 2.9.2, Quest 3 profile) through the kit's own
`tools/lib/emulator.mjs`. The emulator is not a headset. Real Quest 3: UNKNOWN.

## The proofs asked for in Ruling 538rj item 2 (all MEASURED on this machine, Dec 22, 2026)

Logs lie under `out/work/restart_dec21/straw/` (not in the repo). "Flagged" is the page's own count,
`window.__DTE__.meshInventory()`: per row `standInCount` (flagged meshes), `visibleStandInCount` (flagged and shown)
and `isStandIn` (the row's flag).

| item | result | log, bytes, sha256 |
|---|---|---|
| a. all three lids levered open | played by the emulated wearer with the pry bar (controller hands), day, torch lit: closed crates' row 10 meshes, 10 shown, 0 flagged, 0 flagged-shown, row flag false; camp: 0 rows holding a flagged mesh; 0 flagged pixels in view | `xr-camp-straw-sweep-played-fc8eb2fb-b.log`, 14,706 B, 12200e0724493a697c78017f3c769b1da0f65bffb26e63989aeb9190a443cad4 |
| b. mid-lever on each lid | a lid has no mid-lever state: it is shut or open, set in one tick (`crateLids.ts` `set`, read from the code). Measured instead at the tick each lid opened, one after another (lids 00001, 00101, 00111), and with each lid alone open (set by the test): 0 flagged, 0 flagged-shown, row flag false every time | same log; and `camp-straw-sweep-unlit-fc8eb2fb.log`, 5,098 B, 1afe5edc6e506f3bf6b58a04818184fb2581648d070824e265a6675250ca55f4 |
| c. lids shut | unchanged: 10 meshes, 4 shown, 0 flagged-shown, row flag false (before the cure: 3 flagged, 0 shown; now 0 flagged) | both logs |
| d. bytes added | the site (all of `dist`): 380,560,063 B in 1,003 files on the 90th merge, 380,562,196 B in 1,003 files with the cure: +2,133 B (the code file `assets/index-*.js` 834,371 to 836,481 B, +2,110; `build-record.json` 335 to 358 B, +23; `index.html` same size; no other file differs in size). The first download (`node tools/first-download.mjs --runs 2`): 14,167,124 B to 14,169,234 B, 153 files both, +2,110 B; margin under the 15,000,000 B cap +830,766 B; PASS | `dist-weights.txt`, 83 B, ded187e5fb59e93ceda6f97105ac06c7eac0b28f237c75b082927d815cf7eb2a; `dist-files-base-e32419fb.sizes`, 51,673 B, 8650057586006f62114309d34928f9dd0e3149ec425f83545863d65aa4630137; `dist-files-straw-fc8eb2fb.sizes`, 51,673 B, b01acec4014c95349b36a71cd7f0d8d25e5c7589be4747e8fa11b37fdf347ae3; `first-download-base-e32419fb.log`, 131 B, fdc335beb1e405c5754269d808b8a44c9bbcd36810312aa545bd8ea83d66af0a; `first-download-straw-fc8eb2fb.log`, 131 B, 40706fe4cb100f62ed8970bd7936a0fc7e148c446c3256190056e4e73001e9e6 |
| e. the sweep | 20 states: torch unlit and lit, day and night, lids shut, each of the three alone open, all three open; and the two states met on the way while playing (00001, 00101). In every one: camp rows 19, 32 meshes, rows holding a flagged mesh 0, flagged meshes hidden 0, shown 0, row flags true 0, 0 flagged pixels in view. So with the cure the camp's 19 rows hold no flagged mesh at all, hidden or shown. Before the cure the same count found one row holding flagged meshes, the closed crates' (3 flagged: the three straw beds; 0 shown with lids shut, 3 shown and the row flag true with three lids open) | the two logs above; before the cure: `out/work/restart_dec21/playthrough/xr-camp-lids-flagged-rows-8ad8f312.log`, 6,491 B, cdd65583a797f295484a85501e084032b6489f95b2808dd718a09c5011fd2558 |
| f. the 26 of 26 and 46 of 46 tables | see the next table | |

Both old tables were made on Hands' arm-swing cure `8ad8f312` (494qm), which is not in the 90th merge; the swing
play-through cannot run without it. So for f the cure was picked onto `8ad8f312` on a local branch that is not pushed
(`trial/camp-straw-on-494qm @ 35d152ab0be361667260e33ea4cb44b4847648da`; the pick was clean, the three camp files are
the same on both bases), and the same two scripts were run again:

| table | before (on 8ad8f312) | with the cure (on 35d152ab) | log, bytes, sha256 |
|---|---|---|---|
| lids play-through, controller hands, the quick part | 26 of 26 checks, 4 of 4 mechanics, 1,800 ticks; one row holding flagged meshes | 26 of 26 checks, 4 of 4 mechanics, 1,800 ticks, exit 0; the 26 check lines are the same byte for byte (`diff`: 0 lines); rows holding a flagged mesh 0 with lids shut and with three open | `xr-camp-lids-flagged-rows-trial-494qm-straw.log`, 6,195 B, cbf09b9d031a603c87b44d22103651abebc5186317fb76e4c6c74b6a3a831216 |
| camp play-through, tracked hands, arm swing | 46 of 46 checks, 8 of 8 mechanics, 10,189 ticks | 46 of 46 checks, 8 of 8 mechanics, 10,189 ticks, exit 0; the 46 check lines and the 8 "works" lines are the same byte for byte (`diff`: 0 lines) | `xr-camp-playthrough-swing-trial-494qm-straw.log` (the XRCAMP lines of the run), 9,970 B, 6d5bfba7f12c1956a4eefb81727388a35722200cd3a61299d7fcba426a4d7123; before: `out/work/restart_dec21/playthrough/xr-camp-hands-swing-538qw-8ad8f312.log`, 10,056 B, 915e7429ade9782fb60b0acb614ad07dac18cba61b2b3a11efef271218ec58b9; trial build `build-trial-494qm-straw.log`, 1,032 B, 6fb03b210e20a9a04f28dbe2294bd322c4f2ccbd25cd8024448e9092a8d57ba6 (dist code 6d9f3200d158) |

## Gates on the candidate itself (the 90th merge and the cure, fc8eb2fb; all MEASURED)

| check | result | log, bytes, sha256 |
|---|---|---|
| `npx tsc --noEmit -p .` | exit 0 | `tsc-straw.log`, 7 B, 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| the camp's own tests, `npx vitest run src/world/camp` | 20 of 20 files, 133 of 133 tests, exit 0 | `camp-tests.log`, 113,500 B, 7cd0b64d8300297e93a87e9a665ea389fbfe3f873ee2e72a8919aa8af25a3022 |
| `npm run build` | exit 0, dist code c8fabdb8adef | `build-suite.log`, 1,032 B, eddf555951ff000e2e9295b668cfeecf146ddbdfbb4c3fddc1ad0f5aa4f30ff7 |
| `node tools/gate.mjs --start` | 14 PASS, 0 FAIL, exit 0 | `gate-start-straw.log`, 2,458 B, 11f516092430d7bf8590ff5dccdfcf506a03fedf52356ad323c85edfeb0d4251 |
| whole suite, `npx vitest run --maxWorkers=1`, dist built first | 368 of 368 files, 2,082 of 2,082 tests, exit 0, 1,241.73 s | `suite-straw.log`, 1,224,202 B, c4a6529eaa8eb3af69fd06d936f844c6febcf497a42b9cac534694a885fad750 |

## What went worse, plainly

- Three files changed, not the two the ruling names: my own test `campCrates.test.ts` is the third.
- The site grew by 2,133 B and the first download by 2,110 B, though no file was added. Why the code file is larger
  with less straw code in it I have not looked into: UNKNOWN.
- Item b cannot be measured as asked: there is no mid-lever state to stand in.
- The night, and a lid shut again or one lid alone open, were set by the test (`e.mech`), not played: no hand brings
  the night about in the camp and a lid cannot be shut again. The night was asked for by the escape's two values; the
  page gave them back as set, but how dark the camp was drawn was not read (no picture was opened).
- My first copy of the played sweep had a fault of the script, not of the game: the hand holding the bar was left at
  the last lid, so that lid was levered open again one tick after the test shut it, and five of its rows carried a
  label that did not match the lids (`xr-camp-straw-sweep-played-fc8eb2fb.log`, 13,238 B,
  57dc1cce6ba328031168ec147df8c060ae0419fd94d84ee570800669d4de35e6; kept, not used). The second copy draws the hand
  back first and checks each set state against what the page reads: 36 of 36 (the 26 play checks and 10 state checks).
- f was run on a local trial on `8ad8f312`, not on the candidate itself, for the reason given above.
- The made straw lies 0.035 to 0.094 m above the crate's floor; it is one flat-lying piece of the open crate's straw,
  the same in all three crates but for its scale. How it looks was not judged: no picture was opened.
- The straw shares the open crate's material: whatever is done to that material is done to the straw too.
- The Judge's list (as the lead quotes it in Ruling 538ro) names the open item as `camp.open-crate-lined-with-straw`.
  In my measures the flagged meshes were the three straw beds inside the closed crates' row,
  `camp.closed-camp-crates`; the open crate's own row was not flagged before or after. Whether the Judge's count sees
  something else in the open crate's row is UNKNOWN to me.
- Real Quest 3: UNKNOWN.

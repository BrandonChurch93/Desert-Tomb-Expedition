# Candidate: in live play a refused made file of the dig camp or the horizon is asked again without end, the camp is not ready and nothing code-made is drawn in its place (ruling 538pa)

Branch `candidate/camp-refused-files-538pa` (working branch `agent/camp-refused-files-538pa`).
Base: `origin/join/candidate-494pl` @ `a26c783b0f52fe80313e743b287f775922ab5272` (the 69th merge; Ruling 538pv item 5: "cut from the newest audited head (now the 69th ...), failing test first").
Code commits, in order: `b3e2d7eee2c4e61a8bdf337813f6c69a063bbaa2` (the test, failing first), `a6ae533bdc307a9d9a7eaa3f0ceea5e40c065052` (the fix), `ff84cc5577dc276082800c8df35594ee19a4a61f` (an existing test amended, see "worse").
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED (by me), STATED (by someone else) or UNKNOWN.
Everything here is node (vitest), the built page in headless Chromium, the scripted walk, or the emulated Quest 3 (iwer). None of it is a headset: a real headset stays UNKNOWN.

## The ruling (the lead's words, 538pa)

"THE RULE: in live play, while a made file is refused, nothing code-made is drawn in its place, the section stays hidden, the door before it stays shut and solid (on first load the loading screen stays up), and the game asks again without end. Capture, film and tests keep one try and their present behaviour. No wall clock may reach a pixel."

"Each unit owner makes its own folder report a refused made file instead of drawing a fallback, by routing its made-file reads through loadSection(...) in src/core/sectionLoadRetry.ts the way 494oj did, with edits inside its own folder only."

"FOR YOU (Dig Camp): ... Sites: src/world/camp/index.ts:648-704, the camp extras, and src/world/exterior/horizonLoader.ts:323 (horizon). First load follows the door rule: with camp/ files refused the loading screen must stay up ... The gate at blockoutCore.ts:536-540 and the camp_extras group at :1137 are Entry Ramp's; your part is that camp/ and the horizon report the refusal and draw no fallback in live play."

## The order kept (MEASURED)

1. The piece was first cut from the 68th merge `67994181` (the newest then). The test was written and run there with no fix in the tree: 6:41:06 AM MT, 5 failed, 3 passed of 8, exit 1.
2. The fix was written after that. The new test was not changed after the fix was seen.
3. Ruling 538pv (7:01 AM MT) named the 69th merge as the base. The same three commits were laid on `a26c783b` unchanged (the test's text has the same sha256) and the test alone was run again there before the fix was laid on: 7:06:20 AM MT, 5 failed, 3 passed of 8, exit 1.
4. Everything below is measured on the recut, `ff84cc55` on `a26c783b`.

## What it changes (MEASURED, numstat `a26c783b..ff84cc55`)

- `src/world/camp/madeFiles.ts` +29 (new, mine). `CAMP_SECTION = 'camp'` and `readCampMadeFile(read, wanted)`, which hands the read to `loadSection(...)` as it stands. Once the camp has been taken down the asking stops.
- `src/world/camp/index.ts` +18 -15 (mine; the ruled site, now lines 650 to 708). Each of the 15 model reads (`loadCampX(...)`) goes through `readCampMadeFile`. The `.catch` after each is as it was: it is reached only where no rule is set.
- `src/world/camp/materials.ts` +17 -16 and `src/world/camp/textures.ts` +24 -11 (mine). The camp's 5 pictures (sunset sky, sunbeam, desert haze, dust mote, ground shadow) go the same way. The ground shadow's texture object is made at once and the picture is copied into it when it comes.
- `src/world/exterior/horizonLoader.ts` +17 -4 (the horizon; the ruling names it as my site). `EXTERIOR_HORIZON_SECTION = 'exterior_horizon'`; the model and its 3 maps each go through `loadSection(...)`. The `catch` of the mount (the ruled line 323, now 336) is as it was: reached only where no rule is set.
- `src/world/camp/campRefusedFiles.test.ts` +415 (new, mine): 8 tests.
- `src/world/camp/crate-tools.test.ts` +9 -4 (mine): see "worse".
- NOT touched: `src/scenes/blockoutCore.ts`, `src/core/sectionLoadRetry.ts`, `src/core/imageFetchRetry.ts`, `src/core/engine.ts`, `src/walk/*`, `src/hands/*`, `src/perform/*`, `src/world/front/*`, `src/world/camp/loader.ts`, `world/`, `sound/cues.json`, `kit/`, `config/`, `tools/`. No new timer, clock or frame call in the lines added (MEASURED by search of the diff): the waits are `loadSection`'s own.

## Failing first, and after (MEASURED; logs under `out/work/restart_dec21/refused538pa/`)

| Run | Result | Log |
| --- | --- | --- |
| The new test on `a26c783b` with no fix in the tree (7:06:20 AM MT) | 5 failed, 3 passed of 8, exit 1 (the 3 that passed are the guards: with no rule set, one try and the fallback, true before as after) | `failing-first-a26c783b.log`, 7,278 bytes, sha256 609a0d22b8d7cf2289750d33e7e227a531b6548347f3a9630ac0356bb40d95e7 |
| The same on the first base `67994181` before any fix was written (6:41:06 AM MT) | 5 failed, 3 passed of 8, exit 1 | `failing-first-67994181.log`, 7,279 bytes, sha256 522b951610d219db8731e5bbb907033c328c24950ec82593d7a195d2297b670e; the test's text then and now: 18,508 bytes, sha256 568c8d2742d3ab2a8d6ea79527a55d9e9340ec92a7bcf2ba3b9b5890d187b42e |
| The test with the fix, with its neighbours (`src/world/camp`, `src/world/exterior`, `src/scenes/prefetch-order.test.ts`, `src/scene/roomCulling.test.ts`) | 8 of 8; 20 files, 168 of 168, exit 0, 54.60 s | `after-fix-neighbours-recut.log`, 110,149 bytes, sha256 e71846bea2eabba42e8430601a8b5b1a7d60f021b0054f4fd59d88de70b24180 |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-fix-a26c783b.log`, 7 bytes (the exit line only) |
| `npm run build` (deleted after) | exit 0, dist code e2987529f628 | `build-ff84cc55.log`, 1,032 bytes, sha256 119bb30351bc1f8eee361fd3b352fc208fcbb9fcc848d53ae675a45a3dc9a329 |
| `npx vitest run --maxWorkers=2` (the whole suite, after the build) | 341 files of 341, 1,923 tests of 1,923, exit 0, 663.45 s | `suite-ff84cc55.log`, 827,508 bytes, sha256 7b976058298d8882f2a5f1f435feed5d9d8e7a960c99d1d84e6ae826b8140178 |
| `node tools/gate.mjs --start`, this candidate | 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE, exit 0 | `gate-start-ff84cc55.log`, 2,458 bytes, sha256 066e63f0b9118a20ae16f0a37bb26bbe16702d9b34082f50c2bb416f3d407546 |
| The same on the base `a26c783b` | 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE, exit 0 | `gate-start-base-a26c783b.log`, 2,458 bytes, sha256 f56389142c8648c80df92d2b2cb8ebfed8ac2649db388814b783ea4ae10b8d32 |
| `npm run walk` (the scripted walk), this candidate | 43 PASS lines, 0 FAIL, exit 0 | `walk-ff84cc55.log`, 6,720 bytes, sha256 0b5c719b7f280b932d9881306dae4d4740b12299d66ac4f1c94d130a614d2dbf; its `report.json`: `walk-report-ff84cc55.json`, 23,455 bytes, sha256 8cc5e04c892588978ca73565252a13e63688e886570225ad954f0b698e3637d6 |
| The same on the base `a26c783b` | 43 PASS lines, 0 FAIL, exit 0; the log and `report.json` are byte for byte the candidate's (the same two sha256) | `walk-base-a26c783b.log`, `walk-report-base-a26c783b.json` |
| `node tools/emulator-walk.mjs` (the kit's), this candidate | every check passed, exit 0; 212 session inputs sha256 49bd0f7d…1cda2e, end state sha256 f73c1af9…e5ba17, run twice the same | `emulator-walk-ff84cc55.log`, 4,274 bytes, sha256 d71b2e4cf940174ff52b528c55291da3fe8c3d63e6e3bd3198756831f493d110 |
| The same on the base `a26c783b` | every check passed, exit 0; the same inputs sha256 and the same end state sha256 | `emulator-walk-base-a26c783b.log`, 4,274 bytes, sha256 b96c4bc1093cf0709d09bf96f3299f8c662c395c86396715263b853b523236c6 |
| `node tools/first-download.mjs --runs 1`, this candidate | 13,748,423 bytes, 149 files, under the 15,000,000 cap, exit 0 | `first-download-ff84cc55.log`, 123 bytes, sha256 0eeeb1d6cedf701abb3d296ffd5b7047bfdaa508f62f8e2422e05d077513f1dd |
| The same on the base `a26c783b` | 13,747,795 bytes, 149 files, exit 0 | `first-download-base-a26c783b.log`, 123 bytes, sha256 8259ed2416bf098db5796fa534602c7f68d43ac860a15f02ea83f4f4e1e971da |

First-download bytes: +628 bytes (13,747,795 to 13,748,423), the same 149 files.
Merge-tree of `ff84cc55` with the newest join I could see at 7:28 AM MT, `join/candidate-494pl` @ `a26c783b`: clean, exit 0 (it is the base).
The logs are local evidence (not on this branch). The tracked record `tools/reports/phase-2/emulator-walk.txt` that the kit's tool rewrites was restored, not committed (Ruling 538pv item 4: not re-recorded). `dist` is deleted.

## What the test measures (MEASURED, node)

| What, with the live rule set | Before (base) | After |
| --- | --- | --- |
| Each of the camp's 15 models refused 3 times, then let through | asked once; the camp said it was ready with the code-made part in place | asked 4 times each; the camp not ready until the model came; no fallback line |
| All 15 refused at once, 7 rounds | all 15 fell back after one try | 15 waits going at once: 1000, 2000, 4000, 8000, 16000, 30000 ms; none fell back; all 15 mounted once let through |
| The camp taken down while a model is refused | (no asking to stop) | the asking stops |
| Each of the camp's 5 pictures refused 3 times, then let through | asked once; the camp ready without it | asked 4 times each; the camp not ready until it came |
| Each of the horizon's 4 files refused 3 times, then let through | asked once; the mount ended with nothing put up and a warning | asked 4 times each; the mount stays open; the horizon is put up once the file comes |
| With no rule set (capture, the film, tests): models, pictures, horizon | one try, the fallback | one try, the fallback (the 3 guards) |

## The built page, live play, rough tier, headless Chromium (MEASURED)

Script: `out/work/restart_dec21/refused538pa/page-camp-refused-538pa.mjs` (5,090 bytes, sha256 40ef6d8a8b576c4d0ad7c61586bb94ba65fd5a5aac9b4a769b10c95f7a6dbbc9). It opens `?mode=live&tier=rough` on the built `dist`, refuses the named addresses for 18.0 s, then lets them through, and reads whether the loading screen (`#loading`) is still in the page. No picture is taken.

| Refused for 18 s | Base `a26c783b`: loading screen at 18 s; times asked; fallback lines | Candidate `ff84cc55`: loading screen at 18 s; times asked; fallback lines; gone after let through |
| --- | --- | --- |
| nothing | gone 9.2 s after opening; 0 | gone 9.4 s after opening; 0 |
| one camp model, `camp_canvas_tent.glb` | GONE at 10.2 s; 1; 1 | STILL UP; 5; 0; gone 20.4 s later, asked 6 in all |
| one camp model and its maps, `camp_oil_lamp` (4 addresses) | GONE at 10.8 s; 10; 1 | STILL UP; 50; 0; gone 21.2 s later |
| one camp picture, `camp_sunset_sky.webp` | GONE at 10.6 s; 3; 0 | STILL UP; 12; 0; gone 8.7 s later |
| the ground shadow picture | GONE at 11.2 s; 3; 0 | STILL UP; 12; 0; gone 7.4 s later |
| the horizon's model, `desert_horizon.glb` | GONE at 10.2 s; 1; 1 | STILL UP; 5; 0; gone 19.6 s later |
| one horizon map, `desert_horizon_albedo` | GONE at 9.1 s; 3; 1 | STILL UP; 12; 0; gone 5.1 s later |
| the whole folder `/assets/camp/` (65 addresses) | GONE at 9.7 s; 165; 15 | STILL UP; 815; 0; gone 18.5 s later, asked 880 in all |

Records: `page-camp-refused-record-ff84cc55.txt` (3,601 bytes, sha256 8d598c4566540ddc9fd460b373a3528dd43df057c29a632350796b4c42e1fbd5), `page-camp-refused-record-base-a26c783b.txt` (3,870 bytes, sha256 9b68a043a9c787ed0da0ee2abd8290e0d759f9bb65c50488bff62c93a82d7843); logs `page-ff84cc55.log` (3,768 bytes, sha256 db744107a420eb7071a11041103bed85346f84bf36a8f062c751e891535d7b32), `page-base-a26c783b.log` (4,037 bytes, sha256 285f2af6c004ad81deee9652afa08954c5cc14435404b410cc3607f98125326b).

That the loading screen stays up is the scene's wait for the camp (`firstCampReady`, `src/scenes/blockoutCore.ts`, Entry Ramp's, not touched) and `src/main.ts`: this candidate only keeps the camp's and the horizon's promises open.

## What went worse, plainly

- **Ruling 505m(2) no longer holds in live play.** It said: release the crate-tool gate on settle, on success and on failure or abort alike. Under 538pa a refused crate model in live play is asked again without end, so the gate is not released while it is refused. 505m(2) holds only where no rule is set. This is the lead's call; told to the lead in one line.
- **An existing test was amended after the fix was seen.** `src/world/camp/crate-tools.test.ts`: its two "failed open crate releases the gate" halves built a live scene and timed out at 120 s with the fix (first neighbour run: 2 failed). They now build the scene with no live rule (`new BlockoutScene(1922, 'rough', false)`), where one try still holds. The new test itself was not changed.
- **After the files are let through the loading screen does not go at once.** 18.5 to 21.2 s later for a model in the page run: the wait then running (16 s) is waited out. With the waits at their cap that is up to 30 s. The waits are `loadSection`'s, not mine.
- **The whole folder refused is asked often.** 815 requests in 18 s in the page run (65 addresses, each model read with its maps, each picture tried 3 times by the existing `imageFetchRetry`). At the 30 s cap that falls to about 165 a round. Not tuned.
- **A model is asked again as a whole part** (the model and its maps together): each new try reads the part's other files again, and the maps of a failed try are not freed, as on a single failure today. Not measured in bytes.
- **The routing is in `index.ts` (the ruled site) and the pictures' own files, not in `loader.ts`.** The pictures in `materials.ts` and `textures.ts` are routed though the ruling's line numbers name only `index.ts` 648-704 and the horizon: left out, a refused picture alone would let the loading screen go (base row 3 and 4 of the page table).
- **The camp's and the horizon's section names (`camp`, `exterior_horizon`) are not deferred groups of the scene**, so the scene's report of them is a console line only ("asked again" lines in the page run: 4 to 95).
- **A scene-level node test was drafted and dropped before the fix.** In node the reads of other units (front, hands, tools) fail too, so it could not tell base from fix. The scene's wait is shown by the page run only.
- **`waitForSharedFlameMaps()` (`src/hands/flameMaps.ts`) is Hands' and is not routed here.** Hands has its own 538pa candidate.
- **Entry Ramp's central change (`candidate/refused-made-files-538pa-494oq`) is not merged and has not said whether it covers the camp.** If it does, the test stays and the routing can be dropped (538pa).
- **The first cut was on the 68th merge**; the whole suite ran there too (340 files, 1,916 tests, exit 0, 646.11 s; `suite-4aeaae1a.log`, 822,743 bytes, sha256 82301cf818ae02706c1f4cd9f691154766966a5ddb717dd97a453f841333a790) before 538pv moved the base. The first page run there had one wrong address (the horizon map row asked 0 times) and its record was not written; both were mended in the script before the runs above.
- **"No wall clock may reach a pixel"**: by reading, nothing drawn depends on the waits; while a file is refused nothing of that part is drawn. Not measured by a picture.
- **No picture was taken or opened.**
- **A real headset is UNKNOWN.**

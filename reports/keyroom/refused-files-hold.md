# Key Room: a refused made file holds (Ruling 538pa)

Candidate `agent/keyroom-refused-files-hold-r46` @ `df90b78e6870a7429cd55fee192dfd8129ec6ce7`. Cut from the 56th (`82733f24`); newest join `85095990` (494os-494ot-494ou) merged in, not rebased (my standing rule).

Edits: `src/world/keyroom/` (`madeFiles.ts` new; `index.ts` 14 reads; `exitSlab.ts:530`; `textures.ts:1199`; tests) and, by 538pa, `src/world/mechanisms/mechanismLoader.ts:14-15,:479` plus `refusedDownload.test.ts`. Lines had moved; sites found by their fallbacks. All reads go through `loadSection('bridge_keyroom', …)`.

Failing first (MEASURED): unfixed code, 3 of 11 new tests fail; fixed, 11 pass.

Hand paths, desktop headless Chromium (MEASURED):
- Before, `/assets/keyroom/` refused: 14 flagged meshes drawn; walker past door 3 (z -54.563).
- After, same: 0 drawn, room hidden, held at z -52.80. Refusal lifted, no reload: ready after 125.4 s, past, key taken, gears jammed.
- After, `/assets/mechanisms/`, shared sand maps, small scorpions refused in turn: 0 drawn, held at -52.80; lifted: ready after 77.1, 80.9, 72.3 s.
- Nothing refused: past, no hold at door 3.

Gates on `df90b78e`: typecheck green; 29 test files, 148 tests pass; gate 14 PASS; build; dist-check PASS.

Not mine, skipped: in-the-hand key, `src/hands/heroLoader.ts:1175` (hands owner UNKNOWN); wall torch `blockoutCore.ts:904` (Entry Ramp).

Not reached: browser runs were on `82733f24` plus the fix and on the 494oq merge, not on `df90b78e`. Mechanisms "before" is Entry Ramp's (STATED). Headset hands not played; real Quest UNKNOWN. Sand maps and small scorpions now hold door 3 too.

Proofs: `agent/keyroom-play-proofs-r34` @ `32e44ec493f61d82f314b6278d28e62a7f3aa4e4`, folder `r46/`.

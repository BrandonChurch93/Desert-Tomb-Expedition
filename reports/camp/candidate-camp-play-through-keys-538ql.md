# Candidate: the dig camp played start to finish on the desktop keys, as a test in the suite (Rulings 538ql, 538qw item 7)

Branch `candidate/camp-play-through-keys-538ql` (from `agent/camp-play-through-keys-538ql`), cut on the 79th merge
`join/candidate-494pv @ 6d6d3e1b9e74289319d873431b28f3302819db5c`. Merge code named by the lead: 494qh.

## What it is

One new test file, no change to the game: `src/world/camp/campPlayThrough.test.ts` (+256 lines, 0 removed; MEASURED,
`git diff --numstat 6d6d3e1b 18d4df79`). The test commit is `18d4df795cffcfe3f4cbd61f615fc28a72ddbf35`, a cherry-pick of
`3b8ac85c` (branch `agent/camp-play-through-keys-73`) onto 6d6d3e1b.

One walker, one play, nothing seeded: `new WalkSimulation(config.seed, hz)` and from there only the production listeners of
`bindDesktopControls` (W, S, Shift, E, Q and the mouse), wired as `src/main.ts` and the engine wire them. No field of the
state is written by the file. Eight steps: the start with empty hands and three "Take ..." lines; the three things taken
from the open crate; the torch lit at the lamp; the map read and laid back; the lit torch let go, its line, taken back;
the three crate lids levered; the tent stops him; the canyon mouth (area 2, `front_canyon_entry`) and back.

It runs in node: no page, no headset, no emulator. It is not a headset's number. Real Quest 3: UNKNOWN.

## Checks (all MEASURED on this machine, Dec 22, 2026)

| check | result | log (under `out/work/restart_dec21/`), bytes, sha256 |
|---|---|---|
| `npx tsc --noEmit -p .` on 18d4df79 | exit 0 | `keys/tsc-keys.log`, 7 B, 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| the file alone on 18d4df79 | 1 file, 8 of 8 tests, exit 0 | `keys/keys-test-6d6d3e1b.log`, 3,906 B, 9294915cdc23d77e7f2b3bcd8d0da0e48b5efd4c4286db45371e2fca6c002e26 |
| `npm run build` | exit 0 | `keys/build-trial.log`, 1,032 B, e748726e06825594ef4c1602792ff1ee618f4ae406dfa935e57f323db0be393f |
| whole suite, `npx vitest run --maxWorkers=1`, dist built first | 358 of 358 files, 2,023 of 2,023 tests, exit 0, 1,232.33 s | `keys/suite-trial.log`, 843,465 B, e6fd58d0d52255d96b5647e4ec40e9560da23547213d451f0b022d24af2668f8 |
| `node tools/gate.mjs --start` on 18d4df79 | "no line fails", exit 0 | `keys/gate-start-keys-18d4df79.log`, 2,459 B, eba9e1b7dc90fa32d70614587fc09097c9ac884a4a1b715bc9e8571af05aaef8 |

## What went worse, plainly

- The whole suite was run once, on a local merge of this candidate and the comment candidate
  (`candidate/camp-refused-files-comment-538qo`), not on this candidate alone. The lead allowed "one whole-suite run" for
  the two (Ruling 538qw item 7). The local merge (dcd3bcc4be925a3422cf95b001560bafb260a5fc) is not pushed.
- The gate's heading says "with changes not committed": the tree held one untracked folder not of this work
  (`pipeline/blender/gallery/__pycache__/`); `git status --short` showed nothing else.
- Test only, so no walk, no emulator run and no first-download reading was taken again for it.
- The newest join moved to the 80th (`join/candidate-494pz @ dc8f653f0702cc28ca94cf0b6d41f0b4a6966db7`) while the suite
  ran. Nothing was run on the 80th. `git merge-tree --write-tree dc8f653f 18d4df79` exits 0 (no conflict, MEASURED); the
  80th changes four files under `src/world/gallery/` only (MEASURED, `git diff --stat 6d6d3e1b dc8f653f`).

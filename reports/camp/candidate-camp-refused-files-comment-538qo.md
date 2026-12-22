# Candidate: the comment at line 231 of campRefusedFiles.test.ts reworded (Rulings 538qo, 538qw item 7)

Branch `candidate/camp-refused-files-comment-538qo` (from `agent/camp-refused-files-comment-538qo`), cut on the 79th merge
`join/candidate-494pv @ 6d6d3e1b9e74289319d873431b28f3302819db5c`. Merge code named by the lead: 494qi.

## What it is

A comment only, one line in one test file: `src/world/camp/campRefusedFiles.test.ts` line 231 (1 added, 1 removed;
MEASURED, `git diff --numstat 6d6d3e1b 8cff78d3`). The commit is `8cff78d3700f21740bfa6a934639cccdbd537c60`.

Before: `// 1 s, 2 s, 4 s, 8 s, 16 s, then 30 s each time: the rule's own waits, 15 of each.`

After: `// 1 s, 2 s, 4 s, 8 s, then 10 s each time (the cap on the gap, Rulings 538pf and 538pz): the rule's own waits, 15 of each.`

The old comment named waits the test no longer expects; line 232, the check itself
(`expect([...new Set(rule.waits)]).toEqual([1000, 2000, 4000, 8000, 10000])`), is untouched. No code changes.

## Checks (all MEASURED on this machine, Dec 22, 2026)

| check | result | log (under `out/work/restart_dec21/`), bytes, sha256 |
|---|---|---|
| `npx tsc --noEmit -p .` on 8cff78d3 | exit 0 | `comment231/tsc.log`, 7 B, 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| the file alone on 8cff78d3 | 1 file, 8 of 8 tests, exit 0 | `comment231/test.log`, 2,603 B, d74e7c05480bbbdbd42819e683e525dd432c27b537598f3f9928416a3d88978e |
| `npm run build` | exit 0 | `keys/build-trial.log`, 1,032 B, e748726e06825594ef4c1602792ff1ee618f4ae406dfa935e57f323db0be393f |
| whole suite, `npx vitest run --maxWorkers=1`, dist built first | 358 of 358 files, 2,023 of 2,023 tests, exit 0, 1,232.33 s | `keys/suite-trial.log`, 843,465 B, e6fd58d0d52255d96b5647e4ec40e9560da23547213d451f0b022d24af2668f8 |
| `node tools/gate.mjs --start` on 8cff78d3 | "no line fails", exit 0 | `keys/gate-start-comment-8cff78d3.log`, 2,459 B, 19d87abc5a7465a05e07769ec18c1eabe266164c0adadd3871ef311cade32471 |

## What went worse, plainly

- The whole suite was run once, on a local merge of this candidate and the keys play-through candidate
  (`candidate/camp-play-through-keys-538ql`), not on this candidate alone. The lead allowed "one whole-suite run" for
  the two (Ruling 538qw item 7). The local merge (dcd3bcc4be925a3422cf95b001560bafb260a5fc) is not pushed.
- The gate's heading says "with changes not committed": the tree held one untracked folder not of this work
  (`pipeline/blender/gallery/__pycache__/`); `git status --short` showed nothing else.
- Comment only, so no walk, no emulator run and no first-download reading was taken again for it.
- The newest join moved to the 80th (`join/candidate-494pz @ dc8f653f0702cc28ca94cf0b6d41f0b4a6966db7`) while the suite
  ran. Nothing was run on the 80th. `git merge-tree --write-tree dc8f653f 8cff78d3` exits 0 (no conflict, MEASURED); the
  80th changes four files under `src/world/gallery/` only (MEASURED, `git diff --stat 6d6d3e1b dc8f653f`).

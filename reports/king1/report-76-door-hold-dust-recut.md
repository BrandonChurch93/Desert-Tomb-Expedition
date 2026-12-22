KING 1 (HALL OF PILLARS) REPORT 76, Dec 22, 1:13 AM MT. Re-cut of 494ny on the join `d60b3d03` (Ruling 538om).

New head: `candidate/door-hold-dust-recut-538om @ ae07a901`. It is a merge of `join/candidate-494nz-494of-494mu @ d60b3d03` into my head `9531f439`. The join is an ancestor, so from `d60b3d03` the Joiner's merge is a fast-forward.

MEASURED:
- The merge was automatic: 0 conflicts, no hand edit. `ASSETS.md`, `parts/PARTS.json` and `src/scenes/blockoutCore.ts` auto-merged. I did not meet the three conflicts of your dry run; why yours differed is UNKNOWN.
- `parts/PARTS.json` is in canonical form; 160 ids, none twice; `pillars.door-hold-dust` once.
- Against `d60b3d03`: 17 files, +1,339, −17.
- By-folder tests: 258 files, 1,401 of 1,401. `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL. Whole-repo run not run (standing order).

What the head carries besides 494ny, stated so the audit is not surprised:
- 494mw, the Blade Bridge quiet re-ask (`764c4b48`), not yet joined; 494ny was cut on top of it. `src/world/bridge/index.ts`, its test, tool and note are 494mw's.
- The hand-play page tools and note of report 75 (`9531f439`).

UNKNOWN until read: the built page on this head. The door 3 reading (`tools/door-hold-dust-made.mjs`) is running now; the other four doors and the two hand-play walks follow. I will send those readings as report 77.

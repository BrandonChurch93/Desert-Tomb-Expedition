# Key Room builder: restart job 3, small scorpions. Dec 21, 2026, Mountain Time

Area 6. Job 3 is finished.

**Branch.** `agent/keyroom-scorpions-r35` at `972a404d` (ls-remote equal, MEASURED). It holds:
- Job 2 re-cut: `agent/keyroom-play-r34` at `ab0ec4b7`, on the new merge of record `join/candidate-494ki` `2297b8ff`. Two gallery-torch conflicts, both sides kept.
- Treasury's candidate `696ee4d3`, merged unchanged.
- Job 3: commit `9b155c66`.

**What plays.** Three small scorpions sit. At the tick the walker carries his lit torch in, they run to the wall foot and are gone within 0.87 s (MEASURED). The motion is Treasury's `computeSmallCreaturePose`, no second copy. The unit has `setCreaturesScattered(scattered, atTime?)`. Treasury's built model: no new asset, no stand-in.

**Edits.** `src/world/keyroom/` (five files). Shared, flagged: `src/scenes/mechanisms.ts` +8, `src/walk/simulation.ts` +9, `src/scenes/blockoutCore.ts` +4. No Treasury file.

**Proof (MEASURED).** Walk I from Dig Camp, no seeded state: scattered at tick 10133, nearest 0.796 m, 0 set-backs. 17 tests, hand paths only; 30 chases, nearest 0.684 m. Proofs: `agent/keyroom-play-proofs-r34` at `112ca7f8`, `job3/`.

**Gates at 972a404d (MEASURED).** Typecheck green; 68 files, 364 tests; `blockout.test.ts` 9; walk 43 PASS; perform 0 FAIL; `gate --start` 14 PASS; build and dist-check PASS. Full `npm test` not run: disk at 95%.

**Not reached.**
- Torch unlit or not in a hand: they sit, and he can step on one.
- Not seen in a browser.
- The heading is right only on my runs; Treasury's builder STATED he will mend it.

Next: job 4, the message "Pick up the key."

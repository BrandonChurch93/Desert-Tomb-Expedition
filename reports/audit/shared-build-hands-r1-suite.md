# Shared-Build Verification — Whole-Suite Result on Plinth Cache-Key Trial (`6bfb28b5`)

- **UTC time:** 2026-12-06 05:13 UTC
- **Branch tested:** `agent/still-fresh-plinth-key-trial` at `6bfb28b5` (based on `origin/main` `36cddee3`, sparse worktree `/tmp/plinth-key-wt`)
- **Command:** `npm test` (unchanged suite: `src/world/gallery/lighting.test.ts` byte-for-byte original from `36cddee3`, `src/core/fitViews.test.ts` unchanged, `tools/still-fresh.test.mjs` unchanged; plus `src/world/gallery/lightingProgramCache.test.ts`)
- **Scope note:** This is a trial-branch result on `6bfb28b5`, kept separate from the `disc` part-id correction and not claimed as proof on `main`.

## Exact Counts

- **Test Files:** `80 passed | 1 failed (81)`
- **Tests:** `567 passed | 1 failed (568)`
- **Duration:** `247.19 s` (`Start at 05:08:17 UTC`)

## Key Suites

- `src/world/gallery/lighting.test.ts` (original from `36cddee3`, byte-for-byte): **PASS (`3/3`, 5 ms)**
- `src/world/gallery/lightingProgramCache.test.ts` (5 cache-key + load-order regressions): **PASS (`5/5`, 8 ms)**
- `tools/still-fresh.test.mjs` (unchanged Task 80 pixel-for-pixel freshness across `gallery.look.clay`, `camp.test`, `gallery.king5.close`): **PASS (`1/1`, 246,082 ms)**
- `src/core/fitViews.test.ts` (unchanged): **FAIL (`0/1`, 20 ms)** — sole failure in the entire 81-file suite, at line 28 (`expect(engineSrc).toContain('s09.endPos, s09.endLookAt, s09.vfovDeg')`), already proven numerically identical (`maxMatDiff = 0`, `delta = 0`) to `scorpionFitCamera()` from `e4d96928`.

# Burial R15: Matched A/B Capture Recipe & No-Render Dry-Run Evidence

Date: 2026-12-06  
Branch: `agent/burial-r9-drag-look-isolation`  
Appearance Status: **UNKNOWN** (no render executed on this host due to insufficient writable disk reserve)

## Disk Reserve Gate

- Measured on `/dev/root` (`df -BM . /tmp /home/user/workspace` and `statfsSync`): **`8–9 MiB` free** (`< 602 MiB` required = `600 MiB` reserve + `2 MiB` expected cropped PNG/JSON output).
- Per the Burial R15 brief: zero space recovery, zero clone, zero render/bake, zero browser walk, zero repeat of R12/R13/R14 analyses, and zero transfer of Status 174/175 media.

## Runnable A/B Capture Recipe (Next Eligible Host)

- **Script**: `tools/burial-r15-ab-capture.mjs`
- **Shader A/B toggle**: `isMummyLinenReliefEnabled()` in `src/world/burial/mummyLinenRelief.ts` wired into `createBurialPropMaterial('mummy', ...)` in `src/world/burial/mummyLoader.ts`. Default remains enabled (`true`); passing `?mummyLinenRelief=0` disables only the R13/R14 linen-relief shader patch with zero changes to lighting, sound, settings, camera, or routes.
- **No-render dry-run command**: `node tools/burial-r15-ab-capture.mjs --dry-run`
- **Eligible-host capture command** (requires `>= 602 MiB` writable reserve and `dist/` built): `node tools/burial-r15-ab-capture.mjs`
- **Approved on-disk references**: `kit/04-LOOK.md`, `kit/sheets/burial.md`.

## Verified No-Render Dry-Run Output

Executed `node tools/burial-r15-ab-capture.mjs --dry-run` and `npx vitest run tests/burial-r15-ab-recipe-dryrun.test.ts` (all 6 burial suites, 21/21 tests passing):

- **Deterministic pickup camera (`S11`, parsed from `src/capture/filmShots.ts`)**: `pos = [-0.54, -1.76, -110.72]`, `lookAt = [0, -2.475, -111.188]`, `vfovDeg = 48`.
- **Post-mask mechanism state (verified in `src/scenes/blockout.ts`)**: `{ sarcophagusLidOpenProgress: 1, maskLifted: true, burialOilLit: true }`.
- **Matched frame & lighting lock**: `640x360`, `tier = preview`, `seed = 176`, `torchPhaseS = 0`, `stepTicks = 0`.
  - Shader OFF: `?mode=capture&tier=preview&seed=176&mummyLinenRelief=0`
  - Shader ON: `?mode=capture&tier=preview&seed=176&mummyLinenRelief=1`
- **Projected crop rectangles (unmarked, zero overlays)**:
  - Combined pair crop: `x=238, y=89, width=402, height=271`
  - On-wrapping (forehead/face) measurement region: `x=238, y=89, width=211, height=211`
  - Off-wrapping (adjacent torso control) measurement region: `x=379, y=183, width=261, height=177`
- **Unique output naming (git-ignored `out/work/burial_r15/`)**: timestamp + 8-hex nonce per run (`r15_s11_postmask_off_<runId>.png`, `r15_s11_postmask_on_<runId>.png`, `r15_s11_ab_metrics_<runId>.json`).

## Limitations

- Real visual appearance from the player's eye (`S11` post-mask) remains **UNKNOWN** until `node tools/burial-r15-ab-capture.mjs` is executed on a host with `>= 602 MiB` writable reserve and a built `dist/` bundle.

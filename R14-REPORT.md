# Hands R14 — Folded Open-Boundary Skinned Sleeve Continuation & Straw Crescent Repair

## Verdict & Recommendation
- **RECOMMENDED** — clear, unambiguous visual gain verified side-by-side against both untreated production `origin/main` (`a4468e49`) and untouched R12 (`0698e596`), with zero regressions.
- **Root cause proven by code & mesh inspection**:
  1. `buildForearmContinuation` in `src/hands/loader.ts` had inverted triangle winding (`indices.push(a, c, b, b, c, d)` yielding normal dot outward = `-0.997`), back-face culling the camera-facing near wall of `explorer_forearm_continuation_{left,right}` and exposing a see-through crescent window to the yellow straw (`164` warm straw pixels, mean RGB `[202.4, 151.8, 35.9]` across `x = [501..559], y = [372..397]` on R12 `06_prybar_close_contact.png`) plus an unlit dark hollow interior oval.
  2. Its front ring used a generic circular cross-section (`baseR = 0.049 m`) instead of the actual 64-vertex topological rear boundary loop of `explorer_cuff_canvas_{left,right}` (`z = 0.2200 m`, `+10.3 mm` lobe on the `+x / -9°` side, `-18.5 mm` tuck at `154°`, 100% weighted to `lowerarm_{l,r}`).
- **R14 repair (`agent/hands-r14-folded-cuff-lining` @ `f4ae0481fc98f61363bad8eb8ad59a3d044df6b2`, `src/hands/loader.ts` only)**:
  - Extracts the exact 64-vertex topological open rear boundary loop (edges shared by 1 triangle on welded `POSITION` vertices, ordered CCW in XY) from `explorer_cuff_canvas_{left,right}`.
  - Lofts `explorer_forearm_continuation_{left,right}` directly from that exact folded boundary (tucked 8 mm / 1.5% inside at `iv = 0`, matching the sculpted rim at `iv = 1`, smoothly blending to the forearm sleeve over `v = 0..0.22`) with corrected outward CCW triangle winding (`(a, b, c, b, d, c)`, normal dot outward = `+0.997`) and outward-facing closed rear cap at `z = 0.96 m`.
  - Binds the continuation as a `THREE.SkinnedMesh` sharing `explorer_cuff_canvas_{left,right}.skeleton` and `bindMatrix` (`skinIndex = lowerarm_{l,r}`, `skinWeight = 1`) so skeletal motion matches identically.
  - Remains desktop-only (`visible = false` by default, enabled only during desktop play in `src/core/engine.ts`); capture, XR, performer, film camera, triggers, sounds, global light, and exposure are completely untouched.

## Three-Way Unmarked Comparison (`origin/main` vs R12 vs R14 + `kit/04-LOOK.md`)
- **Untreated production `origin/main` (`a4468e49`)**: desktop pickup pops torch and prybar out of the crate with no visible first-person hands during reach, close, lift, or ordinary carry (`main_control/06_prybar_close_contact.png`, `main_control/08_both_carried_horizon.png`).
- **Untouched R12 (`0698e596`)**: hands reach, close, lift, and carry cleanly, but inverted sleeve winding exposes a bright yellow straw crescent (`164` straw pixels, mean RGB `[202.4, 151.8, 35.9]` in `x = [501..559], y = [372..397]`) and dark hollow cuff interior on `06_prybar_close_contact.png` and `06b_prybar_lift_mid.png`.
- **R13 failed flat linings (preserved in `r13_failed_flat_1/` and `r13_failed_flat_2/`)**: both flat `z = 0.22` caps left the crescent unresolved because the near wall of `explorer_forearm_continuation_right` remained back-face culled.
- **R14 folded-boundary skinned trial (`f4ae0481`)**:
  - **Straw crescent**: all `164` bright yellow straw pixels inside the right cuff opening (`x = [501..559], y = [372..397]`) are eliminated (mean RGB `[202.4, 151.8, 35.9]` -> `[17.4, 9.8, 2.5]` continuous canvas); visually 100% sealed across open reach (`05b`), closing grip (`06`), mid-lift (`06b`), and ground re-pickup (`10`).
  - **No artificial dark cap**: outward normals catch warm khaki-olive canvas shading seamlessly matching `explorer_cuff_canvas_{left,right}`, `kit/04-LOOK.md` weathered explorer khaki linen, and the approved tool/hand references.
  - **No separation during carry**: `08_both_carried_horizon.png` shows both hands, cuffs, torch (`0.0200 m` mount lock, `0.0000 m` drift during reach/close), and prybar (`0.0000 m` mount lock at crate and ground re-pickup) seated solidly with zero cuff separation.
  - **No lost free look**: unsteered turn-away control confirms `maxGazeDeviationDeg: 0`, `forcedGazeDetected: false`.
  - **Isolation & tests**: `captureModeHandsVisible: false`, `npx tsc --noEmit` 0 errors, `npx vitest run src/core/desktop-held-tools.test.ts` 5/5 passing.

## `origin/main`-Relative Patch & Dependencies
- Clean `origin/main`-relative patch saved as `r14-vs-main.patch` (`3` files, `833` insertions: `src/hands/loader.ts`, `src/core/engine.ts`, `src/core/desktop-held-tools.test.ts`).
- **Explicit dependency chain from `origin/main` (`a4468e49`)**:
  - Depends on R10 (`d26fa353`, desktop held-tool hand mounting + `desktop-held-tools.test.ts`), R11 (`f14bfaf0`, crate/ground reach-close-lift grasp & free look), and R12 (`0698e596`, desktop-only `explorer_forearm_continuation_{left,right}` visibility wiring in `src/core/engine.ts`).
  - Relative to R12 (`0698e596`) / R13 (`6a9d5f7b`), R14 touches **only `src/hands/loader.ts`** (`+195 / -23` lines).
- Earlier branches preserved untouched: R10 (`d26fa353`), R11 (`f14bfaf0` / `8c640a37`), R12 (`0698e596` / `d4b0cae1`), R13 (`6a9d5f7b` / `b56aab8c`).

# Status 256 — Hall Oil Numeric Spread Renderer Follow-On Patch

## Base & Follow-On Patch Identity

Verified paired trial base (identical to Status 255):
- `origin/main` at `495180bede8971d5f7147703d50a68fefcda70a5`
- Status 252 `origin/main:reports/status-252/desktop-oil.patch` (sha256 `faec8b5d8105fbf6dc983f99ef4643a4c01080fa16130b06d48f4def3b5c66fa`)
- Status 253 `035e400b35dd9556592438b98ccd075d9f0302c5:reports/status-253-desktop-torch-thumb-separation/desktop-hall-torch-dip.patch` (sha256 `b12a6b25cd4a675acf953cfb21e3f4ebdebf13b163a244254fbcfdec8e40bdd1`)

Minimal follow-on patch relative to the verified paired base:
- `reports/status-256-hall-spread/hall-numeric-spread.patch` (sha256 `ab41bf42b8eac3ec07ed38f0befe353f7f50e81faa7c2a544664440643a0a4fa`)
- `git apply --check` on the paired base: PASS.

### Before / After File Blobs (`git hash-object`)

| File | Before (Status 255 paired base) | After (with `hall-numeric-spread.patch`) |
| --- | --- | --- |
| `src/scenes/mechanisms.ts` | `be468725b140a7616eeed1751522b17a61f3c922` | `71eec3404856fb948c84da00c23b8d73d504d83a` |
| `src/walk/live-step.ts` | `7eb8fff212b443e530c3ecbe14a919131b7eb803` | `99bee8a925e3f93586910ee2c84cfc2448fac7d7` |
| `src/world/pillars/index.ts` | `4aae054e54cb26ca786547146ade9c46e9c1c823` | `8acd5c1768d9263d8d0823f8386871df6622e286` |
| `src/scenes/blockout.ts` | `b262f056f443ed6f48ff7ad6ba8ea003f637fbe2` | `b087d0f860377ee47a340cdac0ea29fc3d9606a2` |
| `src/world/pillars/pillars.test.ts` | `a4d820ba0c5712acc5d01b2ff91acb492030a692` | `12d04bdfc154b23c745e7e6ff9d25f2f1340284a` |
| `src/walk/pillars-oil.test.ts` | `6b2cad19c2216bd8e8bd4ead0317dbe86c4783c7` | `726edc8b27d26ed5918c307544144be4193a367f` |

Unchanged from paired base: `src/core/engine.ts` (`f14bd46a295aefca3cd5aa732f857415f5f6d565`), `src/hands/desktopTorch.ts` (`0590c0d284c45c2e77698aea5b9167fee7a844de`), `src/hands/desktopTorch.test.ts` (`b0c604efc06fadf407e891e7c4b4928a4a4a8386`), `src/world/pillars/geometry.ts` (`df6fb69a35ba66ccd28a0e89b72f64913eb5afa0`), `src/world/pillars/spec.ts` (`fd8f2815e361cc2c43d22aedbe5929f5febcf2ac`).

## Renderer Fix Summary

1. **Ignition-origin capture (`src/scenes/mechanisms.ts`, `src/walk/live-step.ts`)**:
   - Added `pillarsOilIgnitionOrigin: readonly [number, number] | null` (world `[x, z]`, initialized to `null`) to `MechanismState`.
   - `reachableOilHit()` in `src/walk/live-step.ts` returns the exact ray-hit `[hitX, hitZ]` on `PILLARS_OIL_BEDS` using the identical Status 252 reach & rim-clearance math, storing it in `s.mechanisms.pillarsOilIgnitionOrigin` on ignition. Repeat-use when already lit does not modify `pillarsOilFireProgress` or `pillarsOilIgnitionOrigin`.
2. **Geometry-fitted numeric spread consumer (`src/world/pillars/index.ts`)**:
   - Added pure deterministic `oilSpreadActivation(x, z, lit, progress, ignitionOrigin)` derived strictly from `PILLARS_OIL_BEDS` corner extents and the actual world `(x, z)` ignition origin (defaulting to the ramp-entry near end of `oil_trough_left` `[-2.55, -29.13]` when `ignitionOrigin` is null).
   - Extended `setTroughsLit(lit, progress?, ignitionOrigin?)` with backward-compatible defaults (`setTroughsLit(true)` -> `progress = 1`, `setTroughsLit(false)` -> `progress = 0, origin = null`) so forced fully lit film/control states and dark-start resets remain unchanged.
   - Inside `applyLightingAndEffects(t)`:
     - Each trough light in `troughLights` is gated by `oilSpreadActivation(light.position.x, light.position.z, ...)` — far trough lights stay `visible = false`, `intensity = 0` until the advancing front reaches their actual world position.
     - Each `f.isTrough === true` flame instance in `built.flameSeeds` is gated by `oilSpreadActivation(f.x, f.z, ...)` — unreached sections are zero-scaled (`0, 0, 0`), while reached sections scale smoothly over the 1.5 m front band and match the exact original full-lit matrices at `progress = 1`.
     - Unrelated wall sconces and braziers (`f.isTrough === false`), held torches, carry/recovery, and forced fully lit `setTroughsLit(true)` remain completely unchanged.
3. **Live scene wiring (`src/scenes/blockout.ts`)**:
   - `syncFromMechanisms(m)` now passes `this.pillarsUnit.setTroughsLit(m.pillarsOilLit, m.pillarsOilLit ? m.pillarsOilFireProgress : 0, m.pillarsOilIgnitionOrigin)`.

## Verification (No Render / No Browser / No Install)

- `npx tsc --noEmit`: PASS (0 errors).
- `npx vitest run src/world/pillars/pillars.test.ts src/walk/pillars-oil.test.ts src/hands/desktopTorch.test.ts src/hands/hands.test.ts src/walk/live-motion.test.ts`:
  - 5/5 test files passed, 46/46 tests passed.
  - Covers unlit, ignition edge (`progress = 0`), partial progress (`0.2`, `0.25`, `0.5`), full progress (`1.0`), forced fully lit (`setTroughsLit(true)`), reset (`setTroughsLit(false)`), left vs right trough ignition origin (proving geometry/source activation rather than instance index order), unchanged unrelated sconces, repeat-use preservation, and live `BlockoutScene.syncFromMechanisms` pass-through.

## Explicit Limits

- Per brief, no browser launch or new visual render was performed in Status 256; verification is code-level (`tsc --noEmit`, deterministic Three.js unit/scene tests, and `git apply --check`).
- Crossed-flame geometry and plume shader look remain untouched (reserved for a separate test per brief).
- `PILLARS_OIL_BEDS` dark oil bed mesh material itself is unchanged; progressive spread animates the instanced trough flames and trough point lights along the channel.
- Disk space after disposable worktree removal: `3.3G` free on `/dev/root`.

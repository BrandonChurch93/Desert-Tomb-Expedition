# Status 255 — Combined Desktop Hall Oil Ignition & Thumb-Grip Live Trial

## Source Receipt

Base commit: `origin/main` at `495180bede8971d5f7147703d50a68fefcda70a5`.

Patches applied cleanly (`git apply --check` + `git apply`, zero conflicts):
1. `origin/main:reports/status-252/desktop-oil.patch` (sha256 `faec8b5d8105fbf6dc983f99ef4643a4c01080fa16130b06d48f4def3b5c66fa`)
2. `035e400b35dd9556592438b98ccd075d9f0302c5:reports/status-253-desktop-torch-thumb-separation/desktop-hall-torch-dip.patch` (sha256 `b12a6b25cd4a675acf953cfb21e3f4ebdebf13b163a244254fbcfdec8e40bdd1`)

### Confirmed Seven Relevant File Blobs (`git hash-object`)

- `7eb8fff212b443e530c3ecbe14a919131b7eb803` — `src/walk/live-step.ts`
- `6b2cad19c2216bd8e8bd4ead0317dbe86c4783c7` — `src/walk/pillars-oil.test.ts`
- `df6fb69a35ba66ccd28a0e89b72f64913eb5afa0` — `src/world/pillars/geometry.ts`
- `fd8f2815e361cc2c43d22aedbe5929f5febcf2ac` — `src/world/pillars/spec.ts`
- `f14bd46a295aefca3cd5aa732f857415f5f6d565` — `src/core/engine.ts`
- `0590c0d284c45c2e77698aea5b9167fee7a844de` — `src/hands/desktopTorch.ts`
- `b0c604efc06fadf407e891e7c4b4928a4a4a8386` — `src/hands/desktopTorch.test.ts`

### Combined Unit Test & Type Check

- `npx tsc --noEmit`: pass (0 errors).
- `npx vitest run src/walk/pillars-oil.test.ts src/hands/desktopTorch.test.ts src/hands/hands.test.ts src/walk/live-motion.test.ts`: 4/4 files passed, 37/37 tests passed.

## Explicit Disclosure: Limited Setup & Trial-Only Overrides (Distinct from the Seven Files)

The following three temporary harness files were used ONLY inside the disposable sparse worktree (`out/work/trial-status-255`, removed after capture) and are NOT part of the seven tested source files or any committed code:

1. `src/main.ts` (temporary trial override): added `?checkpoint=hall-near-trough` initial placement (`walker = [-1.55, -3.5, -29.8]`, `areaId = '4'`, lit torch in `other_hand`) and a read-only synchronous post-draw `canvas.toDataURL('image/png')` observer (`__probe`, `__snapshots`, `__armBeforeUse`). No oil state forcing, no spread forcing, no rewinding, and no simulation pausing or freezing. Aim used a real mouse drag (`(700, 100) -> (188, 416)` -> `yaw = 1.280, pitch = -0.790`), and ignition used a single real `KeyE` press on the continuously running live loop.
2. `src/hands/font.ts` (temporary trial override): replaced the uninstalled `@fontsource/gelasio` `.woff2?url` import with an empty string and made `ensureMessageFontLoaded()` return `Promise.resolve([])` so Vite could serve without running `npm install`.
3. `tools/capture-status-255.mjs` (temporary trial driver): Playwright headless Chromium capture script (`960x540`, `deviceScaleFactor: 1`, SwiftShader).

## Live Render & Numeric-Spread Visual Consumer Findings

All four unmarked `960x540` frames were captured in one continuous unpaused LIVE run (`useTick = 24`, `light_pillars_oil`, `fixedFeetAndCamera = true`, `pageErrors = []`):

| Frame | File | Tick | Delta vs Use | `oilLit` | `oilSpreadProgress` | `dipWeight` | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Before use | `01-before-use.png` | `24` | `null` | `false` | `0` | `0` | `3fe9f2f7463385333e54609dc2122ad51f3cd7f847684aa6cfea045bce0468dc` |
| Lowest hand (+16 ticks) | `02-dip-full-hold.png` | `40` | `+16` (`+0.2667 s`) | `true` | `0.04444` | `1` | `79122910141ce6cf6f4720bef24175045c128de54f88eebe2da3f18d77009d4a` |
| Carry recovery | `03-carry-recovery.png` | `73` | `+49` (`+0.8167 s`) | `true` | `0.13611` | `0` | `e99057cf2bdf619b303395ff8840c414ba82dabdfbce450d678b53ce51f9f052` |
| Later live spread | `04-oil-spread.png` | `171` | `+147` (`+2.4500 s`) | `true` | `0.40833` | `0` | `e99057cf2bdf619b303395ff8840c414ba82dabdfbce450d678b53ce51f9f052` |

### Visual Consumer Audit for Numeric Spread (`pillarsOilFireProgress`)

- **No visual consumer reads numeric `m.pillarsOilFireProgress`** in `origin/main` (`495180be`) with these two patches applied.
- In simulation, `src/scenes/mechanisms.ts:496-497` advances `m.pillarsOilFireProgress` live (`+dtSeconds / 6.0`, progressing `0 -> 0.04444 -> 0.13611 -> 0.40833`).
- In the renderer, `src/scenes/blockout.ts:1282` only calls `this.pillarsUnit.setTroughsLit(m.pillarsOilLit)` (boolean), and `src/world/pillars/index.ts:263` toggles the entire trough flame meshes and trough lights on/off with that boolean.
- On screen:
  - `01-before-use.png` shows the dark unlit oil trough and carry torch pose.
  - `02-dip-full-hold.png` (`+16` ticks, `weight = 1.0`) shows the lowest thumb-separated torch hold (left thumb clearly lifted and separated on the upper-left side of the dark stitched leather shaft opposite the three curled fingertips on the right, sleeve below wrist) AND the entire trough flame mesh already switched on full-length.
  - `03-carry-recovery.png` (`+49` ticks, `weight = 0.0`) shows full recovery to carry pose.
  - `04-oil-spread.png` (`+147` ticks, `spread = 0.40833`) is byte-for-byte identical to `03-carry-recovery.png` (both sha256 `e99057cf2bdf619b303395ff8840c414ba82dabdfbce450d678b53ce51f9f052`) because no visual consumer animates progressive spread from `m.pillarsOilFireProgress`.

## Trace & Storage

- `trace.json` sha256: `91ec67fcae986b03798cfa2bfeb4fe0e745432d4c71c6a32b0992d0bc76c4ac3`
- Disk space after removing disposable worktree: `3.3G` free on `/dev/root` (`87%` used).
- Reference targets untouched: `S04`, `T-A`, `LOOK`, `kit/04-LOOK.md`.

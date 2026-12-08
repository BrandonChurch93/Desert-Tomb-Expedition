# Status 250: Desktop Hall Torch Full-Hold Grip Revision

## Scope, References, and Compatibility

- Branch: `agent/pillars`, starting from `e7b5375d978599ce59446f3f9a4d1228836c35f1` (no `main` edits, no deploy, no audio, no extra workers, no installation).
- Verified approved references from `config/showcase.json` (`keys.*.file` vs `sha256`):
  - `S04`: `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png` (`0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`, match `true`).
  - `T-A`: `references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png` (`5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755`, match `true`).
  - `LOOK`: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`, match `true`).
- Checked `kit/04-LOOK.md` and `kit/sheets/pillars.md`.
- Compatibility with `origin/main` (`6bf1b844e13c82a595118051f4e9d145d9c46c52`):
  - `desktop-hall-torch-dip.patch` contains `0` references to `HELD_TORCH_IN_MOUNT_POSITION` / `HELD_TORCH_IN_MOUNT_ROTATION` and retains `origin/main`'s existing tracked mount in `src/core/engine.ts`.
  - `git apply --check` of `desktop-hall-torch-dip.patch` directly on `6bf1b844`: passed cleanly (`PATCH_APPLY_ON_6BF1B844=OK`).

## Root-Cause Mesh Diagnosis and Full-Hold Grip Fix (`src/hands/desktopTorch.ts`)

- Diagnosis on the actual shown MPFB left hand (`mpfb_hand_root_left`, `src/hands/loader.ts` `'torch'` pose):
  1. In Status 248 (`e7b5375d`), `TORCH_DIP_PITCH = -0.82` rotated the torch `-0.62 rad` (`-35.5 deg`) inside the static `toolMount`, shearing the leather handle across the palm/finger cylinder, AND positive wrist yaw (`ry = +0.28` / `+0.48`) rotated the `+X` curled opposing fingers away behind the leather shaft.
  2. Status 248's `02-dip-apex.png` was also sampled at `+12` ticks (`+0.200 s`, `weight = 0.976`), before reaching full hold `[0.22 s, 0.36 s]`.
  3. Pitching the forearm negative (`rx < 0`) lifts the `+Z` sleeve cuff into the camera sightline and occludes the thumb; keeping `rx` positive (`+0.36`, offsetting `forearm.rotation.x = -0.24`) drops the forearm downward below the wrist for zero sleeve occlusion.
- Fix in `src/hands/desktopTorch.ts`:
  - Carry pose unchanged: `carry = [-0.22, -0.14, -0.54, 0.14, 0.24, -0.12]`, `TORCH_CARRY_PITCH = -0.2`.
  - Full-hold dip pose revised to `dip = [-0.14, -0.14, -0.64, 0.36, 0.04, -0.34]`, `TORCH_DIP_PITCH = -0.52`:
    - `rx = +0.36` keeps the forearm/canvas cuff cleanly below the sightline.
    - `ry = +0.04` (reduced from carry's `+0.24`) rotates the `+X` opposing curled fingers forward into clear view on the right side of the stitched leather shaft while keeping the thumb clearly visible on the opposite (left) side.
    - `px = -0.14, py = -0.14, pz = -0.64, rz = -0.34, TORCH_DIP_PITCH = -0.52` dips the burning torch head clearly inward and forward over the dark oil channel while keeping both the thumb and opposing curled fingers well above the lower frame edge with zero digit fusion and no floating copy.

## Verification

- `npx tsc --noEmit`: 0 errors.
- `npx vitest run src/hands/desktopTorch.test.ts src/hands/hands.test.ts src/walk/live-motion.test.ts`: 3 files, 18/18 tests passed (including explicit `desktopTorchDipFactor(0.3) === 1` check).
- `git apply --check` on `origin/main` (`6bf1b844`): passed cleanly.

## Live Capture, Exact Full-Hold Sampling, and Timing

- Mode and URL: `http://127.0.0.1:5173/?mode=live&scene=blockout&tier=rough&checkpoint=hall-near-trough` (`960x540`, silent, fixed camera).
- Matched walker pose: `[-1.55, -3.5, -29.8]`, `yaw = 1.280`, `pitch = -0.790`; `fixedCameraCheck = true` across all 20 captured frames (`errors = 0`).
- Ignition edge: real `KeyE` press at tick `21` (`simTime = 0.3500 s`), firing `light_pillars_oil` (`Lit Hall of Pillars oil trough (oil_trough_left)`).
- Sequence span: 20 frames from tick `18` (`0.3000 s`) to tick `75` (`1.2500 s`), `simSpanS = 0.9500 s` at 60 Hz; silent H.264 clip `dip-sequence.mp4` (`960x540`, `duration = 1.080 s`, `21` encoded frames, `107,648` bytes).

| Still | Source Frame | Tick | Sim Time (s) | Delta from `KeyE` | Dip Age (s) | Phase | Weight | Visual Check |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `01-carry-aimed.png` | `f-001.png` | 21 | 0.3500 | 0 (pre-press) | — | `carry` | `0.0000` | Byte-for-byte identical to Status 247/248 carry (`522c6b1e...`); unlit oil trough |
| `02-dip-full-hold.png` | `f-007.png` | 39 | 0.6500 | +18 | 0.3000 | `hold` | `1.0000` | Exact programmed full hold; thumb (left) and three separated opposing curled fingers (right) clearly read on opposite sides of the stitched leather shaft well above the lower frame edge while torch head dips over igniting oil trough |
| `03-recovery-aimed.png` | `f-017.png` | 69 | 1.1500 | +48 | 0.8000 | `restored` | `0.0000` | Clean recovery to exact carry pose with oil trough blazing |

## Positive and Negative Results

- Positive: at exact programmed full hold (`+18` ticks / `+0.3000 s`, `phase = hold`, `weight = 1.0000`), both the thumb (left) and separated opposing curled fingers (right) read clearly on opposite sides of the stitched leather shaft well above the lower frame edge, with zero sleeve occlusion, zero digit fusion, and unmistakable inward/forward torch dip over the dark oil bed; carry (`01-carry-aimed.png`) is byte-for-byte unchanged; recovery (`03-recovery-aimed.png`) restores cleanly; `fixedCameraCheck = true`; 18/18 tests and `tsc --noEmit` pass; patch applies cleanly to `6bf1b844` with 0 `HELD_TORCH_IN_MOUNT` references.
- Negative / limits: desktop `KeyE` `tier=rough` live blockout framing only (no physical-contact claim, no XR/headset claim, no look/lighting/flame edits); headless SwiftShader capture steps the live loop in 3-tick (`0.05 s`) increments to sample exact `+18` ticks (`+0.3000 s`) cleanly, producing a ~19.4 fps effective cadence in `dip-sequence.mp4` rather than 60 fps real-time capture.

## Original File Hashes (SHA-256)

- `01-carry-aimed.png`: `522c6b1e20776025bcfc65d464879d44f863970677fe2591b2e3de28369d6377`
- `02-dip-full-hold.png`: `59e412ab68ce1e025bd55ce4dd2710719370bef9a3e2e7189a5aed143056d879`
- `03-recovery-aimed.png`: `a49858a17c9994171cad20e53097a2485f36798985f02d275f99efb6beaa9eb2`
- `desktop-hall-torch-dip.patch`: `b48bd4b8bf18f9681ea458d2570be5ea9f6178a26e3d819f45f0bc695be61e41`
- `dip-sequence.mp4`: `a4133f40b2db9e99820dc5903afd82b13cedbd9cc73d7d4d2644f49733e89752`
- `trace.json`: `47c84472870a07a3e91a4e1631aa48ce8030dcd2f93d75391b7dabb484347abf`

# Status 253 — Desktop Hall Torch Lowest-Hold Thumb Separation

## Summary

On the existing Hall trial (`30444cee`, `agent/pillars`, verified against `origin/main` at `6bf1b844e13c82a595118051f4e9d145d9c46c52`), updated only the lowest desktop torch hold (`u = desktopTorchDipFactor(age)`) in `src/hands/desktopTorch.ts` so the left thumb lifts and separates clearly from the dark stitched leather shaft opposite the three curled fingertips. Carry (`u = 0`), recovery (`u = 0`), approach, camera, lighting, flames, and XR/film mounts remain unchanged.

## Exact Source Change (`desktop-hall-torch-dip.patch`)

Only `src/hands/desktopTorch.ts`, `src/hands/desktopTorch.test.ts`, and `src/core/engine.ts` are touched (`0` `HELD_TORCH_IN_MOUNT` references):

- `dip` wrist pose in `src/hands/desktopTorch.ts`: yaw nudged from `0.04` to `0.08` (`[-0.14, -0.14, -0.64, 0.36, 0.08, -0.34]`); `carry` remains `[-0.22, -0.14, -0.54, 0.14, 0.24, -0.12]`.
- Added `DIP_THUMB_BONE_DELTAS` applied on MPFB bones `thumb_01_l` (`[-0.22, 0.48, 0.62]`), `thumb_02_l` (`[-0.32, 0.12, 0.08]`), and `thumb_03_l` (`[-0.32, 0, 0]`) — plus procedural fallback `left.fingers.thumb.{base,mid}` — scaled linearly by `u = desktopTorchDipFactor(age)` so `u = 0` at carry and recovery leaves all bones untouched, and saved/restored bit-for-bit in `finally` (even if `draw()` throws).
- Updated `src/hands/desktopTorch.test.ts` with a dedicated test verifying carry/recovery invariance, full-hold (`+0.30 s`) thumb abduction on `thumb_01_l` / `thumb_02_l` / `thumb_03_l`, and exact quaternion restoration after normal draw and throw.

## What Actually Changed on Screen

Compared unmarked side-by-side against Status 250 baseline (`reports/status-250-desktop-torch-full-hold-grip/02-dip-full-hold.png`, `03-recovery-aimed.png`) at identical fixed camera (`pos = [-1.55, -1.85, -29.8]`, `yaw = 1.280`, `pitch = -0.790`, `fov = 42.996`), ordinary player scale (`960x540`, `tier=rough`), and real `KeyE` -> `light_pillars_oil`:

- **Full hold (`02-dip-full-hold.png`, `+18` ticks, `+0.300 s`, `weight = 1.0`)**: In Status 250 the left thumb sat tucked low against the lower-left leather wrap. In Status 253 the thumb lifts and abducts clearly on the upper-left side of the stitched leather shaft, with a distinct sunlit knuckle and warm highlight on the thumb tip/nail at the upper edge of the leather, cleanly separated opposite the three curled fingertips on the right side of the leather. The khaki rolled sleeve cuff remains below the wrist with no occlusion, and the stitched dark leather grip stays legible between thumb and fingertips.
- **Recovery (`03-recovery-aimed.png`, `+49` ticks, `+0.8167 s`, `weight = 0.0`)**: Matches Status 250 recovery; torch, hand, camera, lighting, and oil-trough flames are preserved.

## Verification

- `npx tsc --noEmit`: pass (0 errors).
- `npx vitest run src/hands/desktopTorch.test.ts src/hands/hands.test.ts src/walk/live-motion.test.ts`: 3 files passed, 19/19 tests passed.
- `git apply --check` on `6bf1b844`: pass; `HELD_TORCH_IN_MOUNT` refs in patch: `0`.
- Headless capture errors: `0`; `fixedCameraCheck`: `true`.

## Files & SHA-256

- `desktop-hall-torch-dip.patch`: `b12a6b25cd4a675acf953cfb21e3f4ebdebf13b163a244254fbcfdec8e40bdd1`
- `02-dip-full-hold.png`: `f5b61f84193c69d13fb4d82afbd011ee122a1dd34bc84824171e5012502b4f63`
- `03-recovery-aimed.png`: `1eaad0342b4a6fa086a5319566726135a01c95b545c77949a989c3ceb0530f44`
- `trace.json`: `57750a100cf5ad7d9714f81f6c1f2ac16ae647a5f2ca97ba3b31cfa041eda212`
- Reference targets used (unmodified):
  - `S04`: `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png` (`0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`)
  - `T-A`: `references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png` (`5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755`)
  - `LOOK`: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`)

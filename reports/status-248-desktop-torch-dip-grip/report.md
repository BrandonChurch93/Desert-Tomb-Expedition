# Status 248: Desktop Hall Torch Dip Grip-in-Frame Adjustment

## Scope and Compatibility

- Branch: `agent/pillars` (isolated packet only; no edits to `references/`, `world/`, `sound/`, `config/`, `kit/PROGRESS.md`, XR, film, camera, lighting, flame, reach, oil interaction, or game mechanics).
- Base checked: `origin/main` `6bf1b844e13c82a595118051f4e9d145d9c46c52` (`PATCH_APPLY_CHECK=OK` via `git apply --check` on `6bf1b844`).
- `HELD_TORCH_IN_MOUNT` compatibility: `desktop-hall-torch-dip.patch` contains 0 references to `HELD_TORCH_IN_MOUNT_POSITION` or `HELD_TORCH_IN_MOUNT_ROTATION` and retains `origin/main`'s existing tracked mount in `src/core/engine.ts`.
- Disk headroom gate before capture: `/dev/root` had `13G` free (`48%` used); no repeat on a failed host.

## Narrow Dip Adjustment (`src/hands/desktopTorch.ts`)

- Carry pose unchanged: `carry = [-0.22, -0.14, -0.54, 0.14, 0.24, -0.12]`, `TORCH_CARRY_PITCH = -0.2`.
- Dip pose adjusted from Status 247 (`[-0.12, -0.44, -0.82, -0.42, 0.18, -0.18]`, `TORCH_DIP_PITCH = -0.62`) to `dip = [-0.15, -0.17, -0.66, 0.26, 0.36, -0.16]`, `TORCH_DIP_PITCH = -0.82`.
- Why this keeps the grip visible above the lower frame edge: keeping `y = -0.17` and moderate forward reach `z = -0.66` with forearm pitch `rotX = +0.26` keeps the cuff/forearm below the camera sightline so the camera looks over the top of the hand, exposing both the thumb (left) and opposing curled fingers (right) wrapping the stitched leather shaft above the bottom border while pitching the burning torch head down over the aimed oil channel.
- Tool remains parented to `handsPair.left.toolMount` during the desktop draw pass and is restored immediately in `finally`; no floating copy.

## Verification

- `npx tsc --noEmit`: passed with 0 errors.
- `npx vitest run src/hands/desktopTorch.test.ts src/hands/hands.test.ts src/walk/live-motion.test.ts`: 3 files, 18/18 tests passed.
- `git apply --check` of `desktop-hall-torch-dip.patch` against `origin/main` (`6bf1b844`): passed cleanly.

## Continuous Desktop Capture and Timing

- Mode and URL: `http://127.0.0.1:5173/?mode=live&scene=blockout&tier=rough&checkpoint=hall-near-trough` (viewport `960x540`, `mode=live`, no audio).
- Matched walker pose: `[-1.55, -3.5, -29.8]`, `yaw = 1.280`, `pitch = -0.790` (via real mouse drag `(-512 px, +316 px)`).
- Trigger: real `KeyE` press at tick `125` (`simTime = 2.0833 s`), firing `light_pillars_oil` (`Lit Hall of Pillars oil trough (oil_trough_left)`).
- Sequence span: 10 captured simulation frames from tick `92` (`1.5333 s`) to tick `194` (`3.2333 s`), `simSpanS = 1.7000 s` at 60 Hz (`wallSpanMs = 17833 ms` under software SwiftShader WebGL).
- Encoded video (`dip-sequence.mp4`): H.264 `960x540`, normal-speed variable-step playback timed from true simulation tick deltas (`simDelta / 60 s`), `duration = 1.880 s` (`ffprobe`, `11` encoded frames including terminal hold, `137,494` bytes).

| Still | Source Frame | Tick | Sim Time (s) | Delta from `KeyE` | Dip Age (s) | Visual State |
| --- | --- | --- | --- | --- | --- | --- |
| `01-carry-aimed.png` | `f-002.png` | 113 | 1.8833 | -12 | — | Aimed carry pose before `KeyE`; thumb and opposing fingers wrap stitched leather shaft above lower edge; unlit oil trough |
| `02-dip-apex.png` | `f-004.png` | 137 | 2.2833 | +12 | 0.200 | Held dip apex; thumb (left) and opposing curled fingers (right) visibly wrap the stitched leather shaft above the lower frame edge while torch head dips low over igniting oil trough |
| `03-recovery-aimed.png` | `f-007.png` | 173 | 2.8833 | +48 | 0.800 | Restored carry pose matching `01-carry-aimed.png`, oil trough blazing |

## Comparison Against Status 247 (`af13aa69`) and Approved `S04` (`kit/04-LOOK.md`)

- Against `reports/status-247-desktop-torch-dip/03-dip-onset.png` (`af13aa69`, tick 125, +16 at 60 Hz): in `af13aa69`, only the torch head and upper wooden shaft showed at the bottom border while the entire grip was below frame. In `02-dip-apex.png` (tick 137, +12 at 60 Hz), the cuff edge sits near the lower-left border and both the thumb and opposing curled fingers visibly wrap the leather shaft above the lower frame edge while the torch head dips into the dark oil channel.
- Against `reports/status-247-desktop-torch-dip/02-carry-aimed.png` and `04-recovery-aimed.png`: `01-carry-aimed.png` (`304,503` bytes) and `03-recovery-aimed.png` (`324,493` bytes) match Status 247 byte-for-byte, confirming zero drift to carry, recovery, camera, lighting, flame, or oil-ignition visuals.
- Against `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png` and `kit/04-LOOK.md`: this work is `tier=rough` live blockout framing only; the Hall look, lighting, oil flames, and materials were intentionally left unchanged per scope.

## Positive and Negative Results

- Positive: at dip apex (`tick 137`, `+12` ticks / `+0.200 s`), the gripping hand (thumb on the left, opposing curled fingers on the right) visibly wraps the existing stitched leather shaft above the lower frame edge while the burning torch head dips forward and down over the aimed oil channel; carry (`tick 113`) and recovery (`tick 173`) match Status 247 byte-for-byte; `desktop-hall-torch-dip.patch` applies cleanly to `origin/main` (`6bf1b844`) with 0 `HELD_TORCH_IN_MOUNT` references; 18/18 unit tests and `tsc --noEmit` pass; 0 runtime console/page errors.
- Negative / limits: headless SwiftShader captures ~0.56 real-time fps (`wallSpanMs = 17833 ms` for `1.70 s` of 60 Hz simulation), so `dip-sequence.mp4` is assembled from 10 discrete live-loop frames timed to their exact simulation tick deltas (~5.7 fps effective cadence) rather than 60 fps real-time video; this is desktop `KeyE` animation framing only, with no physical-contact claim and no XR/headset claim.

## Original File Hashes (SHA-256)

- `01-carry-aimed.png`: `522c6b1e20776025bcfc65d464879d44f863970677fe2591b2e3de28369d6377`
- `02-dip-apex.png`: `4a23637b58306c969c8150ac2b06141a2b64867f20fc5b5a1b051680644de8a6`
- `03-recovery-aimed.png`: `729d05299f5aacbcd788872def89272535df797b247ee8b42a97982620ecf746`
- `desktop-hall-torch-dip.patch`: `06d05732381423dfec2019f1f6b57a31b1ae11a84ab567ab6eb5f7dae95e2763`
- `dip-sequence.mp4`: `e037e94c8dc72117f8a850db18e85a277a342279d05a09d24af381b939ea16fd`
- `trace.json`: `795eecb280835980dac4185cc6e078c9481056049829ee36412627930158bc8a`

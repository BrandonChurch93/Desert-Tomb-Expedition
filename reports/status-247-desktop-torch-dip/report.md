# Status 247 · Ordinary Desktop Hall-of-Pillars Carried Torch & Dip

- **Branch:** `agent/pillars` (isolated patch + visual evidence; `main` untouched)
- **Disk headroom verified:** `13G` free (`48%` used on `/dev/root`)
- **Approved S04 reference verified:** `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png` — SHA-256 `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999` (exact match)
- **Baseline before views:** `reports/status-246-hall-oil-fpv-live/03-aimed-at-trough.png` and `reports/status-246-hall-oil-fpv-live/04-onset.png` from commit `692df2b5cb9bafbcfce765c27dff757eb61641a1`

## Root Cause Established in Code

The disappearance in Status 246 was caused by the **ordinary desktop view** (`Engine.drawDesktopLive`), not by the checkpoint and not by a missing asset:

- `BlockoutScene.buildBuiltToolsAndHands()` already constructs `handsPair` (upgraded to the MPFB hero hand GLB in browser) and `torchAsset` / `toolMeshes.get('torch')` (upgraded to the Blender hero torch GLB in browser), and `BlockoutScene.syncTools()` hides `tool_torch` whenever `torch.location` is `'other_hand'` or `'main_hand'` and it is not parented to `handsPair.left.toolMount` / `right.toolMount`.
- `Engine.drawDesktopLive()` (`src/core/engine.ts`) only checked `this.desktopBar()` (prybar in `main_hand`) and wrapped `drawLive()` in `withDesktopPrybar()`. It never borrowed or mounted the carried torch and gripping left hand in ordinary desktop `mode=live`.

## Isolated Change (`desktop-hall-torch-dip.patch`)

Touches only 3 files (`src/hands/desktopTorch.ts`, `src/hands/desktopTorch.test.ts`, `src/core/engine.ts`). Zero changes to ignition reach, oil spread, camera framing, headset, film, or the close-up flame seam.

- **`src/hands/desktopTorch.ts`:** Mirror of `src/hands/desktopPrybar.ts`. Borrows the existing `handsPair.left` (with `left.setGrip('torch')` and `desktopSleevePanel` on `explorer_cuff_canvas_left`) and `toolMeshes.get('torch')` for the ordinary desktop Hall-of-Pillars frame only, restoring parent, transform, grip, sleeve geometry, and visibility in `finally` even if `draw()` throws.
  - Carry pose: `[-0.22, -0.14, -0.54]`, wrist rot `[0.14, 0.24, -0.12]`, torch pitch `-0.20`.
  - Dip timing (`60 Hz` simulation ticks): `TORCH_DIP_DOWN = 0.22 s`, `TORCH_DIP_HOLD = 0.36 s`, `TORCH_DIP_END = 0.76 s`.
  - Dip apex: `[-0.10, -0.34, -0.76]`, wrist rot `[0.08, 0.34, -0.42]`, torch pitch `-0.58` (lowers forward and inward toward the aimed oil while keeping the forearm anchored in the lower-left corner).
- **`src/core/engine.ts`:**
  - `desktopHallTorch()` gates strictly on `ordinaryDesktop() && areaId === '4'` with torch held in `other_hand` or `main_hand`.
  - `interactBlockout()` records `desktopTorchDipTick = walkSim.state.tick` on the real desktop use event (`!by && r.action === 'light_pillars_oil' && this.desktopHallTorch()`).
  - `drawDesktopLive()` composes `withDesktopPrybar` (if held) and `withDesktopTorch` (`keepRight = Boolean(bar)`).
- **Verification:** `npx tsc --noEmit` (0 errors); `npx vitest run src/hands/desktopTorch.test.ts src/hands/hands.test.ts src/walk/live-motion.test.ts` (18/18 passed).

## Matched Live Player Views & Event/Tick Trace (`trace.json`)

Driven on `/?mode=live&scene=blockout&tier=rough&checkpoint=hall-near-trough` (same walker position `[-1.55, -3.5, -29.8]` and mouse-drag aim `yaw = 1.280, pitch = -0.790` as Status 246; `handsLoaded = true`, 0 console/page errors):

1. **`01-carry-hall.png`** (`tick 12`, `yaw = 0, pitch = 0`, `oilLit = false`): carried lit hero torch and gripping MPFB left hand visible in lower-left of ordinary desktop Hall view.
2. **`02-carry-aimed.png`** (`tick 98`, `yaw = 1.280, pitch = -0.790`, `oilLit = false`, matched to Status 246 `03-aimed-at-trough.png`): aimed down at dark recessed oil bed before `KeyE`, torch upright in carry pose.
3. **Real desktop `KeyE` use event at `tick 109`:** `{"tick": 109, "action": "light_pillars_oil", "detail": "Lit Hall of Pillars oil trough (oil_trough_left)"}`.
4. **`03-dip-onset.png`** (`tick 125`, `+16` ticks / `0.267 s` after `KeyE`, `oilLit = true, progress = 0.0444`, matched to Status 246 `04-onset.png`): torch lowered forward and inward toward the aimed oil bed as ignition erupts, with no forearm obstruction.
5. **`04-recovery-aimed.png`** (`tick 161`, `+52` ticks / `0.867 s` after `KeyE`, `oilLit = true, progress = 0.1444`): gripping hand and torch cleanly returned to carry pose while oil burns.
6. **`05-recovery-hall.png`** (`tick 257`, `yaw = 0, pitch = 0`, `oilLit = true, progress = 0.4111`): returned to aisle view with carried torch back in carry as fire spreads down the troughs.

## Honest Limitations

- **Scoped to Hall of Pillars (`areaId === '4'`):** Per brief, ordinary desktop torch rendering is gated to `areaId === '4'` only.
- **Trigger on successful ignition only:** The dip triggers on the real desktop `light_pillars_oil` action (`KeyE`/click on aimed oil within existing reach), not on off-target misses or unlit carry.
- **No physical flame-to-oil contact collision:** The dip is a deterministic camera-space gesture matching the existing gaze/reach `light_pillars_oil` trigger (no reach change or camera reframing). At the steep downward aim angle (`pitch = -0.79`), the gripping hand sits just below the bottom frame edge at dip apex while the torch shaft, brass collar, iron cage, and flame remain clearly visible over the oil bed.
- **Harness note:** `@fontsource/gelasio` is absent from the sandbox `node_modules`, so the temporary Vite capture server stubbed `src/hands/font.ts` to boot `mode=live` (not part of the patch).

## Original File Hashes (SHA-256)

- `01-carry-hall.png`: `34187a592f7f07eeefefb5c1cf785d313efdb660116de7c6ad621cab908b5581`
- `02-carry-aimed.png`: `522c6b1e20776025bcfc65d464879d44f863970677fe2591b2e3de28369d6377`
- `03-dip-onset.png`: `d93561ffeb9c5c0d0b4577ffef1c133f2cdfee244625578dab2f201938d62638`
- `04-recovery-aimed.png`: `729d05299f5aacbcd788872def89272535df797b247ee8b42a97982620ecf746`
- `05-recovery-hall.png`: `b43cc44b7eb3500cbb328d18d060a7f4f3bb38cda17593e265f0bfe6fff3003b`
- `trace.json`: `e337458675ae659614297b6863c8903b08d9ff2745dbd5bd05c92bf23b618e6a`
- `desktop-hall-torch-dip.patch`: `5b1daa7a907affe26dd07cb6624402de32d6ccff000c77e3a4648f9f56f0e2eb`

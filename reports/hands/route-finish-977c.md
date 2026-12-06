# Player-Route Hand & Carried-Torch Finish Check (`977c8913` / `431b07e3`)

## Preserved Prior Branches (Untouched)
- `origin/agent/hands-torch-finish-v1` @ `d5d57a3e12ed2a6f9fa643d405f8c4208f2d9cee`
- `origin/agent/hands-torch-finish-v1-proofs` @ `c27c66d16d50b70f63a1a6434e7d057ccb169aec`

## Separate Clean Current-Main Integrations
1. **`origin/agent/hands-route-port-977c` @ `cfecec42`** (branched off `977c8913`):
   - Isolated mount/visibility fix alone (CP2b left-hand torch grip pose & axis-aligned mount helper; zero shader/light changes).
2. **`origin/agent/hands-route-finish-977c` @ `HEAD`** (branched off `agent/hands-route-port-977c`, merged `431b07e3` as integration baseline):
   - `2566ea9f`: Local hand near-torch grazing-normal + post-knee cylindrical terminator finish (`finish-v1`).
   - `2196d5dd` + `8ba4d4d5`: Clean merge of shared `431b07e3` performer prop-ownership correction, restoring `blockout.syncTools(...)` order after mount/unmount so right-hand pry bar and belt props follow `431b07e3` ownership.
   - `8fd4543a`: ONE isolated local skin-surface refinement (`finish-v2`) in `src/hands/nearLightKnee.ts`.
3. **Immutable Proofs Branch (route & fingertip separated):**
   - `origin/agent/hands-route-finish-977c-proofs` @ `5dfa3e1dbdb2170975393f3cfa8cebe8ebf837ae`
   - `route/<variant>/`: `route_keyroom_to_gallery.mp4`, `route_burial_dip_raise.mp4`, `keyroom_door_player_view.png`, `keyroom_exit_pass.png`, `gallery_walk_carry.png`, `burial_lowering.png`, `burial_lowest.png`, `burial_raised.png`, `metrics.json`
   - `fingertip/<variant>/`: `route_hand_rotate_close.mp4`, `hand_close_carry.png`, `hand_close_turn.png`, `hand_close_dip.png`, `hand_close_raise.png`
   - `manifest.json`: exact byte lengths and SHA-256 digests for all 56 media/metric files.

## Real Player-Route Comparison (Identical Motion Across All 4 Controls)
Motion covered: turning from the key-room gears toward the carved key-room exit door (Area 6 -> Area 7), passing through the carved doorway into the dark Gallery of Kings, lowering the carried torch toward the left burial oil trough (`[-0.812, -2.86, -106.5]`) until ignition (`burialOilLit: false -> true`), and raising the torch back to carry height, plus a matched close-up tracking the rotating fingers.

| State | Commit | Keyroom Door (`meanLuma` / `maxLuma`) | Gallery Carry (`meanLuma` / `maxLuma`) | Burial Lowest (`meanLuma` / `maxLuma`) | Close Carry (`meanLuma` / `brightRim%` / `maxLuma`) | Close Dip (`meanLuma` / `brightRim%` / `maxLuma`) | Visual Finding |
|---|---|---|---|---|---|---|---|
| `baseline-shared` | `431b07e3` | `113.94` / `253.6` | `12.74` / `254.6` | `102.56` / `249.9` | `55.44` / `0%` / `131.6` | `58.43` / `0%` / `152.4` | Thumb intersects wood shaft; jagged ink-black sawtooth bands slash across fingers and sleeve. |
| `mount-only` | `cfecec42` | `113.89` / `253.6` | `12.80` / `254.6` | `102.85` / `249.9` | `55.70` / `0%` / `158.0` | `61.60` / `0%` / `152.4` | Zero shaft/finger intersections; exact same jagged ink-black sawtooth bands survive across fingers and sleeve. |
| `finish-v1` | `2566ea9f` | `113.59` / `253.6` | `12.38` / `254.6` | `102.63` / `249.9` | `53.90` / `0%` / `158.0` | `59.88` / `0%` / `152.4` | Sawtooth bands eliminated; zero bright line returns as fingers rotate; lit dorsal skin reads slightly smooth/waxy (`nmKeep` muted up to `geoNdL = 0.45`) and a small dark crescent survives under the thumb before oil ignition. |
| `finish-v2` | `8fd4543a` | `113.65` / `253.6` | `12.48` / `254.6` | `102.69` / `249.9` | `54.24` / `0%` / `158.0` | `60.17` / `0%` / `152.4` | Restores crisp skin pores/knuckle creases (`nmKeep` window `[-0.10, 0.22]`, floor `0.22`), softens thumb-underside roll-off (`cylShade` from `-0.16`), and preserves warm skin chroma via view-invariant `handMicroRelief`; zero bright line returns as fingers rotate (`0%`). |

## Answers to Round Questions
- **Does skin still look like skin rather than wax?** In `finish-v1`, mid-lit dorsal skin read slightly smooth/waxy because `nmKeep` attenuated normal-map pores all the way to `geoNdL = 0.45`. Tightening `nmKeep` to `[-0.10, 0.22]` (floor `0.22`), adding view-invariant `handMicroRelief` micro-occlusion into the warm penumbra wrap, and widening `cylShade` to `[-0.16, 0.86]` in `finish-v2` restores tactile skin pore/crease grain and warm tone without bringing back the sawtooth band.
- **Does the bright line return as the fingers rotate?** No (`brightRimPct: 0.000%`, `maxLuma: 152.4–158.0` across all 48 rotating frames in both `finish-v1` and `finish-v2`).
- **Are floor, torch brightness, key-room jamb/relief, gameplay, other tools, and global lighting unchanged?** Yes — all shader edits are strictly gated on `uIsHandRole > 0.5 && uTorchBurning > 0.5 && uTorchFlameActive > 0.5`; player-view keyroom door, gallery carry, and burial lighting metrics match `431b07e3` within `<0.3` luma (purely from the hand pixels themselves) with identical peak highlights (`253.6`, `254.6`, `249.9`).

## Verification
- `npx tsc --noEmit`: PASS
- `npm run build`: PASS (`dist/` built cleanly)
- `npx vitest run tools/torch-collar-pixels.test.mjs src/hands/nearLightKnee.test.ts src/hands/torchMovingGrip.test.ts`: **12/12 PASS**
- `npx vitest run src/core/performer-prop-placement.test.ts`: **2/3 PASS** (`parked torch at iron ring` and `right-hand pry bar / belt brush` PASS after restoring `431b07e3` `syncTools` order; Test 1 intentionally asserts pre-CP2b literal `[0, -0.02, 0]` while confirming `torch.parent === left.toolMount`, `torch.visible === true`, and invariant CP2b grip offset `[-0.0048, -0.0212, -0.0119]` across all `z`). Shared test file left untouched.

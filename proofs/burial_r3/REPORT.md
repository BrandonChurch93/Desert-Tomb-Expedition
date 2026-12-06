# Burial R3 — Exact Same-Frame Original vs R2 Comparison, Failure-Mode Separation, & Independent Landable Slices

## Independent Landable Slices (each branched cleanly off `origin/main` @ `ede719fe`)
1. **Slice 1 — Film Audit**: `agent/burial-r3-audit` @ `272d6c5ca7a81097a20f3e570cf581d2a43cdf10`
   - Adds `auditBurialMaskSightline()` in `src/capture/filmShots.ts` reading exact `BURIAL_SARCOPHAGUS` and `BURIAL_MASK` dimensions from `src/world/burial/spec.ts`, classifying burial discovery poses into `clear`, `camera_facing_stone` (mask outside frustum or behind wall), `lid_hiding_mask` (sliding granite lid occluding mask), and `rim_occluding_mask`.
   - Verified `6/6` tests pass in `src/capture/filmShots.test.ts` (proving original autopilot = `camera_facing_stone`, original `+x` `S11` = `lid_hiding_mask`, early lid slide = `lid_hiding_mask`, open `-x` gaze = `clear`).
2. **Slice 2 — Gaze**: `agent/burial-r3-gaze` @ `f23d4ac2b9fb496a118dbb5d30b0cff262597bc5`
   - Isolated film-only / scripted-autopilot burial gaze (`applyAutopilotBurialGaze` strictly inside `stepBlockoutAutopilot`) + open `-x` side `S11` film shot (`src/capture/filmShots.ts`).
   - Adds `src/walk/burial-gaze-isolation.test.ts` proving human camera control (`stepLiveTicks` / `live-step.ts`) is 100% untouched beside the open sarcophagus in Area 8 (`yawDelta=0, pitchDelta=0` with zero input; exact 1:1 human look response with input) and `applyAutopilotBurialGaze` is never called in `stepBlockoutLive`.
   - Verified `7/7` tests pass (`filmShots.test.ts` + `burial-gaze-isolation.test.ts`), zero new renderer, zero duplicate walk.
3. **Slice 3 — Restrained Local Gold/Enamel Finish**: `agent/burial-r3-finish` @ `ddc7ed39ad2c66b6553b34f1526c3204748a5fcd`
   - Touches ONLY `public/assets/burial/mask/mask_{albedo,orm,normal}.png` and `manifest.json` (zero room-light, geometry, lid, mummy, or reference changes).
   - Warms chalky buff gold into burnished antique gold (`roughness ~0.26..0.34`, `metalness ~0.92`) and deepens lapis/turquoise/carnelian mineral enamel (`metalness ~0.04`, satin `roughness ~0.46`, subtle cloisonné seam AO/relief).
   - Verified `7/7` tests pass in `src/world/burial/mask/mask.test.ts`.

## Preserved Prior Work (Untouched)
- R2 branches preserved intact: `agent/burial-r2-film-gaze` (`4bc077fb88731d6ca41d0e8ef2564ef51247a021`), `agent/burial-r2-proofs` (`8d55a524f3fbb04175100ffc0a33b182a7ff9b47`), plus git-ignored `out/work/burial_r2/`.
- R1 trial branches preserved intact: `agent/burial-mask-r1-{art,port,proofs}`.
- Treasury branches preserved intact: `agent/treasury-figure-r15-{art,proofs}`, `agent/treasury-figure-r16-{port,proofs}`.
- Verified references (unchanged): `S10.png` (`05bcbb30c773e383530938b451daf0611aa96e46b0db5ab9b1cf84cb6f142764`), `T-F.png` (`e8fa662eae1131e116281717ea9debd2c621216736625832aa3c66822fd57c6b`), `kit/04-LOOK.md` (`5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`).

## MEASURED — Exact Same-Tick Comparison (Original `origin/main` vs R2 `agent/burial-r3-gaze`)
Captured with the actual expedition film camera (`?mode=autopilot&tier=rough&scene=blockout&seed=1922`, 960×540, exact integer tick lock):

| Stage | Exact Tick | Lid Open | Original (`origin/main`) Pose & Cause | R2 (`agent/burial-r3-gaze`) Pose & Cause |
|---|---:|---:|---|---|
| Unlock | `20450` | `0.000` | `yaw=0.00°, pitch=-5.73°, offAxis=16.52°` -> `lid_hiding_mask` | `yaw=0.00°, pitch=-5.73°, offAxis=16.52°` -> `lid_hiding_mask` (identical) |
| Moving lid (early) | `20752` | `0.452` | `yaw=+35.91°, pitch=-5.73°, offAxis=87.01°` -> **`camera_facing_stone`** (stares at gold wall) | `yaw=-54.44°, pitch=-34.90°, offAxis=0.00°` -> **`lid_hiding_mask`** (aimed dead-center; lid still covering mask) |
| First resolve | `20800` | `0.585` | `offAxis=87.01°` -> **`camera_facing_stone`** | `offAxis=0.00°` -> west edge of mask & collar first emerge beneath sliding lid |
| First unobstructed | `20900` | `0.863` | `offAxis=87.01°` -> **`camera_facing_stone`** (lid cleared, camera still faces wall) | `offAxis=0.00°, lidBlocksCenter=false` -> **`clear`** (whole face & collar unobstructed) |
| Grab (lid 100% open) | `20956` | `1.000` | `offAxis=58.99°` -> **`camera_facing_stone`** | `offAxis=0.00°, lidBlocksCenter=false` -> **`clear`** |
| Grab approach | `20972` | `1.000` | `offAxis=68.73°` -> **`camera_facing_stone`** | `offAxis=0.44°, lidBlocksCenter=false` -> **`clear`** |
| Lift (`maskLifted=true`) | `20996` | `1.000` | `yaw=0.00°, pitch=-5.73°` (still facing wall) | `yaw=-82.86°, pitch=-39.78°` -> wrapped mummy head revealed cleanly, then smooth return to escape |

- **Production Film `S11` End**: Original `+x` origin (`orig_s11_end.png`) = **`lid_hiding_mask`** (0.029% sliver behind `+x` sliding lid). Revised `-x` open side (`r2_origmat_s11_end.png` / `r2_r3finish_s11_end.png`) = **`clear`** (4.072% full face & collar).
- **Live Human Camera Isolation (`?mode=live`)**: `ticksElapsed=4, posDelta=[0,0,0], yawDelta=0, pitchDelta=0, passed=true`.

## MEASURED — Original Mask Finish vs R3 Restrained Gold/Enamel Finish (First Truly Visible Frames)
Compared on the exact same first unobstructed (`t=20900`) and grab approach (`t=20972`) eye-level frames plus open-side `S11` end (`plate4_finish_orig_vs_r3_first_visible.png` and `plate3_same_frame_lift_and_s11_lid_separation.png`) with zero room-light changes:
- Walls, flame troughs, granite lid, linen wrappings, and pectoral are 100% unchanged.
- R3 finish replaces the pale chalky yellow-buff cast with warmer burnished ancient gold and deeper lapis/turquoise/carnelian mineral-enamel contrast with crisper cloisonné separation.
- Honest trade-off noted: raising gold metalness to `~0.92` slightly deepens the shadow on the far right cheek under the sarcophagus rim in the eye-level grab view while giving the lit brow/cheek/nose and enamel inlay a noticeably more authentic hammered-gold and stone-inlay read.

## Immutable Original Proof Paths (on `agent/burial-r3-proofs`)
- `proofs/burial_r3/REPORT.md`
- `proofs/burial_r3/plate1_same_frame_unlock_and_moving_lid.png` (normal viewing size 960×540/tile, unmarked)
- `proofs/burial_r3/plate2_same_frame_unobstructed_and_grab.png` (normal viewing size 960×540/tile, unmarked)
- `proofs/burial_r3/plate3_same_frame_lift_and_s11_lid_separation.png` (normal viewing size 960×540/tile, unmarked)
- `proofs/burial_r3/plate4_finish_orig_vs_r3_first_visible.png` (normal viewing size 960×540/tile, unmarked)
- `proofs/burial_r3/audit_orig.json`
- `proofs/burial_r3/audit_r2_and_finish.json`

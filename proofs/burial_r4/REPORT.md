# Burial R4 — Normal-Speed Timing Audit, Evidence Recovery, & Restrained Film-Only Timing Slice

## Verified Immutable References (Unchanged)
- `S10.png`: SHA-256 `05bcbb30c773e383530938b451daf0611aa96e46b0db5ab9b1cf84cb6f142764`
- `T-F.png`: SHA-256 `e8fa662eae1131e116281717ea9debd2c621216736625832aa3c66822fd57c6b`
- `kit/04-LOOK.md`: SHA-256 `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`

## Evidence Recovery Audit (No Rerender, No Second Build)
The sandbox bash runner recovered cleanly (`14:02 UTC`, `143 MB` free on `/dev/root`). All three existing native-speed 30 fps silent H.264 MP4 clips were verified with `ffprobe` and full decode (`ffmpeg -v error -i <clip> -f null -`):
- `proofs/burial_r4/clips/orig_discovery_30fps.mp4`: `2,692,798 bytes`, `960x540`, `h264`, `30/1 fps`, `281 frames` (`9.366 s`), **`DECODE_OK`**, SHA-256 `399929e6ed3fde672cadd3ec84426f269bc089acc26f89b739414ab75477be8d`
- `proofs/burial_r4/clips/r3_gaze_discovery_30fps.mp4`: `5,339,533 bytes`, `960x540`, `h264`, `30/1 fps`, `281 frames` (`9.366 s`), **`DECODE_OK`**, SHA-256 `83a98985880d183a49b942a3e1feba2755609a7b816c3dcd78417040ae420665`
- `proofs/burial_r4/clips/r4_timing_discovery_30fps.mp4`: `5,990,011 bytes`, `960x540`, `h264`, `30/1 fps`, `281 frames` (`9.366 s`), **`DECODE_OK`**, SHA-256 `bff2ed042e887e86639ed2c544b809361642dd2073ed9f5aa1807020a25ccdcd`
- **Failed encoders / missing clips**: **NONE** (all three clips completed and decoded with zero errors; the earlier transfer failure was only the chat attachment transport, not broken encodes).

## Strict Separation: Camera / Finish / Evidence
- Camera timing slice (pushed separately): `agent/burial-r4-gaze-timing` @ `8c50359740cea3cdac59983ba0347c8f95d70a7c` (merged with `origin/main` @ `6e0acc63`; touches ONLY `src/core/engine.ts` and `src/walk/burial-gaze-isolation.test.ts`).
- Mask finish: **Unchanged** throughout R4 timing tests (kept strictly separate from R3 finish `agent/burial-r3-finish` @ `ddc7ed39`).
- Evidence branch: `agent/burial-r4-proofs` (this branch, holding `REPORT.md`, `MANIFEST.txt`, verified clips, unmarked stills, and telemetry JSONs).
- R1–R3 and Treasury branches preserved untouched.

## Actual Area 8 Production Film Route (`src/walk/simulation.ts`, 60 Hz sim, 30 fps 1:1 native playback)
- `t=20580` (`0.00 s`): Walking to west side of sarcophagus `[-1.182, -3.0, -110.07]` -> `[-1.312, -3.0, -110.25]`
- `t=20594` (`0.23 s`): `push_sarcophagus_lid` + `wait 6 s` (360 ticks; lid slides toward `+x` from `0.00` to `0.75 m`)
- `t=20752` (`2.87 s`): `lidOpen = 45.2%` (lid still covering mask center; wrapped torso & enamel bands emerging)
- `t=20850` (`4.50 s`): `lidOpen = 72.4%` (wrapped mummy and polychrome lapis/turquoise/carnelian enamel bands clearly legible; mask emerging beneath sliding granite lip)
- `t=20900` (`5.33 s`): `lidOpen = 86.3%` (first fully unobstructed mask + collar + mummy enamel view)
- `t=20956` (`6.27 s`): `lidOpen = 100%`; begins `move_to [-1.312, -3.0, -111.125]` (grab approach along open `-x` side)
- `t=20996` (`6.93 s`): `lift_mask` (`maskLifted = true`) + `wait 1 s` (60 ticks)
- `t=21058` (`7.97 s`): Escape `move_to [0.0, -3.5, -107.375]` begins (`yaw = -160.717 deg` toward burial exit doorway)

## MEASURED — Normal-Speed (30 fps, 1:1 Real-Time) Timing Comparison (Film Views, Unchanged Finish)

| Metric (`t=20580..21140`, 281 frames = 9.37 s @ 30 fps) | Original (`origin/main` @ `45132084`) | R3 Isolated Gaze (`agent/burial-r3-gaze` @ `f23d4ac2`) | R4 Restrained Timing (`agent/burial-r4-gaze-timing` @ `8c503597`) |
|---|---:|---:|---:|
| Peak single-frame yaw jump (`maxAbsDYawPerFrameDeg`) | `160.717 deg` (`t=21058`, snap) | `77.853 deg` (`t=21058`, recovery snap) | **`3.167 deg`** (`t=20998`, smooth human turn) |
| Peak single-frame pitch jump (`maxAbsDPitchPerFrameDeg`) | `0.000 deg` (never looks down) | `1.600 deg` (linear ramp) | **`2.000 deg`** (eased curve) |
| Rigid `0.00 deg` centre-lock duration | N/A (`camera_facing_stone` 87 deg off) | `3.87 s` frozen at `0.00 deg` (`t=20724..20956`) | **`0.00 s`** (organic glide `12.69 -> 4.39 deg` off-axis) |
| Recovery heading right before escape step (`t=21056`) | `0.00 deg` (back wall) -> snaps `-160.72 deg` | `-82.86 deg` (east wall) -> snaps `-77.85 deg` | **`-157.13 deg`** (already facing doorway; `dY=-0.50 deg`) |
| Mummy & polychrome enamel band legibility as lid clears | Not visible (`camera_facing_stone`) | Visible, but camera locks early on lid at `t=20724` | **Legible throughout**: leads from enamel collar band (`z=-110.55`) onto framed mask (`z=-111.02`) |

## R3 vs R4 Free-Player Live Control Evidence (Explicitly Separated — Never Equated)
1. **R4 Area 8 unit-test proof (`agent/burial-r4-gaze-timing` @ `8c503597`)**: `npx vitest run src/walk/burial-gaze-isolation.test.ts src/capture/filmShots.test.ts` (**8/8 passed**). Places live player directly in Area 8 at `[-1.312, -3.0, -110.25]` beside the 100% open sarcophagus, holds 2 s (`0.000000` drift), applies deliberate look-away (`+1.8 rad` yaw, `+0.35 rad` pitch), holds 3 s (180 ticks) with `0.000000` pull-back, and verifies statically that `stepBlockoutLive` never calls `applyAutopilotBurialGaze`.
2. **R4 browser `?mode=live` mouse-drag check (`telemetry_r4_timing.json` + `stills/r4_timing_live_deliberate_lookaway.png`)**: mouse drag applied `+0.55 rad` yaw / `+0.30 rad` pitch and held over 15 live ticks (`postLookAwayDriftYaw = 0`, `postLookAwayDriftPitch = 0`). **Honest limitation**: because `window.__DTE__.state()` returns a clone, the browser live walker remained at camp spawn rather than teleporting into Area 8; therefore this still is labeled `R4_LIVE_CAMP_SPAWN_ONLY` and is NOT claimed as an Area 8 browser still.
3. **R3 browser `?mode=live` mouse-drag check (`telemetry_r3_gaze.json` + `stills/r3_gaze_live_deliberate_lookaway.png`)**: kept strictly separate (`R3_LIVE_CAMP_SPAWN_ONLY`, 8 post-look-away hold ticks, `0` drift at camp spawn), NOT equated with R4 live proof.

## Full File List & Hashes
See `proofs/burial_r4/MANIFEST.txt` for complete original paths, SHA-256 hashes, byte lengths, and verification statuses of all three clips, all five film stills, all earlier heartbeat stills, and both R3 and R4 live stills.

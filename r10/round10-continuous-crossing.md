# Hall of Pillars — Round 10 Continuous Crossing & Local Finish

- **Comparison branch**: `agent/pillars-r10-compare` @ `c947c5af` (branched from `origin/main` @ `345f4aa1`, R9 Trial 2 ONLY)
- **Narrow patch branch**: `agent/pillars-r10-patch` (branched from `agent/pillars-r10-compare`, keeping R9 Trial 2's reveal/brickwork fix and removing the proud abutting threshold sill bar)
- **Proof archive branch**: `agent/pillars-r10-proof` (orphan branch holding all 8 uninterrupted silent 12 fps MP4 clips across `main-345f4aa1`, `r9-trial2-on-main`, `r10-reject`, and `r10-patch`, plus key unmarked PNG stills, full per-frame telemetry JSON logs, report copy, and SHA-256 `r10/manifest.json`)
- **Preserved branches (untouched)**: `main`, `agent/pillars-r8-columns`, `agent/pillars-r8-trough`, `agent/pillars-r8-proof`, `agent/pillars-r9-doorway`, `agent/pillars-r9-proof`
- **Free disk**: checked before every write (`5.1 GB -> 4.5 GB` free)
- **Reference SHA-256 verification** (repo originals and attachments match brief hashes):
  - `S04`: `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999` (MATCH)
  - `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (MATCH)

## Capture Protocol (Production `WalkSimulation`)

- **Simulation**: Production `WalkSimulation` (`seed = 1922`, `tickHz = 60`), stepped sequentially with unchanged player eye/pose, carried torch active (`setHandsMounted(true, 0)`), and real door state (`pillarsFarDoorOpenProgress` from `WalkSimulation`). Zero cuts, teleports, orbits, or stationary door cycles.
- **Sampling**: `12.0 fps` (`1` distinct frame every `5` sequential simulation ticks) at `1280×720` (`rough` tier), encoded as two separate uninterrupted silent MP4 clips per build (`inward` and `escape`).
- **Offline performance note**: Frames captured offline are not real-time performance.

## Continuous Crossing Telemetry (Identical Across All Four Builds)

All four builds (`main-345f4aa1`, `r9-trial2-on-main`, `r10-reject`, `r10-patch`) ran on identical sequential ticks, world positions, eyes, door states, and room visibility with **0 errors**:

### Inward Crossing (`Area 4 Hall of Pillars -> Area 5 Bridge`)
- **Frames / duration**: `140` distinct frames (`12.0 fps`), `11.5833 s` simulated time (`ticks 13125..13820`, `simTimeS 218.7500..230.3333 s`)
- **Start (`f0`)**: `tick 13125` (`t = 218.7500 s`), `pos = [0.3590, -3.5000, -48.0595]`, `eyeY = -1.8500`, `doorOpen = 0`, `standingIn = ['pillars']`, `visible = ['front', 'ramp', 'pillars', 'treasury', 'bridge']`
- **Threshold (`f82`)**: `tick 13535` (`t = 225.5833 s`), `pos = [0.0000, -3.5000, -52.9950]`, `eyeY = -1.8500`, `doorOpen = 1`, `standingIn = ['pillars']`, `visible = ['front', 'ramp', 'pillars', 'treasury', 'bridge', 'keyroom', 'gallery', 'burial']`
- **End (`f139`)**: `tick 13820` (`t = 230.3333 s`), `pos = [-1.7500, -3.5000, -55.2000]`, `eyeY = -1.8500`, `doorOpen = 1`, `standingIn = ['bridge']`, `visible = ['ramp', 'pillars', 'bridge', 'keyroom', 'gallery', 'burial']`

### Escape Crossing (`Area 5 Bridge -> Area 4 Hall of Pillars`, real escape active)
- **Frames / duration**: `42` distinct frames (`12.0 fps`), `3.4167 s` simulated time (`ticks 22340..22545`, `simTimeS 372.3333..375.7500 s`)
- **Start (`f0`)**: `tick 22340` (`t = 372.3333 s`), `pos = [0.0000, -3.5000, -56.8133]`, `eyeY = -1.8500`, `doorOpen = 1`, `escapeActive = true`, `standingIn = ['bridge']`, `visible = ['ramp', 'pillars', 'bridge', 'keyroom', 'gallery', 'burial']`
- **Threshold (`f18`)**: `tick 22430` (`t = 373.8333 s`), `pos = [0.0000, -3.5000, -52.9133]`, `eyeY = -1.8500`, `doorOpen = 1`, `escapeActive = true`, `standingIn = ['pillars']`, `visible = ['front', 'ramp', 'pillars', 'treasury', 'bridge', 'keyroom', 'gallery', 'burial']`
- **End (`f41`)**: `tick 22545` (`t = 375.7500 s`), `pos = [0.0000, -3.5000, -47.9300]`, `eyeY = -1.8500`, `doorOpen = 1`, `escapeActive = true`, `standingIn = ['pillars']`, `visible = ['front', 'ramp', 'pillars', 'treasury', 'bridge', 'keyroom', 'gallery', 'burial']`

## Audit of Requested Surfaces & Single Local Repair

1. **Dark reveal / stretched reveal jambs (`escape/frame_0008`)**: Unmodified `main-345f4aa1` showed heavy vertical wood-grain UV stretching on the inner reveal pilasters; `r9-trial2-on-main` eliminated this via world-space box-projected monolithic ashlar UVs.
2. **Broad orange brickwork (`inward/frame_0025`)**: Unmodified `main-345f4aa1` showed bright small orange bricks on the pylon piers; `r9-trial2-on-main` calmed the masonry scale and limestone tone (`0xd8be94`, `roughness: 0.84`).
3. **Floating edge / missing floor check**: No missing floor exists on either side (`hall_pillars` at `y = -3.485`, `corridors_portals_major` at `y = -3.501..-3.516`, `bk_bridge_shell_1` at `y = -3.500`).
4. **Demonstrable local defect repaired on `agent/pillars-r10-patch` — proud abutting threshold sill (`escape/frame_0000`)**:
   - On `r9-trial2-on-main`, the added threshold sill (`BoxGeometry(2.86, 0.028, 0.22)` at `y = -3.497, z = -52.96`, top `y = -3.483`) sat `2 mm` above `hall_pillars` (`-3.485`) and `18 mm` above `corridors_portals_major` (`-3.501`), creating a visible raised bar across the portal seam that Z-clipped the escape sand plane (`escape/frame_0000`).
   - **Rejected control (`r10-reject`)**: Raising/widening the sill (`BoxGeometry(2.86, 0.056, 0.36)` at `y = -3.480, z = -52.94`, top `y = -3.452`) exacerbated the trip-lip and diagonal escape-sand clip across the portal seam (`r10-reject-escape-start.png`).
   - **Resulting narrow patch (`r10-patch`, kept on `agent/pillars-r10-patch`)**: Removed the proud threshold sill bar from `farSurroundParts` in `src/world/pillars/geometry.ts` so the `z = -53.0` floor transition stays completely flush with zero raised lip and zero escape-sand clip (`r10-patch-escape-start.png`), while preserving R9 Trial 2's clean reveal jambs, outer wall-return wings, and monolithic ashlar tone.

## Uninterrupted Silent Clip SHA-256s (Archived on `agent/pillars-r10-proof`)

| Build | Inward MP4 (`140 f`, `12 fps`) | Escape MP4 (`42 f`, `12 fps`) | Errors |
|---|---|---|---:|
| `main-345f4aa1` | `main-345f4aa1-inward.mp4` (`4,270,459 B`) | `main-345f4aa1-escape.mp4` (`2,243,508 B`) | 0 |
| `r9-trial2-on-main` | `r9-trial2-on-main-inward.mp4` (`4,198,297 B`, `2038a261...`) | `r9-trial2-on-main-escape.mp4` (`2,231,418 B`, `7e93802d...`) | 0 |
| `r10-reject` | `r10-reject-inward.mp4` (`4,204,014 B`, `e273ad7e...`) | `r10-reject-escape.mp4` (`2,228,853 B`, `dcbd1241...`) | 0 |
| `r10-patch` | `r10-patch-inward.mp4` (`4,194,753 B`, `782ff343...`) | `r10-patch-escape.mp4` (`2,231,951 B`, `b60bf44a...`) | 0 |

## Verification Gates on `agent/pillars-r10-patch`

- `npm run typecheck`: **PASS**
- `npx vitest run src/world/pillars/pillars.test.ts src/world/pillarsTreasury/blenderAssets.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: **22/22 PASS** (including doorway clearance on both recorded crossings)
- `npm run walk`: **42/42 PASS** (`408.87 s`)
- Zero changes to global lighting, collision, timing, mirrors, columns, troughs, or `main`.

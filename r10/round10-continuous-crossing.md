# Hall of Pillars — Round 10 Continuous Crossing & Local Finish (Checkpoint 1: Main vs R9 Trial 2)

- **Comparison branch**: `agent/pillars-r10-compare` (branched from `origin/main` @ `345f4aa1`, applying R9 Trial 2 ONLY to `src/world/pillars/geometry.ts` and `src/world/pillars/materials.ts`)
- **Proof branch**: `agent/pillars-r10-proof` (orphan branch holding uninterrupted silent 12 fps MP4 clips, key unmarked PNG stills, full per-frame telemetry logs, and `r10/manifest.json`)
- **Free disk**: `4.9–5.1 GB` free checked before writes
- **Reference SHA-256 verification** (repo originals + attachments match brief hashes):
  - `S04`: `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999` (MATCH)
  - `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (MATCH)

## Capture Method (Production `WalkSimulation`)

- **Simulation**: Production `WalkSimulation` (`seed = 1922`, `tickHz = 60`), stepped sequentially with unchanged player eye/pose, carried torch mounted (`setHandsMounted(true, 0)`), and real door state. No cuts, teleports, orbits, or stationary door cycles.
- **Sampling**: `12.0 fps` (`1` frame every `5` sequential simulation ticks) at `1280×720` (`rough` tier), encoded as two separate uninterrupted silent MP4 clips per build (`inward` and `escape`).
- **Offline note**: Frames captured offline are not real-time performance.

## Unmodified `origin/main` (`345f4aa1`) vs `r9-trial2-on-main` (Identical Ticks & Eyes)

| Build | Trip | Frames | Sim Duration | Start (`tick`, `pos`) | Threshold (`frame`, `tick`, `pos`) | End (`tick`, `pos`) | Door Open | Errors |
|---|---|---:|---:|---|---|---|---|---:|
| `main-345f4aa1` | Inward | 140 | 11.5833 s | `13125`, `[0.359, -3.5, -48.060]` | `f82`, `13535`, `[0, -3.5, -52.995]` | `13820`, `[-1.75, -3.5, -55.200]` | `0 -> 1 -> 1` | 0 |
| `main-345f4aa1` | Escape | 42 | 3.4167 s | `22340`, `[0, -3.5, -56.813]` | `f18`, `22430`, `[0, -3.5, -52.913]` | `22545`, `[0, -3.5, -47.930]` | `1 -> 1 -> 1` | 0 |
| `r9-trial2-on-main` | Inward | 140 | 11.5833 s | `13125`, `[0.359, -3.5, -48.060]` | `f82`, `13535`, `[0, -3.5, -52.995]` | `13820`, `[-1.75, -3.5, -55.200]` | `0 -> 1 -> 1` | 0 |
| `r9-trial2-on-main` | Escape | 42 | 3.4167 s | `22340`, `[0, -3.5, -56.813]` | `f18`, `22430`, `[0, -3.5, -52.913]` | `22545`, `[0, -3.5, -47.930]` | `1 -> 1 -> 1` | 0 |

## Visual Inspection Findings (Abutting Sill, Floating Edge, Brickwork, Reveal)

1. **Reveal jambs (`escape/frame_0008`)**: `r9-trial2-on-main` eliminated the heavy vertical stretched wood-grain stripes visible on `main-345f4aa1`.
2. **Demonstrable local problem found on `r9-trial2-on-main` (`escape/frame_0000`) — raised abutting threshold sill lip**:
   - The R9 Trial 2 threshold sill (`BoxGeometry(2.88, 0.04, 0.36)`, top at `y = -3.466`) protrudes `19 mm` above `hall_pillars` (`y = -3.485`) and `35 mm` above `corridors_portals_major` (`y = -3.501`). During the continuous escape crossing (`escape/frame_0000`), this raised lip produces a hard horizontal bar across the doorway seam that Z-clips/intersects with the escape sand plane on the left-center edge.
3. **Next step (R10 narrow patch branch `agent/pillars-r10-patch`)**:
   - Test one narrow local repair of the abutting threshold sill on `agent/pillars-r10-patch` (flush recessed threshold curb seated at `y = -3.492` top across `z ∈ [-53.04, -52.86]` with no proud lip above `hall_pillars` or escape sand) plus a rejected control, both captured on the identical continuous inward and escape `WalkSimulation` crossings.

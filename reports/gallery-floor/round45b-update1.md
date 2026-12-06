# Round 45B — 20-Minute Progress Checkpoint (10:18 PM MST)

- Base: `origin/main` @ `dedc068e`
- Proof-only immutable branch: `agent/gallery-weathering-r44b-proofs` @ `ea641645` (all 6 Round 44B originals + `MANIFEST.txt`, full paths, byte lengths, SHA-256)
- Disk telemetry: `2.7 GB` free steady-state on `/`; peak cost with 1 disposable worktree + Vite build/render is `~1.3–1.6 GB` (`1.1–1.4 GB` free at peak). Strictly 1 worktree at a time, deleted immediately after use; max 2 renders per machine respected (running 1 at a time).

## Independent Portable Candidates Pushed on `origin/main` (`dedc068e`)

1. **Beam-only (`agent/gallery-r45b-beam` @ `a43b791b`)**
   - Diff vs `dedc068e`: 5 files (`beam.glb`, `maps/beam_{albedo,normal,orm}.png`, `manifest.json` — 4 entries only).
   - Tests: `src/world/gallery/architecture/architecture.test.ts` **12/12 PASS**.
   - Film still (`gallery.look --tier film`, 2720×1530, `187.64 s`): `file sha256 619fc09df9eb55f2868b3956e1a65b244c30cc3fd3a94147c21aa258199f22a3` vs `dedc068e` baseline (`180.74 s`, `file sha256 e28ae39e0d1cb07e920b32c87c34d06a9206c0dff55f4dded77d45bfa7fdd756`).
   - Visual + pixel check: `254,705` of `257,237` changed px (max RGB diff >= 8) in top 560 rows (`1,343` in lower 765 rows). Native unmarked corner closes at both first capitals confirm red coffered undersides removed and both thin white corner gap lines sealed.

2. **Pillar-only (`agent/gallery-r45b-pillar` @ `dc932513`)**
   - Diff vs `dedc068e`: 5 files (`pillar.glb` with `TEXCOORD_1` verified, `maps/pillar_{albedo,normal,orm}.png`, `manifest.json` — 4 entries only). `placement.json` untouched (main yaw `0` left / `180` right); `end_wall.glb` untouched (no dark terracotta sill).
   - Tests: `src/world/gallery/architecture/architecture.test.ts` **12/12 PASS**.
   - Film still (`gallery.look --tier film`, 2720×1530, `189.46 s`): `file sha256 a7d07ab60f1bc1147afb541b8912fe2cc6ac2ebc18e116d06e897bb6e2383c16`.
   - Visual check vs `dedc068e` baseline: symmetric warm torch illumination on both pillar rows, flame-petal capitals + burnished gold shafts, zero unintended changes elsewhere.

3. **Natural light limestone threshold sill (`agent/gallery-r45b-sill` @ `37ffe824`)**
   - Diff vs `dedc068e`: 2 files (`end_wall.glb` `20 tris / 38 verts / 2,824 B`, `manifest.json` — 1 entry only; zero texture edits).
   - Material mapping: sill `TEXCOORD_0` mapped onto `end_wall_albedo.png`'s natural mottled warm limestone top band (`v ∈ [0.02, 0.14]`, mean RGB `[163, 125, 61]`); `TEXCOORD_1` kept in the floor/jamb lightmap zone (`v ∈ [0.94, 0.99]`).
   - Clearances preserved: `X ∈ [-1.10, +1.10]`, `Y ∈ [-3.545, -3.500]`, `Z ∈ [-104.998, -104.502]` (`2.00 mm` clearance from gallery floor and burial chamber floor, `0` coincident top faces).
   - Tests: `src/world/gallery/architecture/architecture.test.ts` **12/12 PASS**.

## Next Up (~90 min remaining to 11:52 PM MST)
- Capture true same-exposure threshold close-up before/after (`dedc068e` vs `37ffe824`).
- Merge `origin/main` (`dedc068e`) into `agent/gallery-weathering-r20`, restore `origin/main`'s `plinth.glb` (with `TEXCOORD_1`, keeping missing-UV1 plinth off main), integrate light limestone `end_wall.glb`, and rebuild `floor.glb` + `sand.glb` + maps to hit **<= 200k placed live triangles** with irregular softly chipped paving and loose side drifts (no uniform rectangular tiles, no bright-column bands) per `LOOK`, `kit/04-LOOK.md`, and `kit/sheets/gallery.md`.
- Archive recipe + before/after costs on `agent/blender-gallery-bay1`, run full gates + OWN/JOIN film stills, push proof branch + final report before `11:52 PM MST`.

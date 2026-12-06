# Burial Chamber Round 3 — Final Report

## Branches & Commits

- Installed baseline (`origin/main`): `eeb5648e` (contains the 3 landed dust settings).
- R2 vault & dais trial (kept untouched): `agent/burial-look-r2` at `0d020ecc94a0eab6e7a3409d616c11e14a72278c` (proofs on `agent/burial-proofs-r2` at `c1b0a89543d797ee5d8aa3494a08ec4adfbf2706`).
- R3 feed-tongue repair (runtime branch): `agent/burial-look-r3` (25 files changed vs `origin/main`; zero `bpy` scripts, zero licence lines, zero deletions).
- Independent sarcophagus material-alias patch (separate, shell-untouched branch): `agent/burial-sarcophagus-isolated` at `a441083eaf53c02cd6b85b9c68457e1bbb10d80e` (9 files changed vs `origin/main`; `burial_chamber.glb` and all installed shell maps remain byte-for-byte identical to `origin/main`).
- Isolated Blender generator archive (never merged): `agent/burial-blender-r1-scripts` at `a718be25fb113d462f22b62b1cf7a43e3b08640b` (`pipeline/blender/burial/build_burial_r3.py`, sha256 `79ff29c27e71e9fcb713fb94d2095cc7b5ade5bccab1028258887d88e44ea945`).
- Immutable proof-only branch: `agent/burial-proofs-r3` at `09de77b9f1300196493e1ce371d70b2c8cbfcacf` (11 unmarked PNGs + `proofs/burial/r3/MANIFEST.json`).

## Exact Sources, Ruled Interaction Point & 3D Ignition-Tick Reach

### Ruled Sources (Unchanged)

- Interaction point: `[-0.25, -3.5, -105.375]` (`world/layout.json:6738`, `src/walk/state-table.json:1304`, `src/walk/simulation.ts:1002`, `src/perform/performer.ts:940,1177`).
- Held torch flame tip anchor: `torch_flame_tip` (`src/hands/models.ts:648`), mounted in the left hand (`leftHandWorld`).
- Ruled cameras (`src/core/engine.ts:173,184`):
  - `burial.test`: `p = [-0.01, -0.416, -102.839]`, `lookAt = [0.035, -2.619, -112.593]`, `vfovDeg = 43.94`.
  - `burial.walker`: `p = [-0.01, -1.85, -102.839]`, `lookAt = [0.035, -2.3, -112.593]`, `vfovDeg = 43.94`.
- Supplementary close camera (script-side only, unmodified engine): `p = [0.55, -2.05, -105.10]`, `lookAt = [-0.72, -3.38, -106.20]`, `vfovDeg = 50`.

### Actual Mesh & 3D Ignition-Tick Measurements

Measured directly against actual Three.js meshes/transforms and GLB vertices at exact ignition tick `24455` (`yawRad = 0`, `leftHandWorld = [-0.490, -2.260, -105.775]`, `torchTipWorld = [-0.530, -2.026, -105.911]`):

| Metric | Installed (`origin/main` `eeb5648e`) | R2 (`0d020ecc`) | R3 Repair (`agent/burial-look-r3`) |
| --- | --- | --- | --- |
| Closest visible oil point (`burial_oil_basins`) | `[-0.652, -3.207, -105.590]` | `[-0.747, -3.429, -106.665]` | `[-0.642, -3.442, -105.550]` |
| Horizontal reach from ruled point `[-0.25, -3.5, -105.375]` to oil | `0.4559 m` | `1.3827 m` | `0.4293 m` (beats installed by `2.66 cm`) |
| Horizontal reach from ruled point to closest stone trough | `0.3361 m` | `1.2817 m` | `0.3408 m` |
| Horizontal reach from ruled point to closest flame row | `0.6056 m` | `1.4190 m` | `0.5880 m` |
| Horizontal distance from held `torch_flame_tip` to oil at tick `24455` | `0.1223 m` | `0.7854 m` | `0.1123 m` (beats installed by `1.00 cm`) |
| True 3D distance from held `torch_flame_tip` to oil surface at tick `24455` | `1.1872 m` | `1.608 m` | `1.420 m` |

Measurement uncertainty & reconciliation:

- The brief's `0.474 m` (installed) and `1.315 m` (R2) figures come from bounding-box / coarse centreline sampling; exact triangle-vertex sampling on the actual loaded meshes yields `0.4559 m` (installed) and `1.3827 m` (R2), within `+/- 0.02 m` on installed and confirming the `~0.93 m` setback introduced by R2.
- 3D vertical gap caveat: because the explorer's walk/ignition pose holds `leftHandWorld` at rest height `y = -2.260` (`torchTipWorld.y = -2.026`) with no reach-down animation curve, the true 3D vertical separation to the oil surface is `1.1872 m` on installed (`oil.y = -3.207`) and `1.420 m` on R3 (`oil.y = -3.442` on the low sandstone feed tongue). Horizontal contact from both the ruled point and the held torch tip beats installed, while lowering the hand itself would require modifying the explorer animation/performer (excluded by brief).

### Ruled `burial.test` High Obstruction

- Inspected `burial.r3.final.test.png` without moving the ruled camera: `burial.test` (`p = [-0.01, -0.416, -102.839]`) sits behind the north doorway lintel (`y = -1.65 -> +0.25`, `z = -102.0 -> -103.5`), occluding the upper ~57% of the frame identically to installed `origin/main`. The ruled camera was left untouched.

## What Changed in R3

- `public/assets/burial/chamber/burial_chamber.glb` (rebuilt via isolated `build_burial_r3.py`): adds symmetric carved sandstone tapered feed tongues & low ignition catch basins extending from the north foot of each R2 raked stone ramp (`z = -106.60`) flush to `z = -105.50`, preserving the S10 raked silhouette, clean starry vault without warm seams, and weathered dais.
- `src/world/burial/geometry.ts` (`burial_oil_basins`, line 1181): extends the visible dark oil channel onto the tapered feed tongues and ignition catch basins (`z = -106.65 -> -105.55`).
- `src/world/burial/chamber/fire.ts` (`left_feed` / `right_feed`, lines 26–28): adds low oil-wick flame rows along the two feed tongues (`z = -106.58 -> -105.56`, `y = -3.44 -> -3.45`) without altering fire controls, thresholds, walker path, sweep, camera, or seed.
- Totals on `agent/burial-look-r3`: `7,040` triangles (budget `40,000`), `7.843 MB` (budget `15 MB`). Verification: 59/59 narrow tests pass, `npm run typecheck`, `npm run build` (`code 49503179d624`), `npm run dist-check` PASS.

## Independent Sarcophagus Material-Alias Patch (`agent/burial-sarcophagus-isolated`)

- Branched directly from `origin/main` (`eeb5648e`), commit `a441083eaf53c02cd6b85b9c68457e1bbb10d80e`.
- Patches ONLY `burial_sarcophagus_base.glb` (`8a38475cd4791b168b27d12ddd3a29648af6ef2218b094b568b1b976fb05a61b`, `17,284` B) and `burial_sarcophagus_lid.glb` (`0f82832f44c1a0cd15381d55f9738421da38e24afb490ff06488408056361a6d`, `6,172` B) to reference new dedicated material aliases `burial_sarc_granite` and `burial_sarc_trim`, adds the 6 corresponding PNG maps (`burial_sarc_granite_{albedo,normal,orm}.png`, `burial_sarc_trim_{albedo,normal,orm}.png`), and updates `public/assets/burial/chamber/manifest.json` (`bfb82e4fc213b75963a4e4d47f9cce27ea750dcbda40dee6dc7e0644cab5f964`).
- Leaves `burial_chamber.glb` and all 18 installed shell maps + `burial_light_fires.png` byte-identical to `origin/main`.
- Totals: `3,506` triangles, `9.955 MB`. Verification: 30/30 `src/world/burial/` tests pass, `npm run typecheck`, `npm run build` (`code 50093f558687`), `npm run dist-check` PASS.

## Script-Free Landing Recipes

### Option A: Land R3 Feed-Tongue Repair (25 files)

```bash
git checkout main
git checkout agent/burial-look-r3 -- \
  public/assets/burial/chamber/ \
  src/world/burial/geometry.ts \
  src/world/burial/chamber/fire.ts
npx vitest run src/world/burial/ src/walk/ src/perform/
npm run typecheck && npm run build && npm run dist-check
```

### Option B: Land Independent Sarcophagus Material Aliases Only (9 files, shell untouched)

```bash
git checkout main
git checkout agent/burial-sarcophagus-isolated -- \
  public/assets/burial/chamber/burial_sarcophagus_base.glb \
  public/assets/burial/chamber/burial_sarcophagus_lid.glb \
  public/assets/burial/chamber/burial_sarc_granite_albedo.png \
  public/assets/burial/chamber/burial_sarc_granite_normal.png \
  public/assets/burial/chamber/burial_sarc_granite_orm.png \
  public/assets/burial/chamber/burial_sarc_trim_albedo.png \
  public/assets/burial/chamber/burial_sarc_trim_normal.png \
  public/assets/burial/chamber/burial_sarc_trim_orm.png \
  public/assets/burial/chamber/manifest.json
npx vitest run src/world/burial/
npm run typecheck && npm run build && npm run dist-check
```

## Immutable Proofs (`agent/burial-proofs-r3` @ `09de77b9f1300196493e1ce371d70b2c8cbfcacf`)

| Path | Bytes | SHA-256 |
| --- | ---: | --- |
| `proofs/burial/r3/burial.main.eeb5648e.walker.png` | 4,755,886 | `3be4fe3f757a7071a520e35fc8ee068e3af83a0765aa15128e5fc4d6688d8e69` |
| `proofs/burial/r3/burial.main.eeb5648e.close.png` | 4,727,669 | `eb25fc4aac43801ccfe44cd305c9a8d4a26818b548a1414cac70e92a1b4fe94b` |
| `proofs/burial/r3/burial.r2.pass2.walker.png` | 4,522,593 | `657c95663de557e70a522b256d083dbe4f6adfce163aff66950bd2b16898bd16` |
| `proofs/burial/r3/burial.r2.final.close.png` | 4,366,348 | `c608099991705575e01ecafb9b561ff37a82a75c48ef16ecfaba9000c9d0f459` |
| `proofs/burial/r3/burial.r3.final.walker.png` | 4,519,124 | `e7656a57e5b9f0907c4ed59d5f997f4ef9bf2dd28df9ecc2ace0097bdb9417af` |
| `proofs/burial/r3/burial.r3.final.close.png` | 4,368,280 | `c9b124694fac26728b817a858c5071887097bc3a2092eda5d4ad12f568df3059` |
| `proofs/burial/r3/burial.r3.final.test.png` | 1,856,454 | `bdd506ef785eda3b221b7a7779458ede9b31ab8fafbcfbdb989175f0648fb879` |
| `proofs/burial/r3/burial.r3.triptych.installed_r2_r3.walker.2720x1530.png` | 1,443,053 | `5ddd406015ddd9cf04494246b442206b54c2172c9b2e040898be32d54f2cb8fc` |
| `proofs/burial/r3/burial.r3.triptych.installed_r2_r3.close.2720x1530.png` | 1,757,749 | `46a9df2613e5c809c5e69fec8675c09d2708ceeef7a1623f3aa317ecf607c2cf` |
| `proofs/burial/r3/burial.r3.pair.installed_vs_r3.walker.2720x1530.png` | 2,178,708 | `fa5a5e8bc2455bac4b050bbbd94fc8cb87a4d4d33cef6b0e1af8a6012b81a54f` |
| `proofs/burial/r3/burial.r3.pair.installed_vs_r3.close.2720x1530.png` | 2,515,279 | `b3c9a837992544ebc7b7b87dfa2a802eba2dadddc7320817d50b25b6ce54fd04` |

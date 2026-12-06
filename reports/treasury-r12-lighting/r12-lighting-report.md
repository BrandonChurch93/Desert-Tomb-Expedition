# Treasury R12 — Lighting-Only Comparison & R11 Jar Fit Package (Checkpoint 1)

- **Branch:** `agent/treasury-r12-lighting` (branched from `origin/main` `b80da819`; `agent/treasury-r11-art` `@ 03b88dd8` and both R11 trials remain untouched)
- **Source key verified:** `S05.png` SHA-256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`
- **Constraints honored:** Zero painted shadows, zero extra lamps, zero global exposure edits, zero camera/jar/figure edits, zero marked images, no promotion to `main`.

## 1. Standalone R11 Jar Geometry Patch & Proof Manifest (Lead Fit Check)

- **Patch:** `reports/treasury-r12-lighting/r11-jar-patch/r11-jar-geometry.patch` (`85 KB`, SHA-256 `80ff5134cdb3...`, verified `git apply --check` clean against `origin/main` `b80da819`).
- **Manifest:** `reports/treasury-r12-lighting/r11-jar-patch/jar-fit-manifest.json` (source branch `agent/treasury-r11-art` `@ 03b88dd8`, jar trial commit `55d20a7c`, all 5 source file hashes + R11 unmarked proof hashes).

## 2. Unchanged (`origin/main` `b80da819`) vs Trial A (Local Falloff & Sconce Occlusion Alone)

### Physical Cause on `origin/main`
- Room bounds (`world/layout.json` Area `4a`): `6.0 m` (`x ∈ [5.6, 11.6]`) × `5.0 m` (`z ∈ [-42.25, -37.25]`) × `2.6 m` (`y ∈ [-3.5, -0.9]`).
- `TREASURY_SCONCE` (`[6.02, -1.72, -38.6]`) on `origin/main` uses `baseIntensity: 12.0`, `distance: 12.0`, `decay: 2.0`, `castShadow: false` — double the room length, so the north wall stays brightly lit all the way into the `x = 11.6` rear corner (`6.68 m`) and the east wall (`5.72 m`) stays uniformly bright orange, while sconce light also bleeds through the wall into the Hall of Pillars (`pillars.s04`).

### Trial A Changes (`src/world/treasury/spec.ts`, `src/world/treasury/index.ts`)
- Local physical falloff on the existing `TREASURY_SCONCE` light only: `baseIntensity: 9.5`, `distance: 5.65`, `decay: 2.35` (no extra lamp, no painted shadow, no global exposure change).
- Real shadow occlusion from the existing `sconceLight` (`castShadow = true`, `512x512`, `near = 0.28`, `far = 5.65`, `bias = -0.0008`, `normalBias = 0.06`; `receiveShadow = true` on opaque treasury meshes, `castShadow = true` on `chest|wheel|table|doorway` plus already-enabled `fallenFigureAsset.ts`).

### Unmarked Comparison Findings (Checkpoint 1)
- **Fixed `treasury.s05`:** Trial A (`d6440b7414c4`) smoothly attenuates the carved north wall across the wheel and fallen figure into deep natural shadow in the north-east corner, with real soft occlusion from the wheel and figure; no hard 90-degree corner seam on `s05`.
- **Real-player walk (`walk_in`, `motion_relief`, `walk_out`) with actual carried torch:** Entry (`x = 6.466`), north carved relief in motion (`x = 8.492`), and doorway exit (`x = 6.903`) all remain clean and readable under the player's actual carried torch; `walk_in` still shows the busy carved-fresco east wall behind the chests, so Trial B (Trial A falloff/occlusion + R11 rough east stone) will be tested next.
- **Hero chest states (`chest_closed`, `chest_revealed`, `chest_empty`):** All three states read cleanly under the actual carried torch (closed lid, open lid with gleaming gold-and-lapis scorpion jewel on dark woven cloth, open empty after pickup).
- **Neighbouring Hall control (`pillars.s04`):** Visually unchanged; tightening sconce range (`12.0 m -> 5.65 m`) and enabling doorway occlusion removes minor stray orange bleed through the shared wall.

## 3. Next Step (Immediate)
- Run **Trial B** (Trial A local falloff/occlusion + R11 rough east stone `rearWall.ts`), capture the exact same 8 unmarked views, compare Unchanged vs Trial A vs Trial B side-by-side, run full `vitest` suite, and finalize recommendation.

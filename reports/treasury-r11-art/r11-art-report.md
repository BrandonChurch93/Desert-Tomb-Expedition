# Treasury R11 Independent Art Trials Report (`agent/treasury-r11-art`)

## Scope & Controls Preserved
- **Branch:** `agent/treasury-r11-art` (separate from all R6–R10 branches, which remain untouched).
- **Shared room baseline:** Current `origin/main` (`b48adca2`, merged cleanly with `30b4333f` play-only prefiltered shell maps) with installed dusted-gold R5 fallen figure, interactive openable chest (tested in open **empty** post-pickup state), spoked wheel, full-size `film` maps (`2048x2048`), and real-player autopilot with the **actual carried torch**.
- **Strict exclusions honored:** Zero global exposure changes, zero light changes, zero black contact decals, zero shader-painted darkening (`onBeforeCompile` not used), zero budget/map-downsampling duplication, zero `parts/PARTS.json` registry edits, zero Hall of Pillars impact.
- **Comparators:** Unmodified `origin/main` baseline (`reports/treasury-r11-art/baseline/`), approved `S05` (`references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png`), `kit/04-LOOK.md`, and `kit/sheets/treasury.md`.

## Independent Trials Tested

### Trial 1: Rear-Wall-Only (preserved immutably at `7d06854f` / `ea911efa`)
- **Change isolated:** Real 3D subtly displaced rough-hewn dark limestone rear east wall (`src/world/treasury/rearWall.ts`, reusing `atlas.roughRockCeiling` PBR maps, 0 extra textures, pure `MeshStandardMaterial`, zero shader-painted darkening, zero jar/floor/chest/light changes).
- **Proofs:** `reports/treasury-r11-art/trial-rear-wall/` (`r11_rear_*.png` + `r11_rear_manifest.json`).
- **Visual & motion check:**
  - Hall control (`pillars.s04`): bit-for-bit identical to baseline (`sha256: abdd31fe89ac`).
  - North carved relief in motion (`r11_rear_motion_relief.png`): 100% untouched and crisp under the walker's carried torch.
  - East back wall (`r11_rear_s05.png`, `r11_rear_empty_chest.png`): replaces the misplaced bright scorpion-panel tiling on the east wall with real weathered dark limestone matching the ceiling rock; chests, cobwebs, and the gold jar pop cleanly.
  - **Honest weakness (reason NOT selected):** Without light-falloff attenuation or north-wall shader darkening (both forbidden in R11), the uniformly bright orange north carved wall and bright yellow flagstones run straight into the dark east wall at a hard 90-degree vertical and horizontal value cliff, reading as an abrupt material seam rather than a natural light-to-shadow gradient.

### Trial 2: Jar-Contact-Only (selected on `agent/treasury-r11-art` HEAD)
- **Change isolated:** Pure real 3D geometry + local surface upgrade ONLY for the three clay offering jars and their floor contact (`src/world/treasury/clayJars.ts`, `clayJars.test.ts`, wired into `textures.ts`, `materials.ts`, `geometry.ts`; Trial 1's rear-wall mesh cleanly removed so Trial 2 is 100% independent).
- **Geometry & contact:** Hand-turned ovoid terracotta profiles with organic weathered clay texture and fine hairline fissures (replacing crude faceted low-poly orange cones and heavy black cartoon cracks), matte draped woven flax linen mouth wraps cinched with 3D double twine cord, seated flush at `y = -3.500` inside tight sculpted 3D dusty ochre-umber sand foot fillets (`1.48x footR`, `26 mm` banked height, upward-facing `LatheGeometry` normals lit physically by room sconce + carried torch, **zero black contact decals**, unused `contactShadowMap` disposed immediately).
- **Proofs:** `reports/treasury-r11-art/trial-jar-contact/` (`r11_jars_*.png` + `r11_jars_manifest.json`).
- **Visual & motion check:**
  - Hall control (`pillars.s04`): bit-for-bit identical to baseline (`sha256: abdd31fe89ac`).
  - Open empty chest (`r11_jars_empty_chest.png`, `opened: true, jewelTaken: true`): bit-for-bit identical to baseline (`sha256: aa16c2b2b9c6`).
  - North carved relief in motion (`r11_jars_motion_relief.png`, real walker at `x=8.492, z=-40.971` with carried torch): 100% crisp and readable (`sha256: 8c52e5d490f2`).
  - Near pots (`r11_jars_near_pots.png`) & S05 (`r11_jars_s05.png`): clear, physically grounded improvement in silhouette, terracotta/linen material fidelity, and dusty sand contact with zero painted or decal look.

## Selection & Verification
- **Selected:** **Trial 2 (`Jar-Contact-Only`)** on `agent/treasury-r11-art` HEAD. Trial 1 (`Rear-Wall-Only`) is preserved immutably at `7d06854f` / `ea911efa` with full proofs for side-by-side review, but not merged into HEAD because the unattenuated 90-degree bright-north-to-dark-east seam looks abrupt without light-falloff work.
- **Verification:** `npm run typecheck` passed clean; full `npx vitest run` passed **94/94 test files (622/622 tests)**, including `clayJars.test.ts` (3/3), `shellTier.test.ts` (4/4), `fallenFigureAsset.test.ts` (7/7), `chestArt.test.ts` (2/2), and `treasury.test.ts` (5/5).

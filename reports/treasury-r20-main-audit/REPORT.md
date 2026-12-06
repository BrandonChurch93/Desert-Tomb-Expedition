# Treasury R20 — Installed `main 9cb5c2e9` vs R18 Trial Baseline & Minimal R19 Port Audit

- **Branch:** `agent/treasury-r20-main-audit` (branched cleanly off `origin/main` `@ 9cb5c2e918a0f2727cfc088f86805d75da88e106`).
- **Scope:** Status 174+ code and already-kept native capture audit. No R19 file resend, no repeat of the R19 camp walk, no rerender, no install or push to `main`, no changes to `src/`, `references/`, audio, or settings.
- **References checked:** Approved Treasury reference (`Treasury-reference.png`, S05) and `kit/04-LOOK.md`.

## Executive Findings

1. **Installed `main 9cb5c2e9` does NOT have `clayJars.ts` or the R18 jar-cap shader/geometry.** The three foreground amphorae on `main 9cb5c2e9` are still the original stand-in primitives in `src/world/treasury/geometry.ts:1340–1394`, capped with a flat-topped `THREE.CylinderGeometry(0.145, 0.17, 0.12, seg)` and a `THREE.TorusGeometry(0.142, 0.014, 6, seg)` ring shaded by a solid untextured `THREE.MeshStandardMaterial` (`color: 0xb8a484`, `roughness: 0.94`, `metalness: 0.0`, no `map`, no `bumpMap`, no `roughnessMap`, no `vertexColors`) in `src/world/treasury/materials.ts:154–159`.
2. **Is the R19 pole flaw (dark radial star) present on installed `main 9cb5c2e9`?** **NO.** Verified by both code and already-kept native captures of `main`-identical treasury code (`git diff 45132084..9cb5c2e9 -- src/world/treasury/` is empty): `THREE.CylinderGeometry`'s top disk has uniform `(0, +1, 0)` normals on every vertex (including the center), no vertex colors, and no texture map, so neither the R17 polar UV pinch nor the R18/R19 dark radial star exists on `main 9cb5c2e9`. (What `main 9cb5c2e9` shows instead is the un-upgraded blocky cylinder-and-torus stand-in rather than the sculpted hand-turned clay jar and draped woven linen cloth from the unmerged R14–R19 trial stack.)
3. **Minimal R19-only port onto `main 9cb5c2e9`:** **0 lines (no valid port target on `main 9cb5c2e9`).** The R19 pole-shading-only patch (`reports/treasury-r20-main-audit/r19-pole-shading-only.patch`, `+25 / -1` lines) modifies `creaseAO` and `row = 0` pole vertex normals inside `buildTiedJarClothAndCordR7` in `src/world/treasury/clayJars.ts` (lines `1348–1352` and `1553–1571`), which does not exist on `main 9cb5c2e9`.
4. **What taking `agent/treasury-r19-pole` wholesale onto `main 9cb5c2e9` would drag in:** A `+2,107 / -79` line diff across 5 source files in `src/world/treasury/` — the entire unmerged R6–R15 sculpted clay-jar/linen-cloth replacement, the R17 skirt-pleat/clearance-guard pass, AND the R18 physical arc-length planar UV pass (plus 3 report/media directories if merged as a branch).

## Installed `main 9cb5c2e9` vs R18 Trial Baseline (`agent/treasury-r18-cap` `@ 1e48d45f`)

| Dimension | Installed `main 9cb5c2e9` | R18 Trial Baseline (`agent/treasury-r18-cap` `@ 1e48d45f`) |
| --- | --- | --- |
| Source files | `geometry.ts:1340–1394`, `materials.ts:144–159`, `textures.ts:340–356` (`clayJars.ts` absent) | Adds `clayJars.ts` (`1,777` lines) + `clayJars.test.ts` (`268` lines); rewires `geometry.ts`, `materials.ts`, `textures.ts` |
| Jar body | 7-point `LatheGeometry` + twin `TorusGeometry` handles | Sculpted hand-turned ovoid jar (`hand_turned_ovoid_r7`) + dusty-sand foot collar mesh (`treasury_amphora_dust_drifts`) |
| Linen cap geometry | Flat-topped `CylinderGeometry(0.145, 0.17, 0.12, seg)` + `TorusGeometry(0.142, 0.014, 6, seg)` | `49 x 35` polar cloth grid (`buildTiedJarClothAndCordR7`) with `16 mm` mouth sag, pinched skirt folds, quad-centroid clearance guard, and multi-turn hemp cord |
| Cap shader / material | Solid flat `MeshStandardMaterial` (`color: 0xb8a484`, `roughness: 0.94`, `metalness: 0.0`, no textures, `vertexColors: false`) | PBR `MeshStandardMaterial` with procedural woven flax `map`, `roughnessMap`, `bumpMap`, and `vertexColors: true` (`creaseAO`) |
| Cap UVs & pole normals | Standard `CylinderGeometry` flat disk with uniform `(0, +1, 0)` normals | R18 physical arc-length planar UVs (`colArcLen / 0.86`); unaveraged per-wedge `row = 0` pole normals + dark `0.70` center `creaseAO` with unattenuated azimuthal `ridgePleat` |
| Dark radial star pole flaw | **Absent** (flat untextured disk) | **Present** (confirmed on both `rough` and `film` in R19) |

## Exact Lines Dragged In If `agent/treasury-r19-pole` Is Taken Wholesale

Comparing `origin/main` (`9cb5c2e9`) to `agent/treasury-r19-pole` (`8170daeb`) under `src/`:

- **Unmerged R6–R15 sculpted jar & woven linen replacement (base of R17):**
  - `src/world/treasury/clayJars.ts` (new file, `1,767` lines before R18/R19) and `src/world/treasury/clayJars.test.ts` (new file, `268` lines).
  - `src/world/treasury/geometry.ts` (`+24 / -41` lines): replaces stand-in amphora/cloth primitives with `buildClayOfferingJars(...)` and adds `treasury_amphora_dust_drifts`.
  - `src/world/treasury/materials.ts` (`+10 / -15` lines): replaces inline `clayAmphora`/`linenCloth` with `createClayJarMaterials(...)` and adds `jarDustDrift`.
  - `src/world/treasury/textures.ts` (`+9 / -18` lines): replaces inline cracked-clay texture generator with `createClayJarTextures(...)` and adds `jarLinen` to `TreasuryTextureAtlas`.
- **R17 linen skirt fold & clearance guard (`agent/treasury-r17-linen` `@ 63ee7a60`):** deepened pleated skirt overhang and quad-centroid clearance guard inside `buildTiedJarClothAndCordR7`.
- **R18 physical arc-length cloth UVs (`agent/treasury-r18-cap` `@ 1e48d45f`, `+10 / -2` lines in `clayJars.ts`):** `colArcLen = new Float64Array(cols + 1)` and `clothSpanM = 0.86` (lines `1284–1287`, `1415–1420`) replacing `uvRad = s * 0.95`.
- **R19 pole-shading-only fix (`agent/treasury-r19-pole` `@ 8170daeb`, `+25 / -1` lines in `clayJars.ts`):** saved verbatim in `reports/treasury-r20-main-audit/r19-pole-shading-only.patch` (lines `1348–1352` lifting `creaseAO` floor `0.70 -> 0.92` + `smoothstep(0.25, 0.95, f)` attenuation, and lines `1553–1571` averaging `row = 0` pole vertex normals).

## Already-Kept Native Captures for Installed `main 9cb5c2e9`

Because `git diff 45132084..9cb5c2e9 -- src/world/treasury/` is empty, our already-kept native captures from the `45132084` wall-torch-reach state (and R11 baseline) directly show the exact `main 9cb5c2e9` jar geometry and flat untextured cylinder cap — no rerender or second camp walk was needed:

- `reports/treasury-r20-main-audit/media/main_9cb5c2e9_equiv_film_walk_in.png` (`b2ba3296c67e`, `1,059,292` bytes; copied from `out/work/r13_falloff_film/r13_fo_film_walk_in.png`) — `film` walk-in clearly showing all three foreground amphorae and their flat untextured beige cylinder top caps at bottom right.
- `reports/treasury-r20-main-audit/media/main_9cb5c2e9_equiv_rough_walk_in.png` (`723f2d5226ce`, `961,647` bytes; copied from `out/work/r13_falloff_play/r13_fo_play_walk_in.png`) — `rough` walk-in showing the identical flat untextured cylinder caps.
- `reports/treasury-r20-main-audit/media/main_9cb5c2e9_equiv_near_pots.png` (`6b53f510ed8b`, `1,031,782` bytes; copied from `out/work/r11_baseline/r11_base_near_pots.png`) — close-up of the stand-in cracked-clay `LatheGeometry` amphora and flat beige `CylinderGeometry` cap.

For the R18 trial failure and R19 pole-shading-only comparison (already received, not resent here), see immutable paths on `origin/agent/treasury-r19-pole` `@ 8170daeb222f2c87ff19790b7702ffa5d3e7ec52` under `reports/treasury-r19-pole/media/`.

## Scope of Checks Run on `main 9cb5c2e9`

- `git diff 45132084..9cb5c2e9 -- src/world/treasury/`: empty (0 lines changed).
- `git diff --stat origin/main..agent/treasury-r18-cap -- src/`, `git diff agent/treasury-r17-linen..agent/treasury-r18-cap -- src/`, `git diff agent/treasury-r18-cap..agent/treasury-r19-pole -- src/`: exact line counts recorded above.
- `npm run typecheck`: PASS (`tsc --noEmit`, 0 errors).
- `npx vitest run src/world/treasury/`: PASS (`6/6` test files, `26/26` tests on `main 9cb5c2e9`).
- `df -h /`: `5.5G` available (`78%` used).

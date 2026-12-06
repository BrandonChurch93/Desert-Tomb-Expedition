# Scorpion Round 29 Separate Data / Asset Recipe

This recipe separates the binary hero asset (`public/assets/creatures/scorpion/scorpion.glb`) and material trial from the runtime code changes (`src/creatures/scorpion.ts`, `src/creatures/scorpionGroundIndex.ts`, `src/creatures/scorpionLoader.ts`).

## 1. Binary Hero Mesh (`scorpion.glb`)

- **Path**: `public/assets/creatures/scorpion/scorpion.glb`
- **SHA-256**: `03d668e4e8a4bd81447c85016e689b8018053acc924d033c0b00bdef1060e3b7`
- **Generator / Refiner**: `tools/refine-scorpion-tarsus.py` (`f91d3c5ef13f12d77ebfe50dad945cbd8d7b67a1a1a7d214a67dc84682c6129d`)
- **Geometry Contract**:
  - 20 canonical meshes (34 runtime instances; femur and tibia instanced across 8 legs)
  - 13,856 triangles total (`<= 25,000` budget)
  - Distal curved foot-pad sole on `scorpion_leg_tibia_mesh`: 34 distal vertices at `x >= 1.875 m`, max apex `x = 1.8788 m` (`SCORPION_TIBIA_LENGTH_M`), compact tapered sole radius `16 mm` (`32 mm` diameter, preserving the R28 compact tapered arachnid foot without needle pinch or blunt stump).
- **Reproduction Command**:
  ```bash
  python3 tools/refine-scorpion-tarsus.py \
    --in <base_r27_scorpion.glb> \
    --out public/assets/creatures/scorpion/scorpion.glb
  ```
- **Zero-Emissive PBR Maps**: Unchanged from R27/R28 (`kit/04-LOOK.md` compliant, `emissive = 0x000000`, `emissiveIntensity = 0`, no global lighting changes).

## 2. Independent Part-Aware Finish Trial (`SCORPION_PART_AWARE_FINISH`)

- **Location**: `src/creatures/scorpionLoader.ts` (`export const SCORPION_PART_AWARE_FINISH = true;`)
- **Behavior**:
  - `true` (default): tags per-vertex `aScorpPart = [pincerHeroWeight, carapaceDorsalWeight, darkRecessLegWeight]` on the single shared `MeshPhysicalMaterial` (0 extra draw calls) to separate firelit bronze-obsidian pincer domes (`claw_palm`, `claw_movable`), sculpted dorsal carapace/tail plates, and darker recessed shoulders/legs (`claw_upper`, `leg_*`), matching `S09` / `T-G` / `T-H` under moving player light.
  - `false`: collapses all weights to `[0.0, 1.0, 0.0]` (uniform dorsal obsidian finish) without affecting R29 curved-sole settling, instanced `arch_sand` ground indexing, or depth-tested `3x3` contact shadows.

## 3. Runtime Code Changes (Current-`main`-Compatible)

1. **`src/creatures/scorpion.ts`**: Extracts unique distal curved-sole vertices (`x >= 1.862 m`) from the active Blender `scorpion_leg_tibia_mesh` geometry (skipping procedural stand-ins via `geo.userData.proceduralStandIn`) and settles the curved sole along world Y in `solveAllLegsIK()`, achieving `<= 0.12 mm` true curved-sole penetration, `0.05 mm` true curved-sole hover, `0.00 mm` tip slide, and `0.00 mm` step-transition jump across stone and steep sand.
2. **`src/creatures/scorpionGroundIndex.ts`**: Updates `ScorpionGroundIndex.buildFromMeshes()` to iterate every `THREE.InstancedMesh` instance (`mesh.matrixWorld * instanceMatrix`) and mirror `gallery/architecture/loader.ts` `applySandEdgeFeather()` local-space `sandLipT` displacement for transparent `arch_sand` meshes. This fixes the runtime gallery ground sampler on every instanced sand drift bay and eliminates the pale-beige sand cutout over planted foot tips.
3. **`src/creatures/scorpionLoader.ts`**: Restores `depthTest: true` (`depthWrite: false`, `polygonOffset: true`) on `scorpion_foot_dust_fx` (`renderOrder: 3`, after `arch_sand = 2`) and subdivides all 19 foot/body shadow ovals into `3x3` surface-conformed grids (`writeConformedGrid`), eliminating shadow bleed through intervening plinths, pillars, body, and nearer plated feet.
4. **`tools/scorpion-r29-foot-audit.ts`**: Independent 3-route audit (primary `seed 1922`, held-out 1 `seed 4207`, held-out 2 `seed 7331`) measuring both true curved-sole clearance and legacy `minY` clearance against exact triangle raycasts.

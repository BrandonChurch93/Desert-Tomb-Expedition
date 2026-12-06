# Scorpion Round 22 Final Report

All Round 21 originals are preserved without deletion (`agent/scorpion-look` prior commit `29557692`, proof branch `agent/scorpion-look-proof-r21` @ `d065c741`). All approved look images were resolved strictly from `config/showcase.json` keys (`S09`, `T-G`, `T-H`). No camera, scale, plinth, lighting, gameplay, limit, seed, or collision constants were changed; no sound or paid calls were used; zero grids, cells, rulers, or overlays were drawn on any image. Rows remain `stand-in`.

## Separated Branches, Commits, Manifests, and Recipe

1. **Generator-only branch**: `agent/scorpion-look`
   - Commit (bake recipe): `fe3d4314` (pushed to `origin/agent/scorpion-look`), followed by this report commit.
   - Generator scripts: `pipeline/blender/scorpion/build_scorpion.py` (geometry source `out/work/scorpion_r17/clay/scorpion_r4.blend`, 20,016 instanced triangles, 13,564 unique triangles, 20 canonical parts) and `pipeline/blender/scorpion/bake_scorpion.py` (Cycles CPU bake: 1280x1280 `scorpion_albedo.png`, `scorpion_normal.png`, `scorpion_orm.png`, 2.00 MB total texture disk, 476.5 KB GLB).
   - Recipe:
     ```bash
     .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/scorpion/build_scorpion.py
     .tools/blender-4.5.17-linux-x64/blender -b out/work/scorpion_r17/clay/scorpion_r4.blend --python pipeline/blender/scorpion/bake_scorpion.py
     ```
2. **Script-free runtime branch**: `agent/scorpion-runtime-r22`
   - Branched cleanly from current shared `origin/main` (`94e4aeeb`) without blanket merge.
   - Commit: `e670ff2e` (pushed to `origin/agent/scorpion-runtime-r22`).
   - Exact diff vs `origin/main` (`94e4aeeb`): strictly 8 script-free runtime files, zero `pipeline/`, zero `.py`, zero `bpy`:
     - `public/assets/creatures/scorpion/manifest.json` (`version: 4`, `uniqueTriangles: 15508`, `instancedTriangles: 20016`, `drawCalls: 34`, `textureResolution: 1280`, `textureDiskMB: 2.00`, `glbDiskMB: 0.465`, `emissive: false`)
     - `public/assets/creatures/scorpion/scorpion.glb`
     - `public/assets/creatures/scorpion/scorpion_albedo.png`
     - `public/assets/creatures/scorpion/scorpion_normal.png`
     - `public/assets/creatures/scorpion/scorpion_orm.png`
     - `src/creatures/scorpion.ts`
     - `src/creatures/scorpionLoader.ts`
     - `src/creatures/scorpion.test.ts`
   - Verification on `e670ff2e`: `npm run typecheck` PASS, `npx vitest run src/creatures/` 7/7 PASS, `npm run build` PASS (`code 9d8f53b7d86c`), same-camera `scorpion.fit` (`52.0°`) before (`94e4aeeb`) vs after (`2cf1e551`) captured and visually verified unmarked.
3. **Proof-only branch (never merged)**: `agent/scorpion-look-proof-r22`
   - Commit: `3fa8e916` (`3fa8e916628f3d136ccc93b33fb999fb2a12537b`, pushed to `origin/agent/scorpion-look-proof-r22`).
   - Files, original byte lengths, and original SHA-256 hashes under `proof/scorpion-r22/`:
     - `proof/scorpion-r22/scorpion_r22_before_main_fit_52.png` — `5291842` bytes — `770ef4c03b0ae56a761af85deec6844782754d1d82a8db8b71f771eaca47738b`
     - `proof/scorpion-r22/scorpion_r22_after_port_fit_52.png` — `5316261` bytes — `84834f98c7f5893e307b575020902fcfdf0ec461f576725af7fd7f24b598c65b`
     - `proof/scorpion-r22/scorpion_r22_before_after_port_fit_52.png` — `1800397` bytes — `4f02f155b3200968c1e0f5a146eeb5bd3cded5664010b1d3564815475c56000d`
     - `proof/scorpion-r22/scorpion_r22_fit_52.png` — `5235860` bytes — `95a97b4834ceb00e36af969840085a4e2c7de500c7b1c43b9eec2c1e54d5247a`
     - `proof/scorpion-r22/scorpion_r22_fit_52_beside_s09.png` — `3328230` bytes — `8ba03ff2b75531691bae48679818c8b9017d1a2f90962b6fdfa45772245362ea`
     - `proof/scorpion-r22/scorpion_r22_test.png` — `4869173` bytes — `0b79cbad24642b882d6d7567fa2b1830ef29e791576cbb71791def78d31513cb`
     - `proof/scorpion-r22/scorpion_r22_low_idle.png` — `3372167` bytes — `d0af62ee2805144f5144bbdf84e8300c6925d08466022579f68ec7b2e92538f1`
     - `proof/scorpion-r22/scorpion_r22_plant_tick24.png` — `3321004` bytes — `3efb3ca043df5c84922dc701df41b22027cc852c2ea7a9cef0309e69cded2cb2`
     - `proof/scorpion-r22/scorpion_r22_plant_tick25.png` — `3323922` bytes — `8da3545ea357dfd87cd02ae5763e49e6bf8e09cead7dea200ce6a66f0b0d42cd`
     - `proof/scorpion-r22/scorpion_r22_consecutive_plant_pair.png` — `1459441` bytes — `e2ae3290d2caa643f640290bafff99ae495b05af7f97a9b5efc95ee5cfe435bb`
     - `proof/scorpion-r22/clearance_audit.json` — `6773` bytes — `7279d1c2cbf9990fdb3d2d148371a2b54027ff7e0198742bb2437e77fd54b44a`
     - `proof/scorpion-r22/r22_motion_telemetry.json` — `5367` bytes — `fa6dda1318388f3cbdafea44c7a1b51d9a34d6101710bafd35ad60508c532059`

## World-Space Width & Signed 3D Clearance Substantiation

Area 7 (`world/layout.json`, Gallery of Kings) is **not** a constant-width `5.80 m` aisle; its horizontal clear width steps outward with height `Y` and alternates along `Z`:
- Floor plinths 1..8 (`Y in [-3.50, -2.80]`, height `0.70 m`): inner faces at `|X| = 2.65 m` (`5.30 m` floor aisle between plinths; Plinth 7 `Z in [-97.00, -95.80]`, Plinth 8 `Z in [-100.50, -99.30]`).
- Gold Kings 1..8 (`Y in [-2.80, +0.70]`): inner faces at `|X| = 3.45 m` (`6.90 m` clear width between statues; King 7 `Z in [-96.90, -95.90]`).
- Pillars 1..9 (`Y in [-3.50, +2.00]`): inner faces at `|X| = 3.50 m` (`7.00 m` clear width; Pillar 7 `Z in [-95.30, -94.40]`, Pillar 8 `Z in [-98.80, -97.90]`).
- Gallery walls: inner faces at `|X| = 4.40 m` (`8.80 m` full room width).

Auditing all sculpted GLB vertices across 300 ticks (`60 Hz`: `hiss`, `tail_lift`, `strike0`, `strike1`) against every Area 7 solid (`out/work/scorpion_r22/measure_clearances.ts`, output in `proof/scorpion-r22/clearance_audit.json`) revealed:
- **Pre-tuck R21 port (`2cf1e551`)**: Overall world width was `7.0715 m` in stance (`7.1454 m` peak at `strike0@30`). Although the raised pincers (`Y = -2.76..-1.80 m`) cleared Plinth 7 vertically (`+40.7 mm` stance, `+32.2 mm` min), their outer palm tips (`|X| = 3.546 m` stance, `3.584 m` strike) **penetrated `Gold king, left 7` (`|X| = 3.45 m`) by `-95.5 mm` in stance and `-134.3 mm` at `strike1@48`**.
- **Post-tuck R22 (`d3fb0a79` / `e670ff2e`, zero scale change)**: Tucking only the pedipalp threat yaw slightly inward reduces overall width to `6.5975 m` in stance (`6.6424 m` peak at `strike0@30`) while keeping all legs inside the `5.30 m` plinth aisle and raising every collider's signed 3D clearance strictly positive across all 300 ticks:
  - `plinth`: `+38.7 mm` stance (`scorpion_claw_palm_mesh_L @ [-2.777, -2.761, -96.787]` vs `Plinth, left 7`), **`+32.2 mm` global min** at `tail_lift@39` (`scorpion_leg_L3_tibia_mesh @ [-2.630, -3.229, -99.275]` vs `Plinth, left 8`).
  - `king`: `+141.9 mm` stance (`scorpion_claw_palm_mesh_L @ [-3.308, -2.136, -96.677]` vs `Gold king, left 7`), **`+107.3 mm` global min** at `strike1@48` (`[-3.343, -2.083, -96.713]`).
  - `pillar`: `+440.1 mm` stance, **`+429.1 mm` global min** at `strike1@48`.
  - `torch`: `+701.3 mm` stance, **`+670.6 mm` global min** at `strike0@39`.
  - `wall`: `+1091.9 mm` stance, **`+1057.3 mm` global min** at `strike1@48`.

## Material, Dust, Plate Legibility, and Consecutive-Tick Motion Refinements

- **Eliminated uniform light outline**: Reduced grazing Fresnel/rim sheen in `scorpionLoader.ts` so obsidian-black chitin silhouettes cleanly against torchlit stone without an artificial pale halo.
- **Eliminated hovering dust over idle feet**: Gated per-foot dust puffs in `scorpion.ts` strictly on active leg swing (`leg.swingActive`) or fresh replant (`leg.replantCooldownS > 0`), leaving crisp dark contact shadows and zero hovering dust when idle/resting (`scorpion_r22_low_idle.png`, all 8 feet at `heightAboveFloorM = 0.00000 m`).
- **Dorsal plate legibility**: Updated `pipeline/blender/scorpion/bake_scorpion.py` (`fe3d4314`) with warm sandy-ochre crevice dust (`crevice_dust=0.58`) in AO plate seams and neutral charcoal-obsidian plate-lip highlights, re-baked from the 20,016-tri Clay 3 blend.
- **Consecutive-tick plant/lift interpolation (`rigTick 354` -> `rigTick 355`, 1/60 s = `16.67 ms` apart)**: Captured at low floor contact view (`scorpion_r22_plant_tick24.png`, `scorpion_r22_plant_tick25.png`, `scorpion_r22_consecutive_plant_pair.png`). In one single 60 Hz tick: `R2` lifts off floor `0.00000 m -> 0.08208 m` (`+82.1 mm`), `L0` rises `0.14456 m -> 0.19792 m` (`+53.4 mm`) advancing forward (`Z: -97.3244 -> -97.2821 m`) with active floor dust puff, `L3` rises `0.08208 m -> 0.15427 m`, `R1` descends `0.15427 m -> 0.08208 m`, and planted feet (`L1, L2, R0, R3`) hold `0.00000 m` with `ikErrorM <= 2.84e-14 m`.

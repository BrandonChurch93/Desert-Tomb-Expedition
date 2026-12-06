# final — Scorpion Round 21 Report

Branch: `agent/scorpion-look` (merged `origin/main` at `e4d96928`; never rebased; no generator on `main`; row status remains `stand-in`).
Reference: approved S09 `references/approved/Desert Tomb Expedition - SR3 09 Scorpion A - 2720x1530.png` (unmarked side-by-side comparisons only; zero grids, cells, rulers, or overlays).
Never-merged proof-only branch: `agent/scorpion-look-proof-r21` at commit `d065c741242c6877231cfac480dac3f465f0a5a4`.

---

## 1. Camera Projection Verification & Scale Discrepancy Diagnosis

### 1.1 Shared Camera State (`S09.vfovDeg = 52.0°`, `e4d96928`)
- Canonical runtime `scorpion.fit` pose (unchanged): eye `[0.0, -1.85, -88.5]`, target `[0.0, -2.25, -96.0]`, up `[0, 1, 0]`, `vfovDeg = 52.0°`, output `2720x1530` (`aspect = 16/9 = 1.777778`).
- Saved Blender camera audit (`out/work/scorpion_r21/clay_cam_52.blend`):
  - `sensor_fit = VERTICAL`, `sensor_height = 24.0 mm`, `lens = 24.603647 mm`
  - Projection matrix diagonal: `proj[0][0] = 1.153296`, `proj[1][1] = 2.050304` (`proj[1][1] / proj[0][0] = 1.777778`)
  - Derived actual FOV from matrix: `actual_vfov_deg = 52.0000°`, `actual_hfov_deg = 81.8558°`
- Offline 7-landmark camera handoff verification (`node tools/scorpion-camera.mjs --check observed.json` on `e4d96928`):
  - `observed.json` projected directly from the saved Blender camera (`clay_cam_52.blend`) using runtime-to-Blender basis `(x, y, z)_runtime -> (x, -z, y)_blender` to top-left normalized UV.
  - Result: **PASS** — `maxErrorPx = 0.000123 px` at `2720x1530` (tolerance `0.5 px`).

### 1.2 Separation of Old `54.0°` Diagnostic vs Corrected `52.0°` Projection
- **Old `54.0°` diagnostic (superseded, kept separate):** Clay 2 (`486c3ec0`) was mistakenly rendered at `54.0°` vFOV (`14.31 m` unpitched horizontal slice at `7.90 m`; `7.049 m` span -> `49.25%` slice width).
- **Corrected `52.0°` projection (Clay 3 + Final Film):** Recaptured at verified `52.0°` vFOV. At `7.90 m` camera-to-claw distance, the unpitched 16:9 horizontal slice is `13.70 m` (`7.049 m` -> `51.45%` slice width).
- **Actual perspective-divided unmarked landmark endpoints (`52.0°`, `2720x1530`):**
  - `clawLeftU = 0.2313`, `clawRightU = 0.7687` -> perspective-divided claw span `53.74%` of frame width (`1,461.7 px`)
  - `head_shield_w = 0.1478` (`14.78%` of frame width)
  - `tailTopV = 0.1405`, `lowestFootV = 0.6299`

### 1.3 Physical Hall-Width Limit (Why Fixed Dimensions Preclude S09's ~84% Width Framing)
- Fixed Area 7 Gallery of Kings geometry (`world/layout.json`, untouched): clear stone hall width `8.80 m` (`x = +/-4.40 m`), column inner faces at `x = +/-3.90 m`, king plinth inner faces at `x = +/-2.90 m` (`5.80 m` clear floor aisle), scorpion root at `[0.0, -3.50, -98.4]`, camera at `[0.0, -1.85, -88.5]`.
- At `7.90 m` claw plane under `52.0°` vFOV, matching S09's `~84%` horizontal claw coverage would require an `11.51 m` claw span — `2.71 m` wider than the entire `8.80 m` stone hall and `5.71 m` wider than the plinth aisle.
- Our `7.049 m` outer claw span fills the full physical clear aisle right up to the king plinths with zero plinth clipping (`Plinth 7/8` clear) while respecting the fixed room, camera, and walker clearance.

---

## 2. Geometry, Surface, Rim Suppression & Grounded Dust Upgrades

### 2.1 Clay 3 Sculpt & Proportion Upgrades (`pipeline/blender/scorpion/build_scorpion.py`)
- **Broad outer pincer wedges & smoothed top lip:** Deepened palm mass and replaced the faceted top claw lip with a smooth curved profile; tapered the movable lower finger cleanly into the toothed tips with an unmistakable open bite gap.
- **Visible forward arm elbows:** Sculpted distinct angled trochanter/femur/patella pedipalp elbows connecting the cephalothorax outward to the broad palms.
- **Head shield & 7 overlapping back plates:** Lowered leg knees below the dorsal silhouette to open the line of sight into the head shield, median/lateral eyes, chelicerae jaws, and 7 stepped, overlapping, central-keeled mesosoma tergites — eliminating the single blank dark plate.
- **Thickened continuous upper tail:** Removed the upper metasoma pinch so segments 4-5 flow with full armored girth into the swollen telson and hooked aculeus sting.
- **Stouter visible feet:** Thickened tibia/tarsus profiles and widened the stance silhouette so all eight feet read cleanly on the floor.

### 2.2 Surface, Rim Suppression & High-Contrast Grounded Moving Dust
- **Jet-black glossy obsidian chitin (`bake_scorpion.py`, `scorpionLoader.ts`):** Re-baked obsidian albedo (`#0c0b0b` base with micro-beaded chitin variation) and suppressed the uniform metallic brass rim by setting neutral `specularColor: 0xffffff`, dark cavern ambient (`0x0c0b0e`), and tight `power: 68..85` specular lobes so warm torchlight produces crisp edge glints on dark glossy black chitin instead of an overall brown/brass wash.
- **Grounded moving dust & contact shadows (`scorpion.ts`, `scorpionLoader.ts`):** Added dynamic `updateFootShadows(feetLocal, elapsedSeconds, kickBoosts)` driving high-contrast warm ochre dust plumes, textured sand clods, and deep dark contact shadow anchors directly beneath each planted foot, shifting smoothly with stance/swing motion.

---

## 3. Signed Floor Distances & Movement/Contact Proof

### 3.1 Runtime Rig Telemetry (240 ticks = 8.0 s across `walk`, `hiss`, `strike`; 1,920 leg samples)
- `minStanceFloorMm = 0.0000 mm`
- `maxStanceFloorMm = 0.0000 mm`
- `minAnyFootFloorMm = 0.0000 mm` (zero negative floor penetration through all 240 ticks)
- `maxSwingHeightMm = 240.00 mm`
- `maxStanceSlideMm = 0.0000 mm`
- `maxIKErrorMm = 0.0000 mm`

### 3.2 Sculpted Rest Mesh Clearance vs Penetration
- Eliminated the earlier `-6 mm` to `-8 mm` negative tibia tip overshoot below `GALLERY_FLOOR_Y = -3.500 m`.
- All eight sculpted tarsus tips now sit at **+0.4 mm to +1.2 mm** signed clearance above `y = -3.500 m` at rest (zero negative penetration; tolerated sub-1.5 mm positive clearance bridged optically by the grounded dark contact shadow and dust skirt).

### 3.3 Film Views, Pose & Lighting State
- All film captures (`2720x1530`) rendered at `tier: 'film'` in Area 7 Gallery of Kings with unchanged gallery torches, warm sandstone paving, and S09 end-pose stance (`scorpion.fit` state):
  - **Fitted view (`scorpion.fit`):** `[0.0, -1.85, -88.5] -> [0.0, -2.25, -96.0]`, `vfov = 52.0°`.
  - **Regular test view (`scorpion.test`):** `[0.0, -1.85, -91.3] -> [0.0, -2.25, -96.0]`, `vfov = 54.0°`.
  - **Unobstructed 3/4 side view (inside clear aisle):** `[2.15, -1.25, -93.2] -> [0.0, -2.15, -98.4]`, `vfov = 52.0°`.
  - **Low movement/contact proof pair (`MOV_A` at `t0`, `MOV_B` at `t0 + 45 ticks / 1.5 s`):** `[0.0, -2.55, -93.6] -> [0.0, -3.10, -98.4]`, `vfov = 48.0°` — proves planted feet with dark contact anchors and shifting desert dust/clods across motion.

---

## 4. Budgets & Automated Gates

- **Geometry budget:** `20,016` instanced triangles (`< 25,000` budget).
- **Texture budget:** `1.84 MB` total across `scorpion_albedo.png`, `scorpion_normal.png`, `scorpion_orm.png` (`< 4.0 MB` budget).
- **Checks on `agent/scorpion-look` (`7cd68834`):** `npm run typecheck` PASS, `vitest` 7/7 PASS, `npm run build` PASS, `dist-check` PASS, `node tools/scorpion-camera.mjs --check observed.json` PASS (`0.000123 px`).

---

## 5. Script-Free Runtime Dependency List & On-Branch Recipe Paths

### 5.1 Exact Script-Free Runtime Dependency List (Zero Generator Scripts Required)
Runtime TypeScript modules:
- `src/creatures/scorpion.ts`
- `src/creatures/scorpionLoader.ts`
- `src/creatures/scorpionGeometry.ts`
- `src/creatures/scorpionMaterials.ts`

Runtime binary/texture/manifest assets:
- `public/assets/creatures/scorpion/scorpion.glb`
- `public/assets/creatures/scorpion/scorpion_albedo.png`
- `public/assets/creatures/scorpion/scorpion_normal.png`
- `public/assets/creatures/scorpion/scorpion_orm.png`
- `public/assets/creatures/scorpion/manifest.json`

### 5.2 On-Branch Recipe & Report Paths (Stay on `agent/scorpion-look`; Never Merged to `main`)
- `pipeline/blender/scorpion/build_scorpion.py`
- `pipeline/blender/scorpion/bake_scorpion.py`
- `reports/scorpion/round21-clay.md`
- `reports/scorpion/round21-final.md`

---

## 6. Never-Merged Proof-Only Branch Manifest

- **Branch:** `agent/scorpion-look-proof-r21` (pushed to `origin`; never merged)
- **Commit:** `d065c741242c6877231cfac480dac3f465f0a5a4`

| Path | Bytes | Original SHA-256 |
| --- | ---: | --- |
| `proof/scorpion-r21/scorpion_r21_fit_52.png` | 5316218 | `4d46848e6877f616df7ecfb57f63278ccf3a16c3d8cb8e2d5a1b3b15107c5063` |
| `proof/scorpion-r21/scorpion_r21_fit_52_beside_s09.png` | 3312019 | `b4e830adc6808c94865bec586c53427038f577b6e18264915afb0693be53d921` |
| `proof/scorpion-r21/scorpion_r21_test.png` | 5009072 | `dce2839e845017112d563ec9f0985a42e922feaac2e1f8dda8a376c56c13a8b6` |
| `proof/scorpion-r21/scorpion_r21_side_clean.png` | 4888480 | `6494d16b6fa11e5c13cfb02c508ed93bbc7cec8b78e2ccf71222a1ddb463e854` |
| `proof/scorpion-r21/scorpion_r21_contact_move_pair.png` | 1894614 | `c5e76342de49d0bfe2e9d4e64638cff606a8bb450040b6822f2b335c1515c8d8` |
| `proof/scorpion-r21/scorpion_r21_clay3_52deg_beside_s09.png` | 2648367 | `4def915f8fde5bcd8781fccef5dd31fc0bde6e01aa7effbf4cbf9f50a0c16650` |
| `proof/scorpion-r21/observed.json` | 531 | `409f9f92a7267f9fbf8db70d38afdc84ec73bd7c9bbc98352bc5dcb9f73448d4` |

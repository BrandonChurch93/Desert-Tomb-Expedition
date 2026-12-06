# Burial R11: Post-Mask Wrapped Forehead & Face Assessment (Disk-Reserve Gate)

Branch: `agent/burial-r9-drag-look-isolation`.

## 1. Disk-Reserve Gate (No Render or Bake Produced)

Measured free space on the real worker volume (`/dev/root`, `/home/user/workspace/repo`) before starting:
- `df -BM / /home/user/workspace/repo`: `25,189M` total, `24,908M` used, **`10M` (`9.9M`) available** (`100%` used).
- Because the measured `600 MB` reserve plus the proposed render/bake step is **not available** (`590 MB` short), **no render or bake was produced**, per the R11 brief.

## 2. Visual Assessment from the Real Player's 1.65 m Eye (Post-Mask)

- **Existing unmarked control compared**: `proofs/burial_r9/fixed_deliberate_click_takes_mask.png` (and pre-mask pair `proofs/burial_r9/fixed_before_drag_open_sarcophagus.png`).
  - **State disclosure**: **Seeded** Area 8 open-sarcophagus state (`eye = [-1.312, -1.35, -110.25]` at `1.65 m` above the `y = -3.0 m` dais, normal fire lighting, `lidOpenProgress = 1`, `maskLifted = true`). No route credit, no new install, and no final-look claim is taken.
- **References compared (unmarked)**: `S11` (`references/approved/Desert Tomb Expedition - SR1 11 Mask - 2720x1530.png`), `S10` (`references/approved/Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png`), `kit/04-LOOK.md`, and `kit/sheets/burial.md`.
- **Findings on the wrapped forehead and face after the golden mask is gone**:
  1. **Smooth waxy/clay forehead vs. woven flax linen**: In `S11`, the mummy's cloth is unmistakable coarse plain-woven flax linen with visible warp/weft grain, irregular overlapping folds, dark recessed creases, and dusty warm-brown resin aging (`#7a5e40`–`#9c7f5c`, matching `kit/sheets/burial.md` §5 `#826a4a`, roughness `0.94`). In `fixed_deliberate_click_takes_mask.png`, once the mask is lifted, the forehead, brow, and nose bridge read as a smooth, pale-tan clay mannequin head with faint blurred wrap bands and an abrupt geometric crease along the jaw/temple transition.
  2. **Clean/even tone violation (`kit/04-LOOK.md` §2.8)**: The wrapped head looks noticeably cleaner, brighter, and flatter than both `S11`'s aged cloth and the mummy's own torso bandages.

## 3. Production Mesh, Material, and UV/Map Input Identified

- **Active production mesh**: `burial_mummy` in `public/assets/burial/mummy/mummy.glb` (`1` mesh, `1` primitive, `10,410` triangles, `5,445` vertices, `POSITION`/`NORMAL`/`TEXCOORD_0`/`TANGENT`, `1` draw call; origin `[0.0, -2.86, -110.25]`, bounds `[-0.31, 0.0, -1.1312]` to `[0.31, 0.5556, 0.7396]`, head toward `-z`, face-up `+y`).
- **Runtime mounting**: `src/world/burial/mummyLoader.ts` (`loadBurialMummyProps` -> `mountBurialProp`, lines 164–194) mounts `burial_mummy_loaded` and hides the procedural stand-ins `burial_wrapped_body` and `burial_body_garlands` (`BURIAL_PROP_REPLACES.mummy`, line 71; so `burial_aged_linen` in `src/world/burial/materials.ts:205-213` is inactive in production).
- **Active production material**: single `THREE.MeshStandardMaterial` named `burial_mummy_mat` (`src/world/burial/mummyLoader.ts:144-159`, `normalScale: (1, 1)`, `aoMapIntensity: 1.0`, `roughness: 1.0`, `metalness: 1.0`, `emissiveIntensity: 0`).
- **Cloth inputs (baked 2048×2048 8-bit RGB PNGs, `flipY: false`, `ClampToEdgeWrapping`, `anisotropy: 8`, baked by `pipeline/blender/mummy/build_mummy.py` on `agent/mummy-burial-props`; no procedural cloth shader currently)**:
  - `public/assets/burial/mummy/mummy_albedo.png` (`SRGBColorSpace`, 4,276,816 B)
  - `public/assets/burial/mummy/mummy_normal.png` (`NoColorSpace`, 5,023,501 B)
  - `public/assets/burial/mummy/mummy_orm.png` (`NoColorSpace`, R=AO, G=Roughness, B=Metalness, 1,698,306 B)
- **Measured map deficit in the forehead/face UV island vs. torso**:
  - **Forehead/face (`z < -0.76, y > 0.34`, 923 verts, UV `u ∈ [0.0100, 0.1873], v ∈ [0.0050, 0.7550]`)**:
    - Albedo RGB mean `(166.5, 142.0, 103.7)` (`~#a68e68`), std `(20.6, 18.0, 13.5)`
    - Tangent-space normal XY mag mean `0.1200`, `p90 = 0.2819`, `std_x = 0.1314`, `std_y = 0.0834`
    - ORM mean: `AO = 0.922` (`std = 0.186`), `Roughness = 0.895` (`std = 0.012`), `Metalness = 0.000`
  - **Torso (`z ∈ (-0.55, 0.10), y > 0.25`, 1,649 verts, UV `u ∈ [0.3089, 0.6564], v ∈ [0.0050, 0.7550]`)**:
    - Albedo RGB mean `(154.3, 130.0, 95.0)`, std `(36.3, 28.8, 19.3)`
    - Tangent-space normal XY mag mean `0.1603`, `p90 = 0.4653`, `std_x = 0.1695`, `std_y = 0.1785`
    - ORM mean: `AO = 0.780` (`std = 0.305`), `Roughness = 0.821` (`std = 0.185`), `Metalness = 0.066`
  - **Root cause**: The head/face UV strip has less than half the torso's vertical normal relief (`std_y 0.0834` vs `0.1785`; `p90 0.2819` vs `0.4653`), almost no crease occlusion (`AO 0.922` vs `0.780`), and 43% flatter/brighter albedo (`#a68e68` vs `#826a4a` target), while `burial_mummy_mat` applies a uniform `normalScale (1, 1)` with no woven-linen micro-normal.

## 4. One Concrete Local Cloth Material/Normal Trial & Its Test

- **Proposed single local trial** (bounded strictly to `burial_mummy_mat` in `src/world/burial/mummyLoader.ts` when `id === 'mummy'`, preserving 1 draw call, `mummy.glb`, manifest SHA-256s, and zero changes to global light, settings, input, or `main`):
  1. Gate a UV-scoped linen micro-detail `onBeforeCompile` hook to non-metallic linen pixels (`orm.b < 0.05`) with boosted weight inside the head/face UV island (`u ∈ [0.00, 0.22], v ∈ [0.00, 0.78]`).
  2. Add a deterministic high-frequency plain-weave flax thread micro-normal (orthogonal warp/weft relief) and scale the baked normal XY in the head UV band by `1.45×` so forehead bandage overlaps catch grazing firelight from the back oil channel.
  3. Multiply head-island linen albedo by `0.80×` with warm-umber crevice darkening (shifting mean `#a68e68` toward `#846c4c`, matching `S11` and `kit/sheets/burial.md` `#826a4a`) while clamping linen roughness into `[0.91, 0.97]` (`mean ~0.94`) and deepening AO (`aoMapIntensity: 1.15` on linen) to eliminate waxy sheen.
  4. *(Upstream bake alternative once a worker has `> 600 MB` reserve: re-bake `mummy_{albedo,normal,orm}.png` in `pipeline/blender/mummy/build_mummy.py` with head UV island normal `p90 >= 0.40`, plain-weave flax grain, crease AO `<= 0.82`, and mean albedo `#826a4a`.)*
- **Concrete automated test**: `tests/burial-r11-mummy-cloth-audit.test.ts` (branch-only Vitest, passing) verifies the production mesh `burial_mummy`, its `POSITION`/`NORMAL`/`TEXCOORD_0`/`TANGENT` attributes, the exact forehead/face UV island (`u ∈ [0.00, 0.22], v ∈ [0.00, 0.80]`), stand-in replacement (`burial_wrapped_body`, `burial_body_garlands`), and single non-emissive `burial_mummy_mat` contract. When the trial is executed on a volume with `> 600 MB` free, extend the same test to assert the shader hook's UV-masked linen normal/roughness/albedo delta (or re-baked map thresholds: head albedo luminance `<= 135`, normal XY `p90 >= 0.38`, roughness `>= 0.92`, AO `<= 0.85`).

# Gallery R67B — Doorway Sightline, Raised Drop Slab, Frame/Side-Wall Joins & Lighting Hooks

**Code branch**: `agent/gallery-r67b-doorway-slab` (branched off `agent/gallery-r66b-south-wall` `662f5610ca57237a108edcf68c48cc077e2591e5`)
**Code commit**: `0cf5dfa4b3434a2436760268305de31532ffe842` (2 files changed, 12 insertions, 4 deletions; `references/` untouched; co-author trailer present once)
**Checks**: `tsc --noEmit` PASS; Vitest 3/3 files, 11/11 tests PASS (`mechanismLoader.test.ts`, `keyroom.test.ts`, `southWall.test.ts`); 0 browser console/page errors.

## 1. What a Player Actually Sees Through the Framed Doorway

- Standing in Gallery Bay 1 facing south (`walk_03_keyboard_turn_south_wall.png`, `cam_03_sweep_south_center.png`, `after_open_south_center.png`, `after_open_south_closeup.png`), through the `1.0 m × 2.0 m` (`x ∈ [-0.50, +0.50]`, `y ∈ [-3.50, -1.50]`) doorway framed by `0.20 m` limestone jambs and lintel soffit (`z ∈ [-70.20, -70.00]`):
  - The player sees straight into the Key Room (Area 6): floor flagstones, the stone key pedestal on the right, the Key Room masonry walls and entry doorway (`z = -66.00`), and beyond it the Blade Bridge chamber.
  - **Before R67B (`662f5610`)**: directly above the doorway (`x ∈ [-0.51, +0.51]`, `y ∈ [-1.50, +0.50]`), a flat uncarved brown vertical box (`hero_door_keyroom_exit`) protruded `0.162 m` (`16.2 cm`) out into Gallery Bay 1 in front of the painted lapis-blue south wall.
  - **After R67B (`0cf5dfa4`)**: the raised drop slab sits completely inside the `z ∈ [-70.20, -70.00]` divider wall (`z ∈ [-70.19, -70.07]`), leaving a clean continuous painted lapis-blue wall and dado over the framed opening.

## 2. Raised Drop Slab vs Wall Material & Open/Closed Position vs `world/layout.json`

- **Wall material (`arch_south_wall_mat`)**: `THREE.MeshStandardMaterial` reusing `end_wall_albedo.png`, `end_wall_normal.png`, `end_wall_orm.png` (`normalScale = [1.9, 1.9]`, `applyGalleryUpperShade`, `envCapture.registerMaterial`, `FrontSide`).
- **Drop slab material (`hero_door_keyroom_exit`, `src/world/keyroom/exitSlab.ts`)**: two-material `BoxGeometry` — 5 sides (`+X, -X, +Y, -Y, -Z` Gallery side) use unmapped flat `keyroom_worn_slab_edges` (`FAR_DOOR.baseLinear`, `roughness: 0.93`, `map: null`); only the Key Room `+Z` face uses `keyroom_carved_exit_face` (`keyroom_far_door_relief`).
- **Layout vs Runtime Position**:
  - `world/layout.json` Area 6 `"Key room far wall"`: `z ∈ [-70.20, -70.00]` (`0.20 m` thick).
  - `world/layout.json` Area 6 `"Far door slab (way on)"`: `centre [0, -0.5, -70.15]`, `size [1.0, 2.0, 0.30]` (`z ∈ [-70.30, -70.00]`), note `"Rest: up inside the wall. Travels 2.0 down when the key is taken"`.
  - **Before R67B**: `mechanismLoader.ts` used `depth = 0.30 * 0.88 = 0.264 m` and `zRecess = -0.08` (center `z = -70.23`), placing the slab at **`z ∈ [-70.362, -70.098]`** — protruding `0.162 m` past the `z = -70.20` Gallery south wall.
  - **After R67B (`0cf5dfa4`)**: `KEYROOM_EXIT_SLAB_DEPTH = 0.12` and `zRecess = +0.02` (center `z = -70.13`), measured live by `Box3`:
    - Open (`dropProgress = 0`): `min = [-0.51, -1.5, -70.19]`, `max = [0.51, 0.5, -70.07]` (`1 cm` inside Gallery wall, `7 cm` recessed behind Key Room doorframe).
    - Shut (`dropProgress = 1`): `min = [-0.51, -3.5, -70.19]`, `max = [0.51, -1.5, -70.07]` (seals the doorway cleanly from both sides with zero side gap and zero protrusion).

## 3. Door Frame & Side-Wall Joins (Measured by Code)

- **Doorway throat**: `arch_south_wall` jambs (`x = ±0.50`) and lintel (`y = -1.50`) span `z ∈ [-70.20, -70.00]`, meeting `bk_keyroom_doorframes` (`min = [-0.9814, -3.5, -70.0001]`, `max = [0.9811, -0.8773, -66]`, opening `x ∈ [-0.50, +0.50], y ∈ [-3.50, -1.50]`) flush at `z = -70.00` (`0.0001 m` delta).
- **Gallery side walls**: `arch_wall_side` (`x = ±4.40`, `z ∈ [-104.50, -70.20]`, `y ∈ [-3.50, +2.00]`) meets `arch_south_wall` (`x ∈ [-4.40, +4.40]`, `y ∈ [-3.50, +3.00]`, `z = -70.20`) flush at `x = ±4.40, z = -70.20` (`0.000 m` gap).
- **Floor & ceiling**: Gallery floor (`y = -3.50`) and ceiling (`y = +3.00`) meet `arch_south_wall` flush at `z = -70.20`.

## 4. Torch & Bounce Lighting Hooks (`arch_south_wall` vs `arch_end_wall`)

Measured live on the loaded scene (`r67b_audit_and_manifest.json`):
- **`arch_end_wall`** (`arch_end_wall_mat`): `customProgramCacheKey = "gallery_fire_light_v2_inst_lin_std_upper"`, `hasEnvMap = true`, `normalScale = [1.9, 1.9]`. Receives `applyGalleryFireLight` (baked torch lightmap sheets `uGalleryLight`, strips fixed wall-torch `PointLight` `directDiffuse`, zeroes `iblIrradiance`, modulates `envMap` radiance by baked firelight luminance) + `applyGalleryUpperShade` + `envCapture.registerMaterial`.
- **`arch_south_wall`** (`arch_south_wall_mat`): `customProgramCacheKey = "onBeforeCompile(){}_upper"`, `hasEnvMap = true`, `normalScale = [1.9, 1.9]`. Receives `applyGalleryUpperShade` + `envCapture.registerMaterial` + `reliefNormalScale`, but **does NOT receive `applyGalleryFireLight`** because `public/assets/gallery/architecture/lightmaps/lightmaps.json` has no baked `lightmapRect` for a south wall (only the north `end_wall` at `z = -104.5`). It therefore stays lit by live Three.js lights (`foreFill`, fixed wall-torch `PointLight`s, and unmodulated `iblIrradiance`) rather than baked firelight sheets. Left untouched in R67B to avoid global lighting/rebake changes; documented as a known lighting-hook asymmetry if a future bake or shader parity pass is scheduled.

## 5. Preserved Standing LOOK & Unmarked Before/After Panels

- `after_standing_look_film.png` vs R66B `cam_01_standing_look_film.png`: `meanAbsChannelDiff = 0.0356 / 255` (zero global look changes).
- Unmarked panels committed on `agent/gallery-r67b-proofs`:
  - `r67b/panels/panel_r67b_before_vs_after_open.png` (top: R66B vs R67B center south wall; bottom: R66B vs R67B doorway closeup)
  - `r67b/panels/panel_r67b_open_and_shut_verification.png` (top: R66B vs R67B open Key Room side; bottom: R67B shut Gallery side & shut Key Room carved side)
- Space note: `/dev/root` (`/`) had `0` bytes free (no cleanup performed); `/dev/shm` retained `1.4 GB` free (>600 MB reserve + outputs).

# Gallery R66B — Missing Gallery South Wall Root Cause, Wall-Only Fix & Verification

**Code branch**: `agent/gallery-r66b-south-wall` (off `origin/main` `9cb5c2e918a0f2727cfc088f86805d75da88e106`)
**Code commit**: `662f5610ca57237a108edcf68c48cc077e2591e5` (3 files changed, 302 insertions; 0 edits to `references/`; 0 `bpy`/license edits; co-author trailer present once)
**Supplied unmarked references (verified untouched)**:
- `LOOK`: `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
- `S08`: `52c5393d00997e1df23b66484790e74402c8ab1b3ca3eeb3439ec668a621d4ea`
- `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`

## 1. Root-Cause Trace (`world/layout.json` vs Scene Anchor & Renderer Visibility)

Measured by code directly against `world/layout.json`, `src/scene/roomCulling.ts`, `src/world/bridge_keyroom/loader.ts`, and `public/assets/gallery/architecture/placement.json`:

- **`world/layout.json` Area 7 (Gallery) bounds**: `x ∈ [-4.4, 4.4]`, `y ∈ [-3.5, 3.0]`, `z ∈ [-104.5, -70.2]`.
- **`world/layout.json` Area 6 `"Key room far wall, part left/over/right of opening 1"`**: spans `x ∈ [-4.4, 4.4]`, `y ∈ [-3.5, 3.0]`, `z ∈ [-70.2, -70.0]`, with playable doorway opening `x ∈ [-0.5, 0.5]`, `y ∈ [-3.5, -1.5]`.
- **Room culling (`src/scene/roomCulling.ts`)**: `ROOM_VISIBILITY.gallery` includes `keyroom`, so room culling was NOT hiding the wall.
- **Why the wall vanished on turning back toward the Key Room**:
  1. `src/world/bridge_keyroom/loader.ts` hides the procedural `keyroom_walls_sandstone` shell (which previously supplied the `z = -70.2..-70.0` divider) and replaces it with `bk_keyroom_shell` (`public/assets/bridge_keyroom/keyroom.glb`).
  2. Measured `bk_keyroom_shell` bounds are `x ∈ [-2.6, 1.4]`, `y ∈ [-3.5, -0.05]`, `z ∈ [-70.0, -66.0]`. Its 99 vertices at `z = -70.0` have 74 normals pointing `+Z` (`nz > +0.5`) and 0 normals pointing `-Z` (`nz < -0.5`). Under `THREE.FrontSide`, the Key Room's far wall is 100% back-face culled from the Gallery side, and `bk_keyroom_shell` has zero geometry outside `x ∈ [-2.6, 1.4]` or above `y = -0.05`.
  3. `public/assets/gallery/architecture/placement.json` places only a single `end_wall` at the north end (`z = -104.5`), leaving the entire Gallery south end (`z = -70.2`) open to sky void.
  4. `gallery.look` camera sits at `[0.0, -2.014, -71.277]` looking `-Z` toward `[0.0, -0.918, -81.217]`, placing `z = -70.2` `1.077 m` behind the camera.

## 2. Smallest Wall-Only Correction

- **`src/world/gallery/architecture/southWall.ts`**: Adds `GALLERY_SOUTH_WALL_SPEC` + `buildGallerySouthWallGeometry()` — 6 `FrontSide` quads (12 triangles total) anchored strictly to `world/layout.json`:
  - Gallery-facing south wall at `z = -70.2` (normal `(0, 0, -1)`): left wing `x ∈ [-4.4, -0.5]`, right wing `x ∈ [0.5, 4.4]`, over-doorway header `x ∈ [-0.5, 0.5], y ∈ [-1.5, 3.0]`.
  - Doorway throat jambs (`x = -0.5` normal `(+1,0,0)`, `x = 0.5` normal `(-1,0,0)`) and lintel soffit (`y = -1.5` normal `(0,-1,0)`) spanning `z ∈ [-70.2, -70.0]`.
  - Playable doorway `x ∈ [-0.5, 0.5], y ∈ [-3.5, -1.5]` is 100% open (no wall across the doorway).
- **`src/world/gallery/architecture/loader.ts`**: Reuses the already-loaded `end_wall` PBR maps (`albedo`, `normal`, `orm`) with `THREE.FrontSide`, `applyGalleryUpperShade`, and `envCapture.registerMaterial`, mounted as `arch_south_wall` (`frustumCulled = false`).
- **`src/world/gallery/architecture/southWall.test.ts`**: Unit tests verify exact `world/layout.json` Area 6/7 match plus raycast checks proving 0 doorway hits, 100% Gallery-facing wall hits at `z = -70.2`, and 0 back-face occlusion from Key Room.
- **Checks**: `npm run typecheck` PASS; Gallery Vitest suite 13/13 files, 65/65 tests PASS.

## 3. Verification (Localized Key Room Start vs Continuous Camp Walk; Ordinary Play vs Camera Sweep)

Built to `/dev/shm/dte-dist-r66b` (head `662f5610`). Environment: Headless Chromium SwiftShader software WebGL (software timings reported below are NOT hardware GPU performance). Zero console/page errors.

### Scope Distinction — Localized Key Room Start (NOT a Continuous Camp Walk)
- **What Phase 1 ran**: A **localized start in the Key Room (Area 6)** — the walker was placed at `x = 0.0, y = -3.5, z = -69.2, areaId = "6"` (with `tombDoorOpenProgress = 1`, `pillarsFarDoorOpenProgress = 1`, `keyRoomDoorDropProgress = 0`, and Gallery torches 0–5 lit) and then driven solely by real DOM keyboard events (`KeyW`, `ArrowRight`) under `mode=live`, `tier=rough`, `customCamera=null`, `clock.stepped=false` from Key Room -> through doorway -> Gallery Bay 1 -> 180° keyboard turn -> back through the actual doorway into Key Room (`areaId="6"`).
- **What Phase 1 did NOT run**: It is **not** a continuous walk from the outdoor Camp (Area 1) through the exterior ramp, tomb entrance, corridor, pillar hall, bridge, and Key Room.

### Phase 1 — Real Keyboard Walk & Turn (Ordinary Play, Localized Key Room Start)
198 live frames, `12.39 m` walked, software rAF delta median `2394.2 ms` / `drawLive` median `5.8 ms`, triangles median `265,985`, draw calls median `143`.

1. `walk_01_keyroom_start`: `x=0, z=-69.2, yaw=0, areaId="6"` (inside Key Room looking north into Gallery).
2. `walk_02_in_gallery`: `x=0, z=-75.267, yaw=0, areaId="7"` (walked through doorway into Gallery Bay 1).
3. `walk_03_keyboard_turn_south_wall`: `x=0, z=-75.267, yaw=-3.1416, areaId="7"` (real `ArrowRight` 180° turn facing `+Z` — entire Gallery south wall sealed with matching Egyptian mural, dado bands, and cornice frieze; doorway open straight to Key Room pedestal).
4. `walk_04_doorway_approach`: `x=0, z=-71.973, yaw=-3.1416, areaId="7"` (approaching framed doorway opening).
5. `walk_05_doorway_throat`: `x=0, z=-70.24, yaw=-3.1416, areaId="7"` (entering doorway throat).
6. `walk_06_returned_keyroom`: `x=0, z=-68.94, yaw=-3.1416, areaId="6"` (walked cleanly all the way back through the actual doorway opening into Key Room Area 6).

Live scene audit confirmed `arch_south_wall` (`visible: true`, `tris: 12`, `min: [-4.4, -3.5, -70.2]`, `max: [4.4, 3, -70]`), `bk_keyroom_shell` (`visible: true`), `keyroom_walls_sandstone` (`visible: false`), `roomCullingEnabled: true`.

### Phase 2 — Separate Initialized-Camera Sweep & Preserved Standing LOOK
- `cam_01_standing_look_film.png` (`setTier('film')` + `still('gallery.look')`, 1,138,736 tris, 252 calls): visually identical to reused `origin/main` `9cb5c2e9` film control (`/dev/shm/gallery_weathering_r64b/main_baseline/standing_look_film.png`); `meanAbsChannelDiff = 0.8572 / 255` from animated torch/dust phase after Phase 1 walk.
- `cam_03_sweep_south_center.png`, `cam_04_sweep_south_left_wing.png`, `cam_05_sweep_south_right_wing.png`: clean corner joins to both painted Gallery side walls and sand floor; no void gaps.
- `cam_06_sweep_keyroom_side.png`: zero back-face occlusion from Key Room looking north into Gallery.
- Note: The raised brown slab visible above the doorway (`y ∈ [-1.5, +0.5]`) is the pre-existing `keyRoomDoorDropProgress = 0` drop-door mechanism from `mechanisms.ts` (already present in the reused failed view); left untouched to keep this change strictly wall-only.

## 4. Original Sizes & SHA-256 Checksums

### Unmarked Side-by-Side Proof Panels (Committed on `agent/gallery-r66b-proofs`)
| Relative Path | Bytes | SHA-256 | Contents |
|---|---:|---|---|
| `r66b/panels/panel_A_failed_vs_fixed_keyboard.png` | `1042276` | `306063bf2335eaf3f339fc406ce8ce1050ca7eeae90b7b943089bbca6a581604` | Reused failed real keyboard turn & doorway return (left) vs fixed real keyboard turn & doorway approach (right) |
| `r66b/panels/panel_B_keyboard_return_passage.png` | `1659091` | `226b5325121ad4e5aa6bdbe8247ddd27ee3ddd8e3340e1e593eb235d73659506` | Real keyboard passage: `walk_01_keyroom_start` -> `walk_02_in_gallery` -> `walk_05_doorway_throat` -> `walk_06_returned_keyroom` |
| `r66b/panels/panel_C_camera_sweep.png` | `1406626` | `d7a8e9f9bbe94e064b84ee7b0dcff8909b4102b954bc8c0cdc889e6d05e998a8` | Separate initialized-camera sweep: `cam_03_sweep_south_center`, `cam_04_sweep_south_left_wing`, `cam_05_sweep_south_right_wing`, `cam_06_sweep_keyroom_side` |
| `r66b/panels/panel_D_standing_look_preserved.png` | `790204` | `1ce231abfa48a8b1bdac27ce281f167062a260b29ae1677f1d9a32f8f94876f2` | Preserved standing LOOK: reused `origin/main` `9cb5c2e9` film control (left) vs `south_wall_v1` film (right) |

### Underlying Raw Capture Frames (Preserved in `/dev/shm/gallery_south_wall_r66b/south_wall_v1/`)
| Frame | Bytes | SHA-256 |
|---|---:|---|
| `walk_01_keyroom_start.png` | `993718` | `b5bed878cfbf4c8b086b5a8e227de2441341cdb5547564d95cd258bea57b0b3f` |
| `walk_02_in_gallery.png` | `1269787` | `d9cfea70a5d46701106a259321f667f7de948c03dea2803441e8108a9a484830` |
| `walk_03_keyboard_turn_south_wall.png` | `503985` | `f82edacea5e84f1fa56c1008adf5936ffc0a4694da0e4e824d6f74d22e209507` |
| `walk_04_doorway_approach.png` | `396553` | `253253fd4a0b4fae800406a2e8838d9136939e01ea772b7f68ef32eccbb973e3` |
| `walk_05_doorway_throat.png` | `787127` | `e5e63100d11795f6b603e60f14c4d10adb117a8ac7c35ec2fa3b8790e415e2a9` |
| `walk_06_returned_keyroom.png` | `734821` | `ac31070cfdbe50b02da0e6514d8d88750bebb355fe3bbef3a709d602cf7f6739` |
| `cam_01_standing_look_film.png` | `1383964` | `52971356629b68342f175e2567c5b79927235764fa4abd4f4b122d5daa02e7ab` |
| `cam_02_standing_look_rough.png` | `1444449` | `760ef8bfc0dab257132a18e17cc0d870292f2b2dc5bd3a0283c8115ac1495b50` |
| `cam_03_sweep_south_center.png` | `916495` | `e343102a826cf536e22a1a34edb4947df86b718279e87bd46c44147d98dda6d7` |
| `cam_04_sweep_south_left_wing.png` | `1051127` | `79d1cf7f2dad668f25136f0c16dbaf8b59eb8336d38c34d95144b04bf47065df` |
| `cam_05_sweep_south_right_wing.png` | `957548` | `beeb8e6afa3b8081eeaaea3122f9c1eb2424286998d950d8eb5683cc28b78118` |
| `cam_06_sweep_keyroom_side.png` | `834410` | `ecf7dafd5497a0179013a2f0d3692afc48c0a7891b589031532914ccfa989e62` |

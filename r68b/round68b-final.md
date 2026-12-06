# Gallery R68B — Doorway Slab Spec Check & Geometry-Only Lintel/Pocket Alternative

**Date:** December 6, 2026 (Mountain Time)  
**Code Branch:** `agent/gallery-r68b-lintel-pocket` (branched from `agent/gallery-r66b-south-wall` @ `662f5610ca57237a108edcf68c48cc077e2591e5`; completely separate from R67B `agent/gallery-r67b-doorway-slab` @ `0cf5dfa4`)  
**Proof Branch:** `agent/gallery-r68b-proofs`  
**Constraints honored:** `world/layout.json` untouched; zero rebakes, zero light/settings/grade changes, zero rerun of previous walk, zero fresh clone, zero install to `main`, zero writes/cleanup on `/`.

---

## 1. Specification Check vs R67B Trial

From `world/layout.json` (Area 6, unchanged) and `src/scenes/colliders.ts`:
- **Key room far wall:** `z ∈ [-70.20, -70.00]` (`0.20 m` thick), doorway opening `x ∈ [-0.50, +0.50]`, `y ∈ [-3.50, -1.50]`.
- **Far door slab (way on):** `centre = [0.0, -0.5, -70.15]`, `size = [1.0, 2.0, 0.30]` (`z ∈ [-70.30, -70.00]`, `0.30 m` deep), travels `2.0 m` down to `centre.y = -2.5` (`y ∈ [-3.50, -1.50]`).
- **Collision coupling:** `src/scenes/colliders.ts` reads `world/layout.json` directly, so the collision slab is always `0.30 m` deep (`z ∈ [-70.30, -70.00]`).
- **Why R67B fails the spec check:** R67B (`0cf5dfa4`) shrank the visual slab to `0.12 m` deep (`z ∈ [-70.19, -70.07]`), leaving a `0.18 m` depth mismatch against the layout/collider (`0.11 m` invisible collision buffer on the Gallery side and `0.07 m` on the Key Room side).
- **Existing Key Room recess invariant:** `src/world/mechanisms/mechanismLoader.test.ts` (line 196) requires `exitBox.max.z < -70.05` so the carved exit face sits visibly recessed behind `bk_keyroom_doorframes` (`z = -70.0001`), matching `S07`.

---

## 2. Geometry-Only Lintel/Pocket Solution (`agent/gallery-r68b-lintel-pocket`)

An actual Gallery-side carved limestone portal surround + overhead portcullis pocket **can** hide the raised slab at its full specified `0.30 m` depth while keeping the open passage and closed seal true from both sides:

- **Exit slab (`src/world/mechanisms/mechanismLoader.ts`):** Restored to full `KEYROOM_DOORS.exit.depth = 0.30 m` (`width = 1.02 m`, `height = 2.00 m`, `depth = 0.30 m`), `zRecess = -0.06` -> world `z ∈ [-70.36, -70.06]` (`0.06 m` recessed behind `bk_keyroom_doorframes` at `z = -70.0001`, passing `max.z < -70.05` with zero Key Room z-fighting).
- **Gallery south-wall stone portal & overhead pocket (`src/world/gallery/architecture/southWall.ts`):** Pure geometry addition on `arch_south_wall` (`+22` triangles: `12 -> 34` tris; `0` added draw calls; `0` new textures/materials, reusing `end_wall` warm limestone UV patch `u ∈ [0.42, 0.58], v ∈ [0.72, 0.94]`):
  - **Unobstructed opening:** `x ∈ [-0.50, +0.50]`, `y ∈ [-3.50, -1.50]`, deep stone throat `z ∈ [-70.40, -70.00]`.
  - **Flanking stone pilasters:** `x ∈ [-0.76, -0.50]` and `[+0.50, +0.76]`, `y ∈ [-3.50, -1.50]`, `z ∈ [-70.40, -70.20]`.
  - **Overhead portcullis pocket:** `x ∈ [-0.80, +0.80]`, `y ∈ [-1.50, +0.58]`, `z ∈ [-70.40, -70.20]` (`0.04 m` solid stone front cover over `z = -70.36`, `0.29 m` side cheeks over `x = ±0.51`, `0.08 m` solid top cap over `y = +0.50`).
  - **Real recessed portcullis slot at `y = -1.50`:** Front stone soffit lip `z ∈ [-70.40, -70.36]` and rear soffit lip `z ∈ [-70.06, -70.00]`, leaving the exact `0.30 m` slot `z ∈ [-70.36, -70.06]` for the slab to sit flush at rest and drop cleanly through.

---

## 3. Live Runtime Measurements: Open, Mid, Shut, Traveller Clearance & Adjoining Stone

Measured from live WebGL scene (`r68b_audit_and_manifest.json`, `0` console/page errors) and automated tests (`tsc --noEmit` PASS; Vitest 4/4 files, 26/26 tests PASS):

| Element / State | Live `Box3` min `[x, y, z]` | Live `Box3` max `[x, y, z]` | Size `[w, h, d]` | Notes |
| --- | --- | --- | --- | --- |
| `hero_door_keyroom_exit` (`p = 0.0` Open) | `[-0.51, -1.50, -70.36]` | `[+0.51, +0.50, -70.06]` | `[1.02, 2.00, 0.30]` | 100% hidden inside pocket (`z ∈ [-70.40, -70.00]`, `y ≤ +0.58`); underside flush with lintel soffit |
| `hero_door_keyroom_exit` (`p = 0.5` Mid) | `[-0.51, -2.50, -70.36]` | `[+0.51, -0.50, -70.06]` | `[1.02, 2.00, 0.30]` | Slides cleanly inside `0.40 m` stone throat (`4 cm` Gallery recess, `6 cm` Key Room recess); blocks walker |
| `hero_door_keyroom_exit` (`p = 1.0` Shut) | `[-0.51, -3.50, -70.36]` | `[+0.51, -1.50, -70.06]` | `[1.02, 2.00, 0.30]` | Seals doorway solidly from both sides; carved relief visible on Key Room side |
| `arch_south_wall` (with pocket) | `[-4.40, -3.50, -70.40]` | `[+4.40, +3.00, -70.00]` | `[8.80, 6.50, 0.40]` | Flush on floor (`y=-3.50`), side walls (`x=±4.40`), and `bk_keyroom_doorframes` (`z=-70.0001`) |
| `bk_keyroom_doorframes` | `[-0.9814, -3.50, -70.0001]` | `[+0.9811, -0.8773, -66.00]` | `[1.9625, 2.6227, 4.0001]` | `0.0001 m` join delta at `z = -70.00` |

- **Traveller clearance (`walk.bodyWidthM = 0.40 m`, `bodyRadius = 0.20 m`, `walk.eyeHeightM = 1.65 m`):**
  - **Open (`p = 0.0`):** `1.00 m` clear width (`0.30 m` lateral clearance per side), `2.00 m` clear height (`0.35 m` headroom above `eyeY = -1.85`). `resolveHorizontalCollision` returns `[]` across `z ∈ [-69.2, -71.5]`.
  - **Mid (`p = 0.5`) & Shut (`p = 1.0`):** `keyRoomSlabStopsWalker === true`; `resolveHorizontalCollision` stops walker at `z ≤ -70.50` (Gallery side, `10 cm` clear of `-70.40` portal, `14 cm` clear of `-70.36` slab) and `z ≥ -69.80` (Key Room side).
  - **Collision note (layout untouched):** Because `world/layout.json` wall colliders remain at `z = -70.20`, a player walking directly against the projecting pilasters (`x ∈ [-0.76, -0.50]` or `[+0.50, +0.76]`) stops with their body center at `z = -70.40` (flush with the pilaster face, `0.20 m` body-radius overlap into the visual pilaster). Not edited in `world/layout.json` per brief.
- **Preserved Gallery LOOK (`gallery.look` film control):** `r68b_standing_look_film.png` vs R66B `cam_01_standing_look_film.png` `meanAbsChannelDiff = 0.1541 / 255`, draw calls identical (`252`).

---

## 4. Comparison Against Supplied References (`S12`, `S07`, `kit/04-LOOK.md`)

- **Matches:** `S12` (`Desert Tomb Expedition - SR3 12 Escape Inside B - 2720x1530.png`) shows a warm stone doorway surround framing the Key Room opening at the south end of the Gallery, and `S07` (`SR1 07 Key Room`) shows the far door recessed inside a deep stone doorframe. The R68B geometry-only pocket fulfills both architectural cues while honoring the exact `0.30 m` slab specification.
- **Honest geometry-only tradeoffs:**
  1. Hiding a `2.00 m`-tall raised slab (`y ∈ [-1.50, +0.50]`) requires the overhead stone housing to rise to `y = +0.58` (`2.08 m` above the lintel), reading taller/heavier than `S12`'s slimmer doorway surround (though staying cleanly below the upper painted frieze).
  2. Without rebaking or adding `applyGalleryFireLight` to `arch_south_wall` (excluded in R68B), the reused `end_wall_albedo` limestone patch reads slightly bright/uniform under live `foreFill`/torch lights rather than showing carved ashlar courses and baked firelight falloff (`kit/04-LOOK.md` §2.5/§2.8). The Gallery-facing (`-Z`) side of the shut/mid slab remains plain unmapped `keyroom_worn_slab_edges`.

---

## 5. Unmarked Panel Provenance (`agent/gallery-r68b-proofs`)

Both panels are `1280×720 RGBA` pure unmarked 2×2 side-by-side composites (`640×360` per quadrant; zero lines, grids, rulers, borders, or text overlays):
1. `r68b/panels/panel_r68b_open_and_oblique.png`:
   - Top-left: `r68b_open_gallery_wide.png` (`pos=[0, -1.85, -76.5], lookAt=[0, -1.35, -70.2], vfov=62, dropProgress=0`)
   - Top-right: `r68b_open_gallery_closeup.png` (`pos=[0, -1.85, -72.0], lookAt=[0, -1.65, -70.1], vfov=60, dropProgress=0`)
   - Bottom-left: `r68b_open_oblique_stone_join.png` (`pos=[1.4, -1.85, -73.0], lookAt=[0, -1.4, -70.3], vfov=60, dropProgress=0`)
   - Bottom-right: `r68b_open_keyroom_side.png` (`pos=[-0.55, -1.85, -67.6], lookAt=[0, -2.1, -70.1], vfov=58, dropProgress=0`)
2. `r68b/panels/panel_r68b_mid_and_shut_travel.png`:
   - Top-left: `r68b_mid_gallery_side.png` (`pos=[0, -1.85, -72.5], lookAt=[0, -2.0, -70.1], vfov=60, dropProgress=0.5`)
   - Top-right: `r68b_mid_keyroom_side.png` (`pos=[-0.55, -1.85, -67.6], lookAt=[0, -2.0, -70.1], vfov=58, dropProgress=0.5`)
   - Bottom-left: `r68b_shut_gallery_side.png` (`pos=[0, -1.85, -72.5], lookAt=[0, -2.2, -70.1], vfov=60, dropProgress=1.0`)
   - Bottom-right: `r68b_shut_keyroom_side.png` (`pos=[-0.55, -1.85, -67.6], lookAt=[0, -2.2, -70.1], vfov=58, dropProgress=1.0`)

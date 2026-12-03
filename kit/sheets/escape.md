# Unit Sheet · `escape` (The escape)

> Phase 4 unit (Area 9, The escape: Rising Sand, Sand Falls, Falling Masonry, Daylight Rescue). Every dimension, part, material, light source, budget, and view below is compiled from the kit and `world/` data. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`).

## 1. Identity, keys, and settled points

- **Unit id:** `escape` — The escape, Area `9`, `lookSample: false` (`config/showcase.json`, `units.escape`).
- **Role:** Collapse and rescue overlay spanning the return sprint from the Burial Chamber (Area 8) back through the Gallery of Kings (Area 7), Key Room (Area 6), Blade Bridge (Area 5), Hall of Pillars (Area 4), Entry Ramp (Area 3), and out through the collapsing Tomb Front and Slot Canyon (Area 2) to the Canyon Mouth exit (Area 2/1). Comprises rising sculpted desert-sand flood planes across Areas 8..3 driven by `setEscapeProgress(0..1)`, pouring sand curtains from ceiling vents and fissures, growing floor sand cones, cracked/falling sandstone rubble, painted ceiling chunks, broken lintel blocks, toppling gallery kings, doorway-sealing boulder heap, rolling dust/haze sheets with flying chips/sparks, and a blinding warm canyon-mouth daylight rescue shaft at the Area 2/1 exit (`world/layout.json`, Area 9; `world/inventory.json`, Area 9).
- **Approved keys:** `S12` (`Desert Tomb Expedition - SR3 12 Escape Inside B - 2720x1530.png`, code `P12`), `S13` (`Desert Tomb Expedition - SR4 13a Front Falls Take 2 - 2752x1536.png`, code `13a`), `S13b` (`Desert Tomb Expedition - SR4 13b Last View Take 3 - 2752x1536.png`, code `13b`); `pending`: none (`config/showcase.json`, `units.escape`).
- **Settled points:**
  - `SP4`: All overlay coordinates, bounds, and solid placements come from `world/layout.json` Area 9 (`min: [-4.4, -3.5, -112.5]`, `max: [5.7, 13.8, 29.6]`).
  - `SP17` / `kit/04-LOOK.md` (3. The light): Every light comes from an explicit physical source (torches, rescue exit opening, moon/stars outside); no unmotivated fill group.
  - Passable escape aisle (`world/layout.json`, Area 9 `changes`): Fallen columns, rubble, and toppled kings leave the central sprint path passable until the tomb front seals behind the walker at `z = 0..1.65`.
  - Overlay lifecycle: All Area 9 solids are marked `only_in: ["13a", "13b", "P12"]` and activated via `setActive(true)` when the escape sequence triggers upon lifting the burial mask, with continuous progression via `setEscapeProgress(0..1)` and deterministic animation via `update(t)`.

## 2. Dimensions and coordinates (`world/layout.json`, Area `9`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into tomb, `+x` walker's right facing in, Three.js Euler order `YXZ` (`world/layout.json`, top level).
- **Area 9 bounds:** `min: [-4.4, -3.5, -112.5]`, `max: [5.7, 13.8, 29.6]` (`world/layout.json`, Area 9 `bounds`).
- **Floor profile along the escape route (`floor_note`):**
  - Areas 8, 7, 6, 5 (deck), 4: level tomb floor at `y = -3.5 m` (`z ∈ [-112.5, -28.0]`).
  - Area 3 (Entry Ramp): sloped floor rising from `y = -3.5 m` at `z = -28.0` to `y = 0.0 m` at the threshold `z = 0.0` (`tilt_x_deg: -7.125°`).
  - Area 2 (Tomb Front & Slot Canyon): sand drift descending from `y = 0.0 m` at `z = 0.0` to `y = -1.2 m` across the court and bent canyon out to the canyon mouth at `[4.589, -1.2, 28.553]`.
- **Escape span by reused area (`world/layout.json`, Area 9 `changes`):**
  - Area 8 (Burial): `z ∈ [-112.5, -105.0]`, `x ∈ [-3.125, 3.125]` — floor shudder, seam sand pours, rising sand flood.
  - Area 7 (Gallery): `z ∈ [-104.5, -70.2]`, `x ∈ [-4.4, 4.4]` — toppling kings, 5+ full-height sand streams, 3 floor sand cones, 5 painted ceiling chunks, flaking/cracked debris, bright doorway dust haze.
  - Area 6 (Key Room): `z ∈ [-70.0, -66.0]`, `x ∈ [-2.6, 1.4]` — open pass-through with rising floor sand and ceiling dust trickle.
  - Area 5 (Blade Bridge): `z ∈ [-65.0, -54.0]`, `x ∈ [-2.75, 2.75]` — fractured deck slabs, falling rubble chunks, swirling chasm haze.
  - Area 4 (Hall of Pillars): `z ∈ [-53.0, -28.0]`, `x ∈ [-4.4, 4.4]` (clamped inside Area 9 X bounds) — rising sand flood, ceiling vent sand curtains, fallen sandstone column drums/lintels flanking a passable central aisle.
  - Area 3 (Entry Ramp): `z ∈ [-28.0, 0.0]`, `x ∈ [-2.25, 2.25]` — sloped cascading sand flood pouring down against the climbing walker, overhead vent curtains, rolling ramp dust.
  - Area 2/1 Exit (Tomb Front & Canyon Mouth): `z ∈ [0.0, 29.6]`, `x ∈ [-3.5, 5.7]` — broken tilted lintels over doorway, boulder heap (`6 × 2.5 × 2.7 m` at `[0, 0.05, 1.65]`), court boulders (`[2.2, -0.6, 6.5]` and `[2.6, -0.8, 9.0]`), thin sand trickles, low canyon dust, and blinding warm canyon-mouth daylight rescue shaft.

## 3. Parts in `escape` (`world/layout.json`, Area `9`; `world/inventory.json`, Area `9`)

- **Rising sculpted desert-sand flood planes (Areas 8..3, 2 merged meshes):**
  - `escape_sand_flood_interior`: Continuous sculpted wind-rippled desert sand surface covering Areas 8, 7, 6, 5 (ledges/deck), and 4 (`z ∈ [-112.5, -28.0]`, clamped to each room's X width and Area 9 X bounds `[-4.4, 4.4]`). Rises smoothly from `y = -3.68` (buried at `progress = 0`) to `y = -2.15` (knee-to-waist flood at `progress = 1`) with deterministic travelling ripple undulation.
  - `escape_sand_flood_ramp`: Sloped sculpted sand cascade covering Area 3 (`z ∈ [-28.0, 0.0]`, `x ∈ [-2.25, 2.25]`, `tilt_x_deg: -7.125°`), rising and surging down-ramp against the walker as `progress` increases.
- **Gallery floor sand cones (`escape_sand_cones`, 1 merged mesh, 3 cones):**
  - Cone 1: `[-1.6, -3.2, -95.0]`, base `1.5 × 0.6 × 1.5 m` (`world/layout.json`, Area 9 `solids[2]`).
  - Cone 2: `[0.2, -3.3, -90.0]`, base `1.0 × 0.4 × 1.0 m` (`world/layout.json`, Area 9 `solids[3]`).
  - Cone 3: `[1.2, -3.4, -86.0]`, base `0.5 × 0.2 × 0.5 m` (`world/layout.json`, Area 9 `solids[4]`).
  - Scales vertically and radially with `escapeProgress`.
- **Pouring sand curtains from ceiling vents (`escape_sand_curtains`, 1 merged mesh):**
  - 11 tapered ribbed vertical curtains pouring from ceiling fissures across Area 8 (2 seams), Area 7 (5 full-height streams landing on the 3 floor cones and aisle flanks), Area 4 (2 high-bay pours), Area 3 (1 ramp ceiling fissure), and Area 2 (1 trickle curtain over the doorway boulder heap).
  - Driven by scrolling vertical UV offset (`update(t)`) and opacity/width scaling (`setEscapeProgress(p)`).
- **Toppling gallery kings (`escape_fallen_king`, `escape_falling_king`, 2 meshes):**
  - Fallen King across the aisle (`[0.677, -3.15, -101.137]`, size `[3.5, 0.7, 1.0]`, `turn_y_deg: -155.5`): gilded royal shell with inlaid scale robe, fractured open at the waist revealing a dark hollow interior (`S12`).
  - Toppling King (`[-1.158, -2.263, -97.222]`, size `[0.8, 3.5, 1.0]`): pivots around its plinth base from upright (`progress = 0`) through `45°` (`progress = 0.5`, matching `S12`) toward `78°` (`progress = 1.0`).
- **Cracked / falling sandstone rubble, painted ceiling chunks, and lintel blocks (3 meshes):**
  - `escape_falling_ceiling_chunks` (`InstancedMesh`, 12 instances): fractured chunks (`0.6–1.0 m`) showing deep-blue gold-star painted ceiling plaster and pale broken stone faces falling deterministically through Areas 8, 7, 5, 4, and 3.
  - `escape_falling_rubble_blocks` (`InstancedMesh`, 28 instances): angular cracked sandstone rubble, broken lintel pieces, and column-drum fragments cascading and scattering across Areas 7..2 while keeping the central sprint aisle clear.
  - `escape_doorway_boulder_heap` (1 merged mesh): ~20 sculpted sandstone blocks sealing the tomb doorway (`[0.0, 0.05, 1.65]`, `6.0 × 2.5 × 2.7 m`), tilted broken lintel beams above the threshold, plus the two large court boulders (`[2.2, -0.6, 6.5]` and `[2.6, -0.8, 9.0]`) (`world/layout.json`, Area 9 `solids[5..7]`).
- **Dust / haze sheets and airborne debris (`escape_dust_sheets`, `escape_debris_sparks`, 2 meshes):**
  - Layered billowing dust/haze curtains along the gallery floor, key-room doorway bright haze (`z = -70.2`), ramp corridor, and canyon court ground roll (`z ∈ [1.5, 14.0]`) — shaped volumetric planes, never a flat uniform screen veil (`kit/04-LOOK.md`).
  - Instanced airborne stone chips, plaster flakes, and warm drifting firelight sparks (`InstancedMesh`, 72–144 instances by tier).
- **Blinding warm canyon-mouth daylight rescue shaft (`escape_daylight_shaft`, `escape_daylight_core`, 2 meshes + `SpotLight`):**
  - Layered additive volumetric light shafts streaming from the canyon-mouth exit (`[4.589, 6.3, 28.553]` bent leg and `[0.0, 2.4, 0.8]` tomb exit threshold) with warm rescue radiance (`#ffdfa8` outer / `#fff6dc` core), pulsing shimmer in `update(t)`, and dramatic intensity crescendo with `setEscapeProgress(p)`.

## 4. Materials and palette (`config/look.json`; `kit/04-LOOK.md`)

- **Sculpted desert sand flood & cones (`sandDrifts`):** Pale warm desert sand `#C9A675`–`#D8BA8B`, wind-rippled normal/bump texture, matte `roughness 0.92`, `metalness 0.0`.
- **Pouring sand curtains:** Translucent streaked golden-buff sand `#DEC292`, vertical grain alpha texture, `transparent: true`, `depthWrite: false`, `side: THREE.DoubleSide`.
- **Cracked sandstone rubble & boulders (`carvedStone`):** Fractured weathered sandstone `#877259` with deep crack darkening and pale chalky break edges, `roughness 0.90`, `metalness 0.02`.
- **Painted ceiling chunks (`paintedStone`):** Deep indigo `#0D1B36` with glinting gold stars `#E8B848` paired with fractured pale plaster `#B9A88E`, `roughness 0.82`.
- **Toppling king gold shell (`gold`):** Rich hammered yellow gold `#F2C14E`, `metalness 0.92`, `roughness 0.24`, with lapis/carnelian/turquoise inlay banding and dark hollow fracture interior.
- **Dust/haze sheets:** Warm fire-scattered sand dust `#E5C58E`, `transparent: true`, `depthWrite: false`, radial/billowing alpha falloff so edges never hard-clip.
- **Daylight rescue shaft:** Warm golden-white rescue beam `#FFDFA8` / `#FFF5D6`, `AdditiveBlending`, `depthWrite: false`, soft vertical & radial gradient texture.

## 5. Lighting and animation (`config/look.json`; `kit/04-LOOK.md`)

- **Area exposure:** `1.08` (`config/look.json`, `exposure.byArea.escape`).
- **Exit daylight rescue light (`openings` group):** Warm `SpotLight` (`#ffdfa8`, intensity scaling up to `6.5` with `escapeProgress`) placed at the canyon-mouth / doorway exit axis, illuminating the rescue shaft and dust haze.
- **Night sky / overhead moon (`night` group):** Cool pale `DirectionalLight` (`#b8cceb`, intensity `0.85` per `config/look.json`) casting high-angle cool light across the collapsed tomb front and canyon floor.
- **Deterministic animation (`update(t)` & `setEscapeProgress(p)`):**
  - Zero `Math.random` and zero wall-clock calls; all noise uses `SeededRandom`, `hashInts`, and `smoothNoise` from `src/core/random.ts`.
  - `setEscapeProgress(0..1)` smoothly interpolates flood sand Y-level, sand-cone growth, pouring-curtain density, toppling king tilt (`0° -> 78°`), doorway boulder collapse, dust density, and rescue daylight shaft brilliance.
  - `setActive(boolean)` toggles all overlay meshes and lights on/off cleanly without reallocating GPU resources.

## 6. Budgets and tiering (`config/showcase.json`, `budgets.rough`, `tiers`)

| Metric | Project budget (`budgets.rough`) | Unit cap (brief) | `escape` measured |
| --- | --- | --- | --- |
| Triangles | `<= 200,000` | `<= 30,000` | `6,718` (`rough`), `8,144` (`preview`), `12,222` (`film`) |
| Draw calls | `<= 100` | `<= 30` | `15` meshes (merged & instanced) |
| Texture memory | `<= 256 MB` | `<= 24 MB` | `3.75 MB` (`rough`/`preview`, 256px) / `15.0 MB` (`film`, 512px) |
| Stand-in meshes | `0` | `0` | `0` (`userData.isStandIn = false`, `userData.standin = false`, `userData.unit = 'escape'`, `userData.areaId = '9'`) |
| Determinism | 100% seeded | 100% seeded | Identical geometry, textures, transforms, and light states for same `(seed, tier, progress, t)` |

## 7. Judged views (`config/showcase.json`, `views`; `world/layout.json`, Area `9` `cameras`)

| View id | Camera position | Look at | Vertical FOV | Beside | State |
| --- | --- | --- | --- | --- | --- |
| `escape.test` (`P12`) | `[0.023, -1.479, -105.392]` | `[-0.052, -1.542, -95.393]` | `57.59°` | `S12` | Mid-escape (`progress = 0.5`): fallen king across aisle, king toppling at `45°`, 5+ sand curtains, 3 sand cones, falling painted ceiling chunks, doorway dust haze |
| `13a` (front falls) | `[0.052, 0.45, 16.984]` | `[-0.108, 0.571, 6.986]` | `32.45°` | `S13` | Late escape (`progress = 1.0`): doorway sealed by boulder heap, broken tilted lintels, thin sand trickles, low canyon dust |
| `13b` (canyon mouth) | `[1.147, 0.45, 23.638]` | `[7.055, 0.545, 31.706]` | `23.21°` | `S13b` | Rescue finale (`progress = 1.0`): canyon mouth exit, rescue shaft, night stars / cool moonlight over open sand |

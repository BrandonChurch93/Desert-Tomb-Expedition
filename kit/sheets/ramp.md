# Unit Sheet · `ramp` (The entry ramp)

> Phase 4 unit (Area 3, The entry ramp / entry corridor). Every dimension, part, material, light source, budget, and view below is compiled from the kit and `world/` data. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`).

## 1. Identity, keys, and settled points

- **Unit id:** `ramp` — The entry ramp, Area `3`, `lookSample: false` (`config/showcase.json`, `units.ramp`).
- **Role:** Descending painted stone corridor from the tomb doorway threshold (`z = 0`) into the dark toward the Hall of Pillars (`z = -28.0`): sloping dressed-limestone floor with sand drifts, stepped corbelled stone ceiling, carved hieroglyph frieze panels along both corridor walls (painted standing figures, gilded rayed sun discs, painted scorpions, blue star bands), iron wall torch sconces, tripod bronze brazier, raised dart-trap floor stone with wall dart-hole rows, broken clay jars/rubble along edges, and daylight-to-torchlight transition gradient (`kit/02-SUBJECT.md`, The units; `world/inventory.json`, Area 3).
- **Approved keys:** `S03` (`Desert Tomb Expedition - SR3 03 Entry Ramp - 2720x1530.png`, code `P03`); `pending`: none (`config/showcase.json`, `units.ramp`).
- **Settled points:**
  - `SP4`: Dimensions come from `world/layout.json` (`28 m` long, `4.5 m` wide, `4.2 m` clear height, sloping `3.5 m` down at `-7.125°` / 1-in-8 grade). `S03` reads level because the camera looks down the slope and is not a target for the slope or right ceiling edge (`kit/02-SUBJECT.md`, Points the pictures do not settle).
  - `SP5` / `SP14` / `SP17`: Every room inside starts dark; no fire inside burns before the walker lights it; the walker's torch is lit at the camp oil lamp and lights the ramp brazier and each wall torch by touch. "Dark" allows daylight through the tomb doorway at the top of the ramp (`1.2 × 3.2 m`, group `openings`, active on the way in only; replaced by cool moonlight `night` during the escape) (`kit/04-LOOK.md`, 3. The light).
  - `SP11`: Stepping on or pressing the raised floor stone fires darts wall-to-wall across the `4.5 m` corridor; a dart hit sets the walker back to the top of the ramp (`[0, 0, 0]`) (`kit/02-SUBJECT.md`, Danger and set-backs).
  - `S03` shafts ruling (manager's call, Dec 2, 2026): The pale warm-white light shafts landing on the raised stone are daylight from the tomb doorway at `z = 0` behind the walker (`openings`), not an opening in the upper-right wall (`kit/04-LOOK.md`, 3. The light).

## 2. Dimensions and coordinates (`world/layout.json`, Area `3`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into tomb, `+x` walker's right facing in, Three.js Euler order `YXZ` (`world/layout.json`, top level).
- **Area bounds:** `min: [-2.25, -3.5, -28.0]`, `max: [2.25, 4.2, 0.0]` (`world/layout.json`, Area 3 `bounds`).
- **Overall corridor size:** Width `4.5 m` (`x ∈ [-2.25, 2.25]`), clear height `4.2 m`, horizontal length `28.0 m` (`z ∈ [-28.0, 0.0]`), sloped slab length `28.218 m`, slope angle `-7.125°` (`atan(3.5 / 28)`), floor surface `y(z) = 0.125 * z` descending from `y = 0.0` at threshold (`z = 0`) to `y = -3.5` at foot (`z = -28.0`) (`world/layout.json`, Area 3 `floor_level`, `floor_note`, `solids[0..3]`).
- **Openings / doors:**
  - Near doorway (from Area 2 `front`): centre `[0.0, 1.6, 0.0]`, width `1.2 m`, height `3.2 m`, leads to Area `2` (`world/layout.json`, Area 2 `doors[2]`).
  - Far opening (to Area 4 `pillars`): centre `[0.0, -1.4, -28.0]`, width `4.5 m`, height `4.2 m`, leads to Area `4` (`world/layout.json`, Area 3 `doors[0]`).
- **Set-back point:** `[0.0, 0.0, 0.0]` (top of the ramp, on the threshold; obstacle `darts`) (`world/layout.json`, Area 3 `obstacle_start`).

## 3. Parts in `ramp` (`world/layout.json`, Area `3`; `world/inventory.json`, Area `3`; `parts/PARTS.json`)

All 14 layout solids in Area `3` plus unit inventory props and architectural detailing:

- **Ramp floor of stone slabs (`ramp.stone-floor-slabs`, 1):** centre `[0.0, -1.899, -13.981]`, size `[4.5, 0.3, 28.218]`, `tilt_x_deg: -7.125`. Dressed buff sandstone/limestone flagstones (`1.5 × 1.0 m` staggered courses), worn edges, pale drifted sand in recessed mortar joints, and sculpted sand drifts along both wall-floor edges (`front.sand-drifts-heaps-and-cones`).
- **Stepped corbelled stone ceiling (`ramp.flat-stone-ceiling-of-the-ramp`, 1):** main ceiling slab centre `[0.0, 2.566, -14.54]`, size `[4.5, 0.3, 28.218]`, `tilt_x_deg: -7.125`, enhanced with stepped corbelled stone courses and transverse stone lintel ribs stepping inward along the upper walls while preserving the full `4.2 m` central headroom.
- **Painted side walls with carved hieroglyph frieze panels (`ramp.painted-side-walls-of-the-ramp`, `ramp.painted-standing-figures-on-the-ramp-walls`, `ramp.rayed-sun-discs-at-wall-or-door-size`, `ramp.scorpion-shapes-that-are-not-alive`, `front.bands-and-fields-of-gold-stars-on-blue`, 2):** left centre `[-2.5, 0.334, -14.26]`, right centre `[2.5, 0.334, -14.26]`, each size `[0.5, 4.8, 28.218]`, `tilt_x_deg: -7.125`. Ochre plaster over dressed stone, flaked patches, blue band of gold stars along top (`0.3 m`) and base dado (`1.0 m`, red/gold bands over deep blue with stars), recessed carved hieroglyph frieze panels with relief borders along both walls featuring standing figures (`~9` per wall), gilded rayed sun discs (`2` per wall), and painted dark-blue scorpions (`2–3` per wall).
- **Raised trap stone (`ramp.raised-trap-stone`, 1):** centre `[0.45, -0.914, -7.797]`, size `[1.4, 0.12, 0.9]`, `tilt_x_deg: -7.125`, `moves: true` (presses down `0.05 m` when triggered). Pale dressed sandstone slab standing `0.12 m` proud with bevelled edges and sand banked around its seam.
- **Dart hole rows (`ramp.dart-holes`, `ramp.darts`, 2 rows):** left `[-2.24, 0.397, -8.112]`, right `[2.24, 0.397, -8.112]`, each size `[0.04, 0.14, 3.6]`, `tilt_x_deg: -7.125`. Seven recessed dark circular stone apertures (`0.12 m` diameter) per wall, `1.4 m` above the sloped floor, centred on the raised stone.
- **Brazier on iron tripod (`ramp.braziers-and-fire-bowls`, 1):** centre `[1.85, -0.136, -5.324]`, size `[0.5, 1.05, 0.5]`, `tilt_x_deg: -7.125`, fire point `[1.85, 0.434, -5.396]`. Hammered aged bronze fire bowl on three forged dark-iron tripod legs with cross-brace rings, glowing ember bed, and animated multi-tongue flame.
- **Iron wall torch sconces (`ramp.wall-torches-in-holders`, 3):**
  - Left 1: centre `[-2.15, 0.521, -15.182]`, fire point `[-2.15, 0.819, -15.219]`
  - Right 1: centre `[2.15, -0.099, -20.143]`, fire point `[2.15, 0.198, -20.18]`
  - Left 2: centre `[-2.15, -0.719, -25.105]`, fire point `[-2.15, -0.422, -25.142]`
  Each `0.15 × 0.6 × 0.15 m`, `tilt_x_deg: -7.125`: wrought-iron wall backplate and bracket arm holding a bronze cone and flared bowl with animated flame core/outer tongue and warm firelight.
- **Iron wall holders for walker's torch (`ramp.iron-wall-holders-for-the-walker-s-own-torch`, 2):** Forged iron ring-bracket holders mounted at `1.45 m` above the sloped floor near the trap (`[-2.2, 0.55, -6.4]`) and near the foot (`[2.2, -1.75, -24.2]`).
- **Foot-of-ramp framing wall (hall near wall, 3):** left `[-3.625, 1.0, -27.75]` (`2.75 × 9.0 × 0.5`), over opening `[0.0, 3.1, -27.75]` (`4.5 × 4.8 × 0.5`), right `[3.625, 1.0, -27.75]` (`2.75 × 9.0 × 0.5`).
- **Broken clay jars, stone rubble, and cobwebs (`ramp.cobwebs`, edge dressing):** Terracotta amphorae/broken clay shards and fallen limestone rubble clusters nestled into the sand drifts along the corridor wall bases (kept clear of the `2.8 m` central walker lane), plus delicate cobweb planes tucked into the upper ceiling corbel corners.

## 4. Materials and palette (`config/look.json`; `kit/04-LOOK.md`)

- **Dressed limestone / sandstone floor (`carvedStone`):** Warm buff sandstone `#8E7A5E`–`#B59A72`, matte `roughness 0.86–0.94`, `metalness 0.04`, staggered `1.5 × 1.0 m` slab courses with recessed pale sand mortar joints (`#CBB084`).
- **Stepped corbelled ceiling stone:** Darker weathered limestone `#5B4E3E`, `roughness 0.92`, `metalness 0.03`, heavy ashlar seams and soot darkening above torch stations.
- **Painted corridor walls & carved hieroglyph frieze (`paintedStone`):** Ochre plaster ground `#9C7E52`, deep indigo star bands `#13294B` with glinting gold stars `#E8B848`, carnelian red `#7D241B` and malachite green `#1E4D3B` dado stripes, chipped plaster revealing buff limestone, and soot plumes above each torch.
- **Gilded relief accents (`gold`):** Warm hammered yellow gold `#F2C14E` (`metalness 0.90`, `roughness 0.26`) on wall sun discs and relief trim.
- **Sand drifts (`sandDrifts`):** Pale desert sand `#C9A675`, `roughness 0.95`, `metalness 0.0`, wind-rippled normal/bump detail.
- **Broken clay jars & rubble:** Fired terracotta `#9E5838` (`roughness 0.88`) and dusty buff limestone shards `#7A6852` (`roughness 0.92`).
- **Bronze & forged iron hardware:** Aged bronze `#685236` (`metalness 0.74`, `roughness 0.42`) for brazier bowl and torch cones; dark forged iron `#262422` (`metalness 0.82`, `roughness 0.58`) for tripod legs, wall brackets, and walker torch holders.

## 5. Lighting and daylight-to-torchlight transition (`config/look.json`; `kit/04-LOOK.md`, 3. The light)

- **Area exposure:** `1.08` (`config/look.json`, `exposure.byArea.ramp`).
- **Daylight opening (`openings` group, way-in only):** Warm-white late-afternoon daylight (`#FFE8C8`, `4600 K`, `rampDoorwayStrength: 1.4`) entering through the `1.2 × 3.2 m` tomb doorway at `z = 0`, accompanied by angled volumetric dust-shaft beams sloping down toward the raised trap stone at `z = -7.8`, fading smoothly with distance into the corridor.
- **Fixed fires (`fires` group):**
  - Tripod brazier at `[1.85, 0.434, -5.396]`: `#FF8324`, base intensity `4.4`, range `13.0 m`, decay `2.0`.
  - Three wall torches at `[-2.15, 0.819, -15.219]`, `[2.15, 0.198, -20.18]`, `[-2.15, -0.422, -25.142]`: `#FF8C2E`, base intensity `3.6`, range `11.5 m`, decay `2.0`.
  - Deterministic dual-frequency flame flicker (`primaryHz: 6.2`, `secondaryHz: 11.7`, `amplitude: 0.14`) driven by `update(t)` with zero wall-clock or `Math.random` dependency.
  - Supports both dark initial gameplay state (`SP5`/`SP14`: fires off, doorway daylight only) and lit `S03` showcase state (brazier + 3 wall torches lit).
- **Transition gradient:** Cool-warm doorway daylight dominates `z ∈ [0, -8]`, transitions through warm orange brazier light (`z ≈ -5.4`) and staggered wall torch pools (`z = -15.2, -20.2, -25.1`), and falls cleanly into deep shadow toward the Hall of Pillars opening at `z = -28.0`. No fill light group.

## 6. Budgets and tiering (`config/showcase.json`, `budgets.rough`, `tiers`)

| Metric | Target (`budgets.rough`) | `ramp` unit target |
| --- | --- | --- |
| Triangles | `<= 200,000` | `8,640` (`rough`), `10,472` (`preview`), `14,904` (`film`) |
| Draw calls | `<= 100` | `19` merged/instanced meshes |
| Texture memory | `<= 256 MB` | `4.5 MB` (`rough`/`preview`, 256px) / `18 MB` (`film`, 512px) procedural RGBA PBR atlas |
| Stand-in meshes | `0` | `0` (`userData.isStandIn = false`, `userData.standin = false`, `userData.unit = 'ramp'`) |
| Determinism | 100% seeded | Same `seed` + `tier` + `t` yields bit-identical geometry, textures, and light states |

## 7. Judged views (`config/showcase.json`, `views`; `world/layout.json`, Area `3` `cameras`)

| View id | Camera position | Look at | Vertical FOV | Beside | State |
| --- | --- | --- | --- | --- | --- |
| `ramp.test` | `[-0.095, 1.691, -1.645]` | `[0.681, -0.39, -11.395]` | `45.83°` | `S03` | Brazier + 3 wall torches lit, doorway daylight shafts falling toward raised trap stone, far end dark |

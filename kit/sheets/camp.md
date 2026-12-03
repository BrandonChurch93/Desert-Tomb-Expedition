# Unit Sheet · `camp` (The dig camp)

> Phase 4 build unit (Area 1). Every dimension, part, material, light source, and view below is compiled from the kit and `world/` data. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`, Phase 4).

## 1. Identity, keys, and settled points

- **Unit id:** `camp` — The dig camp, Area `1`, `lookSample: false` (`config/showcase.json`, `units.camp`).
- **Role:** Exterior arrival area at sunset on open desert sand at the foot of red layered sandstone cliffs. Holds the expedition tent, wooden crates, open straw-lined tool crate, folding trestle map table with lit oil lamp, metal cans, shovel, dunes, and canyon cliff masses framing the narrow slot-canyon approach (`kit/02-SUBJECT.md`, The units).
- **Approved keys:** `S01` (`Desert Tomb Expedition - SR1 01 Dig Camp - 2720x1530.png`); `keysPending`: none (`config/showcase.json`, `units.camp`, `keys`). Also seen at night from the canyon mouth in `S13b` (`world/inventory.json`, Area 1).
- **Settled points:**
  - `SP4`: Dimensions and world placements come from `world/layout.json` (camp `15 m` long × `12 m` wide, turned `35°` to face the canyon mouth, middle ~`30 m` out from the canyon mouth on open sand at `y = -1.2 m`; cliffs `30 m` high).
  - `SP12`: In the escape (Area 9), the walker exits to the canyon mouth looking out across open sand to the camp and its lit oil lamp (`S13b`), without walking back into the camp.
  - `SP14`: The camp map-table oil lamp is the sole fire in the entire world that burns on arrival; the walker lights the carried torch at this lamp before entering the canyon.
  - `SP15`: The three expedition tools (torch, pry bar, bronze sun disc) start in the open straw-lined crate; the bronze sun disc rides in a canvas satchel on the left hip once picked up.
  - `S01` vs `S13b` order: `world/layout.json` and `S01` govern all camp prop positions and distances (`kit/02-SUBJECT.md`, Settled differences).

## 2. Dimensions and coordinates (`world/layout.json`, Area `1`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into the tomb, `+x` walker's right when facing in (`world/layout.json`, top level).
- **Area bounds:** `min: [12.85, -1.2, 43.63]`, `max: [30.75, 1.8, 62.63]`, `turn_y_deg: 35`, `floor_level: -1.2` (`world/layout.json`, Area 1).
- **Open sand extent:** Level sand floor at `y = -1.2 m` (`centre: [20.362, -1.35, 51.08]`, `size: [64.0, 0.3, 55.0]`, `turn_y_deg: 35`) extending from the foot of the cliffs out past the camp (`world/layout.json`, Area 1 `solids[0]`).
- **Opening / door:**
  - Canyon gap in the cliff (to Area `2` `front`): `centre: [4.589, 6.3, 28.553]`, `width: 2.5 m`, `height: 15.0 m`, `leads_to: "2"` (`world/layout.json`, Area 1 `doors[0]`).
- **Walker path waypoints (`world/layout.json`, Area 1 `path`):**
  1. `[25.556, -1.2, 55.011]` — Start at outer edge of camp (`stop_s: 0`).
  2. `[24.303, -1.2, 53.293]` — Read map at folding table (`stop_s: 8`).
  3. `[22.987, -1.2, 54.946]` — Take torch, pry bar, and sun disc from open crate (`stop_s: 9`).
  4. `[24.795, -1.2, 52.949]` — Light torch at camp oil lamp (`stop_s: 4`).
  5. `[4.589, -1.2, 28.553]` — Cross ~`30 m` of open sand to the canyon gap (`stop_s: 0`).

## 3. Parts in `camp` (`world/layout.json` Area `1`; `world/inventory.json` Area `1`; `parts/PARTS.json`)

All 15 layout solids and 14 `PARTS.json` entries owned by `camp`:

- **Dunes and sand ground (`camp.dunes-and-sand-ground`, 1 primary slab + perimeter dune swells):** Layout solid `solids[0]` at `[20.362, -1.35, 51.08]`, size `[64.0, 0.3, 55.0]`, `turn_y_deg: 35`, walking surface level at `y = -1.2 m` in the camp and path corridor with wind-rippled dune undulations outside the camp apron and scattered desert pebbles.
- **Red rock cliffs (`camp.red-rock-cliffs`, 6 canyon/cliff rock masses):**
  - Left of straight canyon: `[-16.25, 13.8, 16.0]`, size `[30.0, 30.0, 12.0]`, `turn_y_deg: 0`.
  - Right of straight canyon: `[7.575, 13.8, 16.0]`, size `[12.65, 30.0, 12.0]`, `turn_y_deg: 0`.
  - Left of bent canyon (mouth face): `[-12.051, 13.7, 34.864]`, size `[32.0, 29.8, 8.75]`, `turn_y_deg: 35`.
  - Right of bent canyon (mouth face): `[16.539, 13.7, 15.546]`, size `[32.0, 29.8, 7.6]`, `turn_y_deg: 35`.
  - Fill behind outside of bend 1: `[-16.345, 13.6, 27.0]`, size `[29.81, 29.6, 10.0]`, `turn_y_deg: 0`.
  - Fill behind outside of bend 2: `[-24.125, 13.6, 36.25]`, size `[14.25, 29.6, 8.5]`, `turn_y_deg: 0`.
  - Stratified red-gold sandstone ledges, vertical fissures, talus skirts at the cliff feet, framing the `2.5 m` wide dark canyon gap at `[4.589, 6.3, 28.553]`.
- **Canvas ridge tent (`camp.canvas-ridge-tent`, 1):** Centre `[17.497, 0.0, 52.397]`, size `[3.5, 2.4, 3.0]`, `turn_y_deg: 10`. Weathered cream canvas A-frame roof over short sidewalls, front flap tied back to reveal shadowed interior, wooden ridge & upright poles, 6 taut rope guy-lines anchored to wooden stakes in the sand.
  - **Shovel (`camp.shovel`, 1):** `1.0 m` long wood-handled steel-bladed expedition shovel leaning against the tent front wall.
  - **Small barrel or box in tent mouth (`camp.small-barrel-or-box-in-the-tent-mouth`, 1):** `0.4 m` tall banded wooden supply cask tucked inside the dark tent entrance.
- **Open crate lined with straw (`camp.open-crate-lined-with-straw`, 1):** Centre `[22.225, -1.05, 54.381]`, size `[1.1, 0.3, 0.6]`, `turn_y_deg: 62.2`. Weathered wood slats with corner cleats and golden straw bedding holding the three expedition tools at rest:
  - Unlit 1930s expedition torch (`0.6 m`, caged canvas head in iron bands, brass collar, dark wood shaft).
  - Hex gooseneck pry bar (`0.6 m`, hooked claw, cord-wrapped grip, leather loop).
  - Bronze sun disc (`camp.the-rayed-sun-shape-on-smaller-things`, `0.36 m` diameter, patinated green-bronze with 12 raised rays, domed gold boss, and coloured inlay studs).
- **Folding trestle map table (`camp.folding-trestle-map-table`, 1):** Centre `[24.008, -0.825, 52.523]`, size `[1.5, 0.75, 0.7]`, `turn_y_deg: 8.2`. Planked wooden top (`y = -0.45 m`) on crossed X-legs and horizontal stretchers.
  - **Map laid flat (`camp.map-laid-flat-on-the-table`, 1):** `0.9 × 0.5 m` weathered parchment survey map with sepia contour markings.
  - **Rolled maps (`camp.rolled-maps`, 2):** `0.6 m` parchment scrolls at the table edges.
  - **Stones holding the map down (`camp.stones-holding-the-map-down`, 2):** `0.12 m` smooth grey river/desert stones pinning map corners.
  - **Field journal (1):** Open leather-bound expedition notebook with aged pages beside the map.
- **Oil lamp on the table (`camp.oil-lamp-on-the-table`, 1):** Centre `[24.36, -0.325, 52.154]`, size `[0.12, 0.25, 0.12]`, fire point `[24.36, -0.2, 52.154]`. Brass reservoir and collar, clear glass chimney, animated warm flame, burning on arrival (`SP14`).
- **Closed camp crates (`camp.closed-camp-crates`, 5 crates in 3 layout groups):**
  - Stack of 3 right of tent: `[20.021, -0.75, 51.375]`, group size `[1.6, 0.9, 0.5]`, `turn_y_deg: 35` (2 base crates + 1 upper crate, each `0.8 × 0.45 × 0.5 m`).
  - 1 left of tent: `[19.042, -0.975, 53.892]`, size `[0.8, 0.45, 0.5]`, `turn_y_deg: 35`.
  - 1 at right edge: `[24.804, -0.975, 52.38]`, size `[0.8, 0.45, 0.5]`, `turn_y_deg: 35`.
- **Metal cans (`camp.metal-cans`, 2):** Centre `[20.984, -1.025, 51.558]`, group size `[0.6, 0.35, 0.3]`, `turn_y_deg: 35`. Two dull grey galvanized metal fuel/water cans (`0.35 m` tall) with spouts and top carry handles.
- **Blowing desert haze & low sand wisps:** Deterministic drifting warm sunlit dust sheets and suspended sand motes moving right-to-left across the camp and canyon approach (`update(t)`).

## 4. Visible neighbors (`world/layout.json`)

- **`front` (Area 2, beyond canyon gap `[4.589, 6.3, 28.553]`):** The slot canyon runs `8 m` in from the mouth before bending `35°` onto the straight `12 m` leg. The tomb front is cut off `2.58 m` inside the mouth and cannot be seen from the camp (`kit/02-SUBJECT.md`, Points the pictures do not settle).
- **`escape` (Area 9, night view `S13b`):** Reuses the camp sand, cliffs, tent, crates, table, and lit oil lamp from `6 m` inside the canyon mouth at night.

## 5. Materials and palette (`kit/04-LOOK.md`, `config/look.json`)

- **Desert sand (`sandGround`):** Pale warm orange-ochre sand (`#D4AE78`–`#C9A675`), wind-ripple normal/bump detail (`rippleScaleM: 0.14`), subtle pebble scatter, matte roughness `0.88–0.95`, metalness `0.0`.
- **Red layered sandstone (`cliffRock`):** Deep iron-oxide red-gold stratified sandstone (`#9B4B2E`–`#5D2A1B`), horizontal sedimentary bedding bump, dust-caught ledges, roughness `0.90–0.96`, metalness `0.02`.
- **Weathered cream canvas (`tentCanvas`):** Sun-bleached warm cream canvas (`#DED0B4`–`#C4B293`), fine woven linen texture, sand-stained lower hem, roughness `0.86`, metalness `0.0`, double-sided for tied-back flaps.
- **Weathered wood (`crateWood`, `tableWood`):** Sun-dried grey-brown timber planks (`#6D5944`–`#524231`), wood-grain & slat seam bump, roughness `0.82–0.88`.
- **Golden straw (`strawBed`):** Dry pale gold straw (`#D6AE55`), fibrous high-frequency bump, roughness `0.94`.
- **Parchment & journal (`parchmentMap`, `journalLeather`):** Warm aged paper (`#E5D4AC`) with sepia map lines; worn dark brown leather binding (`#4A2E1B`, roughness `0.72`).
- **Metal hardware (`metalCan`, `brassLamp`, `bronzeDisc`, `ironTool`):** Galvanized dull steel (`#7C8084`, metalness `0.72`, roughness `0.48`), aged brass (`#C99A44`, metalness `0.86`, roughness `0.30`), patinated green-bronze (`#4A6B57`, metalness `0.68`, roughness `0.42`) with polished gold boss (`#F2C14E`, metalness `0.92`, roughness `0.24`), and forged dark iron (`#333230`, metalness `0.80`, roughness `0.56`).
- **Lamp glass & flame (`lampGlass`, `flameCore`, `flameOuter`):** Translucent blown glass chimney (`opacity: 0.34`, low roughness `0.12`) enclosing an animated `#FFF4D6` / `#FF9F45` flame volume.
- **Sunlit desert haze (`desertDustHaze`, `dustMotes`):** Warm sunset-tinted additive/translucent blowing sand wisps (`#F2D6A2`) — never a flat uniform screen veil (`config/look.json`, `recipes.hangingDust.noEvenHaze: true`).

## 6. Lighting (`config/look.json`, `kit/04-LOOK.md`, 3. The light)

- **Light groups:**
  - `sun`: Direct low sunset directional light (`#ff9b42`, strength `4.2`, elevation `11.5°`, azimuth `248.0°`), raking across dunes, tent folds, and sandstone cliffs with long hard shadows.
  - `sky`: Open-sky soft hemisphere/ambient light (`#2a3f66`, strength `0.18`), kept very low so canyon walls and shadowed sand stay deep.
  - `fires.campLamp`: Fixed point light at `[24.36, -0.2, 52.154]` (`#ff9f45`, strength `0.85`, range `4.2 m`, decay `2.0`, `burnsOnArrival: true`), with deterministic flicker (`primaryHz: 6.2`, `secondaryHz: 11.7`, `amplitude: 0.14`).
- **Exposure & fog:** `exposure.byArea.camp = 0.95`; `fog.byArea.camp = { color: "#261a14", density: 0.004, startDistanceM: 18.0 }`.

## 7. Judged views and budgets (`config/showcase.json`, `world/layout.json`)

| View id | Camera position | Look at | Vertical FOV | Beside target | State |
| --- | --- | --- | --- | --- | --- |
| `camp.test` | `[24.5, 0.15, 56.118]` | `[18.864, -1.329, 47.99]` | `50.0°` | `S01` | Sunset key, oil lamp lit on table, three tools resting in open crate |

- **Budgets (`config/showcase.json`, `budgets`):**
  - `rough` tier: `≤ 200,000` triangles, `≤ 100` draw calls, `≤ 256 MB` textures.
  - `preview` / `film` tiers: higher mesh subdivisions and texture resolution while preserving identical world positions, bounds, and silhouettes (`tiers.note`: a tier changes how a thing is drawn, never what it is, where it is, or what it does).

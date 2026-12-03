# Unit Sheet · `front` (The canyon and the tomb front)

> Phase 4 environment unit (Area 2, Tomb Entrance / Front). Every dimension, part, material, light source, and view below is compiled from the kit and `world/` data. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`).

## 1. Identity, keys, and settled points

- **Unit id:** `front` — The canyon and the tomb front, Area `2`, `lookSample: false` (`config/showcase.json`, `units.front`).
- **Role:** Exterior arrival and reveal at the end of the narrow slot canyon: dark water-worn red canyon walls opening onto a sunlit sand-filled court, monumental carved bare-sandstone tomb facade recessed into the red layered cliff, star frieze and winged solar lintel relief, weathered flanking obelisk pilasters, two seated stone guardian figures with rayed sun headdresses, massive stone entry door slab with recessed bronze sun-disc seal socket, wind-blown sand drifts over threshold steps, and 8 loose canyon-mouth rocks (`kit/02-SUBJECT.md`, The route; `world/inventory.json`, Area 2).
- **Approved keys:** `S02` (`Desert Tomb Expedition - SR2 02 Tomb Front - 2720x1530.png`); escape reference `S13` (`Desert Tomb Expedition - SR4 13a Front Falls Take 2 - 2752x1536.png`); `keysPending`: none (`config/showcase.json`, `units.front`, `keys`).
- **Settled points:**
  - `SP3`: The bronze sun disc is sized to be carried in two hands (`0.3–0.4 m` across), and the door socket's inner seat is made to fit it (`kit/02-SUBJECT.md`, Things the walker holds or picks up).
  - `SP4`: Dimensions come from `world/layout.json` Area 2: canyon `20 m` long (`8 m` bent leg at `35°` from the mouth, then `12 m` straight leg onto the court) and `2.5 m` wide with walls over `15 m` (`30 m` full cliff height); court `10 m` long and `7 m` wide; tomb front cannot be seen from the camp or canyon mouth (cut off `2.58 m` inside the mouth) (`kit/02-SUBJECT.md`, The route).
  - `SP10`: The door seal starts under sand and is brushed clear by the walker before fitting and turning the bronze sun disc (`kit/02-SUBJECT.md`, Mechanisms).
  - `SP15`: The bronze sun disc stays embedded in the door slab socket and travels straight down `3.2 m` into the floor with the slab (`kit/02-SUBJECT.md`, Things the walker holds or picks up).

## 2. Dimensions and coordinates (`world/layout.json`, Area `2`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into tomb, `+x` walker's right facing in. Origin `[0, 0, 0]` is the centre of the tomb doorway threshold on the floor where Area 2 meets Area 3 (`world/layout.json`, top level).
- **Area bounds:** `min: [-3.5, -1.2, 0.0]`, `max: [5.7, 13.8, 29.6]` (`world/layout.json`, Area 2 `bounds`).
- **Court & canyon ground:** Level court and straight-canyon floor at `y = -1.2 m` (`1.2 m` below threshold). Court `7.0 m` wide (`x ∈ [-3.5, 3.5]`) by `10.0 m` long (`z ∈ [0, 10]`); straight canyon leg `2.5 m` wide from `z = 10` to `z = 22`; bent canyon leg `2.5 m` wide turned `35°` about `+y` from `z = 22` to the canyon mouth at `[4.589, -1.2, 28.553]`.
- **Openings / doors:**
  - Canyon mouth onto open sand (to Area `1` `camp`): centre `[4.589, 6.3, 28.553]`, width `2.5 m`, height `15.0 m` (`world/layout.json`, Area 2 `doors[0]`).
  - Canyon mouth onto court: centre `[0.0, 6.3, 10.0]`, width `2.5 m`, height `15.0 m` (`world/layout.json`, Area 2 `doors[1]`).
  - Tomb doorway behind door slab (to Area `3` `ramp`): centre `[0.0, 1.6, 0.0]`, width `1.2 m`, height `3.2 m` (`world/layout.json`, Area 2 `doors[2]`).
- **Mechanism travel:** Door slab starts shut at centre `[0.0, 1.6, 0.15]` (top `y = 3.2 m`, bottom at threshold `y = 0.0 m`) and grinds `3.2 m` straight down into the floor to `y = -1.6 m` when the sun disc is turned (`world/layout.json`, Area 2 `solids[14]`).

## 3. Parts in `front` (`world/layout.json`, Area `2`; `world/inventory.json`, Area `2`; `parts/PARTS.json`)

All 24 layout solids in Area `2` plus hero architectural details:

- **Canyon & court ground (2):**
  - Straight canyon & court floor: centre `[0.0, -1.35, 11.0]`, size `[7.0, 0.3, 22.0]`, top at `y = -1.2 m`.
  - Bent canyon leg floor: centre `[2.065, -1.35, 24.949]`, size `[2.5, 0.3, 9.6]`, `turn_y_deg: 35`, top at `y = -1.2 m`.
- **Court rock walls & slot canyon tie-ins (2 court walls + canyon walls + 3 cliff recess frames):**
  - Court wall of rock, left: centre `[-8.375, 13.8, 5.0]`, size `[9.75, 30.0, 10.0]`.
  - Court wall of rock, right: centre `[8.375, 13.8, 5.0]`, size `[9.75, 30.0, 10.0]`.
  - Slot canyon inner walls (straight leg `z ∈ [10, 22]` and bent leg `turn_y_deg: 35` out to `z = 29.6`, channel width `2.5 m`, `15–30 m` high, sculpted water-worn dark red-brown rock).
  - Cliff left of recess: centre `[-2.85, 13.8, 0.55]`, size `[1.3, 30.0, 1.1]`.
  - Cliff right of recess: centre `[2.85, 13.8, 0.55]`, size `[1.3, 30.0, 1.1]`.
  - Cliff over recess: centre `[0.0, 16.25, 0.55]`, size `[4.4, 25.1, 1.1]`.
- **Wind-blown sand drifts & threshold steps (2 layout drifts + stone steps):**
  - Main sand drift up to the door: centre `[0.0, -0.797, 3.837]`, size `[7.0, 0.4, 6.51]`, `tilt_x_deg: 10.62`, rising from court floor `y = -1.2 m` at `z ≈ 7.0` up to threshold `y = 0.0 m`.
  - High right-side sand drift: centre `[2.125, -0.45, 1.75]`, size `[2.75, 1.5, 2.9]`, burying the right seated figure to the lap.
  - Weathered sandstone entry steps partially emerging beneath the wind-blown sand drift at the doorway approach (`z ∈ [0.35, 2.8]`).
- **Monumental carved tomb front pylon facade (3 layout walls + carved reliefs + flanking obelisk pilasters):**
  - Carved face left of door: centre `[-1.4, 1.25, 0.15]`, size `[1.6, 4.9, 0.3]`.
  - Carved face right of door: centre `[1.4, 1.25, 0.15]`, size `[1.6, 4.9, 0.3]`.
  - Lintel & star frieze over door: centre `[0.0, 3.45, 0.15]`, size `[1.2, 0.5, 0.3]` plus full-width `4.2 m × 0.35 m` carved star frieze band (11 five-point stars in recessed panels) at `y = 3.52 m`, `z = 0.31 m`, and winged solar lintel relief carved directly above the `1.2 m` doorway opening (`y = 3.25 m`).
  - Weathered flanking sandstone obelisk pilasters / engaged columns at the outer jambs of the carved pylon recess (`x = ±2.12, z = 0.42`), battered pylon cornice moulding, and recessed stepped doorway jambs.
- **Seated stone guardian figures (2):**
  - Left figure: centre `[-1.4, 0.6, 1.05]`, size `[1.7, 3.6, 1.5]` — seated on carved stone throne block, bare muscular torso, forearms resting on lap/knees, helmeted head crowned with a dramatic rayed sun headdress (17 radiating sandstone spikes).
  - Right figure: centre `[1.4, 0.6, 1.05]`, size `[1.7, 3.6, 1.5]` — mirrored/distinctly weathered guardian figure with rayed sun headdress, lower legs and throne buried to the lap by the high sand drift.
- **Massive stone entry slab door & bronze sun-disc seal socket (2, synced mechanism handles):**
  - `entrySlab`: centre `[0.0, 1.6, 0.15]`, size `[1.2, 3.2, 0.3]`, `moves: true`. Recessed carved sandstone slab with vertical fluted relief borders and bevelled stone panel frame; translates downward by `3.2 m` along `-y` on mechanism sync.
  - `sealSocket`: world rest centre `[0.0, 0.9, 0.32]`, diameter `0.9 m`, depth `0.04–0.08 m` (parented to `entrySlab` at local `[0.0, -0.7, 0.17]` so it descends seamlessly with the door slab). Carved sandstone ring of 16 short radiating rays surrounding a recessed aged green-bronze circular seat (`0.38 m` inner diameter for SP3 sun disc fit) with engraved solar ring grooves.
- **Loose rocks at the canyon mouth (8):**
  - Exact `world/layout.json` positions and sizes (`0.3 m` to `1.2 m` across) at `z ∈ [7.4, 11.6]`, sculpted as fractured dark red-brown sandstone boulders half-embedded in rippled sand.
- **Falling sand wisps & wind-blown dust motes (animated in `update(t)`):**
  - Deterministic streaming wisps descending from the cliff lip above the star frieze (`y = 4.5 → 0.2`) and drifting low across the sunlit court sand (`kit/02-SUBJECT.md`, Air and surface effects).

## 4. Visible neighbors

- **`camp` (Area 1, beyond canyon mouth at `[4.589, -1.2, 28.553]`):** Not visible from the court or `front.test` camera due to the `35°` canyon bend (`2.58 m` sightline cut-off).
- **`ramp` (Area 3, directly behind the tomb doorway at `z = 0.0`):** Hidden while `entrySlab` is shut; revealed as `entrySlab` descends `3.2 m` into the threshold floor.

## 5. Materials and palette (`config/look.json`; `kit/04-LOOK.md`, 2.10)

- **Carved bare sandstone (pylon facade, star frieze, winged solar lintel, obelisk pilasters, seated figures, door slab):** Warm buff-ochre weathered sandstone (`#B88454`–`#D19D6A`), matte granular roughness (`0.84–0.92`), zero paint, fine chisel pitting, horizontal bedding strata, and pale sand dust in recessed crevices and upward ledges (`world/inventory.json`, Area 2 `fixed`).
- **Red layered sandstone cliff (recess frame, upper cliff face, court walls):** Deep red-terracotta stratified desert rock (`#8C4830`–`#B56241`), horizontal sedimentary bands, vertical fracture seams, matte roughness (`0.88–0.95`).
- **Dark water-worn slot canyon rock (inner canyon walls, loose boulders):** Deep shadowed red-brown rock (`#3A1F18`–`#542E23`), smooth fluted water-carved bands, roughness (`0.76–0.88`) so low grazing sunlight catches edge rims while the canyon walls stay nearly black (`kit/04-LOOK.md`, 2.10, 3).
- **Rippled desert sand (canyon floor, court, tilted drift, high right drift):** Pale warm orange-gold sand (`#D49F6A`–`#C9925D`), directional wind-ripple bump map (`0.14 m` ripple wavelength per `config/look.json` `dust.sandDrifts`), matte roughness (`0.88–0.94`).
- **Aged green-bronze seal socket seat:** Patinated verdigris bronze (`#4E6655` with warm bronze highlights `#8C6F3E`), metalness `0.78`, roughness `0.38–0.46`, catching raking sunlight inside the carved sandstone ray ring (`SP3`).

## 6. Lighting (`config/look.json`; `kit/04-LOOK.md`, 3. The light)

- **Light groups:** `sun` (low orange sunset sun, `#FF9B42`, `3100 K`, elevation `11.5°`, azimuth `248°`, strength `4.2`, raking diagonally across the carved facade and casting a hard diagonal shadow edge across the sand drift) and `sky` (very low cool twilight fill `#2A3F66`, strength `0.18`, keeping canyon walls and near sand nearly black).
- **Area exposure:** `0.92` (`config/look.json`, `exposure.byArea.front`).
- **Fog:** `#211612`, density `0.005`, start distance `14.0 m` (`config/look.json`, `fog.byArea.front`).
- **Fixed fires:** None (`world/layout.json`, Area 2 `fires: []`).

## 7. Judged views (`config/showcase.json`, `views`; `world/layout.json`, Area `2` `cameras`)

| View id | Camera position | Look at | Vertical FOV | Beside | State |
| --- | --- | --- | --- | --- | --- |
| `front.test` | `[0.043, 0.45, 16.882]` | `[-0.136, 0.585, 6.885]` | `32.71°` | `S02` | Sunset raking light; door slab shut; sand drift intact; sand wisps falling off cliff top |

## 8. Budgets (`config/showcase.json`, `budgets.rough`)

- **Triangles:** `≤ 200,000` (target `~12,000–35,000` at `rough` tier so the full route stays well under Quest 3 budget).
- **Draw calls:** `≤ 100` (target `≤ 20` merged/instanced meshes for Area 2).
- **Texture memory:** `≤ 256 MB` (target `< 4 MB` at `rough` tier, `< 16 MB` at `film` tier via procedural RGBA `DataTexture` / `CanvasTexture` PBR sets).
- **Stand-ins:** `0` — every mesh carries `userData.isStandIn = false`, `userData.standin = false`, `userData.unit = 'front'`, `userData.areaId = '2'`.

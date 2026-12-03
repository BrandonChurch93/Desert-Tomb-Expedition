# Unit Sheet · `pillars` (The hall of pillars)

> Phase 4 interior unit (Area `4`). Every dimension, part, material, light source, budget, and view below is compiled from the kit, `world/layout.json`, `world/inventory.json`, `config/look.json`, and `config/showcase.json`. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`).

## 1. Identity, keys, and settled points

- **Unit id:** `pillars` — The hall of pillars, Area `4`, `lookSample: false` (`config/showcase.json`, `units.pillars`).
- **Role:** Monumental subterranean colonnaded hall entered at the foot of the entry ramp (`ramp`, Area `3`). Features eight towering painted and gilded columns with flared papyrus capitals on round sandstone plinths, carved transverse ceiling beams, a ragged hole in the roof admitting a hard shaft of daylight, twin burning oil troughs running along both sides of the central aisle (with a walkway gap on the right wall leading to the side `treasury`, Area `4a`), four swivelling bronze mirrors on turned stands that steer the light beam onto the gold sun seal of the twin-leaf far door leading to Area `5` (`bridge`), wall sconces and ceremonial braziers, hieroglyphic sandstone wall reliefs with soot darkening above the flames, drifted sand, floor grit/rubble, cobwebs, and hanging dust motes (`world/inventory.json`, Area `4`; `kit/04-LOOK.md`).
- **Approved keys:** `S04` (`Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`); `pending`: none (`config/showcase.json`, `units.pillars`).
- **Settled points:**
  - `SP4`: Dimensions come from `world/layout.json` (`25.0 m` long along `-z`, `10.0 m` wide along `x`, `9.0 m` high along `y`, floor level `y = -3.5 m`).
  - `SP5` / `SP14` / `SP17`: In gameplay every interior fire starts unlit; before the walker lights the oil troughs, the only light in the Hall of Pillars is the hard shaft of sunlight from the roof hole (`openings` group on the way in; `night` moonlight shaft during escape). There is no fill light group.
  - **Four bronze mirrors:** `world/layout.json` places all four bronze mirrors from `S04` inside the clear aisle, each `1.6 m` high with a `0.6 × 0.9 m` oval mirror on a patinated green-bronze stand.
  - **Far door & sun seal:** Frame `4.0 × 6.0 m` (`2.8 × 4.9 m` opening) with twin sliding sandstone leaves (`1.4 m` each) carrying a split `1.0 m` rayed gold sun seal centred `1.85 m` above the floor (`y = -1.65 m`).

## 2. Dimensions and coordinates (`world/layout.json`, Area `4`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into tomb, `+x` walker's right facing in (`world/layout.json`, top level).
- **Area bounds:** `min: [-5.0, -3.5, -53.0]`, `max: [5.0, 5.5, -28.0]` (`world/layout.json`, Area `4` `bounds`).
- **Overall hall size:** Width `10.0 m` (`x ∈ [-5.0, 5.0]`), height `9.0 m` (`y ∈ [-3.5, 5.5]`), length `25.0 m` (`z ∈ [-53.0, -28.0]`), floor level `y = -3.5 m`, ceiling underside `y = 5.5 m`.
- **Openings / doors:**
  - Ramp entry (from Area `3` `ramp`, north/`+z` wall): centre `[0.0, -1.4, -28.0]`, width `4.5 m` (`x ∈ [-2.25, 2.25]`), height `4.2 m` (`y ∈ [-3.5, 0.7]`).
  - Treasury door (to Area `4a` `treasury`, right/`+x` wall between right columns 2 and 3): centre `[5.3, -2.5, -39.75]`, width `1.2 m` (`z ∈ [-40.35, -39.15]`), height `2.0 m` (`y ∈ [-3.5, -1.5]`), thickness `0.6 m` (`x ∈ [5.0, 5.6]`).
  - Far door of the hall (to Area `5` `bridge`, south/`-z` wall): centre `[0.0, -1.05, -53.0]`, width `2.8 m` (`x ∈ [-1.4, 1.4]`), height `4.9 m` (`y ∈ [-3.5, 1.4]`), wall thickness `1.0 m` (`z ∈ [-54.0, -53.0]`).
  - Roof hole (`void`): centre `[0.0, 5.65, -40.0]`, size `[1.5, 0.4, 1.5]` (`x ∈ [-0.75, 0.75]`, `z ∈ [-40.75, -39.25]`).

## 3. Parts in `pillars` (`world/layout.json`, Area `4`; `world/inventory.json`, Area `4`)

- **Hall floor (`1`):** centre `[0.0, -3.65, -40.5]`, size `[10.0, 0.3, 25.0]`, top at `y = -3.5 m`. Pale sandstone flagstones (`~1.5 × 1.0 m`) with sand-filled joints, grit, and small stones.
- **Hall ceiling with roof hole & carved beams (`1` ceiling + transverse/longitudinal architraves):** underside at `y = 5.5 m` (`z ∈ [-53.0, -28.0]`, `x ∈ [-5.0, 5.0]`) built around the `1.5 × 1.5 m` ragged roof opening at `[0.0, 5.5, -40.0]`, with carved sandstone ceiling beams spanning across column pairs (`z = -31.5, -37.0, -42.5, -48.0`) and longitudinal architraves at `x = ±3.9`.
- **Sandstone relief walls (left, right with treasury opening, far with bridge opening, near entry surround):**
  - Left wall (`x = -5.25`, inner face `-5.0`), height `9.0 m`, length `25.0 m`.
  - Right wall (`x = 5.3`, inner face `5.0`), split around the `1.2 × 2.0 m` Treasury doorway at `z = -39.75`, with carved jambs and lintel.
  - Far wall (`z = -53.5`, inner face `-53.0`), split around the `2.8 × 4.9 m` Bridge opening, plus projecting carved frame (`4.0 × 6.0 m`, jambs `0.6 m`, lintel `1.1 m` with cornice).
  - Near entry surround (`z = -28.0`) framing the `4.5 × 4.2 m` ramp entrance.
  - Walls feature carved ashlar courses, recessed hieroglyphic relief panels, and vertical soot darkening above the oil troughs.
- **Eight monumental gilded & painted columns on round plinths (`8`):**
  - Left row `x = -3.9`, right row `x = +3.9`; bay positions `z = -31.5, -37.0, -42.5, -48.0`.
  - Round sandstone plinth blocks: diameter `2.2 m`, height `0.5 m` (`y ∈ [-3.5, -3.0]`).
  - Column shafts: diameter `1.8 m`, height `8.5 m` (`y ∈ [-3.0, 5.5]`), subtly fluted/banded with cracked hammered gold leaf, red/blue/green chevron lotus leaves at the base, gold scale register, lapis blue bands with gold stars, polychrome collar, flared papyrus capital, and square abacus.
- **Oil troughs (`3` stone runs + animated fire):**
  - Left trough: centre `[-2.55, -3.15, -40.5]`, size `[0.6, 0.7, 23.0]` (`z ∈ [-52.0, -29.0]`).
  - Right trough near: centre `[2.55, -3.15, -34.025]`, size `[0.6, 0.7, 10.05]` (`z ∈ [-39.05, -29.0]`).
  - Right trough far: centre `[2.55, -3.15, -46.225]`, size `[0.6, 0.7, 11.55]` (`z ∈ [-52.0, -40.45]`).
  - Carved sandstone walls with recessed oil bed and deterministic animated dual-layer fire tongues.
- **Wall sconces & ceremonial braziers:**
  - 4 forged iron/bronze wall sconces mounted on the outer sandstone walls between columns (`x = ±4.85, y = -0.8, z = -34.25, -45.25`) plus 2 bronze tripod braziers flanking the far door (`[±2.15, -3.5, -51.6]`).
- **Twin sliding far door leaves & gold sun seal:**
  - Left leaf `[-0.7, -1.05, -53.125]` and right leaf `[0.7, -1.05, -53.125]`, each `[1.4, 4.9, 0.25]`, sliding `1.4 m` sideways into the far wall pockets.
  - Split `1.0 m` diameter rayed gold sun seal centred at `[0.0, -1.65, -52.98]`, moving with the leaves and brightening when struck by the mirror beam.
- **Four bronze mirrors on stands (`4`):**
  - Near right `[2.0, -2.7, -32.337]`, left `[-1.867, -2.7, -37.996]`, far right `[2.0, -2.7, -38.382]`, small far `[2.0, -2.7, -44.993]`.
  - Stepped round green-bronze foot, fluted stem, forked yoke, oval bronze bezel (`0.6 × 0.9 m`), and polished reflective bronze face; each mirror head rotates deterministically via `setMirrorAngle(index, yawRad)`.
- **Sun shaft, mirror light beams, debris/sand drifts, cobwebs & dust motes:**
  - Hard volumetric sun shaft from roof hole `[0.0, 5.5, -40.0]` to near-right mirror `[2.0, -2.35, -32.337]`, plus pale-gold mirror-to-mirror beams converging onto the door sun seal.
  - Drifted pale sand banks along plinths and trough edges, scattered rubble stones (`InstancedMesh`), translucent gossamer cobwebs at column bases and trough ends, and floating dust motes (`InstancedMesh`) in the sun shaft and firelight pools.

## 4. Visible neighbors

- **`ramp` (Area `3`, north/`+z` through `[0.0, -1.4, -28.0]`):** `4.5 × 4.2 m` opening at the foot of the entry ramp.
- **`treasury` (Area `4a`, east/`+x` through `[5.3, -2.5, -39.75]`):** `1.2 × 2.0 m` doorway opening between right columns 2 and 3.
- **`bridge` (Area `5`, south/`-z` through `[0.0, -1.05, -53.0]`):** `2.8 × 4.9 m` sealed doorway behind the twin sliding leaves.

## 5. Materials and palette (`config/look.json`, `kit/04-LOOK.md`)

- **Sandstone flagstones & blocks (`carvedStone`):** Warm buff sandstone (`#8f7b5e`–`#a89272`), matte rough (`roughness 0.86`, `metalness 0.03`), recessed joints with drifted pale sand (`#c9a675`).
- **Hieroglyph relief & soot walls:** Carved warm-dark sandstone (`#5f4f3c`) with carved relief registers and vertical soot streaks (`#1a1614`) above the oil troughs.
- **Gilded & painted column atlas (`gold` + `paintedStone`):** Hammered cracked rich yellow gold leaf (`#f2c14e`, `metalness 0.86`, `roughness 0.28`), deep lapis blue star bands (`#13294b`), carnelian red (`#7d241b`) and malachite green (`#1e4d3b`) chevron leaves and capital ribs.
- **Patinated & polished bronze:** Green-patinated bronze stands/frames (`#4e6352`, `metalness 0.72`, `roughness 0.42`) and highly polished mirror faces (`#d8b46c`, `metalness 0.94`, `roughness 0.14`).
- **Hammered sun seal gold:** Rich polished gold (`#f4c450`, `metalness 0.95`, `roughness 0.20`), warm specular response without self-glow except when struck by the beam.
- **Fire, sun shaft, cobwebs, dust motes:** Additive/translucent dual-layer flame tongues (`#fff4d6` core, `#ff8c2e` outer), soft warm-white daylight shaft (`#ffe8c8`), pale-gold mirror beam (`#f8df9c`), translucent dusty silk cobwebs (`#cdc4b4`).

## 6. Lighting and fire sources (`config/look.json`, `kit/04-LOOK.md`)

- **Exposure:** `1.02` (`config/look.json`, `exposure.byArea.pillars`).
- **Light groups:**
  - `openings`: Overhead daylight shaft light descending from the roof hole (`#ffe8c8`, `4600 K`, intensity `3.4` on way in; switches to cool moonlight `#9eb8de`, intensity `0.42` if toggled to escape mode).
  - `fires`: 4 warm flickering oil-trough `PointLight` sources along the left and right troughs (`#ff9130`, `2250 K`, range `16.0 m`, decay `2.0`, base intensity `4.6`, deterministic `smoothNoise` flicker at `6.2 Hz` / `11.7 Hz`, amplitude `0.14`). Controllable via `setTroughsLit(lit)` so SP5 dark-start (sun shaft only) and lit `S04` states are both supported without fill lights.

## 7. Judged views & budgets (`config/showcase.json`, `world/layout.json`)

| View id | Camera position | Look at | Vertical FOV | Beside target | State |
| --- | --- | --- | --- | --- | --- |
| `pillars.test` | `[-0.003, -2.114, -27.067]` | `[0.016, -1.109, -37.017]` | `53.27°` | `S04` | Oil troughs lit, sun shaft from roof hole onto near-right mirror, beam crossing to glowing far-door sun seal |

- **Project rough budgets (`config/showcase.json`, `budgets.rough`):** `<= 200,000` triangles, `<= 100` draw calls, `<= 256 MB` textures.
- **Unit `pillars` targets:** `<= 35,000` triangles, `<= 35` draw calls, `<= 32 MB` textures (deterministic across `rough`, `preview`, and `film` tiers).

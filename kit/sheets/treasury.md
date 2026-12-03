# Unit Sheet · `treasury` (The side room / treasury)

> Phase 4 interior unit (Area `4a`). Every dimension, part, material, light source, budget, and view below is compiled from the kit, `world/layout.json`, `world/inventory.json`, `parts/PARTS.json`, `config/look.json`, and `config/showcase.json`. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`).

## 1. Identity, keys, and settled points

- **Unit id:** `treasury` — The side room (treasury), Area `4a`, `lookSample: false` (`config/showcase.json`, `units.treasury`).
- **Role:** Optional low carved-limestone side chamber opening off the right wall of the Hall of Pillars (`pillars`, Area `4`, between columns right 2 and right 3). Holds bronze-banded treasure chests, heaped gold vessels/goblets/offerings, cracked clay amphorae, a carved limestone pedestal with a bronze sun disc and offering vessels, a toppled rayed-crown gold statue, a spoked wheel, a carved-and-painted relief wall, heavy cobwebs, dusty corners, a warm flickering wall sconce / iron torch holder, and small scorpions and scarabs (`kit/02-SUBJECT.md`, The route; `world/inventory.json`, Area `4a`).
- **Approved keys:** `S05` (`Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png`); `pending`: none (`config/showcase.json`, `units.treasury`).
- **Settled points:**
  - `SP4`: Dimensions come from `world/layout.json` (`6.0 m` long away from the hall along `+x`, `5.0 m` wide along `z`, `2.6 m` high) (`kit/02-SUBJECT.md`, The route).
  - `SP5` / `SP14` / `SP17`: In gameplay every interior room starts dark until lit; there is no fill light group, and the warm glints in the dark back of the room are gold catching firelight, never self-lit sources (`kit/04-LOOK.md`, 3. The light; `kit/02-SUBJECT.md`, Points the pictures do not settle).
  - `SP8`: The hero top chest starts shut and is pried open (`100°` lid tip-back) to reveal the gold scorpion jewel with lapis blue inlay (not the outline's gold scarab); the north wall is carved and painted relief cleared by the walker's brush (`kit/02-SUBJECT.md`, Settled differences).
  - **Point 16 (iron wall holder):** One wrought-iron wall holder / sconce stands inside the doorway at `[6.0, -2.1, -38.6]` (`src/hands/tools.ts`, `holder_treasury_entry`).
  - **Point 17 (scarabs):** 5 real-size (`~0.045 m`), dark shining scarabs are placed near chest bases and wall cracks; they sit still until light reaches them, then scatter toward cracks and under chests, never onto the walker (`kit/02-SUBJECT.md`, Creatures).

## 2. Dimensions and coordinates (`world/layout.json`, Area `4a`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into tomb, `+x` walker's right facing in (`world/layout.json`, top level). The treasury extends along `+x` off the right wall of Area `4`.
- **Area bounds:** `min: [5.6, -3.5, -42.25]`, `max: [11.6, -0.9, -37.25]` (`world/layout.json`, Area `4a` `bounds`).
- **Overall room size:** Length `6.0 m` (`x ∈ [5.6, 11.6]`), width `5.0 m` (`z ∈ [-42.25, -37.25]`), height `2.6 m` (`y ∈ [-3.5, -0.9]`), floor level `y = -3.5 m` (`world/layout.json`, Area `4a` `floor_level`, `solids[0..4]`).
- **Openings / doors:**
  - Treasury door (to Area `4` `pillars`): centre `[5.3, -2.5, -39.75]`, width `1.2 m` (`z ∈ [-40.35, -39.15]`), height `2.0 m` (`y ∈ [-3.5, -1.5]`), thickness `0.6 m` through the Pillar Hall right wall (`x ∈ [5.0, 5.6]`) (`world/layout.json`, Area `4a` `doors[0]`, Area `4` `solids[4..6]`).
- **Walker path points (`world/layout.json`, Area `4a` `path`):**
  - Doorway threshold: `[5.3, -3.5, -39.75]`.
  - Chest interaction: `[10.0, -3.5, -40.162]` (pry open chest, take gold scorpion jewel).
  - Carved wall interaction: `[7.6, -3.5, -41.45]` (brush dust off carved wall to reveal hidden drawing).

## 3. Parts in `treasury` (`world/layout.json`, Area `4a`; `world/inventory.json`, Area `4a`; `parts/PARTS.json`)

All 15 layout solids in Area `4a` plus inventory & showcase props:

- **Treasury floor (`ramp.stone-floor-slabs`, 1):** centre `[8.6, -3.65, -39.75]`, size `[6.0, 0.3, 5.0]`, top at `y = -3.5 m`. Worn buff limestone flagstones with drifted pale sand in joints and along wall bases.
- **Rough rock ceiling (`treasury.rough-rock-ceiling-of-the-treasury`, 1):** centre `[8.6, -0.75, -39.75]`, size `[6.0, 0.3, 5.0]`, underside at `y = -0.9 m` with hewn, fractured dark rock ribs and ledges.
- **Carved relief wall — north/left on entry (`treasury.carved-wall-of-about-6-panels-stars-a-sun-disc-s`, 1):** centre `[8.6, -2.2, -42.4]`, size `[6.0, 2.6, 0.3]`. Six recessed carved limestone panels (`4.0 × 2.0 m` relief field) depicting stars, a rayed sun disc, and carved scorpions, with one `0.6 m` scorpion highlighted in deep lapis blue and gold paint (`ramp.scorpion-shapes-that-are-not-alive`, `front.bands-and-fields-of-gold-stars-on-blue`) and a brushable dust overlay.
- **Right limestone wall (south, 1):** centre `[8.6, -2.2, -37.1]`, size `[6.0, 2.6, 0.3]`. Ashlar carved limestone courses with dusty ledges.
- **Back limestone wall (east, 1):** centre `[11.75, -2.2, -39.75]`, size `[0.3, 2.6, 5.0]`. Deep recessed ashlar masonry falling into shadow.
- **Entry wall & doorway surround (west, 1):** at `x = 5.6`, framing the `1.2 × 2.0 m` doorway (`z ∈ [-40.35, -39.15]`, `y ∈ [-3.5, -1.5]`) with carved limestone jambs and lintel.
- **Bronze-banded treasure chests (`treasury.chests`, 7 total; 4 exact layout solids + 3 stack/back chests):**
  - Lower left of stack: `[9.499, -3.275, -40.188]`, size `[0.5, 0.45, 1.0]`.
  - Lower right of stack: `[9.513, -3.275, -39.183]`, size `[0.5, 0.45, 0.8]`.
  - Hero openable top chest: `[10.85, -2.825, -39.962]`, size `[0.5, 0.45, 1.0]` (`moves: true`, hinged lid tipping back `100°`, lined with torn brown cloth holding the `0.3 m` **gold scorpion jewel** with lapis blue inlay, `hands.in-the-hand-gold-scorpion-jewel`).
  - Back chest by the dark: `[11.3, -3.275, -39.662]`, size `[0.5, 0.45, 0.9]`.
  - Three supporting/rear chests completing the inventory count of 7 (under the hero chest at `[10.85, -3.275, -39.962]`, rear-left at `[10.65, -3.275, -41.35]`, and rear-right at `[10.95, -3.275, -38.65]`).
  - Construction: dry grey-brown wood planks, riveted bronze/iron bands, lock plates, corner straps, and iron side rings.
- **Carved limestone pedestal with bronze sun disc & offering vessels (1):** placed in the south-west alcove at `[7.45, -3.5, -38.15]` (clear of doorway and walker path). Stepped carved limestone plinth (`0.65 × 0.95 × 0.65 m`) supporting a rayed bronze sun disc (`camp.the-rayed-sun-shape-on-smaller-things`, `0.38 m` diameter) in a bronze cradle flanked by two ceremonial gold/bronze offering goblets.
- **Toppled gold statue with rayed crown (`treasury.small-gold-statue-with-a-rayed-crown-toppled-aga`, 1):** centre `[9.224, -2.7, -41.9]`, size `[0.5, 1.6, 0.5]`, `tilt_x_deg: -25`, leaning against the carved north wall. Dusty dull-polished gold figure with rayed sun crown.
- **Spoked wheel (`treasury.spoked-wheel`, 1):** centre `[8.832, -3.0, -41.95]`, diameter `1.0 m`, depth `0.2 m`, 8 spokes, studded bronze/gilded rim leaning against the carved wall.
- **Large cracked clay amphorae / jars (`treasury.clay-jars-and-vases`, 3):**
  - Right foreground: `[8.894, -3.05, -38.575]`, diameter `0.55 m`, height `0.9 m`.
  - Right second: `[9.394, -3.05, -38.025]`, diameter `0.55 m`, height `0.9 m`.
  - Right third: `[9.994, -3.05, -37.875]`, diameter `0.55 m`, height `0.9 m`.
  - Cracked orange-brown terracotta amphora profiles with twin handles and tied linen cloth over each mouth.
- **Gold vessels, goblets, bangles, beads, and coins on drifted sand (`treasury.gold-bowls-and-vessels`, `treasury.bangles-and-strings-of-beads`, `treasury.coins`, `front.sand-drifts-heaps-and-cones`):**
  - Heap bounds at `[7.232, -3.3, -41.35]`, size `[1.6, 0.4, 1.2]`: 5 hammered gold bowls, 4 tall-necked gold ewers, 3 gold/bronze goblets, 1 large offering jar, 6 gold bangles, 3 strings of blue/gold beads, and scattered gold coins resting on a drifted sand mound.
- **Wall sconce & iron torch holder (`ramp.iron-wall-holders-for-the-walker-s-own-torch`, 1):** mounted inside the doorway at `[5.95, -2.0, -38.6]` (`holder_treasury_entry`). Forged iron bracket, aged bronze cone & bowl, animated dual-layer flame, and warm flickering firelight.
- **Cobwebs & dust (`ramp.cobwebs`):** heavy gossamer webs spanning upper room corners, between the chests, and across the amphorae; drifted sand mounds along walls; subtle dust motes hanging in firelight.
- **Small scorpions (`treasury.small-scorpions`, 3) & Scarabs (`treasury.scarabs`, 5):** 3 matte dark-brown speckled scorpions (`~0.13 m`: two on the floor near the vessels/chests, one on a chest) and 5 glossy dark chitin scarabs (`~0.045 m`) near chest bases and wall cracks.

## 4. Visible neighbors

- **`pillars` (Area `4`, directly west through the treasury doorway at `x = 5.3, z = -39.75`, `1.2 × 2.0 m`):** bounds `[-5.0, -3.5, -53.0]` to `[5.0, 5.5, -28.0]`, floor `-3.5 m`. The doorway opens directly between right columns 2 and 3 into the Pillar Hall oil-trough gap.

## 5. Materials and palette (`config/look.json`, `kit/04-LOOK.md`)

- **Carved limestone & flagstones (`carvedStone`):** Warm grey-buff carved limestone (`#7a6852`–`#9c8769`), matte rough (`roughness 0.84–0.92`, `metalness 0.04`), recessed flagstone joints with pale drifted sand (`#c9a675`), carved relief bump map on the 6-panel north wall.
- **Rough rock ceiling:** Dark hewn limestone rock (`#383129`), high roughness (`0.94`), zero metalness.
- **Painted relief pigment (`paintedStone`):** Deep lapis blue (`#1a3b7a`) and gold leaf (`#e8b848`) highlighting the sculpted wall scorpion.
- **Aged chest wood & bronze/iron hardware:** Dry grey-brown planks (`#4f4335`, `roughness 0.88`), aged patinated bronze straps/sun disc/spoked wheel/sconce (`#755b38` with patina `#38584b`, `metalness 0.78`, `roughness 0.40`), dark forged iron locks and wall bracket (`#262422`, `metalness 0.84`, `roughness 0.56`).
- **Hammered polished gold (`gold`):** Rich warm yellow gold (`#f2c14e`), high metalness (`0.92`), low-to-medium hammered roughness (`0.22–0.32`), plus dusty gold variant (`#c9ae74`, `roughness 0.62`, `metalness 0.52`) for the toppled statue and upward-facing dusty surfaces.
- **Cracked terracotta clay & linen cloth:** Orange-brown terracotta (`#9c5634`, `roughness 0.86`, `metalness 0.02`) with off-white/tan tied cloth (`#b8a484`, `roughness 0.94`) and torn brown chest lining (`#523c28`).
- **Cobwebs:** Translucent pale dusty silk (`#cdc4b4`, `opacity 0.28`, `roughness 0.95`, double-sided, depthWrite false).
- **Small scorpions & scarabs:** Matte speckled brown chitin (`#3d2b1f`, `roughness 0.72`) for small scorpions; glossy dark chitin (`#0e0c0b`, `roughness 0.19`, `metalness 0.22`, zero emissive) for scarabs.

## 6. Lighting and fire sources (`config/look.json`, `kit/04-LOOK.md`)

- **Exposure:** `1.06` (`config/look.json`, `exposure.byArea.treasury`).
- **Light groups:** No `sun`, `sky`, `openings`, or fill light group. In gameplay (SP5), the room starts dark and is illuminated only by the walker's carried torch or when placed in the wall sconce (`fires`).
- **Warm flickering wall sconce:** Located at `[5.95, -1.72, -38.6]`, warm orange-gold `#ff8c2e` (`2250 K`), range `9.5 m`, decay `2.0`, base intensity `3.2`, deterministic `smoothNoise` flicker (`6.2 Hz` primary + `11.7 Hz` secondary, `amplitude 0.14` matching `config/look.json` `fires.flicker`). Can be toggled via `setSconceLit(lit)` so gameplay dark-start (`false`) and lit inspection (`true`) are both supported without adding fill lights.

## 7. Judged views & budgets (`config/showcase.json`, `world/layout.json`)

| View id | Camera position | Look at | Vertical FOV | Beside target | State |
| --- | --- | --- | --- | --- | --- |
| `treasury.test` | `[6.0, -2.124, -38.004]` | `[13.868, -2.733, -44.146]` | `50.0°` | `S05` | Looking across carved wall, gold heap, toppled statue, wheel, chests, and amphorae; back wall lost in black |

- **Project rough budgets (`config/showcase.json`, `budgets.rough`):** `<= 200,000` triangles, `<= 100` draw calls, `<= 256 MB` textures.
- **Unit `treasury` targets:** `<= 35,000` triangles, `<= 35` draw calls, `<= 16 MB` textures (deterministic across `rough`, `preview`, and `film` tiers).

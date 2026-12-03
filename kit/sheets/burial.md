# Unit Sheet · `burial` (The burial chamber)

> Phase 4 interior unit (Area `8`). Every dimension, part, material, light source, budget, and view below is compiled from the kit, `world/layout.json`, `world/inventory.json`, `config/look.json`, and `config/showcase.json`. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`).

## 1. Identity, keys, and settled points

- **Unit id:** `burial` — The burial chamber, Area `8`, `lookSample: false` (`config/showcase.json`, `units.burial`).
- **Role:** The climactic royal burial chamber at the far end of the Gallery of Kings (`gallery`, Area `7`). A vaulted gold-walled tomb chamber under a deep-blue star ceiling with sand vents along the upper cornice, stepped limestone dais, carved black speckled granite sarcophagus with a horizontal sliding stone lid (`setLidSlide(0..1)` — slides sideways, never falls), resting hero gold burial mask inside (`maskGroup`, detachable/hideable via `setMaskTaken(taken)`), wrapped linen body with dried garlands and bead strings, three sculpted rayed sun discs, four ceremonial canopic jars, dark-wood treasure chests, amphorae, bronze/gold vessels, ceremonial braziers/stands, dark coin/rubble heaps, hieroglyph carved stone borders, and the oil fire channel along the back wall plus two short fire troughs beside the front steps (`kit/02-SUBJECT.md`, The route; `world/inventory.json`, Area `8`).
- **Approved keys:** `S10` (`Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png`), `S11` (`Desert Tomb Expedition - SR1 11 Mask - 2720x1530.png`), `T-F` (`Desert Tomb Expedition - SR1 Anchor Mask - 2720x1530.png`); `pending`: none (`config/showcase.json`, `units.burial`).
- **Settled points:**
  - `SP4`: Dimensions come from `world/layout.json`, scaled `1.25×` about the doorway (`6.25 m` wide, `7.5 m` long, `4.2 m` ceiling height, floor level `y = -3.5 m`). The hero gold burial mask remains life-size (`~0.34 × 0.22 × 0.44 m`), not scaled (`world/layout.json`, Area `8`).
  - `SP5` / `SP14` / `SP17`: In gameplay every interior room starts dark until lit by the walker's torch; there is no fill light group. Lighting the left short fire trough ignites the entire oil channel and back wall trough so the gold chamber blazes all at once (`kit/04-LOOK.md`, 3. The light).
  - **Sliding lid rule:** The carved granite sarcophagus lid slides horizontally toward `+x` by `0.75 m` (half its `1.5 m` width, resting partly on the granite box, leaving pale scrape marks). It slides smoothly via `setLidSlide(0..1)` and never falls.
  - **Mask pickup & collapse trigger:** Lifting the gold burial mask (`setMaskTaken(true)`) detaches/hides `maskGroup` from the sarcophagus interior and initiates the escape collapse sequence (Area `9`).

## 2. Dimensions and coordinates (`world/layout.json`, Area `8`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into tomb, `+x` walker's right facing in (`world/layout.json`, top level).
- **Area bounds:** `min: [-3.125, -3.5, -112.5]`, `max: [3.125, 0.7, -105.0]` (`world/layout.json`, Area `8` `bounds`).
- **Overall room size:** Width `6.25 m` (`x ∈ [-3.125, 3.125]`), length `7.5 m` (`z ∈ [-112.5, -105.0]`), height `4.2 m` (`y ∈ [-3.5, 0.7]`), floor level `y = -3.5 m` (`world/layout.json`, Area `8` `floor_level`, `solids[0..4]`).
- **Openings / doors:**
  - Doorway from the Gallery of Kings (Area `7`): centre `[0.0, -2.2, -105.0]`, width `2.2 m` (`x ∈ [-1.1, 1.1]`), height `2.6 m` (`y ∈ [-3.5, -0.9]`), framed by dark carved stone jambs (`world/layout.json`, Area `8` `doors[0]`, `solids[17..19]`).
- **Walker path points (`world/layout.json`, Area `8` `path`):**
  - Doorway threshold: `[0.0, -3.5, -104.5]`.
  - Light left short fire trough: `[-0.25, -3.5, -105.375]`.
  - Foot of dais steps: `[0.0, -3.5, -107.375]`.
  - Foot of sarcophagus (turn key in lock): `[0.0, -3.0, -108.438]`.
  - Left side of sarcophagus (push lid aside): `[-1.312, -3.0, -110.25]`.
  - Head end of sarcophagus (lift gold burial mask): `[-1.312, -3.0, -111.125]`.

## 3. Parts in `burial` (`world/layout.json`, Area `8`; `world/inventory.json`, Area `8`)

All 22 layout solids in Area `8` plus inventory & showcase props:

- **Burial chamber floor (1):** centre `[0.0, -3.688, -108.75]`, size `[6.25, 0.375, 7.5]`, top at `y = -3.5 m`. Worn sandstone/limestone flagstones with dark grit/rubble scatter and pale drifted sand along the edges.
- **Vaulted star ceiling & cornice sand vents (1):** outer ceiling bounds `[0.0, 0.85, -108.75]`, size `[6.25, 0.3, 7.5]`, underside vaulted across `y ∈ [-0.5, 0.7]`. Deep midnight-blue painted vault studded with gold 5-point stars, ribbed sandstone/granite vault arches, and recessed stone sand vents along both upper cornices (`x ≈ ±3.05, y ≈ -0.42`).
- **Gold sheet walls (left, right, back, near-wall framing doorway):**
  - Left gold wall: centre `[-3.438, -1.4, -108.75]`, size `[0.625, 4.2, 7.5]` (inner face `x = -3.125`).
  - Right gold wall: centre `[3.438, -1.4, -108.75]`, size `[0.625, 4.2, 7.5]` (inner face `x = 3.125`).
  - Back gold wall: centre `[0.0, -1.4, -112.812]`, size `[6.25, 4.2, 0.625]` (inner face `z = -112.5`).
  - Near wall (shared with gallery end at `z = -105.0`): left wing `[-2.112, -1.4, -104.995]`, lintel `[0.0, -0.1, -104.995]`, right wing `[2.112, -1.4, -104.995]`, with dark stone doorway jambs framing the `2.2 × 2.6 m` opening.
  - Hammered large gold sheet panels with recessed seam lines, subtle dents, soot darkening above the back oil channel, and carved hieroglyph stone dado strips along the lower perimeter.
- **Three sculpted rayed sun discs (3):** centered on back wall (`[0.0, -1.7, -112.46]`), left wall (`[-3.09, -1.65, -108.6]`), and right wall (`[3.09, -1.65, -108.6]`). Domed hammered-gold boss (`~0.85 m` diameter) ringed by 24 alternating long and short radiating gold rays (`~1.6 m` outer span).
- **Blue star frieze band (1):** runs along back, left, and right wall tops at `y = -0.625 m`, height `0.25 m` (`world/layout.json`, `solids[5]`). Deep lapis-blue painted band with evenly spaced gold 5-point stars and gilded moulding trims.
- **Stepped dais (platform + lower step):**
  - Upper platform: centre `[0.0, -3.25, -109.875]`, size `[3.75, 0.5, 3.75]`, top at `y = -3.0 m`.
  - Lower step: centre `[0.0, -3.375, -107.75]`, size `[3.75, 0.25, 0.5]`, top at `y = -3.25 m`.
  - Pale weathered sandstone/limestone blocks with carved hieroglyphic riser trim and drifted sand at the corners.
- **Carved granite sarcophagus box (1):** centre `[0.0, -2.625, -110.25]`, size `[1.5, 0.75, 2.75]` (`y ∈ [-3.0, -2.25]`). Hollow carved black speckled granite vessel (4 thick walls + interior floor bed so the interior is visible when the lid slides open), carved red-and-gold/white zigzag frieze band below the upper rim, and bronze/gold keyhole lock escutcheon at the foot (`[0.0, -2.562, -108.85]`).
- **Sliding granite sarcophagus lid (`sarcophagusLid`, 1):** rest centre `[0.0, -2.125, -110.25]`, size `[1.5, 0.25, 2.75]` (`y ∈ [-2.25, -2.0]`). Heavy beveled black speckled granite slab with pale chalky scrape marks across the underside/rim. Slides linearly along `+x` up to `+0.75 m` via `setLidSlide(0..1)` (never falls).
- **Wrapped body, dried garlands & bead strings (1):** resting inside the hollow sarcophagus on the bed (`y ≈ -2.72`), wrapped in aged brown linen bandages with dried flower garlands and blue/turquoise/gold bead strands.
- **Hero gold burial mask (`maskGroup`, 1):** life-size (`~0.34 m` wide × `0.22 m` tall × `0.44 m` long), resting face-up on the wrapped body at `[0.0, -2.475, -111.188]`. Sculpted hammered-gold face with lapis-blue lined eyes and brows, raised 5-point gold star on the brow, checkered lapis-blue/obsidian/gold star headdress, twin beaded gold-and-lapis side tassels, and broad semicircular pectoral collar inlaid with turquoise, lapis blue, and carnelian red segments. Controlled via `setMaskTaken(taken)`.
- **Oil fire channel & two short fire troughs (3):**
  - Back-wall fire channel: centre `[0.0, -3.312, -112.25]`, size `[6.25, 0.375, 0.5]`.
  - Left short fire trough: centre `[-0.812, -3.312, -106.5]`, size `[0.5, 0.375, 2.0]`.
  - Right short fire trough: centre `[0.812, -3.312, -106.5]`, size `[0.5, 0.375, 2.0]`.
  - Carved pale-stone trough walls with dark blackened oil basins and animated multi-tongue orange-yellow flames.
- **Canopic jars (4):** four ceremonial alabaster/gilded-stone canopic jars with distinct sculpted animal/royal stoppers (falcon, jackal, baboon, royal head) placed symmetrically beside the dais corners (`x = ±2.05, z = -108.55` and `x = ±2.05, z = -111.35`).
- **Ceremonial braziers / tall stands & wall torch holder (5):** four tall dark-metal tripod stands/ceremonial braziers flanking the side treasure heaps (`x = ±2.25, z = -107.15` and `x = ±2.35, z = -111.0`) plus one wrought-iron wall torch holder near the left doorway jamb (`[-1.35, -2.05, -105.08]`).
- **Heaped treasure along left & right walls:**
  - 7 dark-wood treasure chests with bronze/iron corner straps and bands (`x ≈ ±2.625, z ∈ [-111.5, -105.75]`).
  - 12 bronze/gold/clay amphorae and vases + 6 offering bowls arranged along both side walls.
  - 2 dark shimmering coin/rubble heaps left and right of the dais (`[±2.406, -3.312, -110.25]`, size `[0.938, 0.375, 1.0]`).
- **Atmosphere (cobwebs, ceiling smoke haze, dust motes):** gossamer cobwebs at the lower doorway jambs and upper corners, soft layered translucent warm smoke under the star vault, and slowly drifting firelit dust motes over the sarcophagus and mask.

## 4. Visible neighbors

- **`gallery` (Area `7`, directly south along `+z` through the doorway at `z = -105.0`, `2.2 × 2.6 m`):** bounds `[-5.5, -3.5, -105.0]` to `[5.5, 4.0, -70.0]`, floor `-3.5 m`. The raised `burial.test` camera (`S10`) stands `2.16 m` outside the doorway in the gallery's end bay looking north (`-z`) into the burial chamber.

## 5. Materials and palette (`config/look.json`, `kit/04-LOOK.md`)

- **Hammered gold sheet walls & sun discs (`goldWall`):** Rich yellow gold (`#f2c14e`), high metalness (`0.94`), medium-low hammered roughness (`0.26`), procedural panel seams, subtle hammer dimples, and soot darkening toward the base/fireline.
- **Hero burial mask gold (`maskGold`):** Polished royal yellow gold (`#f5c852`), metalness (`0.96`), low roughness (`0.18`), micro-scratches and fine crease patina.
- **Mask headdress & collar inlays:** Deep lapis blue (`#1a3b7a`, roughness `0.32`), turquoise (`#2d8a84`, roughness `0.30`), carnelian red (`#8f241c`, roughness `0.30`), obsidian black (`#0d0f14`, roughness `0.18`).
- **Black speckled granite (`graniteSarcophagus`):** Deep charcoal-black granite (`#16171a`) with pale feldspar/quartz mineral speckles, polished-to-honed roughness (`0.38`), plus a dedicated red-and-gold zigzag frieze texture band and pale chalky scrape marks on the sliding lid.
- **Star ceiling & star band (`starCeiling`):** Deep royal night blue (`#0d1b36`–`#13294b`) with crisp gold 5-point stars (`#e8b848`), matte-satin roughness (`0.72`).
- **Sandstone flagstones, dais & hieroglyph stone (`carvedStone`):** Warm buff sandstone/limestone (`#7a6852`–`#9a8668`), roughness `0.86`, carved hieroglyph relief bump map on doorway jambs and dado strips.
- **Canopic alabaster & treasure props:** Warm translucent-look cream alabaster (`#d4c4a2`, roughness `0.42`), aged dark chest wood (`#3c2f24`, roughness `0.88`), patinated bronze (`#6e5636`, metalness `0.78`, roughness `0.42`), forged dark iron (`#242220`, metalness `0.84`, roughness `0.56`), aged linen wrappings (`#826a4a`, roughness `0.94`).
- **Flames, smoke & dust:** Warm fiery core (`#fff4d6`) and licking outer tongues (`#ff9129` / `#d93b12`, additive blending), soft warm-tinted upper smoke haze (`#c98c54`, low opacity), and subtle gold dust motes.

## 6. Lighting and fire sources (`config/look.json`, `kit/04-LOOK.md`)

- **Exposure:** `1.0` (`config/look.json`, `exposure.byArea.burial`).
- **Light groups:** Only `fires` (and the walker's carried `torch` at runtime). Zero `sun`, `sky`, `openings`, or fill lights.
- **Fire PointLights (4 total, deterministic `smoothNoise` flicker matching `config/look.json` `fires.flicker`, `6.2 Hz` / `11.7 Hz`, `amplitude 0.14`, decay `2.0`):**
  - Back oil channel left-center & right-center (`[-1.55, -2.85, -112.0]` and `[1.55, -2.85, -112.0]`): `#ff9635`, base intensity `5.6`, range `16.0 m`.
  - Left short fire trough (`[-0.812, -2.92, -106.5]`): `#ff9130`, base intensity `3.6`, range `10.5 m`.
  - Right short fire trough (`[0.812, -2.92, -106.5]`): `#ff9130`, base intensity `3.6`, range `10.5 m`.
- All fire lights and flames toggle cleanly via `setFiresLit(lit)` to support SP5 dark-start gameplay (`false`) and blazing showcase state (`true`, default).

## 7. Judged views & budgets (`config/showcase.json`, `world/layout.json`)

| View id | Camera position | Look at | Vertical FOV | Beside target | State |
| --- | --- | --- | --- | --- | --- |
| `burial.test` | `[-0.01, -0.416, -102.839]` | `[0.035, -2.619, -112.593]` | `43.94°` | `S10` | Raised view from gallery end bay looking through doorway; fires blazing, lid closed |
| `burial.mask` | `[0.26, -1.55, -109.876]` | `[-1.144, -7.356, -117.896]` | `50.0°` | `S11` | Close view over open sarcophagus (`setLidSlide(1)`) showing gold mask on wrapped body |

- **Project rough budgets (`config/showcase.json`, `budgets.rough`):** `<= 200,000` triangles, `<= 100` draw calls, `<= 256 MB` textures.
- **Unit `burial` targets:** `<= 40,000` triangles, `<= 40` draw calls, `<= 32 MB` textures (deterministic across `rough`, `preview`, and `film` tiers).

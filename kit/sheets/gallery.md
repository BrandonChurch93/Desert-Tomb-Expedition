# Unit Sheet · `gallery` (The gallery of kings)

> Look-sample unit (Area 7, Phase 3). Every dimension, part, material, light source, and view below is compiled from the kit and `world/` data. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample).

## 1. Identity, keys, and settled points

- **Unit id:** `gallery` — The gallery of kings, Area `7`, `lookSample: true` (`config/showcase.json`, `units.gallery`).
- **Role:** Look-sample unit; holds most of what the tomb interior shares: hammered gold, painted stone, fire light, hanging dust, star ceiling, and the scorpion (`kit/02-SUBJECT.md`, The units; `kit/08-BUILD-ORDER.md`, Phase 3 · The look sample).
- **Approved keys:** `LOOK` (R2 1B, Brandon's look pick), `S08` (SR3 08 Gallery of Kings C, empty aisle), `S09` (SR3 09 Scorpion A), `T-D` (DS K1, Kings 1–4), `T-E` (SR1 Anchor Kings 5–8); `keysPending`: none (`config/showcase.json`, `units.gallery`, `keys`).
- **Settled points:**
  - `SP4`: Dimensions come from `world/layout.json` (34.3 m long, 8.8 m wide, 6.5 m high, 8 kings per side) (`kit/02-SUBJECT.md`, The route, Points the pictures do not settle).
  - `SP5` / `SP14` / `SP17`: Every room inside starts dark; no fire inside burns before the walker lights it; there is no fill light group (`kit/04-LOOK.md`, 3. The light).
  - `SP6`: Standing gold statues of kings on stone plinths (not standing sarcophagi) (`kit/02-SUBJECT.md`, The route).
  - `SP13`: `LOOK` is the target for the interior look, not for clean surfaces or scorpion placement; `S08` shows the aisle empty and the scorpion rests in the dark end bay behind left king 8 (`kit/04-LOOK.md`, 1. The bar; `kit/02-SUBJECT.md`, Creatures).
  - `SP18`: All 16 wall torches (one on each pillar 2–9 left and right) are lit individually by the walker's touch; none catches by itself (`kit/04-LOOK.md`, 3. The light; `kit/02-SUBJECT.md`, Mechanisms).

## 2. Dimensions and coordinates (`world/layout.json`, Area `7`)

- **Coordinate system:** Units metres, `+y` up, `-z` forward into tomb, `+x` walker's right facing in (`world/layout.json`, top level).
- **Area bounds:** `min: [-4.4, -3.5, -104.5]`, `max: [4.4, 3.0, -70.2]` (`world/layout.json`, Area 7 `bounds`).
- **Overall room size:** Width `8.8 m` (`x ∈ [-4.4, 4.4]`), height `6.5 m` (`y ∈ [-3.5, 3.0]`), length `34.3 m` (`z ∈ [-104.5, -70.2]`), floor level `y = -3.5 m` (`world/layout.json`, Area 7 `floor_level`, `solids[0]`).
- **Clear aisle width:** `5.3 m` between plinth faces (`x ∈ [-2.65, 2.65]`) (`world/layout.json`, Area 7 `solids[7]`; `world/inventory.json`, Area 7 `space`).
- **Longitudinal bays:** `4.6 m` entry bay (`z = -70.2` to `-74.8`), 8 kings per side at `3.5 m` spacing (`z = -75.4, -78.9, -82.4, -85.9, -89.4, -92.9, -96.4, -99.9`), 9 pillars per side midway between kings (`z = -73.85` to `-101.85` in `-3.5 m` steps), and `2.2 m` dark end bay (`z = -102.3` to `-104.5`) (`world/layout.json`, Area 7 `solids`).
- **Openings / doors:**
  - Near doorway (from Area 6 `keyroom`): centre `[0, -2.5, -70.2]`, width `1.0 m`, height `2.0 m`, leads to Area `6` (`world/layout.json`, Area 7 `doors[0]`).
  - Far doorway (to Area 8 `burial`): centre `[0, -2.2, -104.5]`, width `2.2 m`, height `2.6 m`, leads to Area `8` (`world/layout.json`, Area 7 `doors[1]`).
- **Set-back point:** `[0, -3.5, -70.2]` (gallery door from the key room) (`world/layout.json`, Area 7 `obstacle_start`).
- **Scorpion trigger & fight:** Comes out of the dark end bay when torch on right pillar 7 (`z = -94.85`) is lit or walker passes `z = -94.85`; fight centre `[0, -3.5, -96.0]` (`world/layout.json`, Area 7 `path`; `kit/02-SUBJECT.md`, Creatures).

## 3. Parts in `gallery` (`world/layout.json`, Area `7`; `world/inventory.json`, Area `7`)

All 77 layout solids in Area `7`:

- **Gallery floor (1):** centre `[0, -3.65, -87.35]`, size `[8.8, 0.3, 34.3]`. Worn buff sandstone flagstones (`1.6 × 0.8 m` courses), recessed gold-inlaid floor relief runner along the centre aisle, sand drifts along plinth bases and walls (`world/inventory.json`, Area 7 `fixed`).
- **Star ceiling between beams (1):** centre `[0, 3.15, -87.35]`, size `[4.0, 0.3, 34.3]`. Deep blue painted ceiling with gold stars and one long hairline crack above `z = -85` (`world/inventory.json`, Area 7 `fixed`).
- **Carved ceiling beams (2):** left centre `[-3.2, 2.65, -87.35]`, right centre `[3.2, 2.65, -87.35]`, each size `[2.4, 1.3, 34.3]`, underside at pillar tops `y = +2.0 m` (`5.5 m` above floor) with carved relief frieze and row of small uprights (`world/layout.json`, Area 7 `solids[2..3]`; `world/inventory.json`, Area 7 `fixed`).
- **Side walls (2):** left `[-4.65, -0.1, -87.35]`, right `[4.65, -0.1, -87.35]`, each size `[0.5, 6.8, 34.3]`. Deep blue painted stone with gold stars, painted figures, and red/green/gold dado bands below, cracked/flaking plaster and soot plumes above each torch (`world/inventory.json`, Area 7 `fixed`; `kit/04-LOOK.md`, 2. What sells the subject).
- **Far end wall around burial doorway (3):** left `[-2.75, -0.1, -104.75]` (`3.3 × 6.8 × 0.5`), over opening `[0, 1.2, -104.75]` (`2.2 × 4.2 × 0.5`), right `[2.75, -0.1, -104.75]` (`3.3 × 6.8 × 0.5`), framing the `2.2 × 2.6 m` carved jambs and lintel opening into Area 8 `burial` (`world/layout.json`, Area 7 `solids[73..75]`).
- **Painted gilded pillars (18; 9 left, 9 right):** `x = ±3.95`, `y = -0.75`, `z = -73.85` to `-101.85` (step `-3.5 m`), diameter `0.9 m`, height `5.5 m`. Fluted/relief gilded shafts with flared capitals, base plinth rings, and bold chevron bands of red, blue, green, and gold at top and base (`world/layout.json`, Area 7; `kit/04-LOOK.md`, 2. What sells the subject).
- **Stone plinths (16; 8 left, 8 right):** `x = ±3.45`, `y = -3.15`, `z = -75.4` to `-99.9` (step `-3.5 m`), size `[1.6, 0.7, 1.2]`. Grey-buff carved sandstone blocks with stepped moulding, drifted sand around feet, and broken/cracked rubble on plinth `left 3` (`z = -82.4`) under toppled King 3 (`world/layout.json`, Area 7; `world/inventory.json`, Area 7 `fixed`).
- **Gilded king statues (16; 8 left, 8 right):** `x = ±3.85`, `y = -1.05`, `z = -75.4` to `-99.9` (step `-3.5 m`), size `[0.8, 3.5, 1.0]`, facing across the aisle (`+x` for left row, `-x` for right row). Hammered polished yellow gold with coloured stone inlay (blue, red, teal/turquoise, black glass) and pale dust on upward faces only. Nothing twice (`kit/04-LOOK.md`, 2. What sells the subject; `kit/02-SUBJECT.md`, Points the pictures do not settle):
  - Near 8 (settled by `world/layout.json`):
    - Left 1 (`-75.4`): King 1 (tall leaf crown, crossed arms with two round paddles, blue/gold chevron robe)
    - Left 2 (`-78.9`): King 6 (tower crown, beard, staff & coil of rope, gold robe with blue/turquoise zigzag)
    - Left 3 (`-82.4`): King 3 (rayed crown, mace & spear, teal diamond robe; `tilt_z_deg: 18` leaning against pillar on broken plinth)
    - Left 4 (`-85.9`): King 4 (two tall feathers, gold robe with dark zigzag bands)
    - Right 1 (`-75.4`): King 7 (skull cap with horned ring, crossed blades, dark red drop robe)
    - Right 2 (`-78.9`): King 2 (curled horns, blue beard, sickle, red/green/blue scale robe)
    - Right 3 (`-82.4`): King 8 (tall plain crown per `S08`, blue robe with gold stars)
    - Right 4 (`-85.9`): King 5 (plain tall gold crown, staff & small jar, red studded robe)
  - Far 8 (builder's choice, each of the 8 designs used once more with distinct inlay colour variant & hand props, no identical neighbour or opposite across aisle):
    - Left 5 (`-89.4`): King 2b (variant) | Right 5 (`-89.4`): King 1b (variant)
    - Left 6 (`-92.9`): King 7b (variant) | Right 6 (`-92.9`): King 6b (variant)
    - Left 7 (`-96.4`): King 5b (variant) | Right 7 (`-96.4`): King 4b (variant)
    - Left 8 (`-99.9`): King 8b (variant) | Right 8 (`-99.9`): King 3b (variant)
- **Wall torch sconces (16; pillars 2–9 left and right):** `x = ±3.4`, `y = -1.5`, `z = -77.35` to `-101.85` (step `-3.5 m`), size `[0.15, 0.9, 0.15]`, flame centre `y = -1.0`. Large bronze cone with bowl top mounted on wrought-iron arm, dynamic flame geometry + warm firelight (`world/layout.json`, Area 7 `solids`, `fires`; `world/inventory.json`, Area 7 `fixed`).
- **Sand cone & trickle (1):** centre `[0, -3.4, -85.0]`, diameter `0.5 m`, height `0.2 m`, fed by thin falling sand stream from ceiling crack (`y = +3.0` down to `-3.4`) (`world/layout.json`, Area 7 `solids[6]`; `world/inventory.json`, Area 7 `moving`).
- **Giant scorpion (rest solid, 1):** centre `[-2.3, -2.9, -103.4]`, size `[1.6, 1.2, 3.0]`, `turn_y_deg: 90` in the dark end bay (owned by unit `scorpion`, bound to `refs.scorpionMesh` so mechanisms sync) (`world/layout.json`, Area 7 `solids[76]`).

## 4. Visible neighbors (`kit/08-BUILD-ORDER.md`, Phase 3; `world/layout.json`)

- **`burial` (Area 8, directly ahead through far doorway `z = -104.5`, `2.2 × 2.6 m`):**
  - Bounds `[-3.125, -3.5, -112.5]` to `[3.125, 0.7, -105.0]`, floor `-3.5 m` (raised platform `-3.0 m`).
  - Visible in straight line of sight from `gallery.test` (`0.21%` of frame) and `gallery.look` (`0.22%`, `34.8 m` away): gold back wall with rayed sun disc, star band, sarcophagus on raised stepped floor, two short fire troughs, and floor (`kit/08-BUILD-ORDER.md`, Phase 3).
- **`keyroom` (Area 6, directly behind through near doorway `z = -70.2`, `1.0 × 2.0 m`):**
  - Bounds `[-2.6, -3.5, -70.0]` to `[1.4, -0.5, -66.0]`, floor `-3.5 m`.
  - Shared wall (`z = -70.1`, width `8.8 m` spanning gallery width) and open doorway showing pedestal, stone block walls, wall torches, and gears recess when looking back (`7.5%` of rays along gallery path) (`kit/08-BUILD-ORDER.md`, Phase 3).
- **`bridge` (Area 5, beyond keyroom through `z = -66.0`):**
  - Bounds `[-2.75, -15.5, -65.0]` to `[2.75, 4.5, -54.0]`; `0.08%` sightline through open keyroom doors (`kit/08-BUILD-ORDER.md`, Phase 3).
- **`pillars` (Area 4, beyond bridge through `z = -54.0`):**
  - Bounds `[-5.0, -3.5, -53.0]` to `[5.0, 5.5, -28.0]`; `0.05%` sightline to far door and far wall from `17.1 m` (`kit/08-BUILD-ORDER.md`, Phase 3).

## 5. Materials and palette (`kit/04-LOOK.md`, 2. What sells the subject, 5. Exposure, tone and colour)

- **Hammered polished gold (kings, pillar leaf, relief trim):** Rich warm yellow gold (`#D9A438`–`#F2C75C`), high metalness (`0.88–0.94`), low-to-medium hammered roughness (`0.20–0.36`) with fine scratches, subtle hammer dimple normal map, and pale dust on upward-facing surfaces only (`kit/04-LOOK.md`, 2.1).
- **Coloured stone & glass inlay (kings, pillar chevron bands):** Deep lapis blue (`#1B3E78`), carnelian red (`#8F241D`), turquoise/teal (`#1F7A74`), emerald green (`#236B46`), obsidian black glass (`#141518`) (`kit/04-LOOK.md`, 2.1, 2.4, 5).
- **Painted stone walls & star ceiling:** Deep indigo/midnight blue plaster (`#13213D`–`#1D335B`) with glinting gold stars (`#E4B749`), painted standing figures and invented glyphs, red/green/gold dado bands, hairline cracks, chipped plaster exposing buff stone, and charcoal soot plumes above each wall torch (`kit/04-LOOK.md`, 2.5).
- **Carved sandstone & flagstones (floor, plinths, beams, jambs):** Warm buff sandstone (`#9A8362`–`#B99E76`), rough matte stone (`roughness 0.85–0.94`), recessed flagstone joints with pale drifted sand (`#CBB084`), carved relief normal maps, and grey-buff plinth blocks (`#7D7262`) (`kit/04-LOOK.md`, 2.3, 2.8, 5).
- **Bronze & iron hardware (torch sconces):** Aged verdigris/dark bronze cone & bowl (`#5A4A32` with patina `#38584B`, `metalness 0.72`, `roughness 0.42`) on dark forged iron bracket arm (`#262422`, `metalness 0.82`, `roughness 0.58`) (`world/inventory.json`, Area 7 `fixed`).
- **Low dust & air:** Warm firelit low dust drifts along the aisle floor and subtle hanging dust motes in pools of torchlight; far end falls off cleanly into deep shadow (`kit/04-LOOK.md`, 2.3, 2.7).

## 6. Lighting and fire sources (`kit/04-LOOK.md`, 3. The light; `world/layout.json`, Area `7`)

- **Light groups:** `fires` (16 wall torches on pillars 2–9 left and right at `x = ±3.4, y = -1.0, z = -77.35 .. -101.85`) and `torch` (walker's carried torch). No `sun`, `sky`, `openings`, or fill group (`kit/04-LOOK.md`, 3. The light).
- **Initial gameplay state (SP5/SP14/SP18):** All 16 wall torches start unlit; walker lights them one by one by touch. Planned path lights alternating 8 (`left 2, right 3, left 4, right 5, left 6, right 7`, fight, `left 8, right 9`); all 16 can be lit.
- **Judged look-sample state (`gallery.test` & `gallery.look`):** 6 torches lit on pillars 2, 3, and 4 of both sides (`z = -77.35, -80.85, -84.35`); remaining 10 torches unlit; far end black; warm orange-gold firelight (`#FF9A3C`–`#FF6B1A`) with deterministic subtle flame flicker (`kit/04-LOOK.md`, 4. The lens and camera).

## 7. Judged views (`config/showcase.json`, `views`; `world/layout.json`, Area `7` `cameras`)

| View id | Camera position | Look at | Vertical FOV | Beside / Look targets | State |
| --- | --- | --- | --- | --- | --- |
| `gallery.test` | `[-0.023, -1.479, -70.308]` | `[0.052, -1.542, -80.307]` | `57.59°` | `S08` | 6 torches lit (pillars 2–4 L/R), aisle empty, scorpion at rest in dark end bay |
| `gallery.look` | `[0.047, -1.911, -70.048]` | `[-0.011, -1.001, -80.006]` | `56.35°` | `LOOK` | Same tick & state as `gallery.test`; carried torch light at camera |
| `scorpion.test` | On aisle centre line, `y = -1.85` (`walk.eyeHeightM`), `7.5 m` from scorpion | Toward burial end (`-z`) | `formats.captureFovDegrees` | `none` (`S09`, `T-G`, `T-H`) | Scorpion emerged from dark end bay into torchlight |
| `hands.test` | On performer's path in `gallery`, `y = -1.85` | Hands holding lit torch + pry bar | `formats.captureFovDegrees` | `none` (`T-A`, `T-B`) | Gallery lighting with lit carried torch |

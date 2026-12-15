# Unit Sheet · `hands` (In your hands)

Project: Desert Tomb Expedition.
Status: Unit sheet per `kit/08-BUILD-ORDER.md` (Phase 3 · The look sample, line 117; Phase 4 · The remaining units, step 1 & Rules for every unit).
Note: This sheet adds nothing to the plan; where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample).

## Unit identity and area

- Unit id: `hands` — "In your hands" (`config/showcase.json`, `units.hands`; `kit/02-SUBJECT.md`, The units).
- Area: `all` across the full route, areas 1 through 9 (`config/showcase.json`, `units.hands`; `kit/02-SUBJECT.md`, The units).
- `lookSample`: `false` (`config/showcase.json`, `units.hands`).
- Built in: Phase 4, step 1, with the hands and tools shown in the human-motion test clip built first in Phase 3 for Review stop 1 (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample; Phase 4 · The remaining units, step 1; `kit/02-SUBJECT.md`, The units).
- Scope (`units.hands.what`): the walker's two hands, the torch, the pry bar, the sun disc and its canvas satchel, the brush and the belt loop, every grip, the key and the mask in the hand, and the pick-up messages (`config/showcase.json`, `units.hands`; `kit/02-SUBJECT.md`, The units).
- Area in `world/layout.json`: spans all areas (`1` dig camp open crate & map table, `2` tomb front door seal, `3` entry ramp, `4` hall of pillars, `4a` treasury, `5` blade bridge, `6` key room pedestal & gears, `7` gallery of kings, `8` burial chamber lock & sarcophagus, `9` escape to canyon mouth) (`world/layout.json`; `kit/02-SUBJECT.md`, The route & Things the walker holds or picks up).

## Keys and pending pictures

- Unit keys (`config/showcase.json`, `units.hands.keys`; `kit/02-SUBJECT.md`, The units):
  - `T-A`: `references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png` — The torch (`config/showcase.json`, `keys.T-A`).
  - `T-B`: `references/approved/Desert Tomb Expedition - DS P1 - 2720x1530.png` — The pry bar (`config/showcase.json`, `keys.T-B`).
  - `T-C`: `references/approved/Desert Tomb Expedition - DS D1 - 2720x1530.png` — The sun disc (`config/showcase.json`, `keys.T-C`).
- Related cross-unit reference pictures for held items (`config/showcase.json`, `hands.items`; `kit/02-SUBJECT.md`, Things the walker holds or picks up):
  - `S07`: `references/approved/Desert Tomb Expedition - SR1 07 Key Room - 2720x1530.png` — Green bronze key on pedestal (`config/showcase.json`, `keys.S07`; `hands.items.key.picture`).
  - `T-F`: `references/approved/Desert Tomb Expedition - SR1 Anchor Mask - 2720x1530.png` — Gold burial mask (`config/showcase.json`, `keys.T-F`; `hands.items.mask.picture`; also `S11` in `kit/02-SUBJECT.md`, Things the walker holds or picks up).
- `keysPending`: none (`config/showcase.json`, `units.hands.pending`; `kit/02-SUBJECT.md`, The units).

## Tools, hands, and resting/holstered positions

Source: `config/showcase.json` (`hands.items`, `hands.bothHandsFree`, `hands.look`, `hands.note`) and `kit/02-SUBJECT.md` (Things the walker holds or picks up; What the walker can do; Points the pictures do not settle).

- **Walker's own hands and arms**: No picture settles how they look (`kit/02-SUBJECT.md`, Things the walker holds or picks up; `kit/04-LOOK.md`, 2. What sells the subject). Planner's call (Dec 1, 2026): weathered explorer hands/forearms in the look of the pictures' period, judged by Brandon at Review stop 1 (`config/showcase.json`, `hands.look`; `kit/08-BUILD-ORDER.md`, Phase 3 · The look sample). Grips must close cleanly on what they hold with no interpenetration (`kit/04-LOOK.md`, 2. What sells the subject, item 12; `kit/02-SUBJECT.md`, What the walker can do).
- **Torch (`torch`, `T-A`)**:
  - Hand: `other` (`config/showcase.json`, `hands.items.torch.hand`).
  - Found at: dig camp (area 1), unlit, in the open crate; lit at the oil lamp on the camp's map table (`config/showcase.json`, `hands.items.torch.foundAt`; SP14).
  - Rides at: an iron holder (at least one in every inside room, one at the door seal, one at the sarcophagus). Stays lit and lights from there; a lit torch never rides on the walker (`config/showcase.json`, `hands.items.torch.ridesAt`, `hands.bothHandsFree`).
  - Must carry: `true` (`config/showcase.json`, `hands.items.torch.mustCarry`).
  - Use: lights the way for a few metres; lights wall torches, braziers, oil basins and oil channels; held low to spot the raised stone; fire drives the scorpion back (`config/showcase.json`, `hands.items.torch.use`; `kit/04-LOOK.md`, 3. The light).
- **Pry bar (`prybar`, `T-B`)**:
  - Hand: `main` (`config/showcase.json`, `hands.items.prybar.hand`).
  - Found at: dig camp (area 1), in the open crate (`config/showcase.json`, `hands.items.prybar.foundAt`).
  - Rides at: the loop on the belt (`config/showcase.json`, `hands.items.prybar.ridesAt`).
  - Must carry: `true` (`config/showcase.json`, `hands.items.prybar.mustCarry`).
  - Use: opens crates and chests, presses the trap stone, jams the ceiling gears (comes free once both key-room slabs lift and lock open, SP16), levers stone, weapon against the scorpion (`config/showcase.json`, `hands.items.prybar.use`).
- **Bronze sun disc (`disc`, `T-C`)**:
  - Hand: `both` (`config/showcase.json`, `hands.items.disc.hand`; SP3).
  - Size: about 0.30 m across, sized to be carried in two hands (`kit/02-SUBJECT.md`, Things the walker holds or picks up; SP3).
  - Found at: dig camp (area 1), in the open crate (`config/showcase.json`, `hands.items.disc.foundAt`).
  - Rides at: a canvas satchel on the walker's left hip until set in the door seal; stays in the slab and goes down with it (`config/showcase.json`, `hands.items.disc.ridesAt`; SP15).
  - Must carry: `true` (`config/showcase.json`, `hands.items.disc.mustCarry`).
  - Use: fitted into the door seal of the tomb front (area 2) and turned; slab grinds down into the floor (`config/showcase.json`, `hands.items.disc.use`).
- **Brush (`brush`, picture `none`)**:
  - Hand: `either` (`config/showcase.json`, `hands.items.brush.hand`).
  - Found at: on the walker's belt from the start (`config/showcase.json`, `hands.items.brush.foundAt`).
  - Rides at: the belt (`config/showcase.json`, `hands.items.brush.ridesAt`).
  - Must carry: `false` (no start message, needed at door seal and treasury wall) (`config/showcase.json`, `hands.items.brush.mustCarry`; `kit/02-SUBJECT.md`, The pick-up messages).
  - Use: clears sand off the door seal (area 2, SP10) and dust off the treasury carved wall (area 4a, SP8) (`config/showcase.json`, `hands.items.brush.use`).
- **Ancient bronze key (`key`, `S07`)**:
  - Hand: `either` (`config/showcase.json`, `hands.items.key.hand`).
  - Size: green bronze, ring of solar rays for its head, estimated 0.35 to 0.40 m long (`kit/02-SUBJECT.md`, Things the walker holds or picks up).
  - Found at: the key room (area 6), on the pedestal (`config/showcase.json`, `hands.items.key.foundAt`).
  - Rides at: the canvas satchel on the left hip (empty since the sun disc was set in the door seal); taken out at the lock at the foot of the sarcophagus (`config/showcase.json`, `hands.items.key.ridesAt`, `hands.bothHandsFree`).
  - Must carry: `false` (`config/showcase.json`, `hands.items.key.mustCarry`).
  - Use: taking it drops the doors and starts the spiked ceiling; turned in the lock at the foot of the sarcophagus (area 8). Returns to pedestal after a spiked-ceiling set-back (`kit/02-SUBJECT.md`, Things the walker holds or picks up & What the walker can do).
- **Gold burial mask (`mask`, `T-F`)**:
  - Hand: `main` (`config/showcase.json`, `hands.items.mask.hand`).
  - Size: estimated 0.45 m high, 0.40 m wide with the inlaid collar (`kit/02-SUBJECT.md`, Things the walker holds or picks up).
  - Found at: burial chamber (area 8), on the wrapped body inside the sarcophagus (`config/showcase.json`, `hands.items.mask.foundAt`).
  - Rides at: `none` — carried in the main hand to the end under the stars (`config/showcase.json`, `hands.items.mask.ridesAt`).
  - Must carry: `false` (`config/showcase.json`, `hands.items.mask.mustCarry`).
  - Use: lifting it starts the collapse; carried in the main hand throughout the escape (`config/showcase.json`, `hands.items.mask.use`).

## Iron torch holders

Source: `kit/02-SUBJECT.md` (What the walker can do: The torch's holders; Points the pictures do not settle, Point 16), `config/showcase.json` (`hands.bothHandsFree`), and `src/hands/tools.ts` (`IRON_TORCH_HOLDERS`).

- Plain black forged iron, empty, of the make of the room's wall-torch brackets, small and never a feature (`kit/02-SUBJECT.md`, What the walker can do: The torch's holders).
- At least one in every inside room (areas 3, 4, 4a, 5 near & far ledges, 6, 7, 8) plus one at each two-handed stop:
  - Area 2 (`front`, `holder_door_seal`): `[0.85, 0.85, 1.1]` — iron stake with a ring driven into the sand drift beside the door seal; nothing fixed to the carved front (`kit/02-SUBJECT.md`, What the walker can do: The torch's holders).
  - Area 3 (`ramp`, `holder_ramp_top`): `[2.1, 1.35, -3.0]` — wall iron holder near the top of the entry ramp.
  - Area 4 (`pillars`, `holder_pillars_entry`): `[-2.4, -2.0, -30.5]` — iron holder beside the near-left column.
  - Area 4a (`treasury`, `holder_treasury_entry`): `[6.0, -2.1, -38.6]` — wall iron holder inside the treasury doorway.
  - Area 5 (`bridge`, `holder_bridge_near` & `holder_bridge_far`): `[-2.55, -2.0, -55.0]` and `[-2.55, -2.0, -64.4]` — wall iron holders on near and far ledges.
  - Area 6 (`keyroom`, `holder_keyroom`): `[1.25, -2.0, -66.8]` — wall iron holder on right wall.
  - Area 7 (`gallery`, `holder_gallery`): `[-3.3, -2.0, -73.0]` — iron holder on the near-left pillar (also used for the Phase 3 human-motion clip).
  - Area 8 (`burial`, `holder_sarcophagus`): `[-1.85, -1.8, -110.25]` — standing iron holder on the raised platform beside the sarcophagus lid stop.

## Materials

Source: `kit/02-SUBJECT.md` (Materials), `kit/04-LOOK.md` (2. What sells the subject), and `world/inventory.json` (`materials`).

- **Dark forged iron and leather wrap (torch head and pry bar)**: blackened hammered iron cage/bar with bright worn steel highlights on pry bar claw and chisel edges; stitched brown leather grip wrap on torch, black cord wrap on pry bar (`kit/02-SUBJECT.md`, Materials; `world/inventory.json`, `materials`; `T-A`, `T-B`).
- **Charred wood and oil-soaked linen (torch shaft and head)**: carved dark wood handle with charred grain and aged brass collars/ring; coarse woven oil-soaked linen/burlap pitch head inside riveted iron straps (`kit/02-SUBJECT.md`, Materials; `T-A`).
- **Green bronze with raised rays and coloured studs (sun disc)**: cast verdigris-patinated bronze with burnished gold-bronze raised alternating straight/wavy rays, engraved central boss, 8 rim notches, and turquoise/carnelian/gold studs (`kit/02-SUBJECT.md`, Materials; `world/inventory.json`, `materials`; `T-C`).
- **Green bronze key**: weathered patinated bronze with rayed solar bow (`kit/02-SUBJECT.md`, Materials; `world/inventory.json`, `materials`; `S07`).
- **Gold mask with blue squares and inlaid collar**: rich hammered and polished yellow gold (never dull or brown), deep lapis-blue star-dotted grid headdress, dark glass eyes, beaded side-locks, and turquoise/lapis/carnelian inlaid collar (`kit/02-SUBJECT.md`, Materials; `kit/04-LOOK.md`, 2. What sells the subject, item 1; `T-F`).
- **Weathered explorer hands/forearms**: sun-weathered skin with natural creases and dust, wrapped/cuffed canvas & leather forearm cuffs (`kit/04-LOOK.md`, 2. What sells the subject, item 12; `config/showcase.json`, `hands.look`).
- **Flame and carried light**: flickering deterministic teardrop flame layers with hot core, ember glow, and warm carried `PointLight` (group `torch`) that lights only a few metres and moves gold highlights as the flame moves (`kit/04-LOOK.md`, 2. What sells the subject, items 1 & 6; 3. The light).
- **Shader-only torch self-light approximations in code (`src/hands/nearLightKnee.ts`, Round 9 Ruling B)**: no fill group, no extra lamp, and no shift of the carried light toward the camera; two shader-only approximations model the torch's own light while the carried flame burns (`setCarriedFlameBurning(true)`), and both are identically zero when the torch is out or not carried (`setCarriedFlameBurning(false)`): (1) torch head side-burn and collar glow approximating tongues between the iron straps and the glowing burning wrap in the head's top third lighting the head and collar (`role: 'torch'` only); (2) sleeve and floor bounce approximating the torch's light reflected by the walker's lit sleeves and the floor onto the camera side of tools and hands, capped at or under `0.25` of what the single carried light throws on the lit side of the same part.

## Mechanisms, light, air, and creatures relevant to `hands`

- **Mechanisms** (`kit/02-SUBJECT.md`, Mechanisms): Tomb door and sun disc (brush + disc, area 2); Dart trap (pry bar presses raised stone, area 3); Lighting fires & oil channels (torch lights braziers, wall torches, bridge basin, oil channels, areas 3–8); Chest lid (pry bar, area 4a); Hidden drawing (brush, area 4a); Spiked ceiling (key lifted, pry bar jams gears, area 6); Sarcophagus lock and lid (key in lock, both hands push lid, area 8); The collapse (lifting mask, area 8); Pick-up messages (floating warm-white serif words, soft shadow, no panel/card, zero sound, `messages.look`).
- **Light by area** (`kit/02-SUBJECT.md`, Light by area; `kit/04-LOOK.md`, 3. The light): Torch belongs to light group `torch`. Lit at the camp oil lamp (area 1, SP14). Inside rooms (areas 3–8) start dark (SP5, SP17); torch lights only within a few steps and reflects off gold and glossy scorpion armour.
- **Air and surface effects** (`kit/02-SUBJECT.md`, Air and surface effects by area; `kit/04-LOOK.md`, 2. What sells the subject, item 6): Flame licks and flickers deterministically; embers and warm glow; dust motes catch carried torchlight.
- **Creatures** (`kit/02-SUBJECT.md`, Creatures): Carried fire drives the giant scorpion back and scatters small scorpions and scarabs; pry bar strikes the giant scorpion in area 7.

## Views, `lookTargets`, and framing checks

Source: `config/showcase.json` (`views["hands.test"]`), `kit/02-SUBJECT.md` (Framing checks; Views no picture shows), and `kit/08-BUILD-ORDER.md` (Phase 3 · The look sample).

- **`hands.test`**:
  - Unit: `hands`.
  - Camera: the walker's own view, at `walk.eyeHeightM` (`1.65` m), of both hands with the torch and the pry bar held up, taken in the look-sample unit (`gallery`) on the performer's path, in that unit's light with the torch lit (`config/showcase.json`, `views["hands.test"].camera`).
  - FOV / tier / format: `formats.captureFovDegrees`, `film` tier, `formats.sceneStill` (`config/showcase.json`, `views["hands.test"]`).
  - `beside`: `"none"` (no scene picture shows the walker's hands).
  - `lookTargets`: `["T-A", "T-B"]` (`config/showcase.json`, `views["hands.test"].lookTargets`). Shown beside its look targets marked "look targets: what this was made from" in the message text, never drawn on the still (`kit/04-LOOK.md`, 4. The lens and camera).
  - Sun disc (`T-C`): not in `hands.test` because it is embedded in the door seal long before the gallery (SP15); judged by its still on plain grey and in the unit's clip at the tomb front (`kit/02-SUBJECT.md`, Framing checks).
- **Views no picture shows** (`kit/02-SUBJECT.md`, Views no picture shows): each held thing in the walker's own hand (torch lit, pry bar, sun disc, brush, key, gold scorpion jewel, mask); brush and belt loop; a pick-up message; mask held up under the stars at the canyon mouth.

## Settled points affecting `hands`

Source: `config/showcase.json` (`settled`) and `kit/02-SUBJECT.md` (Things the walker holds or picks up; What the walker can do).

- **SP1**: Places start in the state before the walker acts (torch unlit in crate, seal under sand, fires unlit).
- **SP2**: Set-back restores tools cleanly without health bar or game over; in the escape the mask stays in the main hand.
- **SP3**: Carried sun disc is sized to be carried in two hands (~0.30 m across, matching `T-C`), and the door socket's inner seat fits it.
- **SP4**: `world/layout.json` wins over estimated sizes.
- **SP5**: Every room inside starts dark and the walker lights it with the carried torch.
- **SP8**: Brush clears dust on the treasury carved wall; pry bar opens the shut treasury chest.
- **SP10**: Door seal starts under sand and is brushed clear with the brush.
- **SP14**: Torch is lit at the oil lamp on the camp's map table, not at the ramp brazier; no fire inside burns before the walker lights it.
- **SP15**: Sun disc rides in the canvas satchel on the walker's left hip until set in the door seal, where it stays in the slab and goes down with it.
- **SP16**: Jamming the pry bar into the key-room gears stops the ceiling and lifts both slabs, which lock open; the pry bar comes free and the walker takes it back.
- **SP17**: "Dark" allows only opening light (`openings`/`night`); every fire starts unlit.
- **SP18**: All sixteen gallery wall torches are lit by touch of the walker's torch; none catches by itself.

## Transferred shared part (Ruling 509b)

- 12. `ramp.iron-wall-holders-for-the-walker-s-own-torch` — listed under ramp, built by Hands (wall sconces in areas 3, 4, 4a, 5, 6, 7; driven sand stake at area 2 door seal; standing forged tripod cresset beside the area 8 sarcophagus; `public/assets/hands/torch_holder_{standing,wall,stake}.glb` + `holder_iron_{albedo,normal,orm}.webp`).


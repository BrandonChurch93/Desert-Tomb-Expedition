# Unit Sheet · `scorpion` (The Giant Scorpion)

Built from the kit and world files. Every line cites its source file and heading. Where this sheet and a kit file differ, the kit file is the plan (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)).

## Unit identity & scope

- Unit id: `scorpion`, name "The scorpion", area `7` (Gallery of Kings), `lookSample: false` (`config/showcase.json`, `units.scorpion`; `kit/02-SUBJECT.md`, The units).
- Scope: the giant scorpion of the gallery of kings — its armour, its walk, its claws, the raised tail and the strike, backing from fire, falling (`config/showcase.json`, `units.scorpion.what`; `kit/02-SUBJECT.md`, The units).
- Keys (approved look targets): `S09` (`Desert Tomb Expedition - SR3 09 Scorpion A - 2720x1530.png`), `T-G` (`Desert Tomb Expedition - DS S1 - 2720x1530.png`), `T-H` (`Desert Tomb Expedition - DS S3 - 2720x1530.png`) (`config/showcase.json`, `units.scorpion.keys`; `kit/02-SUBJECT.md`, The units).
- Pending pictures: none (`config/showcase.json`, `units.scorpion.pending`; `kit/02-SUBJECT.md`, The units).
- Built in: motion tested grey in Phase 2, upgraded with hero mesh and surface in Phase 3 so Review stop 1 shows zero stand-ins, finished with `gallery` in Phase 4 (`kit/02-SUBJECT.md`, The units; `kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team), Phase 4 · The remaining units).

## Parts register (`parts/PARTS.json`)

- `scorpion.giant-scorpion` — Giant scorpion, `method: "rigged-mesh"`, `usedBy: ["gallery"]`, ref `Desert Tomb Expedition - SR3 09 Scorpion A - 2720x1530.png` (`parts/PARTS.json`, `units.scorpion.parts[0]`).
- `scorpion.giant-scorpion-dust-fx` — Giant scorpion footfall dust puffs, `method: "particle-fx"`, `usedBy: ["gallery"]`, throws up dust at each foot during walk and strike (`parts/PARTS.json`, `units.scorpion.parts[1]`).

## Area 7 route, layout & coordinates (`world/layout.json`, `kit/02-SUBJECT.md`)

- Gallery dimensions: 34.3 m long, 8.8 m wide, 6.5 m high, floor at `y = -3.5`, eight gold kings on stone plinths per side with a 2.2 m dark end bay at the far end (`kit/02-SUBJECT.md`, The route; `world/layout.json`, Area 7 & `choices`).
- Rest position (CHOSEN): dark end bay behind the last king on the left, lying along the end wall at `centre: [-2.3, -2.9, -103.4]`, `size: [1.6, 1.2, 3.0]`, `turn_y_deg: 90` (`world/layout.json`, Area 7 solid `Giant scorpion`).
- Emergence trigger: comes out of the dark end bay when the torch on right pillar 7 is lit or the walker passes that pillar (`z = -94.85`), whichever comes first (`kit/02-SUBJECT.md`, Creatures; `config/showcase.json`, `creatures.scorpion.does`; `world/layout.json`, Area 7 path).
- Fight position: walker stands at path point "The scorpion fight" `[0, -3.5, -96.0]`; scorpion comes out of the dark end bay to within striking reach of that point, not onto it (`kit/02-SUBJECT.md`, Creatures; `config/showcase.json`, `creatures.scorpion.ifItGetsTheWalker`; `world/layout.json`, Area 7 path).
- Set-back point: gallery door from the key room `[0, -3.5, -70.2]`. After a strike set-back, the scorpion is whole again in the dark end bay, previous hits do not count, lit torches stay lit, and it emerges again when the walker next passes `z = -94.85` (`kit/02-SUBJECT.md`, Creatures; `config/showcase.json`, `creatures.scorpion.ifItGetsTheWalker`; `world/layout.json`, Area 7 `obstacle_start`).
- Visibility at rest: the end bay is open to the aisle and in a straight line of sight from the gallery camera (`S08`, `LOOK`) and performer path; only darkness hides it at rest (`kit/02-SUBJECT.md`, Creatures; `kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)).

## Anatomy, scale & materials (`kit/02-SUBJECT.md`, `kit/04-LOOK.md`)

- Scale: body STATED about 3.0 m long; claws spread about 6.0 to 7.0 m tip-to-tip in threat display (wider than the aisle); sting carried about 3.0 m above the floor; each claw about 1.6 m long (`kit/02-SUBJECT.md`, Creatures; `world/layout.json`, Area 7 solid `Giant scorpion`).
- Form: real animal made huge, not a monster — glossy obsidian-black/charcoal jointed carapace armour, pitted, with warm amber-ochre desert dust in dorsal recesses and creases; bevelled prosoma/cephalothorax with glossy dark eye cluster and twin chelicerae; 7-plate mesosoma; 5-segment articulated curved metasoma tail + bulbous dark red-brown venomous telson and curved stinger; two heavy articulated pedipalps (coxa, femur, patella, bulbous palm, fixed and moving serrated pincer fingers) with pale flexible joint membranes; eight 4-segment articulated walking legs with fine hairs on the legs (`kit/02-SUBJECT.md`, Creatures, Materials; `kit/04-LOOK.md`, 2. What sells the subject).
- Surface response: glossy black armour reflects torch flames as orange streaks (`kit/02-SUBJECT.md`, Creatures, Materials; `kit/04-LOOK.md`, 2. What sells the subject).
- Strict prohibitions: nothing on the scorpion glows; never shows a health bar or number; never ends the experience; never returns in the escape; never makes a roar or scream (`kit/04-LOOK.md`, 1. The bar, 2. What sells the subject, 3. The light; `config/showcase.json`, `creatures.scorpion.never`).

## Light & air in Area 7 (`kit/02-SUBJECT.md`, `kit/04-LOOK.md`)

- Light: sixteen wall torches on pillars 2–9 each side, orange-gold, each lit by touch (SP18); walker's carried torch; far end stays black until lit; no unmotivated fill light (`kit/02-SUBJECT.md`, Light by area; `kit/04-LOOK.md`, 3. The light).
- Air & surface effects: low haze and dust in the far half of the aisle, sparks drifting low near the floor, dust thrown up at the scorpion's feet during walk and strike (`kit/02-SUBJECT.md`, Air and surface effects by area; `parts/PARTS.json`, `scorpion.giant-scorpion-dust-fx`).

## Motion, behavior & combat (`kit/02-SUBJECT.md`, `kit/03-METHOD.md`, `config/showcase.json`)

- Actions: waits at rest in dark end bay with subtle breathing/sway; emerges and walks on eight legs in alternating tetrapod/tripod gait (`L1,R2,L3,R4` vs `R1,L2,R3,L4`) with zero stance foot slide; opens and spreads both claws wide; lifts tail as strike telegraph; strikes with two non-identical strike variants; backs away from torch fire; flinches/buckles asymmetrically on pry-bar hits; falls after 3 or 4 seeded hits (`kit/02-SUBJECT.md`, Creatures; `config/showcase.json`, `creatures.scorpion`; `kit/03-METHOD.md`, The creatures).
- Determinism: stepped on fixed `clock.tickHz` (60 Hz) from `seed`, with zero `Math.random()` or wall-clock reads (`config/showcase.json`, `seed`, `clock`; `kit/03-METHOD.md`, The creatures).
- Creature machine checks: stance foot slide <= `method.creatureChecks.footSlideMaxMm`, leg IK error <= `method.creatureChecks.legReachMissMaxMm`, zero joint past limit, zero floor/body penetration (`kit/03-METHOD.md`, The creatures; `config/showcase.json`, `method.creatureChecks`).

## Views, framing checks & settled points (`config/showcase.json`, `kit/02-SUBJECT.md`, `kit/04-LOOK.md`)

- `scorpion.test`: camera at `walk.eyeHeightM` (1.65 m) above floor on the centre line of the gallery aisle, looking toward the burial end, 7.5 m from the scorpion (the distance `S09` shows it at), at the tick the scorpion has emerged from the dark end bay and stands whole in the torchlight. `fovDegrees`: `formats.captureFovDegrees`, `tier: "film"`, `format: "formats.sceneStill"`, `beside: "none"`, `lookTargets: ["S09", "T-G", "T-H"]` (`config/showcase.json`, `views.scorpion.test`, `walk.eyeHeightM`; `kit/02-SUBJECT.md`, Framing checks; `kit/04-LOOK.md`, 4. The lens and camera; `kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)).
- Views no picture shows (Area 7): gallery dark before any torch is lit; far end with last king, scorpion's hiding place, and burial doorway; scorpion from the side and behind at gallery scale, backing from fire, and fallen (`kit/02-SUBJECT.md`, Views no picture shows).
- Settled points:
  - `SP2`: strike flashes picture and sets walker back to start of obstacle (`[0, -3.5, -70.2]`) (`config/showcase.json`, `settled`).
  - `SP4`: `world/layout.json` dimensions and placement win over estimates (`config/showcase.json`, `settled`).
  - `SP5`: every inside room starts dark (`config/showcase.json`, `settled`).
  - `SP13`: `LOOK` is not the target for clean surfaces or scorpion placement; `S08` shows the aisle empty and `S09`, `T-G`, `T-H` are look targets for the scorpion (`config/showcase.json`, `settled`; `kit/04-LOOK.md`, 1. The bar).
  - `SP18`: all sixteen gallery wall torches are lit by touch; none catches by itself (`config/showcase.json`, `settled`).

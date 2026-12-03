# Row 1 Prompts — Desert Tomb Expedition (Sound Test)

Free preparation before the first paid ElevenLabs call (Phase 2, step 9; `kit/12-SOUND.md`, sections 4 and 5).

- Sound model in use: `eleven_text_to_sound_v3`
- Prompt influence: `0.3`
- Max prompt characters (sound effects): `450`
- Required ending (sound effects): `close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- Planned Row 1 calls: **76** (6 model-test calls including price test + 3 bracket-test calls + 67 test-list calls)
- Planned Row 1 credits: **1979** of **2400** limit (3000 first cap less 600 held for notes; 421 credits left for Row 1 remakes)

## 1. Price Test (First Paid Call)

- Cue: `P09` (file 1), model `eleven_text_to_sound_v3`, `1.5s`, `shot`, planned `17` credits.
- This call is clip 1 of 6 in the model test below and is not bought a second time.
- The first call on the other model (`P09` on `eleven_text_to_sound_v2`) is price-checked the same way (stop if either differs from `11 cr/s * seconds` by 1 credit or more).

## 2. Model Test (3 Sounds x 2 Models = 6 Calls, 288 Credits)

Models: `eleven_text_to_sound_v3` and `eleven_text_to_sound_v2`. Same prompt and length on both models. `A07` is requested with `loop: true` to measure whether `eleven_text_to_sound_v3` honours the loop switch.

### A07.1 — Torch flame (loop, 10s, 110 cr/model)
- Spec: A burning pitch torch, close. On your torch, from the moment it is lit at the camp.
- Prompt (273 chars): `Steady burning pitch-soaked wooden torch flame held close, resinous crackle, warm roaring combustion and fluttering tongues of fire, seamless steady loop, no body sounds, no wind rumble, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`

### P09.1 — Pot smashes on stone (shot, 1.5s, 17 cr/model)
- Spec: Thrown or dropped. Five sizes.
- Prompt (296 chars): `Single medium-sized fired terracotta clay pot smashed hard onto flat sandstone, sharp brittle ceramic crack followed by tumbling broken clay shards settling on stone, realistic film foley, no cartoonish sound, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`

### C07.1 — Scorpion hiss (shot, 1.5s, 17 cr/model)
- Spec: A dry rattling threat.
- Prompt (298 chars): `Giant desert scorpion dry rattling threat hiss made by rubbing hard chitin plates and legs together with a sharp pressurized air rasp, real insect body mechanics only, no roar, no scream, no animal vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`

## 3. Bracket Test (3 Sounds on `eleven_v4`, 81 Planned Credits)

Model: `eleven_v4` (speech model), voice: the first voice of the account's own list. Max 60 characters, bracket tags only with no spoken words. Stop if first call exceeds 60 credits. Compared beside the same 3 sounds from `eleven_text_to_sound_v3` in the model test. Never ships in the world or film.

- **A07** (Torch flame): `[crackling pitch torch flame burning steadily]` (46 chars)
- **P09** (Pot smashes on stone): `[fired clay pot smashing and shattering on stone]` (49 chars)
- **C07** (Scorpion hiss): `[dry rattling scorpion hiss, sharp clicking threat]` (51 chars)

## 4. Sound Test List (67 Cues, File 1 Each, 145.2s, 1,610 Credits)

Model: `eleven_text_to_sound_v3`. One take of file 1 of every cue in `elevenlabs.soundTest.cues`.

### Group A — Beds

- **A04.1** — Blowing sand (`loop`, `14s`, `154` cr, 263 chars)
  - Spec: Fine sand hissing across rock. The tomb front, placed low.
  - Prompt: `Fine dry desert sand hissing steadily as it blows across rough sandstone rock close to the ground, granular sifting whisper, seamless steady loop, no body sounds, no breathing, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **A08.1** — Wall torch (`loop`, `9s`, `99` cr, 273 chars)
  - Spec: A smaller steady flame, placed on every lit wall torch. Two versions.
  - Prompt: `Smaller steady wall-mounted pitch torch flame burning evenly in an iron sconce, gentle consistent resin crackle and soft flame flutter, version one, seamless steady loop, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **A19.1** — Sand pouring, close (`loop`, `10s`, `110` cr, 292 chars)
  - Spec: A heavy stream beside you. The escape, placed.
  - Prompt: `Heavy continuous stream of dry desert sand pouring rapidly from an overhead breach onto stone close beside the microphone, dense cascading granular rush, seamless steady loop, no body sounds, no breathing, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
### Group L — Life and small movement

- **L01.1** — Wind gust (`shot`, `3s`, `33` cr, 247 chars)
  - Spec: Outside.
  - Prompt: `Single brief dry desert wind gust rising and dying away across open sand and stone, natural outdoor air movement, no body sounds, no breathing, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **L05.1** — Pebbles and sand run down the canyon wall (`shot`, `1.5s`, `17` cr, 234 chars)
  - Prompt: `Loose small sandstone pebbles and dry sand trickling and bouncing briefly down a steep rock face, crisp natural mineral clatter and granular slide, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **L06.1** — Bird of prey cries far overhead (`shot`, `2s`, `22` cr, 221 chars)
  - Spec: The canyon, rare.
  - Prompt: `Single distant desert hawk or falcon cry heard faintly high overhead in dry canyon air, natural wild bird call, brief and understated, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **L08.1** — Flame pops and spits (`shot`, `0.7s`, `8` cr, 212 chars)
  - Spec: Every torch and fire.
  - Prompt: `Single sharp resinous wood-and-pitch flame pop and quick fiery spit from a burning torch, crisp natural combustion transient, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **L09.1** — Sand runs from a crack, then stops (`shot`, `2s`, `22` cr, 229 chars)
  - Spec: Inside.
  - Prompt: `Dry fine sand suddenly trickling out of a narrow stone wall crack onto rock, flowing briefly then tapering off to a stop, crisp granular hiss, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **L10.1** — The tomb settles (`shot`, `2s`, `22` cr, 244 chars)
  - Spec: A far deep knock in the rock. Inside, rare.
  - Prompt: `Single distant deep muffled knock and low structural shift inside solid bedrock, ancient stone settling under immense weight, no body sounds, no human sound, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
### Group C — Creatures

- **C01.1** — Small scorpions scatter (`shot`, `1.5s`, `17` cr, 276 chars)
  - Spec: Many tiny legs on stone and pottery. The treasury.
  - Prompt: `Dozens of tiny hard-shelled scorpions scattering rapidly across dusty stone and dry terracotta pottery, dense crisp skittering of miniature chitin legs, no roar, no scream, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **C03.1** — Scorpion comes out (`shot`, `2.5s`, `28` cr, 289 chars)
  - Spec: A heavy shell scraping stone and gold. The gallery.
  - Prompt: `Giant armored desert scorpion emerging from shadow, heavy hard chitin carapace scraping across rough stone and clinking against gold coins, real shell and legs only, no roar, no scream, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **C04.1** — Scorpion footfalls (`shot`, `1s`, `11` cr, 251 chars)
  - Spec: Eight hard legs on stone, in quick runs.
  - Prompt: `Eight hard pointed chitin scorpion legs tapping in a quick darting run across dry stone floor, crisp rhythmic insect footfalls, no roar, no scream, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **C05.1** — Claws snap (`shot`, `0.8s`, `9` cr, 247 chars)
  - Prompt: `Heavy chitinous scorpion pincers snapping shut sharply in dry air, crisp hard shell clack, real physical shell impact only, no roar, no scream, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **C09.1** — Tail strikes (`shot`, `1s`, `11` cr, 243 chars)
  - Spec: A whip-fast lunge, the sting hitting stone.
  - Prompt: `Whip-fast scorpion tail lunge slicing through air and hard chitin stinger striking solid sandstone with a sharp impact, no roar, no scream, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **C10.1** — Scorpion hurt (`shot`, `1s`, `11` cr, 263 chars)
  - Spec: The shell cracks, legs scrabble, a harsh dry rattle cut short. One for each pry bar hit.
  - Prompt: `Heavy chitin scorpion shell cracking under an impact, frantic hard legs scrabbling on stone and a harsh dry rattling hiss cut short, no roar, no scream, no animal vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **C12.1** — Scorpion falls (`shot`, `3s`, `33` cr, 274 chars)
  - Spec: Legs buckle and the heavy shell crashes down.
  - Prompt: `Massive armored scorpion collapsing, eight hard legs buckling and heavy hollow chitin body crashing down onto dusty stone floor and sliding to a halt, no roar, no scream, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
### Group F — Feet and body

- **F01.1** — Soft sand (`shot`, `0.5s`, `6` cr, 222 chars)
  - Spec: Camp and dunes.
  - Prompt: `Single human boot step sinking into soft dry desert sand, muted granular crunch and fine sand shifting underfoot, realistic film foley, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **F02.1** — Sand over rock (`shot`, `0.5s`, `6` cr, 211 chars)
  - Spec: Gritty. Canyon and tomb front.
  - Prompt: `Single human boot step on hard rock dusted with loose dry sand, sharp gritty mineral crunch underfoot, realistic film foley, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **F03.1** — Wooden boards (`shot`, `0.5s`, `6` cr, 212 chars)
  - Spec: The camp platform and the crates.
  - Prompt: `Single human boot step on weathered dry wooden platform boards, solid hollow timber thud and slight dry wood creak underfoot, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **F04.1** — Dusty stone floor (`shot`, `0.5s`, `6` cr, 200 chars)
  - Spec: Inside.
  - Prompt: `Single human boot step on hard dusty limestone floor, firm leather sole tap with light dry grit crunch underfoot, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **F06.1** — The stone bridge (`shot`, `0.6s`, `7` cr, 216 chars)
  - Spec: Hollow steps, grit falling away into the drop.
  - Prompt: `Single human boot step on a narrow suspended stone bridge slab, slightly hollow stone thump as loose grit scrapes and falls away, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **F07.1** — Coins and treasure underfoot (`shot`, `0.6s`, `7` cr, 227 chars)
  - Spec: The burial chamber.
  - Prompt: `Single human boot step onto scattered heavy gold coins and small metal treasure on stone, crisp metallic clink and shifting coins underfoot, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **F10.1** — Pushing up through flowing sand (`shot`, `1s`, `11` cr, 236 chars)
  - Spec: The escape, on the ramp.
  - Prompt: `Single heavy boot step plowing forward through deep flowing dry sand on a slope, dense dragging granular resistance and sand spilling around leather, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
### Group H — Pry bar, torch and brush

- **H01.1** — Pry bar lifted from the crate (`shot`, `1s`, `11` cr, 211 chars)
  - Spec: The camp.
  - Prompt: `Heavy forged iron pry bar lifted off a rough wooden crate, dull metallic clunk and iron scraping briefly against dry timber, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H04.1** — Pry bar through air (`shot`, `0.5s`, `6` cr, 248 chars)
  - Spec: A heavy low swing.
  - Prompt: `Heavy forged iron pry bar swung fast through the air, low dense weighted metallic swoosh, natural physical air displacement, no synthetic whoosh, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H05.1** — Pry bar on stone (`shot`, `0.6s`, `7` cr, 212 chars)
  - Prompt: `Heavy forged iron pry bar striking solid sandstone wall hard, sharp dull iron-on-stone clank with tiny rock chips scattering, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H07.1** — Pry bar on gold or bronze (`shot`, `0.8s`, `9` cr, 229 chars)
  - Spec: A bright ring.
  - Prompt: `Heavy forged iron pry bar striking solid cast bronze or gold, bright clear natural metallic ring and brief harmonic decay, no synthetic chime, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H08.1** — Pry bar into the scorpion (`shot`, `0.7s`, `8` cr, 213 chars)
  - Spec: Iron on shell.
  - Prompt: `Heavy forged iron pry bar slamming into thick hard chitin scorpion shell, brutal solid crunch of iron cracking tough carapace, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H09.1** — Crate lid levered up (`shot`, `1.5s`, `17` cr, 234 chars)
  - Spec: Nails squeal, wood cracks. The camp.
  - Prompt: `Iron pry bar wedged under a wooden shipping crate lid and levered upward, rusty iron nails squealing out of wood and dry pine boards cracking open, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H10.1** — Chest forced (`shot`, `2s`, `22` cr, 236 chars)
  - Spec: The lock breaks. The treasury.
  - Prompt: `Heavy iron pry bar forcing an old corroded bronze chest lock until the metal latch snaps and breaks apart with a sharp metallic crack and wood creak, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H13.1** — Pry bar dropped on stone (`shot`, `1s`, `11` cr, 223 chars)
  - Spec: It rings and rattles.
  - Prompt: `Heavy forged iron pry bar dropped onto hard stone floor, loud solid iron clatter, bouncing twice with a dull metallic ring and settling, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H15.1** — Torch catches at the camp lamp (`shot`, `1.5s`, `17` cr, 238 chars)
  - Spec: The camp: the pitch takes fire from the oil lamp on the map table.
  - Prompt: `Pitch-soaked wooden torch tip catching fire from a small oil lamp flame, quick resinous ignition whoosh and crackling fire taking hold, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H16.1** — Torch moved through air (`shot`, `1s`, `11` cr, 241 chars)
  - Spec: The flame roars and flutters with every swing.
  - Prompt: `Lit pitch-soaked wooden torch swept briskly through air, flame roaring and fluttering strongly with natural air rush, no synthetic whoosh, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H17.1** — Wall torch lit (`shot`, `1.5s`, `17` cr, 225 chars)
  - Spec: Catch and flare.
  - Prompt: `Unlit dry pitch wall torch catching fire from another flame, crisp ignition catch and brief bright flare of burning resin, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H18.1** — Brazier lit (`shot`, `2s`, `22` cr, 247 chars)
  - Spec: A wide low whoomp.
  - Prompt: `Wide bronze fire bowl filled with pitch and oil igniting all at once, deep wide low flame whoomp and sudden roaring combustion, no body sounds, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H19.1** — Torch set into a wall holder (`shot`, `0.8s`, `9` cr, 213 chars)
  - Spec: Wood into iron.
  - Prompt: `Solid wooden torch shaft thrust firmly into a wrought-iron wall bracket, crisp wood-against-iron clunk and snug metallic seat, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **H26.1** — Brush on stone (`shot`, `1s`, `11` cr, 228 chars)
  - Spec: Sweeping sand off carving. The tomb front.
  - Prompt: `Stiff natural bristle wooden excavation brush sweeping dry sand off carved sandstone relief, rhythmic brisk grainy brushing and falling dust, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
### Group P — Things you pick up

- **P01.1** — Map unrolled and handled (`shot`, `1.2s`, `13` cr, 213 chars)
  - Spec: The camp.
  - Prompt: `Heavy aged parchment expedition map unrolled and smoothed flat by hand, crisp dry fibrous paper rustle and stiff fold creases, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **P04.1** — Sun disc lifted (`shot`, `1.2s`, `13` cr, 213 chars)
  - Spec: Heavy bronze. The camp.
  - Prompt: `Heavy cast bronze sun disc lifted off a wooden table, dense weighty metal shift with a dull bronze scrape and slight low ring, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **P07.1** — Pot picked up (`shot`, `0.6s`, `7` cr, 217 chars)
  - Spec: Fired clay, hollow. The treasury.
  - Prompt: `Empty fired terracotta clay pot picked up cleanly from dusty stone, hollow dry ceramic scrape and light finger grip on rough clay, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **P10.1** — Pot broken by the pry bar (`shot`, `1.2s`, `13` cr, 223 chars)
  - Prompt: `Fired terracotta clay pot smashed apart by a heavy iron pry bar strike, dull iron hit fused with sharp brittle clay shattering on stone, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **P11.1** — Shards scatter and settle (`shot`, `1s`, `11` cr, 194 chars)
  - Spec: After any break.
  - Prompt: `Broken terracotta clay pottery shards scattering, bouncing and clinking to rest across a dusty stone floor, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **P12.1** — Big storage jar breaks (`shot`, `2s`, `22` cr, 223 chars)
  - Spec: It spills grain.
  - Prompt: `Large thick-walled fired clay storage jar cracking open and breaking apart on stone while dry grain pours out in a soft rushing cascade, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **P17.1** — Coins poured or dropped (`shot`, `1s`, `11` cr, 208 chars)
  - Prompt: `Handful of heavy ancient gold coins poured and dropped onto stone, rich dense cascade of real gold clinking and settling, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **P18.1** — One coin on stone (`shot`, `1.2s`, `13` cr, 223 chars)
  - Spec: It rings, spins and settles.
  - Prompt: `Single heavy gold coin dropped onto flat stone, crisp bright metallic ping followed by a brief fast spinning clatter as it settles flat, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **P25.1** — Mask lifted from the face (`shot`, `1.5s`, `17` cr, 237 chars)
  - Spec: Gold, cloth and dust. The burial chamber.
  - Prompt: `Heavy beaten gold funerary mask lifted carefully from dry linen cloth and dust, soft papery cloth rustle, subtle gold resonance and fine dust sifting, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
### Group M — Doors, traps and mechanisms

- **M01.1** — Sun disc set into the seal (`shot`, `1.2s`, `13` cr, 215 chars)
  - Spec: Bronze seats in stone. The tomb front.
  - Prompt: `Heavy cast bronze sun disc seated firmly into a carved circular stone recess, solid weighty metal-into-stone thud and snug lock, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M04.1** — Slab breaks its seal (`shot`, `2s`, `22` cr, 235 chars)
  - Spec: Dust and grit.
  - Prompt: `Massive ancient limestone door slab breaking its centuries-old mortar seal, sharp dry stone crack with crumbling dust and loose grit cascading down, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M05.1** — Slab grinding down into the floor (`loop`, `6s`, `66` cr, 253 chars)
  - Spec: Used again for the other stone doors.
  - Prompt: `Massive heavy limestone slab grinding slowly downward through tight stone channels, deep continuous rough rock-on-rock friction rumble, seamless loop, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M06.1** — Slab stops (`shot`, `2.5s`, `28` cr, 240 chars)
  - Spec: A boom, then settling.
  - Prompt: `Massive descending stone door slab hitting bottom with a deep heavy earth-shaking boom followed by loose dust and stone pebbles settling, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M09.1** — Darts fire (`shot`, `1.5s`, `17` cr, 257 chars)
  - Spec: A volley whistles across the corridor.
  - Prompt: `Volley of small weighted stone-and-iron trap darts firing from hidden wall vents, sharp compressed air puffs and tight whistling projectiles slicing past, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M15.1** — Chain hauled (`shot`, `2s`, `22` cr, 223 chars)
  - Spec: Heavy bronze links through a ring. The blade bridge.
  - Prompt: `Heavy thick bronze chain links hauled taut through a mounted metal ring, weighty rhythmic metallic clanking and iron-on-bronze scraping, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M18.1** — Blade swings past (`shot`, `1.5s`, `17` cr, 271 chars)
  - Spec: A great bronze half-moon blade through air, on its chains.
  - Prompt: `Massive heavy bronze half-moon pendulum blade swinging fast through air on thick metal chains, low ominous metal-in-air rush and taut chain rattle, no synthetic whoosh, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M22.1** — Doors drop (`shot`, `2s`, `22` cr, 232 chars)
  - Spec: Stone slabs slam down.
  - Prompt: `Heavy thick stone trap doors slamming straight down into floor grooves, tremendous solid stone impact and low dust-rattling thud, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M24.1** — Pry bar jams the gears (`shot`, `2.5s`, `28` cr, 240 chars)
  - Spec: Iron bites bronze, the metal squeals, the train locks.
  - Prompt: `Forged iron pry bar jammed straight into turning bronze gears, brutal iron biting bronze, harsh metallic squeal and sudden heavy gear train locking dead, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M28.1** — Oil catches (`shot`, `2s`, `22` cr, 244 chars)
  - Spec: The first whoomp. Hall of pillars, burial chamber, and the oil basin at the bridge.
  - Prompt: `Long stone channel filled with ancient oil catching fire at once, deep dramatic low flame whoomp and surging ignition flare, no body sounds, no vocalization, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M32.1** — Lid pushed (`shot`, `2.5s`, `28` cr, 251 chars)
  - Spec: Massive stone sliding a hand's width at a time.
  - Prompt: `Massive solid granite sarcophagus lid shoved a hand width across its stone rim, immensely heavy rough stone-on-stone grating scrape and gritty drag, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **M33.1** — Lid tips and crashes to the floor (`shot`, `3.5s`, `39` cr, 254 chars)
  - Prompt: `Massive stone sarcophagus lid tipping over the edge and crashing flat onto the limestone floor, thunderous shattering stone impact and tumbling rubble, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
### Group E — The escape

- **E02.1** — Shudder (`shot`, `3s`, `33` cr, 236 chars)
  - Spec: A deep jolt through the tomb.
  - Prompt: `Deep seismic shudder jolting through an underground stone tomb, low heavy bedrock impact and trembling stone groan with falling dust, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **E03.1** — Sand bursts through a seam (`shot`, `3s`, `33` cr, 252 chars)
  - Spec: A hard hissing jet.
  - Prompt: `High-pressure torrent of dry desert sand bursting violently through a cracked stone seam, sharp roaring granular jet and spraying grit, no body sounds, no breathing, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **E05.1** — Block falls and breaks on the floor (`shot`, `2.5s`, `28` cr, 229 chars)
  - Prompt: `Heavy carved limestone ceiling block dropping and smashing onto hard stone floor, loud crushing stone impact followed by bouncing rock chunks, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **E07.1** — A gold king topples (`shot`, `3.5s`, `39` cr, 234 chars)
  - Spec: A tall gold statue tips off its plinth and crashes. The gallery.
  - Prompt: `Tall heavy cast-gold standing statue tipping off its stone plinth and crashing sideways onto stone floor, resonant metallic thud and heavy clatter, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **E10.1** — Column falls (`shot`, `5s`, `55` cr, 248 chars)
  - Spec: It cracks, leans, and its drums break apart. Hall of pillars.
  - Prompt: `Massive fluted limestone temple column cracking under immense load, leaning with a loud stone groan and breaking apart into crashing stone drums, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **E13.1** — Tomb front collapses (`shot`, `8s`, `88` cr, 264 chars)
  - Spec: The carved front slumps and seals the door. Outside, in the canyon court.
  - Prompt: `Monumental carved sandstone tomb facade slumping forward and collapsing into a massive landslide of grinding stone blocks and billowing sand sealing the doorway, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
### Group U — Messages and set-backs

- **U03.1** — Set-back, struck (`shot`, `1.5s`, `17` cr, 289 chars)
  - Spec: A dull blow and the world drops away. Blade, scorpion and darts.
  - Prompt: `Sharp heavy dull physical blow of stone or bronze followed by immediate muffled low-pass drop of air pressure, real physical impact only, no synthetic tone, no chime, no interface sound, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **U04.1** — Set-back, crushed (`shot`, `2s`, `22` cr, 292 chars)
  - Spec: Weight and dark close in. The spiked ceiling, and the rising sand in the escape.
  - Prompt: `Sudden immense stone weight and dense rushing sand closing in with a deep muffled low-frequency pressure thud, real physical materials only, no synthetic tone, no chime, no interface sound, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`
- **U06.1** — Return (`shot`, `1.5s`, `17` cr, 291 chars)
  - Spec: Air and sound come back.
  - Prompt: `Muffled low pressure clearing rapidly as crisp dry desert air and natural room presence rush back in cleanly, real physical acoustics only, no synthetic tone, no chime, no interface sound, no body sounds, close and dry, recorded in a quiet room, real materials, no music, no melody, no voice`

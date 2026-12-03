# Desert Tomb Expedition — Walk State Table

Phase 1, step 1 (`kit/08-BUILD-ORDER.md`).
Structured data: `src/walk/state-table.json` and `src/walk/state-table.ts`.
Proof suite: `src/walk/state-table.test.ts`.
Sources: `kit/02-SUBJECT.md`, `config/showcase.json`, `world/layout.json`, `world/inventory.json`.
Cue rows: `sound/cues.json` as addendum 006 has it (`kit/addenda/006-a-status-and-its-turn-cue-list.md`, rules 11 and 12).

Every row whose detail is left open by the pictures or layout takes the reading of `kit/02-SUBJECT.md` ("Points the pictures do not settle") and is marked `[OPEN POINT]`.

## Global rules

- Start state: `camp_arrival` (Area 1, `[25.556, -1.2, 55.011]`).
- End state: `escape_canyon_mouth` (Area 9, `[4.589, -1.2, 28.553]`, terminal; the walk ends at the canyon mouth and does not go on to the camp, SP12).
- Danger (SP2): no health bar, no score, no game over. Every set-back flashes the picture for `0.5 s` (`danger.flashSeconds`), plays its cause cue (`U03`, `U04`, or `U05`), returns the walker to a state strictly before the obstacle with return cue `U06`, and keeps tools in hand or where they ride (mask in hand in the escape).
- Pick-up messages: floating words in warm white with soft dark shadow, no panel, never fixed to the screen, no sound (`messages.look`, `messages.sound = "none"`), sized to read at `1.5 m` (`messages.readDistanceM`).
- Dropped and unreachable tools: a reachable dropped tool shows its dropped words above it after `3 s` (`messages.dropSeconds`) until picked up; past `4 m` (`messages.dropFarM`) the same words show once at `1.5 m` reading distance in the direction of the thing, then fade. An unreachable tool (down the bridge shaft, behind a shut door or dropped slab, under escape sand, or inside after the tomb front falls) shows no dropped words (any showing clear at once) and returns automatically to its `returnsTo` after `8 s` (`messages.returnSeconds`) with no message.
- Picked up from the floor (addendum 006, rule 12): the key by cue `P24`, the brush by cue `H29`.
- No-message items: `the map`, `jars`, `coins`, `the gold scorpion jewel`.
- Way-forward gate (`messages.wayForward`): the sun disc will not turn in the tomb front door seal until `torch`, `prybar`, and `disc` are all with the walker (in a hand or where each rides; the torch standing in the iron stake holder at the door seal counts as with the walker), and the seal is brushed clear with `brush`.

---

## Area 1 · The dig camp (`camp`)

Pictures: `S01`, `S13b`. Floor level: `-1.2 m`. Optional: no.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `camp_arrival` | `[25.556, -1.2, 55.011]` | Start at outer edge of camp. Open crate holds torch, pry bar, sun disc; oil lamp burns on map table; brush is on walker's belt. | `read_map` (optional) -> `camp_map_read`; `take_camp_tools` -> `camp_tools_taken`; `leave_camp_early` (optional) -> `front_canyon_entry` | SP1, SP4. `[OPEN POINT]` Closed crate contents not settled; map drawing not settled. |
| `camp_map_read` | `[24.303, -1.2, 53.293]` | Walker has read/examined the map at the folding table. | `take_camp_tools` -> `camp_tools_taken` | SP4. `[OPEN POINT]` Map drawing not settled. |
| `camp_tools_taken` | `[22.987, -1.2, 54.946]` | Torch, pry bar, and sun disc (in left-hip satchel) taken from open crate; all three start messages cleared. | `light_torch_at_lamp` -> `camp_torch_lit` | SP3, SP15. |
| `camp_torch_lit` | `[24.795, -1.2, 52.949]` | Torch lit at burning oil lamp on map table. | `walk_to_canyon_mouth` -> `front_canyon_entry` | SP14. |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Lighting the torch at the camp oil lamp | Touch unlit torch to burning oil lamp on map table. | Torch catches fire and stays lit into the tomb. | SP14. |
| Closed camp crates (optional) | Lever closed crate lid with pry bar. | Crate lid opens. | `[OPEN POINT]` Contents not settled. |

### Pick-up messages

| Thing | Kind | Text | Shown when | Cleared when |
| --- | --- | --- | --- | --- |
| `torch` | `take` | `Take the torch.` | At start, floating beside torch in open crate. | Torch is picked up. |
| `prybar` | `take` | `Take the pry bar.` | At start, floating beside pry bar in open crate. | Pry bar is picked up. |
| `disc` | `take` | `Take the sun disc.` | At start, floating beside sun disc in open crate. | Sun disc is picked up. |

### Set-backs and creatures

- Set-backs: none.
- Creatures: none.

---

## Area 2 · The canyon and the tomb front (`front`)

Pictures: `S02`, `S13`. Floor level: `-1.2 m` (drift rises to `0 m` at threshold). Optional: no.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `front_canyon_entry` | `[4.589, -1.2, 28.553]` | Slot canyon mouth (20 m long, 2.5 m wide, 35-deg bend at 8 m; tomb front hidden until past bend). | `walk_canyon_to_door` -> `front_door_seal`; `return_to_camp_for_tools` (optional) -> `camp_arrival` | SP4, layout. |
| `front_door_seal` | `[0, -0.1, 1.1]` | At carved tomb front; door seal starts under sand (SP10); iron stake torch holder stands in drift beside door. | `brush_door_seal` (requires `brush`) -> `front_seal_cleared`; `return_to_camp_from_door` (optional) -> `camp_arrival` | SP1, SP10. `[OPEN POINT]` Point 16: exact placement of iron stake torch holder beside door seal is builder's to log. |
| `front_seal_cleared` | `[0, -0.1, 1.1]` | Sand brushed clear. Way forward stays shut until `torch`, `prybar`, and `disc` are all with walker (torch in door-seal iron holder counts as with walker). While a tool is missing the sun disc will not turn: the disc seats (cue `M01`) and knocks dead in its seat (cue `P05`); the message names the missing tool. | `fit_and_turn_sun_disc` (door-seal gate: requires `torch`, `prybar`, `disc`) -> `front_door_open`; `return_to_camp_for_missing_tool` (optional) -> `camp_arrival` | SP3, SP10, SP15. `[OPEN POINT]` Point 14: slab grind speed not settled (layout estimates 8 s). |
| `front_door_open` | `[0, -0.1, 1.1]` | Door slab has ground 3.2 m into floor with sun disc embedded (SP15); dark entry ramp opens ahead. As the top of the slab clears the doorway, stale cool air flows out past the walker for about three seconds; the torch flame leans outward and sand on the drift stirs (cue `M07`). | `enter_tomb_threshold` -> `ramp_top` | SP15. |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Tomb door and sun disc | Brush clears sand; both hands fit and turn sun disc (only turns when `torch`, `prybar`, `disc` are all with walker). | Sand clears; disc locks into socket and goes down with slab (SP15); slab grinds 3.2 m down into floor. | SP3, SP10, SP15. `[OPEN POINT]` Point 14 (slab speed), Point 16 (iron stake holder). |

### Pick-up messages

| Thing | Kind | Text | Shown when | Cleared when |
| --- | --- | --- | --- | --- |
| `torch` | `leftBehind` | `Your torch is still at the camp.` | Walker reaches shut door seal without having picked up torch. | Walker leaves door seal or picks up torch. |
| `prybar` | `leftBehind` | `Your pry bar is still at the camp.` | Walker reaches shut door seal without having picked up pry bar. | Walker leaves door seal or picks up pry bar. |
| `disc` | `leftBehind` | `Your sun disc is still at the camp.` | Walker reaches shut door seal without having picked up sun disc. | Walker leaves door seal or picks up sun disc. |
| `torch`, `prybar`, `disc`, `brush` | `wayForwardDropped` | `Pick up your torch.` / `Pick up your pry bar.` / `Pick up your sun disc.` / `Pick up your brush.` | Walker reaches door seal after picking up and dropping a required tool (or dropping brush) on the way; shown at 1.5 m reading distance in direction of tool. | Tool is picked up or auto-returns if unreachable. |

### Set-backs and creatures

- Set-backs: none.
- Creatures: none.

---

## Area 3 · The entry ramp (`ramp`)

Pictures: `S03`. Floor level: `0 m` sloping to `-3.5 m` over `28 m`. Optional: no.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `ramp_top` | `[0, 0, 0]` | Threshold at top of 28 m ramp. Starts dark; brazier and 3 wall torches unlit (SP5, SP14, SP17). Set-back point for dart trap (SP11). | `light_ramp_brazier` -> `ramp_brazier_lit`; `approach_dart_trap_unlit` (optional) -> `ramp_dart_trap` | SP4, SP5, SP11, SP14, SP17. `[OPEN POINT]` Point 16: at least one iron wall holder in area 3 placed and logged by builder. |
| `ramp_brazier_lit` | `[1, -0.62, -4.961]` | Tripod brazier burning; walker holds torch low to spot raised floor stone. | `approach_dart_trap` -> `ramp_dart_trap` | SP5, SP14. |
| `ramp_dart_trap` | `[0.45, -0.819, -6.549]` | Raised floor stone (0.12 m proud) between left/right wall rows of 6-7 dart holes. | `clear_dart_trap` (step past on left or press with pry bar) -> `ramp_past_trap`; `hit_by_dart` (set-back) -> `ramp_top` | SP11. `[OPEN POINT]` Point 14: dart flight speed is builder's starting value. |
| `ramp_past_trap` | `[-0.9, -0.974, -7.789]` | Safely past dart trap; descends ramp lighting 3 wall torches. | `light_ramp_torches_and_descend` -> `pillars_entry` | SP5. |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Dart trap | Foot or pry bar pressing raised floor stone. | Stone presses down ~0.05 m; darts cross corridor wall to wall; dart hit sets walker back to top of ramp. | SP11. `[OPEN POINT]` Point 14 (dart speed). |
| Lighting ramp brazier and wall torches | Lit torch touches unlit brazier or any of the 3 wall torches. | Fires catch and stay lit. | SP5, SP14. `[OPEN POINT]` Point 16 (wall holder). |

### Set-backs

| ID | Obstacle | Cause | From state | Return state | Return position | Cues | Resets / Persists |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sb_ramp_dart` | The dart trap (area 3) | `a dart` | `ramp_dart_trap` | `ramp_top` | `[0, 0, 0]` (top of ramp, on threshold) | `U03` / `U06` | Trap resets; lit fires stay lit; tools stay with walker. |

### Creatures

- Small scorpions (`ramp`): sit still until light comes, then scatter away from walker's light.

---

## Area 4 · The hall of pillars (`pillars`)

Pictures: `S04`. Floor level: `-3.5 m`. Optional: no.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `pillars_entry` | `[0, -3.5, -28]` | Tall 25 m x 10 m x 9 m hall. Starts dark except roof-hole sun shaft (SP5, SP17). Oil troughs in front of columns (SP7). | `light_pillars_oil_troughs` -> `pillars_lit` | SP4, SP5, SP7, SP17. `[OPEN POINT]` Point 16 (wall holder). |
| `pillars_lit` | `[-1.9, -3.5, -29.6]` | Fire burns around hall in both oil troughs. Four bronze mirrors on stands (SP7); optional treasury doorway off right trough gap at z -39.75. | `align_four_mirrors` -> `pillars_mirrors_aligned`; `enter_treasury_before_mirrors` (optional) -> `treasury_entry` | SP7. `[OPEN POINT]` Point 14 (fire race speed; layout estimate 6 s). |
| `pillars_mirrors_aligned` | `[0, -3.5, -51.5]` | Sun beam hits gold sun seal. When the beam reaches the seal it glows; the seam between the two leaves cracks open and dust falls from it (cue `M13`); then the leaves slide apart 1.4 m each into the wall (cue `M14`; SP4). The gold seal stays whole. | `cross_pillars_far_door` -> `bridge_near_ledge`; `enter_treasury_after_mirrors` (optional) -> `treasury_entry` | SP4, SP7. `[OPEN POINT]` Point 14 (mirror/door speeds; layout estimate 6 s). |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Hall of pillars oil troughs | Lit torch touched to oil trough. | Fire races around hall along troughs in front of columns. | SP7. `[OPEN POINT]` Point 14 (fire speed). |
| Mirrors, sunlight and sealed door | Walker turns 4 bronze mirrors on stands. | Sun beam jumps mirror to mirror onto seal; seal glows; two far door leaves slide apart 1.4 m each. | SP4, SP7. `[OPEN POINT]` Point 14 (mirror/door speeds). |

### Set-backs and creatures

- Set-backs: none.
- Creatures: small scorpions (`pillars`) scatter away from walker's light.

---

## Area 4a · The side room / treasury (`treasury`, optional)

Pictures: `S05`. Floor level: `-3.5 m`. Optional: yes (leaves and returns to Hall of Pillars at `[0, -3.5, -39.75]`).

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `treasury_entry` | `[5.3, -3.5, -39.75]` | Low 6 m x 5 m x 2.6 m side room (SP4). Starts dark (SP5); chest shut (SP8); carved wall dust-covered (SP8). Small scorpions and scarabs scatter from light. Loose jars (breakable when thrown) and coins. | `pry_treasury_chest` (optional, requires `prybar`) -> `treasury_chest_opened`; `brush_treasury_wall_first` (optional, requires `brush`) -> `treasury_wall_cleared`; `exit_treasury_to_hall` (optional) -> `pillars_lit` | SP1, SP4, SP5, SP8. `[OPEN POINT]` Point 16 (wall holder), Point 17 (scarabs count/placement/timing). |
| `treasury_chest_opened` | `[10, -3.5, -40.162]` | Chest pried open; gold scorpion jewel taken (SP8). | `brush_treasury_wall` (optional, requires `brush`) -> `treasury_wall_cleared`; `exit_treasury_after_chest` (optional) -> `pillars_lit` | SP8. |
| `treasury_wall_cleared` | `[7.6, -3.5, -41.45]` | Dust brushed off carved and painted relief showing what waits ahead (SP8). | `exit_treasury_complete` -> `pillars_lit` | SP8. |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Treasury chest lid | Pry bar levers shut chest lid. | Lid tips back, revealing gold scorpion jewel. | SP8. |
| Hidden carved wall drawing | Brush clears dust off carved wall. | Carved and painted relief of what waits ahead is revealed. | SP8. |
| Loose treasury jars, coins, and heaped treasure (optional) | Hand reaches into heaped gold vessels/bangles/beads (cue `P22`) or picks up/throws loose clay jars and coins. | Heaped treasure shifts (cue `P22`); thrown jars break; no pick-up messages. A clay jar struck with the pry bar breaks where it stands (cue `P10`), and its shards scatter and settle (cue `P11`). One of the three large clay jars, struck hard with the pry bar or tipped over, breaks and spills old dry grain across the floor (cue `P12`). When a thing is pulled out of a heap or thrown into it, part of the heap slides a little and settles (cue `P23`). | `[OPEN POINT]` Which of the three large clay jars holds the grain (cue `P12`) is the builder's, logged (addendum 006, rule 11). |

### Set-backs and creatures

- Set-backs: none.
- Small scorpions (`treasury`): 3 (two on floor, one on chest in S05); sit still until light reaches them, then scatter away from light.
- Scarabs (`treasury`, cue `C02`): real-size, dark and shining, a few at a time; sit still until light reaches them, then run for cracks and under things, never onto walker. `[OPEN POINT]` Point 17: exact count, placement, and timing are builder's to log.

---

## Area 5 · The blade bridge (`bridge`)

Pictures: `S06`. Floor level: `-3.5 m` (shaft floor `-15.5 m`). Optional: no.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `bridge_near_ledge` | `[0, -3.5, -55.0]` | Near ledge of 11 m x 5.5 m shaft chamber. Starts dark, bridge swung away (SP1, SP5, SP14). Four half-moon blades swing out of step on chain pairs (SP9). Set-back point (SP11). | `light_bridge_oil_basin` -> `bridge_lit`; `pull_bridge_chain_dark` (optional) -> `bridge_extended` | SP1, SP4, SP5, SP9, SP11, SP14. `[OPEN POINT]` Point 16 (wall holder on each ledge). |
| `bridge_lit` | `[-1.75, -3.5, -55.2]` | Near oil basin, left-wall oil gutter, and both far-ledge fire bowls burning (SP14). | `pull_bridge_chain` -> `bridge_extended` | SP14. `[OPEN POINT]` Point 14 (gutter fire speed; layout estimate 4 s). |
| `bridge_extended` | `[0, -3.5, -56.0]` | Rail-less stone bridge swung into place across shaft beneath 4 swinging blades. | `step_onto_bridge` -> `bridge_crossing` | SP1, SP9. `[OPEN POINT]` Point 14 (bridge swing and blade speeds). |
| `bridge_crossing` | `[0, -3.5, -59.0]` | Crossing narrow span, timing each step between blades 1 to 4. | `reach_far_ledge` -> `bridge_far_ledge`; `hit_by_blade` (set-back) -> `bridge_near_ledge`; `fall_from_bridge` (set-back) -> `bridge_near_ledge` | SP9, SP11. `[OPEN POINT]` Point 14 (blade speeds). |
| `bridge_far_ledge` | `[0, -3.5, -63.5]` | Far ledge with 2 fire bowls, gilded surround, sun disc, 2 pillars, and open doorway straight into key room (SP19). | `enter_keyroom_doorway` -> `keyroom_entry` | SP19. `[OPEN POINT]` Point 16 (far-ledge wall holder). |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Bridge oil basin, gutter and fire bowls | Lit torch touched to near-ledge oil basin. | Fire runs along left-wall oil gutter and far-ledge floor channel to light both far fire bowls. | SP14. `[OPEN POINT]` Point 14 (gutter speed). |
| Bridge and pull chain | Walker pulls chain on near ledge. | Stone bridge swings into place across shaft. | SP1. `[OPEN POINT]` Point 14 (bridge swing speed; layout estimate 6 s). |
| Swinging half-moon blades | Always swinging out of step on way in. | Four half-moon blades on chain pairs swing across span; hit sets walker back to near ledge. | SP9. `[OPEN POINT]` Point 14 (blade speeds/phases). |
| A tool falls down the shaft under the blade bridge | A tool falls down the shaft under the blade bridge. | The fall is silent; the landing is the thing's own dropped-on-stone cue (`H13`, `H21`, `P06`, `P21` or `P27`), placed at the shaft floor of `world/layout.json` and as late as the fall takes. | — |

### Set-backs

| ID | Obstacle | Cause | From state | Return state | Return position | Cues | Resets / Persists |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sb_bridge_blade` | The blade bridge (area 5) | `a blade on the bridge` | `bridge_crossing` | `bridge_near_ledge` | `[0, -3.5, -55.0]` (near ledge) | `U03` / `U06` | Walker returned to near ledge; bridge stays extended; fires stay lit. |
| `sb_bridge_fall` | The blade bridge (area 5) | `a fall from the bridge` | `bridge_crossing` | `bridge_near_ledge` | `[0, -3.5, -55.0]` (near ledge) | `U05` / `U06` | Walker returned to near ledge; bridge stays extended; fires stay lit; dropped tool in shaft returns after 8 s. |

### Creatures

- Small scorpions (`bridge`): scatter away from walker's light.

---

## Area 6 · The key room (`keyroom`)

Pictures: `S07`. Floor level: `-3.5 m`. Optional: no.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `keyroom_entry` | `[0, -3.5, -65.0]` | 4 m x 4 m x 3 m room entered straight from far ledge (SP4, SP19). Starts dark with 2 unlit wall torches (SP5). Spiked ceiling at rest (spike tips 2.4 m above floor); key on pedestal; 2 bronze gears in left wall recess. Set-back point. | `take_key_from_pedestal` -> `keyroom_trap_active` | SP4, SP5, SP19. `[OPEN POINT]` Point 16 (wall holder). |
| `keyroom_trap_active` | `[-0.5, -3.5, -67.2]` | Key lifted (rides in left-hip satchel); entry slab (2.2 m) and far slab (2.0 m) drop shut; gears turn; spiked ceiling descends (catches standing walker at 1.65 m eye height after 0.75 m travel; ~20 s planning number). As the key comes off, the top stone of the pedestal sinks a few centimetres with a stone click (cue `M21`); then both slabs drop (cue `M22`) and the ceiling starts (cue `M23`). After a ceiling set-back the top stone is up again with the key on it. | `jam_gears_with_prybar` (requires `prybar`) -> `keyroom_unlocked`; `caught_by_spiked_ceiling` (set-back) -> `keyroom_entry` | SP16. `[OPEN POINT]` Point 14 (ceiling descent speed; planning number ~20 s). `[OPEN POINT]` Depth the top stone of the pedestal sinks (a few centimetres, cue `M21`) is the builder's number, logged (addendum 006, rule 11). |
| `keyroom_unlocked` | `[0, -3.5, -69.5]` | Pry bar jammed into gears: ceiling stops where it is, both slabs lift and lock open (including for escape), and pry bar comes free for walker to take back (SP16, manager ruling Dec 2, 2026). Once both slabs have locked open the walker pulls the pry bar out of the gears (cue `M35`, in place of `H07` and `H14`). | `enter_gallery` -> `gallery_entry` | SP16. |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Spiked ceiling and drop doors | Key lifted from pedestal; then pry bar jammed into left-wall gears. | Lifting key drops both slabs and starts ceiling descending; jamming gears stops ceiling, lifts and locks both slabs open (far door and entry slab at z -65.85: cues `M26`, `M06`), and frees pry bar from the bronze gears for walker to take back (cue `M35`, in place of `H07` and `H14`). | SP16. `[OPEN POINT]` Point 14 (descent and door lift speeds). |

### Set-backs

| ID | Obstacle | Cause | From state | Return state | Return position | Cues | Resets / Persists |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sb_keyroom_ceiling` | The key room (area 6) | `the spiked ceiling` | `keyroom_trap_active` | `keyroom_entry` | `[0, -3.5, -65.0]` (key room door, far ledge side) | `U04` / `U06` | Unique exception: room resets as first found (both slabs up, ceiling at rest, key back on pedestal, gears free, pry bar on belt loop). Lit wall torches stay lit. |

### Pick-up messages and creatures

- Key (`neededLater`, no start message): `Pick up the key.` after 3 s on reachable ground (or once at 1.5 m reading distance past 4 m); auto-returns to left-hip satchel after 8 s if unreachable, with no message.
- Small scorpions (`keyroom`): scatter away from walker's light.

---

## Area 7 · The gallery of kings (`gallery` + `scorpion`)

Pictures: `LOOK`, `S08`, `S09`, `T-D`, `T-E`, `T-G`, `T-H`. Floor level: `-3.5 m`. Optional: no.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `gallery_entry` | `[0, -3.5, -70.2]` | Door from key room. 34.3 m x 8.8 m x 6.5 m hall with 8 standing gold kings on plinths per side (SP4, SP6; King 3 leans 18 deg on broken plinth). Starts dark (SP5); 16 wall torches lit only by touch (SP18). Giant scorpion waits in dark end bay (SP13). Set-back point. | `walk_gallery_lighting_torches` -> `gallery_approaching` | SP4, SP5, SP6, SP13, SP18. `[OPEN POINT]` Point 5 (far eight kings arrangement chosen and logged by builder), Point 16 (wall holder). |
| `gallery_approaching` | `[-2.6, -3.5, -91.35]` | Advancing down gallery lighting wall torches as sand trickles from ceiling crack. | `trigger_scorpion_emergence` -> `gallery_scorpion_fight` | SP13, SP18. |
| `gallery_scorpion_fight` | `[0, -3.5, -96.0]` | Giant scorpion emerges when right pillar 7 torch is lit OR walker passes z = -94.85 (whichever comes first) to within striking reach of `[0, -3.5, -96.0]`. When it comes within reach and spreads its claws, and again each time it squares up after a miss, it gives a dry rattling hiss made by its plates, not a voice (cue `C07`). | `defeat_scorpion` (requires `prybar`) -> `gallery_scorpion_defeated`; `struck_by_scorpion` (set-back) -> `gallery_entry` | SP2, SP13. `[OPEN POINT]` Point 14 (scorpion walk/strike speeds). |
| `gallery_scorpion_defeated` | `[0, -3.5, -103.5]` | Giant scorpion fallen after 3 or 4 pry bar hits (seeded). For a few seconds after it falls its claws and tail tick on the stone, slower each time; then it is still (cue `C13`). It does not get up. Walker may light remaining torches (pillars 8-9). | `enter_burial_chamber` -> `burial_entry` | SP18. |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Sixteen gallery wall torches | Lit torch touches each wall torch (pillars 2-9 left and right). | Each touched torch catches and stays lit; none catches by itself (SP18). Lighting right pillar 7 also triggers scorpion emergence. | SP5, SP18. `[OPEN POINT]` Point 16 (wall holder). |

### Set-backs

| ID | Obstacle | Cause | From state | Return state | Return position | Cues | Resets / Persists |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sb_gallery_scorpion` | The scorpion (area 7) | `the scorpion's strike` | `gallery_scorpion_fight` | `gallery_entry` | `[0, -3.5, -70.2]` (gallery door from key room) | `U03` / `U06` | Scorpion resets whole in dark end bay; prior hits cleared; emerges again when walker next passes z -94.85. Lit torches stay lit. |

### Creatures

- Giant scorpion (`scorpion`): waits in dark end bay (cue `C06`: low clicks, plates shifting); emerges when right pillar 7 torch is lit or walker passes z = -94.85; walks on 8 legs throwing up dust; spreads claws; lifts tail before each strike; strikes with tail; backs away from fire; falls after 3 or 4 pry bar hits (seeded). Never shows health bar/number, never ends experience, never glows, never returns in escape, never roars/screams.
- Small scorpions (`gallery`): scatter away from walker's light.

---

## Area 8 · The burial chamber (`burial`)

Pictures: `S10`, `S11`, `T-F`. Floor level: `-3.5 m` (raised sarcophagus floor `-3.0 m`). Optional: no.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `burial_entry` | `[0, -3.5, -104.5]` | 6.25 m x 7.5 m x 4.2 m chamber on one floor level (SP4) with gold walls, star ceiling, black granite sarcophagus (1.5 m x 2.75 m x 1.0 m), heaped treasure, 2 short fire troughs, back-wall oil channel. Starts dark (SP5). Small scorpions and scarabs scatter. | `light_burial_oil_channel` -> `burial_lit` | SP4, SP5. `[OPEN POINT]` Point 11 (dark heaps beside platform: coins or rubble has no ruling), Point 16 (standing iron holder beside sarcophagus), Point 17 (scarabs count/placement/timing). |
| `burial_lit` | `[-0.25, -3.5, -105.375]` | Both short fire troughs and back-wall oil channel ablaze. | `unlock_sarcophagus` (requires `key`) -> `burial_unlocked` | SP5. `[OPEN POINT]` Point 14 (oil fire race speed; layout estimate 5 s). |
| `burial_unlocked` | `[0, -3.0, -108.438]` | Key taken from satchel and turned in lock at foot of sarcophagus. Torch set in standing iron holder; pry bar on belt loop. | `push_sarcophagus_lid` -> `burial_lid_open` | `[OPEN POINT]` Point 16 (standing iron holder placement). |
| `burial_lid_open` | `[-1.312, -3.0, -110.25]` | Granite lid pushed aside about half its width with both hands, exposing wrapped body with life-size gold burial mask. When the lid has gone about half its width it stops with one deep knock and grit settles along the rim (cue `M36`); a breath of old air and fine dust lifts out of the open half of the box and hangs in the firelight (cue `M34`). The lid stays on the box. | `lift_burial_mask` -> `escape_burial_start` | SP4. |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Burial chamber oil channel and fire troughs | Lit torch touched to short fire trough / oil channel. | Fire races around chamber and blazes. | SP5. `[OPEN POINT]` Point 14 (fire speed). |
| Sarcophagus lock and lid | Key turned in lock; then both hands push lid. | Lock opens; granite lid slides aside about half its width. | SP4. `[OPEN POINT]` Point 16 (standing iron holder). |
| The collapse | Lifting the gold burial mask off the body. | Floor shudders, sand pours through seams, cracks run up walls; starts escape sequence through areas 8, 7, 6, 5, 4, 3, 2 (SP12). | SP12. `[OPEN POINT]` Point 14 (collapse and sand rise speeds). |
| Burial chamber heaped treasure and gold vessels (optional) | Hand reaches into heaped treasure along both side walls (cue `P22`) or picks up/drops loose gold cups, bowls, or ornaments (cues `P20`, `P21`). | Heaped treasure shifts (cue `P22`); loose gold vessels and ornaments can be picked up/dropped (cues `P20`, `P21`); no pick-up messages. When a thing is pulled out of a heap or thrown into it, part of the heap slides a little and settles (cue `P23`). | `[OPEN POINT]` Point 11 (dark heaps beside platform: coins or rubble). |

### Pick-up messages and creatures

- Gold burial mask (`neededLater`, no start message): `Pick up the mask.` after 3 s on reachable ground (or once at 1.5 m reading distance past 4 m); auto-returns to walker's hand after 8 s if unreachable (e.g. under rising sand), with no message.
- Small scorpions (`burial`): scatter away from walker's light.
- Scarabs (`burial`, cue `C02`): real-size, dark and shining, a few at a time; run for cracks and under things when lit, never onto walker. `[OPEN POINT]` Point 17.

---

## Area 9 · The escape (`escape`)

Pictures: `S12`, `S13`, `S13b`. Floor level: `-3.5 m` up ramp to `0 m`, down drift to `-1.2 m`. Optional: no.

Active set-back point rule: each of the 6 interior rooms is one obstacle with one set-back point (its entry point going out). Passing a room's point going out advances the active set-back point and it never moves back. Keeping moving toward the exit is never caught; stopping or turning back lets sand close over eyes (~20 s standing planning time) or breaks the bridge span under the walker. Outside the tomb doorway nothing catches the walker.

### States

| State ID | Position | Description | Acts to move on | Settled / Open points |
| --- | --- | --- | --- | --- |
| `escape_burial_start` | `[-1.312, -3.0, -111.125]` | Mask in main hand; floor shudders; collapse starts. Set-back point for burial chamber. | `run_out_of_burial` -> `escape_burial_run` | SP2, SP12. `[OPEN POINT]` Point 14 (sand rise rate, ~20 s standing planning number). |
| `escape_burial_run` | `[0, -3.5, -107.375]` | Running out of burial chamber as sand rises. | `exit_burial_to_gallery` -> `escape_gallery_start`; `caught_by_sand_burial` (set-back) -> `escape_burial_start` | SP2, SP12. |
| `escape_gallery_start` | `[0, -3.5, -104.5]` | Gallery doorway from burial chamber. Set-back point for gallery. No scorpion returns. | `run_gallery_escape` -> `escape_gallery_run` | SP2, SP12. |
| `escape_gallery_run` | `[-1.2, -3.5, -96.0]` | Running down collapsing gallery; kings topple (way round left open), 5+ sand streams, ~5 ceiling chunks fall; nothing lands on walker. | `reach_escape_keyroom` -> `escape_keyroom_start`; `caught_by_sand_gallery` (set-back) -> `escape_gallery_start` | SP2, SP12. |
| `escape_keyroom_start` | `[0, -3.5, -70.0]` | Key room far door. Both doors stand locked open, ceiling stays jammed. Set-back point for key room. | `run_keyroom_escape` -> `escape_keyroom_run` | SP2, SP12, SP16. |
| `escape_keyroom_run` | `[0, -3.5, -68.0]` | Running through open key room as sand rises. | `reach_escape_bridge` -> `escape_bridge_start`; `caught_by_sand_keyroom` (set-back) -> `escape_keyroom_start` | SP2, SP12. |
| `escape_bridge_start` | `[0, -3.5, -65.0]` | Far-ledge doorway of bridge room. Set-back point for bridge room (ledges and span). Bridge whole; 4 blades hang ready to fall ahead of walker. | `run_bridge_ledge` -> `escape_bridge_ledge_run` | SP2, SP12. `[OPEN POINT]` Point 14 (blade-drop timing before walker reaches each). |
| `escape_bridge_ledge_run` | `[0, -3.5, -64.0]` | Crossing bridge ledge where rising sand can catch a stopped/reversing walker. | `run_onto_breaking_bridge` -> `escape_bridge_span_run`; `caught_by_sand_bridge_ledge` (set-back) -> `escape_bridge_start` | SP2, SP12. |
| `escape_bridge_span_run` | `[0, -3.5, -59.5]` | Crossing bridge span; 4 blades fall into shaft ahead (no blade strikes); span breaks piece by piece behind walker. Stopping/turning back causes a fall. | `reach_escape_pillars` -> `escape_pillars_start`; `fall_from_breaking_bridge` (set-back) -> `escape_bridge_start` | SP2, SP12. `[OPEN POINT]` Point 14 (span break timing). |
| `escape_pillars_start` | `[0, -3.5, -53.0]` | Hall of pillars far door. Set-back point for hall of pillars. | `run_pillars_escape` -> `escape_pillars_run` | SP2, SP12. `[OPEN POINT]` Which columns fall and where they land (aisle kept passable) is builder's to choose and log. |
| `escape_pillars_run` | `[0, -3.5, -40.0]` | Running up hall of pillars as columns fall beside passable aisle. | `reach_escape_ramp` -> `escape_ramp_start`; `caught_by_sand_pillars` (set-back) -> `escape_pillars_start` | SP2, SP12. |
| `escape_ramp_start` | `[0, -3.5, -28.0]` | Foot of entry ramp. Set-back point for ramp. | `run_up_ramp_escape` -> `escape_ramp_run` | SP2, SP12. |
| `escape_ramp_run` | `[0, -1.75, -14.0]` | Climbing 3.5 m over 28 m against pouring sand. | `exit_tomb_doorway` -> `escape_tomb_front`; `caught_by_sand_ramp` (set-back) -> `escape_ramp_start` | SP2, SP12. |
| `escape_tomb_front` | `[0.043, -1.2, 16.882]` | Outside doorway at night; nothing catches walker. Tomb front follows walker (not a clock), collapses and chokes doorway with boulders (S13) without shutting him in. | `walk_to_canyon_mouth_end` -> `escape_canyon_mouth` | SP12. |
| `escape_canyon_mouth` | `[4.589, -1.2, 28.553]` | Terminal state. Standing at canyon mouth under stars, gold burial mask in main hand, looking out over open sand to the burning camp oil lamp (`S13b`). Walk ends here. | *(terminal)* | SP4, SP12. |

### Mechanisms

| Mechanism | Trigger | What it changes | Settled / Open points |
| --- | --- | --- | --- |
| Rising sand and falling tomb debris | Lifting mask; sand gains when walker stops or turns back. | Sand rises toward eye height; kings/columns/ceiling chunks fall with aisle kept passable and nothing landing on walker. | SP2, SP12. `[OPEN POINT]` Point 14 (rise/fall speeds); which columns fall in hall of pillars. |
| Breaking bridge and falling blades | Walker crossing bridge in escape. | Four blades drop into shaft ahead of walker; span breaks piece by piece from far-ledge end behind walker. | SP2, SP12. `[OPEN POINT]` Point 14 (blade-drop and break-away timing). |
| Tomb front collapse | Walker's position clearing doorway (never a clock). | Tomb front collapses into ~20-boulder heap sealing doorway as walker gets out into court (`S13`). | SP12. |

### Set-backs

| ID | Obstacle | Cause | From state | Return state | Return position | Cues | Resets / Persists |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sb_escape_burial` | Escape: burial chamber | `the rising sand in the escape: the burial chamber` | `escape_burial_run` | `escape_burial_start` | `[-1.312, -3.0, -111.125]` | `U04` / `U06` | Collapse restarts from first shudder; mask in hand. |
| `sb_escape_gallery` | Escape: gallery | `the rising sand in the escape: the gallery` | `escape_gallery_run` | `escape_gallery_start` | `[0, -3.5, -104.5]` | `U04` / `U06` | Gallery sand and falling kings/chunks reset to entry state; mask in hand. |
| `sb_escape_keyroom` | Escape: key room | `the rising sand in the escape: the key room` | `escape_keyroom_run` | `escape_keyroom_start` | `[0, -3.5, -70.0]` | `U04` / `U06` | Key room sand resets; both doors stay locked open; mask in hand. |
| `sb_escape_bridge_sand` | Escape: bridge room (either ledge) | `the rising sand in the escape: the bridge room` | `escape_bridge_ledge_run` | `escape_bridge_start` | `[0, -3.5, -65.0]` | `U04` / `U06` | Bridge whole again, 4 blades hanging again, sand resets; mask in hand. |
| `sb_escape_bridge_fall` | Escape: bridge room (on span) | `the bridge breaking away under a walker who stops or turns back on it in the escape` | `escape_bridge_span_run` | `escape_bridge_start` | `[0, -3.5, -65.0]` | `U05` / `U06` | Bridge whole again, 4 blades hanging again; mask in hand. |
| `sb_escape_pillars` | Escape: hall of pillars | `the rising sand in the escape: the hall of pillars` | `escape_pillars_run` | `escape_pillars_start` | `[0, -3.5, -53.0]` | `U04` / `U06` | Pillars sand and falling columns reset to entry state; mask in hand. |
| `sb_escape_ramp` | Escape: entry ramp | `the rising sand in the escape: the ramp` | `escape_ramp_run` | `escape_ramp_start` | `[0, -3.5, -28.0]` | `U04` / `U06` | Ramp sand resets to entry state; mask in hand. |

### Creatures

- None in the escape (giant scorpion does not return, per `creatures.scorpion.never`).

# Desert Tomb Expedition — Cut List (Phase 1, Grid Timing)

Source of truth for data: `cut/cut-list.json`, checked against `config/showcase.json`.
Status: laid on the marked music grid until Brandon's royalty-free music file arrives (`music.file` reads `"None yet"`).

## Timing grid and whole-bar math

From `config/showcase.json` (`film` and `music.grid`):

- `music.grid.bpm`: 120 BPM
- `music.grid.beatsPerBar`: 4 beats per bar (4/4)
- Seconds per beat: 60 / 120 = 0.5 s
- Seconds per bar: 0.5 s × 4 = 2.0 s
- `film.fps`: 30 fps → 60 frames per bar
- `film.minShotSeconds`: 2 s (1 whole bar minimum per shot)
- `film.bodySeconds`: 165 s
- `film.maxSeconds`: 180 s (With Prompt cut, prompt opening included)
- Maximum prompt opening: `film.maxSeconds - film.bodySeconds` = 180 - 165 = 15 s

Reconciliation with whole bars:

- `film.timing` in `config/showcase.json` sums to 165 s across `m1`–`m9` plus `ending`.
- At 2.0 s per bar, 165 s is 82.5 bars, which is not a whole number of bars because `m9` is 19 s (9.5 bars), while `m1`–`m8` and `ending` are exact multiples of 2.0 s.
- Keeping every shot in whole bars and keeping the body at or under `film.bodySeconds` (165 s) sets `m9` to 9 whole bars (18.0 s) instead of 9.5 bars (19 s).
- Body total: 82 whole bars = 164.0 s = 4,920 frames at 30 fps (<= 165 s `film.bodySeconds`).
- With Prompt cut maximum: 164.0 s + 15.0 s = 179.0 s (<= 180 s `film.maxSeconds`).
- Every cut lands on a whole-bar boundary; every shot is at least 1 bar (2.0 s >= `film.minShotSeconds`).
- When Brandon's music file arrives, the track will be mapped with `beat-sync` and the cut re-timed in whole bars of the real track.

## Moment summary

| Moment | Timing ID | Outline moment | Config starting s | Cut bars | Cut s | Time range (s) | Music hit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `m1` | The camp at sunset, tools picked up. | 16 | 8 | 16.0 | 0.0–16.0 | the torch catches at the camp's oil lamp (bar 7, 12.0 s) |
| 2 | `m2` | The canyon opens onto the tomb front and the slab grinds down. | 18 | 9 | 18.0 | 16.0–34.0 | the slab starts down (bar 15, 28.0 s) |
| 3 | `m3` | Darts cross the corridor in torchlight. | 12 | 6 | 12.0 | 34.0–46.0 | the darts cross the corridor (bar 21, 40.0 s) |
| 4 | `m4` | Fire races around the hall of pillars. | 16 | 8 | 16.0 | 46.0–62.0 | the oil catches and the fire starts to run (bar 27, 52.0 s) |
| 5 | `m5` | The light beam jumps mirror to mirror. | 14 | 7 | 14.0 | 62.0–76.0 | the beam reaches the door seal (bar 36, 70.0 s) |
| 6 | `m6` | The walk across the blade bridge. | 18 | 9 | 18.0 | 76.0–94.0 | a blade passes just behind the walker (bar 45, 88.0 s) |
| 7 | `m7` | Gold faces come out of the dark, then the scorpion. | 26 | 13 | 26.0 | 94.0–120.0 | the scorpion comes out (bar 55, 108.0 s) |
| 8 | `m8` | The burial chamber blazes and the mask is lifted. | 20 | 10 | 20.0 | 120.0–140.0 | the oil catches and the chamber blazes (bar 63, 124.0 s; strongest event) |
| 9 | `m9` | The run out, and the stars. (run out) | 19 | 9 | 18.0 | 140.0–158.0 | the tomb front falls and seals (bar 77, 152.0 s) |
| 9 | `ending` | The run out, and the stars. (ending) | 6 | 3 | 6.0 | 158.0–164.0 | none; the picture holds (bars 80–82, 158.0–164.0 s) |
| Total | body | Moments 1–9 and ending | 165 | 82 | 164.0 | 0.0–164.0 | 4,920 frames at 30 fps |

## Pick-up message rule

- First pick-up message: `"Take the torch."` (`messages.items[0].take`).
- Appears once, in Moment 1, Shot `m1-s2` (4.4 s–6.8 s of the body; 0.4 s–2.8 s within the shot), clearing as the performer lifts the torch.
- Look (`messages.look`): plain serif letters in warm white with a soft dark shadow, and no panel, box, tag, card, underline, arrow, glow, or icon.
- No other words appear in the body.

## Shot list (32 shots, 82 whole bars, 164.0 s)

| # | Shot ID | Moment | Unit | Picture | Bars | Seconds | Range (s) | Frames | What the performer does | Hit / Overlay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `m1-s1` | 1 | `camp` | `S01` | 2 | 4.0 | 0.0–4.0 | 0–119 | Frame 0 opens on the dig camp at sunset with no fade-in or title card. Inside the 3 s hook window, wind moves the tent canvas, sand drifts low across the dunes, and the performer turns toward the open straw-lined crate. | Hook window (<= 3 s) |
| 2 | `m1-s2` | 1 | `hands` | `T-A` | 2 | 4.0 | 4.0–8.0 | 120–239 | Performer steps to the open crate, sees the first pick-up message floating beside the unlit torch, and lifts the torch into the left hand; the words clear as it is taken. | Message once: "Take the torch." (4.4–6.8 s) |
| 3 | `m1-s3` | 1 | `hands` | `T-B` | 1 | 2.0 | 8.0–10.0 | 240–299 | Performer lifts the iron pry bar from the open crate with the right hand and slips it into the belt loop. | — |
| 4 | `m1-s4` | 1 | `hands` | `T-C` | 1 | 2.0 | 10.0–12.0 | 300–359 | Performer lifts the bronze sun disc from the crate in two hands and stows it in the canvas satchel on the left hip (SP15). | — |
| 5 | `m1-s5` | 1 | `camp` | `S01` | 2 | 4.0 | 12.0–16.0 | 360–479 | Performer turns to the folding map table, touches the torch head to the lit oil lamp flame so the torch catches fire (SP14), and turns toward the slot canyon. | Hit: the torch catches at the camp's oil lamp |
| 6 | `m2-s1` | 2 | `front` | `S02` | 3 | 6.0 | 16.0–22.0 | 480–659 | Performer walks around the bend of the narrow slot canyon with the lit torch held forward, revealing the sand-filled court and carved sandstone tomb front. | — |
| 7 | `m2-s2` | 2 | `front` | `S02` | 3 | 6.0 | 22.0–28.0 | 660–839 | Performer sets the torch in the iron holder, brushes sand clear of the door seal (SP10), lifts the bronze sun disc from the satchel, seats it into the socket (SP3, SP15), and turns it. | — |
| 8 | `m2-s3` | 2 | `front` | `S02` | 3 | 6.0 | 28.0–34.0 | 840–1019 | Performer steps back as the stone door slab grinds straight down into the floor carrying the sun disc with it (SP15), takes the torch back from the holder, and faces the dark doorway. | Hit: the slab starts down |
| 9 | `m3-s1` | 3 | `ramp` | `S03` | 3 | 6.0 | 34.0–40.0 | 1020–1199 | Performer descends the dark painted entry ramp, lights the unlit brazier and wall torches (SP5, SP14), and lowers the torch to spot the raised floor stone. | — |
| 10 | `m3-s2` | 3 | `ramp` | `S03` | 3 | 6.0 | 40.0–46.0 | 1200–1379 | Performer presses the raised floor stone with the pry bar from a step back; darts cross the corridor through the torchlight and dust, and the performer steps cleanly past. | Hit: the darts cross the corridor |
| 11 | `m4-s1` | 4 | `pillars` | `S04` | 3 | 6.0 | 46.0–52.0 | 1380–1559 | Performer enters the dark hall of pillars lit only by the roof sun shaft (SP17), approaches the stone oil trough in front of the columns (SP7), and lowers the lit torch to the oil. | — |
| 12 | `m4-s2` | 4 | `pillars` | `S04` | 5 | 10.0 | 52.0–62.0 | 1560–1859 | Performer pulls the torch back and pans steadily along the hall as fire races down the oil troughs, lighting the painted gilded columns, hanging dust, and four bronze mirrors. | Hit: the oil catches and the fire starts to run |
| 13 | `m5-s1` | 5 | `pillars` | `S04` | 4 | 8.0 | 62.0–70.0 | 1860–2099 | Performer turns the bronze mirrors on their stands (SP7) and follows with the head as the shaft of sunlight jumps mirror to mirror across the fire-lit hall. | — |
| 14 | `m5-s2` | 5 | `pillars` | `S04` | 3 | 6.0 | 70.0–76.0 | 2100–2279 | Performer aligns the fourth mirror onto the gold sun seal of the far door; the seal glows bright and the two tall stone leaves slide apart into the wall (SP4). | Hit: the beam reaches the door seal |
| 15 | `m6-s1` | 6 | `bridge` | `S06` | 3 | 6.0 | 76.0–82.0 | 2280–2459 | Performer lights the near-ledge oil basin so fire runs along the wall gutter to light the two far fire bowls (SP14), pulls the chain to swing the stone bridge into place (SP1), and glances once down into the shaft. | — |
| 16 | `m6-s2` | 6 | `bridge` | `S06` | 3 | 6.0 | 82.0–88.0 | 2460–2639 | Performer steps out onto the narrow rail-less stone bridge, timing each stride between the four swinging half-moon blades on pairs of chains (SP9). | — |
| 17 | `m6-s3` | 6 | `bridge` | `S06` | 3 | 6.0 | 88.0–94.0 | 2640–2819 | Performer clears the final swinging blade as it sweeps close behind, steps onto the far ledge between the burning fire bowls, and heads through the open gilded doorway (SP19). | Hit: a blade passes just behind the walker |
| 18 | `m7-s1` | 7 | `gallery` | `S08` | 2 | 4.0 | 94.0–98.0 | 2820–2939 | Performer enters the dark gallery of kings and lights the first wall torches by touch (SP5, SP18), bringing the empty aisle, gilded pillars, and star ceiling out of black. | — |
| 19 | `m7-s2` | 7 | `gallery` | `T-D` | 2 | 4.0 | 98.0–102.0 | 2940–3059 | Performer walks down the aisle lighting near pillar torches as standing gold king statues on plinths (SP6) catch the firelight and emerge face by face from the dark. | — |
| 20 | `m7-s3` | 7 | `gallery` | `T-E` | 1 | 2.0 | 102.0–104.0 | 3060–3119 | Performer advances past the mid-hall pillars, glancing across the further row of gold kings gleaming in hanging dust and flame. | — |
| 21 | `m7-s4` | 7 | `gallery` | `LOOK` | 2 | 4.0 | 104.0–108.0 | 3120–3239 | Performer pauses mid-aisle looking down the lit gallery of kings under the star ceiling while dust drifts in the light shafts and the dark end bay waits ahead (SP13). | — |
| 22 | `m7-s5` | 7 | `scorpion` | `S09` | 2 | 4.0 | 108.0–112.0 | 3240–3359 | Performer lights the torch on right pillar 7 and stops as the giant black armoured scorpion strides out of the dark end bay into the torchlight, spreading its claws and raising its sting. | Hit: the scorpion comes out |
| 23 | `m7-s6` | 7 | `scorpion` | `T-H` | 2 | 4.0 | 112.0–116.0 | 3360–3479 | Performer faces the scorpion head-on, thrusts the lit torch forward to drive it back from fire, and sidesteps a tail strike. | — |
| 24 | `m7-s7` | 7 | `scorpion` | `T-G` | 2 | 4.0 | 116.0–120.0 | 3480–3599 | Performer lands the final pry-bar strikes against the scorpion's shell until it collapses to the stone floor, clearing the way to the burial chamber. | — |
| 25 | `m8-s1` | 8 | `burial` | `S10` | 2 | 4.0 | 120.0–124.0 | 3600–3719 | Performer steps through the doorway into the dark burial chamber and touches the lit torch to the oil channel along the floor. | — |
| 26 | `m8-s2` | 8 | `burial` | `S10` | 3 | 6.0 | 124.0–130.0 | 3720–3899 | Performer lifts the head as fire races round the chamber, lighting the hammered gold walls, rayed sun discs, star ceiling, heaped treasure, and granite sarcophagus. | Hit: the oil catches and the chamber blazes |
| 27 | `m8-s3` | 8 | `burial` | `S11` | 3 | 6.0 | 130.0–136.0 | 3900–4079 | Performer places the torch in the wall holder, turns the key in the lock at the foot of the sarcophagus, pushes the stone lid half aside with both hands, and looks down at the gold burial mask. | — |
| 28 | `m8-s4` | 8 | `burial` | `T-F` | 2 | 4.0 | 136.0–140.0 | 4080–4199 | Performer lifts the life-size gold burial mask clear of the sarcophagus as the floor shudders and sand begins to pour from the seams. | — |
| 29 | `m9-s1` | 9 | `escape` | `S12` | 3 | 6.0 | 140.0–146.0 | 4200–4379 | Performer sprints back through the collapsing gallery of kings with the mask in hand, weaving round a toppled gold king broken across the aisle as pillars crack and sand streams down. | — |
| 30 | `m9-s2` | 9 | `escape` | `S12` | 3 | 6.0 | 146.0–152.0 | 4380–4559 | Performer runs across the breaking blade bridge and through the falling hall of pillars and sand-choked entry ramp toward the night doorway. | — |
| 31 | `m9-s3` | 9 | `escape` | `S13` | 3 | 6.0 | 152.0–158.0 | 4560–4739 | Performer bursts out into the moonlit canyon court and turns back in the slot canyon as the carved tomb front collapses in a heap of blocks and dust, sealing the doorway. | Hit: the tomb front falls and seals |
| 32 | `ending-s1` | 9 | `escape` | `S13b` | 3 | 6.0 | 158.0–164.0 | 4740–4919 | Performer reaches the canyon mouth and stops (SP12), holding the gold burial mask and looking out over open moonlit sand to the warm camp oil lamp under a sky full of stars. | Ending: none; the picture holds |

## Notes

- Two areas (`treasury` / `S05` and `keyroom` / `S07`) have no moment of their own in `film.moments` (`kit/01-BRIEF.md`, The nine moments); they remain in the playable world and are omitted from this rough cut to keep the nine moments focused inside 82 whole bars.
- Every shot picture ID resolves to a read-only approved file under `references/approved/` via `keys` in `config/showcase.json`.
- The body of the film shows only the first floating message via a take-only switch logged with the take, while the interactive world floats a message beside each carryable tool (manager call 6, Dec 2, 2026, 10:06 PM MT).

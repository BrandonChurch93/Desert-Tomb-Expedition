# kit_config_writer: eighth round read-back

Written 11:03 AM MT, Dec 2, 2026. Read in both clones. No kit file changed, generator not touched. `config/showcase.json` parses as JSON in both clones (S 1,576 lines, D 1,505 lines; 38 top-level keys and six `<FILL` slots each). `world/inventory.json` parses in both and is unchanged.

## Changes

- Change 23 (C155): OK. S and D, `review.note`, line 65, 1 place each.
- Change 45 (C163): OK. S `elevenlabs.capNote`, line 1320; D line 1258; 1 place each. The old words are gone.
- Change 46 (C163): OK. S `elevenlabs.heldForNotesNote`, line 1322; D line 1260; 1 place each. The old words are gone.
- Change 68 (C165, C166): OK. S `review.note`, line 65, 1 place. The old sentence is gone. Not in D, as listed.
- Change 79 (C165, C167): OK. D `review.note`, line 65, 1 place. Not in S, as listed.
- Change 86 (C167): OK. D `views`, `gallery.look`, `note`, line 281, 1 place. The old words are gone.

## Contradictions found

1. `config/showcase.json`, S, `review.note` (line 65) against `views`, `boardwalk.look`, `note` (line 272). The new sentence names what the two stills have in sight of other units: "of the units crossing, causeway and gate in the two stills and of landing where a clip looks back". It does not name the alligator, which is a unit of its own (`units.alligator`). The look note has the alligator in the stills at that tick: "the alligator, on its line, has passed the deck's end and glides off to the right of the deck; the builder picks the tick, through both cameras, at which most of the alligator shows from the camera of LOOK". The Desert's note has a sentence for its creature ("The scorpion is in sight where it rests in its end bay, in the dark, and is built as it rests before the stop is delivered"); the Swamp's has none for the alligator.
2. `config/showcase.json`, S and D, `review.note` (line 65) against `views`, `hands.test`, `note` (S line 390, D line 318) and `hands.look` (S line 867, D line 835). New: "Each stop asks Brandon one thing: approve it, or send notes". Standing: "Brandon's eye is asked on the hands at Review stop 1" and "pending Brandon's eye at Review stop 1". That reads as a second thing asked at stop 1. Also `review.stops`, stop 1, `shows` (line 48) lists no still of the hands, and the look note says "The walker's hands and tools are not drawn in them", so at stop 1 the hands are in the clips only.
3. `config/showcase.json`, D, `views`, `gallery.look`, `note` (line 281). Reads wrong where it stands: "The state of the world at that tick, as S08 and LOOK show it: ... the scorpion is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight". S08 and LOOK are the pictures, and neither shows the scorpion; "as S08 and LOOK show it" fitted the old words "not seen" and does not fit the new clause.
4. `config/showcase.json`, S and D, `review.note` (line 65): "the standins view decides". No key of the config names that view (`views` holds none of that name) and the sentence gives no heading. The view is told in `kit/04-LOOK.md` and `kit/05-ARCHITECTURE.md`. A small point: a reader of the config alone cannot find it.

Nothing else in the two configs or the two inventories contradicts a changed sentence. Checked in particular: `elevenlabs.order`, `orderNote`, `soundModelNote`, `priceTest.note` and `retriesNote` against changes 45 and 46; `creatures.scorpion`, `units.gallery`, `units.scorpion`, `views`, `scorpion.test` and `method.unknowns` row 6 against changes 79 and 86; `method.unknowns` rows 1 and 8 and `performer.holds` against change 23. In `world/layout.json` (read, not changed) the scorpion's rest is "in the dark end bay behind the last king on the left" and the doorway to the burial chamber is there, as changes 79 and 86 have them.

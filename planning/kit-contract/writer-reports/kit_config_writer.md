# kit_config_writer: reports of round four and later
The files I own are `config/showcase.json` and `world/inventory.json` under `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`.

## Report sent 2:21 AM MT, Dec 2

From the config writer, 2:21 AM MT, Dec 2. Fourth round, with the 2:17 AM additions (C64 to C74) and the 2:20 AM correction to C67, in one pass.

FILES CHANGED (both written 2:20 AM MT; both parse as JSON; top-level key order as section 11; exactly five `<FILL` slots in each, word for word as section 3 has them)
- Swamp `config/showcase.json`: 1512 lines before, 1558 after (88,000 to 98,914 bytes).
- Desert `config/showcase.json`: 1434 lines before, 1488 after (84,937 to 96,877 bytes).
- `world/inventory.json`: not touched in either project. No other file touched. No commit.

THE TWO THE KIT IS WAITING ON
- `elevenlabs.soundModelWords` is in both, right after `elevenlabs.soundModel`, with the C66 text, beginning "Not picked yet.". No slot.
- `mix.note` says Review stop 3, in the whole-film preview, the first mix he hears, in both.

CHECKS YOU ASKED FOR (MEASURED from the written files)
- Swamp `world.layout.sha256` and the `layout` entry of `settled`: c5b363922946313996c93cf0f810f841446f8588b9a05dddcf044e4d6f683486, hashed from `world/layout.json` myself. Desert stays b13ea3b0...c170a8.
- Swamp `walk.measured`: wayInM 138.9, wayInSeconds 273, escapeM 72.6, escapeSeconds 95, wholeSeconds 368, sideRoomM 8.2, wadedM 36.2, boatLegM 36.2. `walk.measuredNote` now reads 4:33, 131 s of walking and wading plus 142 s of stops, 6:08, 211.5 m. The old figures are gone.
- `quality.pickedOn` begins "Not picked yet." and `elevenlabs.capWords` begins "Not set yet." in both.
- Desert SP12 names the key room. SP16 now says both slabs lift (see disagreement g).
- Every view whose `beside` is "none" has a `lookTargets` list that is not empty, and every id in it is in `keys` or `keysPending`.

EACH C ENTRY
- C41 applied: `elevenlabs.capNote`, `heldForNotesNote`, `soundModelNote`, `orderNote`.
- C42 not in my files.
- C43 applied: `film.promptNote`.
- C44 applied: `review.stops[0].shows`; `review.note` names the two stills.
- C45 applied: `review.stops[1].shows`, `review.note`, `elevenlabs.modelTest.note` ("marked A and B, with no model name").
- C46 applied: the Desert `layout` entry drops "(section 7)".
- C47 applied: `quality.pickedOn`, `elevenlabs.capWords`.
- C48 not in my files.
- C49 applied: `export.files.portfolioVideo` and `export.note`; Desert S10 "3.1 m over the floor" in `world.note`; Desert "the side room" is now "the treasury" everywhere. "0 credits", "no cap set" never stood in the config.
- C50 not in my files.
- C51 applied: `alligator.test`, `scorpion.test`, both `hands.test`, the three `.walker` views; one line in `formats.note`.
- C52 applied: sha, the settled `layout` entry, `walk.measured` and its note.
- C53 applied: four escape causes in Swamp `danger.causes` (seven causes in all), and `danger.note`.
- C54 applied: Swamp `creatures` (spider size and set-back, alligators, bats, things under the water, fireflies).
- C55 applied: `hands.items.disc.ridesAt`, `messages.neededLater[].returnsTo`, `units.hands.what`, the drop wait in `messages.note`, the escape light in `look.note`.
- C56 not named for the config (see my call on `mix.rooms`).
- C57 applied: `hands.items.torch.ridesAt`, `hands.bothHandsFree`.
- C58 applied: `hands.items.key.ridesAt`, `hands.items.mask.hand`.
- C59 applied: ceiling words in `danger.note`; `views.keyroom.test.note`; SP16.
- C60 applied: `creatures.scorpion.does[0]`.
- C61 applied: `look.note`.
- C62 applied: six sand causes and the bridge breaking away (twelve causes in all), `danger.note`, SP12.
- C63 applied: `messages.neededLater` returnsTo, `units.hands.what`, scarabs.
- C64 applied: `mix.note`, both.
- C65 not in my files.
- C66 applied: `elevenlabs.soundModelWords`; `soundModelNote` names the key and the rule for rows 2 and on; `capNote` lists the five keys; `orderNote` uses the same test.
- C67 as amended at 2:19 AM MT: `roots.walker` ["S07", "S08"], `spider.walker` ["S08", "T-E"], `escape.walker` ["S13", "S14"]. The note on each says the first id is the picture the unit's test view sits beside, and that the list is read for the look of the place and of the thing in it, not for the camera. `formats.note` says the same for every such view.
- C68, C69, C70 not in my files (C70's "3.1 m over the floor" already stands in the config).
- C71 applied: Desert `look.note`, `night` in your words; the sentence on what the pale cool light comes from is kept.
- C72 not in my files.
- C73 nothing done; no key added.
- C74 not in my files.

WORDS THAT MUST BE GONE
- All gone from both configs, with one hit that is not the figure: Swamp `267` stands inside the sha256 of a pending picture (aa1aa17e...583925). It is a hash.
- "the side room" still stands in the Swamp config, where it is that project's own unit. It is gone from Desert.
- Hits on C05, C06, C14, C02, C07 are sound cue ids, not contract ids. No kit line cites a C entry or a contract section.

DISAGREEMENTS WITH A SOURCE
- a. KIT-DESIGN section 8, Swamp `layout` bullet (line 219) still prints the old hashes f2c49e45..., 040a7149..., 164953ca..., the figure 129.9 and "C52". The config entry is written without them.
- b. Swamp `world/layout.json`, area 9, `water.caught`: "A walker who keeps moving at this file's speeds is never caught." C53 is wider. The config uses C53's words, as C69 rules.
- c. Desert: the point [0, -3.5, -65.0] is not a point of the escape path in `world/layout.json` (the path goes z -66.0, then -63.5). It is the key room's doorway (`obstacle_start`). The config gives it as the set-back point, as C59 and C62 say.
- d. Desert S10: the layout's prose says "about 3"; its camera is 3.08 m over the floor (camera y -0.416, floor -3.5). The config says 3.1, as C70 rules.
- e. Swamp `kit/02-SUBJECT.md`, the hands row, did not name the stone disc and the idol when I read it (file as of 12:40 AM MT; not re-read since). `units.hands.what` is in my wording.
- f. Swamp SP10: section 8 now says "shafts of light through the roof holes"; the config takes section 8's words.
- g. Desert SP16: section 8's bullet (line 234) says only that the far door lifts. Your 2:17 AM mail asks that SP16 say both slabs lift. I kept section 8's sentence and added C59's own: "Jamming the pry bar into the gears stops the ceiling and lifts both slabs, which lock open." Its `from` marks that part as the manager's ruling (Dec 2, 2026). `hands.items.prybar.use` says the same. Section 8 needs the same sentence if you want the two to match word for word.

MY OWN CALLS (the config writer's)
- The ceiling's set-back rules are kept in `danger.note`; the shape of a cause is unchanged.
- Desert escape causes carry their point in `setBackTo`; Swamp ones name the room, and the layout carries the point.
- The wording of the Swamp `layout` settled entry.
- `views.keyroom.test.note`: the state S07 shows (slab 0.7 m down, far door shut).
- `mix.rooms`: the treasury and the Swamp side room give `lengthM` as the size away from the route (treasury 6.0 long, 5.0 wide), with a line in `mix.roomsNote`.
- One more spider `does` item that places the fight (walker at z -16.0, spider at z -18.5, from the layout).
- Swamp SP6 `from` now also rests on S14.
- `export.note` rewritten to name house rules 13, 14 and 15.
- One sentence in `hands.note` naming the Dec 2 calls.
- Swamp `world.stillOpenNote` mentions the fifth pass.
- Desert `look.note`: the two sentences after your `night` words (what the moon lights outside; what the roof hole and the ramp doorway let in) are kept from the third and fourth rounds, marked as the manager's calls of Dec 1 and Dec 2.
- `elevenlabs.orderNote` and `capNote` use C66's test (the opening words of `soundModelWords`) in place of "his pick of the model is in this file".

NOT VERIFIED
- I did not re-read the other writers' files after 2:17 AM MT. A check at 2:19 AM MT found every config key cited in the kit's `.md` files present in the config.
- The Swamp walk figures were recomputed from the layout's path points earlier in this round (138.850 m, 72.636 m, 8.163 m, 36.214 m, 272.7 s) and not recomputed after the last write; the generator copies them unchanged.

COULD NOT DO
- Nothing.

Fourth-round fixes delivered to the manager.

## Report sent 2:22 AM MT, Dec 2

From the config writer, 2:22 AM MT, Dec 2. Your 2:21 AM mail (C72) crossed my report of 2:21 AM. C72 is now in as well; this closes the pass. My 2:21 AM report stands for everything else, with the sizes below in place of the ones it gave.

FILES CHANGED (written 2:21 AM MT; both parse as JSON; top-level key order as section 11; exactly five `<FILL` slots in each)
- Swamp `config/showcase.json`: 1512 lines before the round, 1558 after (88,000 to 99,174 bytes).
- Desert `config/showcase.json`: 1434 lines before the round, 1488 after (84,937 to 97,136 bytes).
- No other file touched; `world/inventory.json` and `world/layout.json` hashes unchanged. No commit.

C72 applied, both projects: `review.stops[2].shows` keeps its sentence and gains the next one. A unit with no picture at its camera (Swamp: alligator and hands; Desert: scorpion and hands) is shown as its still beside its look targets (`lookTargets` in `views`), marked "look targets: what this was made from", not as a camera match; it is not shown alone. Marked the manager's call (Dec 2, 2026). `review.stops` still has three stops, the same three.

The whole list for the pass, as the files now stand: C41 to C63 as reported; C64 (`mix.note`, Review stop 3); C66 (`elevenlabs.soundModelWords` right after `elevenlabs.soundModel`, beginning "Not picked yet.", and the five keys in `capNote`); C67 as amended (`roots.walker` ["S07", "S08"], `spider.walker` ["S08", "T-E"], `escape.walker` ["S13", "S14"]); C71 (Desert `look.note`); C72 (`review.stops[2].shows`).

My own call in C72: the unit names are written plain ("alligator and hands"), as the other `shows` lines write them, and "it is not shown alone" is taken from C72's own text.

Still to note from the first report: disagreement g (Desert SP16: section 8's bullet does not say both slabs lift; the config adds C59's sentence) and disagreement a (section 8's Swamp layout bullet still prints the old hashes and 129.9).

Could not do: nothing.

Fourth-round fixes delivered to the manager.

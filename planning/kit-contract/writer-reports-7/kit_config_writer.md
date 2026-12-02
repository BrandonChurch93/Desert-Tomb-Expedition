# kit_config_writer: seventh (closing) round

Written 6:39 AM MT, Dec 2, 2026. Both configs were changed through the generator (`<manager's machine>/tmp/kitcfg/gen.py`, `build.py`, `patch7.py`), never by hand. No commit, no push, no paid call, no account, no picture generated or opened.

## Files

| File | Lines before | Lines after | Bytes before | Bytes after |
|---|---|---|---|---|
| Swamp `config/showcase.json` | 1,560 | 1,576 | 105,212 | 112,413 |
| Desert `config/showcase.json` | 1,495 | 1,505 | 102,746 | 108,904 |

"Before" is the file as committed (HEAD). `world/layout.json`, `world/inventory.json` and `sound/cues.json` are untouched in both; their sha256 values are the ones the checker expects.

## Checks run after the last generator run

- Both configs parse as JSON. Each has 38 top-level keys, `hold` right after `plan`.
- Each holds exactly six `<FILL` slots: `hold.liftedWords`, `quality.hours`, `film.finalResolution`, `review.words`, `keysPendingWords`, `elevenlabs.cap`.
- None of the "Words that must be gone" is in either config. ("in shadow, in water" stands in the Swamp, where C118 keeps it.) "Not picked yet" stands once, in `quality.pickedOn`.
- The words that must be there are there: "planned stops", "takes the named fallback of", `hold.liftedWords`, "the manager's pick (Dec 2, 2026)", "the model in use" (stop 2), "World Labs Atlas", "or shows in anything the stop shows".
- No entry number, no working-paper name, no reviewer, no builder read and not Partner in either config.
- `checks/check_kits.py`, run read-only: no problem left that names the config. What it still lists is in other writers' files, which were being written at the same time.

## Entries of my part

1. C114, applied, both. New key `hold` after `plan`: `liftedWords` is the slot, word for word, read from KIT-DESIGN section 3; `note` is the entry's text, with his two lines taken from section 4 by the generator. The generator now asserts six slots.
2. C113, applied, both. `walk.measuredNote`: the two closing sentences are the entry's words, with each project's split and shortfall. `walk.minPlayMinutesNote`: the entry's one sentence, without code marks; "A short play holds no gate" stays. `method.unknowns`, row 11: the four fields as given, each project its own list. `method.note`: the exception added.
3. C116, applied, both. `elevenlabs.soundModelWords` and row 1 of `order` word for word; `soundModelNote`, `orderNote`, `capNote`, `modelTest.note` rewritten to the entry; `statedPrices.note` says "the model in use"; stop 2 `shows` word for word. `soundModel` keeps its value.
4. C117, applied, both. `elevenlabs.heldForNotes` is the entry's text; `heldForNotesNote` says what the entry says. Nothing else in the config used the number. The generator still checks the Sound Cues file's 2,000 and 15,000 before it writes the text.
5. C118, applied. `settled` SP2, unknown rows 1 and 7 fitted to each world; the Desert's row 6 `fallback`.
6. C119, applied, both. Unknown row 1, `earlyTest` and the addition to `fallback`.
7. C121, applied, both. `repo.sharedRulesNote` begins as ruled.
8. C122, applied, both. `method.sceneryNote` and unknown row 2 name World Labs Atlas and cite `kit/03-METHOD.md`, Scenery from the pictures. `method.heroMeshesNote` and unknown row 3 name no service and cite `kit/03-METHOD.md`, Hero things.
9. C126, applied, both. `review.note`: "or shows in anything the stop shows" in both places; the Swamp's one sentence on the causeway and the temple front.
10. C129, applied, both. The note of `boardwalk.look` and of `gallery.look`.
11. C130, applied, both. `performer.motionTest` names the thing.
12. C111, applied, Desert. `messages.wayForward`, word for word.
13. C131 and C134, applied, Swamp. Row 12 of `method.unknowns`, the four fields as given; row 4 `earlyTest`. The Swamp has 12 rows, the Desert 11.

## Numbers and names checked against a source

No entry disagreed with a source. What I checked:

- C113, against `world/layout.json` (the `stop_s` of every path point) and the config's own figures. Swamp: 131 + 84 = 215 s moving, 142 + 11 = 153 s of stops, 368 s, 232 s short of 600 s. Desert: 184 + 110 = 294 s, 210 + 10 = 220 s, 514 s, 86 s short; with the escape run 459 s, 141 s short. The generator asserts each.
- C129, Desert, against the layout: sixteen fire points in the gallery, pillars 2 to 9 on both sides, eight on the planned path. Swamp: the 8 s stop at the broken end is the layout's.
- C116: "Deprecated. Removed on March 1, 2027" is in `planning/ElevenLabs Sound Effects - Model and Price Research.md`, in both repos.
- C113, the lists of row 11: every thing named is in the config, the inventory or `kit/02-SUBJECT.md`.

## My own calls

- `film.note`, both. Its last sentence said the render host and the resolution "are asked together". C120 does not list the config, but the words must be gone. It now says: the resolution first, and only if `film.finalResolution` reads "Ask before final render"; the render host in a later status, with the measured hours and disk space each way; marked the manager's call (Dec 2, 2026).
- `hold.note` carries the entry's sentence "While liftedWords is open the kit is a draft and nothing starts from it". An older rule says no line of a kit file calls the kit a draft. The entry's quoted text went in as written.
- `heldForNotes` is now text, not a number. Any program that reads it must treat text as "not set".
- `capNote`: one sentence added, that no paid call is made while `heldForNotes` holds no number. The sentence on words typed in the build chat is split in two: a cap typed there starts no buying; a model named there stops rows 2 to 5 until the addendum.
- `soundModelNote` cites his 3:44 PM words by key (`manager.words`) and does not quote them again.
- `walk.minPlayMinutesNote`: its closing source line gained "the fallback taken first is the manager's call (Dec 2, 2026)".
- Hero meshes: I wrote "a paid service that makes a hero thing's shape from its sheet" where the config said "a paid picture-to-model service". Other files keep the older general words; both name no service.
- SP2: section 8 of KIT-DESIGN still reads "the rising water or sand". The generator takes that bullet and fits it to each world.

## Places in other files that now need a change, not in the list

- Desert, the carried light in the look-sample stills. C129's words, "where it rides on a walker standing at the camera's place in plan", are in the Desert's config, 02, 04, 07 and 08. In the Desert the torch has no place on the walker (`hands.items`, torch, `ridesAt`: "it has no place on the walker"). I kept the entry's words so that all five files agree. It needs a ruling: in the hand, or in an iron holder.
- KIT-DESIGN section 8, SP2, and its table of unknowns still carry the shared words ("the rising water or sand", "Rooms that break, flood and fill"). They are the manager's papers.
- Swamp, unknown row 7, `fallback` still reads "Fewer, larger pieces and more dust". No entry changed it and I left it.

## Not done

Nothing of my part is left undone.

## C137 to C140

Written 6:40 AM MT, Dec 2, 2026. Both entries of my part are applied through the generator, in the Swamp's config only.

- Swamp `config/showcase.json`: 1,576 lines before and after; 112,413 bytes before, 112,546 after. The Desert's config is byte for byte as it was (1,505 lines, 108,904 bytes).
- C137, applied. Row 12 of `method.unknowns`: `method`, `earlyTest` and `fallback` word for word as the entry gives them; `unknown` as it was.
- C140, applied. `walk.measuredNote` now reads "the layout's route at walking and wading speed with the layout maker's planned stops and nothing more". No other key of the config carries the sentence. The Desert keeps "at walking speed".
- Checked against `world/layout.json`: its `fires` lists hold eight sun-shaft points (area 1, one; area 5, one; area 6, three; areas 7, 7a and 8, one each), as C137 says; it gives a wading speed of 0.7 m/s beside the walking speed of 1.3 m/s; `roots` is a unit id of the config. No entry disagreed with a source.
- After the run: both configs parse, 38 top-level keys, six `<FILL` slots each, no entry number and no working-paper name. `world/*` and `sound/cues.json` untouched. No commit, no push, no paid call.
- Other files: at the time of my run the checker still looked for the C140 sentence in the Swamp's `kit/03-METHOD.md`; that file is the method writer's and is in the list.
- Places the added list does not name, as they stood at my run: the Swamp's `kit/07-QUALITY-BAR.md` (line 77), `kit/10-KICKOFF.md` (line 128) and `kit/PROGRESS.md` (lines 143 and 245) still carry the sentence with "at walking speed". C140 says "any other place that carries the sentence", but no writer is named for these three files.
- Not done: nothing.

## C141 to C146

Written 6:44 AM MT, Dec 2, 2026. All five entries of my part are applied through the generator.

- Line counts: Swamp `config/showcase.json` 1,576 before and after (112,546 bytes before, 112,614 after). Desert `config/showcase.json` 1,505 before and after (108,904 bytes before, 108,993 after).
- C141, applied, Desert. The note of `gallery.look`: the sentence on the carried light is the entry's, word for word. The rest of the note stands. The Swamp's `boardwalk.look` keeps its words.
- C143, applied, Swamp. `views`, `alligator.test`, `note`: the first sentence is the entry's. The rest stands.
- C144, applied, Desert. Row 1 of `method.unknowns`, `method`: "(rubble, loose rocks, drifted sand, clay jars)". Checked first against the Desert's `world/inventory.json`: "rubble" is in it 5 times, "loose rock" 2, "drifted sand" 4, "clay jar" 3. All four are there. "shards" and "bones" are in neither the inventory nor the layout, as the entry says.
- C145, applied, Swamp. Row 7 of `method.unknowns`, `fallback`: "Fewer, larger pieces and more spray and stone dust; cut away in the film". The Desert keeps "more dust".
- C146, applied, both. `hold.note`: the sentence is the entry's. The word "draft" is now in neither config.
- C141, a check: `hands.items`, torch, gives `hand` "other", so the sentence's "the hand hands.items gives for the torch" points at a value that is there.
- After the run: both configs parse; 38 top-level keys, `hold` right after `plan`; six `<FILL` slots each; no entry number, no working-paper name. `world/*` and `sound/cues.json` untouched (same sha256). No commit, no push, no paid call.
- For the manager, the checker: `checks/check_kits.py` (line 546) still looks for "(rubble, sand, shards, bones)" in the Desert's row 1 and so prints "unknown row 1 is not fitted to the Desert". The config follows C144; the checker's line needs the new words. It lists nothing else that names the config.
- No entry disagreed with a source. No own calls this time. Not done: nothing.

## C148 and C153

Written 6:58 AM MT, Dec 2, 2026. Both are applied through the generator.

- Line counts: Swamp `config/showcase.json` 1,576 before and after (112,614 bytes before, 112,974 after). Desert `config/showcase.json` 1,505 before and after (108,993 bytes before, 109,328 after).
- C148, applied, Swamp. `views`, `alligator.test`, `note` begins: "Not the camera of S02: from that camera the alligator's line is hidden under the planks where it passes the deck, and shows only to the left and to the right of the deck, never whole." The rest of the note stands. "has passed the deck's end and glides off to the right of the deck" stands where it stood (once, in the note of `boardwalk.look`).
- C153, applied, both. `hands.note` begins with the entry's two sentences, word for word, the same in both projects. The rest of the note is unchanged.
- After the run: both configs parse; 38 top-level keys; the six open slots are the same six (`hold.liftedWords`, `quality.hours`, `film.finalResolution`, `review.words`, `keysPendingWords`, `elevenlabs.cap`); "the one left" and "only off to the right" are in neither config; no entry number and no working-paper name. `world/*` and `sound/cues.json` untouched (same sha256). No commit, no push, no paid call.
- For the manager, the checker: `checks/check_kits.py` still asks the Swamp's config for the older words "and shows only off to the right of the deck" and prints one problem for it. The config follows C148; the checker's line needs the new words.
- Not checked by me: the x figures of C148. They are the manager's measurement and are not written in the config.
- Not done: nothing.

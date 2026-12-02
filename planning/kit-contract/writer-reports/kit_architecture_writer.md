# kit_architecture_writer: reports of round four and later
I own `kit/05-ARCHITECTURE.md` in both kit drafts: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md`.

## Report sent 2:10 AM MT, Dec 2

Fourth-round report: kit/05-ARCHITECTURE.md, both kit drafts. Started 2:06 AM MT, done 2:10 AM MT, Dec 2. Hand-written files, edited in place. No other file touched, no commit, no picture opened, no new slot.

FILES CHANGED
- Swamp-Temple-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md: 284 lines before, 285 after.
- Desert-Tomb-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md: 283 lines before, 284 after.
- The one added line in each is the new bullet for a pending picture (C42). The diff of the two versions shows project facts only, in 16 places.

C ENTRIES
- C41: applied, both. "Never tuned by the build" now names `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes` and `elevenlabs.soundModel`, and says that once a build has started they change only by the manager's addendum (`kit/12-SOUND.md`, 5. Spending). The `sound` row of the command table says it buys only once the config holds the cap as a number. The `sound` rule under the table says: row 1 of `elevenlabs.order` starts when the cap is in the config, row 2 and on when his pick is in the config; a number or a pick typed in the build chat is logged under "Notes from Brandon", gets one `FOR THE MANAGER:` line, and starts no buying. The `elevenlabs` row of the config table adds the credits held for his notes.
- C42: applied, both. Startup fails for a picture of `keys` only. A new bullet says a missing or changed picture of `keysPending` is a logged warning, the build goes on from the rest, and the status carries one `FOR THE MANAGER:` line (`AGENTS.md`, Stop conditions).
- C47: applied, both. The startup list names `quality.hours` (a number) and `quality.pickedOn` (his words with their date). The next line says the number alone goes in the slot and his words go in `quality.pickedOn` or `elevenlabs.capWords`. The line that a cap that is not a number means no call was already there and stays.
- C49: applied in Desert: "the side room" is now "the treasury" in the Tests bullet on the length of the walk. Swamp keeps "the side room", which is its unit. No `team` config key was ever named in 05. The other C49 points are not in my files: 05 already says "its approved or pending picture", `audiomap` already writes to `out/work/audiomap/`, and it has no "rules 3 to 3d", no gauntlet count and no Build line.
- C51: applied, both. The `views` row says `beside` names the one picture a still sits next to, and a view at no picture's camera has `beside` "none" and a list `lookTargets`.
- C53 and C62: applied, both. The `danger` row says the escape has one cause for each of its rooms. The walk test now takes the hit "for every cause in `danger.causes`, each room of the escape among them".
- C55 and C63: applied, both. The `messages` row names `messages.neededLater` and `returnsTo`. The state test now reads "a thing that cannot be reached is back at its `returnsTo` after `messages.returnSeconds`" (it said "a tool out of reach is back on the walker").
- C57 and C58 (Desert, not named for 05, found by search): the state line said the torch rides "in a wall holder" and gave the satchel to the sun disc only. It now reads "the torch in an iron holder" and "the sun disc and later the key in the canvas satchel on the left hip".
- Not in my files: C43, C44, C45, C46, C48, C50, C52, C54, C56, C59, C60, C61. 05 prints no length, no sha256, no review stop's contents, no creature rule and no light ruling.
- Words that must be gone: none of the listed words is in either file. "The side room" remains only in Swamp.

CALLS OF MINE (strike any you do not want)
- "The escape's clock" is gone from both files, in the state line and in the Tests lead-in. C53 and C62 say the escape is not a race against a clock and that the round door and the tomb front follow the walker. The state now holds, in the escape: Swamp, how far the water has risen in each room, how far the round door has rolled and how far the temple has gone down; Desert, how far the sand has risen in each room and how far the cave-in has come.
- The `quality.pickedOn` check is written so a program can run it: it fails while the text still begins "Not picked yet." That follows C47's until-then words.
- The Tests bullet on config failures adds the two cases that must not fail: a missing or changed pending picture (a warning) and a cap that is not a number (no call).

DISAGREEMENTS WITH A SOURCE
- None between a C entry and the layouts. The layout files in the clones have the sha256 your list gives: Swamp `c5b36392...`, Desert `b13ea3b0...`.
- The config drafts had not caught up when I read them at 2:07 AM MT, so 05 now names things they do not yet hold. Both: `quality.pickedOn` reads "see quality.hours" and `elevenlabs.capWords` reads "see elevenlabs.cap", not the C47 words; `messages.neededLater` entries have no `returnsTo`; `hands.test` has `beside` as a list and no `lookTargets`; `danger.causes` has one escape cause. Swamp: `world.layout.sha256` is still `f2c49e45...`, so 05's startup check would fail against the layout file as it stands; `walk.measured` still has 129.9, 267, 362 and 36.3. Desert: `hands.items.key.ridesAt` is still "carried in the hand to the burial chamber" and the torch's is still "an iron wall holder".
- C41 says row 2 and on start "when his pick of the model is in the config". `elevenlabs.soundModel` already holds the proposed model, so a program cannot tell a proposal from his pick by that key alone. 05 uses C41's words and names no key for it. If the config writer adds a field that marks the pick, 05 should name it.
- KIT-DESIGN section 6 (line 177) lists the three `.walker` views among those with a `lookTargets` list; C51 gives them only `beside`, `fovDegrees` and `format`, "as `spider.walker` has". 05 does not make `lookTargets` a startup check for that reason.

COULD NOT DO
- Nothing. One thing I left out on purpose: a test that a walker who keeps moving toward the way out in the escape is never caught, however slowly he goes (C53, C62). It is a new test, not a fix; say the word and I add it to Tests in both.

Fourth-round fixes delivered to the manager.

## Report sent 2:19 AM MT, Dec 2

Fifth-list report: kit/05-ARCHITECTURE.md, both kit drafts. Started 2:18 AM MT, done 2:19 AM MT, Dec 2. Hand-written files, edited in place. No other file touched, no commit, no new slot.

FILES
- Swamp-Temple-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md: 285 lines before, 286 after.
- Desert-Tomb-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md: 284 lines before, 285 after.
- The added line in each is the new escape test (C68).

LINES CHANGED (numbers as the files now stand; same words in both unless said)
- 56, startup checks (C67): startup also fails on "a view whose `beside` is "none" and whose `lookTargets` list is missing or empty, or names an id that is not in `keys` or `keysPending`".
- 80, the `views` row (C67): a look target is read "for the look of the thing or place, not for the camera".
- 99, the `elevenlabs` row (C66): adds his words on his pick of the model.
- 105, "Never tuned by the build" (C66): five keys in the list and in the addendum sentence: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords`.
- Swamp 227, Desert 226, the `sound` rule (C66): row 1 of `elevenlabs.order` starts when the cap is a number; row 2 and on start only when `elevenlabs.soundModelWords` no longer begins "Not picked yet." The addendum sentence there also names his words on his pick.
- Swamp 280, Desert 279, Tests, new bullet "The escape, in every room" (C68), in your words: stops, caught and set back to that room's point; turns back, caught and set back to that room's point; keeps moving toward the way out at a quarter of the config's speed, not caught and never shut in; a walker who stops and is never caught is a fault, and so is a moving walker who is caught. Desert adds the span of the bridge: stops or turns back, falls with the stone, set back to the doorway on the far ledge.
- C74: nothing to change. Both calls stand as written last round.

ONE PLACE I FOLLOWED THE SOURCE, NOT THE LIST
- C68 names `walk.walkSpeedMps`, "or `walk.wadeSpeedMps` in water", for both projects. The Desert config has no `walk.wadeSpeedMps` and the Desert has no water. The Desert bullet names `walk.walkSpeedMps` only; the Swamp bullet names both.

FOUND
- The Swamp config's look targets for the walker's stills do not match C67. At 2:18 AM MT it had `roots.walker`: `S07`, `S08`; `spider.walker`: `S08`, `T-E`; `escape.walker`: `S13`, `S14`. C67 gives `S07`; `S08`; `S13`. All six ids are pending pictures, so 05's new start check passes either way. Which list is right is yours and the config writer's.
- Neither config had `elevenlabs.soundModelWords` yet at 2:18 AM MT. Until it is there, 05's `sound` rule names a key the config lacks, and the missing-key check would fail the start.
- The new start check passes on both configs as they stand: every view with `beside` "none" has a list that is not empty (Swamp five views, Desert two).

CHECKS
- No `<FILL` in either file. The diff of the two versions shows project facts only, in 17 places.

Fifth-list fixes delivered to the manager.

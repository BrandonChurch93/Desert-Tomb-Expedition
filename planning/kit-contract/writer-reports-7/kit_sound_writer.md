# kit_sound_writer: report of the seventh round

Written 6:32 AM MT, Dec 2, 2026. The files I own are `kit/12-SOUND.md` in both kit drafts, Swamp Temple Expedition and Desert Tomb Expedition.

Changed through the template and facts, both files built again, and the changed lines read back. No ElevenLabs call of any kind, no paid call, no commit, no push, no account, no picture. `sound/cues.json` not touched (sha256 unchanged: Swamp a25d3f27…, Desert 392e8644…). No other file edited.

## Files and line counts

- Swamp `kit/12-SOUND.md`: 207 lines before, 208 after.
- Desert `kit/12-SOUND.md`: 206 lines before, 207 after.
- The text that does not depend on the project is the same in both. Headings unchanged. The three quotes of 1. What Brandon said are unchanged (the section is byte for byte what the commit of 4:22 AM MT holds).

## C116: applied, sections 4, 5, 6 and 9

Line numbers are Swamp / Desert.

- 4. Making a sound, the model line (67 / 66): "The model is `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). Brandon may overrule it by ear (section 5)." "Proposed, not settled" is gone. The STATED line on the two models and the removal of v2 on March 1, 2027 stands; checked against the research file (its table row on v2: "Deprecated. Removed on March 1, 2027").
- 5. Spending, the bullet on the model (83 / 82): the model is the manager's pick; no row of buying waits for Brandon to choose a model; he may overrule by ear; the text of `elevenlabs.soundModelWords` quoted as the entry gives it ("Brandon has named no model. ...").
- 5. Spending, the one rule after a build has started (84 / 83): the five keys and the addendum stand. The sentences on row 1 and on rows 2 and on are gone. A number typed in the build chat is handled as before; a model named there is told in its own bullet.
- 5. Spending, when buying starts (87 / 86): the model test first, rows 2 and on follow it at once on `elevenlabs.soundModel`.
- 5. Spending, the table (92 to 98 / 91 to 97): the same seven rows as `elevenlabs.order`. Row 1 in the entry's words: "The model test, `elevenlabs.modelTest`, on both models. Its first call is the price test. Its clips go to Brandon once, marked A and B; buying goes on, on `elevenlabs.soundModel`".
- 5. Spending, the model test bullet (100 / 99): "A test take on the model in use".
- 5. Spending, the bullet that was "The hold" (101 / 100), now "After the model test": rows 2 and on follow row 1 at once; the six clips are kept as they came; they go to him once, in the first status after they are kept, marked A and B, with no model name; they are not put on the `Decision needed:` line and he is not asked again; which clip was which is told at Review stop 2, or sooner if he asks; the Sound List's line "1. The model test. You listen and pick." and that the manager's call changes the order of that, not his say; the manager tells him so once.
- 5. Spending, the bullet that was "His pick settles the model" (102 / 101), now "If Brandon names a model": the manager's addendum sets `elevenlabs.soundModel` and `elevenlabs.soundModelWords`, committed together with the config change; files already kept are remade only where he asks, from the credits of row 7; if he asks for more than those credits cover, the manager puts the cost to him once; named in the build chat, the builder logs his words under "Notes from Brandon", writes one `FOR THE MANAGER:` line, edits no config, and buys nothing more on rows 2 to 5 until the addendum; no other work waits.
- 5. Spending, the bullet "His pick comes before the first pass (rows 2 to 4) ...": taken out. That is the one line lost; two bullets were added (below), so each file is one line longer.
- 5. Spending, what is known about the price (104 / 103): "the model in use" for "the proposed model".
- 6. Checks that need no ears, a new bullet (130 / 129): the model test's clips are checked like any take; if a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on.
- 9. What Brandon hears, the model test video (203 / 202): "Which clip was which is told at Review stop 2, or sooner if he asks."
- 9. What Brandon hears, the bullet on when he gets it (205 / 204): it goes to him once; not on the `Decision needed:` line; not asked again; Review stop 2 "shows the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which".

## C117: applied, section 5

- A new bullet (82 / 81): the credits kept for Brandon's notes are `elevenlabs.heldForNotes`; the manager's number, not Brandon's, and not a slot; it holds no number until the cap is his, and until then its text begins "Not set yet."; the manager sets it with the cap, in proportion to the cap he gives, by the same edit before a build has started and by the same addendum once one has.
- The one rule (84 / 83): "`npm run sound` makes a paid call only once the config holds the cap and the credits kept for his notes, each a number."
- The bullet on no call without a cap (85 / 84): gains "The same holds while `elevenlabs.heldForNotes` holds no number: a paid call needs the cap and the credits kept for his notes, each a number".
- When buying starts (87 / 86) and when the test goes to him (205 / 204): "once the cap and the credits kept for his notes are each a number".
- The limit (108 / 107): rows 1 to 5, the cap less `elevenlabs.heldForNotes`; row 7, the cap. The bracket now says "the manager's number, set with the cap, as above".
- 2,000 as a live number: it stood nowhere in either file before this round, and stands nowhere now. The files read the key.

## Other entries

C109 to C115 and C118 to C135: not in my files. I read all of them.

## Words

- Words that must be gone: none is in either file. Searched for every phrase of the list, and for "his pick", "he picks", "he picked", "proposed model" and "Not picked yet" besides. The one hit is in Brandon's 3:23 PM words as read in section 1 ("which he picks himself", of the music), which is no buying row and stays.
- Words that must be there: "the manager's pick (Dec 2, 2026)" is on two lines of each file; "the model in use" is in stop 2's words (section 9) and on three more lines.
- No entry number, no working paper, no reader and no check is named in either file. No `<FILL`.
- Every cue id named is in its `sound/cues.json`.

## Where an entry disagreed with a source

None in the entries. The configs were not yet changed when I read them at 6:32 AM MT: `elevenlabs.heldForNotes` was still 2000, `elevenlabs.soundModelWords` still began "Not picked yet.", row 1 of `elevenlabs.order` still ended "Then buying waits for Brandon's pick of the model", and `shows` of stop 2 still said "the model he picked". My files cite the keys by the names and words the entries give and run ahead of the config until the config writer's change lands.

## My own calls

- The lead of the bullet that was "The hold" is now "After the model test".
- The sentence on a failed test clip is put in section 6 as a bullet of its own, and section 5 does not repeat it.
- "none is remade before his pick" (my call of round two) is gone with the hold. What stands: the six clips are kept as they came; a test take on the model in use counts as its row's file only at the row's own length and if it passes section 6.
- "If he names one model for one kind of sound and the other for the rest, the addendum says which rows are made on which" is kept from before, fitted to "names".
- A number typed in the build chat keeps the earlier rule in its own words ("edits no config, buys nothing, and keeps building"); a model named there has the entry's rule in its own bullet. I did not merge the two, because they differ in what stops.
- The price test's stop is left as it was: if the charge differs from the stated price, buying stops until the manager has passed on Brandon's answer. That is a wait on him about a price, not about a model, and no entry of this round speaks to it. If it should not wait on him either, it needs a ruling.

## Places in other writers' files

None beyond the list. `kit/08-BUILD-ORDER.md` (Phase 2 step 9; Phase 5 steps 1 and 2), `kit/PROGRESS.md` and `kit/10-KICKOFF.md` still told the old flow when I read them, and all are in the list for C116 and C117.

## Not done

Nothing. UNKNOWN: how any of it sounds.

## C136

Applied, both files, written 6:34 AM MT, Dec 2. Line counts do not change (Swamp 208, Desert 207); the text of the two bullets is word for word the same in both.

- 5. Spending, The price test (Swamp line 103, Desert line 102): the last sentence is now the entry's sentence, as written, from "Nothing more is bought until the manager has answered." to "(the manager's call (Dec 2, 2026))."
- "passed on Brandon's answer" is in neither file.
- "as above" fits: the bullet "If Brandon names a model" stands directly above the price test (Swamp line 102, Desert line 101). It told the addendum only for a model Brandon names, so it now ends with "The same addendum serves when the manager changes the model after the price test." The one rule further up already says `elevenlabs.soundModel` changes only by the manager's addendum.
- "the limit" and "the order of spending" in the entry's sentence are names the section already uses (the bullet "The limit" and the table of `elevenlabs.order`); nothing was added for them.
- My own call: none beyond the place and wording of that one added sentence. It does not say what goes into `elevenlabs.soundModelWords` when the manager, not Brandon, changes the model; the entry does not say, so I wrote nothing.
- Read back after the change. The words that must be gone and the words that must be there were searched again: unchanged, all pass. No entry number or working paper is named.
- `sound/cues.json` untouched (same sha256 as before). No call, no commit.
- Places in other writers' files: none. I searched both drafts for the price test and its stop: the config's note on it ends "the manager gets the numbers at once (kit/12-SOUND.md, 5. Spending)" and no other file tells how the stop ends. Row 6 of `elevenlabs.order` ("Nothing below is bought until Brandon's answer has been passed on") is the wait of Review stop 2, not this one, and stands in my table as the config has it.

# Ninth round, after the read of the previews (four read-only reads, reports of 1:03 to 1:04 PM MT, Dec 2, 2026).
# The manager's own amendments, entries C213 to C220 of NINTH-ROUND.md. This file is read last (its name sorts last).
# fix() corrects the NEW text of this round's earlier mends where the words it changes stand in one of them,
# and adds a mend of its own where they stand in the draft's own text. No writer's data file is changed on disk.
FIXLOG = []
def fix(entry, file, kits, old, new, count=1):
    assert file in OWNER, file
    assert old != new
    for k in kits:
        hits = [m for m in M if m['file'] == file and k in m['kits'] and old in m['new']]
        if hits:
            n = sum(m['new'].count(old) * m['count'] for m in hits)
            if n != count: print(f'BAD fix {entry} {file} {k}: the words stand {n} times in earlier mends, expected {count}: {old[:90]!r}')
            for m in hits:
                if len(m['kits']) > 1:
                    # this kit gets its own copy of the mend, straight after the one it came from
                    rest = [x for x in m['kits'] if x != k]
                    m2 = dict(m, kits=[k])
                    m['kits'] = rest
                    M.insert(M.index(m) + 1, m2)
                    m = m2
                m['new'] = m['new'].replace(old, new)
                if entry not in m['entry']: m['entry'] = m['entry'] + '+' + entry
                FIXLOG.append((entry, file, k, 'in mend', m['n']))
        else:
            add(entry, file, [k], old, new, count)
            FIXLOG.append((entry, file, k, 'own mend', M[-1]['n']))

FIXES = [
 # ---- C213. Whose word settles the final picture set.
 ('C213', 'kit/PROGRESS.md', SD,
  r"""his own words of that day, and not this message, settled the final picture set, the hours, the resolution, the review stops and the hold (`keysPendingWords`, `quality.pickedOn`, `film.finalResolutionWords`, `review.words`, `hold.liftedWords`).""",
  r"""his own words of that day, and not this message, settled the hours, the resolution, the review stops and the hold, as each key tells it (`quality.pickedOn`, `film.finalResolutionWords`, `review.words`, `hold.liftedWords`). The final picture set is not settled by those words alone: the opener he pastes says that it is approved and that its pictures are the targets, and his paste is his word for it (`keysPendingWords`)."""),
 ('C213', 'kit/PROGRESS.md', S,
  r"""The one art item that was open for Brandon, the form of the idol in `S12b`, is closed by his words of Dec 2, 2026 (`keysPendingWords`): it is kept as the picture shows it, as the manager recommended.""",
  r"""The one art item that was open for Brandon, the form of the idol in `S12b`, is closed (`world.openArt`): `S12b` is a key of the final picture set, which the opener he pastes approves (`keysPendingWords`), so the form is kept as the picture shows it, as the manager recommended. A note of his at a review stop can still change it."""),
 ('C213', 'kit/PROGRESS.md', SD,
  r"""the three review stops (`review.stops`, `review.words`); and the final picture set, every picture of it a key (`keys`, `keysPendingWords`). He named no number of hours, no resolution and no number of stops himself: his words are his yes to the manager's reply, which, by the manager's own account (`hold.exchange`), listed them. The manager read them back to him between 10:50 and 10:53 AM MT. He has not answered the read-back, and silence is not his yes. So what the read-back settled beyond his own words is named in the opener he pastes, and his paste is his word for it (`kit/10-KICKOFF.md`, Start the build).""",
  r"""and the three review stops (`review.stops`, `review.words`). He named no number of hours, no resolution and no number of stops himself: his words are his yes to the manager's reply, which, by the manager's own account (`hold.exchange`), listed them. The final picture set, every picture of it a key (`keys`, `keysPendingWords`), is not settled by those words alone: by the same account the reply offered him words for the pictures, and he did not use them. The manager read all of this back to him between 10:50 and 10:53 AM MT. He has not answered the read-back, and silence is not his yes. So the opener he pastes names the hours, the resolution and the stops and says that the final picture set is approved, and his paste is his word for it (`kit/10-KICKOFF.md`, Start the build)."""),
 ('C213', 'kit/PROGRESS.md', SD,
  r"""The five lines that had to be filled before a start are filled by his words of Dec 2, 2026 ("The hold", above), and the cap in force is the first cap, for the sound test (`elevenlabs.cap`).""",
  r"""The five lines that had to be filled before a start are filled ("The hold", above): four by his words of Dec 2, 2026, and the fifth, on the final picture set, by those words together with the opener he pastes, which says that the set is approved (`keysPendingWords`). The cap in force is the first cap, for the sound test (`elevenlabs.cap`)."""),
 ('C213', 'kit/10-KICKOFF.md', SD,
  r"""Two carry what your words of Dec 2, 2026 settled: the hold on the final plan is lifted (`hold.liftedWords`), and the final picture set is approved, with its pictures as the targets (`keysPendingWords`). The manager's read-back told you both""",
  r"""The first says what your words of Dec 2, 2026 settled: the hold on the final plan is lifted (`hold.liftedWords`). The second says that the final picture set is approved, with its pictures as the targets (`keysPendingWords`): you have not said that in words of your own. The manager's read-back told you both"""),
 ('C213', 'kit/10-KICKOFF.md', SD,
  r"""Every scene and thing picture of the final picture set is a key too, settled by your words of Dec 2, 2026 (`keysPendingWords`). The opener says in its Notes that the set is approved and that its pictures are the targets, and your paste is your word for it.""",
  r"""Every scene and thing picture of the final picture set is a key too (`keysPendingWords`). You have not approved the set in words of your own: the opener says in its Notes that it is approved and that its pictures are the targets, and your paste is your word for it."""),
 ('C213', 'kit/10-KICKOFF.md', S,
  r"""The one art item that was open, the form of the idol in `S12b`, is closed by the same words: it is kept as the picture shows it, as the manager recommended.""",
  r"""The one art item that was open, the form of the idol in `S12b`, is closed with it: `S12b` is one of those pictures, so its form is kept as the picture shows it, as the manager recommended."""),
 # ---- C214. The final render, rows 2 to 5 and a stop that is delivered again.
 ('C214', 'kit/08-BUILD-ORDER.md', SD,
  r"""- A stop's line under Status in `kit/PROGRESS.md` reads `not reached` until its block is delivered, `waiting` from then on, and `approved` once his words are logged.""",
  r"""- A stop's line under Status in `kit/PROGRESS.md` reads `not reached` until its block is delivered, `waiting` from then on, and `approved` once his words are logged. A stop that is delivered again reads `waiting` again from that delivery, until his words on it are logged. The line of Review stop 2 reads `approved` only once the manager's addendum has put his words in `elevenlabs.soundTest.approvedWords`: between his words and the addendum it stays `waiting`, and his words stand under "Notes from Brandon" (the manager's call, Dec 2, 2026)."""),
 ('C214', 'kit/08-BUILD-ORDER.md', SD,
  r"""and stop 3 is delivered again, with a new whole-film preview, once they are bought and placed. The final render and `BUILD COMPLETE` wait for them.""",
  r"""and stop 3 is delivered again, with a new whole-film preview, once they are bought and placed. The final render and `BUILD COMPLETE` wait for them, and for his answer to that delivery: an approval he gave to the earlier one stands for what it showed, and the new delivery asks the same one thing of the film with its sound (the manager's call, Dec 2, 2026)."""),
 ('C214', 'kit/08-BUILD-ORDER.md', SD,
  r"""his answer on the render host is in; no row of `elevenlabs.order` waits for his approval of the sound test.""",
  r"""his answer on the render host is in; no row of `elevenlabs.order` waits for his approval of the sound test; and, where he has approved it, rows 2 to 5 have ended, each file of them kept and placed or logged as unmade with its reason, and the whole-film preview he approved at Review stop 3 carried them (The three review stops, How they run)."""),
 # ---- C215. An opener whose ElevenLabs line names a smaller number, or none.
 ('C215', 'AGENTS.md', SD,
  r"""no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum; and where the sentence on the private sound repo is missing""",
  r"""no paid call is made until the manager's addendum, which, where the line names a number, sets the cap to it and with it the credits kept for his notes and the test list; and where the sentence on the private sound repo is missing"""),
 ('C215', 'kit/08-BUILD-ORDER.md', SD,
  r"""no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum; and where the sentence on the private sound repo is missing""",
  r"""no paid call is made until the manager's addendum, which, where the line names a number, sets the cap to it and with it the credits kept for his notes and the test list; and where the sentence on the private sound repo is missing"""),
 ('C215', 'kit/PROGRESS.md', SD,
  r"""no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum; and where the sentence on the private sound repo is missing""",
  r"""no paid call is made until the manager's addendum, which, where the line names a number, sets the cap to it and with it the credits kept for his notes and the test list; and where the sentence on the private sound repo is missing"""),
 ('C215', 'kit/10-KICKOFF.md', SD,
  r"""no paid call takes the running total past your number (none is made where you name no number) until the manager's addendum.""",
  r"""no paid call is made until the manager's addendum. Where your line names a number, that addendum sets the cap to it, and with it the credits kept for your notes and the test list."""),
 ('C215', 'kit/12-SOUND.md', SD,
  r"""no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).""",
  r"""no paid call is made until the manager's addendum, which, where the line names a number, sets the cap to it and with it the credits kept for his notes and the test list (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth)."""),
 ('C215', 'kit/PROGRESS.md', SD,
  r"""and of each of the three sentences that is missing from its Notes (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).""",
  r"""and of each of the three sentences that is missing from its Notes (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth). Where its ElevenLabs line names a smaller number than `elevenlabs.cap`, or no number, or its Notes leave out the sentence on the private sound repo, no paid call is made until the manager's addendum (the same place)."""),
 # ---- C216. The price test.
 ('C216', 'kit/12-SOUND.md', SD,
  r"""What was charged is compared with `elevenlabs.statedPrices.soundCreditsPerSecond` times the seconds asked for, rounded to the nearest credit. The first call on the other model is compared the same way.""",
  r"""That call is the model test's own clip of that sound on that model, one of the six, and is not bought a second time. What was charged is compared with `elevenlabs.statedPrices.soundCreditsPerSecond` times the seconds asked for. A difference of less than one credit is the account's rounding: it is logged and buying goes on (1.5 seconds at 11 credits a second is 16.5, so a charge of 16 or of 17 passes; `elevenlabs.priceTest.plannedCredits` counts 17). The first call on the other model is compared the same way."""),
 ('C216', 'kit/12-SOUND.md', SD,
  r"""If either differs, buying stops, the whole list and the sound test are counted again at the charged price""",
  r"""If either differs by one credit or more, buying stops, the whole list and the sound test are counted again at the charged price"""),
 ('C216', 'kit/10-KICKOFF.md', SD,
  r"""If the price charged differs from the stated price, buying stops, and the manager resizes the test list by addendum so that the sound test fits the first cap.""",
  r"""If the price charged on the first call differs from the stated price by a credit or more, buying stops, and the manager resizes the test list by addendum so that the sound test fits the first cap."""),
 ('C216', 'kit/00-README.md', SD,
  r"""If the price charged differs from the stated price, buying stops and the manager gets the numbers at once""",
  r"""If the price charged differs from the stated price by a credit or more, buying stops and the manager gets the numbers at once"""),
 # ---- C217. What row 1 remakes, and the one exception to the order.
 ('C217', 'kit/12-SOUND.md', SD,
  r"""The six clips of the model test are kept as they came, each with its results of section 6 on its record.""",
  r"""The six clips of the model test are kept as they came, each with its results of section 6 on its record, and none is made again: the one remake of row 1 is for a take of the test list that failed a check."""),
 ('C217', 'kit/12-SOUND.md', SD,
  r"""Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order.""",
  r"""Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order. One exception: the remakes Brandon's notes at Review stop 2 ask for are row 7, and they are bought at once, while rows 2 to 5 still wait."""),
 # ---- C218. The ignore file.
 ('C218', 'kit/08-BUILD-ORDER.md', SD,
  r"""clones it at `audio/private/`, which the public repo ignores, and makes a test push to it.""",
  r"""clones it at `audio/private/`, which the public repo ignores, and makes a test push to it. The ignore file, `.gitignore` at the root of the public repo, ships with the kit and holds the lines `audio/private/` and `public/audio/`. The lead reads it before the clone and, if a line is missing, adds it and commits that first; after the clone, `git status` in the public repo must list nothing under `audio/private/`."""),
 ('C218', 'kit/12-SOUND.md', SD,
  r"""and clones it at `audio/private/`, which the public repo ignores. It is not the build repo, which stays public.""",
  r"""and clones it at `audio/private/`, which the public repo ignores: `.gitignore` at its root ships with the kit and holds the lines `audio/private/` and `public/audio/`, and the lead checks both before the clone (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 7). It is not the build repo, which stays public."""),
 ('C218', 'kit/05-ARCHITECTURE.md', SD,
  "audio/private/         the private sound repo, cloned here and ignored by git   (build team)",
  "audio/private/         the private sound repo, cloned here and ignored by git   (build team)\n.gitignore             ships with the kit with two lines, audio/private/ and public/audio/; the build adds its own"),
 # ---- C219. What waits at Review stop 2, said whole in the places that stopped short.
 ('C219', 'kit/12-SOUND.md', SD,
  r"""What waits at the stop is everything after the sound test: rows 2 to 5, and the full cap.""",
  r"""What waits at the stop is everything after the sound test: rows 2 to 5, and the full cap; and while those rows wait, the final render and `BUILD COMPLETE` wait for them (`kit/08-BUILD-ORDER.md`, The three review stops)."""),
 ('C219', 'kit/08-BUILD-ORDER.md', SD,
  r"""It holds only further paid ElevenLabs calls, and never the gate of this phase.""",
  r"""It holds further paid ElevenLabs calls and never the gate of this phase. While rows 2 to 5 of `elevenlabs.order` wait for his approval, the final render and `BUILD COMPLETE` wait for them (The three review stops, below)."""),
 ('C219', 'kit/PROGRESS.md', SD,
  r"""It holds only further paid ElevenLabs calls and never the gate of the phase""",
  r"""It holds further paid ElevenLabs calls and never the gate of the phase; while rows 2 to 5 wait for his approval, the final render and `BUILD COMPLETE` wait for them"""),
 # ---- C220. Small wordings.
 ('C220', 'AGENTS.md', SD,
  r"""a cap that is not a number does not fail the start, and neither does `elevenlabs.heldForNotes`, which is the manager's number, not a slot, and is set with the cap. While either holds no number there is no call to ElevenLabs of any kind, not even a test.""",
  r"""a cap that is not a number does not fail the start, and it means no call to ElevenLabs of any kind, not even a test [HOUSE-RULES.md rule 17]. `elevenlabs.heldForNotes` is the manager's number and no slot: it is set with the cap, and while either holds no number no call to ElevenLabs of any kind is made."""),
 ('C220', 'kit/10-KICKOFF.md', SD,
  r"""Two places say it: the first lines of this file""",
  r"""Two places would say it: the first lines of this file"""),
 ('C220', 'kit/10-KICKOFF.md', SD,
  r"""The manager rewrote both on Dec 2, 2026, when the kit was made final.""",
  r"""The manager rewrote both on Dec 2, 2026, when the kit was made final, and neither says draft now."""),
 ('C220', 'kit/08-BUILD-ORDER.md', SD,
  r"""(it holds the With Prompt cut, and so `BUILD COMPLETE`).""",
  r"""(it holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it)."""),
 ('C220', 'kit/10-KICKOFF.md', SD,
  r"""If the real prices turn out higher, the build stops paying before the cap and the manager brings you the number.""",
  r"""If the real prices turn out higher, the build stops paying before the cap. The manager answers alone where the whole sound list still fits inside the full cap, and brings you the numbers only where it does not (`kit/12-SOUND.md`, 5. Spending)."""),
 ('C220', 'kit/12-SOUND.md', SD,
  r"""It is not under `public/audio/`, which the public repo ignores.""",
  r"""It is not under `public/audio/`, which the public repo ignores: the world's code imports it at build time, so the live world gets it inside its code and not as a file of its own."""),
 ('C220', 'AGENTS.md', SD,
  r"""the rows of `ASSETS.md` and the pack index. After each cue""",
  r"""the rows of `ASSETS.md` and the pack index, `audio/packs.json`. After each cue"""),
 ('C220', 'AGENTS.md', SD,
  r"""because the cap held no number or the repo could not be made""",
  r"""because the opener he pasted did not name it or the repo could not be made"""),
 ('C220', 'kit/08-BUILD-ORDER.md', SD,
  r"""because the cap held no number or the repo could not be made""",
  r"""because the opener he pasted did not name it or the repo could not be made"""),
 ('C220', 'kit/01-BRIEF.md', SD,
  r"""because the cap held no number or the repo could not be made""",
  r"""because the opener he pasted did not name it or the repo could not be made"""),
 ('C220', 'kit/08-BUILD-ORDER.md', SD,
  r"""Then the private sound repo (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live).""",
  r"""Then the private sound repo (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live). It is created whatever `elevenlabs.cap` reads: his music file, the stems and the mixed soundtracks are kept in it too."""),
]
if not os.environ.get('NOFIX'):
    for _x in FIXES: fix(*_x)

# Ninth round, the confirm pass (four read-only reads of the changed lines, reports of 1:22 to 1:25 PM MT, Dec 2, 2026).
# The manager's own amendments, entries C221 to C224 of NINTH-ROUND.md.
_HOLD = r"""and where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum"""
_HOLD_NEW = _HOLD + r""". Either is a hold of the opener check. Write the result of the check on the "Opener hold" line under Status in `kit/PROGRESS.md`: `none`, or what is held back. `npm run sound` makes no paid call unless that line reads `none`, and a hold written there is changed to `none` only on the manager's addendum. Where the sentence on the pictures is missing, the pictures of `keys` stay the targets by the manager's call, and no status and no review block says that Brandon approved the set until the manager's addendum brings his words on it"""
_REMAKE = r"""one remake of each test file that failed a check"""
_REMAKE_NEW = r"""one remake of each take of the test list that failed a check"""
FIXES2 = [
 # ---- C221. The hold of the opener check stands where the buyer reads it.
 ('C221', 'kit/PROGRESS.md', SD,
  "- Review stop 3 (Phase 6, holds the final render and `BUILD COMPLETE`): not reached\n- Quality check: not reached",
  "- Review stop 3 (Phase 6, holds the final render and `BUILD COMPLETE`): not reached\n- Opener hold: not checked\n- Quality check: not reached"),
 ('C221', 'kit/PROGRESS.md', SD,
  r"""The "Build:" line takes one of three values: `not started`, `in progress`, `complete`.""",
  r"""The "Build:" line takes one of three values: `not started`, `in progress`, `complete`. The "Opener hold:" line reads `not checked` until the opener check of Phase 0 has run, and from then on `none` or what the check holds back (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1). `npm run sound` makes no paid call unless it reads `none`."""),
 ('C221+C222', 'kit/08-BUILD-ORDER.md', SD, _HOLD, _HOLD_NEW),
 ('C221+C222', 'AGENTS.md', SD, _HOLD, _HOLD_NEW),
 ('C221+C222', 'kit/PROGRESS.md', SD, _HOLD, _HOLD_NEW),
 ('C221', 'kit/PROGRESS.md', SD,
  r"""or its Notes leave out the sentence on the private sound repo, no paid call is made until the manager's addendum (the same place).""",
  r"""or its Notes leave out the sentence on the private sound repo, no paid call is made until the manager's addendum, and the "Opener hold" line under Status says so (the same place)."""),
 ('C221', 'kit/05-ARCHITECTURE.md', SD,
  r"""It makes no paid call until the private sound repo exists and a test push to it has succeeded (`elevenlabs.sourceRepo`).""",
  r"""It makes no paid call until the private sound repo exists and a test push to it has succeeded (`elevenlabs.sourceRepo`). It makes no paid call unless the "Opener hold" line under Status in `kit/PROGRESS.md` reads `none` (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1)."""),
 ('C221', 'kit/08-BUILD-ORDER.md', SD,
  r"""and the private sound repo exists and a test push to it has succeeded (Phase 0, step 7), buying does not wait for Phase 5""",
  r"""and the private sound repo exists and a test push to it has succeeded (Phase 0, step 7), and no hold of the opener check stands (Phase 0, step 1), buying does not wait for Phase 5"""),
 ('C221', 'kit/08-BUILD-ORDER.md', SD,
  r"""once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number and the private sound repo exists: first the sound test""",
  r"""once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, the private sound repo exists and no hold of the opener check stands (Phase 0, step 1): first the sound test"""),
 ('C221', 'kit/08-BUILD-ORDER.md', SD,
  r"""and needs the cap and the credits kept for his notes, each a number, and the private sound repo.""",
  r"""and needs the cap and the credits kept for his notes, each a number, the private sound repo, and no hold of the opener check (Phase 0, step 1)."""),
 ('C221', 'kit/12-SOUND.md', SD,
  r"""Buying starts at the start of Phase 2, once the cap and the credits kept for his notes are each a number and the private sound repo exists (section 10).""",
  r"""Buying starts at the start of Phase 2, once the cap and the credits kept for his notes are each a number, the private sound repo exists (section 10) and no hold of the opener check stands: the "Opener hold" line under Status in `kit/PROGRESS.md` reads `none` (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1)."""),
 ('C221', 'AGENTS.md', SD,
  r"""before the private sound repo exists, past the cap in force or on a model the kit does not name""",
  r"""before the private sound repo exists, while a hold of the opener check stands, past the cap in force or on a model the kit does not name"""),
 ('C221', 'kit/addenda/README.md', SD,
  r"""it buys rows 2 to 5 of `elevenlabs.order` only once `elevenlabs.soundTest.approvedWords` holds his words.""",
  r"""it buys rows 2 to 5 of `elevenlabs.order` only once `elevenlabs.soundTest.approvedWords` holds his words. A hold of the opener check (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1) ends only by an addendum from the manager; the Builder then sets the "Opener hold" line under Status in `kit/PROGRESS.md` to `none`."""),
 # ---- C222. Where the opener's sentence on the pictures is missing (the builder's lines are in the C221+C222 fixes above).
 ('C222', 'kit/10-KICKOFF.md', SD,
  r"""Where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).""",
  r"""Where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum. Where the sentence on the pictures is missing, the pictures stay the targets by the manager's call, nothing the build sends you says that you approved the set, and the manager asks you (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth)."""),
 # ---- C223. Review stop 3 delivered again: what it turns on, the freeze, the music file, and a film with no generated sound.
 ('C223', 'kit/08-BUILD-ORDER.md', SD,
  r"""Where rows 2 to 5 of `elevenlabs.order` still wait for his approval when Review stop 3 is delivered, the block of stop 3 says so in one line, and stop 3 is delivered again, with a new whole-film preview, once they are bought and placed.""",
  r"""Where the sound test has been delivered and the whole-film preview of Review stop 3 does not carry rows 2 to 5 of `elevenlabs.order`, because they still wait for his approval or are not yet all bought and placed, the block of stop 3 says so in one line, and stop 3 is delivered again once they are bought and placed. Placing them is a change the freeze allows the teams (Phase 6, step 4): they fill their events and move no timing. The freeze is logged again on the commit that holds them; the new delivery is made from that commit, names it and carries a new whole-film preview; the stills of the earlier delivery stand, since placing a sound changes no picture."""),
 ('C223', 'kit/08-BUILD-ORDER.md', SD,
  r"""and the new delivery asks the same one thing of the film with its sound (the manager's call, Dec 2, 2026).""",
  r"""and the new delivery asks the same one thing of the film with its sound (the manager's call, Dec 2, 2026).
- Stop 3 again for the music: where his music file arrives after a delivery of stop 3, the cut is re-timed to its bars (Phase 6, step 4), the freeze is logged again on the new commit, and stop 3 is delivered again from it, with a new whole-film preview. The final render waits for his answer to that delivery (the manager's call, Dec 2, 2026).
- Stop 3 while no sound can be bought: where Review stop 2 reads `not reached` when Review stop 3 is delivered and no paid call can be made as things stand (the config holds no number, a hold of the opener check stands, the private sound repo could not be made, or buying has stopped for the manager's answer), stop 2 holds nothing. A sound that is not made never holds a gate (`AGENTS.md`, Stop conditions, 4), and it does not hold the final render either: the block of stop 3 says in one line what generated sound the film carries, if any, and why it carries no more, and his approval of that delivery accepts the film as it showed it. Where a paid call can still be made, the block of stop 3 says the same in one line, the final render waits until row 1 of `elevenlabs.order` has ended and stop 2 is delivered, and from then on the line "Stop 2 with no answer", above, holds (the manager's call, Dec 2, 2026)."""),
 ('C223', 'kit/08-BUILD-ORDER.md', SD,
  r"""If his music file arrives after the freeze, re-timing the cut to its bars is the one change the freeze allows the teams: the takes stay, only the cut points move, and a new whole-film preview goes to him (the planner's call, Dec 1, 2026).""",
  r"""If his music file arrives after the freeze, re-timing the cut to its bars is a change the freeze allows the teams: the takes stay, only the cut points move, the freeze is logged again on the new commit, and stop 3 is delivered again from it, with a new whole-film preview (the planner's call, Dec 1, 2026; that it is a new delivery of stop 3 is the manager's call, Dec 2, 2026). The other change it allows them is placing the sounds of rows 2 to 5 of `elevenlabs.order` that are bought after it, where they waited for his approval of the sound test: they fill their events and move no timing, the freeze is logged again on the commit that holds them, and stop 3 is delivered again from it (The three review stops, How they run)."""),
 ('C223', 'kit/08-BUILD-ORDER.md', SD,
  r"""Review stop 3 is approved in Brandon's words; his music file has arrived, is mapped, and the cut is re-timed to its bars;""",
  r"""Review stop 3 is approved in Brandon's words, on its latest delivery; his music file has arrived, is mapped, and the cut is re-timed to its bars, and the whole-film preview he approved at Review stop 3 was cut to it;"""),
 ('C223', 'kit/08-BUILD-ORDER.md', SD,
  r"""no row of `elevenlabs.order` waits for his approval of the sound test; and, where he has approved it, rows 2 to 5 have ended, each file of them kept and placed or logged as unmade with its reason, and the whole-film preview he approved at Review stop 3 carried them (The three review stops, How they run).""",
  r"""and the sound is as far as it can go, by the line of Review stop 2 under Status in `kit/PROGRESS.md`. Where it reads `approved`, rows 2 to 5 of `elevenlabs.order` have ended, each file of them kept and placed or logged as unmade with its reason, and the whole-film preview he approved at Review stop 3 carried them. Where it reads `waiting`, the final render waits for his approval of the sound test. Where it reads `not reached`, the final render waits while a paid call can still be made; where none can be made as things stand, the block of the delivery of stop 3 he approved said what generated sound the film carries and why it carries no more (The three review stops, How they run)."""),
 ('C223', 'kit/08-BUILD-ORDER.md', SD,
  r"""Review stop 2 then reads `not reached` and holds nothing.""",
  r"""Review stop 2 then reads `not reached` and holds nothing. The same holds wherever stop 2 reads `not reached` and no paid call can be made as things stand: a hold of the opener check stands, the private sound repo could not be made, or buying has stopped for the manager's answer (The three review stops, How they run)."""),
 ('C223', 'kit/10-KICKOFF.md', SD,
  r"""is worked as a review round, and a new preview and new stills come to you (`kit/08-BUILD-ORDER.md`, Phase 6 · The whole piece and the film preview).""",
  r"""is worked as a review round, and a new preview and new stills come to you (`kit/08-BUILD-ORDER.md`, Phase 6 · The whole piece and the film preview). Stop 3 can also come to you again without a note of yours, with a new whole-film preview, in two cases: where the rest of the sound was bought and placed after the preview you saw, because it waited for your approval of the sound test, and where your music file arrived after it. The final render waits for your answer to the latest delivery. Where the film of stop 3 carries no generated sound, or not all of it, its block says so in one line, and why (`kit/08-BUILD-ORDER.md`, The three review stops)."""),
 # ---- C224. Small wordings.
 ('C224', 'kit/10-KICKOFF.md', SD,
  r"""If the price charged on the first call differs from the stated price by a credit or more, buying stops""",
  r"""If the price charged on the first call on either sound model differs from the stated price by one credit or more, buying stops"""),
 ('C224', 'kit/10-KICKOFF.md', SD,
  r"""The manager answers alone where the whole sound list still fits inside the full cap, and brings you the numbers only where it does not""",
  r"""The manager answers alone where the whole sound list still fits inside the full cap less the credits kept for your notes under it, and brings you the numbers only where it does not"""),
 ('C224', 'kit/08-BUILD-ORDER.md', SD,
  r"""The ignore file, `.gitignore` at the root of the public repo, ships with the kit""",
  r"""The Git ignore file, `.gitignore` at the root of the public repo, ships with the kit"""),
 ('C224', 'kit/09-QA-GAUNTLET.md', SD,
  r"""nothing the ignore file lists is in `dist/`""",
  r"""nothing the Vercel ignore file, `.vercelignore`, lists is in `dist/`"""),
 ('C224', 'kit/09-QA-GAUNTLET.md', SD,
  r"""built with the ignore file applied, its folder rules starting with a slash""",
  r"""built with the Vercel ignore file applied, its folder rules starting with a slash"""),
 ('C224', 'kit/05-ARCHITECTURE.md', SD,
  r"""`.vercelignore` lists what must not ship.""",
  r"""`.vercelignore` lists what must not ship; `/audio/private/` is one of its lines, so that a deploy made from a workspace never uploads the source sounds."""),
 ('C224', 'kit/10-KICKOFF.md', SD,
  r"""carries this kit at its root: `AGENTS.md`, `kit/`, `config/showcase.json`, `world/` and `sound/`.""",
  r"""carries this kit at its root: `AGENTS.md`, `kit/`, `config/showcase.json`, `world/`, `sound/` and `.gitignore`."""),
 ('C224', 'kit/12-SOUND.md', SD,
  r"""a file of the sound test at the end of row 1, every other file only after the whole first pass""",
  r"""a take of the test list at the end of row 1, every other file only after the whole first pass"""),
] + [('C224', f, SD, _REMAKE, _REMAKE_NEW) for f in (
  'AGENTS.md', 'kit/00-README.md', 'kit/01-BRIEF.md', 'kit/05-ARCHITECTURE.md', 'kit/07-QUALITY-BAR.md',
  'kit/08-BUILD-ORDER.md', 'kit/10-KICKOFF.md', 'kit/12-SOUND.md', 'kit/PROGRESS.md')]
if not os.environ.get('NOFIX'):
    for _x in FIXES2: fix(*_x)

# Ninth round, the second confirm pass (four read-only reads of the lines C221 to C224 changed, reports of 1:41 to 1:45 PM MT, Dec 2, 2026).
# No reader reported a blocker. The manager's own amendments, entry C225 of NINTH-ROUND.md: six wordings, each named by a reader in one line.
_APPROVED = r"""and no status and no review block says that Brandon approved the set until the manager's addendum brings his words on it"""
_APPROVED_NEW = r'''and no message to him says that Brandon approved the set until the manager's addendum brings his words on it: where a message would say "its approved picture", it says "its picture"'''
FIXES3 = [
 # 1. What his approval is taken for, where the film of stop 3 carries no generated sound or not all of it.
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""the block of stop 3 says in one line what generated sound the film carries, if any, and why it carries no more, and his approval of that delivery accepts the film as it showed it. Where a paid call can still be made, the block of stop 3 says the same in one line, the final render waits""",
  r"""the block of stop 3 says in one line what generated sound the film carries, if any, why it carries no more, and that the final film is rendered with that sound and no more if he approves; his approval of that delivery then accepts the film as it showed it. Where a paid call can still be made, the block of stop 3 says in one line what generated sound the film carries and that the rest is still to be bought, the final render waits"""),
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""the block of the delivery of stop 3 he approved said what generated sound the film carries and why it carries no more (The three review stops, How they run).""",
  r"""the block of the delivery of stop 3 he approved said what generated sound the film carries, why it carries no more, and that the final film is rendered with that sound and no more (The three review stops, How they run)."""),
 ('C225', 'kit/10-KICKOFF.md', SD,
  r"""Where the film of stop 3 carries no generated sound, or not all of it, its block says so in one line, and why (`kit/08-BUILD-ORDER.md`, The three review stops).""",
  r"""Where the film of stop 3 carries no generated sound, or not all of it, its block says so in one line, and why; where no more can be bought as things stand, the same line says that the final film is rendered that way if you approve (`kit/08-BUILD-ORDER.md`, The three review stops)."""),
 # 2. The cases in which no paid call can be made: the list is not closed, and names the two cases AGENTS.md, Stop conditions, 4, names.
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""a hold of the opener check stands, the private sound repo could not be made, or buying has stopped for the manager's answer (The three review stops, How they run).""",
  r"""a hold of the opener check stands, the private sound repo could not be made, the ElevenLabs key is missing or cannot be used, paid calls fail, or buying has stopped for the manager's answer (The three review stops, How they run)."""),
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""(the config holds no number, a hold of the opener check stands, the private sound repo could not be made, or buying has stopped for the manager's answer)""",
  r"""(the config holds no number, a hold of the opener check stands, the private sound repo could not be made, the ElevenLabs key is missing or cannot be used, paid calls fail, or buying has stopped for the manager's answer)"""),
 # 3. What the freeze lets the teams place: every sound bought after it, as "Stop 2 with no answer" has it, and a remake his notes ask for.
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""The other change it allows them is placing the sounds of rows 2 to 5 of `elevenlabs.order` that are bought after it, where they waited for his approval of the sound test: they fill their events""",
  r"""The other change it allows them is placing the sounds that are bought after it: they fill their events"""),
 ('C225', 'kit/10-KICKOFF.md', SD,
  r"""where the rest of the sound was bought and placed after the preview you saw, because it waited for your approval of the sound test, and where your music file arrived after it.""",
  r"""where the rest of the sound was bought and placed after the preview you saw, and where your music file arrived after it."""),
 # 4. When stop 3 is delivered again: once rows 2 to 5 have ended, as the final render has it (a file may end unmade).
 ('C225', 'kit/08-BUILD-ORDER.md', SD,
  r"""the block of stop 3 says so in one line, and stop 3 is delivered again once they are bought and placed. Placing them is a change""",
  r"""the block of stop 3 says so in one line, and stop 3 is delivered again once those rows have ended, each file of them kept and placed or logged as unmade with its reason. Placing them is a change"""),
 # 5. Where the opener's sentence on the pictures is missing: every message to him, and the word to use.
 ('C225', 'kit/08-BUILD-ORDER.md', SD, _APPROVED, _APPROVED_NEW),
 ('C225', 'AGENTS.md', SD, _APPROVED, _APPROVED_NEW),
 ('C225', 'kit/PROGRESS.md', SD, _APPROVED, _APPROVED_NEW),
]
if not os.environ.get('NOFIX'):
    for _x in FIXES3: fix(*_x)

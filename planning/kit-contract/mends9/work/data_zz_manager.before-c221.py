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

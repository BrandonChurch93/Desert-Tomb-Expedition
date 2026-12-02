Process review, Desert Tomb Expedition kit draft. Read-only; nothing edited. Paths are inside planning/kit-draft/. 21 items, most serious first.

1. HIGH, MEASURED. kit/08-BUILD-ORDER.md:181 "A cap that arrives later, in Brandon's quoted words with their date, starts the buying at once" against kit/12-SOUND.md:80 "the manager writes it into the config by addendum ... and buying starts at row 1", kit/05-ARCHITECTURE.md:104 (`elevenlabs.cap` is never tuned by the build) and 05:225 (`sound` makes no call while the config's cap is not a number). The same split for the model pick: 12-SOUND:98 (manager's addendum, then row 2) against 08:103 and 08:236 (builder logs his pick and buying carries on). A builder who gets the number or the pick typed in the build chat cannot tell whether to buy or wait. Fix: 08:181 and 08:103 say "buying starts when the manager's addendum has put it in the config (kit/12-SOUND.md, 5. Spending)".

2. HIGH, MEASURED. kit/05-ARCHITECTURE.md:56 "Startup fails loudly on ... a picture of `keys` or `keysPending` that is missing, or whose sha256 is not the one recorded" against AGENTS.md:146 "A missing or changed pending picture is not this stop: say so in a FOR THE MANAGER line and build from the rest". One file stops the program, the other says build on. Fix: 05:56 fails startup for `keys` only; a pending picture is a logged warning and a FOR THE MANAGER line.

3. MEDIUM, MEASURED. kit/07-QUALITY-BAR.md:213-214 "Two waits in this build have no limit ... The wake-up is paused only at these two (AGENTS.md, Waits)" against AGENTS.md:129-140, which has three: the quality check, the wait for his answer (Review stop 1, Review stop 3, the music file, the resolution and host), and the wait after a blocked turn. 07's "last wait" covers only stop 3. A builder on 07 would keep the wake-up running after a blocked turn. Fix: 07:213-214 names the three waits as AGENTS.md has them, or just cites AGENTS.md, Waits.

4. MEDIUM, MEASURED. Review stop 2 reads two ways. config `elevenlabs.order` rows 2 to 6 and kit/12-SOUND.md:86-99 put the stop after the whole first pass and the remakes (12:99 "Review stop 2 moves to after it"), so it holds only row 7, his notes, up to `elevenlabs.heldForNotes`. kit/10-KICKOFF.md:57, 78 and 188 ("the first sounds", "What the next credits should go to", "Every further paid ElevenLabs call"), 08:214 and `review.stops` read to the owner as a sample before the main spend. By then about 9,560 credits plus remakes are spent. Fix: 10-KICKOFF stop 2 row and `review.stops[1].shows` say "the whole first pass of the list", and that what waits is the credits kept for his notes.

5. MEDIUM, MEASURED. kit/PROGRESS.md:45, Phase 5 row: "Sound: the model test, then the sound list ..." and "Review stop 2: the model test, then one sampler for each group". Old form. C22, KIT-DESIGN section 9, 08:185 and 10:54-57 have the model test going to him from Phase 2 and stop 2 showing the sounds on the model he picked with the test again beside them. Fix: reword the row to the section 9 words.

6. MEDIUM, MEASURED. kit/08-BUILD-ORDER.md:135, Review stop 1: one still, `gallery.look` beside `LOOK`. kit/07-QUALITY-BAR.md:93 asks for two (`gallery.look` beside `LOOK` and `gallery.test` beside its scene picture), C27 says every unit is shown as its test still beside its picture, and 10-KICKOFF:77 asks him to check "its picture and ... your look pick". Fix: 08:135 adds `gallery.test` beside `S08`.

7. MEDIUM, MEASURED. kit/07-QUALITY-BAR.md:325: the nineteen settled points "are pending his last look like the pictures". KIT-DESIGN section 8: only a point that rests on a pending picture is marked pending; the rest are the manager's rulings that his word can change (the config writer's fix list says the same). Fix: drop "and they are pending his last look like the pictures"; write "his word changes any of them".

8. MEDIUM, MEASURED. `quality.pickedOn` and `elevenlabs.capWords`. Config: "see quality.hours" and "see elevenlabs.cap". But 05:56 needs `quality.hours` to be a number, and AGENTS.md:113-117, 07:317 and 09:132 say his words and the date are in `quality.pickedOn` and `elevenlabs.capWords`. kit/CLOCK.json points back to `quality.pickedOn`. Once hours and cap hold bare numbers, the two "see ..." pointers lead to no words. Also the start check (AGENTS.md:152, 08:27) says `quality.hours` "must hold Brandon's words". Fix: the manager fills the number in hours/cap and the words with date in pickedOn/capWords; the start check names `quality.pickedOn`.

9. MEDIUM, MEASURED. kit/12-SOUND.md:81 "Every status says \"0 credits (no cap set)\"" against kit/shared/status.md:17, AGENTS.md:168 and 08:181 "0 credits (no budget set)". Fix: 12:81 uses the shared words.

10. MEDIUM, MEASURED. AGENTS.md:103 (The floor) "the QA gauntlet once" against 08:250 and 09:7 "`work.gauntletPasses` passes" (config: 2). Fix: AGENTS.md:103 cites `work.gauntletPasses`.

11. MEDIUM, STATED. config `elevenlabs.heldForNotes` 2000 is "at a 15,000 cap ... set with the cap", and 12-SOUND:105 uses it as the limit for rows 1 to 5. No file says who resets it if he names another number after a start (12:80 covers only the cap). Fix: 12:80 adds "the same addendum sets `elevenlabs.heldForNotes`".

12. LOW, MEASURED. config `elevenlabs.modelTest.note` "labelled A and B with no model name" against "unlabelled" in 08:103, 08:176, 10:54, 00-README:93 and section 9. 12-SOUND section 9 explains it (letters, no model name). Fix: say "marked A and B, with no model name" in all, or keep "unlabelled" and cite 12-SOUND, 9.

13. LOW, MEASURED. "the side room" in AGENTS.md:36, 08:100, 10:121, 01-BRIEF:65, 05:276. Desert has no unit of that name; 07:78 and 09:52 say "the treasury (`treasury`)". Fix: use the treasury wording in all.

14. LOW, MEASURED. kit/08-BUILD-ORDER.md:228 adds "the prompt text if it is still missing" to what can lead to the wait for his answer; AGENTS.md:138 lists four and says "all four". Fix: AGENTS.md:138 adds the same clause.

15. LOW, MEASURED. kit/10-KICKOFF.md:83 "the stop is shown again once" against 08:223 "made again on his notes, as often as it takes, and shown again each time". Fix: 10:83 "shown again after each round of notes".

16. LOW, MEASURED. kit/12-SOUND.md:97 "every status after it repeats the question until he answers" against 08:220 "Never ask twice for the same answer" and 12:97's own "asks him once". Fix: say the open question stays on the Decision needed line; it is not asked anew.

17. LOW, MEASURED. Phase 6 order: 08:200-201 delivers Review stop 3, then freezes; 09:58-59 takes "as shown at Review stop 3" stills from the frozen commit, and 07:158 counts a film-shot number only after the freeze. The stills he approves at stop 3 are made before the freeze. Fix: one line in 08 Phase 6 that stop 3's stills are re-taken on the frozen commit for the gauntlet, or freeze first.

18. LOW, MEASURED. kit/07-QUALITY-BAR.md:156 `hands.test` "with the torch and the pry bar held up"; config and C39 say "the tools held up", beside `T-A`, `T-B`, `T-C`. The sun disc (T-C) is left unsaid. Fix: one clause that the disc is judged by its compare still and the clip, not in this still.

19. LOW, STATED. 08:44 writes `in progress` and 08:252 `complete` on the "Build:" line; section 18 fixes only the draft wording. No file lists the allowed values. Fix: PROGRESS Status notes the three values.

20. LOW, MEASURED. 08:5 "mark it done, commit, push, deploy, deliver the status, start the next phase" reads as one phase after another; 08:9 says Phases 3 and 4 run together and sound buying from Phase 2. Fix: 08:5 adds "except where phases run together, below".

21. LOW, STATED. kit/07-QUALITY-BAR.md:131 gives the camera of `S10` as 3.1 m over the floor; kit/06-ASSETS.md:90 "about 3". C27's +1.43 with `walk.eyeHeightM` 1.65 gives 3.08. Same thing, two roundings.

Checked and found clean:
- Every Brandon quote of 17 characters or more in AGENTS.md, 00, 01, 03, 05, 07, 08, 09, 10, 12, PROGRESS and addenda/README is word for word in KIT-DESIGN section 4 (by script). "These look great!" is used only for the look of the messages and for S13 and S13b having been seen; PROGRESS:274-279 states what it does not cover. Nothing reads as lifting the hold or approving the pictures or the four numbers.
- Every dotted config key these files name exists in config/showcase.json; every `npm run` command is in the contract's list; all 14 view ids and 12 unit ids exist.
- C27: no "match still" anywhere; "R1 only" survives only for low views and compare stills; 07:131, 08:158-159 and PROGRESS:120 say Desert has no low view and `burial.test` is judged by every critic.
- C29 and C39: `scorpion.test` and `hands.test` agree in config, 07 and 08.
- C32: no "while the kit is a draft"; only PROGRESS:7 and 10-KICKOFF:5 call the kit a draft (C21).
- C33: U04 words in sound/cues.json, `danger.causes[].cue` and `danger.returnCue` U06 match; the sha256 of cues.json, layout.json and inventory.json match the contract and the config.
- C34: "a short play holds no gate" is in AGENTS.md:36, 07:78, 08:100, 08:197, 08:204, 09 row 23 and 10:121.
- C35 is Swamp only. C40 needs no change.
- Holds of the three review stops, "the manager may release none", states `not reached / waiting / approved` and `not reached / waiting / answered`: the same in AGENTS.md, 08, 10, PROGRESS and config.
- House rules: aim 9 and minimum 7, half the hours held back, no call before a numeric budget, MEASURED/STATED/UNKNOWN, file names 11 to 15, the public review page and the "Try it out" / "How it's made" buttons are all restated correctly. PROGRESS has every heading section 18 lists, plus "QA results" and "For Brandon to decide" that 09 names.

Not got to (time ran out):
- kit/01-BRIEF.md, kit/03-METHOD.md, kit/05-ARCHITECTURE.md, kit/00-README.md and kit/PROGRESS.md were searched and read in parts, not end to end.
- kit/shared/quality-bar.md, status.md, openers.md, closing-blocks.md and PERPLEXITY-FACTS.md were looked up by rule number only; rule numbers cited in the kit (for example 15, 28 to 37, 43 to 54) were not each checked against their text.
- Heading citations were spot-checked against section 18, not checked one by one.
- Cue ids named in 12-SOUND sections 1 to 3 and 8 beyond A07, P09, C07 and U01 to U06 were not checked against sound/cues.json.
- config keys `formats`, `team` and `film` were not read in full (there is no top-level `team` key in the contract's list; I did not confirm whether the config has one).

Process review of Desert Tomb Expedition delivered to the manager.

137 changed places read in eleven files; 2 findings, both SMALL; nothing that must be fixed before the push.

Verification read of the Desert Tomb Expedition kit draft, by the process reviewer. Dec 2, 2026, started 6:46 AM MT, written 6:51 AM MT. Read-only: no file edited, no commit, no push, no paid call, no picture opened.

What was read: every changed sentence of AGENTS.md (18 places), README.md (6), kit/00-README.md (8), kit/01-BRIEF.md (6), kit/07-QUALITY-BAR.md (13), kit/08-BUILD-ORDER.md (38), kit/09-QA-GAUNTLET.md (6), kit/10-KICKOFF.md (18), kit/12-SOUND.md (8), kit/PROGRESS.md (15) and kit/addenda/README.md (1) in verify7/desert_sentences.txt, against C109 to C146.

## Findings

Finding 1. SMALL. AGENTS.md, line 153.
- The sentence as it stands: "A kit is also a draft while `hold.liftedWords` is open."
- The ruling it breaks: C146, the later ruling, which corrects C114. C146 in its own words: "only the "Build:" line of `kit/PROGRESS.md` and the first lines of `kit/10-KICKOFF.md` call the kit a draft, and they are what "a kit that says draft" means." C146 took those words out of `hold.note`, which now reads "While liftedWords is open nothing starts from the kit" (MEASURED in config/showcase.json). AGENTS.md still carries the earlier wording, two sentences after it says what "says draft" means.
- Why it is small: the effect is the same, nothing starts. kit/08-BUILD-ORDER.md line 27, the same rule, does not have the sentence (MEASURED), so the two files differ only in this one sentence.
- Smallest change: "Nothing starts from the kit while `hold.liftedWords` is open." Or take the sentence out: the start check that follows already says it.
- C146 names only the config as its file, so the writers were not sent to AGENTS.md. That is why it was missed.

Finding 2. SMALL. kit/01-BRIEF.md, line 64.
- The sentence as it stands: "With the escape run at `walk.runSpeedMps` it takes 7:39 (459 seconds; `walk.measured.escapeRunSeconds`)."
- The source it disagrees with: config/showcase.json, `walk.measured.escapeRunSeconds` is 65, not 459 (MEASURED). The 65 is the escape alone at running speed. The 459 is right as a figure: `wayInSeconds` 394 and `escapeRunSeconds` 65 together (MEASURED; `walk.measuredNote` says so in words). The new sentence puts "459 seconds" beside a key that holds 65, where the old one gave no number there.
- Why it is small: no number is wrong, and nothing is built from this sentence. A builder who looks the key up finds 65 and may doubt the 459.
- Smallest change: "(459 seconds: `walk.measured.wayInSeconds` and `walk.measured.escapeRunSeconds` together)".

## File by file

- AGENTS.md: finding 1. Nothing else found.
- README.md: nothing found.
- kit/00-README.md: nothing found.
- kit/01-BRIEF.md: finding 2. Nothing else found.
- kit/07-QUALITY-BAR.md: nothing found.
- kit/08-BUILD-ORDER.md: nothing found.
- kit/09-QA-GAUNTLET.md: nothing found.
- kit/10-KICKOFF.md: nothing found.
- kit/12-SOUND.md: nothing found.
- kit/PROGRESS.md: nothing found.
- kit/addenda/README.md: nothing found.

## The rulings to hold closest

- C111, C112: applied (STATED from the changed sentences). `messages.wayForward` and the torch's `ridesAt` agree with the kit's "neither in a hand nor in the place where it rides" (MEASURED in the config).
- C113: applied. The one sentence on a short play is the same in every place read. 514 = 294 + 220; 394 + 65 = 459; 86 and 141 short of 600 (MEASURED: `walk.measured`, `walk.minPlayMinutes` 10). `method.unknowns` has eleven rows and the eleventh is the play's length, with the fallback "Taken by the build itself" (MEASURED). No "without stopping to look", "walked without stopping" or "the shortest a full pass can be" is left in my files (MEASURED by search).
- C114 with C146: the sixth slot is in. Six open slots in the config, four in kit/10-KICKOFF.md, one in kit/CLOCK.json (MEASURED by count and by check_kits.py). `hold.note` holds the C146 sentence (MEASURED). The one leftover is finding 1.
- C116, C117: applied. `elevenlabs.soundModel` is eleven_text_to_sound_v3, `soundModelWords` begins "Brandon has named no model.", `heldForNotes` begins "Not set yet." (MEASURED). No "his pick", "the model he picked", "until he picks" or "Not picked yet." for the sound model is left in my files (MEASURED by search). "2,000" is left only in the config's note as the manager's old proposal, not as a live number.
- C119, C120: applied (STATED). kit/10-KICKOFF.md line 29 is the C120 sentence on the render host (MEASURED). No sentence asks the resolution and the render host together (MEASURED by search). I found no changed sentence that asks Brandon two things in one message.
- C122: applied. kit/10-KICKOFF.md names World Labs Atlas as a spend that is his; the two places that say "World Labs" alone, both in line 194, speak of the company, not the product.
- C126, C129 with C141 and C142: applied. The C142 sentence is word for word at kit/07-QUALITY-BAR.md line 41 and kit/08-BUILD-ORDER.md line 144. The layout's path point [2.6, -3.5, -94.85] carries the note "The scorpion comes out from the end bay about here." The six lit torches are on pillars 2, 3 and 4 of both sides at z -77.35, -80.85 and -84.35; the gallery has sixteen torch points, so ten are dark; eight are off the performer's path (all MEASURED in world/layout.json, area 7).
- C136: applied; kit/12-SOUND.md line 99 is the ruling's sentence (STATED from the changed sentences). `review.stops`, stop 2, holds "every further paid ElevenLabs call" (MEASURED).
- C138: applied. kit/PROGRESS.md line 145 names the kings "left 1 to left 4, Kings 1, 6, 3 and 4" and "right 1 to right 4, Kings 7, 2, 8 and 5", as the layout names them, and says "the fourth king of a row counts as a neighbour of the fifth". King 3 at left 3 has `tilt_z_deg` 18.0 (MEASURED in world/layout.json). No "pillars 1 to 4" for kings is left.

## What is Brandon's

- No changed sentence weakens his hold on the final plan, his last look at the pictures, his four numbers, or any spend or sign-up (STATED from the changed sentences; the six slots MEASURED).
- The start check still lets only `elevenlabs.cap` stay open, and while it or `heldForNotes` holds no number there is no paid call, not even a test (AGENTS.md line 153, kit/08-BUILD-ORDER.md line 27).

## Entry numbers, working papers, reviewers, Partner

- No entry number, no working-paper name, no "builder read" in my files (MEASURED by search).
- "reviewer" appears only as the build's own fresh reviewers, not as a source.
- Partner is named in kit/09-QA-GAUNTLET.md once, line 105, where the portfolio package is copied: ruled to stay. The other places that name Partner (AGENTS.md 60, 66, 67, 176; README.md 49; kit/01-BRIEF.md 189; kit/08-BUILD-ORDER.md 263; kit/10-KICKOFF.md 172) name the role, not a source, and none is a changed sentence.

## The program check

- checks/check_kits.py: PROBLEMS: 0 (MEASURED, run at 6:49 AM MT).

## Limits

- I read the changed sentences, not the whole kit, as the brief asks. A fault in a sentence that did not change is outside this read.
- Where a line says STATED, I read the sentence against the ruling and did not check a source.

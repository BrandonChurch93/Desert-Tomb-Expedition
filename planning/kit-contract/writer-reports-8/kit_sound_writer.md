# Eighth round read-back: kit_sound_writer

Files read: `kit/12-SOUND.md`, kit S (208 lines) once through, and in kit D (207 lines) every line that differs from S, the two changed bullets among the lines read in both; the other lines of D are the same as S but for the project's name (by `diff`). No kit file changed. The generator was not touched.

## Changes

- Change 41 (C161): OK. `kit/12-SOUND.md`, S line 102, D line 101, 5. Spending, bullet "If Brandon names a model": the NEW text stands exactly, 1 place a kit. Reading note, not a fault: the new sentence holds whether or not he names a model ("Once the model test has given the price charged on each model, the builder writes on one `FOR THE MANAGER:` line ..."), and it stands inside a bullet that opens "If Brandon names a model". It follows "the manager puts the cost to him once." and the two do not clash: the first is the cost of what he asks to have remade, the second the cost of the whole first pass on the other model.
- Change 57 (C163): OK. `kit/12-SOUND.md`, S line 85, D line 84, 5. Spending, bullet "Until `elevenlabs.cap` holds his number": the NEW text stands exactly, 1 place a kit; "No paid sound call" is in neither file. The quoted sentence is word for word the one in `kit/10-KICKOFF.md` line 13 of both kits, and agrees with the opening of its own bullet ("no call to ElevenLabs of any kind: no test, no price check, no read of the account"). Reading note, older than this round: the bullet says "the opener in `kit/10-KICKOFF.md`, Start the build, reads"; the opener is under that heading, but the sentence itself is printed in `kit/10-KICKOFF.md` under "Before you start", item 5, as what the manager writes in place of the opener's open line.

## Contradictions found

None.

Checked against the files as they stand now, both kits: every config key named in `kit/12-SOUND.md` is in `config/showcase.json`; the seven rows of the table match `elevenlabs.order`; the quoted words of `elevenlabs.soundModelWords` and the "Not set yet." of `elevenlabs.heldForNotes` match; stop 2's words match `review.stops`; every cited heading is in its file; every cue id is in `sound/cues.json`; the counts match its `totals`; the set-back cues match `danger.causes` and `danger.returnCue`. `sound/cues.json` was changed this round by the manager (`status`, `budget_note`, `model_picked`, `model_note`): `kit/12-SOUND.md` names none of the changed keys, and the file is still byte for byte the copy in `planning/` that section 3 says it is.

Not checked: the entry text of C161 and C163 (not found in `CONTRACT-CHANGES.md` when searched), and other writers' files beyond the lines of `kit/10-KICKOFF.md` and the headings cited from `kit/12-SOUND.md`.

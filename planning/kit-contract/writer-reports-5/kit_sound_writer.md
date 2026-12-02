# kit_sound_writer: reports of round five
The files I own are `kit/12-SOUND.md` in both kit drafts, Swamp Temple Expedition and Desert Tomb Expedition.

## Report sent 3:16 AM MT, Dec 2

From kit_sound_writer, 3:16 AM MT, Dec 2. Fifth list applied through the template and facts, both files built again. No paid call, no ElevenLabs call, no commit, no other file. sound/cues.json not touched (sha256 unchanged: Swamp a25d3f27…, Desert 392e8644…).

Files changed:
- Swamp kit/12-SOUND.md: 207 lines before, 207 after.
- Desert kit/12-SOUND.md: 206 lines before, 206 after.

Each entry of my part:
- C79: applied, both, 9. What Brandon hears, the model test line: "named by `export.files.soundModelTest`". The words that named it by `export.files.soundSampler` with "Model Test" as its group are gone. Checked against the config: the key is in both, "<Project> - Sound Model Test <NN> - 1280x720.mp4".
- C90: applied, both, the opening line of 6. Checks that need no ears: "How a sound sounds stays `UNKNOWN` until Brandon has listened at Review stop 2 (the model test, earlier), and how the mix sounds stays `UNKNOWN` until the whole-film preview of Review stop 3."
- C76, C77, C78, C80 to C82, C84 to C89, C91, C92: not in my files.
- C83: not in my part of the list, but one line of the Desert file told the fact the old way; see my call below.

Words that must be gone: none is in either file. No entry number and no working paper is named in either. Every cue id named is in its sound/cues.json. Every config key named is in its config (`elevenlabs.soundModelWords` is there now). The cues of the set-back bullet agree with `danger.causes` and `danger.returnCue` as the config now has them (Swamp seven causes, return U05; Desert twelve causes, return U06). Headings the same in both; the three quotes of section 1 unchanged.

Against a source: nothing in C79 or C90. One note: `walk.bodyWidthM` was not yet in either config at 3:14 AM MT, and the Desert `danger.causes` still gave the key room of the escape as [0, -3.5, -71.0]. My files print neither.

My own call (mine): Desert, 8. In the world, the set-back bullet. The bracket after "the rising sand in the escape" said "the walker is set back to the door he came into that room by on the way out, and in the burial chamber to the sarcophagus". Under the new rule on which point (the room furthest toward the way out that he has come into) that is wrong for a walker who turns back through a doorway. It now reads "(each room is one obstacle, each with its point in `danger.causes`; which point the walker is set back to is told in `kit/02-SUBJECT.md`, How danger works)". The Swamp line named no point rule and is left as it was.

Other writers' files that tell a fact I changed and are not in the list: none. No other kit file names the model test's file key, and none says when the mix is first heard in words that differ from mine.

Could not do: nothing. UNKNOWN: how any of it sounds.

Fifth-round fixes delivered to the manager.

## Follow-up report sent 3:28 AM MT, Dec 2

From kit_sound_writer, 3:28 AM MT, Dec 2. Follow-up applied through the template, both files built again. No paid call, no commit, no other kit file. sound/cues.json not touched (sha256 unchanged: Swamp a25d3f27…, Desert 392e8644…).

What changed:
- Swamp kit/12-SOUND.md, line 115, and Desert kit/12-SOUND.md, line 114 (5. Spending, the bullet "The order stops at Review stop 2"): one sentence added after the line on what waits there, the same words in both: "Where the buying ends after Phase 5 is marked done, the block of stop 2 comes in the first status after row 5 of `elevenlabs.order` ends, in whatever phase the build then is (the manager's call, Dec 2, 2026), as `kit/08-BUILD-ORDER.md`, The three review stops, says for stop 2."
- Line counts unchanged: Swamp 207, Desert 206.
- The Desert wording of the escape's cause (line 193) is left as it stands.

Checked: row 5 of `elevenlabs.order` is the remakes in both configs; `kit/08-BUILD-ORDER.md`, The three review stops, stop 2, carries the same rule in both drafts. Every cue id named is in its sound/cues.json; headings the same in both; no entry number and no working paper named; none of the fifth list's words that must be gone.

Disagreements: none.

This report and the one of 3:16 AM MT are saved as <manager's machine>/kitgen/reports5/kit_sound_writer.md.

Fifth-round follow-up delivered to the manager.

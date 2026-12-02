# kit_agents_writer: reports of round five
I own `AGENTS.md` in both kit drafts: <manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/AGENTS.md and <manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/AGENTS.md.

## Report sent 3:15 AM MT, Dec 2

From kit_agents_writer, 3:15 AM MT, Dec 2. Fifth fix list, AGENTS.md, both projects.

Files changed, line count before and after:
- repos/Swamp-Temple-Expedition/planning/kit-draft/AGENTS.md: 250 before, 250 after.
- repos/Desert-Tomb-Expedition/planning/kit-draft/AGENTS.md: 250 before, 250 after.
Both were edited by one script (exact text found once, then replaced). They now differ on eleven lines of project facts: 3, 9, 14, 24, 25, 34, 36, 38, 170, 214, 238. Line 170 is the new one. No slot marker, no nested list, no italics, no entry number and no working paper named in either.

Each entry of my part:
- C88, Swamp line 34: applied. The creatures line now reads "one big alligator that is seen and never fought, and one more with it in the escape". Checked against `creatures.alligator.howMany` in the Swamp config ("one on the way in ...; two in the escape: the big one and one more"). The 3:23 PM quote after it is unchanged.
- C90, line 226, both: applied. "waits until `elevenlabs.soundModelWords` holds his words" is now "waits until `elevenlabs.soundModelWords` no longer begins "Not picked yet.", which is the test the program runs". Checked: both configs' key begins with those words.
- C77, line 170, both: applied. After "A unit is shown beside its picture, side by side and unmarked." the line now says a unit whose test view stands at no picture's camera (`beside` is "none" in `views`) is shown as its still beside its look targets, not as a camera match; the words that go with the pictures say "look targets: what this was made from"; that mark is never drawn on a still or on a picture (Blocked turns, above). Swamp names `alligator` and `hands`; Desert names `scorpion` and `hands`. Checked against `views` in both configs: `alligator.test`, `hands.test` and `scorpion.test`, `hands.test` have `beside` "none".

The other entries (C76, C78 to C87, C89, C91, C92): not in my files. AGENTS.md tells no escape test, no body width, no log rule, no unreachable place, no set-back point, no file name of the model test and no hero-mesh licence line.

Words that must be gone: none of them is in either file.

Disagreement with a source: none found.

Calls I made myself:
- Line 170 names the two units of each project, so it is a project line. The rest of the sentence is word for word the same in both.
- Line 170 keeps "unmarked" for the pictures and puts the mark in the words beside them, so the two do not read against each other.

Another writer's file, not in the list:
- Swamp `kit/01-BRIEF.md`, line 12: "A big alligator is there from the first minute and is never fought." It does not say there is one more in the escape. It is not wrong as it stands, but it is the brief's short telling of the same fact C88 changed in AGENTS.md.
- In the Swamp config, `beside` "none" is also on `roots.walker`, `escape.walker` and `spider.walker`. They are walker's stills, not test views, so my line 170 does not cover them; a file that says only "`beside: "none"`" without "test view" would.

Nothing I could not do. No other file touched. No commit, push, deploy, account, paid call or picture generation.

Fifth-round fixes delivered to the manager.

## Follow-up sent 3:28 AM MT, Dec 2

From kit_agents_writer, 3:28 AM MT, Dec 2. Nothing to change in AGENTS.md of either kit draft: no sentence says the torch comes back "to the other hand", none says a caught walker "is set back to the door he came into that room by", and none tests `film.promptText` by "holds his text" (the file never names `film.promptText`). One place for you to judge, left as it is: Waits, line 138, both, says the prompt text can lead to the wait for his answer "if it is still missing", in plain words with no config test. My whole fifth-round report and this follow-up are saved at <manager's machine>/kitgen/reports5/kit_agents_writer.md.

Fifth-round follow-up delivered to the manager.

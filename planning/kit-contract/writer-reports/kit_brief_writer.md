# kit_brief_writer: reports of round four and later
I own `kit/01-BRIEF.md` in both kit drafts: <manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/kit/01-BRIEF.md and <manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/kit/01-BRIEF.md.

## Report sent 2:10 AM MT, Dec 2, 2026

kit_brief_writer, fourth round. Done 2:10 AM MT, Dec 2, 2026. Both files were re-made from the generator (<manager's machine>/kitgen/work-brief/; the round-three state is kept as template.v4.md and gen.v4.py).

FILES CHANGED
- Swamp-Temple-Expedition/planning/kit-draft/kit/01-BRIEF.md: 210 lines before, 210 after.
- Desert-Tomb-Expedition/planning/kit-draft/kit/01-BRIEF.md: 210 lines before, 210 after.

C ENTRIES
- C41: not in my files. The brief says only that no call is made until `elevenlabs.cap` holds a number and that the cap and the picked model are not open to tuning; both agree.
- C42: not in my files.
- C43: applied, both, line 74. "It holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it."
- C44: applied, both, line 67. Review stop 1 shows the look-sample unit as two stills, one beside his look pick and one beside its scene picture (Swamp `boardwalk.look` beside `LOOK`, `boardwalk.test` beside `S02`; Desert `gallery.look` beside `LOOK`, `gallery.test` beside `S08`), a clip of it in motion, and the human-motion test clip. It holds the recording of the full film.
- C45: applied, both, line 150. Review stop 2 shows "the whole first pass of the sound list on the model he picked, one sampler a group, with the credits spent of the cap; the model test again beside them"; what waits there is `elevenlabs.heldForNotes`; the model test is "marked A and B, with no model name".
- C46: not in my files. The brief says only that every picture but `LOOK` is pending his last look; it never calls the settled points pending.
- C47, C48: not in my files.
- C49: applied. Desert line 65, "the side room" is now "the treasury". Both, line 168, the Portfolio Video cites `export.files.portfolioVideo`. The other bullets of C49 are not in my files.
- C50, C51: not in my files.
- C52: applied, Swamp line 64. Way in 138.9 m, whole pass on foot 6:08 (368 seconds). Checked against the Swamp World Layout .md, lines 85 to 93, and the kit draft's layout.json has the new sha256 (c5b36392...). I give the way in in metres and the whole pass in time; I do not print 273 s or 211.5 m.
- C53 (Swamp) and C62 (Desert): checked, nothing to change. The brief says the performer is never caught, so the film has no flash and no set-back, and that the world moves the view only for a set-back (and the boat, Swamp). It names no set-back point, no room count, no clock and no race.
- C54 (Swamp): checked, nothing to change. "A big alligator is there from the first minute and is never fought" gives no count. Moment 9 already lists the `alligator` unit beside `S14`.
- C55 to C59: not in my files.
- C60 (Desert): checked, nothing to change. The moment 7 hit, "the scorpion comes out", does not say what brings it out.
- C61: not in my files.
- C63: one line changed, Desert line 135. See "My call" below.
- Words that must be gone: none of the list is left in either file (MEASURED by search).

DISAGREEMENTS WITH A SOURCE
- None between a C entry and the layouts.
- The kit drafts' config/showcase.json did not yet carry this round when I read it at 2:07 AM MT. Swamp `walk.measured` still held wayInM 129.9, wayInSeconds 267, wholeSeconds 362, wadedM 36.3. In both, `export.files` had no `portfolioVideo`, `review.stops` stops 1 and 2 had the old words, and `film.promptNote` ended "It holds only that cut." My text uses the key names and the values the C entries give; the Swamp numbers are checked against the layout, not the config.

MY CALL (the planner's call, Dec 2, 2026)
- Desert line 135, the ending. Round two had it "held as `S13b` frames it". The layout ends the walk at the canyon mouth with a 6 s look (area 9, last path point), and camera `13b` stands 6.0 m inside the mouth (MEASURED from the two points), with a 23.2 degree field of view. So the film's last frame, at the walk's last point, cannot frame as `S13b` does. The line now reads: the ending is seen from the canyon mouth, where the walk ends; `S13b` shows the same view from a little way inside the mouth, at the layout's camera `13b`. No number is printed.
- Line 67 names the four views of Review stop 1 by id, from C44.

COULD NOT DO
- Nothing. All four reviews were searched for findings that name 01-BRIEF: SP-r 5, 8 and 12 and DP 13 are answered above. SP-r 13 names 01 only as a witness; its fix is in kit/03-METHOD.md.

CHECKS (MEASURED)
- No `<FILL`. Every quoted string is word for word in KIT-DESIGN.md or the outline. Every `kit/...` citation uses a section 18 heading. Headings are the same in both. Timing tables add to 165, and the hit words match `film.timing` in both configs. Only my two files changed; nothing committed.

Fourth-round fixes delivered to the manager.

# Seventh check: Desert Tomb Expedition, the process

From desert_process_reviewer to the manager. Started 4:30 AM MT, written 4:37 AM MT, Dec 2, 2026. Read-only: no file of the draft, the layouts or the contract was changed. A closing read of the sixth round only.

Paths are under `planning/kit-draft/` of the Desert clone. "config" is `config/showcase.json`.

## Counts

- A: 8 FIXED, 0 PARTLY, 0 NOT FIXED, 0 RULED.
- B: no miss. C99, C101, C102, C103, C104, C105, C106 and C108 hold in every file of my half they name. C100 and C107 are Swamp only.
- C: 0 STOPS A BUILD, 1 MISLEADS (small), 0 WORDING listed.
- Wording points not listed: 7.

## A. My findings of the sixth check

- DP6 N1: FIXED. `kit/08-BUILD-ORDER.md`:188, `kit/PROGRESS.md`:47, `kit/07-QUALITY-BAR.md`:94. The line under Status stays `not reached`; "owed" goes in one line under Open items, a heading that exists (`kit/PROGRESS.md`:157). MEASURED.
- DP6 N2: FIXED. config:881, `kit/03-METHOD.md`:266, `kit/07-QUALITY-BAR.md`:54, `kit/09-QA-GAUNTLET.md`:39, `kit/PROGRESS.md`:135. I walked the four cases of two full hands for the mask and for the torch: each ends with one thing a hand and neither the torch nor the mask let fall. MEASURED.
- DP6 N3: FIXED. config:771, `kit/05-ARCHITECTURE.md`:280, `kit/07-QUALITY-BAR.md`:52, `kit/08-BUILD-ORDER.md`:148, `kit/09-QA-GAUNTLET.md`:36. All five name the point of the room furthest toward the way out. MEASURED.
- DP6 N4: FIXED. config:771, `kit/05-ARCHITECTURE.md`:114, `kit/03-METHOD.md`:211, `kit/PROGRESS.md`:133 now say "the room of his set-back point", with the sentence on the sand of a room behind. MEASURED.
- DP6 N5: FIXED. `kit/addenda/README.md`:8, `kit/09-QA-GAUNTLET.md`:119. MEASURED.
- DP6 N6: FIXED. `kit/07-QUALITY-BAR.md`:94. MEASURED.
- DP6 N7: FIXED. `kit/03-METHOD.md`:217 cites the lists in 07; `kit/09-QA-GAUNTLET.md`:36 carries the doorway list. MEASURED.
- DP6 N8: FIXED. `kit/07-QUALITY-BAR.md`:54, `kit/09-QA-GAUNTLET.md`:39 ("it can be carried to"). MEASURED.

## B. Entries C99 to C108, my half

- C99 (Desert part, the walker's shape): holds. config:671 (`walk.note`), `kit/05-ARCHITECTURE.md`:164, `kit/03-METHOD.md`:217, `kit/PROGRESS.md`:132. `walk.bodyWidthM` is 0.4 (config:641). MEASURED.
- C100: Swamp only.
- C101: holds, same sense in config:771, 03:211 and 217, 05:111, 114, 277 and 280, 07:52, 08:148, 09:36, PROGRESS:133. No file of my half still sets a walker back by the room he is caught in. "(five here)" is right: six rooms, five doorways. The six points match the layout's rooms: burial z -111.125 inside -112.5 to -105, gallery -104.5, key room -70.0, bridge room -65.0, hall -53.0, ramp -28.0. The list of the near ledge can be run: the layout puts both ledges inside the bridge room (z -65 to -54) and the hall's point at -53.0. MEASURED. One line beside it is wrong: DP7 N1.
- C102: holds. config:881 and 903, 03:265 and 266, 07:54 and 55, 08:98, 09:32, 38 and 39, PROGRESS:135 and 137. MEASURED.
- C103: holds. 08:181, 188 and 226, 07:94, PROGRESS:10, 47 and 157, `AGENTS.md`:148. "owed" is written in no other place. MEASURED.
- C104: holds. config:1151, 08:78, 03:296, `kit/addenda/README.md`:14. The lines that say "edit no config" (`AGENTS.md`:227, 05:227, 08:183, PROGRESS:81) speak only of the cap and the model pick, so nothing clashes. The program's test is one and the same in config:1151 and 08:200, 247 and 248: `film.promptText` no longer reads "asked at the rough cut". MEASURED.
- C105: holds. 05:197, 07:156 and 157, 08:127 and 205, config:1232 and 1243. The key exists and its note describes it rightly. No kit file cites it by name; none cites `export.files.unitStill` either, and 08 names files by `export`, so nothing is missing. MEASURED.
- C106: holds. 07:338, 09:93 and 119, `kit/addenda/README.md`:8, PROGRESS:132 and 134, config:972. The order of the scenery switch is the same in `method.sceneryNote`, 03:125 and 126 and 08:120: the addendum first, then the look-sample unit both ways in Phase 3, then the pick in a second addendum, every other unit the baseline way until then. `kit/addenda/README.md` is silent on the second addendum and says nothing against it. MEASURED.
- C107: Swamp only.
- C108: holds. PROGRESS:132 to 135 carry "changed Dec 2, 2026, 4:11 AM MT"; 136 did not change and keeps 3:04 AM MT; 137 is new and dated 4:11 AM MT. MEASURED.

## C. What the sixth round's fixes broke

STOPS A BUILD: none.

MISLEADS:

### DP7 N1. MISLEADS (small). "The other five points sit on the edge of their rooms" is true of four

- Where: `kit/PROGRESS.md`:134, a settled line stamped "changed Dec 2, 2026, 4:11 AM MT". The sentence itself is older than the sixth round; it stands in a changed place.
- What is wrong: the burial chamber's point is [-1.312, -3.0, -111.125], beside the sarcophagus, inside a room that runs z -112.5 to -105 in `world/layout.json`. It is on no edge. The other four are. The same file says so at line 119 ("and in the burial chamber the sarcophagus"), and so does `danger.note` (config:771). MEASURED.
- What a builder could do: little. `danger.causes` gives all six points and the config wins. The risk is a test that checks "every point on its room's edge".
- Smallest fix: "the other five points sit" becomes "the points of the gallery, the bridge room, the hall of pillars and the ramp sit".
- Whose file: `kit/PROGRESS.md`, the core writer.

WORDING listed: none. The words the sixth fix list says must be gone are gone from every file of my half; the general line on sizes keeps "no picture beside it", as ruled. No kit file prints an entry number or the name of a working paper. No nested list, no italics. MEASURED by search.

Wording points not listed: 7.

## The second pair of eyes

- "owed" when sound is not bought: one place only, a line under Open items in `kit/PROGRESS.md`, told the same in 08:188, PROGRESS:47 and 07:94. The Status line stays `not reached`. Agrees.
- `film.promptText`: the Builder writes it when Brandon gives it in the build chat; the manager's addendum when he gives it to the manager. One test for a program. Agrees.
- A unit with no picture at its camera: the wordings agree, and `export.files.unitStillLookTargets` exists. Agrees.
- The scenery switch: the same order in the three places. Agrees.
- The settled lines stamped 4:11 AM MT: right lines, right stamp. One of them carries DP7 N1.

## Not checked

- The world half (02, 04, 06, 11, 12, the layout's own contents beyond the six points and the room bounds).
- `kit/00-README.md`, `kit/01-BRIEF.md`, `kit/10-KICKOFF.md`, `kit/CLOCK.json`: the sixth round changed nothing in them; I searched them for the gone words and for the prompt text only.
- The writers' reports in `reports6/`: searched, not read through.
- The checker was run: PROBLEMS: 0. I did not repeat what it checks.

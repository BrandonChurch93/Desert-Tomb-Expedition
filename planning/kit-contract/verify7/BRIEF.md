# Verification read of the seventh round's fixes

Written by the manager, 6:46 AM MT, Dec 2, 2026.

What this is: the eleven writers have applied the rulings of the seventh (closing) round to both kit drafts. Before the drafts are pushed, each changed sentence is read once against its ruling by someone who did not write it. You read the changes only, not the whole kit.

What you read:
- The changed sentences of your project: `<manager's machine>/kitgen/verify7/swamp_sentences.txt` or `<manager's machine>/kitgen/verify7/desert_sentences.txt`. File by file, each changed place has the new file's line number, then the sentences taken out (-) and put in (+), measured against the last pushed commit.
- The rulings: `<manager's machine>/kitgen/CONTRACT-CHANGES.md`, from the line that begins "C109." (line 834) to the foot, C109 to C146. The fix list that sent them to the writers: `<manager's machine>/kitgen/FIX-LIST-7.md`.
- The kit files as they stand, where you need the sentence's surroundings: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`. `world/layout.json` and `world/inventory.json` there are the sources for every place, number and thing.

Your files:
- World reviewer: `config/showcase.json`, `kit/02-SUBJECT.md`, `kit/03-METHOD.md`, `kit/04-LOOK.md`, `kit/05-ARCHITECTURE.md`, `kit/06-ASSETS.md`.
- Process reviewer: `AGENTS.md`, `README.md`, `kit/00-README.md`, `kit/01-BRIEF.md`, `kit/07-QUALITY-BAR.md`, `kit/08-BUILD-ORDER.md`, `kit/09-QA-GAUNTLET.md`, `kit/10-KICKOFF.md`, `kit/12-SOUND.md`, `kit/PROGRESS.md`, `kit/addenda/README.md`.

What to look for, in this order:
1. A ruling that names one of your files and is not applied there, or is applied in words that change what it means. Where a ruling gives a sentence in quotation marks, the kit's sentence should be that sentence; code marks around a key name may differ.
2. A changed sentence that disagrees with another kit file, with the config, or with `world/layout.json` or `world/inventory.json`: a number, a place, a name, a count, which side, which area.
3. A changed sentence that weakens what is Brandon's: his hold on the final plan, his last look at the pictures, his four numbers (the ElevenLabs credit cap, the quality hours, the film's resolution, the review stops), any spend or sign-up, or that asks him two things in one message.
4. An entry number (C109 and the like), the name of a working paper, a reviewer, a builder read or Partner as a source, inside kit text. (Partner named once as the role the shared rules name, where the portfolio package is copied, is ruled to stay.)
5. A later ruling that an earlier one's words still contradict in the same file. The later ruling wins: C136 to C146 came after C109 to C135 and correct some of them (C137 corrects the Swamp's sun-shaft points of C118 and C131; C138 the Desert kings' names; C141 the Desert's carried light of C129; C144 the Desert's scattered pieces of C118; C146 the last sentence of `hold.note` in C114).

What not to do: do not edit any kit file, config or working paper. No commit, no push, no paid call, no account, no picture. Do not re-open what an earlier round settled unless a changed sentence breaks it.

Your report: `<manager's machine>/kitgen/verify7/<your agent name>.md`. One line at the top: how many changed places you read, and how many findings. Then each finding: the file and line, the sentence as it stands, the ruling it breaks or the source it disagrees with (with the source's own figure), and one of two marks: MUST FIX BEFORE THE PUSH, or SMALL. If you find nothing in a file, say so in one line. Label what you checked against a source MEASURED and what you only read STATED.

Then message /root in a few lines, ending with the words "Verification read delivered to the manager." Aim to be done in fifteen minutes; a short true report beats a long late one.

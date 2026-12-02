# C155 (Partner A.8, B.7): a review stop asks one thing; a parked unit gets no question of its own.
SD = ('S', 'D')
CALL = "the manager's call, Dec 2, 2026"

addafter('C155', 'AGENTS.md', SD,
 r'''The same question is repeated at the end of the status on a line that starts `FOR THE MANAGER:` (`manager.toManager`).''',
 r'''A review stop asks one thing as well: approve it, or send notes. What the stop shows and lists is what to check, not a list of questions, and in the `REVIEW` block the line "For the user to decide:" carries that one thing and no other (the manager's call, Dec 2, 2026).''')

PARK_NEW = r'''A parked unit is given no question of its own. One `FOR THE MANAGER:` line names the unit, its number and what was tried. Parked units are shown together at Review stop 3 or at the quality check, whichever comes first, and Brandon's one answer there covers them. This departs from `kit/shared/quality-bar.md`, rule 17, in one thing: the question for that unit alone is not asked '''

add('C155', 'AGENTS.md', SD,
 r'''The question is not put on the `Decision needed:` line; it goes on a `FOR THE MANAGER:` line. Brandon is asked once for all parked units together, at Review stop 3 or at the quality check, whichever comes first. This departs from `kit/shared/quality-bar.md`, rule 17, in one thing, when he is asked (the manager's call, Dec 2, 2026; `kit/00-README.md`, Which file wins, lists it among the departures).''',
 PARK_NEW + r'''(the manager's call, Dec 2, 2026; `kit/00-README.md`, Which file wins, lists it among the departures).''')

add('C155', 'kit/04-LOOK.md', SD,
 r'''The question is not put on the `Decision needed:` line; it goes on a `FOR THE MANAGER:` line. Brandon is asked once for all parked units together, at Review stop 3 or at the quality check, whichever comes first. This departs from `kit/shared/quality-bar.md`, rule 17, in one thing, when he is asked (the manager's call, Dec 2, 2026; `kit/00-README.md` lists it among the departures). Nothing waits for the answer.''',
 PARK_NEW + r'''(the manager's call, Dec 2, 2026; `kit/00-README.md` lists it among the departures). Nothing waits.''')

add('C155', 'kit/07-QUALITY-BAR.md', SD,
 r'''The question is not put on the `Decision needed:` line, which carries one question; it goes on a `FOR THE MANAGER:` line. Brandon is asked once for all parked units together, at Review stop 3 or at the quality check, whichever comes first. This departs from `kit/shared/quality-bar.md`, rule 17, in one thing, when he is asked (the manager's call, Dec 2, 2026). Nothing waits for the answer.''',
 PARK_NEW + r'''(the manager's call, Dec 2, 2026). Nothing waits.''')

add('C155', 'kit/07-QUALITY-BAR.md', SD,
 r'''in rule 17: when Brandon is asked (the next line)''',
 r'''in rule 17: the question for that unit alone is not asked (the next line)''')

add('C155', 'kit/07-QUALITY-BAR.md', SD,
 r'''when Brandon answers (rules 24 to 27, for that unit)''',
 r'''when Brandon gives more hours at the quality check (rules 24 and 25)''')

add('C155', 'kit/07-QUALITY-BAR.md', SD,
 r'''in rule 17: when Brandon is asked about a parked unit (the manager's call, Dec 2, 2026). What a gain is, when a unit is `parked` and when he is asked:''',
 r'''in rule 17: a parked unit is given no question of its own (the manager's call, Dec 2, 2026). What a gain is, when a unit is `parked` and how Brandon is told:''')

add('C155', 'kit/00-README.md', SD,
 r'''on when Brandon is asked about a parked unit.''',
 r'''on the question rule 17 asks about a parked unit.''')

add('C155', 'kit/00-README.md', SD,
 r'''the question goes on a `FOR THE MANAGER:` line, and Brandon is asked once for all parked units together, at Review stop 3 or at the quality check, whichever comes first. The kit departs from rule 17 in that one thing, when he is asked (`kit/07-QUALITY-BAR.md`, The critics).''',
 r'''one `FOR THE MANAGER:` line names the unit, its number and what was tried, and the unit is given no question of its own: parked units are shown together at Review stop 3 or at the quality check, whichever comes first, and Brandon's one answer there covers them. The kit departs from rule 17 in that one thing: the question for that unit alone is not asked (`kit/07-QUALITY-BAR.md`, The critics).''')

add('C155', 'kit/08-BUILD-ORDER.md', SD,
 r'''If units are parked, it also asks, once and for all parked units together, what he wants done with them, unless the quality check has asked first (`AGENTS.md`, Showing the work).''',
 r'''"For the user to decide:" carries one thing and no other: approve the stop, or send notes (`AGENTS.md`, Showing the work). Parked units are named in "Critic status" and shown with the rest; at stop 3 they get no question of their own, because approving the stop accepts every unit it shows.''')

# the kickoff, which Brandon reads
addafter('C155', 'kit/10-KICKOFF.md', SD,
 r'''The manager cannot release any of them. Only your words do.''',
 r'''Each stop asks you one thing: approve it, or send notes. The table's second column says what to check before you answer; it is not a list of questions (the manager's call, Dec 2, 2026).''')

add('C155', 'kit/10-KICKOFF.md', ('S',),
 r'''| 1 | Does the boardwalk look like its picture''',
 r'''| 1 | Whether the boardwalk looks like its picture''')
add('C155', 'kit/10-KICKOFF.md', ('D',),
 r'''| 1 | Does the gallery of kings look like its picture''',
 r'''| 1 | Whether the gallery of kings looks like its picture''')
add('C155', 'kit/10-KICKOFF.md', SD,
 r'''Does the motion clip look like a person is doing it.''',
 r'''Whether the motion clip looks like a person is doing it.''')

add('C155', 'kit/10-KICKOFF.md', SD,
 r'''What the credits kept for your notes should go to (`elevenlabs.heldForNotes`).''',
 r'''Your notes say which sounds are made again, and the credits kept for your notes pay for that (`elevenlabs.heldForNotes`).''')

add('C155', 'kit/10-KICKOFF.md', SD,
 r'''You are asked about parked units once, for all of them together, at Review stop 3 or at the quality check, whichever comes first (the manager's call, Dec 2, 2026).''',
 r'''You are not asked about it there. Parked units are shown to you together at Review stop 3 or in the QUALITY CHECK, whichever comes first, and your one answer there covers them: approving stop 3 accepts every unit it shows, `Good, move on` accepts them as they are, more hours bring the work back to them, and a note on one is worked as a note (the manager's call, Dec 2, 2026).''')

add('C155', 'kit/10-KICKOFF.md', ('S',),
 r'''- At stop 1: whether the film looks played by a person, whether the boardwalk is right, and the walker's hands.''',
 r'''- Stop 1: your approval, or your notes. What to check there: whether the film looks played by a person, whether the boardwalk is right, and the walker's hands.''')
add('C155', 'kit/10-KICKOFF.md', ('D',),
 r'''- At stop 1: whether the film looks played by a person, whether the gallery of kings is right, and the walker's hands.''',
 r'''- Stop 1: your approval, or your notes. What to check there: whether the film looks played by a person, whether the gallery of kings is right, and the walker's hands.''')
add('C155', 'kit/10-KICKOFF.md', SD,
 r'''- At stop 2: whether the sounds are right, what the credits kept for your notes are for (`elevenlabs.heldForNotes`), and any new cap.''',
 r'''- Stop 2: your approval, or your notes. What to check there: whether the sounds are right. Your notes say which sounds are made again, and the credits kept for your notes pay for that (`elevenlabs.heldForNotes`). A new cap is yours to give at any time.''')
add('C155', 'kit/10-KICKOFF.md', SD,
 r'''- At stop 3: whether the whole piece is right.''',
 r'''- Stop 3: your approval, or your notes, on the whole piece.''')

add('C155', 'kit/PROGRESS.md', SD,
 r'''- Parked units, once for all of them together, at Review stop 3 or at the quality check, whichever comes first (the manager's call, Dec 2, 2026; `kit/07-QUALITY-BAR.md`, The critics).''',
 r'''- Parked units get no question of their own: they are shown together at Review stop 3 or at the quality check, whichever comes first, and his one answer there covers them (the manager's call, Dec 2, 2026; `kit/07-QUALITY-BAR.md`, The critics).''')
add('C155', 'kit/PROGRESS.md', SD,
 r'''- The walker's own hands, which no picture settles, at Review stop 1. Until then: plain bare hands, no gloves (the planner's call, Dec 1, 2026).''',
 r'''- The walker's own hands, which no picture settles, are among the things to check at Review stop 1; they get no question of their own. Until he says otherwise: plain bare hands, no gloves (the planner's call, Dec 1, 2026).''')

addafter('C155', 'config/showcase.json', SD,
 r'''The manager may release no hold.''',
 r'''Each stop asks Brandon one thing: approve it, or send notes (the manager's call (Dec 2, 2026)).''')

# Eighth round, after the writers' reports. Entries C168 to C180.
S, D, SD = ['S'], ['D'], ['S', 'D']
MC = "the manager's call, Dec 2, 2026"

# ---- C168: "never spends" says what it means: on a service
add('C168', 'AGENTS.md', SD, "You never sign up for a service and never spend.", "You never sign up for a service and never spend on one.")
add('C168', 'kit/01-BRIEF.md', SD, "The build never signs up and never spends.", "The build never signs up for a service and never spends on one.")
add('C168', 'kit/03-METHOD.md', SD, "The build never signs up and never spends.", "The build never signs up for a service and never spends on one.", count=2)
add('C168', 'kit/03-METHOD.md', SD, "The build never signs up, never spends and never asks him for a key", "The build never signs up for a service, never spends on one and never asks him for a key")
add('C168', 'kit/06-ASSETS.md', SD, "The build never signs up and never spends.", "The build never signs up for a service and never spends on one.")
add('C168', 'config/showcase.json', SD, "The build never signs up and never spends", "The build never signs up for a service and never spends on one")
add('C168', 'kit/08-BUILD-ORDER.md', SD, "the build never signs up and never spends", "the build never signs up for a service and never spends on one")
add('C168', 'kit/10-KICKOFF.md', SD, "The build never signs up for anything and never spends outside the ElevenLabs cap.",
    "The build never signs up for a service and never spends on one outside the ElevenLabs cap. Like all work in a chat, it uses the credits of the chat it runs in; how many is UNKNOWN.")

# ---- C169: a call to ElevenLabs needs both numbers, said the same in two more places
add('C169', 'kit/01-BRIEF.md', SD, "a paid call needs the cap and the credits kept for his notes, each a number", "any call to ElevenLabs needs the cap and the credits kept for his notes, each a number")
add('C169', 'kit/06-ASSETS.md', SD, "the account is not read while the cap holds no number (`kit/12-SOUND.md`, 5. Spending), and the builder writes the plan in this row once it may be read",
    "the account is not read while the cap or the credits kept for his notes holds no number (`kit/12-SOUND.md`, 5. Spending), and the builder writes the plan in the row of `ASSETS.md` once it may be read")
add('C169', 'kit/06-ASSETS.md', SD, "While the cap holds no number no sound exists, so nothing waits on it", "While either holds no number no sound exists, so nothing waits on it")

# ---- C170: the two places where the kit narrows a shared file say so
add('C170', 'AGENTS.md', SD, "carries that one thing and no other (the manager's call, Dec 2, 2026).",
    "carries that one thing and no other. `kit/shared/closing-blocks.md` gives that line a list; at a review stop the kit departs from it and keeps the line to one thing (the manager's call, Dec 2, 2026; `kit/00-README.md`, Which file wins, lists it among the departures).")
add('C170', 'kit/00-README.md', SD, "the question for that unit alone is not asked (`kit/07-QUALITY-BAR.md`, The critics). A loaded skill ranks below the kit",
    "the question for that unit alone is not asked, and so the line that says the unit is parked comes after `Decision needed:`, which stays the first line of the status (`kit/07-QUALITY-BAR.md`, The critics). One more is the manager's call (Dec 2, 2026), on the `REVIEW` block: `kit/shared/closing-blocks.md` gives its line \"For the user to decide:\" a list, and at a review stop that line carries one thing here: approve the stop, or send notes (`AGENTS.md`, Showing the work). A loaded skill ranks below the kit")
add('C170', 'AGENTS.md', SD, "the status says in one line that the unit is parked and shows it beside its picture.",
    "the status says in one line that the unit is parked and shows it beside its picture; that line comes after `Decision needed:`, which stays the first line of the status.")
addafter('C170', 'kit/07-QUALITY-BAR.md', SD, "The next status says in one line that the unit is parked and shows it beside its picture (beside its look targets, marked so in the words that go with the pictures, if it has no picture at its camera).",
    "That line comes after `Decision needed:`, which stays the first line of the status.")
addafter('C170', 'kit/04-LOOK.md', SD, "The next status says in one line that the unit is parked and shows it beside its picture (a unit with no picture at its camera: beside its look targets, 4. The lens and camera).",
    "That line comes after `Decision needed:`, which stays the first line of the status.")

# ---- C171: `6, clear` is not called a stand-in
add('C171', 'AGENTS.md', SD, "and `6, clear` is a stand-in and never a pass", "and `6, clear` is the most a unit can be given until then and never a pass")

# ---- C175 first (it rewrites a sentence of the Desert's 08 that holds "no nearer")
add('C175', 'kit/08-BUILD-ORDER.md', D, "So it holds the stop as it rests: it is built in this phase as it lies in its end bay, by the build team with its surface by the quality team, to the finish the frames of the stop need, and no nearer (the manager's call, Dec 2, 2026). It is not lit for the stop: the far end stays black, as `S08` and `LOOK` show it. The builder checks it in the scene.",
    "So it holds the stop as it rests: the stop is not delivered while the scorpion in its end bay is a stand-in. This phase makes the scorpion in any case, by the build team with its surface by the quality team, for the creature motion test and for `scorpion.test` (below); for the stop it lies in its end bay as it is then built (the manager's call, Dec 2, 2026). It is not lit for the stop, and nothing but the dark hides it: the far end stays black, as `S08` and `LOOK` show it, and what the six lit torches leave on its armour at that distance is what the two stills show of it, nothing or a glint. The builder checks it in the scene and logs which.")
add('C175', 'kit/05-ARCHITECTURE.md', D, "is built for the stop in its own folder, `src/creatures/scorpion/`, by the build team, with its surface by the quality team",
    "is built in Phase 3 in its own folders, `src/creatures/scorpion/` and `pipeline/blender/scorpion/`, by the build team, with its surface by the quality team")
_OLDSC = "the far end is black, and the scorpion is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight"
for _f in ('kit/02-SUBJECT.md', 'kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'kit/PROGRESS.md'):
    add('C175', _f, D, _OLDSC, "and the far end is black. The scorpion is not where `LOOK` has it: it is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight")
add('C175', 'config/showcase.json', D, _OLDSC, "and the far end is black. The scorpion is not where LOOK has it: it is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight")
addafter('C175', 'kit/02-SUBJECT.md', D, "The fight is at the layout's point, [0, -3.5, -96.0].",
    "\"Out of sight\" is by the dark alone: the end bay is open to the aisle, and where the scorpion rests the layout has it in a straight line of sight from the whole aisle (Framing checks; the manager's call, Dec 2, 2026).")
add('C175', 'kit/04-LOOK.md', D, "where both stills have it in a straight line of sight. MEASURED by the manager: the layout's sixteen fire points",
    "where both stills have it in a straight line of sight. No light is put on it for the stills, and nothing but the dark hides it: what the six lit torches leave on its armour at that distance is what the stills show of it, nothing or a glint, and the builder logs which (the manager's call, Dec 2, 2026). MEASURED by the manager: the layout's sixteen fire points")
add('C175', 'kit/08-BUILD-ORDER.md', D, "and so has a clip that looks down the gallery", "and a clip that looks down the gallery has it in sight too")

# ---- C172: "no nearer" becomes "no further"
for _f in ('kit/PROGRESS.md', 'kit/03-METHOD.md', 'kit/07-QUALITY-BAR.md', 'kit/08-BUILD-ORDER.md', 'config/showcase.json'):
    add('C172', _f, SD, "to the finish the frames of the stop need, and no nearer", "to the finish the frames of the stop need, and no further")
add('C172', 'kit/05-ARCHITECTURE.md', SD, "to the finish the frames of the stop need and no nearer", "to the finish the frames of the stop need and no further")

# ---- C173: the sample/ subfolders: one agent a folder, the unit's sheet, the mark in the parts list
add('C173', 'kit/05-ARCHITECTURE.md', SD, "- One agent per unit folder at a time.", "- One agent per unit folder at a time; a `sample/` subfolder counts as a folder of its own while the quality team owns it (above).")
addafter('C173', 'kit/05-ARCHITECTURE.md', SD, "The unit's owner writes it before work on the unit starts, and makes it again after any addendum that names the unit.",
    "Where the quality team builds parts of a unit in Phase 3, in the unit's `sample/` subfolders, the unit's owner writes the sheet before those parts are started.")
add('C173', 'kit/05-ARCHITECTURE.md', SD, "Each stays a part of its own unit in `parts/PARTS.json` and is finished in Phase 4 with its unit.",
    "Each stays a part of its own unit in `parts/PARTS.json`, where its row carries the mark `sample` until its unit has finished it, and is finished in Phase 4 with its unit: a unit goes to its critics with no row still marked `sample`.")
addafter('C173', 'kit/05-ARCHITECTURE.md', SD, "- `parts/PARTS.json` lists every part with its unit, state (`stand-in`, `built`, `fallback`) and file hash. Nothing is removed from it.",
    "A part built in Phase 3 for the frames of Review stop 1 carries the mark `sample` until its unit has finished it (Folders, above).")
add('C173', 'kit/08-BUILD-ORDER.md', SD, "A part is `built` when the `standins` view flags none of it in any frame of the stop. Each is finished in Phase 4, with its unit, and is not started over.",
    "A part is `built` when the `standins` view flags none of it in any frame of the stop; its row in `parts/PARTS.json` carries the mark `sample` until its unit has finished it. Each is finished in Phase 4, with its unit, and is not started over: a unit goes to its critics with no row still marked `sample`.")
add('C173', 'kit/08-BUILD-ORDER.md', SD, "the build team finishes each and does not start it over, and what Phase 3 made is kept and built on;",
    "the build team finishes each, takes the mark `sample` off its row in `parts/PARTS.json` and does not start it over, and what Phase 3 made is kept and built on;")
add('C173', 'kit/03-METHOD.md', SD, "is `built` when the `standins` diagnostic view flags none of it in any frame of the stop, and is finished in Phase 4, with its unit",
    "is `built` when the `standins` diagnostic view flags none of it in any frame of the stop, carries the mark `sample` there until its unit has finished it, and is finished in Phase 4, with its unit")
addafter('C173', 'kit/03-METHOD.md', SD, "`parts/PARTS.json` lists every part, its unit, its state (`stand-in`, `built`, `fallback`), its files, and the hash of its stand-in files.",
    "A part built in Phase 3 for the frames of Review stop 1 also carries the mark `sample` until its unit has finished it (`kit/05-ARCHITECTURE.md`, Folders).")
add('C173', 'kit/07-QUALITY-BAR.md', SD, "It is `built` when the `standins` view flags none of it in any frame of the stop, and it is finished in Phase 4, with its unit",
    "It is `built` when the `standins` view flags none of it in any frame of the stop, its row in `parts/PARTS.json` carries the mark `sample` until its unit has finished it, and it is finished in Phase 4, with its unit")
add('C173', 'kit/PROGRESS.md', SD, "is `built` when the `standins` view flags none of it in any frame of the stop, and is finished in Phase 4, with its unit",
    "is `built` when the `standins` view flags none of it in any frame of the stop, carries the mark `sample` there until its unit has finished it, and is finished in Phase 4, with its unit")

# ---- C174: Swamp: the alligator and the causeway head in Phase 3
add('C174', 'kit/05-ARCHITECTURE.md', S, "and where the stop had a part only far off it stays as the part's far form (the manager's call, Dec 2, 2026).",
    "and where the stop had a part only far off it stays as the part's far form. The alligator, which the two stills show, is built in Phase 3 in its own folders, `src/creatures/alligator/` and `pipeline/blender/alligator/`, by the build team, with its surface by the quality team (the manager's call, Dec 2, 2026).")
add('C174', 'config/showcase.json', S, "each stays a part of its own unit and is finished in Phase 4 with its unit, not started over (the manager's call (Dec 2, 2026)). If a quarter",
    "each stays a part of its own unit and is finished in Phase 4 with its unit, not started over. The alligator is in both stills, where it glides off to the right of the deck, and is built in Phase 3 before the stop is delivered (the manager's call (Dec 2, 2026)). If a quarter")
addafter('C174', 'kit/03-METHOD.md', S, "The close still is the planner's call (Dec 1, 2026): the walker passes the heads at arm's length on the causeway.",
    "That one head is the one part of another unit that Phase 3 finishes for a near view: the close still is this test's own view, not a frame of Review stop 1, and the rest of `causeway` is built in Phase 3 only as far as the frames of the stop need (The places, the verification test).")
add('C174', 'kit/08-BUILD-ORDER.md', S, "It is not the camera of `S02`, which hides the alligator's line under the planks.",
    "It is not the camera of `S02`, from which the planks hide the alligator's line where it passes the deck.")

# ---- C176: kit/PROGRESS.md: the rows of Phase 3 and Phase 4 name what Phase 3 builds
add('C176', 'kit/PROGRESS.md', S, "the causeway and the temple front as the two stills show them;",
    "the parts of `crossing`, `causeway`, `gate` and `landing` that the frames of Review stop 1 have in sight; the alligator, which the two stills show;")
add('C176', 'kit/PROGRESS.md', S, "The remaining units: every other place, the alligator, the spider and the things in the walker's hands",
    "The remaining units: every other place, the alligator (begun in Phase 3), the spider and the things in the walker's hands")
add('C176', 'kit/PROGRESS.md', D, "The look sample: the gallery of kings (`gallery`) finished, with the method tests; the hands and the tools the human-motion clip shows",
    "The look sample: the gallery of kings (`gallery`) finished, with the method tests; the parts of `burial`, `keyroom`, `bridge` and `pillars` that the frames of Review stop 1 have in sight; the scorpion, made for the creature motion test and in sight where it rests; the hands and the tools the human-motion clip shows")
add('C176', 'kit/PROGRESS.md', D, "The remaining units: every other place, the scorpion and the things in the walker's hands",
    "The remaining units: every other place, the scorpion (begun in Phase 3) and the things in the walker's hands")

# ---- C177: the hands at Review stop 1 are a thing to check, not a question
add('C177', 'config/showcase.json', SD, "because that unit is built first and Brandon's eye is asked on the hands at Review stop 1",
    "because that unit is built first and the hands are among the things Brandon checks at Review stop 1, with no question of their own")
for _f in ('config/showcase.json', 'kit/03-METHOD.md', 'kit/07-QUALITY-BAR.md'):
    add('C177', _f, SD, ", pending Brandon's eye at Review stop 1", ", until Brandon says otherwise: the hands are among the things he checks at Review stop 1, with no question of their own")

# ---- C178: the config says where the standins view is told
add('C178', 'config/showcase.json', SD, "lit or not: the standins view decides.", "lit or not: the standins view decides (kit/05-ARCHITECTURE.md, Placeholders).")

# ---- C179: kit/06-ASSETS.md, What is committed: the two conditions
add('C179', 'kit/06-ASSETS.md', SD, "kept working pictures with their recipes, the source of the review page (`review/`), kept sound sources,",
    "kept working pictures with their recipes (a generated one only once the row of the picture generator is written; Terms of the tools), the source of the review page (`review/`), kept sound sources (open until the manager settles the question in the ElevenLabs row of Terms of the tools; until then no sound exists),")

# ---- C180: kit/04-LOOK.md: the words the sentence on pending pictures names
add('C180', 'kit/04-LOOK.md', SD, "\"the approved picture\" in this section means its pending picture, shown as pending.",
    "\"its picture\", \"the approved image\" and \"the approved composition\" in this section mean its pending picture, shown as pending.")

# ---- kit/PROGRESS.md: a settled line whose words change says when (the rule of C108)
add('C172, C173', 'kit/PROGRESS.md', SD, "- Dec 2, 2026, 6:40 AM MT, changed Dec 2, 2026, 10:22 AM MT (the manager's call): Review stop 1 is never delivered while a stand-in",
    "- Dec 2, 2026, 6:40 AM MT, changed Dec 2, 2026, 10:22 AM MT and {T8B} MT (the manager's call): Review stop 1 is never delivered while a stand-in")
add('C175', 'kit/PROGRESS.md', D, "changed Dec 2, 2026, 6:44 AM MT and 10:22 AM MT (the manager's call): the two stills of the look sample",
    "changed Dec 2, 2026, 6:44 AM MT, 10:22 AM MT and {T8B} MT (the manager's call): the two stills of the look sample")

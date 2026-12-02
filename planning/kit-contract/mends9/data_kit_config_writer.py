# Ninth round: config/showcase.json, read a second time by its own writer (kit_config_writer).
# Three mends, each in both kits. Nothing in the slots or in the new keys is mended: those are reported to the manager.
S, D, SD = ['S'], ['D'], ['S', 'D']

# quality.note called the hours Brandon's pick. He named no number of hours himself (quality.pickedOn says so in so many words).
add('C190', 'config/showcase.json', SD,
    "hours is Brandon's pick (pickedOn) and is the only clock of the build",
    "hours is settled by Brandon's words of Dec 2, 2026 (pickedOn) and is the only clock of the build")

# statedPrices.note said every count of credits in the file is at the price a second. The bracket test is counted at a price a character.
add('C186', 'config/showcase.json', SD,
    "Every count of credits in this file and in sound/cues.json is at soundCreditsPerSecond, a price not yet measured in this project or on the model in use.",
    "Every count of credits in this file and in sound/cues.json is at soundCreditsPerSecond, a price not yet measured in this project or on the model in use. The one exception is the bracket test, which is counted at bracketTest.creditsPerCharacter (bracketTest.note).")

# soundModelNote gave two conditions for the first buying; orderNote, capNote and sourceRepo.note give three.
add('C187', 'config/showcase.json', SD,
    "the same three sounds on both models, bought once cap and heldForNotes each hold a number.",
    "the same three sounds on both models, bought once cap and heldForNotes each hold a number and the private sound repo exists (sourceRepo).")

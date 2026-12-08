# Status 254 · The Hall torch grip at its lowest point

At normal play size, the revised thumb crosses the leather handle instead of disappearing against it. The far fingertips still look like narrow slivers. The hand returns to the same visible carry pose. Keep the revision out of the private playable until the new grip and the staged ignition controls have been seen working together.

## What the two stills show

Both the [earlier grip trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/30444ceeae7e3f70e9053c85b5851fbede64377b/reports/status-250-desktop-torch-full-hold-grip) and the [revised trial and capture trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/035e400b35dd9556592438b98ccd075d9f0302c5/reports/status-253-desktop-torch-thumb-separation) used the same camera and 960 × 540 player view. The comparison used the unmarked originals at their native size; the reference, camera and flame were not adjusted to make the hand easier to see.

| Attached picture | Time after pressing E | What to look for |
| --- | ---: | --- |
| 3998 — Thumb at the Lowest Hold | 0.300 s (18 simulation ticks in both trials) | The thumb now rises diagonally across the wrap. The far fingertips remain hard to distinguish against the dark leather. |
| 3999 — Torch Back in Carry | 0.8167 s (49 ticks; earlier comparison: 48 ticks) | The wrist and handle return to the same visible pose. The frames are not identical: 7,286 of 518,400 pixels differ, by no more than one 8-bit channel level. |

The [native-pixel comparison](./native-pixels.txt) measures frame differences, not quality. The revised visual trial's trace records a use at tick 16; its two sample frames both report the oil lit with spread still at zero. These pictures establish the hand pose, not the spread of the fire with the newer input code.

## What passed in code

On main at `f871a8821a308ac4025189d4b1022d80fcff84da`, the cumulative grip patch from `agent/pillars` at `035e400b35dd9556592438b98ccd075d9f0302c5` applied both to clean source and after the [staged ignition revision](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-252/README.md). The [compatibility check](./compatibility.txt) found all four ignition files byte-identical to that earlier trial after adding the grip. The renderer wiring matched the previous grip trial.

All [71 targeted tests in seven suites](./targeted-tests.txt) passed in the combined copy. They covered the torch pose and restoration, hands, tools, desktop controls, Hall oil interaction, movement and simulation. The [previous Chromium check](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-253/README.md) established that aiming alone did not light the oil, an aimed E press did, and pressing E again did not reset the spread. Neither result is a recording of the two revisions working together. No full typecheck, headset test, installation or deployment was performed for this report.

## Next visual check

Use a fixed player viewpoint and put both revisions in the same rendered interaction. Follow the hand through the lowest hold, first visible fire, spreading oil and return to carry. Judge the far fingertips at ordinary size, not from an enlarged crop. The crossed flame shapes are a separate visual defect. The [Gallery column](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-245/README.md) stays until the replacement king's shoulder, forearm and fingers read from the aisle and turn.

The [opening checks](./start.txt) recorded 14 passes, no failures and one note; all 23 approved pictures matched. The [2:04 AM MT clock reading](./clock-status.txt) on Dec 8 recorded 60.94 of 72 hours used, with 11.06 hours until graphics review, not release. The project and lowest scene are still unscored. No additional walk, render or audio spending was needed to compare the completed pictures or run the code checks.

# Status 255 · The Hall torch lights the oil, but the fire does not travel

In one continuous desktop trial, aiming at the oil and pressing E once lit the trough, lowered the torch hand and brought it back to carry. What fails is the spread the player should see: the lit band already spans the visible trough at the lowest dip. The last two pictures match byte for byte even though the simulation advanced from 13.61% to 40.83%. This is a finding from a staged build, not a change to the private playable.

## What the player sees

| Attached picture | Time after use | Simulated spread | Observation at 960 × 540 |
| --- | ---: | ---: | --- |
| 4000 · Before the Torch Touches the Oil | Before E | 0% | The carried torch is lit; the trough behind it is dark. |
| 4001 · Torch at the Oil | 0.267 s | 4.44% | The thumb crosses the wrap; the far fingertips are narrow against the handle. Fire already stretches across the view and a crossed flame shape points below the rim. |
| 4002 · Hand Back in Carry | 0.817 s | 13.61% | Wrist and handle have returned to their starting pose. The trough stays alight. |
| 4003 · Same Trough at 2.45 Seconds | 2.450 s | 40.83% | Same picture as 4002, from a later simulation tick. No traveling flame front is visible. |

See the [four original stills](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/ad43cf8ea08a71b4dcd7e066698e4b7f23973e68/reports/status-255-hall-combined) and the [input, pose and camera trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/ad43cf8ea08a71b4dcd7e066698e4b7f23973e68/reports/status-255-hall-combined/trace.json). The trace records one oil-use event at tick 24, no page errors, and constant player feet, camera position, rotation and field of view. Grip weights were 0, 1, 0 and 0. The lead inspected all four originals, checked their identities against the return and compared the two later files directly. This result is about these samples; it does not imply every intervening background pixel was static.

## Why the flames appear together

The [simulation](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/495180bede8971d5f7147703d50a68fefcda70a5/src/scenes/mechanisms.ts#L496-L497) advances the amount burned by one sixth per simulated second. The [live scene](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/495180bede8971d5f7147703d50a68fefcda70a5/src/scenes/blockout.ts#L1282) hands the drawing code only a yes/no signal. The [Hall renderer](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/495180bede8971d5f7147703d50a68fefcda70a5/src/world/pillars/index.ts#L186-L223) uses it for the whole core, outer flame and trough lights, not for the reach of fire along the channel. Neither the staged ignition patch nor the hand patch changes that connection. Flicker is not evidence of travel.

The trial used the [Status 252 ignition revision](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-252/desktop-oil.patch) and the [Status 253 hand revision](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/035e400b35dd9556592438b98ccd075d9f0302c5/reports/status-253-desktop-torch-thumb-separation/desktop-hall-torch-dip.patch) on main at `495180bede8971d5f7147703d50a68fefcda70a5`. The lead matched all seven resulting source identities to the [worker's receipt on agent/pillars](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/ad43cf8ea08a71b4dcd7e066698e4b7f23973e68/reports/status-255-hall-combined/report.md). The worker reports a passing TypeScript check and 37 tests in four suites. The [earlier 71 targeted tests](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-254/README.md) are a separate run, not additional tests from this capture.

The worker started the player beside the trough with a lit torch, used mouse aim and a real E key press, and sampled the canvas after drawing. The trial bypassed a missing display font. It did not force oil state, pause the simulation or walk from camp. No headset, cold restart, installation or deployment was tested. The comparison clip 3997 and grip stills 3998–3999 predate this trial. Gallery 3977 is the uninstalled king; 3951 is the column still in place. The approved Look Pick is a reference, not a screenshot.

## Next change and checkpoint

Stage a drawing change so the fire starts at contact and upcoming sections of trough and their lights stay dark until the fire reaches them. Check unlit, first contact, partial travel, full travel and reset before another capture. Keep the restored carry pose and treat the crossed flame silhouette separately. The [Gallery stand-in](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-245/README.md) stays until the replacement king's shoulder, forearm and fingers read from the aisle and turn.

The [opening checks](./start.txt) show 14 passes, one note, no failures and all 23 approved pictures matched. The [quality clock](./clock-status.txt) at 2:21 AM MT on Dec 8 shows 61.22 of 72 hours used, with 10.78 remaining until graphics review, not release. No sound was generated. Project score, lowest scene and release date remain unknown.

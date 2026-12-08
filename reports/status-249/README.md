# Status 249 — The hand near the bottom of the torch dip

The revised desktop pose keeps part of the hand in view as the player lowers the torch toward the Hall of Pillars oil trough. It is an improvement over the [previous trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/ab845402bf4805b94488c9168b2f0ef065d6a916/reports/status-248/README.md), where only the torch was visible near the bottom. It is not a finished grip: in the [new still](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/02-dip-apex.png) the dark shape around the shaft does not separate into a thumb on one side and fingers on the other. Neither the pose nor its oil-ignition dependency was installed.

## What the player sees

| Moment | Simulation tick | Relative to ignition | Finding |
| --- | ---: | ---: | --- |
| [Aimed carry](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/01-carry-aimed.png) | 113 | −0.20 s | The hand holds the shaft in view. This picture matches the earlier aimed carry. |
| Use | 125 | 0.00 s | The [input trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/trace.json) records the left trough lighting; the same viewpoint is held. |
| [Near-low still](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/02-dip-apex.png) | 137 | +0.20 s | Part of the hand remains above the lower edge. The fingers are not individually readable around the shaft. |
| Next sample | 149 | +0.40 s | The programmed hold has already ended. There is no picture from inside the hold. |
| [Recovered carry](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/03-recovery-aimed.png) | 173 | +0.80 s | The grip returns to its carrying position; this picture matches the earlier recovery. |

The [pose code](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/desktop-hall-torch-dip.patch) holds the lowest position from +0.22 to +0.36 seconds. The file originally named “apex” was captured at +0.20 seconds, so the attachment is named “near the bottom.” The wrist attachment point can stay on screen even when the fingers are hidden. The intersecting surfaces in the torch flame also remain visible; they were not changed or credited to this revision.

## What the clip measures

The [silent desktop clip](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/dip-sequence.mp4) uses ten observations of one fixed-camera gesture over 1.70 simulated seconds. The trace records 17.833 seconds of elapsed capture time. The H.264 file is 960 × 540, with eleven encoded frames including the final hold, and runs for 1.88 seconds. Playback uses sampled simulation timing, not a continuous 60 fps recording. It does not establish uninterrupted finger contact, torch-to-oil collision, real-time hardware speed or headset performance.

## Code and test limits

The [patch](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/desktop-hall-torch-dip.patch) changes the engine response, the desktop pose and the pose tests. In the isolated patched engine, the dip starts after desktop Use returns the oil-lighting action. The patch does not implement the action; it needs the [separate oil trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/7ead8285e6050fb4c3f2a150c9c54b53657343b4/reports/status-245-hall-oil-spread-trial/report.md). Forward and reverse application were checked against the original engine without installing it in the playable build.

Both revised pose tests passed locally: one checks lowering and recovery; the other checks the projected grip attachment and restoration of drawing state after an error. The combined local test run did not pass: the general hands suite could not load its index module in the isolated tree and never ran. The [trial author's full-suite result](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/report.md) is reported, not independently reproduced. There was no new render, full-build verification or deployment by the lead.

## Next change

Keep the camera and the carry/recovery poses fixed. Turn the hand around the shaft until the thumb and opposing fingers have distinct outlines in the player view. Include a frame within the full hold, for example tick 143 (+0.30 seconds) for this trace, along with the descent and recovery. Judge those pictures at player scale before moving the pose into the live build. Repair the intersecting flame surfaces separately.

# Status 246 · How the Hall of Pillars catches fire

The trial lets the player light one spot instead of switching on the whole room. Two different checks support that result: a simulation tested what starts the fire; a fixed camera showed how the room looks as it spreads. Neither is a recording of someone playing the expedition, and the change is not installed in the playable build.

## What starts the fire

The [test](./desktop-input.ts) used the game's desktop interaction handler and 60 Hz walk simulation. Its checkpoint placed the walker beside the left trough with a lit torch in hand. It did not set the oil's lit flag, origin or progress. With the view aimed past the oil, using the torch did nothing. From the same spot, aiming down at the oil and using it lit the surface at the detected point (−2.538, −2.906, −29.800 m).

The [recorded values](./desktop-result.json) came from advancing the simulation, not from setting the spread. It reached 8.33% at 0.5 seconds and 50% at 3 seconds. At 6 seconds it was within floating-point precision of 100%; one tick later it equalled 100% exactly. A new simulation again had unlit oil, no ignition point and zero progress. This checks initial state, not the game's restart control.

## What the pictures show

The [original room trial and pictures](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/7ead8285e6050fb4c3f2a150c9c54b53657343b4/reports/status-245-hall-oil-spread-trial) used the same camera and supplied a fixed ignition point and three spread values. The equivalent times below are not timestamps from a player recording. The [capture measurements](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/7ead8285e6050fb4c3f2a150c9c54b53657343b4/reports/status-245-hall-oil-spread-trial/stills-meta.json) count visible flames and lights separately.

| Picture | Equivalent time | Active flames | What to look for |
| --- | ---: | ---: | --- |
| 3979 · Hall: First Flame | 0.48 s | 3 of 42 | The first pool of light is at the near-left trough. The far end stays dark. |
| 3980 · Hall: Fire on Both Sides | 2.70 s | 22 of 42 | Flames now mark both sides of the aisle. Neither far trough light is on yet. |
| 3981 · Hall: Fire at the Far Door | 6.00 s | 42 of 42 | Both far lights are on, bringing the stone around the doorway into view. |

## Scope and next check

The [trial patch and original test report](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/7ead8285e6050fb4c3f2a150c9c54b53657343b4/reports/status-245-hall-oil-spread-trial/report.md) were checked against [the main revision used for this test](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/51d41445cb5f068da9fe4ef9450d4736d77c2ab2). All nine touched source files passed the patch compatibility check; the patch was applied only to the isolated test tree. The original test log lists 37 passing cases. The new input check passed separately; it did not rerun those 37 cases.

Desktop interaction means aiming within reach and pressing Use. It is not physical contact with a tracked torch. The next check is a first-person screen recording of a miss, ignition, spread and restart through the ordinary controls, with the starting checkpoint disclosed. Headset contact and the full trip from camp remain separate tests. No new render, video, audio generation or deployment was needed for this report.

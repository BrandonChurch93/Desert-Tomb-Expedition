# Desert Tomb Expedition - Status 194 - Scorpion Retreat Test

The fitted leg outline lets the player take the first backward step that the visible leg leaves clear. It still makes contact farther along the same diagonal. This is a fixed-pose result, not a change to the playable encounter.

## Measured movement

Starting position (X, Z): (−0.5624863, −97.726398) m. The player radius was 0.20 m; walk/run speeds were 1.3/2.6 m/s at 60 ticks/s. All comparisons used the same 0.000002 m tolerance and emerged pose.

Each row below represents a walk and a run from that same point. Net distance is the straight-line distance from start to finish after requesting 65 cm; it is not the length of a sliding path.

| Requested direction | Collision outline | First step, walk / run (mm) | First contact, walk / run (tick) | Net distance, walk / run (cm) |
| --- | --- | ---: | --- | ---: |
| Original diagonal | Original | 21.55 / 43.10 | 1 / 1 | 64.64 / 64.66 |
| Original diagonal | Fitted | 21.67 / 43.33 | 11 / 6 | 63.85 / 63.73 |
| 17° off the diagonal (−17°) | Original | 21.67 / 43.33 | None / none | 65.00 / 65.00 |
| 17° off the diagonal (−17°) | Fitted | 21.67 / 43.33 | None / none | 65.00 / 65.00 |

The original outline of the upper third left leg caught the player in empty space. The actual leg surfaces left 14.452 mm clear on the first step; the old outline extended into the requested path by 2.264/4.527 mm. Replacing that outline with 350 pieces from its clipped faces left the other 29 shapes unchanged (30 shapes before; 379 after). First-step endpoint error fell to zero at both speeds.

The full original diagonal is not free: first contact with an actual leg surface is 22.06 cm from the start. Continuing straight would overlap the lower third leg by up to 47.73 mm. The fitted run therefore should not reach the requested endpoint. The −17° comparison direction was selected from the model and room, without using either collision outline; the original already allowed it.

All five targeted checks passed. Across eight cases, 180 ticks and 195 audited movement segments, no segment penetrated the leg geometry beyond tolerance, and no movement exceeded its step limit. The earlier, broader fixed-pose test remains recorded as failed; it was not rerun.

## Before installation

Check the head-on, flank and burial-return routes with the fitted outline and measure its runtime cost. Animated poses and ordinary desktop play are still unverified. Nothing was installed or deployed, no artwork changed, and no burial barrier was added.

The numerical record is `results.json`; `fit.ts` defines the geometry and checks, and `run.mjs` runs the fixture. The [earlier, broader test](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/movement-contact-status193/README.md) is a separate result.

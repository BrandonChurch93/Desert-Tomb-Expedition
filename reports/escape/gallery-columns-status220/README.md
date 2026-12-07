# Status 220 — The columns beside the eighth king

The weathered lower gilding is worth checking from a second player angle; roughness alone is not. In the matching crop, the installed foot on the left sparkles along nearly every ridge. Roughness makes the chevrons broader and more orange in the middle. On the right the weathered chevrons still read, but no longer flash as brightly. The strongest streaks above the feet remain in all three views. Neither trial was installed.

## Compare the pictures

In [the side-by-side view](<media/Desert Tomb Expedition - Work in Progress 3900 - Gallery - Three Finishes beside the Eighth King - 1566x472.jpg>), read left to right: current, rougher, weathered. Each panel is the same 522 × 472 crop at native scale. The full 960 × 540 views show the statue, its plinth, the wall painting and the surrounding dark bay: [current](<media/Desert Tomb Expedition - Work in Progress 3897 - Gallery - Current Column Finish - 960x540.jpg>), [rougher](<media/Desert Tomb Expedition - Work in Progress 3898 - Gallery - Rougher Column Finish - 960x540.jpg>) and [weathered](<media/Desert Tomb Expedition - Work in Progress 3899 - Gallery - Weathered Column Finish - 960x540.jpg>).

## What changed, and what did not

[The capture driver](capture.cjs) reconstructs sample 142, simulation tick 355, from the [previous recorded approach](../gallery-ridge-status219/input-trace.json). This is one stationary view in a staged gallery bay, not a replay or a fresh walk. The eye is 1.65 m above the paving, with a 70° vertical field of view. Across all three captures the camera, torch position, torch intensity (17.57 cd), reach (11.5 m), exposure (1.12) and sand growth (48%) match. The carried torch is the only light; there is no visible hand prop or added fill.

Only the two painted columns flanking the installed eighth left king were given alternative materials. In the [comparison scene](scene.js), both trials raise the roughness floor to 0.84 low down and blend back to the original between 1.08 and 1.40 m. The weathered trial also darkens the existing base colour according to the existing texture. The upper shafts retain the original finish, as do all other columns. No production texture, geometry, player interaction, king or plinth was edited.

## Measurements

Display brightness is measured on the 0–255 scale, on the uncompressed rendered RGB values before JPEG encoding. Each row samples the same 24,953 visible pixels of the two column feet at or below 1.08 m. The blend zone and the bright shafts above are not part of this measurement.

| Lower-column finish | Median | 95th percentile | 99th percentile |
| --- | ---: | ---: | ---: |
| Current | 6.75 | 35.33 | 67.80 |
| Roughness only | 12.38 | 49.33 | 66.72 |
| Weathered | 5.68 | 24.33 | 36.58 |

Weathering reduces the 95th percentile by 31.1% and the 99th by 46.0% against the current finish. Roughness alone increases the 95th percentile by 39.6%: it spreads the reflection rather than solving this problem. Neither trial alters any RGB channel on any of the 17,927 measured statue pixels. The figure may compete with less glare, but it is not brighter or more detailed. All three captures recorded 11 draw calls and 64,998 triangles for this view; those counts do not establish whole-game or headset performance. The [measurement record](measurements.json) includes the camera matrices, torch controls, changed-pixel bounds and file names.

## Next check

Use another already-recorded angle along the approach rather than starting a new walk. Compare the current and weathered column feet at the same exposure, then look separately at the bright bands above them. Keep the finish out of the playable build until both the relief and the king read well across views. This comparison does not establish motion quality, readiness for review, or a release estimate.

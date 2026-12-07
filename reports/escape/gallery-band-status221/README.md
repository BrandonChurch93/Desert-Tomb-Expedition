# Status 221 · The carving and gold band beside the eighth king

Weathering reduced glare on the two column bases without hiding their V-shaped carving. The satin band above them nearly eliminated the sharp streak, but spread the torchlight into a wider amber reflection. Keep the weathered base as the comparison, and try a narrower reflection at other saved angles before changing the playable gallery. Neither finish is installed.

![Left: current gilding. Middle: weathered base. Right: weathered base with a satin band. The camera and torch stay fixed.](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203904%20-%20Gallery%20-%20The%20Carving%20and%20Band%20beside%20the%20King%20-%201050x362.jpg)

## How to read the pictures

| Picture | Finish | Where to look |
| --- | --- | --- |
| [3901 · Approach with the Current Gilding](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203901%20-%20Gallery%20-%20Approach%20with%20the%20Current%20Gilding%20-%20960x540.jpg) | Current carving and band | Bright flecks on the carving, with a sharper reflection above |
| [3902 · Approach with Weathered Carving](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203902%20-%20Gallery%20-%20Approach%20with%20Weathered%20Carving%20-%20960x540.jpg) | Weathered bases; original bands | The chevrons still read, but fewer flecks compete with the statue |
| [3903 · Approach with a Satin Gold Band](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203903%20-%20Gallery%20-%20Approach%20with%20a%20Satin%20Gold%20Band%20-%20960x540.jpg) | Same weathered bases; satin bands | The brightest streak fades, but more of the band catches amber light |
| [3904 · The Carving and Band beside the King](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203904%20-%20Gallery%20-%20The%20Carving%20and%20Band%20beside%20the%20King%20-%201050x362.jpg) | Current / weathered / weathered plus satin | Three native-size crops of the same area, from left to right |

The first three views are 960 × 540. The last takes the same 350 × 362 rectangle at (140, 42) from each uncompressed view, places the crops side by side, then encodes the 1050 × 362 result. Nothing was scaled, marked or relit for the comparison.

## What changed at this angle

Brightness is measured in displayed RGB on a 0–255 scale before JPEG compression; it is not physical luminance. The table uses only fully covered pixels in each region. P95 and P99 are the levels at the 95th and 99th percentiles.

| Region | Finish | Pixels sampled | Median | P95 | P99 | Pixels above 100 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Carved base | Current | 23,735 | 6.35 | 26.55 | 54.61 | 77 |
| Carved base | Weathered, with either band | 23,735 | 5.48 | 21.41 | 31.38 | 0 |
| Shaft band | Current, with either base | 20,871 | 8.67 | 50.77 | 152.42 | 463 |
| Shaft band | Satin, with weathered base | 20,871 | 17.64 | 56.34 | 68.66 | 2 |

Weathering lowered base P95 by 19.35% here. The roughly 31% drop in [Status 220](../gallery-columns-status220/) was measured at a different position. Satin lowered the extreme brightness of the band, but its median and P95 both rose: the whole shaft did not become darker.

## What stayed fixed

The [recorded approach](../gallery-ridge-status219/input-trace.json) supplied sample 115, tick 288. The comparison used one staged bay, with the carried torch as its only light. It was not a new walk or a whole-expedition test.

- The camera, projection, exposure, torch, geometry, instance placements and world transforms matched across all three finishes. Each measured frame used 8 draw calls and 60,680 triangles.
- All 25,346 measured statue pixels stayed identical. Weathering the bases changed no pixels in the measured band core; adding satin changed no pixels in the measured bases.
- A comparison with mismatched draw counts was discarded. A warm-up frame was excluded from measurement; returning to the original finish after the trials reproduced its frame with zero changed RGB pixels.
- The approved-reference check separately matched all 23 references to their records. That checks reference integrity, not the quality or approval of the new pictures.

The [measurements](measurements.json) include region definitions, frame controls and the dimensions, byte count and SHA-256 of each original JPEG. The [scene](scene.js) defines the material treatments and pixel sampling; the [capture driver](capture.cjs) applies the saved pose and checks the controls.

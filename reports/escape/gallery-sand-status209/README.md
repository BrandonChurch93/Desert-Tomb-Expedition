# Gallery sand on the return aisle · Status 209

On the previous build, three pointed mounds ended at a solid outline on the paving. The revised sand has a wider crest and a thin scatter of grains at the foot. In the close pair, the stone and its joint show through the front edge; in the aisle pair the pointed peaks are gone. The sides are still smooth and steep, and the three summits look too much alike. This is a working change, not a cleared scene.

## What the pictures test

The scene loads the project's actual gallery paving, column and plinth geometry and the shipped escape sand. Each camera sits 1.65 m above the floor hit by a downward ray. Sand growth is fixed at 48%. Framing, lamps, floor, and growth setting match within each pair. The stands have no kings in this inspection scene. This is neither the game's lighting nor a recorded walk.

| Unmarked stills at 1280×720 | Where to look |
| --- | --- |
| 3859 · Near Drift Before / 3860 · Near Drift After | Follow the closest paving joint into the front edge. The previous rim crosses it as one solid piece; the revised edge breaks up into grains. |
| 3861 · Return Aisle Before / 3862 · Return Aisle After | Compare the silhouette of the foreground mound and the two down the aisle. The tops are broader, but the repeated steep-sided form is still conspicuous. |

## What the code measures

The following are widths and heights from the sand mesh's base position attribute, not measurements of the pictures or the interpolated growth pose. “Upper ring” is the same band of source vertices in both versions. “Foot height” is the maximum height of the first ring above the outer boundary.

| Mound | Base width, unchanged | Upper ring, before → after | Foot height, before → after |
| --- | ---: | ---: | ---: |
| 1 | 2.30 m | 40.1 → 57.0 cm | 22.0 → 5.7 mm |
| 2 | 1.71 m | 30.1 → 41.8 cm | 15.8 → 4.1 mm |
| 3 | 1.20 m | 21.0 → 29.8 cm | 11.0 → 2.9 mm |

The material exposes the paving itself between grains rather than colouring the edge to resemble stone. No sand faces were added. The original gallery perimeter and the exterior drift's positions and normals are preserved. Neither collision nor the growth controller changed.

The escape suites passed 20 current-source tests (6 sand-anchor, 5 unit, 3 loader, 3 moving-bounds and 3 flood-normal). The runner also discovered 18 old fixture checks; they are not additional tests of this revision. The browser caught a reserved shader identifier that the geometry tests did not; it was corrected before either revised view was written. In the completed capture there were no recorded shader, page, console or asset errors.

## Reproducing the comparison

The [capture driver](capture.cjs) compares the prior sand source at `cf3ed23e8cadebb7f51cd5cab3403d707ce1f1c7` to the revised source. The [scene](scene.js) sets cameras and fixed lamps; [comparison.json](comparison.json) records the source digests, matched camera and lamp settings and measured profiles. The [original PNGs](stills/) are unmarked. The first control was preserved from the initial pass and its setup remeasured, not redrawn.

From the repository root with its dependencies and Chromium available, use `CHROME=/path/to/chrome node reports/escape/gallery-sand-status209/capture.cjs /path/to/new-run/stills`. Use a fresh parent folder so the command can save its measurements beside the stills. No installed sculpture, real-time play, motion stability, or final render is claimed here.

Next check: pass the mounds under the player's moving torch. Look for flicker at the grain edge and for a projected silhouette that still resembles three moulds rather than windblown sand.

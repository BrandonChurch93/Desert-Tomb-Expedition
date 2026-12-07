# Status 223 · The sand ridge and the paving

Keep the revised slope for the next comparison. Do not install the clustered edge: it removes most of the isolated specks but replaces them with a continuous, scalloped outline. The playable gallery is unchanged.

## What to look at

In the first three pictures, read left to right: the Status 219 ridge, the softer slope with the original grain pattern, then the same slope with clustered grains. Start with **3910, Sand Meeting the Paving**. The centre still has scattered pinpricks at the stone; on the right, grains join into a sharply cut band. This is clearest along the foreground paving joint.

| Work in progress | What the unmarked picture shows |
| --- | --- |
| 3909 · Sand Ridge under the Inspection Lamps | The shorter shoulder in the middle, compared with the original on the left. The crown is still angular. |
| 3910 · Sand Meeting the Paving | The three edges at the same magnification; only the edge treatment changes between the middle and the right. |
| 3911 · Sand Ridge in the Players Torchlight | The same three versions from the earlier recorded player position. The scalloped outline is still visible against the lit stone. |
| 3912 · Passing the Trial Ridge | The full torchlit frame of the third version, not a new walk. The foreground sand is bright against the distant gallery. |

## What changed and what stayed fixed

The original uses the previously studied Status 219 ridge at 48% growth. On a clone, the first trial moves only the six interior rings of the near mound vertically. It leaves the apex, outer ring and horizontal vertex positions alone. The third version uses exactly that slope and changes only how the material distributes grains where the sand meets the paving. No texture map was replaced.

MEASURED from the mesh at 48% growth: the steepest angle between adjacent ring means fell from 69.91° to 61.02°. The change was not uniform: the innermost slope became steeper, from 16.65° to 31.03°. The apex remained 1.032 m above the paving; the largest absolute vertical displacement was 0.116 m. These are angles of an averaged cross-section, not maximum individual triangle angles.

At growth 0%, 25%, 48%, 75% and 100%, the apex, all 22 rim vertices, the 519 vertices outside this mound and every horizontal coordinate matched the original exactly. At both growth endpoints, all 674 positions matched and the edge effect had zero weight. No motion or collision test is implied.

## How the edge was measured

The table counts pixels on the visible lower edge before JPEG encoding. An isolated pixel has no sand-edge neighbour immediately above, below, left or right; it is not a count of physical grains. The coverage probe was reduced to numbers in memory. No marked probe picture was saved or opened.

| View | Isolated pixels: original / slope / slope + clusters | Covered pixels: slope / slope + clusters | Edge boundaries per covered pixel: slope / slope + clusters |
| --- | ---: | ---: | ---: |
| Inspection lamps | 602 / 682 / 17 | 26,052 / 25,698 | 0.621 / 0.100 |
| Recorded torch | 165 / 181 / 3 | 9,915 / 10,026 | 0.478 / 0.126 |

The edge change altered 6,248 rendered pixels in the inspection view and 1,608 in the torch view. The original repeated with zero changed pixels in each setup. Each three-way comparison held the camera, lighting, exposure and growth fixed; the torch and camera came from sample 19 (tick 48) of the Status 219 walk. The torch view uses the recorded light and perspective, not a new session with player inputs. The capture recorded no faults.

## Next test

Retain the middle version as the geometry candidate. At the foot, mix fine scatter back into smaller, less connected patches; compare that treatment with the middle and right versions where the sand crosses a paving joint. Check it under the moving torch beside both near bases before considering installation. Do not change the light to hide an edge defect.

The capture driver is `capture.cjs`; the study scene and treatment are in `scene.js` and `treatment.js`. The full controls, ring profiles, edge counts, JPEG dimensions, byte lengths and SHA-256 values for the originals are in `measurements.json`. The four originals are in `media/`. No final-film render, runtime installation, deployment or audio generation was part of this study.

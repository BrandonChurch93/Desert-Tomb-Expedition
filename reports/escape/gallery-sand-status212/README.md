# Gallery sand · Status 212

The low shelf’s narrower crest and lower, wider shoulder give it a slope where the previous shape looked like a stump. On the ridge beside the carried torch, grain is visible where the surface previously looked smooth and streaked. The shelf still has a regular outline and an abrupt dark patch; close to the flame the sand washes out, and the left sleeve looks hollow.

## Matched stills

| View | Left: Status 211 | Right: Status 212 |
| --- | --- | --- |
| [3869 · Tapered Sand Shelf](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203869%20-%20Gallery%20-%20Tapered%20Sand%20Shelf%20-%202560x720.png) | Saved shelf view under fixed inspection lights | Revised geometry and material; the same camera, paving and lamps. Each half is 1280 × 720. |
| [3870 · Sand Grain beside the Carried Torch](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203870%20-%20Gallery%20-%20Sand%20Grain%20beside%20the%20Carried%20Torch%20-%201920x540.png) | Original inspection sample 59, before clip compression | Same tick (148), torch output (17.092826 cd), player eye height (1.65 m), hands and tools. Each half is 960 × 540. |

Both left halves are saved camera images, not newly rendered controls. All four halves of the comparison PNGs matched the decoded pixels of their corresponding camera originals. The inspection loads part of the gallery; the torch view is one pose, not moving footage or ordinary play.

## What changed in the scene

Measurements come from the deformed mesh at 48% growth. Heights are above the layout floor, widths are across the gallery, and the shoulder height is the mean of 22 vertices.

| Shelf feature | Previous | Revised |
| --- | ---: | ---: |
| Crest width | 36.20 cm | 29.62 cm |
| Shoulder width | 60.91 cm | 67.30 cm |
| Mean shoulder height | 63.59 cm | 49.32 cm |
| Peak height | 82.26 cm | 82.26 cm |
| Footprint width × depth | 98.01 × 85.35 cm | 98.01 × 85.35 cm |

The 198 protected indoor floor-contact vertices matched the previous version in every coordinate at the base, early and late poses. Both revised views used the updated interior sand shader; the lighting settings were unchanged. At 60 distinct samples under the falling streams, the minimum clearances above the rising sand sheet were 29.76 cm, 28.25 cm and 12.45 cm for the three mounds. Those samples do not prove clearance between them.

All 21 tests in the five current escape suites passed: sand anchors (7), escape (5), hero loading (3), moving bounds (3) and flood normals (3). The runner also found an older copy of the suites; its results are excluded from that count. Both captured shader programs linked, and the capture reported no page errors.

## Reproduction and next check

From the repository root, run `node reports/escape/gallery-sand-status212/capture.cjs out/work/status212/recheck/media` with a fresh output directory, the project dependencies, Chromium and ImageMagick. Set `CHROME` if the browser is not at the default location. The driver verifies the original torch pixels and saves the revised outputs in an ignored checkpoint before joining the images.

The next visual test is a player-controlled pass with the carried torch. Check the hot patch, the paving joint, the shelf outline and the sleeve opening in motion; do not treat these stills as that test.

[Camera and scene measurements](comparison.json) · [Stream-centre samples](vent-clearance.csv) · [Capture driver](capture.cjs) · [Inspection scene](scene.js)

# Gallery sand crest and the eighth king — Status 219

The first gallery sand mound now slopes more gradually into its peak. The change affects only the height of its upper ring, not the peak, footprint, material, lighting or statue finish. The torchlit walk shows two issues the comparison still does not: a speckled edge against the paving and bright column bases that draw attention away from the king’s face.

## Where to look

| Work in progress | Reading the picture |
| --- | --- |
| [3893 · Sand Crest Before and After](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203893%20-%20Gallery%20-%20Sand%20Crest%20Before%20and%20After%20-%201920x540.jpg) | Earlier on the left, revised on the right. Camera, inspection lamps and growth are matched. The top is less angular; the sides are still steep and regular. |
| [3894 · Passing the Ridge on Foot](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203894%20-%20Gallery%20-%20Passing%20the%20Ridge%20on%20Foot%20-%20768x432.jpg) | Grain is visible, but the boundary between sand and stone looks speckled. Joints between paving stones remain visible in the bright torchlight. |
| [3895 · Eighth King in the Player’s Torchlight](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203895%20-%20Gallery%20-%20Eighth%20King%20in%20the%20Players%20Torchlight%20-%20768x432.jpg) | The crown, crossed arms and robe are visible. The adjacent column bases catch more light than the face. |
| [3896 · Walking from the Ridge to the Eighth King](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203896%20-%20Gallery%20-%20Walking%20from%20the%20Ridge%20to%20the%20Eighth%20King%20-%20768x432.mp4) | Uncut, silent, player-height desktop walk past the mound, ending with a turn toward the eighth king on the left. |

## Sand geometry

At 48% sand growth, the peak remains 1.0316 m above the floor. The difference between the peak and the 22 vertices around it decreased, but was not flattened to zero. Measurements come from the scene geometry rather than pixels.

| Vertical measurement | Earlier | Revised |
| --- | ---: | ---: |
| Peak above the floor | 1.0316 m | 1.0316 m |
| Smallest drop from the peak to the upper ring | 6.28 cm | 2.51 cm |
| Largest drop from the peak to the upper ring | 22.76 cm | 9.10 cm |

The [geometry regression test](../../../src/world/escape/sandAnchors.test.ts) checks the original peak height, a single highest point, and the variation around the upper ring in the base pose and both growth endpoints. The [input and camera trace](input-trace.json) records 295 moving ticks: 6.3917 m travelled at 1.3 m/s, 1.65 m eye height, no setback. The encoded clip is 768 × 432, silent H.264, 157 frames at 24 fps (6.54 seconds).

## Limits and next comparison

The before-and-after pair uses fixed inspection lamps. The walk starts inside a staged bay with only the production player’s torch already lit. Its figure is the installed eighth-left king, not the bronze trial. Growth is fixed; the other kings, scorpion, visible hands and torch prop, roof and encounter effects are omitted. This clip does not verify a torch pickup, ignition, an uninterrupted route from camp, live frame rate or physical-headset play.

Next, vary the mound’s steep sides and soften the scattered grain where it meets the paving. Test less reflective column bases with the same torch path before changing any room lighting.

## Reproduction

The [capture driver](capture.cjs) loads the previous shaping code at `15d71c040e9d823976a384616fd6f2331eef6bfd` and checks its SHA-256. The [scene](scene.js) fixes the geometry and lighting controls. With the project dependencies, gallery assets, Chromium and FFmpeg available, run `node reports/escape/gallery-ridge-status219/capture.cjs <new-output-directory>` from the repository root. Use a fresh output directory to preserve the kept pictures and trace.

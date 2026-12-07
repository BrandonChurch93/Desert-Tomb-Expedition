# Gallery sand by the carried torch · Status 211

The two smaller peaks are broader in the matched views. In the ridge comparison, short variations in light and shade break up the lit face, and paving still shows between grains at the foot. The low shelf traded one problem for another: the point is gone, but the near pile reads as a stump with a steep dark side and a blunt top. In the close torch pass the ridge turns bright and smooth. This is a work-in-progress change, not a visual acceptance.

## What to look at

| Work in progress | How to read it |
| --- | --- |
| [3866 · Ridge shoulder before and after](<media/Desert Tomb Expedition - Work in Progress 3866 - Gallery - Ridge Shoulder Before and After - 2560x720.png>) | Previous on the left, revised on the right. Compare the bright slope and the paving along its foot. |
| [3867 · Low shelf crest before and after](<media/Desert Tomb Expedition - Work in Progress 3867 - Gallery - Low Shelf Crest Before and After - 2560x720.png>) | Same ordering. Compare the foreground shelf and middle bank, not the dark background. |
| [3868 · Passing the ridge with the hand-held torch](<media/Desert Tomb Expedition - Work in Progress 3868 - Gallery - Passing the Ridge with the Hand-Held Torch - 960x540.mp4>) | A scripted three-second inspection. The close light reveals loss of surface detail; the near end of the left sleeve also looks open. |

The stills use the real paving, bases and sand in a partial gallery. Both halves of each pair use the same camera, fixed lights and 48% sand growth. Eye height is 1.65 m above the actual paving in both views. No statues, falling streams, flood sheet or hands are drawn in these stills; the labelled clearances below come from a separate simulation.

## Shape and clearance

Width is the X span of the same ring of upper vertices on the source mesh, not a measurement drawn on a picture. The entries are in centimetres at 48% growth. Three indoor mounds change; the sand mesh still has 1,248 triangles. The grain edge, exterior vertices and both growth poses remain covered by the source tests.

| Mound | Upper width: previous → revised | Height above paving: previous → revised | Smallest sampled height above flood |
| --- | ---: | ---: | ---: |
| Ridge | 51.7 → 57.6 | 103.2 → 103.2 | 29.8 |
| Middle bank | 18.6 → 32.8 | 102.7 → 103.1 | 28.3 |
| Low shelf | 19.4 → 36.2 | 82.5 → 82.3 | 12.5 |

At each falling-stream centre, two downward rays sample the mound and the moving flood; the difference is mound Y minus flood Y. The 60 combinations cover three stream centres, five growth settings (0, 0.35, 0.55, 0.8 and 1) and four times (0, about 0.742, 2.4 and 5 s). All exceed 5 cm. This is not a bound between samples, not a stream-tip measurement and not evidence that the whole escape works.

Five targeted escape suites passed all 20 tests. An earlier shape did not separate the low shelf enough from the ridge; the saved shape lowers its rise coefficient from 0.60 in that attempt to 0.58. The stills checked that the actual sand shader linked with its drift attribute active in both versions, for both cameras. The ridge view drew 59,718 triangles per half; the low shelf view drew 69,998 per half. Those counts are for the inspection scene, not a game performance test.

## What the motion proves

The mounted hands use the production MPFB left and right hand roots (three visible meshes each). The finished torch and pry bar are mounted in the left and right tool grips. The capture uses the engine’s mount, pose, light-sync and hand-motion methods; the hand phase is sampled on the 60 Hz game tick grid. There is no stand-in torch in this scene. The three fixed inspection lamps are off during the clip; a low, constant ambient fill remains.

All 72 pose records have a positive carried-light intensity, a distinct world position and a camera 1.65 m above sampled paving. Intensity ran from 14.17 to 17.91 candela with an 11.5 m range. Decoding the MP4 returned one H.264 video stream, 960×540, 72 frames at 24 fps, 3.00 seconds, no audio. The torch does not go out in the samples; that does not rule out texture shimmer or glare in the game. The staged camera does not test player input, pickup, a pry-bar strike, the eighth king or the uninterrupted escape.

## Evidence and next pass

- [Matched camera, lighting, shader and geometry measurements](comparison.json)
- [All 60 stream-centre samples](vent-clearance.csv)
- [Torch, tools and every camera/light pose](motion.json)
- [Decoded stream and verification checks](verification.json)
- [Capture driver](capture.cjs) and [inspection scene](scene.js)
- [Production drift shaping and material](../../../src/world/escape/galleryDrifts.ts) and [source tests](../../../src/world/escape/sandAnchors.test.ts)

The previous shape is pinned to commit `437c65c2d305a12b63007c9ed5b8302d3e2de598`. The engine, hand models, tool loader, hand textures and carried-light source used in this run matched that revision byte for byte. To reproduce on a clean checkout of this report commit, use a fresh output directory and empty `out/work/status211/torch-samples`; run `node reports/escape/gallery-sand-status211/capture.cjs <new-directory>/media` from the project root. The driver requires the full checked-out project assets, Chromium, FFmpeg and ImageMagick. It refuses to overwrite existing samples.

Next, taper the shelf through its upper flank rather than simply enlarging its cap. Keep the broken ridge shading and visible paving, and compare the near-torch response before changing the lighting shared by the rest of the game. Address the hollow cuff separately. No change was made to the interaction, sculpture, deployment, audio or final film.

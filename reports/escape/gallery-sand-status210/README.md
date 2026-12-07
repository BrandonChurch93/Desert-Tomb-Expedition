# Status 210 · Sand shapes in the Gallery of Kings

The three gallery piles no longer repeat one flat-topped silhouette. The largest now leans into a ridge, the middle bank is narrower across the aisle, and the nearest pile is lower. Keep the change as work in progress: the nearest pile still comes to a sharp point rather than reading as a shelf of loose sand.

## What the pictures show

- **3863 · Ridge Before and After.** Previous shape on the left, new shape on the right. The near crest slopes away instead of ending in a flat cap. At the foot, the paving joint is still visible through the scattered grains; the lit flank still looks unusually smooth.
- **3864 · Low Shelf Before and After.** In the view along the aisle, the old peaks repeat front to back. Their new outlines are easier to tell apart, but the foreground pile has a pointed tip and dark bands on its right side. The middle pile also looks too pointed from this direction.
- **3865 · Passing the Sand Ridge by Torchlight.** The three-second pass goes from the ridge end toward its side. The close highlight covers a broad, smooth face. The visible grain edge is not evidence that it is stable during play.

## Geometry and flood clearance

MEASURED from the loaded sand mesh, not the pictures. The table describes the pose actually photographed: 48% growth, including the contribution that raises the piles with the flood. Upper width and depth span the same ring of vertices in both versions (78–87% of original mesh height); peak height is measured from the paving.

| Pile | Peak before → after | Upper width × depth before → after | Smallest sampled height above the moving sand under its stream |
| --- | --- | --- | --- |
| Swept ridge | 120.5 → 103.2 cm | 46.4 × 23.6 → 51.7 × 24.5 cm | 35.4 cm at 35% growth |
| Crosswise bank | 105.4 → 102.7 cm | 34.0 × 17.5 → 18.6 × 21.9 cm | 28.4 cm at 35% growth |
| Low shelf | 93.4 → 82.5 cm | 24.3 × 12.5 → 19.4 × 13.7 cm | 13.2 cm at 100% growth |

The ridge keeps its 187.1 cm-wide footprint in the pictured pose. Across its upper ring, height now varies by 12.6 cm rather than 1.6 cm. In the **unanimated base mesh**, the revised shelf is 21.6 cm high, with a 23.8 × 16.9 cm upper ring and a 120.4 × 104.8 cm footprint. Those are not the shelf dimensions in the photographs. Its pictured footprint is 98.0 × 85.3 cm.

The first shelf trial left just 2.48 cm above the moving sand directly under the stream at 55% growth and zero seconds. The required clearance is greater than 5 cm. Bringing the crest back toward the stream and raising it slightly kept the lower silhouette without losing the vent. All three minima in the table occur at the sampled wave crest, 0.741645 seconds. These are minima of 48 samples, not a continuous-time guarantee. The complete measurements are in `vent-clearance.csv`.

## What was checked

- The five targeted escape suites passed 20/20 in 15.10 seconds. They cover sand anchors, escape behaviour, hero loading, moving bounds and flood normals. For the height checks, downward rays intersected the actual mounted pile and moving sheet at each stream centre: four growth settings (35%, 55%, 80%, 100%) and four times (0, 2.4, 5 seconds and the wave crest).
- The revised shape test checks all three crests in the base mesh and both growth endpoints, allowing for the shared flood rise. The indoor floor rims and the exterior drift were left in place. The existing grain material function is unchanged; the pictured geometry uses the same 1,248-triangle sand asset. No change to collision, flood code, runtime lighting or sculpture.
- The start check returned 14 passes, zero failures and one informational note. The 23 approved pictures matched the recorded originals. No scene score or acceptance follows from those checks.

## How to read the capture

Both fixed comparisons use the same paving, exposure, lamps, growth, lens and eye position within each pair. The camera is 1.65 m above the actual paving, verified by a downward ray. The left side uses the gallery-sand module from commit `6bee9cabfd5ae3c2313f49af4bd69f6114269510`; the new geometry goes through the production hero loader. Each pair contains the complete pixels of its two 1280×720 originals, side by side at 2560×720 without marks.

The clip is a staged inspection, not a recording of player input. It uses the game's stand-in torch position and intensity on a scripted path, a fixed ambient fill and downsampled architectural textures. The encoded file is 960×540 H.264 at 24 fps, 72 distinct decoded frames, 3.00 seconds, with no audio track. Neither the flood sheet nor the statues or player's hands were drawn in these views. There was no runtime frame-rate or flicker measurement.

The `media/` directory holds the pictures and clip. `comparison.json` contains the profile measurements, paired camera and lamp records, and every clip pose. `capture.cjs` and `scene.js` describe how the inspection was made. Next: round the points and break up the smooth flanks without losing clearance, then check the grain edge and the eighth king's face with the player's own moving torch in the full gallery.

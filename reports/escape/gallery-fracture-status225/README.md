# Status 225 · A fallen king across the return aisle

Keep the installed column as a stand-in. The two halves of this trial and its four chips meet the actual gallery paving, and the crossed arms and blue collar make the obstacle read as a statue. The close view tells a different story about the material: the lower robe looks like a smooth tube cut straight across. The torso ends in thin, pointed facets instead of a convincing stone fracture. This version was not installed.

## What to open

| Work in progress | What to look for |
| --- | --- |
| 3917 · Installed Column across the Aisle | Baseline: carved column drums and a squared end. |
| 3918 · Fallen King across the Aisle | Same camera and light. The gap separates the feet and robe from the torso; two small chips read clearly in front. |
| 3919 · The Broken Waist and Stone Chips | Closer view. Broad smooth gold and hard triangular edges overpower the exposed core. |
| 3920 · Passing the Column and the Fallen King | Three-second camera move. Left: installed. Right: trial. Watch the outline of the waist gap as the camera moves. |

Originals are in `media/`. This is a staged comparison at a measured 1.65 m eye height, from the burial side of the eighth plinths. It is not a recorded escape, a performance benchmark, an obstacle-clearance test or a headset test.

## Floor contact

The seven rough escape assets were loaded at progress 0.35. Only the already-fallen obstacle's geometry and material were replaced for the comparison; the separate tipping statue, stand-in visibility and standing kings were not changed. The reloaded, placed mesh was tested against the actual rendered floor instance. For each distinct vertex in each piece, a vertical ray measured the distance to the paving directly beneath it.

| Piece | Distinct vertices within 1 mm of the floor | Span between outermost contact points |
| --- | ---: | ---: |
| Lower half | 2 | 75.8 cm |
| Upper half | 3 | 27.1 cm |
| Stone chip 1 | 7 | 21.2 cm |
| Stone chip 2 | 7 | 17.1 cm |
| Stone chip 3 | 7 | 8.8 cm |
| Stone chip 4 | 7 | 11.0 cm |

All six lowest points were within 0.01 mm of the floor; no trial vertex was more than 0.01 mm below it. The installed column reached 28.77 cm below the floor at its deepest point. Contact does not prove weight, balance or collision behavior. Two contacts on the lower half in particular do not establish that it would balance.

## Cost of the whole rough escape group

| Measure | Installed | Fractured trial | Project limit |
| --- | ---: | ---: | ---: |
| Fallen obstacle only, triangles | 1,046 | 873 | Not a group pass |
| All visible geometry, triangles including instances | 42,731 | 42,558 | 30,000 · over by 12,558 |
| Base draw calls | 16 | 16 | 30 · within |
| Decoded texture base levels | 89,653,248 bytes (85.5 MiB) | Same | 24 MB · over |

The trial adds no texture. The 27 decoded textures are counted once per source as RGBA8 base levels, without mipmaps; compressed download size and GPU memory were not measured. Counting base draws before camera culling gives 16, or 21 color passes with double-sided transparent material. This is not a measurement of frame rate. Repeated falling rubble contributes 17,952 triangles and ceiling chunks another 8,976: reducing those is a better route to the group target than removing another small detail from the statue.

## Evidence and next pass

`measurements.json` contains the per-mesh costs, floor contact points, matched camera and lamp settings, and checksums of the four original files. The stills are 960 × 540. The original silent H.264 comparison is 1280 × 360; all 72 frames decoded at 24 fps. Each side contains 72 distinct frames. The original stills and the beginning, middle and end of the decoded clip were inspected. No scene-loading errors were recorded.

`fractured-king.glb` is the isolated 873-triangle trial; `make-fracture.cjs` describes its derivation from the existing second gallery king. `scene.js` and `capture.cjs` hold the inspection scene and capture. No files of the playable world, standing statues or treasury figure were edited for this comparison.

Next: keep the measured floor contacts, give the lower robe a carved outline and a visibly stony, irregular break, then address the repeated rubble and decoded textures. Recount the full group before an ordinary-play trial. No quality score or acceptance is claimed.

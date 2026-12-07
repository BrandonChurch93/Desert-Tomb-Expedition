# Desert Tomb Expedition — Status 227: The Fallen King

The revised 3D model is ready to inspect, but it is not installed. The escape scene fits its rough-tier geometry and texture limits with this king in place. The player’s torchlight test stopped before its first frame, so this report makes no claim that the new sculpture looks better in play. The playable build still uses the fallen column.

## What changed

The torso is now a continuous surface with an inset collar. Five robe folds follow different paths and end at different heights rather than repeating the same pleat. The broken waist exposes stone between the two halves. The rubble reduction now preserves the chipped corner instead of simplifying straight across it.

The accompanying `fractured-king.glb` is the sculpture alone: both halves and four loose stone chips, with its material embedded. It opens without fetching a texture. It does not contain the room, the separate rubble blocks, or the player’s torch. Open it in a glTF viewer to inspect shape, not to judge gallery lighting.

## What the static checks established

MEASURED for the mounted escape group, not the whole expedition. The texture totals count decoded base-level pixels in decimal MB; none of these figures measures frame rate or total GPU memory.

| Escape group | Triangles | Draw calls | Decoded base textures |
| --- | ---: | ---: | ---: |
| Installed, with column stand-in | 42,731 | 16 | 89.65 MB |
| Prior sculpture trial (226) | 27,897 | 16 | 18.09 MB |
| Revised sculpture trial (227) | 29,511 | 16 | 18.09 MB |
| Rough-tier limit | 30,000 | 30 | 24.00 MB |

The revised king has 5,394 triangles. Each of the 36 repeated rubble blocks now uses 260 rather than 232 triangles; its protected corner retains 46 original faces and their original vertex attributes. Together these changes add 1,614 triangles over the prior trial, leaving 489 spare. The sculpture’s six pieces each had at least one vertex within 1 mm of the rendered paving in the placement test. That is not a test of the player’s footing or collision.

## Why there is no screenshot or video

The capture compared the prior and revised shapes under fixed inspection lamps at matched camera poses. Its wide, close and rubble comparisons produced nonzero pixel differences. The recorder kept those pictures in memory while it attempted the walk; it was set to write them only after a validated walk and successful video encoding.

The test player started at world coordinates `x = −0.65 m, z = −104.65 m`. That position clears the horizontal collision test, but the gallery floor mesh ends at `z = −104.50 m`: the test started **15 cm beyond the visible floor**. The first downward ray found no paving triangle, so the recorder stopped with `Missing rendered paving`. The collision layout’s floor height was not evidence that a rendered triangle existed there.

No still, clip, or completed walk measurement was saved for Status 227. A player-height view, movement past the statue, the camera-relative torch, changing pixels along the walk and a clean browser run all remain unverified. The earlier Status 226 pictures show a different sculpture under a staged camera; they are not evidence for this version.

## Next check

Save each validated inspection comparison before starting the walk. Choose a starting point inside the visible paving and test it against both the actual floor triangles and collision geometry before recording. Keep the floor and its assertion unchanged. Compare the two sculptures under the player’s torch first; an uninterrupted mask escape from camp remains a separate test.

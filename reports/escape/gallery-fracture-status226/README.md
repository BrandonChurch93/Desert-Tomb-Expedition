# Status 226 · The fallen king: robe, fracture and rubble

Keep the installed column as the stand-in. This trial makes the fallen figure easier to recognize and brings the full rough escape group under all three rendering limits. It does not change the game or establish that a player can pass the figure.

## What to look at

Start with [3925 · Passing the Two Fallen Kings](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203925%20-%20Gallery%20-%20Passing%20the%20Two%20Fallen%20Kings%20-%201280x360.mp4). Both sides use the same camera and light at the same instant, at a measured 1.65 m above the paving. The earlier, smooth statue is on the left; the carved revision is on the right. Neither is the installed column.

Compare [3921 · The Earlier Smooth Robe](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203921%20-%20Gallery%20-%20The%20Earlier%20Smooth%20Robe%20-%20960x540.jpg) with [3922 · The Carved Robe across the Aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203922%20-%20Gallery%20-%20The%20Carved%20Robe%20across%20the%20Aisle%20-%20960x540.jpg). The feet, hem and long folds separate on the revised figure. In [3923 · Pleats and Exposed Stone at the Break](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203923%20-%20Gallery%20-%20Pleats%20and%20Exposed%20Stone%20at%20the%20Break%20-%20960x540.jpg), the pale interior is distinct from the gold at the waist, but the folds remain straight and the facets on the torso look like splinters rather than carved decoration. Those faults remain visible in the passing shot.

In [3924 · Original and Lighter Rubble](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203924%20-%20Gallery%20-%20Original%20and%20Lighter%20Rubble%20-%201920x540.jpg), the revised rubble on the right retains the three main slabs and most of their outline, but a small dark notch interrupts the left corner. This is one isolated block with the smaller maps, not a verdict on all of the escape artwork in motion.

## Measured cost in the staged rough escape group

| State counted | Triangles | Base draw calls | Decoded base-level textures (MB, decimal) |
| --- | ---: | ---: | ---: |
| Installed group with column | 42,731 | 16 | 89.65 |
| Earlier smooth statue, no other change | 42,558 | 16 | 89.65 |
| Carved statue alone | 46,473 | 16 | 89.65 |
| Carved statue and lighter rubble | 27,897 | 16 | 89.65 |
| Carved statue, lighter rubble and smaller maps | 27,897 | 16 | 18.09 |
| Limit | 30,000 | 30 | 24.00 |

The revision adds 3,742 triangles to the fallen object relative to the installed column (4,788 versus 1,046). Each rubble block drops from 748 to 232 triangles; the 12 ceiling and 24 rubble instances save 18,576 together without moving. Net reduction: 14,834 triangles, leaving 2,103 under the group limit.

Seven sets of escape maps use 512 × 512 color and normal maps and 256 × 256 packed material maps. The final count is 18,087,952 bytes (17.25 MiB), versus 89,653,248 bytes (85.50 MiB) installed. These figures count distinct mounted, decoded RGBA8 base levels, without camera culling. They are not download sizes, total process/GPU memory or measured gameplay frame rates. The comparison kept its original images available; the game does not load the trial.

## Geometry, controls and verification

The revised GLB derives from the existing second gallery king and is 519,692 bytes. After loading it into the escape object's real transform, the test raycast against the rendered paving, not an assumed flat floor. Both halves and each of four chips have a minimum gap of about 0.000000006 m, with 93, 4, 7, 7, 7 and 7 distinct positions within 1 mm respectively. None penetrates more than 0.01 mm. The installed column extends about 28.8 cm below the rendered floor; this is a geometric comparison, not a physics test.

The earlier and revised wide stills match camera and lamp settings. The 1280 × 360 clip decoded from first frame to last: a single H.264 video stream, 72 frames at 24 fps, exactly 3.00 seconds, no audio. All four original stills and the first, middle and last decoded frames were inspected. No ordinary-play input, full walk, headset session, installation, deployment or sound generation took place in this comparison.

The [saved measurements](measurements.json) include per-object costs, per-piece floor contacts, map dimensions, camera samples and original media sizes. The [sculpture recipe](make-fracture.cjs), [rubble and map recipe](rough-trial.js), [comparison scene](scene.js), [capture assertions](capture.cjs) and [trial sculpture](fractured-king.glb) are here for inspection. All four scripts passed syntax checks. The moving statue used for toppling was not modified.

Next: keep the complete cost reduction as a test case. Vary the folds, restore a continuous carved chest surface, protect the chipped rubble corners, then check the revised assets in player-controlled torchlight before any installation.

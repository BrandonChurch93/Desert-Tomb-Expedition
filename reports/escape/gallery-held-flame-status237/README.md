# The fallen king by the explorer’s torch

The revised face is easier to distinguish at the gallery turn. The crossed arms still do not stand apart from the chest enough to justify replacing the column. This round changes the inspection lighting, not the finished model or the playable expedition.

## Reading the pictures

| Picture | Left / right | What to look for |
| --- | --- | --- |
| [3957 — Aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203957%20-%20Gallery%20-%20Fallen%20King%20by%20the%20Held%20Torch%20-%20Aisle%20-%201920x540.jpg) | Earlier finish / revised finish; mounted light on in both | The feet and long robe establish the figure. The lighter face on the right separates better from the headdress, but the arms remain hard to trace from across the aisle. |
| [3958 — Turn](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203958%20-%20Gallery%20-%20Fallen%20King%20by%20the%20Held%20Torch%20-%20Turn%20-%201920x540.jpg) | Earlier finish / revised finish; mounted light on in both | The cheek and nose catch more light on the right. Both torsos still read mostly as a single gold shape. The foreground torch partly covers the waist, so this angle is poor evidence for the fracture. |
| [3959 — What the torch lights](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203959%20-%20Gallery%20-%20What%20the%20Held%20Torch%20Lights%20at%20the%20Turn%20-%201920x540.jpg) | Same revised finish; mounted light off / on | The shape at the head and the explorer’s fingers and sleeves emerge from shadow. The floor is lit in both panels. The flame remains visible on the left by design; only its illumination was disabled. |

## What was held constant

The comparisons use the [older grain finish](../gallery-grain-status233/fractured-king.glb) and the [Status 236 revised finish](../gallery-firelit-relief-status236/firelit-king.glb), without copying or editing either model. Both have 5,802 triangles. The [capture driver](capture.cjs) verifies each model against the [previous material check](../gallery-firelit-relief-status236/material-check.json).

The [test scene](scene.js) uses the project’s torch and pry bar, both loaded, rigged explorer hands and the engine’s hand mounts. It takes the source of four engine methods from the build: creating the backup light, mounting both tools, posing the hands and synchronising the carried light. Each normal frame checks both grips, the loaded meshes, their parents, the visible flame and one active mounted light. The engine’s separate backup light was both invisible and zero in all four. There was no inspection light.

The aisle and turn cameras, model placement, wall fires (6, 7, 14 and 15) and exposure match the [wall-fire comparison](../gallery-firelit-relief-status236/measurements.json). Eye height was 1.65 m, vertical field of view 70°, exposure 1.12, seed 1922 and tick 180. The mounted light was 15.18 cd at both spots; it moved with the hand between viewpoints and did not move between finishes at either one.

## What the light test measured

| Fixed view | Pixels changed by switching the king’s finish | Pixels changing by at least 8 in one RGB channel |
| --- | ---: | ---: |
| Aisle | 4,919 | 4,898 |
| Turn | 8,599 | 8,270 |

Each panel is 960 × 540. The [measurements](measurements.json) count render pixels before JPEG encoding. All finish differences stayed within the projected bounds of the adjusted surfaces, with a two-pixel raster tolerance.

The separate light test uses just the 8,270 visible pixels at the turn that responded to the finish change by at least eight levels in one channel. Of those, 8,207 became brighter when the mounted light was switched on. Mean display luma over this sample rose from 23.77 to 133.86 on a 0–255 scale. This is not a sample of the whole statue or the whole frame, a measurement of physical luminance, or a score for how well the sculpture reads.

## Limits and next build step

These are two stationary, staged views of the end bay, not footage of an ordinary inventory pickup or a player walking out with the mask. Only four nearby statues are present; gallery surface textures are reduced, and dynamic reflections, cast shadows and moving escape effects are omitted. The light control reuses the normal lit turn frame, so all three pictures together required five rendered frames. No browser, shader or asset-load error was reported by the driver.

Keep the column installed. Change how the forearms stand out against the chest before another finish-only pass. Separately, verify the turn in one player-controlled trip from camp to the mask and back without a seeded restart.

To reproduce outside the saved evidence, run `node capture.cjs /path/to/empty-output` from this report folder in a checkout with the production assets, Node dependencies, libvips and a WebGL-capable Chromium. For a split checkout, set `DTE_ROOT` to the engine and gallery checkout and `RIG_PUBLIC` to the second public asset directory. Use a short writable `TMPDIR` and writable `XDG_CONFIG_HOME`, `XDG_CACHE_HOME` and `XDG_RUNTIME_DIR`. The driver refuses a completed destination.

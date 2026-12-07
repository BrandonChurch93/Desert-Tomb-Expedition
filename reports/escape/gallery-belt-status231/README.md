# Status 231 — Stone folds below the fallen king’s belt

In the [belt close-up](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203940%20-%20Gallery%20-%20Stone%20Folds%20below%20the%20Belt%20-%201920x540.jpg), look between the hem at the feet and the gold band at the broken end. On the left, the broad panel reads as a single slab. On the right, a raised fold turns down toward the belt, and shorter diagonal creases catch the light beneath it. The difference is visible from across the aisle, but strongest near the end of the torchlit approach. The robe improved; the exposed torso still looks like broad polygon faces rather than chipped stone. The sculpture stays a trial. The playable obstacle is still the fallen column.

## Compare the pictures

Earlier carving (Status 230) on the left; revised carving (Status 231) on the right. Both sides of each picture use the same camera and light.

| View | What to look for |
| --- | --- |
| [3939 — Fallen King from across the Aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203939%20-%20Gallery%20-%20Fallen%20King%20from%20across%20the%20Aisle%20-%201920x540.jpg) | The feet, belt and outer outline line up. Shading across the central panel distinguishes the new folds even at this distance. |
| [3940 — Stone Folds below the Belt](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203940%20-%20Gallery%20-%20Stone%20Folds%20below%20the%20Belt%20-%201920x540.jpg) | Fixed inspection light, aimed at the cloth. The raised upper fold is no longer a chain of flat triangles; shallow diagonal creases cross the panel beneath it. |
| [3941 — The Recut Robe in Torchlight](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203941%20-%20Gallery%20-%20The%20Recut%20Robe%20in%20Torchlight%20-%201920x540.jpg) | At the end of the saved desktop approach the carried light picks out the folds. Compare the equally sharp chipped rim and the untouched chest. |
| [3942 — Torchlit Approach to the Recut Robe](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203942%20-%20Gallery%20-%20Torchlit%20Approach%20to%20the%20Recut%20Robe%20-%201280x360.mp4) | Silent, 3 seconds. Watch the changing shadow below the long ridge as the player comes closer and turns. |

## Geometry, framing and test limits

- The [geometry recipe](shape-belt-folds.cjs) starts from the [previous sculpture](../gallery-robe-status230/fractured-king.glb). It moved 148 shared positions (888 triangle corners) on the lower robe, at most 4.63 cm outward and 2.37 cm inward. It updated local shading and colour but added no triangles, textures or material passes. The export remains 607,544 bytes and 5,590 triangles.
- The [geometry audit](relief-audit.json) and [verifier](verify.cjs) check the packed model. Bytes outside the permitted cloth patch did not change. Both halves and all four loose chips still make contact with the actual placed paving; no sampled vertex penetrated it by more than 0.01 mm. The tip, rubble instances and protected chipped corner stayed as before.
- The detail camera kept its eye position and inspection lights; it was deliberately re-aimed at sculpture-local `(-0.86, 0.075, 0.09)` with a 30° vertical field of view, down from 38°. This is a new close-up, not a crop of the former one. The across-aisle and replay cameras did not change.
- The [recorded measurements](measurements.json) match the earlier inputs, simulation ticks, eye, field of view, torch position and intensity in all 72 frames. Distance: 1.4083 m. The replay accepted no fresh input. Decoding the file yielded 72 H.264 frames at 24 fps, 1280 × 360, with no audio stream. The opening, middle and last decoded frames were also inspected.
- Both trial groups, counted before visibility culling, measured 29,707 / 30,000 triangles, 16 / 30 draw calls and 18,087,952 / 24,000,000 decoded base-level texture bytes. These counts are not GPU timing, frame rate or headset performance.

This was a local staged comparison: one gallery bay, scorpion already defeated, torch already lit, its light attached to the player. There were no visible hands or torch prop, no run from camp and no headset test. It was not a playthrough of the hosted game. Next: work the broad planes of the exposed torso while preserving the sharp rim, paving contacts and loose chips. No installation, deployment, final film render or audio work in this pass.

To verify the saved artifacts without rendering a scene or writing a sculpture, run `node reports/escape/gallery-belt-status231/verify.cjs` from the repository root with Node.js and ffprobe available.

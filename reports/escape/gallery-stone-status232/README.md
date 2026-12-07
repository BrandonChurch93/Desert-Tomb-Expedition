# Status 232 — Exposed stone at the fallen king’s waist

Start with [3944, the fixed close-up](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203944%20-%20Gallery%20-%20Exposed%20Stone%20at%20the%20Waist%20-%201920x540.jpg). The earlier carving is on the left; the new carving is on the right. Look inside the dark upper rim: a fan of pointed triangular highlights has become a shallow, shadowed ledge above two broader planes. The notch near the bottom is still there. The change is easy to miss across the aisle, and in torchlight the centre is still too smooth to read as raw stone. This is a trial. The playable obstacle is still the fallen column.

| Matched view | What to look for |
| --- | --- |
| [3943 — The Broken King across the Aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203943%20-%20Gallery%20-%20The%20Broken%20King%20across%20the%20Aisle%20-%201920x540.jpg) | The gap between the halves, the robe and the loose chips stay in place. At this distance the revised break makes little difference to the whole figure. |
| [3944 — Exposed Stone at the Waist](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203944%20-%20Gallery%20-%20Exposed%20Stone%20at%20the%20Waist%20-%201920x540.jpg) | Compare the highlights under the top lip of the torso. The outline stayed sharp, but there are fewer competing triangle-shaped highlights inside it. |
| [3945 — The Fracture in Torchlight](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203945%20-%20Gallery%20-%20The%20Fracture%20in%20Torchlight%20-%201920x540.jpg) | The lip and a small lower facet remain visible in the carried light. The broad interior takes on much the same orange as the finished chest. |
| [3946 — Passing the Broken Waist by Torchlight](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203946%20-%20Gallery%20-%20Passing%20the%20Broken%20Waist%20by%20Torchlight%20-%201280x360.mp4) | Three seconds, silent. The difference is clearest as the player approaches and looks down, not at the start of the aisle. |

## What changed in the sculpture

The [geometry recipe](shape-stone.cjs) starts with the [Status 231 sculpture](../gallery-belt-status231/fractured-king.glb). It cuts a shallow step through each exposed waist surface, blends the shading across the stone on either side, and keeps a harder edge at the step. The [packed model](fractured-king.glb) grew from 5,590 to 5,802 triangles (+212) and measures 630,440 bytes. It added no texture, material pass or loose object.

The [geometry audit](stone-audit.json) checks both 24-position perimeters against their originals and rejects open interior seams or overturned faces. The maximum local displacement along the sculpture’s axis was 3.97 cm on the lower half and 2.98 cm on the upper half. All original position, shading, colour and texture-coordinate bytes outside the two cut faces were retained, as was the embedded texture. In the placed scene both halves and all four loose chips kept their paving contacts; no sampled vertex penetrated the floor by more than 0.01 mm.

## Reading the comparison

The two versions have identical cameras and lights within each view. For the close-up only, the previous inspection camera was re-aimed from the robe to the waist at sculpture-local `(0.025, -0.065, 0.025)` and the vertical field of view narrowed from 30° to 20°; the eye and lights did not move. The wide view and the torchlit approach kept the preceding take’s framing.

The [capture measurements](measurements.json) match the saved inputs, ticks, camera and torch on all 72 frames. Distance travelled was 1.4083 m, with zero new input events. The encoded [replay](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203946%20-%20Gallery%20-%20Passing%20the%20Broken%20Waist%20by%20Torchlight%20-%201280x360.mp4) decodes to 72 H.264 frames at 24 fps, 1280 × 360, with no audio stream. The opening, middle and last decoded frames were inspected. The mounted trial group, before visibility culling, measured 29,919 / 30,000 triangles, 16 / 30 draw calls and 18,087,952 / 24,000,000 decoded base-level texture bytes. That leaves 81 triangles of headroom; these counts do not measure frame rate.

This was a local staged gallery bay, not the hosted game: the scorpion was already defeated and the light followed the player, with neither hands nor torch prop drawn. It was not a continuous escape from camp or a headset test. Next: try fine mineral variation in the existing stone surface without growing the mesh or changing the gilded rim. No installation, deployment, final render or audio work in this pass.

To verify the saved artifacts without rendering or writing another sculpture, run `node reports/escape/gallery-stone-status232/verify.cjs` from the repository root with Node.js and ffprobe available.

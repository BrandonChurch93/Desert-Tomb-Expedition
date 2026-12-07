# Status 229 — The fallen king’s robe and broken waist

Phase 3, 7 December 2026, 3:06 PM Mountain Time. This is a staged art comparison, not a change to the playable build. Keep the fallen column in place. The earlier carving is on the left of every comparison; the new carving is on the right.

## What changed in the sculpture

The earlier kilt was nearly smooth from across the aisle. The new carving has a broad diagonal fold, a crease that forks and fades, a flared hem, and a belt that follows the uneven waist. The two sides of the break have differently chipped rims. The continuous chest, grounded placement and reduced rubble are carried forward so they do not disguise the effect of this change.

Visual review (STATED): the fold casts a readable band of shade even across the aisle; in the close torch view it also exposes broad triangular patches along the ridge. The break has a more uneven silhouette, but its exposed stone still looks cut into flat planes. Keep the silhouette. Next, test smoother shading on the cloth alone against this version, leaving sharp fracture edges intact. Compare with the saved light and camera before deciding on installation.

## What the recording verifies

This comparison reuses the saved [Status 228 desktop inputs and timing](../gallery-torch-status228/measurements.json). No new key or mouse events were sent. Both versions use the same reduced rubble, rendered paving and stone placement. The staged gallery start has a lit torch, a defeated scorpion and no visible hand or torch prop.

| Check | Result (MEASURED) |
| --- | --- |
| Replay | 72/72 saved frames match input, tick, eye, yaw, pitch, field of view, projected target, torch position and intensity; 1.4083 m travelled |
| Sculpt export | 5,590 triangles; all four vertex attributes finite; all 720 adjacent robe-ring comparisons advance along the original axis; minimum 11.485 mm |
| Ground contact | Both halves and four chips touch the paving; no sampled vertex more than 10 micrometres below it |
| Earlier → revised escape-group cost | 29,511 → 29,707 triangles (limit 30,000); draws unchanged at 16/30; decoded base-level textures unchanged at 18,087,952/24,000,000 bytes |
| Delivered movie | One H.264 video stream, 1280 × 360, 24 fps, 72 decoded frames, 3.000 s, no audio stream. First, middle and last frames inspected |

These costs count the mounted escape group without culling, not the whole expedition. They do not measure frame rate, GPU memory in a headset or performance in live play. Neither an uninterrupted mask escape from camp nor physical headset play was tested. No sound, site deployment, installation or final render.

## Pictures and verification

- [3931 — Across the aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203931%20-%20Gallery%20-%20Robe%20Folds%20from%20across%20the%20Aisle%20-%201920x540.jpg)
- [3932 — Chipped waist and folded robe](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203932%20-%20Gallery%20-%20The%20Chipped%20Waist%20and%20Folded%20Robe%20-%201920x540.jpg)
- [3933 — Broken edge by torchlight](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203933%20-%20Gallery%20-%20The%20Broken%20Edge%20in%20the%20Players%20Torchlight%20-%201920x540.jpg)
- [3934 — Matched torchlit approach](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203934%20-%20Gallery%20-%20The%20Two%20Carvings%20on%20the%20Same%20Torchlit%20Approach%20-%201280x360.mp4)

The [exported sculpture](fractured-king.glb), [measurements](measurements.json), [model builder](make-fracture.cjs), [comparison scene](scene.js) and [recorder](capture.cjs) accompany the results. Run `node reports/escape/gallery-carving-status229/verify.cjs` from the repository with Node and ffprobe available to verify the export, saved replay and media without building the mesh or recording the scene again.

The existing 2:58 PM MT clock tick recorded 54.26 of 72 graphics hours used and 17.74 until review. No scene was scored or accepted in this pass.

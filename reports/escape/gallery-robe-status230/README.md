# Status 230 — The fallen king’s robe in moving torchlight

The revised carving changes how light travels along the lower robe, not its shape. From across the aisle, the two figures are hard to tell apart. The clearest difference is in the long fold just left of the broken waist: its highlight is less interrupted on the right, but the broad triangular faces beside the break remain. Keep the fallen column in the playable build.

## Where to look

Earlier carving (Status 229) on the left; revised carving on the right. The first two stills use matched inspection views. The third is the final torchlit view from the saved desktop approach.

| Comparison | What it shows |
| --- | --- |
| [3935 — Robe Highlights across the Aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203935%20-%20Gallery%20-%20Robe%20Highlights%20across%20the%20Aisle%20-%201920x540.jpg) | The same outline and placement from the opposite side of the aisle. The smoothing is difficult to see here. |
| [3936 — Carved Folds beside the Chipped Waist](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203936%20-%20Gallery%20-%20Carved%20Folds%20beside%20the%20Chipped%20Waist%20-%201920x540.jpg) | Follow the raised fold toward the belt. The long highlight is more continuous; the chipped face still has sharp planes. |
| [3937 — The Robe Ridge in Torchlight](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203937%20-%20Gallery%20-%20The%20Robe%20Ridge%20in%20Torchlight%20-%201920x540.jpg) | At the end of the approach, the player’s light shows a subtler seam on the cloth and no change to the waist break. |
| [3938 — Moving Torch over the Same Carved Folds](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203938%20-%20Gallery%20-%20Moving%20Torch%20over%20the%20Same%20Carved%20Folds%20-%201280x360.mp4) | Silent, 3 seconds. Both views approach and turn together. At the start the figures look nearly identical; near the middle and end the ridge is slightly smoother on the right. |

This is a local, staged comparison, not a recording of the hosted game. The gallery starts with the torch lit and the scorpion defeated; the light follows the player but neither a hand nor a torch prop is drawn. No new walk was recorded.

## What was measured

- Only the directions used to shade 1,500 cloth corners at 250 shared positions changed. The 3,750 pairs of corners at those positions previously disagreed by 4.548° RMS (16.301° maximum); the revised directions match exactly within each group. This removes a shading seam, not a geometric facet.
- The [surface audit](surface-audit.json) and [model writer](smooth-robe.cjs) check that every other byte is unchanged, including positions, colours, texture coordinates, hem, belt, broken waist and loose chips. The [trial model](fractured-king.glb) is 607,544 bytes and 5,590 triangles. Both halves and all four chips still touch the paving.
- The [comparison record](measurements.json) matches the [previously saved movement](../gallery-carving-status229/measurements.json): 1.4083 m, with the same camera, torch, timing and controls on all 72 frames. No new input events. Decoded export: H.264, 1280 × 360, 24 fps, 3.000 s, no audio stream. The three stills are 1920 × 540.
- With all rough escape pieces mounted for counting, both trial versions use 29,707 of 30,000 triangles, 16 of 30 draw calls, and 18,087,952 of 24,000,000 decoded texture bytes. This is not a frame-rate measurement or a headset test.
- Wake start and reference checks: 14 passed, none failed; 23 approved picture hashes matched. The one graphics-clock tick at 3:12 PM MT recorded 54.50 of 72 hours used, 17.50 until review. Measured Phase 3 build time (88.65 h) is a separate counter.

## Next graphics test

Change the shape of the broad cloth faces next to the belt rather than smoothing the whole figure again. Compare that change under the same torch movement, preserving the chipped edge and the six floor contacts. The uninterrupted escape with the mask from camp and a physical-headset run remain unverified. No installation, deployment, final render or audio purchase was made for this comparison.

The [verifier](verify.cjs) checks the model in memory, floor contacts, matched replay, mounted costs, original media hashes and the decoded video. With the project dependencies and FFprobe available, run `node reports/escape/gallery-robe-status230/verify.cjs` from the repository root; it does not start a walk or write a model.

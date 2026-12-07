# Mineral grain inside the broken king’s waist

Status 233 is a material trial, not an installed replacement. In each picture, Status 232 is on the left and the new grain is on the right. Start with **3948** in [the comparison media](./media/): the stone immediately under the dark rim is smooth on the left and mottled on the right. The wide view (3947) shows how subtle the change is at a distance; 3949 and the silent 3950 show it in the light of the player’s torch. The fallen column remains in the playable build.

## What changed

The new colour texture is mapped to the exposed faces of the two halves only. Of 17,406 unindexed vertex records, 630 map to the first stone patch and 582 to the second; the other 16,194 map to neutral white. The five original buffers (positions, normals, vertex colours, original texture coordinates and material palette) are byte-identical to [the previous model](../gallery-stone-status232/). No additional shape or draw call is required, and all six pieces keep their paving contacts.

| Rough gallery test group | Earlier | Grain trial | Limit |
| --- | ---: | ---: | ---: |
| Triangles | 29,919 | 29,919 | 30,000 |
| Draw calls | 16 | 16 | 30 |
| Decoded base-level texture bytes | 18,087,952 | 18,612,240 | 24,000,000 |

## Verification and limits

Run `node reports/escape/gallery-grain-status233/verify.cjs` from the project with its dependencies installed and FFmpeg/FFprobe available. It reads the saved [model and atlas audit](./grain-audit.json), checks texture coverage against the exported model, compares all 72 camera and torch states with the previous recording, verifies the media in place, and decodes the complete silent video. It does not start a walk or render a scene.

The [measurements](./measurements.json) cover one bay, a static figure and a saved 1.408 m approach over three seconds at 24 fps. The torch is lit, but its prop and the player’s hand are not drawn; the scorpion starts defeated. The counts are not a frame-rate benchmark, a physical-headset test or an uninterrupted escape from camp. The next comparison belongs at ordinary walking height in the full gallery before any replacement is considered.

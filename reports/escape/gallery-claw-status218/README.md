# Gallery of Kings: the claw beside the pry bar

Status 218 keeps a less reflective finish on the scorpion’s claws. The torch produces a smaller bright patch at first contact, but from the side the claw still looks more like bronze than shell. This is a desktop encounter in one staged bay, not a full expedition, a headset test or visual approval.

## The comparisons

The left half of every image uses the [previous shell finish](../gallery-chitin-status217/). On the right, only the finish on the eight claw sections differs. Both halves are drawn from the same simulation tick: the driver checks the camera, creature and its detailed joints, hand, bar and carried torch. No inspection light was used in these pairs.

| Work in progress | Moment | What to look for |
| --- | --- | --- |
| 3889 | First contact, tick 710 | The highlight shrinks. At full reach the fingers remain hard to distinguish against the dark shaft. |
| 3890 | Carry after the turn, tick 916 | Fingers show against the upright bar. The broad face of the near claw is still smooth and amber. |
| 3891 | Settled fall, tick 1,349 | The near legs stand out against the lit paving; the far legs and back still overlap in shadow. |
| 3892 | Turn and side swings, ticks 868–1,054 | During a 58-degree turn the carrying hand is visible. A near limb passes in front of it during the swings. The clip ends during the fall, not at rest. |

[Stills and silent clip](media/). Each still is 1,920 × 540. The H.264 clip is 1,280 × 360, 94 frames at 30 fps, 3.133 seconds. The 60 Hz simulation advances two ticks per video frame without interpolation or cuts. This shows normal simulation playback speed, not live rendering performance.

## Changes to the claw

The claws share the body’s color, normal and packed surface textures. They use lower color gain and specular intensity (0.46 instead of 0.78), less clearcoat (0.05 instead of 0.22) and a roughness range of 0.38–0.92. The rest of the creature, lighting, geometry, hand animation and hit logic did not change. The claw is nonmetallic and does not emit light.

| Still | Changed pixels | Pixels with red ≥245, earlier → revised | Mean display luminance, earlier → revised |
| --- | ---: | ---: | ---: |
| 3889 | 75,264 | 1,095 → 49 | 41.45 → 26.30 |
| 3890 | 46,951 | 219 → 0 | 39.63 → 25.34 |
| 3891 | 31,120 | 0 → 0 | 12.46 → 7.27 |

The measurements use only pixels whose RGB values differ between the two 960 × 540 views before JPEG encoding. Luminance is weighted display RGB on a 0–255 scale. A near-maximum red value is not necessarily white clipping, and fewer highlights do not prove the claw looks like natural shell. After the fall the changed pixels were already dark and became darker.

## Input and checks

The desktop driver picked up the pry bar, backed out of range and missed, then approached and swung. The first hit touched the carapace at tick 709. After a mouse turn, three side swings touched the right front leg at ticks 926, 972 and 1,017. The turn produced no tool action. The last hit led to the fall; no pose or hit was assigned by the driver. The player stepped back before the settled still.

The [input trace](input-trace.json) includes the contacts, movie samples and media checksums. All 94 frame pairs matched the recorded scene state, and no browser faults were captured. Three reach samples restored the original rig with zero measured change in bar position; that check does not establish finger visibility. The carried light was enabled for the comparison, not lit at camp. No left-hand grip, burial interaction or uninterrupted escape is proven here. Eight focused creature and loader tests passed.

The next visual comparison is the sand crest, bright paving and eighth king's face under a passing torch. The partly hidden grip and dark rear legs remain open.

To reproduce in a checkout with the game assets, dependencies, Chromium, FFmpeg and ffprobe, use a fresh output directory: `node reports/escape/gallery-claw-status218/capture.cjs out/work/claw-comparison-new`. The driver reuses the [desktop contact fixture](../gallery-contact-status216/).

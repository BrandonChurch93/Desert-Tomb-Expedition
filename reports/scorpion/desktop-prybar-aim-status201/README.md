# Desert Tomb Expedition - Status 201 - Aiming the Pry Bar

A 200-pixel downward mouse drag put the experimental pry bar on the scorpion’s left upper claw. All 51 sampled contact points during the forward stroke projected inside the player’s frame. Moving the starting position 10 cm sideways turned the same aim into a miss. This is a geometric result, not a recording: neither the revised pose nor the earlier experimental controls are installed in the playable build.

## The same aim, before and after

MEASURED. Both versions used the same desktop input handlers, detailed models, timing, camera and positions. The table counts damage events, not individual mesh intersections. A distance is the smallest gap between the surfaces during the forward stroke, sampled once per simulation tick.

| Camera and position | Earlier experimental swing | Revised wrist pose |
| --- | --- | --- |
| Level, near the scorpion | One hit. All 51 contact points were below the frame, 136–140% of the way down. | Miss by 33.91 cm. |
| Looking down, same position | Miss by 25.27 cm. | One hit. All 51 contact points were in frame, 44.75–47.62% across and 62.08–64.85% down. |
| Same downward aim, 10 cm sideways | Miss by 33.26 cm. | Miss by 4.62 cm. |

In the revised aimed trial the counter advanced once, at tick 329. The bar and claw intersected at 18 sampled points on that tick and 33 on tick 330. They still overlapped on ticks 331–333, after the damaging part of the stroke; those overlaps added no hits. The older level swing likewise added no further damage during its later overlap on ticks 331–332. There were no damaging or later contacts in the four miss trials.

## What changed and what stayed fixed

Only the right wrist’s position and orientation changed. Both rotate together by up to 0.5 radians about the player’s left-to-right eye axis during the swing. The change does not turn the camera, follow the target, enlarge the contact surface, lengthen the bar or change when damage counts.

The near station was at x = 0.561 m, z = −96.765 m; the sideways station was at x = 0.661 m. Eye height in world coordinates was −1.85 m. Yaw was 0.232 radians, vertical field of view 42.996° and aspect ratio 16:9. The aimed drag produced a pitch of −0.5 radians. The fixture placed the player at the stations; it did not walk there or inject a hit. It sent mouse and keyboard events to the live handlers without drawing any frames.

Across 117 matched tick pairs, the camera, scorpion body position, left wrist, grip-bone rotations and the bar’s attachment to the hand matched. The right wrist’s distance from the eye changed by less than a trillionth of a metre between versions; it was the direction, not the reach, that changed. An independent projection check recomputed all 212 intersection samples, including recovery, from their world positions. The 51 points in the aimed forward stroke describe two successive poses, not 51 independent hits.

## Input and recovery

MEASURED. At the near station E drew the bar from the belt and a clean click swung it. At the offset station the inputs were reversed: a clean click drew it and E swung it. Each before/after pair received identical input. Drawing began at tick 300; the deliberate swing began at 312. A drag and its trailing click produced no extra swing, nor did a repeated key event. A click at 336 was refused during recovery.

In every trial the right wrist was back at its drawn resting position and orientation by tick 348. The nearby disc took priority at 350. After reselecting the bar, Q dropped the bar at 363, leaving the torch in the other hand and the key on the belt. These are state and pose checks. They do not establish that a player can see the fingers grip, the moment of impact or the recovery.

## What this changes for the build

Keep the revised pose for the next ordinary first-person check; do not install it from this test alone. The deciding evidence is a player reaching the encounter, drawing and aiming the bar, seeing contact and recovery at normal speed, and missing when they aim beside the claw. Keep passage to burial open until the encounter works. Gallery lighting, oil, key and lid, the carried mask and the escape are separate findings.

The [last ordinary desktop walk](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/616a05bd128125a8e0d75119d0dd5c38c29bbaef/reports/escape/desktop-gallery-to-escape-e33bd2e/README.md) had three unsuccessful strike attempts and no escape. It is not a walk with the revised pose. [Status 200](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-controls-status200/README.md) separates the stock controls, which never drew the bar in the fixture, from the older experimental swing.

## Inspect the evidence without rerunning the game

The [old trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-aim-status201/old.json) and [revised trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-aim-status201/lift.json) contain the inputs, poses, tool locations and contact points. Run `node reports/scorpion/desktop-prybar-aim-status201/verify.mjs` from the repository root to check those saved records. The [verification results](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-aim-status201/verification.json), [trial driver](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-aim-status201/test-pose.mjs) and [wrist-only difference](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-aim-status201/right-wrist.patch) are filed with them.

No new still, video, installation, deployment or paid audio was made for this status. The [playable copy](https://www.perplexity.ai/computer/a/desert-tomb-expedition-EW0mGsaKTi2Y1teU7w8c4Q) is unchanged.

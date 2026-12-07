# Desert Tomb Expedition - Status 198 - When a Swing Counts

December 6, 2026 · Phase 3, Gallery of Kings · Fixed-position desktop trial, not installed

The first version scored a hit when the bar was already inside the scorpion’s left claw. In the revised trial, that overlap scored nothing. A separate swing that began clear, touched the upper-left claw and then came clear again scored exactly once. This is evidence about when the game awards damage, not about what a player can see or do on the walk.

## What changed

I tested two changes separately. First, I moved the hand’s finishing position farther across, down and forward; the bar does not steer toward the creature. Second, I changed what counts as a hit. During the forward swing, the bar and creature must touch now and have been separate on the immediately preceding simulation tick, with the same set of meshes present. Drawing the bar, winding up in contact, or remaining in contact cannot award damage. The swing cannot score twice.

The test moves the player from the draw position to a fixed swing position. In particular, the station originally called “far control” was not an out-of-reach control: the bar already intersected the claw on the first observation there. The run is retained because it reveals why testing for overlap only during the forward swing was insufficient.

## What the saved runs show

MEASURED · Three runs of the revised scoring rule covered five cases at three distinct positions. Each case records 13 draw observations and 40 swing observations. The same tick appears at the end of the draw and at the start of the swing, at different stations; they are not one continuous walk.

| Hand finish and starting position | Bar and creature | Damage before the rule change | Damage with the new rule |
|---|---|---|---|
| Original finish, near | Closest gap 26.05 cm; no touch | None | None |
| Original finish, already touching | Overlap from tick 312 through 335 | Tick 320, a false hit | None |
| Revised finish, near | Upper-left claw contact from tick 329 through 332 | Tick 329 only | Tick 329 only |
| Revised finish, already touching | Overlap from tick 312 through 337 | No valid earlier trace for this combination | None |
| Revised finish, 10 cm to the side | Closest gap 4.62 cm; no touch | None | None |

At the near position, the revised bar was 2.51 mm clear at tick 328. At tick 329 the triangles first intersected and the hit count went from zero to one. The count stayed at one through three more ticks of contact; by tick 333 there was a 5.23 mm gap. At the side position the closest approach came at tick 330. No draw caused an intersection or a hit in the five cases.

For the four cases with both a before and an after trace, the recorded poses, gaps and contacted parts matched at every draw and swing observation. The input sequence also matched. The one change in scoring was the removal of the false hit at tick 320. Ten short tests of the candidate’s own contact rule also passed, covering cases such as a skipped tick, a changed mesh set, a repeated tick and a swing starting in contact. [Comparison results](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/guard/case-results.json) · [Stored-trace checker](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/guard/cases.mjs)

## How to read the test

The test used the game’s desktop input handlers, hand and scorpion rigs, and the two detailed models. It measured their posed triangles in world coordinates after the camera and rigs were updated. The bar has 4,176 triangles; the 34 scorpion parts have 15,996 in total. A known 25 cm gap measured 25 cm, and a known intersection registered contact. The clock ran at 60 ticks per second with seed 1922 and 300 warm-up ticks.

Coordinates are world metres and camera angles are radians. The near position was x = 0.561, z = −96.765, yaw = 0.232, pitch = 0. The side case changed only x to 0.661. The already-touching position was x = 0, z = −95.22, yaw = 0, pitch = 0. The input log distinguishes deliberate draw and swing from look drags, held-key repeats and clicks during recovery. None of those extra inputs started another swing.

The inputs went through synthetic event targets at fixed positions. The test did not draw pixels, walk there from camp, measure screen occlusion or play through a defeat. Being attached to a hand in the scene does not prove that the grip, bar or contact point is visible from the player’s eye. The rule samples once per tick; it makes no claim about contacts wholly between ticks.

## Evidence and what remains open

[Failed original, both positions](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/as-written.json) · [Revised finish before the scoring change: near](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/r2-near.json) and [10 cm to the side](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/r2-offset.json). The original already-touching case is preserved in full, including its false damage event.

[Original finish with new rule](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/guard/original-guard.json) · [Revised finish with new rule: near and already touching](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/guard/near-guard.json) · [Revised finish with new rule: side miss](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/guard/offset-guard.json). The [candidate](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/guard/desktop-prybar-guard.ts), [measurement code](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/check.mjs) and [test-only integration](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-onset-status198/integration.mjs) accompany the traces; they are not part of the playable build.

The [previous reach report](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/72aa1a00eee2471372c317b7dfc7806f8c0b10f6/reports/scorpion/desktop-prybar-reach-status197/README.md) found no contact in 24 fixed-pose comparisons. The [last ordinary desktop walk](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/616a05bd128125a8e0d75119d0dd5c38c29bbaef/reports/escape/desktop-gallery-to-escape-e33bd2e/README.md) remains the evidence for play: three strikes missed; none of 16 gallery wall torches lit; the player passed the undefeated scorpion and took the mask through a locked lid from 3.05 m. No hands, carried mask or escape were visible on that walk. Near kings and painted pillars were visible in the standing gallery view, but the far bays stayed dark.

The next acceptance test is a continuous player-eye draw, swing and recovery, with the hit and a near miss checked against their damage events. Until the hands, bar and contact can be seen with ordinary controls, the encounter stays unverified and the burial passage stays unchanged. No new walk, render, installation or deployment accompanied this report.

The [quality clock](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/a96f02da3c1dcdab25de702f2de117653bd26cb4/kit/CLOCK.json) recorded 41.91 of 72 approved hours used, with 30.09 left at 10:05:24 PM MT. The additional 36 hours are included in 72; those remaining hours are not an ETA. The project score and lowest-scoring scene are unknown. Sound remains paused.

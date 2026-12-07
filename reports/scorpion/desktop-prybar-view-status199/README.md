# Desert Tomb Expedition - Status 199 - The Pry Bar at Player Eye Level

Status 198 established that the pry bar touched the scorpion’s upper-left claw in a fixed test. It did not establish that a player could make or see that strike. Two things separate the test from play: the normal desktop controls do not start its swing, and the saved contact point is below the screen when the player looks straight ahead.

## Where the contact would appear

MEASURED · At tick 329, the saved points on the bar and claw coincide at (0.2278655, −2.6686386, −97.903951) metres. The station is x = 0.561 m, z = −96.765 m, yaw = 0.232 radians, pitch = 0. The gallery floor is at −3.50 m; a standing eye 1.65 m above it is at −1.85 m. The point is about 0.82 m below the eye and 1.19 m forward along the view direction ([recorded contact](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/reports/scorpion/desktop-prybar-onset-status198/guard/near-guard.json); [world layout](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/world/layout.json)).

| Camera at the saved station, 16:9 | Vertical field of view | Contact position, measured down from top |
| --- | ---: | ---: |
| Fixed test camera | 60.00° | 109.83% — below the frame |
| Normal desktop camera, 70° horizontal | 43.00° | 137.70% — below the frame |

The bottom edge is 100%. These positions are calculated, not read from a picture: the test logged geometry but never drew a frame. Only the location of that one point is determined; whether any part of the hand, bar or creature was visible is UNKNOWN. A different pitch or position needs its own check ([camera conversion and placement](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/src/core/engine.ts); [desktop camera settings](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/config/showcase.json)).

The saved near case scored once, on tick 329. The same swing from 10 cm to the side missed by 4.62 cm and scored nothing. This preserves the hit and miss as geometric evidence without treating either as a player action ([Status 198 controls](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/reports/scorpion/desktop-prybar-onset-status198/README.md)).

## What the normal controls do

MEASURED · In ordinary desktop play, E or a deliberate click runs the normal interaction handler. When it finds no usable object it does not fall back to drawing or swinging the pry bar. The hands start hidden; ordinary play does not enable the camera-relative hand mount, and a held tool not mounted in a hand is hidden. Inventory possession is not evidence that the player sees a grip ([input and engine](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/src/core/engine.ts); [scene setup and tool visibility](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/src/scenes/blockout.ts); [ordinary interactions](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/src/walk/live-step.ts)).

The earlier test supplied the missing draw/swing action, applied poses each simulation tick and placed the tool relative to the camera. It supplied the detailed models before the trial, moved the player to a fixed swing position, and checked scene visibility flags, camera layers and mesh contact. None of those tests inspects pixels or exercises a late-loading asset in an ordinary walk ([test-only changes](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/reports/scorpion/desktop-prybar-onset-status198/integration.mjs); [test setup](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/c65cd86dfa74b4f3f0c01d4ea3df2e83796bf77e/reports/scorpion/desktop-prybar-onset-status198/check.mjs)).

## Next check and older pictures

Next, test whether the pry bar stays attached to the right hand when the detailed hand and tool finish loading, in either order. The player-facing check still needed is one continuous eye-level sequence: draw, visible contact, recovery and a deliberate miss. Keep normal object use and drag-to-look intact; do not close the burial passage to conceal a failed encounter.

The attached standing gallery view (3815) and scorpion emergence (3830) are earlier pictures. The Look Pick is the approved art target, not a game frame, and the silent Preview 03 is an older nine-area walkthrough. None shows a playable hit. In the [last ordinary desktop walk](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/616a05bd128125a8e0d75119d0dd5c38c29bbaef/reports/escape/desktop-gallery-to-escape-e33bd2e/README.md), none of 16 wall torches lit, three strike attempts failed, and the player passed the undefeated scorpion. The mask could be taken through the locked lid from 3.05 m; no hands, carried mask or escape appeared.

## Build record

Phase 3 remains in progress. At 11:32 PM MT on December 6, the clock recorded 41.91 of 72 quality hours used and 30.09 until review; Phase 3 build time was 76.06 hours. The start tick counted no idle time. The start check could not save its verdict; the separate approved-picture check passed all four checks. No new walk, render, installation, deployment or sound call was made for this report.

The adjacent `check.mjs` reads only the stored traces, world layout and camera settings. From the repository root, run `node reports/scorpion/desktop-prybar-view-status199/check.mjs` to print the values in `measurements.json` without starting the game.

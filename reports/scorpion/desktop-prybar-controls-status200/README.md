# Desert Tomb Expedition - Status 200 - Can the Player See the Hit?

The test version can draw the pry bar from the belt and register a real contact with the scorpion, but the only hit happened below the player's view. Looking down put the claw's earlier contact location on screen; it also moved the bar's path, so the bar missed. The playable build is unchanged.

## Three attempts from the gallery floor

The unchanged controls and the proposed controls received the same keyboard and mouse events at each station. With the unchanged controls, neither E nor a clean click drew the bar or started a swing in any trial. With the proposed controls, all three draws and deliberate swings worked.

| Camera and player position | Draw → strike | Result with proposed controls | What the camera contained |
|---|---|---|---|
| Looking level | E → click | One hit at tick 329, on the left upper claw | All 18 sampled contact points at the scoring tick lay below the frame, by 37.49–39.96% of its height. |
| Looking level, 10 cm to the side | Click → E | Miss; nearest gap 4.62 cm | No surfaces touched, so there was no contact point to show. |
| Original position, looking down 28.65° | E → click | Miss; nearest gap 25.27 cm | All 18 points from the earlier level hit would be in frame. None was an actual contact in this attempt. |

In the level trial the surfaces overlapped for four ticks (329–332) but the score increased only once. Of the 96 sampled intersection midpoints across those four ticks, none was in frame. At tick 329 the right-hand origin projected 42.55% of a frame height below the bottom in all three trials; it had been inside the frame before each swing. That measurement locates the origin, not every part of the hand.

## Controls that held up

- **Draw and recovery:** The detailed bar attached to the right-hand mount. A click during recovery did not start a second swing; by tick 350 the hand and bar had both returned to their own pre-swing positions in each trial.
- **Looking versus using:** Dragging changed the view without triggering a use or swing on release. An operating-system key repeat did not start another action.
- **Pickup and drop:** Clicking a nearby disc picked it up rather than swinging. With the proposed controls, Q dropped the reselected bar and left the torch in the other hand. With the unchanged controls, the bar stayed on the belt and Q dropped the torch.
- **Model loading:** In a separate stationary check the hand and bar loaded in both possible orders. The grip mount, tool root and grip anchor stayed in place, and all 17 checked bone rotations matched the requested grip once the detailed hand arrived. This verifies attachment, not how the fingers look.

## What this proves, and what to change

These were fixed-position tests through the expedition's desktop input handlers, camera, hand rig and detailed models. The test placed the player at each station; it did not inject held items, swings, points of contact or scores. A separate calculation measured the distance between the posed surfaces and projected their intersections through that trial's own camera. Its controls measured a known 25 cm gap and correctly put intersecting test objects in frame.

No ordinary walk, image, or video was captured. Textures and unrelated room art were not evaluated, and projection alone cannot establish that a point is lit or unobstructed. These results do not demonstrate a visible grip, a defeated scorpion or a playable escape.

Next change: adjust the hand and bar's swing path relative to where the player looks. Keep the existing surface-contact rule: do not enlarge the hit area to make the test pass. Before installing anything, show that a deliberately aimed swing makes contact inside its own view and a nearby miss remains a miss. Keep the burial passage open.

## Evidence

The saved [unchanged trials](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-controls-status200/stock.json), [proposed-control trials](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-controls-status200/candidate.json), [model-loading checks](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-controls-status200/load-order.json) and [verified measurements](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-controls-status200/verification.json) are alongside the report. From the repository root, `node reports/scorpion/desktop-prybar-controls-status200/verify.mjs` checks these records without rerunning a walk or rendering a frame. The [last ordinary desktop walk](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/616a05bd128125a8e0d75119d0dd5c38c29bbaef/reports/escape/desktop-gallery-to-escape-e33bd2e/README.md) remains the evidence for what a player actually saw.

# Desert Tomb Expedition - Status 197 - Pry Bar Reach in the Gallery

The pry bar did not touch the scorpion in any of 24 measured placements. At the position where the [earlier input trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/2be55f071b64f81565c220aeb949e5a701dbdfe9/reports/scorpion/desktop-prybar-status196/README.md) counted four hits, putting the bar in the right hand still left a gap. The smallest gap was 6.7 cm to a leg in the creature’s reset pose; during emergence, hiss and strike, the smallest sampled gap was 47.2 cm to its right claw. This is a measurement of the models, not a new playthrough or a picture of a hit.

## What changes when the bar is drawn

MEASURED: After the torch, bar and key were picked up, the key occupied the main hand and the bar was stowed. For this test the bar was then put back in the main hand through the game’s inventory function: the key returned to the belt and the torch stayed in the other hand. This test did not simulate a click.

In the ordinary unmounted desktop setup, the inventory correctly said “main hand,” but the bar was still in the world-tool group. The [scene’s visibility rule](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/2be55f071b64f81565c220aeb949e5a701dbdfe9/src/scenes/blockout.ts) hid it there; the hands were hidden too. In a separate control, the [engine’s hand-mount and pose methods](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/2be55f071b64f81565c220aeb949e5a701dbdfe9/src/core/engine.ts) attached it to the right hand and enabled both visibility flags. A flag is not an observation of pixels on screen.

## Closest distance, not damage radius

The two stations were 2.11 m and 3.58 m horizontally from the creature’s centre. Each cell below is the shortest distance in centimetres from any triangle on the bar to any triangle on the mapped creature parts. A zero would mean contact; none was zero. “Strike” is the scorpion’s pose, not a swing by the player.

| Creature pose (tick) | 2.11 m, unmounted | 2.11 m, right hand | 3.58 m, unmounted | 3.58 m, right hand |
|---|---:|---:|---:|---:|
| Reset (0) | 35.2 | 6.7 | 177.7 | 152.4 |
| Emerging (120) | 78.9 | 77.4 | 95.5 | 88.8 |
| Emerging (240) | 65.3 | 62.2 | 166.5 | 144.0 |
| Hissing (270) | 52.5 | 48.0 | 95.1 | 87.5 |
| Hissing (300) | 51.6 | 47.2 | 89.4 | 84.0 |
| Striking (327) | 57.1 | 52.3 | 164.5 | 155.3 |

At the closest non-reset sample (hiss, tick 300, near station, mounted bar), the chisel-end vertex was 48.0 cm from the right upper claw; the hook-end vertex was 78.5 cm away. The bar was 117.4 cm from the carapace. None of those distances is the 2.11 m player-to-centre distance used by the earlier trial.

## How to read the test

- The floor and camera came from the [world layout](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/2be55f071b64f81565c220aeb949e5a701dbdfe9/world/layout.json) and [game configuration](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/2be55f071b64f81565c220aeb949e5a701dbdfe9/config/showcase.json): gallery floor −3.50 m, eyes 1.65 m above it, level pitch, seed 1922 and 60 simulation ticks per second. The body stayed at (0, −2.9, −98.8). The player did not move.
- The [measurement code](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-reach-status197/probe.mjs) used the game’s hand and tool placement methods, the pry-bar model (4,176 triangles) and 34 moving scorpion parts (15,996 triangles). The 14 recorded input files matched the repository revision tested.
- A known 25.0 cm gap measured 25.0 cm with no intersection. Crossing the same two test shapes gave zero distance and a positive intersection. For all 24 cases, the saved closest points agreed with their distances within 0.05 mm.
- The [full measurements](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/scorpion/desktop-prybar-reach-status197/results.json) retain the nearest points, named body parts, end-vertex probes, pose ticks, mounting state and visibility flags. No new walk, render, installation or deployment was performed.

## What still needs to work

UNKNOWN: whether a player can see the bar being drawn, swung into the moving creature and recovered on an ordinary desktop press. The [previous trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/2be55f071b64f81565c220aeb949e5a701dbdfe9/reports/scorpion/desktop-prybar-status196/README.md) demonstrated inventory and damage events; the [last ordinary desktop walk](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/616a05bd128125a8e0d75119d0dd5c38c29bbaef/reports/escape/desktop-gallery-to-escape-e33bd2e/README.md) recorded three missed attempts and passage past the undefeated scorpion. Six static poses are not a sweep of the bar’s path and cannot rule out contact between samples.

The next useful test is one visible draw and one complete swing, with the moving bar and the hit counter checked on the same ticks. A near miss should leave the counter alone. There is no basis here for enlarging the damage radius or adding a barrier at the burial door.

## Build record

Phase 3, the gallery look sample, remains in progress. At 9:43:28 PM MT on December 6 the one saved clock tick added 45.3 minutes: 41.91 graphics hours used, 0.00 left in the 36-hour review interval and 5.91 beyond it; Phase 3 build time was 76.06 hours. No extension was entered.

The wake’s start check could not write its first output because the disk was full, so there is no start-check pass to report. The separate picture check passed all four lines. The three gallery stills, Look Pick and silent Preview 03 attached for this status predate the measurement; none shows the test. Audio remains paused.

# Status 207: the mask passes the eighth plinth

With the same steering, the simulated player carried the recovered mask 23.68 m instead of 12.37 m. Before the correction, contact with the plinth and fallen king stopped the player. After it, the player passed both, crossed the next gallery checkpoint and stopped at the second sand pile. Neither run completed the escape.

## Matched route

| | [Original contact](./outside-before.json) | [Aligned contact](./outside-aligned.json) |
| --- | ---: | ---: |
| Distance walked after recovering the mask | 12.373118 m | 23.679841 m |
| Outward movement ticks recognized | 588 of 588 | 1,096 of 1,096 |
| Gallery entrance checkpoint | tick 1078 | tick 1078 |
| Next gallery checkpoint | not reached | tick 1622 |
| Where movement stopped | tick 1360, beside right plinth 8 and the fallen king | tick 1871, at sand pile 2 |
| Mask / setbacks | main hand / 0 | main hand / 0 |

[The steering script](./outside.ts) starts with a staged burial entrance and inventory. From there it uses movement, aiming, interaction and drop inputs at 60 Hz: light the oil, unlock the sarcophagus, slide the lid and lift the mask. Escape starts once, at tick 713. The script drops and recovers the mask at tick 771; it does not force a defeat, change rooms by hand or disable obstacles. The player is 40 cm wide, and the scorpion remains undefeated and solid. This is not a browser playthrough from camp.

## Why the route changed

The old collision box ran along the mirror image of the drawn obstacle in the floor plane. Its endpoints were each 1.45 m from the corresponding ends of the drawn axis. With the correction, contact is registered at the drawn ends rather than their mirrors; the forward input that used to hit empty space no longer does. The change is confined to the static fallen king. The canyon banks retain their existing behavior. See the [scene and collision measurements](./orientation-comparison.json) and [measurement script](./orientation.ts).

The checkpoint change is separate and present in both runs. Outward movement across a gallery checkpoint now records the named escape stage while keeping the physical room. The scripted-route behavior is unchanged. The saved logs show [64 passing walk tests](./regressions-walk.txt) and [three passing fallen-king contact tests](./regressions-contact.txt).

## Inspection views and next check

- [WIP 3854 — Fallen King at the Eighth Plinth](./stills/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203854%20-%20Gallery%20-%20Fallen%20King%20at%20the%20Eighth%20Plinth%20-%201280x720.png): the obstacle looks like a broken column, not a fallen figure.
- [WIP 3855 — Sand Pile in the Return Aisle](./stills/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203855%20-%20Gallery%20-%20Sand%20Pile%20in%20the%20Return%20Aisle%20-%201280x720.png): a pointed, striped cone, rather than a mound that has settled on the floor.

Both are unmarked 1280×720 inspection views of project models and materials with staged cameras and lights, not gameplay frames. Sand growth is fixed at 0.35 for the inspection; the picture does not depict the state at tick 1871. The [capture driver](./capture.cjs) and [inspection scene](./capture-scene.js) document the setup.

Next, test steering around the sand pile with the mask still held, then verify the route with ordinary desktop controls. The fallen figure and sand pile need art work; the separate bronze trial for the eighth standing king still needs a player-controlled torchlight comparison. No deployment or visual acceptance in this pass.

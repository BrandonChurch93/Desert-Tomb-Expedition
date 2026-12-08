# Fallen King and Hall Torch — Status 244 Measurements

The fallen column stays in the playable gallery. The palm-up king now has a closed wrist area and a hand close to the floor, but the model reaches farther toward the aisle beside the hip. The Hall torch trial also stays outside the playable build: it tests what causes ignition, not what the player sees afterward.

## Fallen king: the hand and the route

The [approved escape picture](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/753884fc87d9d6863f721d810681b8d368031ec1/references/approved/Desert%20Tomb%20Expedition%20-%20SR3%2012%20Escape%20Inside%20B%20-%202720x1530.png) calls for an arm resting beside the body, palm turned up and fingers loosely curled. The comparison below is against the repaired raised-fist model, not the turned fist pictured in Status 243 and not the installed column. The lead’s recomputed output matched the [pinned geometry results](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/215c40aa79b6c3a8072b47d0615027ca1432d7da/reports/escape/gallery-open-hand-candidate/geometry-check.json) byte for byte.

| What was measured | Result | What it tells us |
|---|---:|---|
| Highest point of the aisle-side arm above the model floor | 67.4 cm before → 26.9 cm after | The arm is lower by about 40.5 cm. |
| Lowest point of palm and fingers | 2 mm above the floor for each | Neither sinks through the floor in this pose. Neither sits exactly on it. |
| Wrist-to-palm area | 18 triangles; all 36 incident edges correctly shared | No open edge, mismatched face direction or edge shared by more than two faces in this area. These are not 36 edges around the wrist. |
| Crossing face pairs within the aisle-side arm | 67 before → 0 after | The forearm and hand also have no detected crossings with the rest of the model. The upper arm still crosses the flank in 32 face pairs. |
| Farthest sampled point toward the aisle beside the hip | 34.17 cm before → 49.28 cm after | **15.11 cm farther toward the aisle** in this part of the model, despite unchanged overall bounds. This is not a measurement of lost walking room. |

The [model and method](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/215c40aa79b6c3a8072b47d0615027ca1432d7da/reports/escape/gallery-open-hand-candidate/README.md) keep the rest of the figure unchanged: only positions and normals on the aisle-side arm differ. The reach measurement uses model corners within a 25 cm band along the body (local x from −0.50 m up to, but not including, −0.25 m). It does not include the room, the player or collision movement.

**Next check:** Compare the palm, loose fingers and shoulder against the reference from the aisle and from the corner at player height. Check the narrowest passage against the actual player collision shape before replacing the column. There is no new in-game image of this pose.

## Hall of Pillars: when the oil lights

| Isolated input trial | What the saved tests show |
|---|---|
| Desktop | Aimed use within reach lights the oil. Looking away, reaching too far or dragging does not. |
| Simulated tracked hand or controller | The held, lit torch can ignite the oil when its burning tip reaches the surface, without pressing a trigger. The wrist, shaft or empty opposite hand alone does not ignite it. |
| Original and patched input tests | 10 passed and 6 failed before the trial patch; all 16 passed afterward. A separate set of 62 existing tests also passed. These are saved test runs, not a physical-headset session. |

The [trial report](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/8418d088a4798d1e8b5ac19518248db4ea9c9252/reports/status-243-hall-oil-contact-trial/report.md) and [input trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/8418d088a4798d1e8b5ac19518248db4ea9c9252/reports/status-243-hall-oil-contact-trial/trace.json) establish these input cases. They do not demonstrate a continuous hand movement, an animated desktop dip or a physical-headset interaction.

The simulation tracks six seconds of spread, but the [Hall renderer](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/753884fc87d9d6863f721d810681b8d368031ec1/src/world/pillars/index.ts) switches both flames and all trough lights together. A flame visibly advancing from the contact point is still outstanding. No installation, render or deployment was made for this report.

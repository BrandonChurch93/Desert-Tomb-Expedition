# Desktop burial mask: what the trial proves

The candidate makes the mask a handheld object when the player lifts it from the open sarcophagus. The automated chamber walk checks the interaction sequence and where the model is attached. There is no burial screenshot or recording for this trial; it is not installed or deployed.

## Reproducing the tested source

- Base commit: `34f2805865899ceeb62ba966ebf72e6fbb6bc48e`.
- Earlier [Status 203 lid and pickup evidence](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/main/reports/burial/mask-lid-status203): candidate tree `2924690eab4edb4c3583921d9a9497100faf7b3a`.
- [Cumulative patch](./burial-carry.patch), SHA-256: `382b3bb26db96a6d75d428914cfd022e5cb30ffeefc13b06e53154e29905116e`. It includes the earlier lid gate. Apply it once to the base, not on top of the Status 203 patch.
- A clean Git index seeded with the base reproduced tree `39cd9ddebcccb194a728281f8db7e2f82f9056b1`. All eight changed file blobs matched the tested source. This verifies preservation, not visual quality.

## Test and its limits

MEASURED: [43 tests passed across five suites](./tests.txt). The chamber test seeds the player at the threshold with a lit torch, a key and a pry bar. After that setup it uses the movement code with the layout colliders and simulated E/Q interactions, not further repositioning.

The player walks over seven metres, lights the oil, unlocks the sarcophagus, frees both hands and starts the lid sliding. An early pickup is refused. With the lid fully open, lifting the mask starts escape once. The test then checks a turn, a drop and recovery with no second escape event.

The scene-graph checks place the held mask on the hand and within the camera projection. On the turn it moves in the world but stays in the same place relative to the camera. On drop it returns to the recorded world position. These checks do not measure what a person can actually see through the hand, cloth, lid or room lighting.

Not verified: visible carry in the rendered desktop view, the continuous route from camp, defeating the scorpion, reaching the exit during escape or headset interaction. The next useful evidence is a player-view recording that shows the pickup, turn, drop and recovery. Do not infer a visual pass or close the gallery passage from these tests.

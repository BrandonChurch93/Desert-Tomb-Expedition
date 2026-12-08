# Fallen king: the view and the space to pass

Keep the fallen column in the playable gallery. The palm-up king leaves room on the saved detour, but its lowered arm does not yet look like the arm of the figure in the [approved escape picture](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/753884fc87d9d6863f721d810681b8d368031ec1/references/approved/Desert%20Tomb%20Expedition%20-%20SR3%2012%20Escape%20Inside%20B%20-%202720x1530.png). The two fixed views and the geometry test answer different questions; neither is a played escape.

## What the pictures show

From the aisle, the lowered arm leaves the chest band visible. The arm is too thin beside the opposite arm, its shoulder disappears into the flank, and the thumb and fingers read as a single hook. At the turn, the player's torch hand hides the palm. The measured 0.3515 versus 0.7632 square metres compares arm surface areas (46%); it does not measure circumference or dictate a scale factor. Next: use the opposite arm's proportions, expose a shoulder and separate the fingers from the thumb without losing the open chest. See the [stationary capture and comparisons](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/6c531e61869dd0c28399ff47a926222dd6b13c9d).

## What the measurements show

The production player has a 0.20 m horizontal radius. The test uses the game's height filter, from 0.15 to 1.65 m above the gallery floor. It probes the saved 8.4 m detour at intervals of at most 5 mm: 0 contacts at 1,681 positions. On the 4.6 m straight control, there are 0 contacts before escape; during escape the king's box overlaps 307 of 921 positions. These are sample positions, not 307 separate impacts.

Continuous distances along the saved line, after subtracting the player's radius, give 10.00 cm to the scorpion's collision box, 25.63 cm to the king's box and 31.76 cm to its visible sculpture. These minima occur at different places. The earlier turned fist also measures 31.76 cm from the body edge at its closest point. The scorpion, not the new palm, limits the measured route. This says nothing about whether a player can find the turn in torchlight or complete it in a headset.

## Reproduce without playing or rendering

Use the [game source revision](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/735f40338a9c99cea81f75afc6545f7b38cd1514) with its locked development dependencies. Copy this report directory alongside that checkout. Obtain the raw [palm-up model](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/215c40aa/reports/escape/gallery-open-hand-candidate/open-hand.glb) and [earlier fist](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/6dcff4c2/reports/escape/gallery-fist-cant-candidate/fist-cant.glb). From the repository root, set `REPORT` to the absolute path of this report directory and `PALM` and `FIST` to the two model paths:

```sh
tmp=$(mktemp -d)
./node_modules/.bin/esbuild src/scenes/colliders.ts --bundle --platform=node --format=cjs --outfile="$tmp/colliders.cjs"
node "$REPORT/measure-passage.mjs" "$tmp/colliders.cjs" config/showcase.json "$REPORT/scene-input.json" "$PALM" "$FIST" > "$tmp/result.json"
diff -u "$REPORT/measurements.json" "$tmp/result.json"
```

The five route points reproduce `around.points` from Git blob `db6d54e977334ae42abaf559c59c51dc0002743f`. The placement matrix is from the [prior fixed-view record](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/8d0e0702/reports/escape/gallery-fist-repair-status242/measurements.json) and matches both [current frame matrices](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/6c531e61/reports/escape/gallery-open-hand-status245/measurements.json) exactly. The [capture code](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/6c531e61/reports/escape/gallery-open-hand-status245/scene.js) places the raw mesh geometry at the obstacle's centre and yaw, with no imported parent transform. The verifier applies that same matrix and checks the raw model hashes. It uses the layout collider solver and mirrors the escape-only activation in `src/scenes/blockout.ts`; it measures sculpture triangles separately from the box the game actually collides with.

# Fallen king or column: what a walker sees

The fallen king reads as a broken statue from the side. From the aisle, the raised end of the installed column signals “go around” more clearly. Keep the column as the playable stand-in for now. Neither the artwork nor the escape route is signed off.

## What the pictures show

| Walking-height view | Installed column | Fallen king trial |
| --- | --- | --- |
| Aisle approach | WIP 3951: the shaft cuts across the foreground. Its raised square end stands out against the pale paving. | WIP 3952: the feet, legs and head give the figure a human outline. The torso is dark and low; it leaves more of the floor behind it visible. |
| Beside the turn | WIP 3953: the near end is prominent. A continuous strip of lit paving is visible on the right, past that end. | WIP 3954: light shows through the gap at the waist, and two chips stand out against the floor. The face and chest are hard to distinguish, but the paving past the head remains visible on the right. |

These are static sightlines, not an estimate of walkable width. The earlier [route measurement](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/be0a221d388fc62ef787ace64423a2875f91ae92) sampled contact. Neither test establishes that a player who starts at camp, takes the mask and escapes will spot and follow this turn in motion.

## What was held constant

The floor is at −3.50 m. The two eyes are at (0.30, −1.85, −104.10) and (−1.60, −1.85, −102.30), both 1.65 m above that floor. They look at (0.25, −2.99, −100.45) and (0.09, −2.94, −100.25), respectively. The 960 × 540 frames use a 70° vertical field of view, exposure 1.12 and the project's filmic curve. Within each pair, the runner asserted equality of the view and projection matrices, obstacle transform, fire values, floor and exposure before saving the second frame.

The same four ordinary wall fires (indices 6, 7, 14 and 15) were held at tick 180 with seed 1922. The architecture used the original four channels of `pack_3.png`. There was no carried torch or inspection light. The scene retains the gallery floor, walls, nearby pillars, plinths, four surrounding statues and the staging scorpion at (−2.3, −2.9, −103.4). The nearest standing figures are King 4 on the left and King 3 on the right.

Both props use the fallen-king anchor (0.677, −3.15, −101.137) and yaw −155.5°. The column uses its installed lay-down transform: rotate −90° about Z, then translate (−1.55, 0.08, 0). The [trial model](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/main/reports/escape/gallery-grain-status233) already lies flat. Evaluating the position vertices with these transforms puts the highest point of the column **1.04 m** above the floor, versus **0.64 m** for the king. Those heights describe the visible meshes, not the collision boundary.

## Limits and next step

This is a reduced end-bay capture, not a frame from the full playable escape. The obstacle materials and the packed architectural light map were kept. Forty-seven other gallery texture or lighting maps were reduced to at most 256 pixels on their longest edge. Dynamic reflections, shadow maps, distant figures, player gear and moving escape effects were omitted. The contrast is useful for comparing these two silhouettes; it is not evidence of final material quality or of visibility through moving dust and sand.

Next, check the approach and turn from an uninterrupted player-controlled run from camp with the mask. For the art, use the same fires to test a change confined to the king's chest and broken stone, rather than brightening the whole gallery. Do not replace the playable obstacle or change its collision based on these pictures alone.

## Reproducing the comparison

The four unmarked originals are in `media/`. `measurements.json` records each frame's camera, lights, placement, original file size, the gallery maps reduced, and the hashes of both prop files and the packed architectural lighting. No browser, shader or asset error was recorded in the completed run.

On a matching project checkout with the production assets, Node dependencies, libvips and a WebGL-capable Chromium, set `DTE_ROOT` to the checkout and `CHROME` to its Chromium executable. Use a short writable temporary path with a fresh cache when source assets change; keep browser configuration, cache and runtime files under it. A split checkout may provide a second public-assets root in `RIG_PUBLIC`. To produce a new comparison, not overwrite the saved originals:

```sh
export TMPDIR="$(mktemp -d)"
export XDG_CONFIG_HOME="$TMPDIR/config" XDG_CACHE_HOME="$TMPDIR/cache" XDG_RUNTIME_DIR="$TMPDIR/runtime"
mkdir -p -m 700 "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME" "$XDG_RUNTIME_DIR"
node reports/escape/gallery-walklight-status235/capture.cjs "$TMPDIR/new-comparison"
```

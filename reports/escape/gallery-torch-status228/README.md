# Status 228 — The fallen king in the player’s torchlight

The repaired gallery test starts on visible paving. The desktop player walks **1.41 metres** toward the fallen king and tilts the view down. Both panels use the same input, pose, projection, simulation tick and torch intensity. On the left is the Status 226 carving; on the right is the Status 227 revision. Neither is installed. The playable escape still uses the fallen column stand-in.

## What the pictures show

| Picture | How to read it |
| --- | --- |
| 3926 · Across the aisle | Under inspection lights, the earlier carving has bright strips across the chest and strong, straight bands on the robe. The revised chest has a continuous outline; from this distance its folds nearly disappear. |
| 3927 · Chest and broken waist | On the right, a narrow dark collar follows the chest instead of the earlier patchwork. The exposed waist shows angled planes, but the outside edge looks too much like an even cut. |
| 3928 · Chipped rubble | Original on the left, earlier reduction in the middle, protected corner on the right. The middle version has a small dark triangular spur at the left edge that the revision does not show. The stone still has broad, straight bands. |
| 3929 · Player’s torchlight | The last player pose at larger resolution. In the revised half, warm light crosses the robe more smoothly and the arms read against the chest. The face remains angular. |
| 3930 · Desktop approach | Silent side-by-side video, 1280 × 360, 24 fps, 72 decoded frames, 3.00 seconds. Decoded samples 0, 36 and 71 were opened: a full figure across the aisle, then a closer downward view and a held look at the waist and chest. |

## What was measured

- Five rays covering the starting footprint hit the placed floor geometry; the centre hit the gallery paving at (0.30, −3.50, −104.10) m. The 1.50 m forward clearance check is separate from the 1.4083 m actually walked. Eye height was 1.65 m.
- The test records the desktop forward key and a mouse drag. The trace stays in the gallery, with the fallen obstacle enabled, one camera-relative carried-torch light, and no setbacks. Inspection lights and the studio environment were off for the walk.
- The installed, earlier and revised escape groups measured 42,731 / 27,897 / 29,511 triangles, respectively. All three use 16 draw calls. Decoded base textures measured 89,653,248 / 18,087,952 / 18,087,952 bytes. The revision stays under the escape group’s 30,000-triangle, 30-draw, 24 MB limits. Those are not whole-world costs or measured play speed.
- Both main pieces and all four loose chips touch the paving within 1 mm. That placement test is separate from visual judgments about the weight or material of the sculpture.

## Limits and next pass

This is staging in code, using the game’s desktop controls, movement, collision and torch light in a gallery test scene. The player starts here with the torch already lit and the scorpion already defeated. There is no visible hand or torch prop in this test. It does not show the player lighting the torch, defeating the scorpion, picking up the mask, escaping from camp without interruption, or playing in a physical headset.

Keep the revised chest. Deepen and vary the robe folds where they turn into the light, and interrupt the even break with a few larger chips. Compare with the same camera and light before replacing the column. No installation, deployment, new sound or final film this round.

See [the matched pictures and clip](./media/), [recorded inputs and measurements](./measurements.json), [the comparison scene](./scene.js), and [the capture checks](./capture.cjs). The opening stills are checkpointed independently of the walk; the recorder refuses to overwrite a finished take.

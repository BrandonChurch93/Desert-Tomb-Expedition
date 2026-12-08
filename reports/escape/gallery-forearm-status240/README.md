# The fallen king's under forearm, swung (Status 240)

A trial only. The outline changes at the aisle: a second form now stands above the raised arm. It does not read as a
wrist, and at the turn the swung hand reads as a block, not as a carved hand. Nothing is installed; the playable
expedition keeps the fallen column as the stand-in. Nothing here is finished.

Labels: MEASURED = read from this run or from the files; STATED = read, not run; UNKNOWN = not checked.
Times are Mountain Time, Monday Dec 7, 2026.

## What the pictures show

The Status 239 shape is on the left and this trial on the right. Panels are as drawn, side by side, unmarked.

| Picture | Bytes | sha256 |
| --- | --- | --- |
| [Aisle, compact (two 480x230 cut-outs at native size)](media/Desert%20Tomb%20Expedition%20-%20Status%20240%20-%20Gallery%20-%20Swung%20Forearm%20from%20the%20Aisle%20-%20Compact%20-%20960x230.jpg) | 47,567 | `c3294efd480449f6da1bd34a2d67a7b208fddb6cf94bc69290d2086e6ad85623` |
| [Turn, compact](media/Desert%20Tomb%20Expedition%20-%20Status%20240%20-%20Gallery%20-%20Swung%20Forearm%20at%20the%20Turn%20-%20Compact%20-%20960x230.jpg) | 45,843 | `d3389245b202e4823616515165b58abded729277214c8c0aca077c4da4cff9b0` |
| [Aisle, as captured, 1920x540](media/Desert%20Tomb%20Expedition%20-%20Status%20240%20-%20Gallery%20-%20Swung%20Forearm%20from%20the%20Aisle%20-%201920x540.jpg) | 311,013 | `38925bba7bdecded61f6df1987ec10a563649fa91dcf922bf04cc73c54bcf108` |
| [Turn, as captured, 1920x540](media/Desert%20Tomb%20Expedition%20-%20Status%20240%20-%20Gallery%20-%20Swung%20Forearm%20at%20the%20Turn%20-%201920x540.jpg) | 289,634 | `3729113dbb55d026cee3ea03beb80badfc7e7c229ba9728ea6bc770160e2fbfc` |

The compact pictures are cut from the captured ones with `vips` (aisle: x 240, y 190 of each panel; turn: x 130, y 210;
480x230 each, not scaled, JPEG quality 82), so they are JPEG of JPEG. They carry no work-in-progress number; none was given.

My own look at native size (one viewer, no reviewer):

- Aisle. The under hand and wrist now stand as a separate upright lump above the raised arm, left of the raised hand, on
  the outline against the lit floor. Two things can be told apart up there where there was one. It reads as a blunt
  knob. The wrist, as a narrowing between forearm and hand, cannot be traced, and the forearm below it still blends into
  the chest and the upper arm. So: the player can pick out that something second is there, not that it is a wrist.
- Turn. The swung hand is a tall flat-faced block behind the raised hand, and the forearm leading to it is a broad flat
  slab. It reads less like a carved crossed-arm statue than the left panel does: the arms no longer cross at mid forearm,
  the under hand lies on the far upper arm, and the block looks like a fin.
- Not enough to install. The column stays.

## Measured outline ([outline.json](outline.json), by [outline.mjs](outline.mjs), model alone, no picture drawn)

| Under wrist and hand | Status 239 | Status 240 |
| --- | --- | --- |
| Aisle: visible pixels | 107 | 282 |
| Aisle: pixels on the outline | 24 | 41 |
| Aisle: bounds (x, y) | 495..517, 266..290 | 462..482, 261..282 |
| Turn: visible pixels | 966 | 895 |
| Turn: pixels on the outline | 59 | 89 |

At the aisle the under upper arm, elbow and forearm have 0 pixels on the outline in both models: they lie wholly inside
the body's outline. The aisle camera looks down about 21 degrees from about 3.5 m, and 1 cm is about 1 pixel there.

In the captured pictures (MEASURED, before JPEG encoding, [measurements.json](measurements.json)): 1,268 pixels changed at
the aisle (1,014 by 8 levels or more) and 2,952 at the turn (2,674 by 8 or more), all inside the projected bounds of the
under arm (two-pixel tolerance). These counts locate a change; they do not measure how it reads.

## Extent against the layout solid (reported apart from how it looks; not a walk proof)

The layout solid of the fallen king is 3.5 x 0.7 x 1.0 m (`world/layout.json`), so half sizes 1.75, 0.35, 0.50 in the
model's own frame. MEASURED in [shape-check.json](shape-check.json):

- The under arm reaches 0.6 cm past the solid on its near side (z 0.506) before and after: no overhang is added. The swung
  hand reaches z -0.364 on the far side, inside the solid. Its top is at y 0.328, under the 0.35 m height.
- The whole model already reaches past the solid, the same in both models: 15.8 cm on the near side (z 0.658), 3.3 cm on
  the far side, 1.3 cm at one end. That is from corners this trial does not touch.
- The elbow was not moved sideways. By the same projection, an elbow 15 cm further out would stand 15 cm past the solid
  and put 32 pixels of the upper arm on the outline at the aisle; it was not drawn. A gap that shows floor between arm and
  flank would need the arm about 1 m off the flank at this camera angle (STATED from the angle, not drawn).
- No collider was edited, no collision or walk was run.

## What changed and what stayed fixed

- Start: [the Status 239 trial model](../gallery-wrist-status239/wrist-trial.glb), 957,436 bytes, sha256 `a46f0ed4f4cfe381239d8270447bad1c2003ddef9e4b3ffd1060497d15822c2a`.
- Trial: [forearm-trial.glb](forearm-trial.glb), 957,436 bytes, sha256 `b87b5dd8f534b02857330786b860fdcf9f631251ec4fa2ee829b1e619a02fcab`, made by [shape.cjs](shape.cjs).
- The wrist and hand of the under arm turn by 28 degrees about a vertical line through its elbow, toward the far upper arm,
  and rise by up to 3 cm. MEASURED: only positions and normals of corners 10437 to 11279 changed (635 moved, 235 fixed,
  all 235 upper-arm and elbow corners fixed); 11,282 bytes differ; every other byte is the same; 5,802 triangles; the
  model's bounds are unchanged. The largest move is 37.9 cm. The few long forearm triangles stretch (Jacobian up to 2.97).
- Seen from above, the under arm now lies on top of the over arm in 111 of 136 sampled places where both lie (3 of 62
  before): its hand rests on the over arm's upper arm. The two shells run into each other, as they did before.
- The capture: [capture.cjs](capture.cjs) and [scene.js](scene.js), from the Status 239 driver and scene. Eye, target,
  camera matrix, projection, the king's placement, the four wall fires, exposure, floor and every held value differ from
  the Status 239 record by 0; engine text and asset hashes are equal; no capture fault. Finish, torch, lights, camera and
  the explorer's outfit were not touched.
- Captures: one run, 20:36:26 to 20:36:34, four frames drawn (two views, two shapes), two pictures written. No second run.
  Software drawing, headless. Nothing was installed for it.

## What could not be verified

- How it reads to anyone else: UNKNOWN. The verdict above is one viewer's.
- Collision, a played escape, distant statues, cast shadows, reflections, the moving escape effects: not in this scene.
- A headset: nothing here is a number from a headset. No sound, no deploy, no paid call.

## If a next pass is wanted

Inside the solid the only outline the aisle sees of the arms is the top one, and 1.4 cm of height are left there under the 0.35 m limit. The under
forearm cannot reach the outline from the aisle without leaving the solid. What is left is to give the swung hand the form
of a hand (its hand end is 165 triangles) or to change what the statue holds; both are new sculpting, outside this trial.

## How to run it again

```
node reports/escape/gallery-forearm-status240/shape.cjs /tmp/forearm-check
DTE_ROOT=<checkout of main at 27e5bda3 with node_modules> node reports/escape/gallery-forearm-status240/outline.mjs
DTE_ROOT=<the same> node reports/escape/gallery-forearm-status240/capture.cjs /tmp/forearm-check
```

The last two refuse to write over their own records.

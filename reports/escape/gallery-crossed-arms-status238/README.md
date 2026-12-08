# The fallen king’s crossed arms

The upper forearm is easier to trace at the gallery turn, but from the aisle the two arms still blend into the gold chest. The revised pose stays a trial. The playable expedition still uses the fallen column as the stand-in; neither its artwork nor its collision changed.

## What the pictures show

The earlier pose is on the left and the revised pose on the right throughout. Compare the forearm that crosses the chest, not the flame in the foreground.

| View | Finding |
| --- | --- |
| [3960 — Crossed Arms from the Aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203960%20-%20Gallery%20-%20Crossed%20Arms%20from%20the%20Aisle%20-%201920x540.jpg) | At the first sight of the figure, the two forearms still read as one shape against the chest. |
| [3961 — Crossed Arms at the Turn](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203961%20-%20Gallery%20-%20Crossed%20Arms%20at%20the%20Turn%20-%201920x540.jpg) | The raised forearm makes a clearer diagonal. The explorer’s torch still hides part of the broken waist. |
| [3962 — Forearms in Torchlight — Turn Detail](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203962%20-%20Gallery%20-%20Forearms%20in%20Torchlight%20-%20Turn%20Detail%20-%20832x272.jpg) | The same turn frames, cropped identically and enlarged 2× before JPEG encoding. This is not a third viewpoint. |

## What changed and what stayed fixed

The [sculpting script](shape.cjs) brings the two existing arms toward their opposite shoulders and lifts them unequally at the crossing. The [model check](shape-check.json) records maximum lifts of 12.25 cm for the overlying arm and 5.23 cm for the underlying one. Each arm has 290 triangles; the [trial model](crossed-arms.glb) still has 5,802 in total. Geometry outside the two arms, as well as material and texture bytes, matches the [earlier model](../gallery-firelit-relief-status236/firelit-king.glb).

The [capture driver](capture.cjs) and [scene](scene.js) used two stationary, player-height cameras and the explorer’s production hand and tool mounts. Eye height was 1.65 m, vertical field of view 70°, seed 1922, simulation tick 180 and exposure 1.12. All four wall fires and the carried torch matched within each before/after pair. The carried light measured 15.18 cd; the backup was invisible with zero intensity.

The [capture record](measurements.json) contains four rendered frames and no reported capture faults. Before JPEG encoding, 2,262 pixels changed at the aisle and 3,856 at the turn, within the projected arm bounds (two-pixel tolerance). These counts locate a change; they do not measure artistic quality. The test omits distant statues, cast shadows, reflections and moving escape effects. It is not a played escape or a new collision test.

## Separate desktop route check

Checkpoint reported from the locally rendered game on main `d395ed7b`, with the normal launch address, ordinary keyboard and mouse controls and no inventory grants, forced transitions or player placement. This was not a headset session, an emulator or a stand-alone input simulation. The runner read the game state without editing it.

| Dec 7, Mountain Time | What the runner recorded |
| --- | --- |
| 6:51:13–15 PM | Three interact presses at the crate: torch, sun disc, then pry bar. The torch was in the other hand; the pry bar went into the main hand and the disc was stowed. |
| 6:51:39 PM | Interact at the camp lamp; the carried torch changed to lit. |
| 6:52:23 PM | Canyon gap reached at tick 2886, x 4.812, z 28.928, with zero setbacks. |
| 6:53:41 PM | At the tomb door, an interact press at tick 4179 registered the seal brushed and sun disc fitted and turned. The slab began to lower. |
| By tick 4665 | The slab was fully down. The explorer walked through the threshold; whether the closed slab prevents entry was not tested. |
| 6:55:05 PM | At the marked ramp brazier, tick 5312, with a lit torch in the other hand, pressing interact produced neither ignition nor a message. |
| 6:55:12 PM | At the marked pressure stone, tick 5405, with the pry bar in the main hand, pressing interact produced neither a press nor a dart event. The explorer passed on its left without a setback. |

These checkpoints are transcribed from the runner’s messages about `out/work/headset/route/desktop-route-attempt.log`. The separate log excerpt did not transfer to the lead; no independent replay or route screenshot is claimed. The reported area changed from 1 to 2 to 3 while the state label stayed at `camp_arrival` and the visited count stayed at 1. This suggests checking how ordinary desktop interactions are dispatched as the player changes areas; it does not establish a cause. The mask pickup and return to camp remain unverified. The staged gallery pictures are not evidence of those events.

## Next graphics pass

Keep the column installed. Change the outline of the lower forearm and wrist where they overlap the chest from the aisle, rather than brightening the whole figure. Compare at the original aisle scale first; a close-up alone is not enough to install the trial.

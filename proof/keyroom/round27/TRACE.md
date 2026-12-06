# Key Room round 27: why the ordinary escape shows no carried light and no hands at the return doorway

Source only. Nothing was built and no picture was drawn (free disk 483 MB, under the 600 MB reserve).
Source read at `agent/keyroom-integ-r27-carry` (R26 work plus main `a1b436a3`). Line numbers are of that source.
Words used: MEASURED = run in node from the project's own code; READ = read in the source, not run.

## Answer in short

1. In the ordinary escape the walker does not carry the torch. The route sets it in the standing iron holder beside
   the sarcophagus and never takes it up again. At the return doorway the lit torch stands 34.4 m behind, three times
   its light's range. No carried light is what the walk's own state says. (MEASURED)
2. The "torch in inventory" of rounds 25 and 26 was not the walk's inventory. It was the pin that the `escape.walk`
   take's `frame()` writes over the inventory. With that pin the torch is drawn nowhere. (READ and MEASURED)
3. Apart from the escape: the desktop live path (keys and mouse) never mounts hands or a held tool and never turns the
   carried light on, for any carry. The ordinary carry control going in loses them the same way. (READ; MEASURED at
   scene level)
4. Room culling is not a cause. (READ and MEASURED)

## 1. Inventory: the walk's own simulation (MEASURED, seed 1922, `inventory-real-walk.txt`)

`WalkSimulation` run through `buildFullRouteScript({ includeTreasury: false, escapeRun: true })`, the same script the
take is recorded from (`recordEscapeWalkTake`, src/walk/simulation.ts 1588).

| moment | tick | walker z | torch | where the torch is | mask | pry bar |
| --- | --- | --- | --- | --- | --- | --- |
| torch taken from the crate | 679 | 54.95 | other_hand, unlit | in hand | | |
| torch lit | 1348 | 52.95 | other_hand, lit | in hand | | |
| door seal holder, and back | 4388 to 5532 | 1.10 | door_seal_holder, then other_hand | | | |
| control: key room going in | 12946 | -65.022 | other_hand, lit | in hand | sarcophagus | main_hand |
| sarcophagus | 17954 | -110.25 | rides_at, lit, holder_sarcophagus | [-1.85, -1.8, -110.25] | | rides_at |
| escape starts | 18358 | -111.125 | rides_at, lit, holder_sarcophagus | [-1.85, -1.8, -110.25] | main_hand | rides_at |
| key return (R26's stand) | 19258 | -75.895 | rides_at, lit, holder_sarcophagus | [-1.85, -1.8, -110.25] | main_hand | rides_at |
| key return, close | 19335 | -72.558 | the same | the same | main_hand | rides_at |

- Ticks of the escape with the torch in a hand: 0.
- The route's lines: src/walk/simulation.ts 1019 `place_torch_holder` `holder_sarcophagus`, 1020 `holster_tool`
  `prybar`, 1024 `lift_mask`. No later line takes the torch up. `src/walk/STATE-TABLE.md` 286: "Torch set in standing
  iron holder; pry bar on belt loop"; 316: "Mask in main hand".
- Eye to torch at the key return: 34.4 m. The torch's range (`config/look.json` through
  `CARRIED_TORCH_DISTANCE`): 11.5 m.

## 2. The return-state receipt of round 26, and the take's pin

Round 26's receipt (`probe.log` on `agent/keyroom-look-proofs-r26`) reads, before the take's frame: torch
`camp_crate` (a fresh page); after `frame(450)`: torch `other_hand lit`, mask `main_hand`, pry bar `rides_at`, key
`sarcophagus`. That is `Engine.frame()` (src/core/engine.ts 2125 to 2132):

```
// Pin post-mask-lifted tool inventory so frame(index) is 100% independent of prior frames
inv.torch.location = 'other_hand';
inv.torch.lit = true;
inv.mask.location = 'main_hand';
inv.prybar.location = 'rides_at';
inv.disc.location = 'door_slab_embedded';
inv.key.location = 'sarcophagus';
```

The snapshots the take is made from (`EscapeTakeSnapshot`) hold the walker and the mechanisms, not the tools; the pin
stands in for them. Against the walk: torch `rides_at` in `holder_sarcophagus`, key `rides_at`.

What the pin does at scene level (MEASURED, `scene-sync.txt`): `BlockoutScene.syncTools` (src/scenes/blockout.ts 1214)
draws a tool only at `camp_crate`, `ground`, `door_seal_holder`, `door_slab_embedded`, or the torch in a holder; a
tool in a hand is drawn only if a hand mount is already its parent. So with the pin the torch mesh is hidden, and its
flame light, a child of the torch, is under a hidden parent. The torch is neither in the holder nor in a hand.

## 3. Live render dispatch, from `src/main.ts` (READ)

```
main.ts 273  engine.stepBlockoutLive(input, ticks)
               engine.ts 496  stepBlockoutLive: 498 stepLiveTicks(...); clock.advance; syncBlockoutVisuals()
               engine.ts 480  syncBlockoutVisuals: blockout.syncFromMechanisms(...); 487 blockout.syncTools(tools)
main.ts 281  engine.drawLive(false)
               engine.ts 2513 drawLive -> 1862 drawBlockoutFrame(read)
               engine.ts 1872 placeBlockoutCamera() (1816) -> 1837 syncCarriedTorchAndHands() (1199)
```

`syncCarriedTorchAndHands` (1199) lights the hands' flame light only when `carriedTorchActive && mountedToolsInHands`,
the stand-in light only when `carriedTorchActive` and the stand-in light has been made, and shows the hands only when
`mountedToolsInHands`. Where those are set true:

- `carriedTorchActive = true`: 1291 `setHandsMounted`, 1600 / 1623 / 1655 `setPhase3View`, 1775 `setCorridorsView`.
- `mountToolsInHands`: 1292 `setHandsMounted`, 1624 `setPhase3View('hands.test')`.
- `ensureCarriedTorchLight` (1107, makes the stand-in light): 1586 `setPhase3View`, 1774 `setCorridorsView`, 2199 the
  still `mechanisms.keyroom`.

All of them are still views or the hands test call. `reset()` (421) sets the flag false. Nothing in `stepBlockoutLive`,
`interactBlockout`, `drawLive` or `frame()` reads the inventory for it.

Two other paths do mount what the state says is held, each frame, from the inventory:
- the headset session, engine.ts 730 to 767 ("each carries what the state says it holds");
- the performer clip, `applyPerformerFrame`, engine.ts 1427 to 1465.

The desktop live path has no such lines. So in desktop live play, with the torch lit in the other hand (the control,
tick 12946): torch mesh hidden, hands hidden, flame light under a hidden parent, stand-in light never made. MEASURED at
scene level in node for the control and for both key return states; the engine's own part is READ (the engine needs a
browser).

Also READ: the live loop never calls `blockout.step(tick, dt)`; only `frame()` does (2134).

## 4. Room culling (READ and MEASURED)

`applyRoomVisibility` (src/scene/roomCulling.ts 250) switches the nine room groups only; "Lights are never switched"
(src/scenes/blockout.ts 750). The tools group (`hands-tools`) and the hands group (`explorer-hands`) are children of the
scene root (blockout.ts 321, 322), not of a room. At the return eye [-0.068, -1.85, -75.895] the rooms drawn are ramp,
pillars, bridge, keyroom, gallery, burial; the tools group and hands group flags do not change.

## Control against key return (MEASURED, scene level, the live path's own sync)

| | control, going in (tick 12946) | key return, the walk's inventory (tick 19258) | key return, the take's pin |
| --- | --- | --- | --- |
| torch in the inventory | other_hand, lit | rides_at, lit, holder_sarcophagus | other_hand, lit |
| torch mesh drawn | no | yes, at the holder, 34.4 m from the eye | no |
| torch's flame light drawn | no | yes, at the holder, out of reach (range 11.5 m) | no |
| hands drawn | no | no | no |
| mask mesh drawn | no (in the sarcophagus) | no (held, not mounted) | no |

## The regression supplied

`src/world/keyroom/returnCarry.test.ts`, node only, 4 tests:
1. the walk itself (control and key return, and 0 escape ticks with the torch in a hand);
2. the live sync at scene level, control and key return alike, and the take's pin;
3. room culling at the return doorway;
4. `it.fails`: the take's pin against the walk's inventory at the key return. It fails today for the stated reason
   (`'other_hand'` against `'rides_at'`), so `it.fails` passes; when the pin is corrected it turns red and the `.fails`
   is taken off.

## Corrections proposed, not built (the engine and the walk are not this unit's to change)

A. The take's pin (engine.ts 2125 to 2132): pin what the walk has, torch `rides_at` with `torchHolderId`
   `holder_sarcophagus` and its position, key `rides_at`; or let the snapshots carry the tools. Then the take and live
   play agree: the torch burns in the burial chamber and nothing is carried. This changes the escape's frames near the
   burial chamber (a lit torch in the holder). It does not change the return doorway.
B. Desktop live carry: after `syncBlockoutVisuals()` in `stepBlockoutLive`, mount what the inventory says is held, as
   the headset session does at 730 to 767, with the hands at the fixed pose of `mountToolsInHands`, and set
   `carriedTorchActive` from "torch lit and in a hand". This changes live play on the way in, not the escape.
C. Not a code fault, a question for the walk's owner: whether the walker takes the torch back before the run.

## Withdrawn from round 26's final

"The main-hand item hangs with no hand": withdrawn. By code a held mask is not drawn (MEASURED at scene level).

What the object in that picture was (round 26's own unmarked hands picture, frame 13, live as played; object about
130 pixels wide, centre near pixel 1143, 163, right of the +x post): one of the escape unit's falling rubble blocks,
`escape_falling_rubble_blocks` (src/world/escape/index.ts 244). MEASURED by projection from the scene, nothing drawn
(`object-rubble.txt`): with the mechanisms of tick 19310 (the picture's tick), block 16 (x -1.52, z -72.39, 3.86 m
from the eye, scale 0.49) and block 22 (x -2.33, z -70.79, 5.64 m, scale 0.48) fall through that part of the picture
at unit times of ticks 19286 to 19296: at 19289, block 16 at pixel 1097, 97 and block 22 at pixel 1124, 133. Which of
the two, and the unit time the picture had: UNKNOWN (the live loop does not advance unit time; round 26's harness
did, by an amount not recorded for this picture). Not confirmed by a new picture (none drawn this round). In the one
other hands picture opened (frame 76) nothing stands at that place. It is the escape
unit's part, not a held item and not this unit's geometry.

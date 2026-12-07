# Gallery of Kings: where the pry bar makes contact

In one staged gallery bay, the explorer picked up the pry bar, missed from a distance, then defeated the scorpion and walked past it. The fourth registered contact triggered the fall. This tests ordinary desktop controls in the bay, not the whole expedition, the headset or the final appearance.

## The recorded run

The fixture started the explorer in the gallery with the bar on the paving. After setup it sent real keyboard and mouse events into the game’s desktop handlers. It ran the movement and articulated encounter at 60 simulation ticks per second with seed 1922, using the detailed hand, bar and scorpion models. The gallery used fixed inspection lights, not the carried torch.

| Action | Measured result |
| --- | --- |
| Pick up and look | E moved the bar to the right hand. Dragging the mouse changed the view without starting a swing or adding a hit. |
| Back away and click | At 5.91 m horizontally from the scorpion’s centre, the swing registered no contact. This is one measured miss, not a general reach threshold. |
| Return and approach | From the pickup position, the explorer stepped right and forward. At the close position (0.5583, −3.5, −96.7678), 4 of 12 swings made contact: attempts 1, 4, 8 and 12. |
| Contact and fall | The bar touched the upper part of the left claw (`scorpion_claw_upper_mesh_L`) on ticks 710, 848, 1032 and 1216. No swing scored twice. The first hit triggered a flinch and the fourth triggered the fall. |
| Drop and pass | Q dropped the bar. The explorer walked past the fallen scorpion to z = −100.85355 with the bar still on the ground and no further hits. No browser errors were recorded. |

Before pickup and after the drop, the lowest visible vertex of the bar met the rendered stone at y = −3.5 m: 0 mm clearance on floor instance 0, face 1. This checks the bar against the stone beneath it, not against the inventory position. Comparing the approach with the settled fall, the front left leg, a tail segment and the upper left claw all moved relative to the shell, not just with the whole body.

## What changed and what still looks wrong

A click starts a timed swing when no ordinary interaction takes priority. A hit requires new contact between the visible bar and creature triangles on the forward part of the swing; the input itself does not increment the hit count. Normal desktop play now advances the creature’s articulated pose each tick. On the ground, the bar lies along the paving rather than pointing up.

The sleeve reaches the frame edge on approach but ends visibly in midair at first contact. The claw and small front sections look disconnected, and the fallen body still sits high on its legs. Those are the next visual fixes. This run does not establish ordinary gallery torchlight, other approach angles, a return from the burial chamber, an uninterrupted escape with the mask, or a visual score.

## Pictures and evidence

- [3877 — Approaching with the Pry Bar](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203877%20-%20Gallery%20-%20Approaching%20with%20the%20Pry%20Bar%20-%20960x540.jpg) — tick 694.
- [3878 — First Contact](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203878%20-%20Gallery%20-%20First%20Contact%20-%20960x540.jpg) — tick 710.
- [3879 — After the Scorpion Falls](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203879%20-%20Gallery%20-%20After%20the%20Scorpion%20Falls%20-%20960x540.jpg) — tick 1385.
- [3880 — Pry Bar on the Stone](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203880%20-%20Gallery%20-%20Pry%20Bar%20on%20the%20Stone%20-%20960x540.jpg) — tick 1401.

The [input trace](input-trace.json) records the actions, contacts, floor intersections and pose matrices. The [capture driver](capture.cjs) and [gallery test scene](gallery.js) identify the production methods and assets used; they also document the staged start and lighting. An earlier attempt made contact from a position assumed to be outside reach; it did not record which part was touched. The table reports only the later completed run.

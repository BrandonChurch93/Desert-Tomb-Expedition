# Gallery of Kings: sleeve reach, claw joints and the settled fall

At the same camera position and point in the swing as [Status 215](../gallery-contact-status215/), the sleeve now reaches the bottom of the picture instead of ending in midair. The front claws meet the head and the shell settles onto the stone. The encounter still needs a lighting and material pass: in the torch-only approach, the bright orange reflections and dark head obscure the grip and the front of the creature.

## What the pictures show

- [3881 — Approach by Torchlight](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203881%20-%20Gallery%20-%20Approach%20by%20Torchlight%20-%20960x540.jpg) — tick 694, carried-torch light alone.
- [3882 — Pry Bar at Full Reach](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203882%20-%20Gallery%20-%20Pry%20Bar%20at%20Full%20Reach%20-%20960x540.jpg) — tick 710, fixed inspection lights.
- [3883 — Scorpion Resting on the Stone](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203883%20-%20Gallery%20-%20Scorpion%20Resting%20on%20the%20Stone%20-%20960x540.jpg) — tick 1385, fixed inspection lights.
- [3884 — Dropped Pry Bar after the Encounter](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203884%20-%20Gallery%20-%20Dropped%20Pry%20Bar%20after%20the%20Encounter%20-%20960x540.jpg) — tick 1401, fixed inspection lights.

The approach uses the production camera-relative torch light by itself. It is not a lighting match to the previous approach, and does not show a torch pickup. The other three use fixed inspection lights. The swing and settled-fall comparisons reuse the previous eye position, yaw (0.2325 rad), pitch (−0.5 rad), simulation tick and camera-relative bar position. The swing is 16/60 s old in both pictures; contact now begins one tick earlier. The settles are compared at the same world tick after both falls have finished, not at the same elapsed time after the hit.

## What was measured

| Check | Result |
| --- | --- |
| Sleeve at player height | Checked the loaded, skinned right sleeve at 0.12 s, first contact (0.25 s), 0.30 s and 0.60 s. Of 65 rear-edge vertices, 0/65 project on screen at all four poses. Previously 65/65 were visible at contact and at 0.30 s. |
| Wrist, grip and tool | 2,177 vertices were weighted to the right forearm. All 1,657 vertices in the fixed cuff region matched their original skinned positions at each pose; the measured bar transform did not change. The same grip and tool were used. The original geometry, hand pose, tool parent and visibility were restored after drawing. The desktop path is excluded in film and XR; no physical headset or film was tested. |
| Claws and floor | On each of the sculpt and fallback models, the rendered surfaces met at all 160 sampled claw joints. Across 240 fall ticks per model, worst floor penetration was 0.00101 mm for the sculpt and 0.00140 mm for the fallback. The settled shell was within 0.001 mm of the floor on both. This is a geometry check, not a visual score. |
| Desktop controls | E picked up the grounded bar; a drag changed the view without swinging. A deliberate click from 5.91 m away missed. Four of eight near swings touched the carapace: attempts 1, 4, 5 and 8 (ticks 709, 847, 895 and 1031). No click directly added a hit. |
| Fall, drop and passage | The fourth contact triggered the fall. Q dropped the bar, whose lowest visible vertex met the rendered paving (0 mm gap). The explorer walked past to z = −100.85355 m with the creature still defeated and the bar on the ground. The run recorded no browser errors. |
| Torch control | With time, pose and camera held at tick 694, switching from no light to the carried torch changed 439,382 of 518,400 pixels (84.76%). Mean RGB channel value rose from 1.79 to 30.02 out of 255. This confirms the lamp lights the scene, not that the exposure is right. |

The [input trace](input-trace.json) contains the reach measurements, near-swing outcomes, lighting control, camera positions and paving intersections. The [capture driver](capture.cjs) and [staged bay](gallery.js) use the production desktop methods with the gallery assets. Twenty focused tests passed across the creature rig, sculpt loader, fall, sleeve and desktop controls.

## Still open

Keep the close shell highlights from hiding the head, claws and tool; check a second player approach with the torch moving. The close-up does not establish the gallery sand, eighth king lighting, fallen-statue cost or the full route. The next route checks are both grips, oil, key, lid, picking the mask back up from dry stone, slab and blade timing, and one uninterrupted escape from camp carrying the mask. No unit was scored and no deployment or audio work was performed.

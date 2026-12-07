# Gallery pry bar: pickup, turn and drop

The desktop live view draws the existing pry bar on the right hand while the inventory marks it as held. The four unmarked stills and the input trace show a pickup, a turn and a drop in one selected gallery bay. They do not show a swing, a hit, a defeat or a full expedition.

| Input | Game response | What the images show |
| --- | --- | --- |
| Before input | On the ground | WIP 3873: a short dark upright shape on the paving; the full bar is difficult to recognize. |
| E | Picked up prybar | WIP 3874: right hand, cloth sleeve and hooked tool appear in front of the player. |
| Mouse drag, 140 × 64 pixels | View turns 20.05° horizontally and tips down 9.17°; no extra use event | WIP 3875: the scorpion moves across the view while the bar remains at the same point on screen. |
| Separate click | Nothing within reach | No hit increment. The player was 3.67 m from the creature’s recorded position in the floor plane. No image of contact or animated strike. |
| Q | Dropped prybar | WIP 3876: the hand is gone and the small upright silhouette returns to the floor. |

## Method and limits

The browser used the game's desktop control bindings, simulation, live camera and draw methods, the real right-hand and tool assets, and the scorpion geometry. The scene used selected gallery assets and fixed inspection lighting rather than a carried torch. This was not the full application: the player did not walk from camp and no hosted copy was updated.

The held tool stayed at the same camera-relative position during the turn. The ordinary and deliberately failing draw both restored the prior grip and transforms; nine exclusion cases left the rig untouched. There were no recorded page, console or asset-response faults. The seven sand-geometry checks passed separately; they do not test the encounter.

## Next check

Approach within reach with ordinary input and record the deliberate action, registered contact and defeat. Inspect the hand and sleeve during the strike, the resting tool's orientation against the paving, and the scorpion segments that appear detached in these stills. The frames do not establish the cause.

The [input trace](input-trace.json) records the actual actions, state at each capture, draw exclusions and image checksums. The [four originals](media/) are in chronological order. The [browser driver](capture.cjs) and [staged scene](gallery.js) document what was exercised.

# Key Room round 26 proofs (pictures and logs only, no source)

Starting state, all pictures: shipped live page `?mode=live&stats=1`, rough tier (the live default), 1360x765, served from source by the project's own dev server. The page's own engine is reached by wrapping its live draw call from the test harness (no source change). The engine's own `escape.walk` take is set at snapshot index 900 (tick 19258, x -0.068, z -75.895, yaw -3.130), inventory as the engine pins it (torch lit in the other hand, mask in the main hand, prybar riding). No camp-to-burial run. Then the clock is released and real key (W, S) and mouse-drag events drive the walker. Pictures are taken from the canvas inside the live draw call. Nothing is drawn on any picture.

- `pairs/`: every 6th live frame, half scale, left = the same instant redrawn with the posts' flag off (original), right = the live frame (material).
- `clip-live-live-1360x764.mp4`: all 200 live frames (material), 15 a second. The live loop ran about 8 s a frame here, 4 ticks a frame, so this is the walk at about its own pace, not a native-speed recording.
- `clip-pairs-...mp4`: the pairs in order.
- `measured-live.txt`, `live.log`, `live-result.json`: the main run. `live-result.json` was rebuilt from the log marks after the run was stopped at "looked left" (the run never wrote its own).
- `unnudged/`: the first run, stopped and kept. The posts' material was absent at frames 0 and 6 (pairs byte-identical) and present from frame 12. The main run therefore runs the unit's update 31 times with the clock held before the first frame.
- `hands/`: one stand at z -75.895. Live as played; the canned hands mount; its light alone (meshes hidden by the harness; the flame sprite stays); its meshes alone (light zeroed by the harness); after unmount; the same with the posts' flag off. In `hands.log` the label "leg 1: W held" is a misnomer: no key is pressed in that run.
- `harness/`: the scripts that made all of the above.

Unflattering and kept: at rough tier the posts are crude faceted blocks; in live play the main-hand item is drawn with no hand under it.

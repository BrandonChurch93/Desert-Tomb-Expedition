Gallery light, round 35A, heartbeat 2 (in work). Row stays stand-in.

Determinism, MEASURED on pure main 48221df3: same build, isolated processes, a temporary uncommitted switch in my mirror code. Assertions untouched.

Two subsystems change; both are stale gallery render targets.

1. Room mirror. It is captured once, at the first frame drawn, and kept. 720 then 177: captured at 720 only; 177 reads it (4146c0d0). With the mirror retaken when the tick changes, 177 after 720 gives ff56c671, as alone. Mirror off: 177 alone and after 720 are equal too (2d699c4f). The large change: tens of thousands of pixels, up to 33/255.

2. Kings' light sum. 177, 360, 360 with no new capture: the two 360s differ in 119 pixels, at most 2/255, on one king's headband and collar. Each king sums its light layers from one mesh's before-render hook; meshes drawn earlier read last frame's sum. With the sums flushed before every draw the two 360s are equal (ea762d07). The hook is in kings/loader.ts, not mine.

Left over, cause UNKNOWN: with the mirror retaken, 360 after 177 differs from 360 alone in 26 pixels by 1/255.

Material normal: not tested. Particles, frame sampling: no run points to them.

still-fresh on pure main, own page each: gallery.look alone, after clay, after camp.test, after king5.close all equal (846fbf9b). Whole chain drawing.

Part three, MEASURED: the regular escape.s12 view lights 0 of 16 gallery fires.

No paid call. No blocked-turn notice. Nothing published.

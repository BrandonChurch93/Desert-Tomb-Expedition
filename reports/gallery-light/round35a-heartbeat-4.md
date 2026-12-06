Gallery light, round 35A, heartbeat 4 (in work). Row stays stand-in.

The remaining one-level difference is named. MEASURED on my mirror branch fe69b141 with a temporary uncommitted probe, escape.walk, rough, 640x360, one process per line; assertions untouched.

- Rays from the mirror along the 7 differing texels: the one object on all seven is escape_debris_sparks, the escape unit's instanced sparks.
- The escape unit's three instanced meshes (falling ceiling chunks, rubble blocks, debris sparks) keep the bounding sphere of the first frame drawn. Logged: the sparks' centre after 177 stays -1.196, -0.130, -43.059 at frame 360; its own is -0.778, -0.225, -43.003. Drawn 360, 177, 720, the sphere of 360 is kept throughout.
- With every instanced sphere recomputed before each draw, 360 after 177 gives 29e98a18, the same as alone. Without it, 4a5d57e3.

STATED from three.js: the sphere is computed once, on first use, and feeds culling and the draw order of see-through things. Which of the two acts here: not separated.

My guess that 177 after 360 would also change was wrong: 360, 177, 720 gave ff56c671 and e9a58ba5, as alone.

Where the repair belongs: src/world/escape/index.ts, after each instanceMatrix update (recompute the sphere, or give a fixed one). Not my file; not edited.

So frame equality on 177, 360, 720 needs three things: mirror retake (my branch), kings' sum (yours), these spheres (escape unit).

Heads: mine fe69b141; main 48221df3; camera da291807.

No paid call. No blocked-turn notice. Nothing published.

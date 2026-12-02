# Creature motion spike: scorpion and spider moved by code alone

Purpose: test whether code alone (no hand-made animation clips, no motion capture, no downloaded models) can move the Desert tomb giant scorpion and the Swamp temple giant spider well enough for the film. Results, scores and sources are in RESULTS.md.

Every claim below is labelled MEASURED (I ran it, the file exists), STATED (a source says so) or UNKNOWN.

## Files

- `creature-rig.js`: the shared rig library. Maths only (three.js vectors and quaternions), no drawing. Runs the same in Node and in the page. MEASURED.
- `scorpion.js`: scorpion body definition (sizes in metres), stage, cameras, scripted performance. MEASURED.
- `spider.js`: spider body definition, stage, cameras, scripted performance. MEASURED.
- `perform.js`: builds a rig and runs a performance with a fixed time step, returns every frame. MEASURED.
- `page.html`: draws the stand-in bodies and the stage. Exposes `window.drawn = { ready, info(), frame(n, camera), grab(n, camera, quality) }`. MEASURED.
- `render.mjs`: steps the page frame by frame in headless Chromium and writes clips, strips, stills and review sheets. Clips are H.264, limited-range yuv420p, crf 16. MEASURED for the encode settings; the delivered clips were made with an earlier full-range encode and then converted (see RESULTS.md).
- The four clips and four strips, named in RESULTS.md. MEASURED.
- `out/first-encode-full-range/`: the first encodes of the four clips, before conversion. Not deliverables.
- `measure.mjs`: computes every number in RESULTS.md from the drawn part transforms. MEASURED.
- `out/measure-scorpion.json`, `out/measure-spider.json`: the measurements. MEASURED.
- `review.mjs`: pulls frames out of a finished clip into contact sheets. `out/review/`: the sheets used for the verdicts. MEASURED.
- `motion-numbers.mjs`: speeds and timings of the fast actions, written to `out/motion-numbers.json`. MEASURED.
- `hold-numbers.mjs`: how far parts move while a pose is held. MEASURED.
- `dbg*.mjs`: small diagnostic scripts used while tuning (which leg fails, when). Not needed to run anything.
- `node_modules`: a link to the installed copy in `../splat-software-render/node_modules` (three 0.187.0, Playwright, sharp). Nothing was installed or downloaded. MEASURED.

## How to run

All commands from this folder. One browser at a time.

- Measurements: `node measure.mjs` (both creatures) or `node measure.mjs scorpion`
- Clips, scorpion, both cameras in one pass: `node render.mjs clip scorpion both`
- Clips, spider, both cameras in one pass: `node render.mjs clip spider both`
- One clip only: `node render.mjs clip scorpion walker` or `node render.mjs clip spider low`
- Strip (8 chosen frames), scorpion walker view: `node render.mjs strip scorpion walker 230,300,395,431,470,570,745,840`
- Strip, scorpion low view: `node render.mjs strip scorpion low 230,300,395,431,470,570,745,840`
- Strip, spider walker view: `node render.mjs strip spider walker 40,62,226,249,318,382,622,760`
- Strip, spider low view: `node render.mjs strip spider low 40,62,226,249,318,382,622,760`
- Determinism check (draws one frame three times in different orders and compares): `node render.mjs check scorpion walker 431`
- Fast-action numbers: `node motion-numbers.mjs`. Movement during held poses: `node hold-numbers.mjs`
- Frames from a finished clip, for review: `node review.mjs "<clip.mp4>" <tag> 5` (writes `out/review/`)
- Review sheets: `node render.mjs sheet scorpion walker 0 854 5` (writes `out/sheets/`)
- Preview in a browser (not the recorded path): serve the folder and open `page.html?creature=spider&play=1`

## Time is deterministic

- The whole performance is simulated once with a fixed step of 1/120 s from frame 0 (4 steps per frame at 30 frames a second) and every frame is cached. MEASURED.
- `window.drawn.frame(n, camera)` only copies cached frame n onto the meshes and draws once. It does not depend on what was drawn before. MEASURED.
- No clock, no random numbers and no requestAnimationFrame in the recorded path. The dust puffs are computed from the cached foot-plant events and frame n. MEASURED.
- The same simulation runs in Node for `measure.mjs`, so the numbers describe exactly what is drawn. MEASURED.

## What the rig does

- Leg solve: each leg is coxa (swings forward and back about the body's up axis), femur, tibia, tarsus. The femur and tibia are solved as a two-bone chain in the leg's own plane with the knee always on the upper side, so knees sit up and out. The last segment keeps a set lean from world down, so feet stay set to the floor when the body pitches or rolls.
- Foot targets: each leg has a rest spot beside the body. A lifted foot aims at where that spot will be half a stance later, and the aim is updated all through the swing. The landing height comes from `ground(x, z)`, so feet find the low blocks.
- Stepping rule: one gait clock. Each leg has its own slot in the cycle (two alternating groups of four, rear leg of each group first). Step rate and time on the ground change with speed. A leg takes a catch step out of turn when its foot is left too far behind or the leg nears full stretch (shove, sudden turn), but only if its neighbours are on the ground.
- Step arc: fast lift (peak at about 31 percent of the swing), zero downward speed at the plant. Lift height scales with step length and rises to clear a block.
- Body: height, pitch and roll come from a plane fitted through the planted feet, passed through springs. The body sags a little when feet are in the air and shifts toward the planted feet.
- Springs: every scripted body offset and every tail, claw, abdomen, feeler and fang joint is a spring toward its target, with lag from body turn rate and drag from body speed. This gives overshoot, settle and follow-through without key frames.
- Hits: `rig.hit(vx, vz, {...})` adds a sideways velocity and rotational kicks. The legs are not scripted during a hit; the stepping rule makes them catch the weight.
- Poses: `rig.setPose(leg, {yaw, R, Y, phi}, stiffness)` takes a leg out of the gait into a sprung pose (rear, shield, curl). `rig.setPose(leg, null, seconds)` swings it back to the floor.
- Aim: `rig.aimAngles(point)` gives the direction of a world point in the body frame; the scripts use it to face the camera or the fire and to aim the tail.

## Reusing the rig with a real mesh cut into rigid parts

The rig knows nothing about drawing. It outputs, for every frame, a world position and rotation for each named part. A real build keeps `creature-rig.js` as is, replaces the shape lists with mesh pieces, and copies the transforms onto them.

Conventions (MEASURED from the code):

- Units are metres. Y is up. The body's forward is +Z, its left is +X.
- Each part has a pivot frame: origin at the joint nearer the body, +Z along the part toward its far end, +Y on the upper (back) side.
- Cut each mesh piece so its joint sits at the piece's origin and the piece runs along +Z. Then the piece needs no offset of its own.
- Rest pose: no shared rest pose is needed for modelling. Model each piece on its own in its pivot frame; the rig places it. For a check, the rest stance (frame 0 of a stand) is produced by `rig.place(x, z, yaw)`.

Part names and pivots:

- `body`: origin at the centre of the front body part, at ride height. Scorpion ride height 0.62 m, spider 0.72 m.
- Legs, 8 per creature, named `legL1` to `legL4` and `legR1` to `legR4` (1 is the front pair). Each leg has four parts, listed next.
- `<leg>_coxa`: pivot at the hip, given in the body frame as `hip: [x, y, z]`.
- `<leg>_femur`: pivot at the end of the coxa.
- `<leg>_tibia`: pivot at the knee.
- `<leg>_tarsus`: pivot at the ankle; the foot tip is at +Z = last length.
- Leg lengths are `L: [coxa, femur, tibia, tarsus]`. `home: [x, z]` is the foot's rest spot in the body frame. `phase` is the leg's slot in the gait cycle.
- Part counts: scorpion 48, spider 42.
- Scorpion hips (body frame, metres): x = plus or minus 0.5, y = -0.1, z = 0.42, 0.14, -0.14, -0.42. Lengths: leg 1 0.30, 0.55, 0.62, 0.58; leg 2 0.30, 0.62, 0.72, 0.64; leg 3 0.32, 0.64, 0.74, 0.66; leg 4 0.34, 0.80, 0.90, 0.80. Rest spots: (1.5, 1.25), (2.0, 0.45), (2.0, -0.6), (1.6, -1.65).
- Scorpion spring joints are each `{ name, parent, pivot (in the parent's frame), rest (pitch, yaw, roll) }`, listed next.
- `meso` (rear body), parent `body`, pivot (0, 0, -0.5), points backward.
- `tail1` to `tail5`, chained; `tail1` pivot (0, 0.05, 1.9) on `meso`; each next pivot at the end of the one before (lengths 0.72, 0.72, 0.74, 0.76, 0.80); rest pitch 40, 32, 32, 32, 32 degrees.
- `sting`, parent `tail5`, pivot (0, 0, 0.8), rest pitch 55 degrees.
- `clawL_arm1` (pivot (0.36, -0.05, 0.6) on `body`, length 0.9), `clawL_arm2` (length 0.95), `clawL_hand` (the fixed finger is part of it, about 1.6 m), `clawL_finger` (the moving finger, pivot (-0.2, 0, 0.74) on the hand). Same on the right with x mirrored.
- Spider hips: x = plus or minus 0.3, y = -0.08, z = 0.27, 0.09, -0.09, -0.27. Lengths: leg 1 0.22, 0.60, 0.68, 0.66; leg 2 0.22, 0.55, 0.62, 0.60; leg 3 0.20, 0.52, 0.58, 0.58; leg 4 0.22, 0.60, 0.70, 0.70. Rest spots: (0.8, 1.6), (1.45, 0.8), (1.5, -0.4), (1.0, -1.55).
- Spider spring joints: `abdomen` (parent `body`, pivot (0, 0.03, -0.38), points backward), `palpL1`, `palpL2` (front feelers), `chelL` (fang base), `fangL`, and the same on the right.

Steps for another build:

- Write a definition like `scorpionDef`: `rideHeight`, `body`, `legs` (name, side, pair, hip, L, home, phase), `joints`, `gait`.
- `const rig = new Rig(def, ground)` where `ground(x, z)` returns floor height. `rig.place(x, z, yaw)`.
- Each step: set `rig.cmd.fwd`, `rig.cmd.strafe`, `rig.cmd.turn`, the body offsets `rig.offT`, joint targets with `rig.setJoint(name, pitch, yaw, roll)`, then `rig.step(dt)`.
- Read `rig.partNames`, `rig.partPos[i]`, `rig.partQuat[i]` and copy them onto the mesh pieces. For a film, use `simulate()` to cache all frames first, as here.
- For a skinned mesh instead of rigid pieces, the same transforms can drive bones placed at the same pivots. UNKNOWN: not tried here.
- Joints between rigid pieces will show gaps or overlaps at large bends. The stand-ins hide this with a ball at each joint. UNKNOWN how a real cut mesh looks at the joints.

## Limits

- Stand-in shapes only. No real mesh, no hair, no textures.
- Software rendering in headless Chromium (no graphics card). Mesh only, one soft shadow light, no post-processing.
- Nothing was pushed, deployed or downloaded. No accounts or keys.

# Torch on splats: results

Date: 2 December 2026 (UTC). Machine: the same 4-core, no-GPU cloud box as the first spike, shared with other agents during this test.

Question: can a carried light be made to look real on a splat room, or does it only read as a colour grade?

Short answer: with brightness by distance alone it reads as something between a torch and a colour grade. It is good enough to tell the player where the light is. It is not good enough to pass as real light, because nothing casts a shadow and the daylight baked into the room stays visible. The spark-shadow add-on does add real blocking of light, but in this test it was slow and left black artefacts.

Verdicts (OPINION, details below):

- B, torch at a fixed point: in between, closer to a colour grade.
- C, carried torch: in between, closer to torch light.
- D, meshes beside splats: in between. The mesh alone reads as torch light. Mesh and splats together do not read as lit by one light.
- E, spark-shadow: installs and works. Real shadows, but black artefacts, and 4.6 times the frame time at full size (8.5 times at draft size) in this test.
- F, cost of the torch: no extra cost that I could measure.

Labels: MEASURED = I ran it here, command given. STATED = from documentation or source, link given. UNKNOWN = not found out. Lines marked OPINION are my reading of the pictures, not measurements.

## What was run

- Sample: World Labs kitchen, 2,000,000 splats (splats/kitchen_2m.spz). STATED source: https://docs.worldlabs.ai/marble/export/specs
- Software: @sparkjsdev/spark 2.4.0, three 0.186.0, spark-shadow 0.1.0, Playwright 1.65.2 driving headless Chromium with SwiftShader. MEASURED: `npm ls` in this folder.
- three was moved from 0.187.0 to 0.186.0 because spark-shadow 0.1.0 declares `three >=0.180.0 <0.187.0`. MEASURED: node_modules/spark-shadow/package.json.
- All stills: 1920x1080, JPEG quality 92. MEASURED: `node torch.mjs` (log in out/run.log, numbers in out/results.json).
- Pictures: out/contact_sheet.jpg, and one file per still in out/. Pictures of this test that show a vendor's sample splat are not in the public repo: NOT-IN-REPO.md names each one and says what it showed.

## Mechanism used for B and C

- Used: a dyno modifier set as `worldModifier` on the SplatMesh. Not SplatEdit.
- Why: the modifier runs once per splat on the GPU in world space and can hold any formula. STATED: https://sparkjs.dev/docs/dyno-overview/ lists objectModifier and worldModifier as the injection points. MEASURED in the installed source (node_modules/@sparkjsdev/spark/dist/spark.module.js, lines 10732 to 10740): object modifiers run first, world modifiers run last, on the splat after it has been moved into world space.
- Why not SplatEdit: in 2.4.0 an edit is a soft shape with one of three blend modes: MULTIPLY, SET_RGB, ADD_RGBA. MEASURED: same source file, lines 9257 to 9259. STATED: https://sparkjs.dev/docs/splat-editing/ . That gives a soft sphere of colour, not the requested falloff with a clamp. Spark's own "dynamic-lighting" example uses SplatEdit with ADD_RGBA spheres (STATED: https://github.com/sparkjsdev/spark/tree/main/examples/dynamic-lighting ). Adding a flat colour brightens black and white surfaces by the same amount. I expect that to look like glowing fog rather than light on a surface. Not tested here.
- The world modifier (not the object one) was chosen so the torch position can be given in world metres with no conversion.
- Formula, per splat: light = ambient + tint * strength / (1 + k * d squared), clamped to a maximum, where d is the distance from the torch to the splat centre. The baked colour is converted to linear light (power 2.2), multiplied by light, and converted back.
- Values used: ambient equal to 11, 12.5 and 16 percent of display brightness for red, green, blue (the cool night base). Tint 1.0, 0.62, 0.30. Strength 4.0, k 5.0, clamp 1.5.
- Moving the torch each frame: change the uniform value, then call `splats.updateVersion()`. No shader rebuild is needed. MEASURED: this is what torch.mjs does between stills.

## Code path

- page.html, `makeTorchModifier()` (lines 38 to 61): the dyno block and the GLSL formula.
- page.html, `setTorch()` (lines 102 to 120): sets the uniforms, calls `splats.updateVersion()`, and sets the three.js AmbientLight and PointLight to matching values.
- page.html, `init()` (lines 65 to 69): one text replacement in three's `lights_pars_begin` shader chunk so the PointLight falls off as 1 / (1/k + d squared), the same curve as the splats. Without it the mesh was lit by plain 1 / d squared and did not match. This patch depends on the exact shader text in three 0.186.0.
- page.html, `addMeshes()` (lines 123 to 142): statue on pedestal (1.21 m, MeshStandardMaterial) and a teapot on the counter.
- page.html, `enableShadow()` (lines 160 to 170): spark-shadow hook for E.
- torch.mjs: camera, torch positions, shot list, JPEG and contact sheet.
- cost.mjs: test F.

## A. Night base

- Still: out/A_night_base.jpg.
- MEASURED: mean pixel value 7.4 out of 255, against 58.0 for the plain render from the same camera. That is 12.8 percent. Source: out/results.json, fields meanRGB of shots "A" and "0".
- OPINION: reads as a dark blue room. Shapes are just visible. The window is still the brightest area.

## B. Radial torch, fixed camera

- Stills: out/B1_torch_left_window.jpg, out/B2_torch_mid_stove.jpg, out/B3_torch_right_fridge.jpg. The small bright dot marks the torch point.
- Extra still: out/B4_torch_mid_with_normals.jpg. Same as B2 with the light also scaled by the angle between the light direction and the splat's flat axis (Spark's built-in `dyno.gsplatNormal`).

What looks right (OPINION):

- The warm pool is brightest near the torch and fades with distance. The far end of the room stays dark.
- Moving the torch changes which surfaces are bright. In B1 the window reveal and sink are bright. In B3 the fridge door is bright.
- The warm tint over a cool dark base gives a clear night mood.

What looks wrong (OPINION unless marked):

- No shadows at all. Nothing blocks the light. This follows from the formula, which only uses distance. For a picture of the difference compare D1 with E: same torch, same camera. In E the fridge side and the area left of the counter go dark. In D1 and in every B still they are lit.
- Light passes through walls and furniture for the same reason. A torch in the next room would light this room.
- No shading by surface direction. A surface facing the torch and one facing away are equally bright at the same distance. B4 adds a direction term and the change is small. Likely reasons, not checked: the splat "normal" has no front or back, so the code has to use the absolute value, and not every splat is flat.
- The baked daylight is still there. The window still glows as if it is day outside. The sun patch on the rugs is in every still. The soft baked shadows under the shelves point away from the window, not away from the torch.
- The torch can only scale the baked colour. A surface that was dark in daylight stays dark next to the torch.
- Lighting is per splat centre, so a large splat is brightened as one piece. In these stills I did not see blotches or glowing edges from this. I checked full-size crops of the fridge in B3 and the door in C1. The fridge door in B3 turns slightly green. That is the baked colour of the door being scaled up, not a fault of the falloff.

Verdict for B: in between, closer to a colour grade in a single still. The pool moving with the torch is the only cue that it is a light.

## C. Carried torch

- Stills: out/C1_carried_torch.jpg, out/C2_carried_torch.jpg, out/C3_carried_torch.jpg. Torch 0.4 m right of, 0.2 m below and 0.3 m ahead of the camera. The camera walks 1.8 m toward the left counter.
- OPINION, right: near surfaces are much brighter than far ones (the door in C1, the tiles and counter in C3). This is the main cue of a hand-held light and it works better than B.
- OPINION, wrong: same faults as B. No shadow is thrown by the things the camera passes. In C3 the daylit window is still the brightest thing in frame, so the eye reads the window as the light source.
- UNKNOWN: how it reads in motion. Only stills were allowed in this test. I expect motion to help, because the pool follows the player, but I did not measure it.

Verdict for C: in between, closer to torch light than B.

## D. Meshes beside splats

- Stills: out/D1_meshes_torch_between.jpg, out/D2_meshes_torch_front_right.jpg.
- Set-up: three.js PointLight at the torch point with shadow maps on, plus an AmbientLight equal to the night base. Intensities are multiplied by pi because MeshStandardMaterial reflects albedo times light divided by pi.
- OPINION, right: the meshes are lit from the correct side. The bright side of the statue faces the torch dot in both stills. The statue shades itself and the pedestal top shadows the pedestal face. Warm tint and overall level are close to the splats nearby.
- OPINION, wrong: the statue looks pasted in. It has a dark side and the splats around it do not. Its dark side is clean blue ambient, while the splat room keeps baked detail. There is no shadow from the statue on the floor, so it does not sit on the ground. A pale mesh also looks brighter than pale splats, because the splat colours already include baked shading and the mesh colour does not.

Verdict for D: in between. The mesh alone reads as torch light. Mesh and splats together do not read as lit by one light, mainly because of the missing floor shadow and the missing dark sides on the splats.

## E. spark-shadow

- Still: out/E_spark_shadow.jpg. Same torch and camera as D1.
- MEASURED: spark-shadow 0.1.0 installed from npm with no account (`npm install spark-shadow@0.1.0`), loaded, and ran under software rendering. Enabling it took 15 ms. No page errors. Source: out/run.log, out/results.json.
- STATED: it needs `lod: false` on the SplatMesh, works with directional, spot and point lights, and approximates blocking by alpha clipping and centre sampling, with artefacts on large or translucent splats. Baked lighting remains. Sources: node_modules/spark-shadow/README.md and https://radiancefields.com/spark-shadow-adds-real-time-gaussian-splat-shadows-to-spark
- MEASURED cost: the E frame took 191.25 s (148.12 s in the shadow and update stage, 43.14 s in the draw). D1, the same view without the add-on, took 41.90 s just before. The machine was under load from other agents for both. At draft size (500,000 splats, 960x540) E took 44.55 s against 5.23 s for D1. Command: `NOREPEAT=1 FILE=kitchen_500k W=960 H=540 OUT=dev node torch.mjs`, numbers kept in out/draft_500k_960x540_results.json. The shadow map was rebuilt for the frame, as it would have to be for a moving torch.
- OPINION, right: the statue throws a shadow onto the floor and stove behind it, and the teapot onto the counter. The splat room also shadows itself: the fridge side and the area left of the counter go dark. This is the first still where the torch looks like a real light source.
- OPINION, wrong: shadows are pure black, darker than the night base. There are black wedges on the ceiling and on the floor in the foreground that match no object. Cause UNKNOWN. The fridge side is blotchy. The hanging plant has a black halo.
- Extra still at draft size only (500,000 splats, 960x540): out/E2_draft_500k_960x540_spark_shadow_torch_left.jpg. Torch moved to the left, above the counter. The counter now blocks the light from the lower left of the room, the statue has a lit side and a dark side, and the pedestal shadow runs across the floor to the right. It also shows the same black wedge on the floor. It is not on the contact sheet. There was no time to render it at full size inside the time box.

Verdict for E: it works and it is the only thing here that makes the light read as real, but at version 0.1.0 it has visible artefacts and a large cost under software rendering.

## F. Extra cost of the torch modifier

Result: no extra cost that I could measure. Any difference is smaller than the noise from other jobs on the machine.

- Method: `node cost.mjs`. Kitchen 2,000,000 splats, 1920x1080, the fixed camera. Four blocks of three frames: plain, torch, plain, torch. The torch moves 1 cm between frames so the uniforms change each frame. The first frame of each block is dropped because it includes the shader rebuild after switching the modifier on or off. Numbers in out/cost.json, log in out/cost.log.
- MEASURED, wall-clock seconds per frame, kept frames: plain 40.24, 32.14, 29.73, 20.35 (median 30.93). Torch 39.70, 44.46, 21.88, 32.23 (median 35.96).
- These wall-clock numbers are not reliable. Another agent was running its own software-rendered browser at the same time. MEASURED: load average 7 to 9 on 4 cores during the run (`uptime`). The spread inside each group (20 to 44 s) is far larger than the gap between the medians.
- MEASURED, CPU seconds used by the browser per frame (user plus system time of the whole browser process tree, read from /proc), kept frames: plain 86.7, 83.3, 81.3, 74.0 (median 82.3). Torch 79.7, 84.5, 75.4, 76.6 (median 78.2). This number is much less affected by sharing. It shows no extra work for the torch.
- MEASURED in the main run (`node torch.mjs`, out/results.json): the splat update stage, where the modifier runs, took 0.21 to 0.50 s per frame with the torch and 0.24 to 0.37 s plain. The draw stage is 20 s or more either way. So the modifier is under 3 percent of a frame even if all of the update stage were charged to it.
- For reference, the first spike measured 20.83 s median per plain frame for this file at 1080p on a quiet machine. Today's best frames (19.69 s torch, 20.35 s plain) match that.
- From my notes only: an earlier draft at 500,000 splats and 960x540 gave plain 6.24, 5.55, 5.68 s and torch B2 5.52, 5.57, 5.14 s. That results file was overwritten by a later draft run, so it cannot be checked.
- UNKNOWN: the cost on a real GPU in a live browser. Not tested here.

## What this means for the two adventures (OPINION)

- A distance-only torch is cheap and reads as "there is a light here". It will not read as real torch light in a room with baked daylight.
- The biggest single improvement is likely to be the source room, not the shader: a room generated with flat, even, shadowless light and no bright window would remove the strongest wrong cue. Not tested here.
- Meshes placed in the room need a floor shadow to sit in it. spark-shadow can give that, but check its cost and artefacts on the real rooms first.

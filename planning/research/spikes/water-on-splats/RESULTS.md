# Water on splats: results

Written Tuesday Dec 1 2026, 21:55 MST (Mountain Time). All stills rendered 21:49 to 21:53 MST the same evening.

Labels: MEASURED = I ran it and the file exists. STATED = a source says so (URL given). UNKNOWN = not tested or not knowable here. Scores are my own judgment of the 1920x1080 still viewed at full size; 7 is the pass mark.

## Bottom line

- MEASURED: code-drawn water can sit on and in a Spark splat room without a mesh copy of the room and without a depth buffer. Reflection, see-through tint, waterline, a mesh boat and an under-surface view all render, in one page, with Spark 2.4.0 features only.
- My judgment: two stills reach the pass mark (under the surface, sun glitter). The rest sit at 5 to 6: believable at a glance, game-like when studied. Nothing produced garbage.
- The weakest parts are not the water. They are the mesh boat (looks computer-made next to a photo-like room), the light net on walls (blobby) and the waterline when zoomed far in (soft smear, no crisp edge).
- The water costs about 1.7 to 2 times a plain frame because the splats are drawn three times.
- UNKNOWN: everything about motion, a Quest 3 headset, stereo, and a splat room made from our own pictures.

## Setup

- MEASURED: three.js 0.187.0, @sparkjsdev/spark 2.4.0, headless Chromium on SwiftShader (no graphics card), 4 cores, Node 20.
- MEASURED: sample kitchen, 500,000 and 2,000,000 splats. Licence UNCHECKED, test material only.
- UNKNOWN: the true scale of the sample. I assumed 1 scene unit = 1.35 m from the worktop height (0.66 units, taken as 0.9 m). The 0.35 m and 1.0 m water levels depend on that assumption.
- MEASURED: times are single frames (not medians), taken while another agent was also rendering on this machine (load average about 2.3 to 2.7). Treat them as plus or minus 20 percent.
- Pictures of this test that show a vendor's sample splat are not in the public repo: NOT-IN-REPO.md names each one and says what it showed.
- MEASURED: I looked at every still in `out/` and `out2m/` and at the sheet. My viewer shows 1920x1080 images scaled to about 1430 wide, so I also checked true-pixel crops of stills 1, 4 and 5a (in `dev/`). The other stills were judged at the scaled size only.
- MEASURED: `gl.finish()` does not wait on SwiftShader, so each pass ends with a 1-pixel read-back to make the per-pass times honest.

## Method in one place

- Split by the water plane, not by depth. A dyno world modifier on the SplatMesh keeps only splats whose centre is below the plane (pass A) or above it (pass B). Culled splats get alpha 0 and flags 0, so Spark leaves them out of the sort and the draw.
- Pass A (below) and pass B (above) go to two half-float textures with alpha. Pass M draws the above-water splats from a camera mirrored in the water plane, using a second SparkRenderer.
- One full-screen shader composes them: ray and plane hit, noise ripple normals, Fresnel mix of reflection and the rippled below layer, sun and lamp highlight, then the above layer on top.
- Why no depth is needed: for a camera above the water, anything above the surface is always nearer along the ray than anything below it. So "above over water over below" is correct ordering by construction.
- Tea tint is computed per splat (Beer-Lambert): light path down plus view path through water, mixed toward a brown scatter colour.
- Refraction lift: splats under water are moved up to their apparent depth for a camera above water.
- Wet band: splats within about 5 cm above the surface are darkened by half.
- Meshes get the same rules by a small shader patch, clipped at the plane per pass.

## Per-frame cost, 1920x1080

MEASURED, seconds per frame, single frames, from `out/results.json` and `out2m/results.json`.

| Shot | 500k total | below | above | mirror | composite |
|---|---|---|---|---|---|
| 0 plain room, no water | 5.51 | - | - | - | - |
| 1 mirror reflection | 11.29 | 1.75 | 4.87 | 3.74 | 0.62 |
| 1b cube map (plus 19.71 one-off build) | 5.98 | 1.47 | 3.95 | - | 0.41 |
| 1c no reflection | 6.08 | 1.44 | 4.11 | - | 0.37 |
| 2 see-through | 9.77 | 1.55 | 3.20 | 4.31 | 0.49 |
| 2b depth as colour | 5.88 | 1.84 | 3.46 | - | 0.44 |
| 2c Spark depth write probe | 4.80 | - | - | - | - |
| 3 waterline | 9.34 | 1.40 | 3.59 | 3.72 | 0.42 |
| 3b waterline zoom | 9.83 | 1.79 | 3.60 | 3.43 | 0.59 |
| 4 boat | 11.12 | 1.76 | 4.43 | 4.23 | 0.40 |
| 5a waist deep from above | 9.51 | 2.47 | 3.40 | 3.00 | 0.40 |
| 5 under the surface | 9.01 | 2.65 | 3.04 | 2.64 | 0.38 |
| 6, 6b, 6c glitter | 9.75, 10.03, 9.83 | 1.87 | 3.59 | 3.61 | 0.42 |

- MEASURED, 2,000,000 splats: plain frame 20.02 s. Water frame with mirror pass 34.16 s (below 4.94, above 14.78, mirror 12.97, composite 0.56). Ratio 1.7.
- MEASURED, 500,000 splats: water with mirror is 1.6 to 2.1 times the plain frame. Water without mirror (cube map or none) is about 1.1 times.
- MEASURED: splat update and sort per pass 0.06 to 0.3 s. Composite shader 0.4 to 0.6 s at 1080p.
- MEASURED: shallow water leaves 372,140 splats above and 127,860 below. Waist deep: 280,821 above, 219,179 below.
- MEASURED at 960x540 draft size: before culled splats were marked inactive (alpha 0 only), every pass cost about 4.3 s, about 14 s per frame. Marking them inactive is what makes this affordable.
- UNKNOWN: what these ratios become on a real graphics chip. Software rendering times do not predict headset frame rate. Only the ratio (three splat draws per eye instead of one) carries over as a warning.

## 1. Reflection

- Method MEASURED: second SparkRenderer (`autoUpdate: false`, not in the scene), `await sparkMirror.update({scene, camera: mirrorCam})` then `sparkMirror.render(scene, mirrorCam)` into a texture, same frame. Used in the water shader with ripple normals and Fresnel.
- How Spark handles a second viewpoint: STATED, the docs say `render(scene, camera)` "is mostly useful for invoking secondary SparkRenderers" and a secondary one "will use its set of splats and render parameters instead of the default one" (https://sparkjs.dev/docs/spark-renderer/). MEASURED in source: `render` and `renderTarget` set a static `SparkRenderer.sparkOverride` (dist/spark.module.js lines 13009 to 13024) that the in-scene renderer reads at line 12429. Each renderer keeps its own sort. There is no `SparkViewpoint` class in 2.4.0 (MEASURED by search of the installed source).
- Cost MEASURED: mirror pass 3.0 to 4.3 s of a 9.3 to 11.3 s frame at 500k; 12.97 s of 34.16 s at 2m.
- Still 1 (shallow): reflections of fridge, stove, cabinets and window land in the right places and fade correctly toward steep angles. Shallow clear water over a bright sharp floor reads partly as a glossy wet floor. Score 6.
- Still 5a (waist deep): darker water, so the reflection carries the picture; the rippled window reflection is the most water-like thing in the set. Score 7.
- Verdict: works, with a named limit: one extra full splat draw per frame (per eye in a headset), and only above-water splats are reflected.
- Fallback 1b, static cube map (`spark.renderCubeMap`, 512 px, box-projected): MEASURED, 19.71 s one-off build, then no per-frame splat cost. Reflections are present but sit in the wrong place near objects and look speckled. Score 4. Usable only for far, blurry water.
- Fallback 1c, no reflection (flat grey): looks like a grey film. Score 3. Shown for comparison.
- Screen-space reflection: UNKNOWN, not built. It needs per-pixel depth, and Spark's depth is blobby (see 2c), so I expect it to be worse than the mirror pass, but I have no still to show.

## 2. Seeing through the water

- Method MEASURED: below-water layer shifted by the ripple normal; tea tint per splat by path length; refraction lift. No depth buffer, no mesh copy of the room.
- Can Spark give depth for splats? Three routes follow.
- Depth route 1, dyno output, MEASURED: yes. A modifier can turn any per-splat quantity into colour. Still 2b shows depth below the surface as grey. Clean, one value per splat.
- Depth route 2, depth buffer, MEASURED: yes, but rough. `depthWrite` is a constructor option, default false. STATED: "enabling this may produce undesirable results because most of the Gsplat is transparent" (https://sparkjs.dev/docs/spark-renderer/). Still 2c shows it: a coherent room shape made of flat discs, one depth per splat. Good enough for fog, not for a clean edge.
- Depth route 3, cube map of depth, STATED possible: the docs name `renderCubeMap` for "rendering out depth maps" (same page). UNKNOWN in practice, not tested.
- Still 2: the floor and rugs darken and brown with depth and view angle, the floor appears raised at the cabinet bases. Reads as clear tea-brown water when the surface ripples catch light, and as a tinted varnish where they do not. Score 6.
- Verdict: works, with a named limit: tint is per splat centre, so a large splat that crosses the surface is tinted all or nothing.
- The brief asked me to say whether a real room needs its mesh copy for this. With this method it does not. A mesh copy would still be needed for walking, collisions and for things the water must push against.

## 3. The waterline

- Still 3 (close up) and still 3b (narrow lens zoom, true pixels, not an enlargement).
- Still 3: a soft dark wet edge with a small bend where the cabinet enters the water. No garbage, no sparkle, no hard cut. Score 6.
- Still 3b: at this zoom the join is a soft smear about a splat wide, with white highlight blobs sitting on it. Not broken, not a real meniscus either. The room itself is also soft at this zoom. Score 4.
- Verdict: works, with a named limit: the cut is per splat centre, so the edge is as soft as the splats are big. Keep the camera more than about 1 m from a waterline, or put ripples and foam there.
- MEASURED during drafts: thin or half-transparent splat areas (a door near the room edge) let the water show through them. A capture with weak coverage near the water will show this.
- UNKNOWN, not tested: a per-fragment clip in a custom splat shader would give a sharp line. The SparkPortals code in the installed source (around lines 15440 to 15522) does a per-fragment plane discard, which suggests a route.

## 4. A mesh in the water

- Still 4: extruded punt with plank texture, ripple ring, lantern with one warm point light.
- What holds: the hull cuts the surface cleanly, is tinted below the line by the same rule as the splats, is reflected by the mirror pass, and the ring and the lamp path on the water tie it down.
- What does not: the boat looks computer-made next to the photo-like room (flat shading, perfect edges). It casts no shadow on the splats. The lamp barely changes the daylit room, because the baked light in the splats cannot be turned down by the lamp. The underwater part of the mesh is not refraction-lifted.
- Verdict: works, with a named limit: the join is fine, the mesh is the weak link. Score 5.
- UNKNOWN: whether a scanned or carefully textured boat with baked contact shadow closes the gap. I expect it helps a lot.

## 5. Under the surface

- Still 5: camera 0.3 m under the surface of the 1.0 m version, looking along the room.
- Method MEASURED: layers swap. Below-water splats get distance fog per splat. The surface from below shows the above-water room through the refraction window and mirrors the floor outside it (the mirror pass draws the below splats).
- It reads as under water, not as a tinted photo: the far end fades into murk, the surface overhead is a moving mirror of the rugs with a bright window patch.
- Missing: floating particles, sun shafts, any light net on the floor that is fine enough to see, and motion.
- Honest note: the fog colour and density in this still were tuned separately from the tint used from above. They are the same model, different numbers. One set of numbers for both views is not done.
- Verdict: works. Score 7.

## 6. Sun glitter and light net

- Stills 6, 6b, 6c: same view at 0, 0.25 and 0.5 s of ripple time.
- Glitter: a broken bright sun patch on finer ripples. This is the still that looks most like water. The three frames show it changing shape plausibly. Score 7.
- Light net on walls and cabinet fronts by a dyno colour modifier: shows as soft bright patches, not a fine net. At 500,000 splats the splats are too big to carry the pattern. Score 4.
- Verdict: glitter works; light net works with a named limit (blobby at this splat count, would need a projected texture pass or the 2m file).
- MEASURED: the sun direction was chosen for the shot and is not matched to the baked window light.
- UNKNOWN: the net on the 2,000,000-splat file. Not rendered.

## Spark features used, and missing

- Used, MEASURED: `SplatMesh.worldModifier` with dyno uniforms; `flags = 0u` to switch splats off; second `SparkRenderer` with `update()` and `render()`; `renderCubeMap()` and `readCubeTargets()`; `depthWrite` option; three.js render targets (half float).
- Docs read: https://sparkjs.dev/docs/spark-renderer/ (fetched this session). Not fetched this session, named from the earlier spikes: https://sparkjs.dev/docs/dyno-overview/ , https://sparkjs.dev/docs/splat-editing/ . Where docs and source could differ I used the installed source, dist/spark.module.js and dist/types/SparkRenderer.d.ts (lines 300 and 307 for depthTest and depthWrite).
- Missing, MEASURED: no built-in clip plane; no smooth per-pixel depth; no way to relight baked splats other than a colour modifier.
- Found: when drawing into a texture Spark blends in linear light (`encodeLinear`, source line 12489), so the composite must convert back.

## What stays UNKNOWN

- Quest 3: frame rate, stereo (three splat draws per eye), whether half-float textures and a second SparkRenderer behave in WebXR. Nothing here was run on a headset or on any graphics chip.
- Motion: only stills and one 3-frame sequence. Shimmer of the per-splat cut as ripples or the camera move is not tested.
- A splat room made from our own pictures: coverage near the floor, splat size at the waterline, and floaters will decide the result.
- Open water outdoors (the boat scene): sky reflection and a far shore were not tested. The kitchen is a closed room.
- A moving water level, waves that change height, and wading (a body mesh cutting the surface).
- Sun shafts in the flooded room: not attempted.

## Not finished

- Screen-space reflection fallback: not built.
- Per-fragment waterline clip: not built.
- 2m splats: only shots 0 and 1 rendered.
- No medians: each time is one frame.

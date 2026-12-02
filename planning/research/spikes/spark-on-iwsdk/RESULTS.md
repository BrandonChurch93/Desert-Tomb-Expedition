# Spark on IWSDK test: results

Run Dec 1, 2026, 10:05 to 10:55 PM MT, by the research agent, on the shared 4-core cloud machine with no graphics card. Two other agents were rendering in headless Chromium the whole time.

Labels: MEASURED means measured here tonight. STATED means written in a package or page; the file and line or the address is given. UNKNOWN means nobody has shown it. JUDGMENT is my reading.

Test material only. The room is the World Labs sample kitchen (500,000 splats). Its reuse licence has not been checked. Do not ship it or any still made from it.

## Verdict

Works, with named limits.

- Spark 2.4.0 draws the splat room correctly inside an IWSDK 1.1.0 app on the SDK's own three.js build (super-three 0.185.0), on a flat screen and inside an immersive-vr session in the headset emulator with the Quest 3 profile, one eye and both eyes, and with the SDK's movement, grabbing and physics systems running. No page errors in any run. (MEASURED)
- The flat still matches plain three 0.187.0 plus Spark at the same camera. Where only splats are in view the largest difference is 4 levels out of 255. (MEASURED)
- The limits are about the real headset, which this test cannot reach. The main one: on a Quest the SDK switches on multiview drawing, and the emulator does not use that path. Whether Spark is correct under multiview is UNKNOWN. See "Named limits".

## What was measured

All stills are 960x540, kitchen 500k, camera at the origin looking down -Z, field of view 60 degrees, one red lit box 0.6 m wide at (1.0, -0.6, -3.0).

Flat screen, IWSDK app (`IWSDK Flat`):

- three.js revision reported by the app: 185. The scene and camera the SDK made are the same three.js classes Spark imports (one copy of three in the bundle). (MEASURED)
- 500,000 active splats, 2 draw calls, 1,000,012 triangles (one call for all splats, one for the box). (MEASURED)
- 0 page errors, 0 console warnings. The 180 degree turn about X stayed on the splat after the SDK took it as an entity. (MEASURED)
- The SDK's drawing context: antialias on, 4 samples, pixel ratio 1, no tone mapping. (MEASURED)
- Looked at: correct kitchen, sharp, right way up. The box sits in the room and the fridge correctly hides part of it, so splats and ordinary meshes share depth.

Flat screen, plain three 0.187.0 plus Spark 2.4.0 (`Plain Three 187`, the existing harness page, read only):

- Revision 187, antialias off. Looks the same by eye. (MEASURED)

Flat against plain, pixel by pixel (lossless PNG copies):

- 93.0 percent of pixels identical. Mean absolute difference 0.112 out of 255. (MEASURED)
- 0.049 percent of pixels differ by more than 8 levels; largest difference 121. All of those are on the box: its edges (the SDK draws with antialias on, the harness with it off) and its faces (about 4 to 6 levels). (MEASURED)
- Left half of the frame, where there is no box and only splats: largest difference 4 levels, no pixel over 8. (MEASURED)
- Difference picture: `out/diff_IWSDK_Flat_vs_Plain_Three_187.jpg` (differences times 8).

Headset emulator, one eye (`IWSDK Emulator One Eye`):

- Emulator: IWER 2.9.2, `IWER.metaQuest3` profile, stereo off, field of view set to 60 degrees to line up with the flat still. (MEASURED)
- `world.launchXR()` entered an immersive-vr session headless in 134 to 210 ms. Session presenting, blend mode "opaque", base layer present, 0 layers. (MEASURED)
- 500,000 active splats, 0 page errors. Eye at x = -0.0315 m (left eye, 63 mm between the eyes). (MEASURED)
- First run 4 draw calls and 2,000,024 triangles; second run 8 calls and 2,017,904 triangles. (MEASURED) JUDGMENT: the extra calls are the SDK's controller models, which failed to download in the first run and did not fail in the second.
- First run logged two warnings, not errors: "[xr-input] Failed to load visual asset https://cdn.jsdelivr.net/npm/@webxr-input-profiles/assets@1.0/dist/profiles/meta-quest-touch-plus/left.glb; input will be tracked without a visual." and the same for right.glb. The SDK fetches controller models from a public server at run time. (MEASURED)
- Looked at: correct kitchen and box.

Flat screen with the camera put at the emulator's eye (`IWSDK Flat At Emulator Eye`):

- Camera at x = -0.0315 m with the emulator's own projection. 2 draw calls, 1,000,012 triangles, 0 errors. (MEASURED)
- Looked at: correct kitchen and box.
- One-eye emulator still against this still, pixel by pixel: mean absolute difference 0.698 out of 255, largest difference 18, 0.134 percent of pixels over 8 levels, none over 32, 47.2 percent identical. (MEASURED) So the picture drawn inside the headset session is the same picture as the flat one from the same place, to within small differences. Looked at the difference picture (`out/diff_IWSDK_Emulator_One_Eye_vs_IWSDK_Flat_At_Emulator_Eye.jpg`, differences times 8): faint outlines on fine splat detail across the frame, nothing on the box. JUDGMENT: a sub-pixel difference in how the splats are drawn in the two modes, not a fault you would see.
- The first comparison, against the flat still at the origin, showed a large difference (mean 18.0, 44.6 percent of pixels over 8). That was only the 3.15 cm sideways eye offset, not a drawing fault; this second comparison removes it. (MEASURED)

Headset emulator, both eyes (`IWSDK Emulator Both Eyes`):

- Quest 3 profile as shipped (field of view 90 degrees), two viewports of 480x540. 12 draw calls, 2,017,952 triangles, 0 page errors. (MEASURED)
- Looked at: both eyes show the kitchen correctly, and the red box shifts between the eyes as it should.

Headset emulator with the SDK's movement, grabbing and physics switched on (`IWSDK Emulator Features On`):

- Result on the third try: works. With the three systems running and the walker standing on an invisible floor mesh, the kitchen and box draw correctly. (MEASURED, `out/run_5.log`) Looked at: same picture as the one-eye still.
- Session start 168 ms, 500,000 active splats, 8 draw calls, 2,000,112 triangles, 0 page errors, Spark's sort settled. The walker came to rest 9 mm above the floor (eye at y = -2.991 over a floor at -3.000, with the whole scene moved down 3 m to match). (MEASURED)
- Against the one-eye still with the systems off: mean absolute difference 7.9 out of 255, 24.4 percent of pixels over 8 levels. JUDGMENT: that is the 9 mm height difference shifting every edge, not a drawing fault; by eye the two stills are the same.
- Nothing was grabbed, walked or collided with. This shows only that the systems run beside Spark without breaking the picture.
- The first two tries failed, and the reason matters for the plan. A splat room is not a floor: the SDK's movement system pulls the walker down until it meets a mesh marked as walkable (`LocomotionEnvironment`).
- Try 1, no floor: the eye was 4.2 m down when the session started and 2,691 m down two minutes later; the still was a black frame; the shot that waits for Spark to settle never returned and I stopped it after 14 minutes. (MEASURED, `out/run_2.log`, `out/probe_no_floor.json`)
- Try 2, floor mesh added about a second late, after the splat had loaded, at the walker's own height: the walker was already below it and kept falling (4,747 m down at the grab). (MEASURED, `out/run_4.log`)
- Try 3, floor added in the same tick as the world, 3 m below the start: the walker landed. (MEASURED)
- Metal Cabin had already written the rule down: "`locomotion: true` with no `LocomotionEnvironment` on a floor | player falls through the world" (STATED, `tmp_prior/metal-cabin/app/AGENTS.md:75`).
- For the plan: every splat room needs its own plain collision mesh (floor and walls), in place before the walker arrives.

Timing:

- Not a speed test. Every shot waited the full 60 seconds for other agents' browsers and then ran beside them. For the record only: flat still 8 frames in 20.9 s; emulator one eye 8.5 s a frame on the first run; plain three one frame 11.7 s. (MEASURED, noisy)

Build size:

- `dist/` is 20,889,846 bytes in 34 files. The main script is 9,402,576 bytes (2,664,066 gzipped), just under the 10 MB largest-file limit the VR Poker kit sets. Spark's own module is 2,852,378 bytes minified. (MEASURED)

## Named limits

- Multiview on a real Quest is not tested. IWSDK always asks for `multiviewStereo: true` and `antialias: true` and gives no option to turn either off (STATED, `node_modules/@iwsdk/core/dist/init/world-initializer.js:249-251`). The SDK's three.js build switches multiview on in its layers path when the browser has the `OCULUS_multiview` extension (STATED, `node_modules/three/build/three.module.js:14669` and `:14716`). The emulator does not install the layers binding on purpose (STATED, comment in `node_modules/iwer/build/iwer.js` near line 11735), so tonight's session ran the older base-layer path (MEASURED: 0 layers). Spark sets one view per draw (STATED, `node_modules/@sparkjsdev/spark/dist/spark.module.js:12428-12473`); under multiview both eyes are drawn in one call. Whether Spark is right there is UNKNOWN. JUDGMENT: this is the main risk for the Quest version. Two untested ways out: hide `OCULUS_multiview` from three.js before `World.create`, or patch that one SDK line.
- Antialias. Spark's own guide asks for `antialias: false` (STATED, https://sparkjs.dev/docs/performance/). An open report describes Spark with antialias on plus a per-frame shadow map hanging a Quest 3 session (STATED, https://github.com/sparkjsdev/spark/issues/400). IWSDK forces antialias on. It drew correctly here; the cost on a Quest is UNKNOWN.
- Real headset: frame rate, memory, load time, comfort are all UNKNOWN. The emulator is not a headset.
- The SDK's pointer rays against a splat (pointing at or grabbing a splat itself) were not tested. JUDGMENT: grabbable things should stay ordinary meshes, as in Metal Cabin.
- three.js version. Spark states `"three": ">=0.180.0"` as its requirement (STATED, `node_modules/@sparkjsdev/spark/package.json:73`). The SDK's 0.185.0 meets it. Nothing had to change.
- Movement, grabbing and physics together with splats: the systems run beside Spark (one still). Actual walking, grabbing and collisions in a splat room were not tested.
- The flat, plain and both-eyes stills were made on the build just before test-only options were added (`full`, the eye-pose camera, the test floor). The default path did not change. The one-eye still was re-shot after the first two options were added and matched (same counts, correct by eye).

## Packages as installed

All free, public npm. Versions and licences read from `node_modules`.

| Package | Version | Licence | Role |
|---|---|---|---|
| `@iwsdk/core` | 1.1.0 | MIT | Meta's Immersive Web SDK |
| `three` (alias of `super-three`) | 0.185.0 | MIT | the SDK's three.js build |
| `@sparkjsdev/spark` | 2.4.0 | MIT | splat drawing |
| `iwer` | 2.9.2 | MIT | headset emulator (Quest 3 profile) |
| `vite` | 8.4.1 | MIT | build |
| `playwright-core` | 1.65.2 | Apache-2.0 | drives headless Chromium |
| `sharp` | 0.33.5 | Apache-2.0 | saves and compares stills |
| `elics` | 3.4.2 | MIT | pulled in by the SDK |
| `@babylonjs/havok` | 1.3.14 | MIT | pulled in by the SDK (physics) |
| `@pmndrs/uikit` | 1.0.78 | MIT text in its LICENSE file; package field says "SEE LICENSE IN LICENSE" | pulled in by the SDK |
| `@iwsdk/locomotor` | 1.1.0 | MIT | pulled in by the SDK |
| `@iwsdk/xr-input` | 1.1.0 | MIT | pulled in by the SDK |

Browser: Playwright Chromium headless shell build 1255, already on the machine. Node v20.20.2.

## Files

- Stills: `out/Desert and Swamp - Spark On IWSDK Test <short name> - 960x540.jpg` (JPEG quality 92), with a lossless PNG beside each.
- Numbers: `out/results.json`, `out/probe_no_floor.json`. Logs: `out/run.log`, `out/run_xr.log`, `out/run_2.log`, `out/run_3.log`, `out/run_4.log`, `out/run_5.log`.
- How to run it again: README.md.

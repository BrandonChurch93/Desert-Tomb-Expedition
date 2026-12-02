# Gaussian splats in headless Chromium with software rendering: measured results

Date of run: 2 December 2026 (UTC). Folder: planning/research/spikes/splat-software-render/.

## Short answer

- Yes. A Gaussian-splat scene is drawn correctly, one exact frame at a time, in headless Chromium with software WebGL on this machine. MEASURED.
- Two fresh browsers gave the same picture for the same frame, pixel for pixel (0 of 2,073,600 pixels differ). MEASURED.
- It is slow. A 2,000,000-splat room at 3840x2160 takes a median of 26.60 seconds per frame (worst 28.48). MEASURED.
- A 500,000-splat version of the same room at 3840x2160 takes a median of 10.00 seconds per frame (worst 11.08). MEASURED.
- A 3-minute film at 3840x2160 from the 2,000,000-splat scene would take about 40 hours at 30 fps and about 80 hours at 60 fps on one such machine (arithmetic below).
- The number of splats drives the time much more than the picture size does. The renderer uses all 4 cores, so two jobs on one machine do not help.

## What was tested

- Machine: 4 CPU cores (Intel Xeon 2.90 GHz), 7,957 MB memory, no graphics card. MEASURED with `nproc`, `free -m`, /proc/cpuinfo.
- Browser: Chrome Headless Shell 159.0.8154.6 (Playwright Chromium build 1255), driven by Playwright 1.65.2. MEASURED with `chrome-headless-shell --version` and node_modules/playwright-core/browsers.json.
- Launch flags: `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-webgl`, headless. These worked on the first attempt. Other flag sets were not tried.
- WebGL renderer string reported by the page: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`, vendor `Google Inc. (Google)`, `WebGL 2.0 (OpenGL ES 3.0 Chromium)`, maximum texture size 8192. MEASURED (out/correctness.json, field glInfo).
- Libraries: three 0.187.0 and @sparkjsdev/spark 2.4.0 (the latest on npm on the day of the run). MEASURED with `npm view`.
- Page: page.html. One WebGLRenderer with antialias off and device pixel ratio 1, one SparkRenderer with autoUpdate off, one SplatMesh, one red box (BoxGeometry, MeshStandardMaterial), one ambient light and one directional light. Camera field of view 60 degrees.
- The splat mesh is turned 180 degrees about the X axis (`splats.quaternion.set(1, 0, 0, 0)`) so the room is upright. MEASURED by looking at the picture.

## Test files

All files are public and were fetched with curl, no account. Sizes MEASURED with `ls -l`. Splat counts MEASURED from `SplatMesh.numSplats` after loading (out/speed.json, field init.numSplats).

| file | what it is | URL | size in bytes | splats | timed |
|---|---|---|---|---|---|
| kitchen_2m.spz | World Labs Marble example export, "Rustic kitchen with natural light" | https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_2m.spz | 30,268,621 | 2,000,000 | yes |
| kitchen_500k.spz | Same world, smaller export | https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_500k.spz | 7,582,907 | 500,000 | yes |
| lane_2m.spz | Marble example export, "Narrow European cobblestone lane" | https://wlt-ai-cdn.art/example_exports/narrow_european_cobblestone_lane/narrow_european_cobblestone_lane_2m.spz | 30,764,940 | UNKNOWN (not loaded) | no |
| snow-street.spz | Spark example asset | https://sparkjs.dev/assets/splats/snow-street.spz | 9,936,337 | UNKNOWN (not loaded) | no |

- The Marble example files are listed on the World Labs page "Export file specs". STATED: https://docs.worldlabs.ai/marble/export/specs
- The Spark example assets are listed in the Spark repository. STATED: https://github.com/sparkjsdev/spark/blob/main/examples/assets.json
- No file larger than 2,000,000 splats was tested. A scene of 3 to 5 million splats is UNKNOWN.

## Timings

Method. For each frame the page sets the camera, awaits `spark.update({ scene, camera })`, calls `renderer.render(scene, camera)`, then reads the whole frame back with `gl.readPixels` (canvas readback, RGBA, full size). The time is taken with `performance.now()` inside the page from just before "set camera" to just after readPixels returns. The camera moves 3 cm forward and 1.5 cm sideways and turns 0.004 radians each frame, so every frame needs a new sort. Each run is a fresh browser. All numbers MEASURED.

Command: `node run.mjs speed kitchen_500k kitchen_2m` (2 warm-up frames, then 10 timed frames). Raw data: out/speed.json. Log: out/run.log.

| file | splats | picture size | median s/frame | worst s/frame | best s/frame | of which sort (median s) | page load s | peak memory MB (PSS) | peak memory MB (RSS sum) |
|---|---|---|---|---|---|---|---|---|---|
| kitchen_500k.spz | 500,000 | 1920x1080 | 6.25 | 6.63 | 5.87 | 0.06 | 0.98 | 599 | 1,193 |
| kitchen_500k.spz | 500,000 | 3840x2160 | 10.00 | 11.08 | 9.49 | 0.14 | 1.29 | 930 | 1,552 |
| kitchen_2m.spz | 2,000,000 | 1920x1080 | 20.83 | 21.78 | 19.83 | 0.22 | 1.54 | 761 | 1,357 |
| kitchen_2m.spz | 2,000,000 | 3840x2160 | 26.60 | 28.48 | 25.60 | 0.30 | 1.71 | 1,040 | 1,700 |

- "Sort" is the time for the awaited `spark.update` call (splat generation, depth readback and the worker sort). It is about 1 percent of the frame. Almost all the time is the software rasteriser drawing the splats.
- "Page load" is wall time from opening the page to the splat file being loaded and decoded (file served from the local disk, so no network download time is in it).
- Memory is the browser process tree, sampled every 0.5 seconds. PSS counts shared pages once. RSS sum counts shared pages several times, so it overstates.
- Going from 1080p to 4K (4 times the pixels) adds 28 percent at 2,000,000 splats and 60 percent at 500,000 splats. Going from 500,000 to 2,000,000 splats at 4K multiplies the time by 2.66. Derived from the table.
- A 1280x720 and a 640x360 probe of the 500,000-splat file both took 4.2 to 5.4 seconds per frame, so a smaller picture does not save much. MEASURED with `node probe.mjs` (single frames, not a full run).
- CPU use of the browser's GPU process during a frame was 364 percent of 400. MEASURED with `top`, one sample.

Saving the picture. These costs are not in the table above. MEASURED once per run, on the last frame (out/speed.json, fields pngOfLastFrame and playwrightScreenshotMs).

| picture size | canvas.toBlob PNG encode | PNG size | Playwright page.screenshot |
|---|---|---|---|
| 1920x1080 | 0.19 to 0.21 s | 3.5 to 3.7 MB | 0.80 to 0.82 s |
| 3840x2160 | 0.67 to 0.69 s | 11.6 to 12.7 MB | 2.79 to 3.14 s |

## Quality and level-of-detail settings

Spark's settings. STATED: https://sparkjs.dev/docs/spark-renderer/ and https://sparkjs.dev/2.0.0-preview/docs/splat-mesh/

- By default a SplatMesh has no level of detail. Every splat in the file is drawn. This was confirmed: 2,000,000 of 2,000,000 splats were active in every default frame. MEASURED.
- `maxStdDev` sets how far from its centre each splat is drawn. Default is the square root of 8. The documentation gives the square root of 9 (3.0) as the top of the useful range. STATED.
- `SplatMesh({ lod: true })` builds a level-of-detail tree in a worker. The default target is 2.5 million splats on desktop (`lodSplatCount`, `lodSplatScale`, `lodRenderScale`). STATED.
- The documentation says WebGL anti-aliasing should stay off. A render-target option `target.superXY` (1 to 4) does super-sampling. STATED. It was not timed. UNKNOWN.

Command: `FRAMES=5 RES=4k node run.mjs variation maxStdDev3 lod` (2 warm-up frames, then 3 timed frames, because of the time budget). File kitchen_2m.spz at 3840x2160. Raw data: out/variation.json. The default row is frames 2 to 4 of the speed run above, the same three camera positions. All MEASURED.

| setting | median s/frame (frames 2 to 4) | worst | splats drawn | page load s | peak memory MB (PSS) |
|---|---|---|---|---|---|
| default (maxStdDev = square root of 8, no LoD) | 28.13 | 28.48 | 2,000,000 | 1.71 | 1,040 |
| highest quality (maxStdDev = 3.0, no LoD) | 31.64 | 32.56 | 2,000,000 | 1.80 | 1,082 |
| `lod: true` with default LoD settings | 28.98 | 30.36 | about 1,995,000 | 10.04 | 1,507 |

- The highest-quality setting costs about 12 percent more time than the default on the same three frames.
- `lod: true` with default settings does not save time on this file. The default target (2.5 million) is larger than the file (2 million), so nearly all splats are still drawn. Load time rises from 1.7 to 10.0 seconds because the tree is built.
- With `lod: true` the first frame was wrong: only 1 splat was drawn (frame 0 in out/variation.json, activeSplats = 1, 0.72 s). The LoD pick runs in a second worker and `spark.update` does not wait for it. The page function drawFrameLod waits for `spark.currentLod` to match the camera, which added 1.7 to 2.5 seconds per frame, and that wait was still not enough on frame 0.
- The pictures of frame 4 with maxStdDev 3.0 and with `lod: true` differ in 484 of 8,294,400 pixels by more than 8 levels (largest difference 17 of 255). MEASURED.
- A lower LoD target (for example `lodSplatCount` of 500,000 or 1,000,000) was not timed. UNKNOWN. The 500,000-splat export gives an idea of the gain: 10.00 s against 26.60 s at 4K.
- Whether LoD frames are repeatable between two runs is UNKNOWN. The LoD code uses wall-clock time to predict camera motion (seen in the Spark source, `driveLodExclusive`), so it may not be.

## Correctness

Command: `RES=1080 node run.mjs correctness`. File kitchen_2m.spz at 1920x1080, camera at (0, 0, 0) looking down -Z, red box of 0.6 m at (1.0, -0.6, -3.0). Raw data: out/correctness.json. All MEASURED.

- The picture is complete. No black frame: 100 percent of pixels are non-black, mean brightness 65.6 of 255. No holes or wrongly ordered splats were seen by eye in out/kitchen_2m_1920x1080_pageA.jpg.
- All 2,000,000 splats were active in the frame (`spark.activeSplats`).
- The mesh hides and gets hidden correctly. The refrigerator (splats, nearer) covers the right part of the box with a clean edge. The box (nearer) covers the stove and floor behind it. In another probe (kitchen_500k.spz at 640x360, checked by eye, pictures not kept) a box placed fully behind the refrigerator was not visible at all, and one in front of the counter was fully visible.
- In numbers: the box alone covers 64,082 pixels. With the splat scene, 32,944 of those pixels change when the box is switched on (51 percent). The rest is hidden by splats in front.
- Why it works. STATED (https://sparkjs.dev/docs/spark-renderer/): splats are drawn in the transparent pass with depthTest on and depthWrite off. So the ordinary mesh writes depth first and splats behind it are rejected. A mesh cannot be hidden by a splat through the depth buffer, it is simply painted over by nearer splats. Semi-transparent meshes were not tested. UNKNOWN.
- Same frame in two fresh browsers (page A and page B): the two PNG files are identical. 0 of 2,073,600 pixels differ. The PNG files are byte-identical. Compared with the function diffPng in run.mjs (sharp, raw RGBA).
- Same frame drawn a second time in the same page after a 2-second pause and a second awaited update: identical, 0 pixels differ. So the first awaited update had already finished the sort.
- Repeatability at 3840x2160 and along a moving path was not compared. UNKNOWN. (`RES=4k node run.mjs correctness` does the 4K comparison.)

How to know the sort is finished. Exact calls used, in page.html function drawFrame:

- `new SparkRenderer({ renderer, autoUpdate: false })`. This stops Spark from starting its own update and sort inside `renderer.render`.
- `camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);`
- `await spark.update({ scene, camera });` STATED (https://sparkjs.dev/docs/spark-renderer/): "Awaiting this call will make sure splat sorting has completed and can be rendered correctly in a synchronous call."
- A guard loop: `while (spark.sorting || spark.sortDirty) await new Promise(r => setTimeout(r, 1));` In the Spark 2.4.0 source, `update` returns at once without waiting if another sort is still running. With autoUpdate off this never happened: the loop ran 0 times in every frame (field extraWaitLoops). MEASURED.
- `renderer.render(scene, camera);` then `gl.readPixels(...)`.
- Spark has no documented option to sort on the main thread. The sort always runs in a worker (`SplatWorker`, call `sortSplats32`). Seen in the source of 2.4.0.
- Spark also has `renderTarget`, `readTarget` and `renderReadTarget` for off-screen frame rendering. STATED, same URL. They were not used or timed. UNKNOWN.

## Film-time arithmetic

One machine, 3840x2160, one frame at a time, numbers from the timing table. Render and readback only.

- 2,000,000 splats, median: 5,400 frames x 26.60 s = 143,640 s = 39.9 hours.
- 2,000,000 splats, median: 10,800 frames x 26.60 s = 287,280 s = 79.8 hours.
- 2,000,000 splats, worst frame time: 5,400 x 28.48 s = 153,792 s = 42.7 hours. 10,800 x 28.48 s = 307,584 s = 85.4 hours.
- 2,000,000 splats, highest quality (maxStdDev 3.0), median: 5,400 x 31.64 s = 170,856 s = 47.5 hours. 10,800 x 31.64 s = 341,712 s = 94.9 hours.
- 500,000 splats, median: 5,400 x 10.00 s = 54,000 s = 15.0 hours. 10,800 x 10.00 s = 108,000 s = 30.0 hours.
- Saving each frame as PNG with canvas.toBlob adds about 0.68 s per frame at 4K: 5,400 x 0.68 s = 3,672 s = 1.0 hour. 10,800 x 0.68 s = 7,344 s = 2.0 hours. With page.screenshot instead (about 3.0 s): 4.5 hours and 9.0 hours.
- These figures are for the splat scene plus one box. Any other content in the real film (more meshes, post-processing) comes on top and was not measured.

## What failed

- First page load failed with: `Failed to resolve module specifier "three/addons/postprocessing/Pass.js". Relative references must start with either "/", "./", or "../".` Spark 2.4.0 imports three/addons. Fixed by adding `"three/addons/": "/node_modules/three/examples/jsm/"` to the import map.
- `lod: true` drew 1 splat on its first frame (see above). Not fixed.
- Nothing else failed. No WebGL errors or page errors were logged in any run (field pageLogs is empty). One "404 Not Found" resource message per page is filtered out by the runner (most likely the favicon, not checked).

## UNKNOWN

- Frame time for scenes of 3 to 5 million splats or more. No such file was tested.
- Frame time for the two downloaded but untimed files (lane_2m.spz, snow-street.spz). The 45-minute budget ran out.
- Frame time with a reduced LoD target (`lodSplatCount`), and whether LoD frames are repeatable.
- Frame time with `target.superXY` super-sampling or with the off-screen `renderReadTarget` path.
- Repeatability at 3840x2160, along a moving path, and across different machines or CPU models.
- Peak memory is a 0.5-second sample of the process tree, so short spikes may be missed.
- Whether other Chromium flags or a different software rasteriser (for example a Mesa llvmpipe build) would be faster. Only one flag set was tried.
- Only one run per configuration. Run-to-run spread is UNKNOWN beyond the 10 frames shown (the 4K 2,000,000-splat run drifted from 28.5 s down to 25.6 s over its timed frames).

## Pictures

In out/, JPEG, 1600 pixels wide. Pictures of this test that show a vendor's sample splat are not in the public repo: NOT-IN-REPO.md names each one and says what it showed. Of the files below only kitchen_2m_1920x1080_boxonly.jpg is in the repo.

- kitchen_2m_1920x1080_pageA.jpg and kitchen_2m_1920x1080_pageB.jpg: the same frame from two fresh browsers.
- kitchen_2m_1920x1080_pageA_again.jpg: same page, second draw.
- kitchen_2m_1920x1080_nobox.jpg and kitchen_2m_1920x1080_boxonly.jpg: scene without the box, and the box alone.
- speed_kitchen_500k_1920x1080_last.jpg, speed_kitchen_500k_3840x2160_last.jpg, speed_kitchen_2m_1920x1080_last.jpg, speed_kitchen_2m_3840x2160_last.jpg: last frame of each speed run.
- variation_maxStdDev3_last.jpg and variation_lod_last.jpg: last frame of each variation run.

## How to run again

See README.md. In short: `npm install`, `bash download.sh`, then the `node run.mjs ...` commands quoted above. `node summarize.mjs` prints the tables from the JSON files.

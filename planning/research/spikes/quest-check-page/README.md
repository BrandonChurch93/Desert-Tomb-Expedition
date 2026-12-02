# Quest check page

A throwaway test page. It measures the frame rate of Gaussian splat scenes drawn with Spark on three.js inside a WebXR immersive VR session (aimed at the Meta Quest 3 browser), and lets a person judge sharpness by eye. It is research, not product.

**Test only.** The page loads three sample splat files from other people's public addresses at run time. Their reuse licence has not been checked. Do not ship this page or these files in a product. Nothing is copied into `site/`.

- `https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_500k.spz` (500,000 splats)
- `https://wlt-ai-cdn.art/example_exports/rustic_kitchen_with_natural_light/rustic_kitchen_with_natural_light_2m.spz` (2,000,000 splats)
- `https://sparkjs.dev/assets/splats/snow-street.spz` (981,908 splats)

## Folders

| Path | What |
|---|---|
| `site/` | The static site. Entry `index.html`. Text files only, relative paths only, no backend, no analytics, nothing stored on the device. |
| `site/vendor/` | three.js 0.187.0 and Spark 2.4.0 module builds, with their licence texts. |
| `tests/` | Test scripts (Playwright, headless Chromium with SwiftShader, IWER Quest 3 emulation). |
| `evidence/` | Logs, JSON reports and JPEG screenshots (quality 92) from the tests. The screenshots that show a sample splat are not in the public repo: `NOT-IN-REPO.md` names each one and says what it showed. |

## How to run

Serve `site/` with any static server over https (WebXR needs a secure address; `http://localhost` also counts) and open it in the Quest browser as a top-level page.

```
npx serve site            # or any other static server
```

On the headset: wait for the three files to say "ready", press "Enter VR", stand still for the six stages (about 80 seconds plus short waits), then walk around the kitchen, then press both triggers together to leave. Read the short result code aloud or press "Copy results".

URL options:

| Option | Meaning |
|---|---|
| `?stage_seconds=3` | Stage length in seconds (default 12). |
| `?warmup_seconds=1` | Seconds dropped at the start of each stage (default 2). |
| `?autostart=flat` | Start the flat run as soon as the page opens. |
| `?fb=0.75` | Render scale used by the "Enter VR" button (default 1). |
| `?settle_seconds=15` | Longest wait for a new splat set to reach the screen before a stage is timed (default 15). If the wait runs out the stage is still timed and its row carries the note "splat count on screen had not settled". |
| `?load_timeout=180` | Seconds to wait for each file. |
| `?stages=S1,S5` | Run only these stages; the others are marked skipped. |
| `?break=snow` | Test only: make a file fail to load (`kitchen500k`, `kitchen2m`, `snow`). |

## What the page does

1. On load it downloads the three files and shows progress. The 2m kitchen file also gets Spark's level-of-detail tree built in a worker (`lod: true, nonLod: true`), which is what makes a splat count limit possible.
2. "Enter VR" starts an `immersive-vr` session with reference space `local-floor`, at render scale 1.0. "Enter VR at half resolution" does the same at 0.5. The render scale can only be chosen before a session starts, which is why there are two buttons.
3. It asks for 90 Hz with `session.updateTargetFrameRate(90)` when the session offers it, and records `session.frameRate` before and after and `session.supportedFrameRates`.
4. Six stages, 12 seconds each, first 2 seconds dropped:

| Code letter | Stage | Content |
|---|---|---|
| A | S1 | Kitchen 500k, every splat. |
| B | S2 | Kitchen 2m with Spark level of detail on and `lodSplatCount = 1,000,000`. |
| C | S3 | Kitchen 2m, level of detail off, every splat. |
| D | S4 | S3 plus a lit mesh group: pedestal, statue-like lathed figure, four pillars, floor slab, all `MeshStandardMaterial`, one circling warm point light casting shadows (1024 shadow map), dim hemisphere fill. |
| E | S5 | S4 at the other foveation extreme. S1 to S4 and S6 run at whatever fixed foveation the session started with, and that default is recorded. three.js r187 sets fixed foveation to 1 (maximum) itself when a session starts, so the expected default is already 1; in that case S5 runs at `renderer.xr.setFoveation(0)`. If the default turns out lower, S5 runs at 1. The stage name in the results says which. |
| F | S6 | Snow street (outdoor). |

   Before a stage is timed the page waits until the splat set on screen is the one the stage asked for (read from `spark.display.mapping`), for at most 15 seconds (`?settle_seconds`). If that runs out, the stage is timed anyway and its row says so. The wait is recorded per stage as "ready s".
5. Per stage it records: average frames per second, median, 95th and 99th percentile frame time, number of frames longer than 1.5 times the target frame time, splat count in the file, splat count Spark reports drawing (`spark.activeSplats`), per-eye render size, foveation value.
6. After the stages: results table on the panel and free look in the full 2m kitchen. Left stick walks (head-relative, 1.5 m/s). Right stick snap turns 30 degrees. A cycles the splat count (full, 500k, 1m). B shows or hides the panel. Both triggers together for about half a second ends the session.
7. Back on the flat page: a short result code in large type, a table, and a compact text block with a "Copy results" button. Results are kept in memory and also written into the page address after the `#`, so a reload shows them again. No browser storage is used.

Result code example: `Q3 N A72 B71 C54 D36 E70 F41`. `Q3` = the browser says Quest 3 (`VR` = another headset, `FLAT` = flat run). `N` = normal resolution, `H` = half. Then for each stage the median frames per second (1000 divided by the median frame time), rounded. `--` = stage skipped.

## How Spark is used (and where this follows the Spark docs)

- `new SparkRenderer({ renderer, maxStdDev: Math.sqrt(5) })` and `antialias: false` on the WebGL renderer: both are the Spark performance page's advice for VR (https://sparkjs.dev/docs/performance/). The same page says the Quest 3 budget is "1 million splats or less".
- The camera, the SparkRenderer and the panel sit in one movable group, as in Spark's WebXR example (https://github.com/sparkjsdev/spark/tree/main/examples/webxr). Walking moves that group.
- Splat count limit: Spark 2.4.0 has one. `SplatMesh({ lod: true })` builds a level-of-detail tree; `SparkRenderer.lodSplatCount` is the target splat count; `mesh.enableLod` turns it on or off per mesh (https://sparkjs.dev/docs/spark-renderer/). Spark's own default target is 500,000 when the user agent contains "Oculus". This page sets the target itself (1,000,000 in S2).
- The page does not use Spark's `SparkXr` helper, because that helper defaults to render scale 0.5 and reference space `local`. The page starts the session through three.js directly so it controls both, and offers 0.5 as the second button.

## Scale and floor height

Neither sample has real-world units in the file. World Labs exports are in arbitrary units with +y down and +z forward (https://docs.worldlabs.ai/marble/export/specs), so every mesh is turned 180 degrees about X (quaternion 1,0,0,0), the same as the existing harness in `../splat-software-render/`.

Kitchen (measured with `tests/analyze-splats.mjs` and `tests/analyze-fine.mjs`, which histogram splat heights):

- Densest low layer (the floor) at y = -1.00 units. Worktop layer at y = -0.34. Ceiling at about +1.08 to +1.18.
- So the worktop is 0.66 units above the floor. A kitchen worktop is about 0.90 m high, which gives 1 unit = about 1.35 m. The ceiling then lands at about 2.9 m. This is an estimate, good to roughly 10 percent.
- Placement: scale 1.35, mesh lifted by 1.35 m so the floor layer is at y = 0, user starts at the file's origin (the verified camera spot of the existing harness).

Snow street:

- Spark's own example views it from (8, 12, 104) in flipped file coordinates. The snow layer under that point is at y = 8.15.
- Scale 0.4 puts that viewpoint 1.5 m above the ground, and the user starts on the ground below it. This scale is a guess: no object of known size was measured. Treat S6 as a frame rate test, not a sense-of-scale test.

## Tests

Install once: `npm install` (Playwright uses the Chromium already in `~/.cache/ms-playwright`). Run one at a time; software rendering uses every core.

| Command | What it proves |
|---|---|
| `node tests/stats.test.mjs` | Percentile, slow-frame and result-code arithmetic. |
| `node tests/run-flat.mjs` | Test a and c with the real files: flat run with `?stage_seconds=3&autostart=flat`, served from the prefix `/some/other/place/qc/`. Add `REAL_URLS=1` to fetch the files from their public addresses instead of `tests/.cache`. |
| `SMALL=1 SETTLE=60 node tests/run-vr.mjs` | Test b: VR path with IWER emulating a Quest 3 (both eyes side by side), stages, controller input, session end, results. |
| `node tests/run-frame.mjs` | The page inside `<iframe sandbox="allow-scripts">` (opaque origin), with and without cross-origin headers on the server. Also makes one file fail (`?break=snow`) to prove a failed file gives a skipped stage with a reason. |
| `SMALL=1 STAGES=S4 node tests/look.mjs` | Picture check: one picture per chosen stage once that stage's own splat set is on screen (used for the lit mesh group and the snow street). |
| `node tests/panel-preview.mjs` | Panel and flat-page layout at full size with made-up numbers (layout only). |
| `SMALL=1 SETTLE=60 STAGES=S1,S5 QUICK=1 node tests/run-vr.mjs` | Short VR run of two stages, to check the foveation switch in S5. |
| `node tests/probe-snow.mjs` | What Spark reports on screen for the real snow street file when S6 runs alone. |
| `./tests/run-all-thinned.sh` | All of the above plumbing tests with the thinned files. |

`SMALL=1` answers the three splat addresses with thinned copies (one splat in ten, made by `tests/make-small.mjs`). Software rendering on this machine costs several seconds per frame per million splats, so the VR plumbing tests use the thinned files. The frame rates from every test here only prove the plumbing; they say nothing about a Quest.

## What the tests showed (headless Chromium, SwiftShader software rendering, 4 cores)

All measured on this machine on 2 December 2026 (UTC). Frame rates are seconds per frame and only prove the plumbing.

| Test | Result | Evidence |
|---|---|---|
| Arithmetic | Passed. | `evidence/stats-test.log` |
| Flat run, real files from their public addresses, `?stage_seconds=3&autostart=flat&settle_seconds=150`, 320 x 180, served under `/some/other/place/qc/` | All checks passed in 469 s. No console errors. Six stages ran. S1 drew 500,000, S2 drew 682,832, S3 to S5 drew 2,000,000, S6 drew 776,456 of 981,908. Nine requests to the server, all 200, all under the prefix. The only off-site requests were the three splat files. Results in the page address and shown again after a reload. | `evidence/flat-real-files.log`, `flat-real-files-report.json`, `flat-real-files-results.jpg`, `flat-real-files-shot-*.jpg` |
| Same with the old 6 second settle limit | One check failed: S2 to S4 were timed while the 500k set was still on screen, and the rows said so ("splat count on screen had not settled"). In software Spark needs 20 to 60 seconds and more to swap a 2m set. This is why the default limit is now 15 seconds and why the "drawn" column and the note exist. | `evidence/flat-real-files-short-settle.log` |
| Flat run, thinned files, 640 x 360 | All checks passed in 143 s. | `evidence/flat-thinned.log`, `flat-thinned-report.json` |
| VR path, IWER 2.9.2 as a Quest 3, thinned files, two 320 x 320 eyes | All checks passed in 767 s: session started, panel drawn in both eyes, six stages, free look, A, B, walk, 30 degree snap turn, both triggers end the session, results on the flat page. | `evidence/vr-thinned-report.json`, `vr-thinned-*.jpg` |
| VR path, stages S1 and S5 only | All checks passed in 155 s: default foveation 1, S1 at 1, S5 at 0. | `evidence/vr-quick-foveation.log`, `vr-quick-foveation-report.json` |
| Sandboxed frame (opaque origin) | All checks passed: plain "VR is not available" message, flat run works, failed file gives a skipped stage with the reason, copy works or leaves the text selected; without cross-origin headers the page shows the "did not load" message. | `evidence/frame.log`, `frame-report.json`, `frame-sandboxed-*.jpg` |
| Pictures of S4 and S6 | Mesh group (pedestal, figure, four pillars, warm light) stands in the kitchen; snow street is upright with the ground under the viewer. | `evidence/look-thinned-S4.jpg`, `look-thinned-S6-snow-street.jpg` |

Two things the real-file run showed about Spark:

- S2 asked for a splat count of 1,000,000 and Spark drew 682,832 at 320 x 180. Spark's level-of-detail pass also stops refining below about one pixel (`pixelScaleLimit` in `driveLod`, tied to the render height), so at a headset's much larger render size the drawn count should be closer to the target. The "drawn" column will show what it really was.
- Snow street: Spark reports drawing 776,456 of the 981,908 splats in the file (the same 79 percent with the thinned file). The reason is not known. In the full run its set had still not replaced the kitchen in `spark.display.mapping` after 170 seconds of software rendering; run alone (`tests/probe-snow.mjs`) it is on screen at once.

## Vendored libraries and licences

| Library | Version | Licence | Licence URL | Files in `site/vendor/` |
|---|---|---|---|---|
| three.js | 0.187.0 | MIT | https://github.com/mrdoob/three.js/blob/dev/LICENSE | `three.module.js`, `three.core.js`, `addons/postprocessing/Pass.js`, `LICENSE-three.txt` |
| Spark (@sparkjsdev/spark) | 2.4.0 | MIT, copyright World Labs Technologies | https://github.com/sparkjsdev/spark/blob/main/LICENSE | `spark.module.js` (workers and WebAssembly are embedded in this one file), `LICENSE-spark.txt` |

Test-only tools, not in `site/`: IWER 2.9.2 (MIT, https://github.com/meta-quest/immersive-web-emulation-runtime/blob/main/LICENSE), Playwright 1.65.2 (Apache-2.0, https://github.com/microsoft/playwright/blob/main/LICENSE), sharp (Apache-2.0, https://github.com/lovell/sharp/blob/main/LICENSE).

`tests/vendor.sh` copies the library files from `node_modules` into `site/vendor/`.

## Hosting notes

- Every file in `site/` is text (html, css, js, txt). Spark 2.4.0 needs no separate `.wasm` or worker file: both are embedded in `vendor/spark.module.js` and started from in-memory addresses.
- `grep -rniE "localStorage|sessionStorage|indexedDB" site/` prints nothing.
- The page never calls `alert`, `confirm` or `prompt`. The word `alert(` does appear twice in the vendored libraries: in a documentation comment in `vendor/three.core.js` (line 2182) and inside Spark's `SparkXr` helper class in `vendor/spark.module.js` (line 14573), which this page never creates.
- In a sandboxed preview frame (opaque origin) the page says "VR is not available in this view. Open the page address directly in the Quest browser." and the flat run still works, provided the host lets the frame load the module scripts. A sandboxed frame without `allow-same-origin` loads `<script type="module">` and its imports with cross-origin rules, so the host must answer them with an `Access-Control-Allow-Origin` header. If it does not, the page shows "The page code did not load in this view" after six seconds. `tests/run-frame.mjs` shows both cases.

## What only a real Quest 3 can show

None of this was run on a headset. The tests prove the plumbing in headless Chromium with software rendering and with the IWER emulator. Unknown until Brandon runs it:

- Every frame rate. The software numbers here are seconds per frame and mean nothing for a Quest.
- Whether the Quest browser grants 90 Hz to `updateTargetFrameRate(90)`, and what `session.frameRate` and `supportedFrameRates` report.
- The default fixed foveation value on the headset (three.js r187 asks for 1; IWER reported 1), and whether switching it in S5 changes the picture or the frame rate with splats.
- The per-eye render size at render scale 1.0, and whether three.js picks an XRProjectionLayer there (IWER only offers XRWebGLLayer, so the projection-layer branch of the size and foveation code ran only on paper).
- Whether the 2m kitchen file (30 MB download, level-of-detail build in a worker, both the original and the level-of-detail set kept in memory) loads on the headset without the tab running out of memory. If it fails, stages S2 to S5 are skipped with the reason recorded.
- How long the level-of-detail build takes on the headset (the Spark docs say 1 to 3 seconds per million splats on desktop).
- How long Spark takes to swap splat sets between stages on the headset ("ready s" in the results).
- Whether the scale feels right (kitchen estimated from worktop height, snow street guessed), whether the floor meets the real floor, and whether the panel is comfortable to read.
- Controller mapping on real Touch Plus controllers (the code uses the standard xr-standard gamepad layout: thumbstick axes 2 and 3, A = button 4, B = button 5, trigger = button 0; verified against IWER's Quest 3 profile only).
- Whether shadows from the point light look right next to splats, and whether the mesh group sorts correctly against the splats in a real headset.
- Sharpness. That is the point of the free look.

## Manager's checks before publishing (Dec 1, 2026, about 9:30 PM MT)

- MEASURED: the storage search above prints nothing on the final files.
- MEASURED: the page loads and runs its code in the hosted preview (files load, the "VR is not available in this view" message shows, as expected inside a frame).
- Security review by a separate reviewer on the `site` folder: no blocking findings and no warnings. Notes only: a crafted link can show made-up results (they are labelled "restored from the page address"); a very long crafted link could slow the tab; the three sample splat files load without integrity checks (they are data, never run as code); the page sets no Content-Security-Policy. None was changed, so the published files are the tested files.
- Not published yet. Publishing waits for Brandon's answer to the address form in the manager chat. WebXR cannot run in the preview.

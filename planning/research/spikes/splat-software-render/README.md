# Splat software-render spike

Measures whether a Gaussian-splat scene can be drawn one exact frame at a time in headless Chromium with software WebGL (SwiftShader), and how long a frame takes.

Results are in RESULTS.md. Raw numbers are in out/*.json. Pictures are in out/*.jpg. Pictures of this test that show a vendor's sample splat are not in the public repo: NOT-IN-REPO.md names each one and says what it showed.

## Files

- package.json: pinned versions (three 0.187.0, @sparkjsdev/spark 2.4.0, playwright 1.65.2).
- download.sh: fetches the public sample splat files into splats/ (git-ignored).
- page.html: the test page (three.js scene, Spark renderer, red box, lights, drawFrame and readback functions).
- lib.mjs: static file server, browser launch flags, memory sampling.
- run.mjs: the runner (correctness, speed, variation).
- probe.mjs: quick look at one file from given camera positions.

## Commands

```
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install   # the Chromium build 1255 in ~/.cache/ms-playwright matches playwright 1.65.2; drop the variable to let Playwright download its own
bash download.sh
RES=1080 node run.mjs correctness                       # out/correctness.json and pictures
node run.mjs speed kitchen_500k kitchen_2m              # 12 frames each at 1920x1080 and 3840x2160 -> out/speed.json
FRAMES=5 RES=4k node run.mjs variation maxStdDev3 lod    # out/variation.json, 2 warm-up + 3 timed frames (add "default" to re-time the default too)
FRAMES=6 RES=4k node run.mjs speed lane_2m snow_street  # NOT run in this spike (time budget); the files are downloaded and ready
```

Environment variables: FRAMES is the number of frames per run (first 2 are warm-up, default 12). RES is "1080", "4k" or "1080,4k" (default both).

Run one job at a time. The software rasteriser uses all 4 cores.

`node summarize.mjs` prints the tables from out/*.json.

`node probe.mjs <file> <w> <h> '<json list of cameras>' '<box json or null>' <name>` gives a quick look at one file.

The runner writes full-size PNG files to out/ (git-ignored). They were deleted after the run. Only the 1600-pixel JPEG copies are kept.

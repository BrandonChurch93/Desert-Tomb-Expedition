# Breaking splat rooms: test

Question: can a room drawn as Gaussian splats (Spark 2.4.0 on three.js 0.187.0) be made to come apart for an escape scene: pieces falling, a hole left behind, pieces breaking up, mesh debris, cracks, sand and dust, a tremor, a tall object toppling.

Results and verdicts are in RESULTS.md. Pictures are in out/. Raw timings are in out/results.json.

Test material only. The room is the World Labs sample kitchen (500,000 splats, `rustic_kitchen_with_natural_light_500k.spz`). Its reuse licence has not been checked. Do not ship it or any picture made from it.

## Files

- page.html: the test page. One call, `window.drawFrame(p)`, draws one still from a full description `p` (camera, moving pieces, cracks, contact shadows, tremor, lamp, mesh blocks, stone backing, extra splats). The Spark `dyno` world modifier that does most of the work is `makeBreakModifier()` at the top.
- run.mjs: the shot list and the runner. Writes one JPEG per test (strips are the frames side by side) and out/results.json.
- sheet.mjs: contact sheet of all pictures with captions.
- cost.mjs: time per frame of each trick against the plain room, same view, median of repeats.
- shcheck.mjs: view-dependent colour check on snow-street.spz (the only file on disk that stores spherical harmonics): one box turned 90 degrees by the modifier route and by the second-mesh route, with a difference picture.
- shstrength.mjs: unfinished. Meant to show how strong the view-dependent colour of a file is (same view with spherical harmonics on and off). Both ways of switching it off gave an identical picture, so the tool proves nothing yet; its output is in dev/.
- probe.mjs: quick look at any frame description.
- lib.mjs: static server, browser launch, polite wait for other render jobs, vector maths, hand physics (`bodyAt`: free fall with spin, one bounce, rest flat).
- tools/spzmap.mjs, tools/hist.mjs: read the .spz file directly in Node (no rendering) to find floor, ceiling, walls and objects.
- tools/times.mjs: frame-time table from results.json. tools/fill.mjs: builds RESULTS.md from the text parts in dev/ and the numbers in out/. tools/view.mjs: cuts a strip into views for looking at.
- dev/: drafts at 960x540, probe pictures, logs, text parts of RESULTS.md.
- node_modules and splats are links to ../splat-software-render/ (Playwright 1.65.2, three 0.187.0, @sparkjsdev/spark 2.4.0, sharp). Nothing large is copied.

## Commands

```
node run.mjs                          # all final pictures: kitchen_500k, 1920x1080 per frame -> out/
node sheet.mjs                        # contact sheet -> out/
node cost.mjs                         # cost table -> out/cost.json            (W=960 H=540 N=2 OUT=dev for a quick one)
node shcheck.mjs                      # view-dependent colour check -> out/    (W, H, CAM, BOX as environment variables)
./dev/finals.sh                       # what was run for the delivered pictures: colour check at 960x540, then the finals in priority order (3b left out)
OUT=dev node shstrength.mjs            # unfinished: view-dependent colour on against off (W, H, CAM, FILE, DROP=1 as environment variables)
./dev/finals2.sh                      # second pass run for the delivered pictures: swap strip, cost table at 960x540, 3b, colour check at 1920x1080
node tools/fill.mjs                   # rebuild RESULTS.md from dev/*.md and the numbers in out/
W=960 H=540 OUT=dev node run.mjs      # draft size -> dev/
ONLY=1,3c node run.mjs                # only the listed tests, in that order (keys: 0 1 1r 2 3a 3b 3c 4 4s 5a 5b 6 6x 7a 7b 8)
FRAMES=2,4 ONLY=6 node run.mjs        # only some frames of a strip (drafts)
node sheet.mjs dev                    # contact sheet of the drafts
node tools/spzmap.mjs kitchen_500k    # point maps of the room -> dev/map_*.jpg
node tools/hist.mjs 1 0.8 1.5 0.02 -0.3 0.6 0.8 1.5 -2.6 -1.5   # histogram of splat heights in a box (finds the ceiling)
```

Run one job at a time. Headless Chromium draws with SwiftShader on the processor and uses all 4 cores. Flags: `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-webgl`. Between 9 PM and 10:55 PM Mountain Time each job first waits up to 60 seconds if another Chromium is rendering (`politeWait` in lib.mjs).

## Units

World units after turning the export 180 degrees about X. 1 unit is about 1.35 m (from ../quest-check-page/README.md). Gravity used: 9.81 / 1.35 = 7.27 units per second squared. Floor y = -0.99 on average (uneven, -1.07 to -0.94), ceiling y = 1.16, right wall x = 1.47 (tools/hist.mjs).

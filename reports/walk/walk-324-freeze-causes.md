# Order 324: what causes the freezes on the walk from Dig Camp to past the far door of the Hall of Pillars

Verdict: the freezes are shading-program links. 91 of the 102 frames over 100 ms (89.3 % of the long-frame time) are the frame waiting while the GPU process finishes linking a program that the room warm-up asked for about 0.3 s earlier. The game asks for 191 new programs during this 63.5 s of headset time, about 3 a second, and 101 of them are never drawn in this walk.

Written 7:08 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed, no fix was made, nothing was pushed to a build branch.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN, including what a program link costs there and on which frame it lands.
Every figure is MEASURED in this one call unless it says STATED or UNKNOWN. No paid sound call. Nothing published or deployed. Play it was not touched.

## What was run

- Build: origin/join/candidate-175-batch at d72bf34698a51064731fb6b3dc5000b4118686b4, unchanged. Tree on the machine checked file by file: 1,225 of 1,225 the same. Page assets/index-CONzhzpN.js, code hash 5426f5941a19. (The branch moved to ca43537d at 6:54 PM by the Joiner's Order 308; the order names d72bf346, so that is what ran.)
- ONE call: fc-01MB2ATFMV8CH82WD0SZGT2JG7, sent 7:00:28 PM, back 7:02:34 PM MT, limit 900 s. Tesla T4, driver 620.70.10, 4 CPUs, host 336 GiB. No second call.
- Walk: the W1 script of Mail 317, unchanged. Controllers, 8 of 8 steps, walk time 90.1 s, no set-back, no page error, planned end on Blade Bridge. Enter VR at 25.3 s; headset session 63.5 s; 2,473 frames; median frame 16.9 ms.
- Recording for the whole walk: a browser trace with CPU samples of the page's main thread (256,872 samples, one every 0.19 ms) and the GPU process's own events (categories devtools.timeline, v8, v8 CPU profiler, gpu, gpu.angle). 1,167,186 events, 200.9 MB of text, none unreadable, no data lost (store at most 7.9 % full). Also per-frame counters of new programs, textures and buffers, and a list of every link call with the material's name.
- Left off on purpose: tracing of every single GPU command. A tool test here showed it costs 3.7 to 4.2 µs per command against 0.06 to 0.14 without (MEASURED on local software drawing; a tool test, not a result), which would have changed the picture.
- No source maps exist in the build, so function names are the bundle's own.

## 1. Every frame over 100 ms, by cause

Each frame gets ONE bucket: the largest part of its time. 102 frames, 14,378 ms in all.

| Bucket | Frames | Sum of their lengths | Share of long-frame time |
|---|---|---|---|
| (a) shader/program compile or link | 91 | 12,843 ms | 89.3 % |
| (b) texture upload or image decode | 1 | 157 ms | 1.1 % |
| (c) geometry/buffer upload | 0 | 0 | 0 % |
| (d) model parse/decode | 0 | 0 | 0 % |
| (e) garbage collection | 0 | 0 | 0 % |
| (f) scene work in our own code | 8 | 1,145 ms | 8.0 % |
| (g) other/unknown | 2 | 234 ms | 1.6 % |

The same time split by part instead of by frame (a frame can hold several parts): (a) 10,863 ms, 75.5 %; (f) 1,954 ms, 13.6 %; (g) 1,472 ms, 10.2 %; (b) 185 ms, 1.3 %; (e) 46 ms, 0.3 %; (c) 2 ms. Part (g) here is mostly ordinary GPU-process work that runs next to a link in the same frame, and 117 ms of the test's own reading.

How bucket (a) shows itself:

- The page's main thread spends 11,965 ms of the 14,378 ms inside one call, `getParameter(COLOR_CLEAR_VALUE)`, which the headset emulator makes every frame. The call does nothing itself; it is the first point in the frame where the page must wait for the GPU process to catch up. Our own script takes 2,072 ms, garbage collection 46 ms.
- In those same frames the GPU process's main thread is busy 12,531 ms, and 10,834 ms of that is one function, `ProgramGL::postLinkJobImpl` (ANGLE finishing the link of a shading program on the driver). It is on the CPU the whole time, not waiting. 94 of the 102 long frames hold one or more of these (98 in all), at 90 to 229 ms each in the longest frames.
- Over the whole session that function runs 177 times for 12,356 ms, a mean of 69.8 ms a link.
- The page's own link call is cheap and comes earlier: a long frame ends a median 306 ms after the last link call (middle half 270 to 358 ms). Only 2 long frames have a link call inside the frame. So the cost never shows in the page's own shader timings; it is paid later, in the GPU process, and the next frame that needs an answer from the GPU process waits for it.

Where the links come from:

- The page calls `linkProgram` 157 times before Enter VR and 191 times during the session: 40, 36, 27, 29, 17, 35 and 7 in each 10 s. It never stops for the whole walk.
- 168 of the 191 go through the warm-up path (three.js `compileAsync`, the page then asks for the completion status), stepped by the warm-up queue in src/scene/roomWarmup.ts. In the build this is the bundle roomWarmup-DovBmbx9.js.
- Only 90 of the 191 are drawn at any time in this walk; 101 are never drawn. Never drawn are, for example, hero_tool_key_pbr, hero_tool_mask_neck_gorget, burial_granite, tomb_prop_offering_bowl_pbr, the scorpion_ materials, the arch_ and gallery_ materials. Those that are drawn are first drawn a median 8.5 s after their link call.
- All 191 are new source pairs; none repeats a program built before the session. 129 are the first of their material name, 62 are a further variant of a name already built (the differing switches are most often FLIP_SIDED 38, USE_MAP 16, fog 14). 121 of the 191 carry 14 point lights in the shader, 70 carry none.

The 11 frames not in bucket (a):

| Walk s | Place / state | ms | Bucket | What it is |
|---|---|---|---|---|
| 32.25 | Dig Camp / camp_arrival | 196.7 | (f) | the Blade Bridge room being built during the walk (bridge-D8zgNSfJ.js, our script 184 ms) |
| 33.91 | Dig Camp / camp_tools_taken | 204.7 | (f) | `buildKeyroomArea` (keyroom-DKcJBgJ1.js, our script 176 ms) plus a 109 ms link |
| 49.86 | Tomb Front / front_door_open | 167.3 | (f) | `buildGalleryArea` and the scorpion being built (scorpion-DNLAolu4.js, our script 155 ms) |
| 57.61 | Entry Ramp / ramp_past_trap | 105.4 | (f) | a walk over the scorpion's parts, 78 ms, plus a 42 ms link |
| 73.07 | Hall of Pillars / pillars_lit | 126.2 | (f) | `buildBurialArea` (burial-DNFqPYRy.js) |
| 76.07 | Hall of Pillars / pillars_lit | 100.7 | (g) | mixed: 36 ms waiting for the GPU process, 14 ms garbage collection, 27 ms our script; no one cause |
| 80.91 | Hall of Pillars / pillars_mirrors_aligned | 110.5 | (f) | `buildEscapeArea` (escape-BnsvYnwO.js) |
| 82.20 | Hall of Pillars / pillars_mirrors_aligned | 117.7 | (f) | the warm-up's own script (roomWarmup-DovBmbx9.js, functions st, Wo, Eo, Vo), 106 ms |
| 82.40 | Hall of Pillars / pillars_mirrors_aligned | 116.5 | (f) | `ensureNightObjects` and prebuild in lightCulling-DtC43MgC.js, 111 ms |
| 82.56 | Hall of Pillars / pillars_mirrors_aligned | 156.6 | (b) | the GPU process flushing a browser 2D drawing that feeds a texture (`RasterDecoderImpl::DoEndRasterCHROMIUM` 124.7 ms; 13 texture calls in the frame) |
| 89.44 | Blade Bridge / pillars_mirrors_aligned | 132.8 | (g) | the test's own end-of-walk `sessionReport` read, 117 ms. This is the measurer's cost, not the game's |

The room builds above run through the `deferUpload` queue (`enqueueHigh`). The full list of all 102 frames is at the end.

## 2. Frames over 250 ms

There are none in this run: the worst frame is 249.7 ms. So here are the six longest instead. In each, the page's top function by self time is the emulator's `getParameter` wait and the GPU process's top function is `ProgramGL::postLinkJobImpl`. Nothing first appears in these frames: 0 link calls, 2 or 3 small texture calls (5 KB), 0 to 9 small buffer calls (at most 11 KB). Which program was being linked is my matching by time (the last link call before the frame), so the names are STATED, not read from the GPU process.

| Walk s | Place / state | ms | Page waits for the GPU process | Our script | GPU process in link | Program linked (STATED) | Drawn in this walk |
|---|---|---|---|---|---|---|---|
| 41.64 | Dig Camp / camp_torch_lit | 249.7 | 242.5 | 5.0 | 228.8 (2 links) | bridge_far_door_gilded_built and bridge_far_door_reveal_stone | yes, first 5.4 s later |
| 43.85 | Tomb Front / front_canyon_entry | 243.6 | 236.8 | 5.7 | 222.8 | bk_sandstone_blocks | yes, first 3.2 s later |
| 76.93 | Hall of Pillars / pillars_lit | 243.0 | 231.5 | 10.4 | 214.1 | burial_granite | never |
| 83.92 | Hall of Pillars / pillars_mirrors_aligned | 231.1 | 191.7 | 36.8 | 185.5 (2 links) | an unnamed standard material and tomb_prop_offering_bowl_pbr | never |
| 75.92 | Hall of Pillars / pillars_lit | 223.3 | 192.7 | 27.1 | 182.8 | hero_tool_mask_neck_gorget | never |
| 40.64 | Dig Camp / camp_torch_lit | 214.4 | 206.5 | 6.7 | 178.6 | treasury_baked_pbr | yes, first 6.4 s later |

All six are MeshStandardMaterial programs with 14 point lights in the shader. In the frames at 83.92 and 75.92 s, 21 and 17 ms of "our script" is the test's own `sessionReport` read. Other page functions in these frames are all under 2 ms (three.js matrix and uniform code in GLTFLoader-CLZPl21i.js, `playShot` in index-CONzhzpN.js).

## 3. Top 3 places by long-frame time

| Place | Long frames | Sum | Worst | Dominant bucket |
|---|---|---|---|---|
| 1. Hall of Pillars | 43 | 6,072 ms | 243.0 ms | (a) link, 5,344 ms |
| 2. Dig Camp | 31 | 4,404 ms | 249.7 ms | (a) link, 4,002 ms |
| 3. Tomb Front | 14 | 1,990 ms | 243.6 ms | (a) link, 1,822 ms |

Then Entry Ramp 13 frames, 1,780 ms, (a) 1,674 ms; Blade Bridge 1 frame, 133 ms, the test's own read. Within the Hall of Pillars, the state pillars_lit (66.0 to 80.6 s) holds 30 frames and 4,268 ms, and pillars_mirrors_aligned (from 80.9 s, the far door) 12 frames and 1,693 ms.

## 4. Did the profiler change the picture?

| | This run, profiler on | W1 of Mail 317, profiler off |
|---|---|---|
| Frames over 100 / 250 / 500 ms | 102 / 0 / 0 | 103 / 5 / 0 |
| Frames over 200 ms | 10 | 12 |
| Worst frame | 249.7 ms, Dig Camp | 299.5 ms, Tomb Front |
| Sum of frames over 100 ms | 14,378 ms | 16,000 ms |
| Frames in the session, median | 2,473, 16.9 ms | 2,395, 16.9 ms |
| Page work per frame, median | 12.1 ms | 10.4 ms |
| Host | 336 GiB | 104 GiB |

These are two separate calls on two different kinds of host, so the columns are side by side only because the order asks for it. Plainly: I see no sign that the profiler changed the picture. The count over 100 ms is the same (102 against 103), the long frames sit in the same places and it added none that I can see. Its visible cost is about 1.7 ms more page work per frame at the median. The five frames over 250 ms of W1 did not come back (the longest here stop at 250), and with one walk on each host I cannot say whether that is the faster host or chance; W1 also had 10 long frames on Blade Bridge at the end, this run had 1. One long frame in this run, 132.8 ms at the very end, is the test's own read and is counted in the 102.

## 5. The one change I would try first (not made)

Stop feeding new programs to the GPU while the player walks: in the warm-up queue of src/scene/roomWarmup.ts (`EngineWarmupQueue`, the compile slice that calls `compileAsync` in the headset session), build the programs before Enter VR is allowed, behind the load screen, where 157 link calls are already made, and leave out those for rooms this far away, so that no link runs during play.

This is a suggestion from the measurements, not a tested fix. What I can not tell from here: how much longer the load would be, and whether a real Quest 3 pays for a link in the same way.

## How this fits the earlier finding (Orders 277 and 279)

That report found that the long frames name the emulator's `getParameter` read-back, and that turning the read-back off does not bring the frame sooner. This run agrees and adds what was missing: what the GPU process is doing while the page waits. It is finishing a program link.

## Files

- Report tools on this branch: tools/measure-494xa/fp324.mjs (reads the trace into per-frame figures), tools/measure-494xa/run-with-probe.mjs and probe.mjs (recording switches DTE_FP=1, DTE_CAUSE=1), tools/measure-494xa/fp-selftest.mjs (tool self-test), tools/measure-494xa/helpers-296/x324.py (makes every table in this report from the result file), helpers-296/walk324send.sh (the send).
- The result file (5.7 MB) and the pictures stay in the measurer's work folder, which git ignores.

## All 102 frames over 100 ms

"Page waits" is the page's main thread inside the emulator's read-back; "GPU link" is the GPU process's main thread inside program link code during the frame.

| walk s | place / state | ms | bucket | page waits for GPU ms | our script ms | GPU link ms | note |
|---|---|---|---|---|---|---|---|
| 27.61 | Dig Camp / camp_arrival | 177.8 | (a) | 154 | 22 | 98 | 1 link finished |
| 28.06 | Dig Camp / camp_arrival | 157.6 | (a) | 149 | 6 | 129 | 1 link finished |
| 28.44 | Dig Camp / camp_arrival | 138.2 | (a) | 128 | 6 | 93 | 1 link finished |
| 29.18 | Dig Camp / camp_arrival | 145 | (a) | 139 | 5 | 110 | 1 link finished |
| 29.5 | Dig Camp / camp_arrival | 120.2 | (a) | 111 | 8 | 86 | 1 link finished |
| 29.9 | Dig Camp / camp_arrival | 122 | (a) | 115 | 6 | 99 | 1 link finished |
| 30.49 | Dig Camp / camp_arrival | 115.7 | (a) | 108 | 6 | 99 | 1 link finished |
| 31.58 | Dig Camp / camp_arrival | 135.6 | (a) | 126 | 8 | 108 | 1 link finished |
| 31.91 | Dig Camp / camp_arrival | 123.3 | (a) | 115 | 6 | 105 | 1 link finished |
| 32.25 | Dig Camp / camp_arrival | 196.7 | (f) | 4 | 184 | 41 | 1 link finished |
| 32.36 | Dig Camp / camp_arrival | 108.8 | (a) | 84 | 18 | 79 | 1 link finished |
| 32.69 | Dig Camp / camp_arrival | 130 | (a) | 111 | 16 | 102 | 1 link finished |
| 33.05 | Dig Camp / camp_arrival | 140.3 | (a) | 116 | 21 | 109 | 1 link finished |
| 33.36 | Dig Camp / camp_arrival | 137 | (a) | 115 | 14 | 107 | 1 link finished |
| 33.91 | Dig Camp / camp_tools_taken | 204.7 | (f) | 7 | 176 | 109 | buildKeyroomArea |
| 34.77 | Dig Camp / camp_tools_taken | 113.9 | (a) | 108 | 5 | 103 | 1 link finished |
| 35.06 | Dig Camp / camp_tools_taken | 113.2 | (a) | 108 | 5 | 103 | 1 link finished |
| 35.37 | Dig Camp / camp_tools_taken | 119.5 | (a) | 110 | 7 | 102 | 1 link finished |
| 36.03 | Dig Camp / camp_torch_lit | 143.6 | (a) | 123 | 18 | 118 | 1 link finished |
| 36.35 | Dig Camp / camp_torch_lit | 120.9 | (a) | 112 | 8 | 98 | 1 link finished |
| 36.72 | Dig Camp / camp_torch_lit | 153.1 | (a) | 133 | 18 | 119 | 1 link finished |
| 37.05 | Dig Camp / camp_torch_lit | 137.6 | (a) | 119 | 16 | 115 | 1 link finished |
| 37.4 | Dig Camp / camp_torch_lit | 140.6 | (a) | 130 | 9 | 124 | 1 link finished |
| 38.03 | Dig Camp / camp_torch_lit | 135.6 | (a) | 117 | 17 | 99 | 1 link finished |
| 38.47 | Dig Camp / camp_torch_lit | 118.6 | (a) | 110 | 8 | 96 | 1 link finished |
| 39.05 | Dig Camp / camp_torch_lit | 104.2 | (a) | 86 | 6 | 81 | 1 link finished |
| 39.35 | Dig Camp / camp_torch_lit | 126.4 | (a) | 119 | 6 | 107 | 1 link finished |
| 39.7 | Dig Camp / camp_torch_lit | 111.8 | (a) | 104 | 7 | 98 | 1 link finished |
| 40.09 | Dig Camp / camp_torch_lit | 147.9 | (a) | 140 | 6 | 105 | 1 link finished |
| 40.64 | Dig Camp / camp_torch_lit | 214.4 | (a) | 206 | 7 | 179 | 1 link finished |
| 41.64 | Dig Camp / camp_torch_lit | 249.7 | (a) | 242 | 5 | 229 | 2 links finished |
| 42.0 | Tomb Front / front_canyon_entry | 130.8 | (a) | 122 | 7 | 113 | 1 link finished |
| 42.48 | Tomb Front / front_canyon_entry | 110.7 | (a) | 103 | 6 | 92 | 1 link finished |
| 42.95 | Tomb Front / front_canyon_entry | 124.4 | (a) | 118 | 5 | 110 | 1 link finished |
| 43.85 | Tomb Front / front_canyon_entry | 243.6 | (a) | 237 | 6 | 223 | 1 link finished |
| 44.2 | Tomb Front / front_canyon_entry | 110.8 | (a) | 104 | 6 | 98 | 1 link finished |
| 44.62 | Tomb Front / front_canyon_entry | 111.3 | (a) | 104 | 7 | 98 | 1 link finished |
| 44.93 | Tomb Front / front_canyon_entry | 110.3 | (a) | 103 | 6 | 93 | 1 link finished |
| 45.29 | Tomb Front / front_canyon_entry | 116.4 | (a) | 109 | 7 | 103 | 1 link finished |
| 46.02 | Tomb Front / front_canyon_entry | 116.7 | (a) | 109 | 6 | 103 | 1 link finished |
| 46.3 | Tomb Front / front_door_seal | 111.1 | (a) | 103 | 7 | 97 | 1 link finished |
| 46.78 | Tomb Front / front_door_seal | 209.1 | (a) | 202 | 6 | 190 | 2 links finished |
| 48.19 | Tomb Front / front_door_open | 114.9 | (a) | 104 | 10 | 90 | 1 link finished |
| 49.67 | Tomb Front / front_door_open | 212.4 | (a) | 202 | 10 | 184 | 1 link finished |
| 49.86 | Tomb Front / front_door_open | 167.3 | (f) | 4 | 155 | 0 | enqueueHigh |
| 55.84 | Entry Ramp / ramp_past_trap | 146.6 | (a) | 126 | 19 | 122 | 1 link finished |
| 56.19 | Entry Ramp / ramp_past_trap | 145.5 | (a) | 127 | 14 | 122 | 1 link finished |
| 56.88 | Entry Ramp / ramp_past_trap | 122.8 | (a) | 114 | 8 | 104 | 1 link finished |
| 57.28 | Entry Ramp / ramp_past_trap | 143.1 | (a) | 132 | 10 | 123 | 1 link finished |
| 57.61 | Entry Ramp / ramp_past_trap | 105.4 | (f) | 24 | 78 | 42 | Ko in scorpion |
| 57.72 | Entry Ramp / ramp_past_trap | 112.2 | (a) | 99 | 10 | 92 | 1 link finished |
| 58.15 | Entry Ramp / ramp_past_trap | 145.2 | (a) | 135 | 9 | 123 | 1 link finished |
| 58.57 | Entry Ramp / ramp_past_trap | 134.2 | (a) | 120 | 12 | 113 | 1 link finished |
| 59.01 | Entry Ramp / ramp_past_trap | 155.4 | (a) | 146 | 9 | 125 | 1 link finished |
| 59.49 | Entry Ramp / ramp_past_trap | 164 | (a) | 154 | 8 | 144 | 1 link finished |
| 59.9 | Entry Ramp / ramp_past_trap | 140.7 | (a) | 132 | 8 | 116 | 1 link finished |
| 60.34 | Entry Ramp / ramp_past_trap | 138 | (a) | 127 | 9 | 114 | 1 link finished |
| 60.74 | Entry Ramp / ramp_past_trap | 126.4 | (a) | 118 | 7 | 105 | 1 link finished |
| 62.05 | Hall of Pillars / pillars_entry | 111.8 | (a) | 104 | 7 | 89 | 1 link finished |
| 65.98 | Hall of Pillars / pillars_lit | 156.3 | (a) | 131 | 24 | 124 | 1 link finished |
| 66.31 | Hall of Pillars / pillars_lit | 130.1 | (a) | 122 | 7 | 108 | 1 link finished |
| 66.65 | Hall of Pillars / pillars_lit | 126.3 | (a) | 116 | 9 | 112 | 1 link finished |
| 67.0 | Hall of Pillars / pillars_lit | 127.3 | (a) | 119 | 6 | 107 | 1 link finished |
| 67.4 | Hall of Pillars / pillars_lit | 148.7 | (a) | 140 | 6 | 134 | 1 link finished |
| 67.78 | Hall of Pillars / pillars_lit | 142.8 | (a) | 135 | 7 | 128 | 1 link finished |
| 68.23 | Hall of Pillars / pillars_lit | 138.6 | (a) | 131 | 7 | 124 | 1 link finished |
| 68.57 | Hall of Pillars / pillars_lit | 128.1 | (a) | 122 | 5 | 108 | 1 link finished |
| 68.92 | Hall of Pillars / pillars_lit | 128 | (a) | 120 | 6 | 110 | 1 link finished |
| 69.25 | Hall of Pillars / pillars_lit | 130.9 | (a) | 122 | 8 | 114 | 1 link finished |
| 69.66 | Hall of Pillars / pillars_lit | 166.6 | (a) | 154 | 10 | 134 | 1 link finished |
| 70.03 | Hall of Pillars / pillars_lit | 145.2 | (a) | 135 | 9 | 128 | 1 link finished |
| 71.55 | Hall of Pillars / pillars_lit | 134 | (a) | 126 | 7 | 115 | 1 link finished |
| 72.23 | Hall of Pillars / pillars_lit | 128.3 | (a) | 119 | 8 | 110 | 1 link finished |
| 73.07 | Hall of Pillars / pillars_lit | 126.2 | (f) | 1 | 85 | 0 | buildBurialArea |
| 75.33 | Hall of Pillars / pillars_lit | 204.8 | (a) | 196 | 8 | 180 | 1 link finished |
| 75.92 | Hall of Pillars / pillars_lit | 223.3 | (a) | 193 | 27 | 183 | 1 link finished |
| 76.07 | Hall of Pillars / pillars_lit | 100.7 | (g) | 39 | 27 | 14 |  |
| 76.34 | Hall of Pillars / pillars_lit | 133 | (a) | 116 | 6 | 110 | 1 link finished |
| 76.93 | Hall of Pillars / pillars_lit | 243 | (a) | 232 | 10 | 214 | 1 link finished |
| 77.23 | Hall of Pillars / pillars_lit | 110.6 | (a) | 102 | 7 | 84 | 1 link finished |
| 77.59 | Hall of Pillars / pillars_lit | 122.4 | (a) | 111 | 10 | 103 | 1 link finished |
| 77.9 | Hall of Pillars / pillars_lit | 127.9 | (a) | 119 | 7 | 112 | 1 link finished |
| 78.21 | Hall of Pillars / pillars_lit | 122.8 | (a) | 112 | 8 | 104 | 1 link finished |
| 78.68 | Hall of Pillars / pillars_lit | 122.9 | (a) | 113 | 9 | 107 | 1 link finished |
| 79.23 | Hall of Pillars / pillars_lit | 173.8 | (a) | 165 | 8 | 154 | 1 link finished |
| 79.6 | Hall of Pillars / pillars_lit | 143 | (a) | 136 | 6 | 125 | 1 link finished |
| 79.92 | Hall of Pillars / pillars_lit | 121 | (a) | 114 | 5 | 102 | 1 link finished |
| 80.25 | Hall of Pillars / pillars_lit | 123.3 | (a) | 94 | 27 | 90 | 1 link finished |
| 80.56 | Hall of Pillars / pillars_lit | 138 | (a) | 131 | 5 | 112 | 1 link finished |
| 80.91 | Hall of Pillars / pillars_mirrors_aligned | 110.5 | (f) | 9 | 87 | 0 | buildEscapeArea |
| 82.2 | Hall of Pillars / pillars_mirrors_aligned | 117.7 | (f) | 4 | 106 | 0 | st in roomWarmup |
| 82.4 | Hall of Pillars / pillars_mirrors_aligned | 116.5 | (f) | 2 | 111 | 0 | ensureNightObjects |
| 82.56 | Hall of Pillars / pillars_mirrors_aligned | 156.6 | (b) | 131 | 22 | 0 |  |
| 83.1 | Hall of Pillars / pillars_mirrors_aligned | 118.7 | (a) | 69 | 42 | 65 | 1 link finished |
| 83.49 | Hall of Pillars / pillars_mirrors_aligned | 156.8 | (a) | 138 | 16 | 132 | 2 links finished |
| 83.92 | Hall of Pillars / pillars_mirrors_aligned | 231.1 | (a) | 192 | 37 | 186 | 2 links finished |
| 84.52 | Hall of Pillars / pillars_mirrors_aligned | 151.6 | (a) | 137 | 12 | 124 | 1 link finished |
| 85.13 | Hall of Pillars / pillars_mirrors_aligned | 145.9 | (a) | 134 | 10 | 121 | 1 link finished |
| 85.48 | Hall of Pillars / pillars_mirrors_aligned | 142.2 | (a) | 127 | 12 | 117 | 1 link finished |
| 85.8 | Hall of Pillars / pillars_mirrors_aligned | 113 | (a) | 102 | 10 | 89 | 1 link finished |
| 86.15 | Hall of Pillars / pillars_mirrors_aligned | 132.2 | (a) | 122 | 9 | 104 | 1 link finished |
| 89.44 | Blade Bridge / pillars_mirrors_aligned | 132.8 | (g) | 4 | 122 | 0 | the test's own sessionReport read |

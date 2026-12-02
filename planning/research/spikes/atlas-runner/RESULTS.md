# RESULTS: what was checked on 1 Dec 2026 (Mountain Time), without a key

No key existed. No paid task was run. No account was made. Nothing was pushed or deployed.

Labels: MEASURED (run tonight, files exist), STATED (a source says so, URL given), UNKNOWN (not checked yet).

## MEASURED tonight

Keyless calls to the real API (raw text in `measured/unauthenticated_posts.txt`):

- 9:11 PM: `GET https://api.atlas.worldlabs.ai/api/v2/health` answered HTTP 200 with `{"status":"ok","service":"marble-api-server","version":"543de63ea21e240751caa99f73ad6992e826e447"}`.
- 9:21 PM: one empty-body POST with no key to each task route. All five answered HTTP 401 with `{"message":"No API key found in request", ...}`: `tasks:images2PosedRGBD`, `tasks:atlasGenerate`, `tasks:atlasChisel`, `tasks:posedImages2Splats`, `tasks:splats2Mesh`. So all five routes exist and the key check comes before the body check.
- No other call was made to the Atlas API. The documentation pages were read and saved in `docs_cache/` and `schemas/` (fetched 9:08 to 9:09 PM).

Schema validation:

- Every request body the tool built was checked with `jsonschema` 4.26.0 against the OpenAPI request schema saved from the public reference page for that task: `01_pose` (images2PosedRGBD), `02_generate_A`, `03_generate_B` (atlasGenerate), `05_splat_refined` (posedImages2Splats), `06_mesh` (splats2Mesh). All PASS. The bodies are in `fixtures/ops/*.request.json`.
- `04_splat_draft` (posedImages2Splats with `refine: false`) FAILS the saved schema, as expected, because the schema does not list `refine`. With `--allow-undocumented-refine` the tool validates the body without that one field (PASS) and sends it with the field.
- The real first request, `runs/rt1/01_pose.request.json`, PASSES and is ready to send. Its dry-run output: estimated 0.002 dollars, ledger 0.000 of 10.00.

Dry run of the whole RT1 chain (`bash dryrun.sh`, log in `runs/dryrun/dryrun.log`, 9:26 PM, exit 0, about 20 seconds):

- It ran against `fixtures/mock_atlas.py`, a MADE-UP local stand-in written from the documentation. Every operation result in `fixtures/ops/*.op.done.json` and `runs/dryrun/` is made up. The stand-in's pictures are a ray-traced corridor and its splat is the sample kitchen. This proves the tool's own logic and file handling, not the service.
- prepare-picture: the accepted picture (2720x1530) was copied down to 1280x720 JPEG, 487,390 bytes, sent inline as base64. For the real run folder `runs/rt1` the original's SHA-256 was the same before and after (9:27 PM).
- pose: submit, then poll saw 404, then running, then done, and stopped only on `done`. Fetch wrote image, depth EXR, confidence PNG and `manifest.json`.
- Sending the same submit a second time reused the saved idempotency key and got the same operation back. No second operation.
- plan-views: 19 views (stage A 9, stage B 10) from the made-up pose (field of view 76.5 degrees, median depth 4.379, ring step 36 degrees, dolly 1.460). `plan.json`, `plan.svg`, `plan.png` written.
- generate A (estimate 0.150) and B (estimate 0.160): bodies valid, results fetched, 19 views with depth.
- sheet: `sheet.jpg` and `sheet_depth.jpg`, 2560x2020, 20 numbered frames, JPEG quality 92.
- splat-draft: refused without `--allow-undocumented-refine` (exit 2). Sent with it (estimate 0.50, worst case 5.00 held against the cap).
- splat-refined: refused without `--confirm-cost` (exit 7). Sent with `--confirm-cost 5.00`.
- mesh: estimate 0.50, fetched.
- refresh-urls wrote a refreshed operation file and the files downloaded again from the new URLs.
- Cap: a second refined run was refused (running estimate 6.312 + 5.000 would pass 10.00; exit 7).

Failure paths, against the stand-in (`measured/tool_*.txt`):

- Stand-in answering 401: `auth-check`, `submit` and `poll` each printed "no credential on this call (HTTP 401)" and exited with code 3. The ledger entry was marked rejected, not charged.
- Stand-in answering 422 for `refine`: the tool printed "STOP: the API rejected the 'refine' field ... Do NOT send a refined run in its place without a human decision ($5.00)" and exited with code 5. It sent nothing else.

No key handling in the code:

- A search of `atlas.py`, `rt1.py`, `camera.py`, `score/` and `dryrun.sh` for key, header and token names finds one line: a comment in `atlas.py` saying the wrapper adds the header. The only environment values read are `ATLAS_BASE_URL` and `ATLAS_LEDGER` (test overrides) and `HTTPS_PROXY` (read only to print a warning in `fetch`).

Camera maths (`python3 -m unittest test_camera`, output in `measured/camera_unit_tests.txt`):

- 14 tests pass. They include the documentation's own examples: fx 762 at 1280 wide is an 80 degree horizontal field of view; a 30 degree turn to the right is quaternion [0, -0.2588, 0, 0.9659]; the documented unprojection formula; the same camera written as rub and as rdf projects to the same pixels; the three.js projection matrix matches `project()`; the `setViewOffset` values for an off-centre principal point.

Camera conversion to three.js, proved with a mesh-only scene (`python3 score/box_test.py`, 9:41 PM, output in `measured/box_test.txt`, details in `score/out_boxtest/box_test.json`):

- Six flat-coloured boxes at known positions were drawn by three 0.187 in headless Chromium (SwiftShader) through the output of `camera.py to_three()`. The eight corners of each box were projected with `camera.py project()`, and the predicted outline was compared with the drawn pixels.
- Six cameras: centred; turned, tilted and rolled; off-centre principal point (cx 700.5, cy 331.25); fx not equal to fy with off-centre principal point; the same camera written as `rdf`; and 1280x720 intrinsics scaled to a 2720x1530 render. Each was drawn two ways: PerspectiveCamera with field of view, aspect and `setViewOffset`, and with the projection matrix set directly.
- All 12 PASS. Pixels where prediction and drawing disagree: 486 out of about 2.47 million box pixels, every one within 0.04 pixel of the predicted outline. Outline bounds agree within 1.0 pixel (the tolerance asked for was 1 pixel). The projection matrix three.js built differs from `camera.py` by at most 5.6e-17.
- A fault was found and fixed by this test: three.js `setViewOffset()` overwrites `camera.aspect` with full width over full height. When fx is not equal to fy that moved boxes by up to 18 pixels. The page now sets `aspect` again after `setViewOffset()`. The note is in `camera.py to_three()`.
- Whole test: 9.4 seconds.

Splats follow the same camera (`python3 score/offcentre_splat_test.py`, 9:44 PM, `measured/offcentre_splat_test.txt`):

- The sample kitchen splat (500,000 splats) was rendered with Spark 2.4.0 at 2720x1530 from one pose, once with a centred principal point and once with it moved by (+170, -85) pixels. The second picture equals the first shifted by exactly that much: mean difference 0.0001 on a 0 to 255 scale, largest 3, 0.034 percent of pixels differ. Without the shift the difference would be 45.
- The two ways of setting the camera gave identical pictures (largest difference 0).

Render and score on the sample kitchen splat (`score/score.py`, 9:42 PM, `measured/score_kitchen*.txt`):

- Run 1, `runs/score_kitchen_proof/`: kitchen splat, INVENTED camera (at the origin, looking along -Z, 70 degree field of view), and the Gallery of Kings picture as the picture. The picture has nothing to do with the kitchen, so the numbers mean nothing (mean difference 57.97); the run proves the chain and the sheet layout. `sheet.jpg` is 4144x1686: picture, render, the two at half strength, render 1 m to the right, render 2 m forward. The two sheets of runs 1 and 2 show the sample kitchen and are not in the public repo (NOT-IN-REPO.md); their `score.json`, `cameras.json` and `render_log.json` are.
- Run 2, `runs/score_kitchen_selfcheck/`: the same, with run 1's own render given as the picture. Mean difference 0.00, block SSIM 1.000. So two separate browser sessions draw the same pixels, and the overlay lines up exactly.
- Timings at 2720x1530, SwiftShader, 4 cores, no graphics card: splat load 0.7 s; each frame 5.9 to 7.5 s (sort 0.06 to 0.15 s, draw and read back 5.5 to 6.6 s, PNG 0.2 to 0.4 s); three frames 21.5 s; sheet 1.2 s; whole score step 23 to 24 s wall. Another agent's browser tests were starting and stopping on the same machine, so these may be a little slow.
- WebGL reported: WebGL 2.0, ANGLE Vulkan SwiftShader, maximum texture size 8192, drawing buffer 2720x1530.
- The kitchen splat is a Marble export and needed `--flip-x on`.
- The render step refuses to start while another Chromium is running (exit 8). MEASURED at 9:43 PM, when the other agent's browser was up; it ran once that browser had closed.
- Run 3, `runs/dryrun/score_draft/` (9:45 PM): the camera was read from frame 0 of the made-up pose operation with `--camera-op`, which is the path RT1 will use, and the dry run's `draft.spz` (the kitchen) was rendered from it. Three frames in 18.7 s, sheet written. The content is meaningless (made-up camera in an unrelated splat); the path works.

## STATED (from the sources, not checked against the live service)

- Limit of a single picture: "From a single image, a camera can turn about half the field of view, or move about a third of the typical depth, and still show mostly what the image showed. Beyond that, Atlas invents what the view shows." https://docs.atlas.worldlabs.ai/build-a-scene.md
- `atlasGenerate` returns depth inside the same call when there are at most 11 context frames and at most 32 targets; cameras that all share one position cannot return depth. https://docs.atlas.worldlabs.ai/atlas-generate.md
- Splat prices: refined 5,000 credits (5 dollars), draft 500 credits (0.50 dollars), failed runs free; draft about 30 seconds; refined 15 to 21 minutes for 2 to 32 views. https://docs.atlas.worldlabs.ai/posed-images-to-splats.md
- 1,000 credits per US dollar; "The task rate card can change. Use the current rate card shown in the platform". https://docs.atlas.worldlabs.ai/billing.md
- Other prices (pose 0.2 cents per picture; generated views 4 cents for the first and 0.8 cents for each further one, 5 cents and 1 cent with depth; mesh 50 cents) come only from an outside article, not from Atlas. https://charonhub.deeplearning.ai/amds-world-model-arrives/
- Operations: `done` is the only end signal; a 404 just after submit can be retried; operations are kept 30 days. https://docs.atlas.worldlabs.ai/operations.md
- Errors: 401 missing key, 402 credits, 409 idempotency key reused with another body, 422 body does not match, 429 rate. https://docs.atlas.worldlabs.ai/errors.md
- Cameras are camera-to-world, quaternion order XYZW, `rub` or `rdf`, pixel origin at the top-left corner, depth is planar z, the rub world is Y-up. https://docs.atlas.worldlabs.ai/cameras-and-posed-images.md
- "The SPZ file uses the same world as the cameras you submitted." https://docs.atlas.worldlabs.ai/scene-to-splats.md
- "To feed an output into the next task, send its `assetId`, not its `url`." The tool does this. https://docs.atlas.worldlabs.ai/assets.md

## Where the documents were unclear or disagreed

1. `refine`. The guide says "Draft, with `refine: false`: 500 credits ($0.50)" and "Set `refine` to `false` in the same request body as `posedFrames`" (https://docs.atlas.worldlabs.ai/posed-images-to-splats.md). The reference schema `PosedImages2SplatsRequest` lists only `webhookUrl`, `purgeContentOnOperationCompletion`, `prompt`, `enhancePrompt`, `regionOfInterest`, `posedFrames`, with `"additionalProperties": false`, yet its own `posedFrames` description says "(2 to 512 with refinement, or 2 to 32 with refine=false)" (https://docs.atlas.worldlabs.ai/api-reference/posed-images2-splats.md).
2. Draft output. The guide shows a result with `"draftSplat": {...}` and `"refinedSplats": {}`; the reference `PosedImages2SplatsResponse` schema lists only `refinedSplats` (same two URLs). `fetch` saves whichever is present.
3. URL lifetime. The assets page says a task output "`url` is a read URL that works for 24 hours", while `:createReadUrl` URLs last 15 minutes (https://docs.atlas.worldlabs.ai/assets.md). The `TaskAsset` schema only says the URL "expires". The tool fetches straight after poll and has `refresh-urls`.
4. One request or several. The guide says "Send one atlasGenerate request with the posed frames as `contextFrames`, 6 to 12 new cameras as `targetCameras`" and "Generate the views in one request. Atlas then decides the unseen parts of the scene once, for all of them", and also "To replace it or to cover a gap, send another request with the good views added to `contextFrames`" (https://docs.atlas.worldlabs.ai/build-a-scene.md). RT1 asks for 16 to 24 views in rings, which is more than "6 to 12". The tool defaults to two stages and offers `--stage all` for the single request.
5. Extra fields. `AtlasGenerateRequest` has no `additionalProperties: false`; the other request schemas do (https://docs.atlas.worldlabs.ai/api-reference/atlas-generate.md). A misspelt field there would pass validation silently.
6. Prompt enhancement price. 20 credits is listed under Studio tools (https://docs.atlas.worldlabs.ai/billing.md); nothing says whether API tasks with `enhancePrompt` pay it.
7. Rate limits. Submissions per minute and concurrent tasks both read "To be announced" (https://docs.atlas.worldlabs.ai/rate-limits.md).
8. Task prices. The Atlas documents give prices only for splats. The billing page sends the reader to the platform's rate card, which needs an account.

## UNKNOWN until the first real call

- Whether `refine: false` is accepted, and whether a draft is billed at 0.50 or silently runs refined at 5.00.
- Real prices for pose, generated views, depth, prompt enhancement and mesh.
- Scene units against metres. The score step's 1 m and 2 m moves assume 1 unit is 1 metre until measured (`--units-per-metre`).
- Rate limits and how many tasks may run at once.
- How long output URLs really last.
- Whether the pose result for an inline base64 picture returns an `assetId` for that picture (the tool needs one for later steps; if not, an upload step must be added).
- Whether a cancelled run is free.
- Whether the vault proxy needs a certificate bundle for Python `requests`. `auth-check` will show this for free.
- Whether an Atlas SPZ needs the 180 degree turn about X that Marble exports need in Spark. Default is off; `--flip-x on` is there.
- Channel name and compression of real depth EXR files.
- How long pose and generation take.
- Whether `GET /operations?pageSize=1` (used by `auth-check`) answers 200 with a fresh key that has no operations.

## Not finished

- No real Atlas task has run. Everything about the service's answers is from the documents or from the made-up stand-in.
- The boxes-first run with `atlasChisel` is described in README.md only. Missing pieces: an `upload` subcommand, a depth render of the blockout, and the request builder.
- `rt1.py` has no builder for a separate depth step, which would be needed only if a generate call had more than 11 context frames or more than 32 targets. The plan stays under both.
- If the real pose result has no `imageAsset` for the inline picture, `rt1.py generate` will stop with an error; the fix is to send the picture inline again as context frame 0.
- The score numbers (mean difference, PSNR, block SSIM) are simple whole-picture measures. No pass mark has been set; the sheet is the check.
- The score step does not try both splat orientations by itself; rerun with `--flip-x on` if the render is wrong.

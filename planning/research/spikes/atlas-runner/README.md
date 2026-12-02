# atlas-runner: the tool that runs RT1

Written 1 Dec 2026, Mountain Time. No key existed when this was written. Nothing here has talked to a paid Atlas task.

Labels used in this folder:

- MEASURED: it was run tonight and the files exist. See RESULTS.md.
- STATED: a source says so; the URL is given.
- UNKNOWN: nobody has checked yet.

## What is in the folder

- `atlas.py`: the API client. One subcommand per step. Contains no key handling of any kind.
- `rt1.py`: builds the request bodies for RT1 and the human-check pictures. Local only, no network.
- `camera.py`, `test_camera.py`: all camera maths in one place, with 14 unit tests.
- `score/score.py`, `score/render.mjs`, `score/page.html`: render a splat from the posed source camera and put it beside the accepted picture.
- `score/box_test.py`: proof that the camera conversion to three.js is right to within 1 pixel.
- `prices.json`: price estimates, each with a label and a source. Edit after the first real bill.
- `ledger.json`: created by the first real submit. Running estimate against a cap of 10.00 dollars.
- `schemas/`: the OpenAPI request and response schemas saved from the public reference pages, with URL and fetch time in `INDEX.json`.
- `docs_cache/`: copies of the public documentation pages that were read.
- `fixtures/`: a MADE-UP local stand-in for the API (`mock_atlas.py`) and made-up finished operations (`ops/`).
- `dryrun.sh`: runs the whole RT1 chain against the stand-in.
- `runs/dryrun/`: output of that dry run. `runs/rt1/`: the real RT1 run folder, with the first request already built.
- `measured/`: raw text of the keyless checks made tonight.

## Wrapped and unwrapped

- Wrapped means: `pplx credentials run <handle> -- python3 atlas.py <subcommand> ...`. The wrapper's proxy adds the key for `api.atlas.worldlabs.ai` only.
- Wrapped subcommands (they talk to the Atlas API): `auth-check`, `submit`, `poll`, `refresh-urls`, `cancel`.
- Unwrapped subcommands (never wrap these): `health`, `fetch`, `ledger`, `submit --dry-run`, everything in `rt1.py`, everything in `score/`.
- `fetch` downloads from signed URLs on another host. It warns if it sees a proxy in the environment.
- A wrapped subcommand run without the wrapper prints "no credential on this call (HTTP 401)" and exits with code 3. Nothing is charged.
- Exit codes: 0 ok; 2 operation failed or request invalid; 3 no credential; 4 timeout; 5 other HTTP or transport error; 6 download URL expired; 7 spend guard refused; 8 (render only) another browser is running.

## RT1, exact commands in order

Run everything from this folder. `<handle>` is the vault handle of the Atlas key. The run folder is `runs/rt1`.

Already done tonight (MEASURED, local, free): the accepted picture was copied down to `runs/rt1/picture_1280x720.jpg` (487,390 bytes; the original was not touched) and the first request `runs/rt1/01_pose.request.json` was built and passed schema validation. To redo them:

    python3 rt1.py prepare-picture --run runs/rt1 --picture "/home/user/workspace/repos/Desert-Tomb-Expedition/references/drafts/scene-round-3/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png"
    python3 rt1.py pose --run runs/rt1

Step 0. Free credential check. Wrapped. Cost 0 (a list read; STATED that only tasks are priced, https://docs.atlas.worldlabs.ai/billing.md). A few seconds. Writes nothing.

    pplx credentials run <handle> -- python3 atlas.py auth-check

Step 1. Pose the picture (`images2PosedRGBD`). Estimated 0.002 dollars (STATED, outside source only: https://charonhub.deeplearning.ai/amds-world-model-arrives/). Time UNKNOWN, expected under a minute.

    pplx credentials run <handle> -- python3 atlas.py submit images2PosedRGBD --request runs/rt1/01_pose.request.json --out runs/rt1/01_pose.op.json
    pplx credentials run <handle> -- python3 atlas.py poll runs/rt1/01_pose.op.json
    python3 atlas.py fetch runs/rt1/01_pose.op.done.json --out runs/rt1/pose

- Writes `01_pose.request.json.idem.json` (the saved idempotency key), `01_pose.op.json`, `01_pose.op.done.json`, and in `pose/`: `frame_000_image.jpg`, `frame_000_depth.exr`, `frame_000_confidence.png`, `manifest.json`.
- If the submit is interrupted, run the same submit line again. It reuses the saved key, so no second operation starts.

Step 2. Plan the views. Unwrapped, local, free, seconds.

    python3 rt1.py plan-views --run runs/rt1

- Writes `plan.json`, `plan.svg`, `plan.png`.
- HUMAN CHECK 1 (after the plan): open `runs/rt1/plan.png`. Check that no camera sits inside a wall, that the count is 16 to 24, and that the field of view and the median depth printed on it look sane for the picture. Scene units against metres are UNKNOWN at this point; the plan steps are in fractions of the median depth, so they do not depend on it.

Step 3. Generate the views with depth (`atlasGenerate`, `returnDepth` true). Two requests. Stage A is the 9 views inside the single-picture limit; stage B is the rest, with the picture plus the stage A views as context (11 context frames at most, so depth stays inside the call). Estimated 0.15 dollars for A and 0.16 for B on the dry-run plan (STATED, outside source only, same URL as step 1; includes 0.02 per request for prompt enhancement, which is STATED for Studio and UNKNOWN for the API, https://docs.atlas.worldlabs.ai/billing.md). Time UNKNOWN.

    python3 rt1.py generate --run runs/rt1 --stage A
    pplx credentials run <handle> -- python3 atlas.py submit atlasGenerate --request runs/rt1/02_generate_A.request.json --out runs/rt1/02_generate_A.op.json
    pplx credentials run <handle> -- python3 atlas.py poll runs/rt1/02_generate_A.op.json
    python3 atlas.py fetch runs/rt1/02_generate_A.op.done.json --out runs/rt1/genA
    python3 rt1.py generate --run runs/rt1 --stage B
    pplx credentials run <handle> -- python3 atlas.py submit atlasGenerate --request runs/rt1/03_generate_B.request.json --out runs/rt1/03_generate_B.op.json
    pplx credentials run <handle> -- python3 atlas.py poll runs/rt1/03_generate_B.op.json
    python3 atlas.py fetch runs/rt1/03_generate_B.op.done.json --out runs/rt1/genB

- Writes the request, operation and finished-operation files, and `genA/`, `genB/` with one image, depth EXR and confidence PNG per view plus `manifest.json`.
- The Atlas guide prefers one request for all views (see RESULTS.md, unclear point 4). To follow it instead, use `--stage all` (files `02_generate_all.*`, folder `genAll/`). Stage B's context can be narrowed with `--context 0,1,2`.
- Useful switches: `--prompt "..."`, `--no-enhance`, `--seed 42`.

Step 4. Contact sheet. Unwrapped, local, free, seconds.

    python3 rt1.py sheet --run runs/rt1 --depth

- Writes `sheet.jpg` (JPEG quality 92, every frame numbered; 0 is the accepted picture) and `sheet_depth.jpg`.
- HUMAN CHECK 2 (after the sheet): open `runs/rt1/sheet.jpg`. Note the numbers of the views to keep. Frame 0 must always be kept.

Step 5. Draft splat (`posedImages2Splats` with `refine: false`). Estimated 0.50 dollars (STATED: https://docs.atlas.worldlabs.ai/posed-images-to-splats.md), about 30 seconds (STATED, same page). The spend guard counts it at the worst case of 5.00 until the bill says otherwise, because whether the field is honoured is UNKNOWN.

    python3 rt1.py splat-draft --run runs/rt1 --keep 0,1,2,3,4,5,6
    pplx credentials run <handle> -- python3 atlas.py submit posedImages2Splats --request runs/rt1/04_splat_draft.request.json --out runs/rt1/04_splat_draft.op.json --allow-undocumented-refine
    pplx credentials run <handle> -- python3 atlas.py poll runs/rt1/04_splat_draft.op.json
    python3 atlas.py fetch runs/rt1/04_splat_draft.op.done.json --out runs/rt1/draft
    python3 score/score.py --spz runs/rt1/draft/draft.spz --camera-op runs/rt1/01_pose.op.done.json --picture "/home/user/workspace/repos/Desert-Tomb-Expedition/references/drafts/scene-round-3/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png" --out runs/rt1/score_draft

- Replace the `--keep` list with the numbers chosen at check 2.
- `--allow-undocumented-refine` is needed because the request schema does not list `refine` (see RESULTS.md, unclear point 1). Without the switch the tool refuses to send.
- If the API answers 422 for that field, the tool prints STOP and exits with code 5. It does not send a refined run. That is a human decision worth 5.00 dollars.
- The score step is unwrapped and local. It takes about 1 to 2 minutes (MEASURED on the sample splat, see RESULTS.md). It writes `score_draft/sheet.jpg`, `overlay_full.jpg`, three full-size renders, `score.json`.
- If the render is black or upside down, run the score line again with `--flip-x on` (UNKNOWN whether Atlas splats need it; the documents say they share the camera world).
- HUMAN CHECK 3 (after the draft): open `runs/rt1/score_draft/sheet.jpg`. Panel 3 is the picture and the render at half strength each. Decide whether to pay for the refined run.

Step 6. Refined splat. Estimated 5.00 dollars (STATED: same page), 15 to 21 minutes for 2 to 32 views (STATED: same page). Failed runs are free (STATED: same page).

    python3 rt1.py splat-refined --run runs/rt1 --keep 0,1,2,3,4,5,6
    pplx credentials run <handle> -- python3 atlas.py submit posedImages2Splats --request runs/rt1/05_splat_refined.request.json --out runs/rt1/05_splat_refined.op.json --confirm-cost 5.00
    pplx credentials run <handle> -- python3 atlas.py poll runs/rt1/05_splat_refined.op.json
    python3 atlas.py fetch runs/rt1/05_splat_refined.op.done.json --out runs/rt1/refined
    python3 score/score.py --spz runs/rt1/refined/<largest refined file>.spz --camera-op runs/rt1/01_pose.op.done.json --picture "<same picture path>" --out runs/rt1/score_refined

- Any call estimated above 1.00 dollar is refused without `--confirm-cost` and the amount.
- The fetch names the files `refined_<count>.spz`; `manifest.json` lists them.

Step 7 (optional). Collision mesh (`splats2Mesh`). Estimated 0.50 dollars (STATED, outside source only, same URL as step 1). Time UNKNOWN.

    python3 rt1.py mesh --run runs/rt1 --splat-op runs/rt1/05_splat_refined.op.done.json
    pplx credentials run <handle> -- python3 atlas.py submit splats2Mesh --request runs/rt1/06_mesh.request.json --out runs/rt1/06_mesh.op.json
    pplx credentials run <handle> -- python3 atlas.py poll runs/rt1/06_mesh.op.json
    python3 atlas.py fetch runs/rt1/06_mesh.op.done.json --out runs/rt1/mesh

Any time:

    python3 atlas.py ledger
    python3 atlas.py submit <task> --request <file> --out <file> --dry-run
    pplx credentials run <handle> -- python3 atlas.py refresh-urls runs/rt1/<name>.op.done.json
    pplx credentials run <handle> -- python3 atlas.py cancel runs/rt1/<name>.op.json

- `ledger` prints every call with its estimate and the running total. The numbers are estimates, not bills.
- `--dry-run` prints the body summary, the validation result and the cost, and sends nothing.
- `refresh-urls` is for when `fetch` exits with code 6 (URL expired). It writes `<name>.op.refreshed.done.json`; fetch that file.

Estimated total for RT1 with one draft and one refined run: about 6.3 dollars with the mesh, about 5.8 without (estimates; the dry-run plan had 19 views).

## What changes for a boxes-first run with atlasChisel

Described only. `rt1.py` does not build this yet. `atlas.py submit atlasChisel` already works: the schema is saved, validation runs, and the price entry exists (UNKNOWN, assumed equal to `atlasGenerate` with depth).

- The starting point changes from the picture to a blockout. The room is laid out as boxes in metres in three.js, so the scale and the walkable floor are known before anything is paid for.
- Step 1 (pose) is no longer the source of the cameras. The cameras come from the blockout, converted with `camera.py` (the reverse of `to_three`). The accepted picture is still posed once if it is to be used as an appearance reference.
- Each target camera must be 1280x720 and needs a depth picture of the blockout from that camera: planar depth along the optical axis, in the same units as the camera positions, sky marked as no surface (STATED: https://docs.atlas.worldlabs.ai/atlas-chisel-tutorial.md, "Chisel requires 1280 x 720 depth rasters and target cameras"). `score/render.mjs` already draws boxes from an exact camera at any size; it would need a depth material and an EXR or log-depth PNG writer added.
- Depth files are uploaded first as assets (`POST /assets`, inline base64 under 10 MiB) and referenced by `assetId`. That is one more wrapped subcommand (`upload`) to add to `atlas.py`; the `createAsset` schema is already saved.
- Step 3 becomes `atlasChisel` in place of `atlasGenerate`. Required fields are `targetFrames` and `prompt` (MEASURED from the saved schema). Each target frame carries `camera` and `depth.depthAsset` (linear EXR) or `depth.logDepthAsset` with `zMin` and `zMax`. The tutorial says to start with `contextFrames: []`; the accepted picture can go in as `styleReferenceImageAsset`, or as a posed context frame if it has been posed into the blockout's world. Set `returnDepth` true so the outputs can go to the splat step.
- `voxelSize` is in normalised scene units, not metres (STATED in the schema description), so leave it out for the first run.
- Steps 4 to 7 (sheet, draft, refined, mesh) and the score step stay the same.
- The score step gains a second check: the box corners projected with `camera.py` should land on the same features in the splat render, which tests scale directly.
- Because the cameras are ours, the single-picture limit no longer shapes the plan; the limit that matters is the one on context frames and targets per call.

## Tests that can be rerun without a key

    python3 -m unittest test_camera
    bash dryrun.sh
    python3 score/box_test.py
    python3 score/offcentre_splat_test.py
    python3 score/score.py --spz ../splat-software-render/splats/kitchen_500k.spz --invent-camera "0,0,0;0,0,-1;70" --flip-x on --picture "<any 16:9 picture>" --out runs/score_kitchen_proof

- `dryrun.sh` talks only to the made-up stand-in on 127.0.0.1 and uses its own ledger.
- The three `score/` tests open one headless Chromium each, one after another, and refuse to start while another Chromium is running (`--force` overrides).
- The renderer reuses `../splat-software-render/node_modules` (three 0.187.0, Spark 2.4.0, Playwright 1.65.2). Nothing was installed for it.
- For three.js code elsewhere: `setViewOffset()` overwrites `camera.aspect`; set `aspect` again afterwards (MEASURED, see RESULTS.md).

## Rules the tool keeps

- No key is read, set, stored or sent by any file here.
- Every submit writes the ledger entry and the idempotency key before the call.
- The cap is 10.00 dollars (`python3 atlas.py ledger --set-cap <amount>` changes it).
- Request bodies are validated against the saved OpenAPI schema before sending. A body that fails is not sent.
- The accepted picture is only ever read.

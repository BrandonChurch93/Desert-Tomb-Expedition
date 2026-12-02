# Hero mesh test

A one-evening research test (1 December 2026) for Desert Tomb Expedition and Swamp Temple Expedition.

Question: can a free, public, no-account image-to-3D demo turn our approved pictures into hero-quality meshes?

Result in one line: only one untextured mesh could be made before the free allowance ran out, and it scores 3 of 10. Read RESULTS.md.

## What is here

- RESULTS.md: summary table, scores, findings, tool and licence log, what could not be tested.
- recipes.md: the exact prompt and settings for every picture, mesh and render.
- inputs/: read-only copies of the approved scene pictures and design studies used.
- isolated/: single-object pictures on plain grey made for the 3D models (three-quarter views, four-view sheets, cut views).
- meshes/: king-hunyuan21-shape.glb, the only mesh generated. Not in the public repos.
- renders/: nine 1920x1080 clay renders of the king mesh and three 3840x2160 comparison sheets. The nine clay renders and the king's comparison sheet show the mesh made with Tencent Hunyuan3D 2.1 and are kept outside the public repos; NOT-IN-REPO.md names each one and says what it showed. The scorpion and idol sheets show our own pictures only and are in the repos.
- work/: scripts, logs, API listings, saved licence and source files, and the local install (Python venv, node_modules, headless Chromium). About 1.1 GB, almost all of it the reinstallable install.

## Scripts in work/

- api.py: prints a Space's API with gradio_client.
- run_trellis2.py: anonymous TRELLIS.2 call (preprocess, generate, export GLB).
- run_hunyuan.py: anonymous Hunyuan3D shape plus texture call, single view or four views.
- run_hy_shape.py: anonymous Hunyuan3D shape-only call.
- render/page.html, render/render.mjs: three.js renderer driven by Playwright. Run from work/render with `PLAYWRIGHT_BROWSERS_PATH=$PWD/browsers node render.mjs king.json`.
- sheet.py: builds the comparison sheets from sheet-*.json.
- log-*.json: one log per call, including the exact refusal messages.

## Rules followed

- No accounts, sign-ups, tokens, keys or payments for 3D generation. No attempt to get round the quota.
- The isolated pictures were made with Nano Banana Pro through the generate_image tool, which is billed through Perplexity Computer.
- Originals under repos/ were only read and copied.
- Nothing was committed, pushed or published.
- These outputs are tests and are not for shipping.

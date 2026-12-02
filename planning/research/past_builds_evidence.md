# Past builds: what they show about making a world match its pictures

Collected by the Desert/Swamp VR manager on December 1, 2026, about 8:00 PM MT, from Brandon's own repos and notes. Labels: MEASURED (measured in that project), STATED (written in that project's log or documents), UNKNOWN.

## The Carcass (closest comparison: realistic places with creatures, three.js, 4K film drawn frame by frame)

Source: [The Carcass progress log](https://github.com/BrandonChurch93/The-Carcass-Perplexity/blob/main/kit/PROGRESS.md) and [architecture](https://github.com/BrandonChurch93/The-Carcass-Perplexity/blob/main/kit/05-ARCHITECTURE.md), read December 1, 2026.

- Route used: every landscape, rock, plant and creature was shaped by code in three.js on WebGL2 (for example 12 rock shapes at six levels of 20 to 20,480 triangles), with generated pictures only as references and material sheets. STATED.
- Result: the film stayed below the bar. Fresh judges looked at all 35 judged frames at 3840 x 2160 and "every one stands at 4 to 6 of 10 against a floor of 7"; the first looks at wave 5 gave 4 to 6.5. Brandon accepted on December 1 that it is below the bar. STATED.
- What the eye found wrong, in the builder's words: "backgrounds that look flat and grounds that lack detail", "smooth walls like clay", growth that "repeats like rows of palms", "even ledges like stairs", creatures "smooth as clay". STATED.
- Effort: four 24-hour clock periods used and a fifth running on December 1 (my reading of the log's "fourth continuation"). STATED.
- Speed in the cloud: one 4K frame at the final tier took 104.6 s and 226.7 s in software on a 4-core machine. MEASURED there. 1080p final frames took 34.4 to 56.3 s. MEASURED there.
- Speed on Brandon's PC (NVIDIA RTX 5080, driven by Claude Code): 1.09 to 1.10 s a frame at 4K, the whole 11,861-frame film in about 3.6 hours. STATED there.
- Frames drawn in software are not identical to the PC's frames, so the two cannot be mixed in one film. STATED there.
- A frame must depend only on its number. A hidden dependence on the frame before (instanced rocks that did not recompute their bounds) passed the determinism check and was found late. MEASURED there.
- Hosting: a published site of 497 MB was accepted. MEASURED there.
- No image-to-3D model in the workspace tool list (November 24). MEASURED there.
- Up to 14 helper machines drew frames in parallel. MEASURED there.

## Character Creator

Source: knowledge notes and [reference notes](https://github.com/BrandonChurch93/Character-Creator-Perplexity/blob/main/references/drafts/NOTES.md) (private repo).

- Headless Blender ran on a cloud machine (MakeHuman through MPFB 2, export to GLB for three.js r180). STATED.
- One image-to-3D output was tried (TripoSR) and rejected: static, no rig, smeared face. That says nothing about newer generators. STATED.
- The pipeline works, but faces read waxy and hair heavy. A working pipeline is not a quality pass. STATED.

## Cyberpunk Car Showcase

- No found model met the licence rule, so the car was shaped by code. STATED.

## Rendering study (November 19, 2026)

- No graphics card in the cloud machines. About 1.3 s a frame for a 200,000-triangle lit and shadowed scene at 1920x1080 in software. MEASURED.

## This manager's machine (December 1, 2026, 7:54 PM MT)

- 4 cores, 7 GB memory, 25 GB disk, no graphics card, Chromium 1255 present, no Blender installed, ffmpeg 8.0.1, Node 20.20.2, Python 3.14.8 with onnxruntime 1.32.0. MEASURED.

## Rules that bind the route (studio-workflow, kit template)

- Third-party files: "Only public domain, CC0, or commercial-use licences for these deliverables. No ripped assets, uncleared paid packs, or real brands/logos." Every external file is logged with URL, licence, credit and date before use. STATED ([kit template, 06-ASSETS](https://github.com/BrandonChurch93/studio-workflow/blob/main/kit-template/kit/06-ASSETS.md), private repo).
- Output terms of every generation tool are logged in Phase 0. Every loaded asset has a text recipe that can rebuild it. STATED (same file).
- GitHub blocks files over 100 MiB and warns above 50 MiB. STATED ([GitHub documentation](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)).
- The 4K Recorder asks a page for one exact frame at a time; every moving thing must be set from the frame number. STATED (film-finish skill).
- Both project repos are public and already hold 470 MB (Swamp) and 444 MB (Desert) of pictures. MEASURED December 1, 7:54 PM MT.

## What this means for the two expeditions

- The bar here is higher than The Carcass (a viewer "shocked that it's possible that this was made with AI") and the camera walks through the places, so flat backgrounds and smooth ground would show more, not less.
- Shaping the worlds by code alone has been tried at length and stayed below the bar. The surfaces of these worlds have to come from generated or captured data: a world or model generated from the approved pictures, or scanned free assets, with code only for layout, motion, light and play.
- The film can be drawn on Brandon's PC or Mac at about a second a frame, so the film version is not held to what software drawing can do, as long as the cloud machines can still draw checks at reduced size.

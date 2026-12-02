# Hero mesh test: results

Date: 1 December 2026 (evening, Boise). Sandbox clock: 2 December, 03:23 to 03:40 UTC.

Question: how good a mesh does a free, public, no-account image-to-3D demo make from our approved pictures, judged for a hero object filmed in 4K from 1 to 2 metres?

Short answer: the free no-account route produced one untextured mesh (the king statue) and then shut. That one mesh scores 3 of 10. No textured mesh, no scorpion mesh and no idol mesh could be made, so most of the question is still UNKNOWN.

Labels: MEASURED = I ran it and the file or log is in this folder. STATED = a source says so, URL given. UNKNOWN = not tested or not found.

## Summary table

| Subject | Tool | Result | Triangles | Texture | Score out of 10 | Label |
|---|---|---|---|---|---|---|
| King statue | Tencent Hunyuan3D 2.1, shape only | Mesh made | 538,720 | None (no UVs, no material) | 3 (shape alone) | MEASURED |
| King statue | Tencent Hunyuan3D 2.1, with texture | Refused: asks for 270 s of GPU | none | none | no score | MEASURED (refusal) |
| King statue | Microsoft TRELLIS.2 (1536 and 1024) | Refused: quota | none | none | no score | MEASURED (refusal) |
| Giant scorpion | Tencent Hunyuan3D 2.1, shape only | Refused twice: runs limit | none | none | no score | MEASURED (refusal) |
| Giant scorpion | Any textured tool | Not reached | none | none | no score | UNKNOWN |
| Jade idol | Any tool | Not reached | none | none | no score | UNKNOWN |

Scores against the bar (aim 9, nothing under 7):

- King statue, shape only: 3. Fails.
- King statue, textured: no score. UNKNOWN.
- Giant scorpion: no score. UNKNOWN.
- Jade idol: no score. UNKNOWN.

## Three most important findings

1. The free no-account route cannot run this test. MEASURED: one 60 second GPU job was allowed for the whole evening. TRELLIS.2 never started, the Hunyuan3D 2.1 texture step never started, and every call after the first success returned "You have exceeded your ZeroGPU runs limit". STATED: Hugging Face gives unauthenticated users 2 minutes of GPU a day ([ZeroGPU docs](https://huggingface.co/docs/hub/en/spaces-zerogpu)). Every well-known image-to-3D demo I checked runs on that same shared allowance.
2. The one mesh that was made is a rough base shape, not a hero object. MEASURED: outline and proportions of the king are right from a few metres, but at 1 m the face has no eyes and a smeared mouth, the hands are fingerless lumps, the three crown plumes are fused into one mass, and the collar ribbing and headband beads are gone. This is geometry only; texture quality is UNKNOWN.
3. Both first-choice tools carry a licence flag that needs a proper read before any real use. STATED: the Hunyuan3D 2.1 licence does not apply in the EU, UK and South Korea and forbids using or displaying outputs there ([licence text](https://huggingface.co/tencent/Hunyuan3D-2.1/blob/main/LICENSE)); a public WebXR page is visible in those places. STATED: TRELLIS.2 is MIT, but it depends on nvdiffrast and nvdiffrec, which have their own licences ([TRELLIS.2 README](https://github.com/microsoft/TRELLIS.2)), and both of those say non-commercial use only ([nvdiffrast](https://github.com/NVlabs/nvdiffrast/blob/main/LICENSE.txt), [nvdiffrec](https://github.com/NVlabs/nvdiffrec/blob/main/LICENSE.txt)). Whether that reaches the exported GLB is UNKNOWN.

## What was run, in order

All calls were anonymous, through gradio_client 2.7.2, with no token, account or key. Each Space's API was read with view_api() first (saved in work/api-1.txt, api-2.txt, api-3.txt).

1. Microsoft TRELLIS.2, king, resolution 1536, decimation 500,000, texture 4096. The background removal step ran (no GPU needed). The generation step was refused. Exact message: "You have exceeded your ZeroGPU quota (120s requested vs. 180s left). Try again in 23:59:57. Authenticate with a Hugging Face token for more quota - https://huggingface.co/settings/tokens". MEASURED. Log: work/log-king-trellis2-r1536-attempt1.json.
2. Tencent Hunyuan3D 2.1, king, shape plus texture (/generation_all), steps 50, octree 512. Refused. Exact message: "The requested GPU duration (270s) is larger than the maximum allowed. Subscribe to Hugging Face PRO to allow GPU tasks up to 40 min - https://huggingface.co/subscribe/pro?from=ZeroGPU". MEASURED. Log: work/log-king-hunyuan21.json.
3. Microsoft TRELLIS.2, king, resolution 1024. Refused with the same quota message, reading "120s requested vs. 179s left" and "Try again in 23:58:12". I saw this in the session, but its log file was overwritten by step 5, so there is no file for it. Treat the wording of this one message as not on file.
4. Tencent Hunyuan3D 2.1, king, shape only (/shape_generation, asks for 60 s), steps 50, octree 512. Worked. 66 s of generation. MEASURED. File: meshes/king-hunyuan21-shape.glb. Log: work/log-king-hunyuan21-shape.json.
5. Microsoft TRELLIS.2 again, king, resolution 1024 (03:30 UTC). Refused with a new message: "You have exceeded your ZeroGPU runs limit. Authenticate with a Hugging Face token for more quota - https://huggingface.co/settings/tokens". MEASURED. Log: work/log-king-trellis2-r1024.json.
6. Tencent Hunyuan3D 2.1, scorpion, shape only. Refused twice, same "runs limit" message both times. Both logs are stamped 03:35 UTC, about five minutes after step 5. MEASURED. Logs: work/log-scorpion-hunyuan21-shape-attempt1.json and work/log-scorpion-hunyuan21-shape.json. Then I stopped, as instructed.

Why 120 s was refused while the message said 180 s were left is UNKNOWN. One possible reading, not confirmed: the service multiplies the requested time by 1.5 (120 becomes 180, and the 180 s in the Hunyuan source becomes the 270 s in its message), so the "180s" may be the charge and not the balance.

Other demos checked, without spending a run:

- MEASURED from the Hugging Face API: Hunyuan3D-2, Hunyuan3D-2mv, Hunyuan3D-2mini-Turbo, TripoSG, Stable Fast 3D, Hi3DGen and trellis-community/TRELLIS all run on the same ZeroGPU hardware ("zero-a10g"), so they share the same anonymous allowance. Of the 141 most-liked 3D Spaces I listed, none that was running had its own GPU.
- MEASURED: stabilityai/TripoSR is in "RUNTIME_ERROR", stabilityai/stable-point-aware-3d is in "BUILD_ERROR".
- MEASURED: Sparc3D, Direct3D-S2 and Pixal3D-Server Spaces expose no callable API (0 endpoints).
- GPU time each demo asks for per step, read from the Space source files (saved in work/src/): TRELLIS.2 120 s to generate plus 120 s to export; Hunyuan3D 2.1 60 s shape only, 180 s in the source for shape plus texture (270 s in the live message); Hunyuan3D-2 and Hunyuan3D-2mv 40 s shape only, 90 s with texture; Hunyuan3D-2mini-Turbo 60 s; TripoSG 90 s shape plus 120 s texture.
- Multi-view: the Hunyuan3D 2.1 Space lists front, back, left and right inputs in its API, but its source sets multi-view mode only when the model path contains "mv", which it does not ([Space source](https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/blob/main/gradio_app.py)). So multi-view means the older Hunyuan3D-2mv Space. Not run. UNKNOWN whether it helps.

## Isolated input pictures

Made with the generate_image tool, model Nano Banana Pro, using the approved pictures as references. All prompts and settings are in recipes.md. This tool is billed through Perplexity Computer; it is not a free public demo.

- King: isolated/king-34.png. Good match to the far-left king. Used for the mesh. MEASURED.
- King, four views: isolated/king-turnaround.png. Views agree. Not used.
- Scorpion: isolated/scorpion-34-v2.png, edited from design study DS S1. Good: plain grey, sharp, legs and claws separate. The first try from the scene picture was rejected (blurred tail, orange floor). Not used.
- Scorpion, four views: isolated/scorpion-turnaround.png, from DS S3 and DS S1. Usable with care: faint panel lines, soft ground shadows, back-view claws do not match the front view exactly. Not used.
- Idol: isolated/idol-34.png, from the scene picture SR3 12b. Form matches (curled figure, face hidden, ring on the head). It is paler than "darker mottled green". The lower legs, feet and base are invented, because roots hide them in the approved picture. Not used.
- Idol, four views: isolated/idol-turnaround.png. Flawed: the right view repeats the left view, and the single head crest became two horns. Remake before use.
- The king statues stand; the brief called them seated. I used the far-left standing king, which is king 1 in design study DS K1.

## King statue, Hunyuan3D 2.1 shape only: details

Inspection (gltf-transform 4.5.1 and trimesh). All MEASURED.

- File: meshes/king-hunyuan21-shape.glb, 9.7 MB (9,698,144 bytes).
- 538,720 triangles, 269,353 vertices, one mesh, one primitive.
- Attributes: position only. No normals, no UVs, no vertex colours.
- Materials: none. Textures: none. So base colour, normal, roughness and metalness maps: none. Baked lighting: cannot be judged.
- One main body of 538,710 triangles plus 9 stray fragments of 1 to 2 triangles. 0 open edges (no holes). 10 non-manifold edges. 34 zero-area triangles. Winding consistent.
- Generation time: 66.2 s shape, 1.1 s background removal, 67.5 s total as reported by the Space.

Score: 3 of 10 as a hero object at 1 to 2 m, for shape alone.

Defects seen in the renders:

- Face is melted: no eyelids or eyes, a smeared mouth with a doubled lip, soft nose. The approved face is crisp.
- Hands are fingerless lumps. The wrist cuff is a ragged ridge.
- Crown: the three separate plumes are fused into one solid block with shallow grooves. The back plumes are small spikes.
- Headband beads are a smeared band. Collar ribbing is gone; the collar is a smooth bib with a wavy edge.
- Sceptre discs are thick with soft, slightly lumpy rims, and are fused to the shoulders.
- Skirt is a smooth tube. The raised gold chevron bands of the input picture are not in the shape.
- Back is invented: a band across the shoulder blades that is not in any approved picture. The four-view picture was made but could not be used.
- Feet and toes are acceptable. Base slab is acceptable, with soft edges.
- Overall proportions and outline are right. From 5 m or more, in the dark, with a good texture, the outline would read correctly.

What this does and does not show:

- It shows the geometry of one tool at its top demo setting from one full-figure picture.
- It does not show texture quality, PBR maps or baked highlights. UNKNOWN.
- The face is about one twentieth of the input picture's height. A separate close-up picture of the head might give a better head. Not tested. UNKNOWN.

Rigging and animation, king: not needed (static statue). For the record, the mesh is one fused skin with no parts and 539,000 triangles; it would need retopology or heavy decimation for WebXR. Triangle count is the model's raw output at octree 512; the Space has a face-reduction export that I could not reach without another run.

Renders (all clay, because there is no texture):

- Four studio views, three close views at about 1 m (eye level, face, feet), two dark-room views with one warm point light and shadows. In renders/, named "Desert Tomb Expedition - Hero Mesh Test King Hunyuan3D-2.1 Shape Clay ... - 1920x1080.jpg". These nine pictures are kept outside the public repos; NOT-IN-REPO.md names each one and says what it showed.
- Scale is an assumption: statue with base 3.0 m tall.

## Scorpion and idol

No mesh. No score. Rigging questions for the scorpion (are the legs separate, is the body closed, is the triangle count workable) are UNKNOWN. The only related measured fact is from the king: this tool returned one fused skin of 539,000 triangles with no separate parts.

## Comparison sheets

- renders/Desert Tomb Expedition - Hero Mesh Test King Hunyuan3D-2.1 Shape Only - 3840x2160.jpg (kept outside the public repos, see NOT-IN-REPO.md: eight of its panels are renders of the Tencent-made mesh)
- renders/Desert Tomb Expedition - Hero Mesh Test Scorpion Inputs Only No Mesh - 3840x2160.jpg
- renders/Swamp Temple Expedition - Hero Mesh Test Idol Inputs Only No Mesh - 3840x2160.jpg

The scorpion and idol sheets show the approved pictures and the prepared inputs only, with the blocker text where the renders would be.

## Tool log: models, licences, terms

These test outputs will not ship. This log is for choosing tools later.

Tencent Hunyuan3D 2.1 (used: shape model hunyuan3d-dit-v2-1)

- Space: [tencent/Hunyuan3D-2.1](https://huggingface.co/spaces/tencent/Hunyuan3D-2.1). Space licence field: none declared (MEASURED from the API).
- Model licence: "Tencent Hunyuan 3D 2.1 Community License Agreement", release date 13 June 2025. STATED: [licence text](https://huggingface.co/tencent/Hunyuan3D-2.1/blob/main/LICENSE). Copy saved in work/src/hunyuan21-LICENSE.txt.
- Commercial use of outputs: STATED "Tencent claims no rights in Outputs You generate." The licence has "additional commercial terms": above 1 million monthly active users a separate licence from Tencent is required. So commercial use appears allowed inside the Territory below that size.
- Territory: STATED "the worldwide territory, excluding the territory of the European Union, United Kingdom and South Korea", and "You must not use, reproduce, modify, distribute, or display the ... Output ... outside the Territory."
- Also STATED: outputs must not be used to improve any other AI model.
- My reading is not legal advice. Whether a public web page counts as display outside the Territory is UNKNOWN. Because it is unknown, the mesh and every picture of it are kept off the public repos from Dec 2, 2026; they are on the manager's machine.

Microsoft TRELLIS.2 (tried, refused; model TRELLIS.2-4B)

- Space: [microsoft/TRELLIS.2](https://huggingface.co/spaces/microsoft/TRELLIS.2). Space licence field: MIT (MEASURED from the API).
- Model and code licence: MIT. STATED: [model card](https://huggingface.co/microsoft/TRELLIS.2-4B), [GitHub README](https://github.com/microsoft/TRELLIS.2). MIT allows commercial use.
- Dependencies: STATED in the README that nvdiffrast and nvdiffrec are "governed by" their own licences. Both are NVIDIA source code licences that say the work "only may be used or intended for use non-commercially", meaning "for research or evaluation purposes only" ([nvdiffrast](https://github.com/NVlabs/nvdiffrast/blob/main/LICENSE.txt), [nvdiffrec](https://github.com/NVlabs/nvdiffrec/blob/main/LICENSE.txt)). Whether this limits commercial use of an exported GLB is UNKNOWN.
- Demo settings available (MEASURED from the API): resolution 512, 1024 or 1536; decimation target 100,000 to 500,000 faces; texture size 1024 to 4096.
- STATED limits: "generated raw meshes may occasionally contain small holes or minor topological discontinuities" ([model card](https://huggingface.co/microsoft/TRELLIS.2-4B)). STATED speed on an H100: about 3 s at 512, 17 s at 1024, 60 s at 1536; needs a 24 GB GPU ([GitHub README](https://github.com/microsoft/TRELLIS.2)).

Hugging Face Spaces and ZeroGPU (the service behind every demo tried)

- Terms: [Hugging Face Terms of Service](https://huggingface.co/terms-of-service). I did not read them in full tonight. What they say about uploaded pictures is UNKNOWN.
- Daily GPU allowance, STATED in the [ZeroGPU docs](https://huggingface.co/docs/hub/en/spaces-zerogpu): unauthenticated 2 minutes, free account 5 minutes, PRO account 40 minutes. An older copy of the same page says 3.5 and 25 minutes for free and PRO ([older docs page](https://huggingface.co/docs/hub/main/en/spaces-zerogpu)). STATED in the [Spaces API docs](https://huggingface.co/docs/hub/spaces-api-endpoints): "Unauthenticated requests use a shared pool with stricter limits."
- What a free or PRO account would really allow per day for these two tools is UNKNOWN. Not tested, because it needs a sign-up and a token.

Nano Banana Pro (isolated input pictures)

- Used through the generate_image tool. Billed through Perplexity Computer, not free. Licence and output terms: UNKNOWN, not looked up tonight.

Local tools (renders and inspection): three.js r187, Playwright 1.65.2 with headless Chromium, gltf-transform CLI 4.5.1, trimesh, Pillow, ImageMagick. All open source, installed inside work/.

## What I could not test

- Any textured mesh. So: texture resolution, which PBR maps exist, baked lighting or highlights in the colour map, texture seams. All UNKNOWN.
- TRELLIS.2 on any subject. UNKNOWN.
- The scorpion on any tool. Thin legs, claws, tail, separate parts, rigging. UNKNOWN.
- The idol on any tool. UNKNOWN.
- Multi-view input (king four views, scorpion four views, scorpion DS S1 plus DS S3). Inputs are ready; nothing was run. UNKNOWN.
- Design study pictures as direct inputs without an isolated remake. Not run. UNKNOWN.
- TripoSG, Stable Fast 3D, Hi3DGen, Hunyuan3D-2, Hunyuan3D-2mv, Hunyuan3D-2mini-Turbo. Same shared allowance; not run. UNKNOWN.
- Whether a close-up picture of only the head or hands gives usable detail. UNKNOWN.
- Reduced triangle counts and how the shape holds up after decimation. UNKNOWN.
- When the anonymous allowance comes back. The first refusal said "Try again in 23:59:57"; the later "runs limit" message gave no time. UNKNOWN.
- Third-party websites that advertise free TRELLIS or Hunyuan generation (for example trellis2.com, trellis3d.co). Not tried: unknown operators, and most need a sign-up. UNKNOWN.
- Running a model on this machine. Not tried: no graphics card, 7 GB of memory, and the machine was busy with the other agent's work (load average about 9 on 4 cores). TRELLIS.2 needs a 24 GB GPU (STATED above).

## If this test is repeated

The scripts take the same inputs and need no changes: work/run_trellis2.py, work/run_hunyuan.py, work/run_hy_shape.py. With no account, the measured allowance was one 60 second job. Anything more needs a Hugging Face account or a paid GPU, which is Brandon's decision.

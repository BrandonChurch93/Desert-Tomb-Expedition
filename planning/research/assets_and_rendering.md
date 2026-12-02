# Assets and rendering research for the two VR expedition worlds

Research date: December 1, 2026. All pages were fetched on December 1, 2026. The date after each source is the date shown on the page. "no date" means the page shows none.

How to read the labels:

- STATED means vendor documentation or someone's claim.
- MEASURED means an independent test with numbers.
- UNKNOWN means no answer was found.
- "Arithmetic" marks a number worked out from two stated numbers. It is not a quoted price.

## Question 1. Image-to-3D generators

### Meshy

- Latest version is Meshy 7.5. It rolled out November 24 to 27, 2026. It is the web default. It is not in the API yet. STATED (Meshy help, no date) https://help.meshy.ai/en/articles/15697060-meshy-7-vs-meshy-6-vs-meshy-6-lite-which-ai-model-should-you-use and (Meshy blog, 2026-11-27) https://www.meshy.ai/blog/meshy-7-5-launch
- Meshy 7.5 adds a low-poly output at about 2 percent of the faces with a baked normal map for 10 extra credits, and better UVs. STATED (Meshy blog, 2026-11-27) https://www.meshy.ai/blog/meshy-7-5-launch
- The API "latest" model is Meshy 7.1 from September 2026. It accepts 1 to 4 input images. STATED (Meshy API docs, no date) https://docs.meshy.ai/llms-full.txt
- API cost in credits: image-to-3D 20 for mesh only, 30 with 2K or 4K textures, 35 with 8K textures, plus 5 for 2K or 4K geometry. Remesh 5. Rigging 5. Animation 3 per action. STATED (Meshy API pricing, no date) https://docs.meshy.ai/api/pricing.md
- Outputs: GLB, OBJ, FBX, STL, USDZ, 3MF. PBR gives metallic, roughness and normal maps. Textures are 2K, 4K or 8K. Remesh gives quads or triangles with a target of 100 to 300,000 polygons. STATED (Meshy API docs, no date) https://docs.meshy.ai/llms-full.txt
- Plans: Free $0 with 100 credits and no API. Pro $20 per month with 1,000 credits and API. Premium $40 with 3,000 credits. Ultra $100 with 8,000 credits. STATED (Meshy pricing, offer dated Nov 23 to Dec 2, 2026) https://www.meshy.ai/pricing
- Arithmetic: at the Pro list price one credit is $0.02, so one textured API model at 30 credits is about $0.60. Meshy does not publish a price per credit. https://www.meshy.ai/pricing
- Licence: Free plan output is CC BY 4.0 (public and commercial use with attribution). Paid plan output is "Private and Customer owned". STATED (Meshy pricing) https://www.meshy.ai/pricing
- Free hosted route: the Free plan web app only. No API on Free. STATED https://www.meshy.ai/api

### Tripo

- API flagship is H3.1, model id v3.1-20260211. P2 (id P2-20260801, launched September 21, 2026) makes native quads at 48 to 50,000 triangles or 48 to 25,000 quads. Version 2.5 was retired on December 1, 2026. STATED (Tripo developer docs, no date) https://developers.tripo3d.ai/en/docs/models-and-versions
- H3.5 is in web preview since November 25, 2026. It is not in the API. It makes 500 to 5 million faces, triangles only. STATED (Tripo product doc, no date) https://www.tripo3d.ai/product-doc/ai-3d-models/h-series-hd-model and (Hello3D, 2026-11-26) https://hello3d.ai/models/tripo-h3-5
- H3.1 outputs: up to 1.5 million faces (2 million in detailed mode), quad option up to 150,000 in FBX, PBR by default, textures up to 8K, up to 4 input views. STATED (Tripo developer docs, no date) https://developers.tripo3d.com/en/models/v3-1
- Own API price: image or multi-view to 3D is $0.20 without texture and $0.30 with standard texture. Add $0.10 for HD texture, $0.20 for 8K texture, $0.20 for HD geometry, $0.05 for quads. Auto rig is $0.25. Retarget is $0.10 per animation. One credit is $0.01. STATED (Tripo pricing, no date) https://developers.tripo3d.ai/en/pricing and https://developers.tripo3d.ai/en/docs/billing
- On fal.ai: H3.1 is $0.20, $0.30 or $0.40 by texture level. P2 is $1.00 to $1.30. STATED (fal, no date) https://fal.ai/models/tripo3d/h3.1/image-to-3d/llms.txt and https://fal.ai/models/tripo3d/p2/image-to-3d
- Licence: free plan output is CC BY 4.0 with attribution. Paid and API output allows commercial use. STATED (Tripo blog, updated 2026-11-19) https://www.tripo3d.ai/blog/commercial-use-ai-3d-models

### Rodin (Hyper3D)

- Latest is Rodin Gen-2.5 (May 24, 2026). An "Agent-Ready" update on September 13, 2026 added 8K and 12K textures. On November 23, 2026 it added low-poly artist topology at 200 to 10,000 faces. STATED (Hyper3D changelog) https://hyper3d.ai/changelog
- Inputs and outputs: 1 to 5 images. Quads from 4,000 to 200,000. Triangles up to 2 million. PBR or shaded. GLB, USDZ, FBX, OBJ, STL. STATED (fal, no date) https://fal.ai/models/fal-ai/hyper3d/rodin/v2.5/llms.txt
- Rodin says 3 to 5 views give much better geometry than one. STATED (Scenario help, 2026-11-30) https://help.scenario.com/articles/6155258011-rodin-hyper3d-models-the-essentials
- Price on fal: $0.40 per generation. HighPack adds $0.80. STATED (fal) https://fal.ai/models/fal-ai/hyper3d/rodin/v2.5/llms.txt
- Own API: only on the Business plan at $120 per month ($96 billed yearly), "about 416 models". A generation costs 0.5 credit, plus 0.5 for Extreme-High, plus 2.0 for extreme-high texture. A direct credit is $1.5. STATED (Hyper3D, no date) https://hyper3d.ai/pricing and https://hyper3d.ai/help/articles/how-many-credits-does-each-hyper3d-generation-cost
- Licence: paid plans give "unlimited export and any use". STATED https://hyper3d.ai/pricing

### Hunyuan3D (Tencent)

- Latest is Hy3D 3.6, announced November 27 to 30, 2026. It is closed. It is offered through Tencent Cloud. It makes about 2 million faces, 4K textures by default and up to 8K, optional PBR, and takes up to 8 views on Tencent. STATED (Tencent press release, 2026-11-30) https://www.morningstar.com/news/pr-newswire/20261130hk07875/tencent-launches-hy3d-36-to-advance-professional-3d-asset-generation
- Tencent Cloud price in credits: Normal 25, LowPoly 30, Geometry 15, smart topology 50, auto rigging 10. Credits cost $0.0135 to $0.015 each. STATED (Tencent Cloud, 2026-09-01) https://www.tencentcloud.com/techpedia/148273?lang=en
- Arithmetic: a Normal generation at 25 credits is about $0.34 to $0.38. https://www.tencentcloud.com/techpedia/148273?lang=en
- On fal (hunyuan3d-v3): $0.225 geometry only, $0.375 normal, $0.45 low poly, plus $0.15 each for PBR, multi-view or custom face count. STATED (fal, no date) https://fal.ai/models/fal-ai/hunyuan3d-v3/image-to-3d
- Free hosted route: 5 generations per day on Tencent's creation engine. STATED (press release, 2026-11-30) https://www.morningstar.com/news/pr-newswire/20261130hk07875/tencent-launches-hy3d-36-to-advance-professional-3d-asset-generation
- The newest open weights are Hunyuan3D 2.1 (June 13, 2025). Versions 2.5, 3.0, 3.1 and 3.6 have no open weights. STATED (TripoSR blog, updated 2026-09-08) https://triposr.org/blog/hunyuan3d-versions and (i-SCOOP, 2026-11-30) https://www.i-scoop.eu/tencent-hy3d-3-6/
- Licence of hosted output for public use: UNKNOWN. I did not find the Tencent Cloud output terms.

### TRELLIS.2 (Microsoft)

- TRELLIS.2-4B is the latest. Code and weights are MIT. Input is one image. Resolution is 512, 1024 or 1536 cubed. PBR output is base colour, roughness, metallic and opacity. The example exports a GLB with 4096 textures. STATED (GitHub, no date) https://github.com/microsoft/TRELLIS.2
- The project page says it is "not intended for commercial use" while the weights are MIT. STATED (project page, no date) https://microsoft.github.io/TRELLIS.2/
- Price: fal $0.25, $0.30 or $0.35 by resolution. Replicate about $0.20 per run. STATED https://fal.ai/models/fal-ai/trellis-2 and https://replicate.com/fishwowater/trellis2
- Free hosted route: Hugging Face Space https://huggingface.co/spaces/microsoft/TRELLIS.2 . ZeroGPU quota is 2 minutes per day without an account, 5 minutes with a free account, 40 minutes with PRO. Spaces can be called as an API. STATED (Hugging Face docs, no date) https://huggingface.co/docs/hub/spaces-zerogpu and https://huggingface.co/docs/hub/spaces-api-endpoints
- Terms for output made on the hosted Space: UNKNOWN. Users asked Microsoft on November 1 and 21, 2026 and got no reply. STATED (GitHub issue, opened 2025-12-18) https://github.com/microsoft/TRELLIS.2/issues/22

### Stability AI

- No 3D model newer than SPAR3D (January 2025) was found. Stable Fast 3D is $0.10 and SPAR3D is $0.04 per generation on the Stability API. STATED (Stability pricing, no date) https://docs.stability.ai/pricing
- Licence: Stability AI Community License. Free for commercial use up to US $1,000,000 annual revenue. STATED (Hugging Face model card, no date) https://huggingface.co/stabilityai/stable-fast-3d

### Hi3D (formerly Hitem3D, Sparc3D)

- Hosted Hi3D v3.0 works at 2048 cubed, takes 1 to 4 views and makes up to 5 million faces. STATED (Scenario help, no date) https://help.scenario.com/articles/1263568892-comparing-generative-3d-models
- API price: 1 credit is $0.02. The "2048quality" tier with texture and PBR is 45 credits, which is $0.90. "2048master" is $2.90. STATED (Hi3D docs, no date) https://docs.hi3d.ai/en/api/getting-started/pricing
- Hi3D V1.0 (the former Sparc3D) was open-sourced on October 23, 2026. It only refines geometry. It needs a coarse mesh plus an image. It makes no textures. It was validated at 1536 cubed on a 96 GB graphics card. STATED (GitHub, no date) https://github.com/hi3d-official/Hi3Dv1.0
- A free demo Space exists at https://huggingface.co/spaces/ilcve21/Sparc3D . Its output terms are UNKNOWN.

### Other leaders

- Seed3D 2.0 (ByteDance, April 2026) is $0.40 per run on WaveSpeed and outputs GLB. STATED (WaveSpeed, no date) https://wavespeed.ai/models/bytedance/seed3d-2.0/image-to-3d
- SAM 3D Objects (Meta) is $0.02 on fal. It uses the SAM License. STATED https://fal.ai/models/fal-ai/sam-3/3d-objects and (GitHub, updates to 2026-06-02) https://github.com/facebookresearch/sam-3d-objects
- Pixal3D (Tencent ARC, SIGGRAPH 2026) has open weights but its licence forbids commercial use. See Question 7.
- Idol Max: details UNKNOWN beyond its rank below.

### Independent comparisons

- Human-preference leaderboard, 357 images and about 359,000 votes, updated December 1, 2026. Elo scores: Hi3D v3.0 1378. Meshy v7.1 1298. Meshy v7 1295. Tripo H3.1 1249. Hunyuan3D 3.6 1212 (only 2,212 votes so far). Hunyuan3D 3.1 Pro 1139. Seed3D 2.0 1086. TRELLIS.2 999 (best open model). Rodin Gen-2.5 High 957. Pixal3D 823. Rodin Low 772. Idol Max 759. MEASURED (Rapidata) https://www.benchmark.ai/image-to-3d and method https://www.benchmark.ai/image-to-3d/methodology
- In the same data, the thin-structure category is led by Meshy v7.1 at 1590, Meshy v7 at 1520 and Hi3D v3.0 at 1340. Thin structure is the closest category to roots and spider legs. MEASURED data, reported by a vendor (Meshy blog, no date) https://www.meshy.ai/blog/image-to-3d-benchmark
- One-image test, November 23, 2026: TRELLIS.2 made 96,000 triangles in 35 seconds and was not watertight. Meshy 7.1 made 31,000. Hunyuan 3.1 Pro made 500,000, watertight, in about 3.5 minutes. Rodin 2.5 made 150,000, watertight, in about 2 minutes. Tripo H3.1 made 200,000 in about 2 minutes. MEASURED (Inker, 2026-11-23) https://inker.si/fr/blog/image-to-3d-ai-models-tested
- Twelve-model test, November 20, 2026, scored by an AI judge: TRELLIS.2 4.3 overall. Hunyuan3D 3, Rodin 2.5 and Meshy 7 each 3.6. Rodin was best on a hard-surface camera. Hunyuan had the crispest edges. Meshy 7 was best on a fox character. MEASURED (Voyager, 2026-11-20) https://voyager.so/resources/models/best-ai-3d-model-generator
- Vendor test at 8K, November 30, 2026: Hy3D 3.6 made about 2 million faces in 374 to 473 seconds with the crispest hard surfaces. Meshy 7.5 made 2 to 7 million faces in 102 to 187 seconds. Tripo H3.5 made 1.5 to 1.9 million faces in 183 to 285 seconds. Creatures were close between Hunyuan 3.6 and Meshy 7.5. MEASURED by a vendor, so treat as a claim (Meshy blog, 2026-11-30) https://www.meshy.ai/blog/hunyuan3d-3-6-vs-meshy-7-5-vs-tripo-h3-5
- A buyer guide says Hunyuan is strong on hard surface, Rodin on photoreal PBR, and Hi3D has the most detail but costs most. STATED (Makerful, 2026-11-10, updated 2026-11-25) https://www.makerful.ai/articles/ai-3d-model-generators-compared

### Quality by subject type

- Hard-surface props and statues: Hunyuan and Rodin lead in the tests above. Hi3D leads the overall human vote. Sources as above.
- Organic shapes (roots, rock): no independent test on tree roots or rock was found. UNKNOWN. The nearest evidence is the thin-structure category, led by Meshy 7.x.
- Creatures: Meshy 7 won the fox test. Hunyuan 3.6 and Meshy 7.5 were close in the vendor test. No test on spiders, scorpions or alligators was found. UNKNOWN.

## Question 2. Rigging and animating non-human creatures

### Auto-rig services

- Tripo rig API accepts rig types biped, quadruped, hexapod, octopod, avian, serpentine, aquatic and others. It costs $0.25 per rig and $0.10 per retargeted animation. Output is GLB or FBX. Input limit is 150 MB. The animation presets for non-biped types are not documented. STATED (Tripo docs, no date) https://developers.tripo3d.ai/en/models/rig and https://developers.tripo3d.ai/en/docs/animations-rig
- A third-party guide says Tripo creature types get little motion, one clip for most. STATED (Bake3D, 2026-10-09) https://bake3d.ai/guides/best-ai-tools-image-to-rigged-3d-character
- Meshy rigs humanoids and quadrupeds. Quadruped support came to the API on November 18, 2026 with walk and run. Rigging costs 5 credits and each animation 3. The limit is 380,000 triangles. A "Smart Rig" beta for other creatures has no animation library. STATED (Meshy changelog) https://docs.meshy.ai/api/changelog.md and (Meshy article, 2026-11-10) https://www.meshy.ai/topics/ai-3d-in-practice/ai-auto-animation-non-humanoid-models
- Anything World lists categories "Spider and Co", "Scorpion and Co" and "Crocodile, Lizard and Co". Rig costs 5 credits and animate 5. Plans: Free 15 credits, Nano $30 for 100, Micro $60 for 300, Pro $260 for 1,500. STATED (Anything World app, no date) https://app.anything.world/animation-rigging and https://app.anything.world/
- Conflict: Bake3D says insects and spiders are "coming soon" at Anything World. Which is right is UNKNOWN. https://bake3d.ai/guides/best-ai-tools-image-to-rigged-3d-character
- afk.ai has an API at 5 cents per rig with animations included. 3 free rigs per month. Body types include spider (56 joints, 17 to 18 clips: walk, run, attack, bite, death, idle, jump, sneak, threat, turns), snake, fish, insect, dragon, kaiju. Output is GLB. Sample clips are CC0. Limits are 200 MB and about 5 million vertices. STATED (afk.ai, 2026-10-26) https://afk.ai/developers and https://afk.ai/auto-rig/spider
- afk.ai coverage of scorpions and alligators is UNKNOWN. The body type list has no scorpion or crocodile entry. https://afk.ai/developers
- Mesh2Motion is free and runs in the browser. Code is MIT. Rigs and animations are CC0. Release 10 (April 2026) added a spider rig with 9 animations and a snake rig. Export is GLB or FBX. STATED https://mesh2motion.org/ and https://yelzkizi.org/mesh2motion-release-10-spider-snake-rigs-update/
- Rodin added rigging on October 23, 2026 and prompt-editable rigging on November 3, 2026 for "humans, animals, and fantasy creatures". Whether it is in the API is UNKNOWN. STATED https://hyper3d.ai/changelog
- Tencent Cloud lists auto rigging at 10 credits. Creature coverage is UNKNOWN. STATED https://www.tencentcloud.com/techpedia/148273?lang=en
- AccuRIG 2 is free and made for bipeds. STATED (Reallusion manual, no date) https://manual.reallusion.com/AccuRig-2/2.0/03-introducing-the-user-interface/quick-guide.htm
- Ludo.ai rigs any shape and makes short creature animations from a text prompt, marked experimental. Output is GLB. STATED (Ludo docs, no date) https://ludo.ai/docs/3d-generator/rig-and-animate
- Cascadeur 2026.3 (November 26, 2026) added new IK solvers for spiders and snakes. It is a desktop tool. STATED (CG Channel, 2026-11) https://www.cgchannel.com/2026/11/nekki-releases-cascadeur-2026-3-and-offers-40-off-for-black-friday/

### AI animation generation for creature rigs

- AnyTop generates motion for arbitrary skeletons (bipeds, quadrupeds, millipedes, snakes, flying). Code is MIT. It needs a CUDA graphics card. Clips are up to 9.8 seconds. STATED (GitHub, no date) https://github.com/anytop2025/anytop
- TopX (October 25, 2026) takes text plus a BVH skeleton with 4 to 117 joints and makes up to 240 frames. Code is MIT. Weights are CC BY-NC, so not for commercial use. STATED (Workflow Shelf, 2026-11-21) https://workflowshelf.com/news/2026-11-21/
- UniRig is an open auto-rigger (MIT). It needs a CUDA card with 8 GB or more and has known skinning failures. STATED https://github.com/VAST-AI-Research/UniRig
- No independent test of AI-generated tarantula, scorpion or alligator animation quality was found. UNKNOWN.

### Procedural leg stepping in three.js

- threejs-procedural-spider (MIT, 2026) is a worked example. It uses a two-bone analytic IK solver for eight legs, plants feet in world space, steps with an alternating tetrapod gait, and climbs walls. Its only dependency is three. STATED (GitHub, 2026) https://github.com/majidmanzarpour/threejs-procedural-spider
- CCDIKSolver is an official three.js add-on for skinned meshes. STATED https://threejs.org/docs/pages/CCDIKSolver.html
- closed-chain-ik-js is an Apache-2.0 IK library. STATED https://github.com/gkjohnson/closed-chain-ik-js
- THREE.IK (FABRIK) has not been maintained for about 3 years. STATED https://open-awesome.com/projects/three-ik
- Method numbers from a write-up: a leg steps when its foot is 40 to 50 percent of reach from its home spot. A step lasts 0.1 to 0.25 seconds. The foot follows a smooth curve with a sine arc. Neighbour legs do not step together. For eight legs this gives four moving and four planted. STATED (Moonjump, 2026-02-18) https://moonjump.com/game-dev-mechanics-procedural-locomotion-how-it-works/
- Other worked examples: https://www.evanhe.co/writing/procedural-spider (2026-07-23, Roblox), https://weaverdev.io/projects/proc-anim-tutorial/ (Unity), https://github.com/pauliusser/Spider_IK_Demo (three.js).
- Comparison: preset clips from a rig service do not adapt to uneven ground. Procedural IK plants each foot on the real surface. This is the stated design goal of the spider example above. No measured visual comparison was found. UNKNOWN.
- An alligator is a low-slung quadruped with a tail. Meshy and Tripo quadruped rigs and the Anything World crocodile category target it. No test result was found. UNKNOWN.

## Question 3. Materials

### PBR map tools with APIs

- fal PATINA (April 2026) turns an image into base colour, normal, roughness, metalness and height maps. Price is $0.01 base plus $0.01 per megapixel per map. A 1024 by 1024 image with all 5 maps costs $0.06. Tagged for commercial use. STATED (fal, no date) https://fal.ai/models/fal-ai/patina
- fal PATINA Material makes a seamless tiling material from text, with an optional start image. A 1024 set with 5 maps costs $0.08. An 8K set (2048 with 4x upscaling) costs $0.61. STATED (fal, no date) https://fal.ai/models/fal-ai/patina/material
- fal PATINA Material Extract pulls a named texture out of a picture and makes a tiling PBR material. Its price is not stated on the page. UNKNOWN https://fal.ai/models/fal-ai/patina/material/extract/api
- PATINA was trained on CC0 material libraries. STATED (fal blog, April 2026) https://fal.ai/blog/introducing-patina
- Ubisoft CHORD (December 2025) makes base colour, normal, height, roughness and metalness at 1024. Its licence is research only. STATED https://github.com/ubisoft/ubisoft-laforge-chord
- Mint materials API: price UNKNOWN. https://docs.mint.gg/developers/materials
- M-XR Image to Material makes 4K maps and has an API: price UNKNOWN. https://www.m-xr.com/image-to-material
- Adobe Substance 3D Sampler has Image to Material (page updated April 7, 2026). API access UNKNOWN. https://experienceleague.adobe.com/en/docs/substance-3d-sampler/using/filters/tools/image-to-material
- DeepBump is free (GPL-3.0). It makes a normal map from a colour image and a height map from a normal map. It runs on ONNX. STATED https://github.com/HugoTini/DeepBump
- Materialize is a free desktop tool (GPL v3). STATED https://boundingboxsoftware.com/materialize/

### Depth and normal estimators that run on a processor

- Depth Anything V2 Small is Apache-2.0 with 24.8 million parameters. The Base and Large models are CC BY-NC, so not for commercial use. STATED https://github.com/DepthAnything/Depth-Anything-V2
- Depth Anything V2 Small speed on a processor: 0.16 seconds at 672 by 378 (processor not named). MEASURED (Oku3D, no date) https://oku3d.com/depth-models/model/da-v2-small-fp16/
- Depth Anything V2 Small in ONNX on a processor: 0.9 to 2.6 seconds at 518 by 392. MEASURED (Hugging Face model card, no date) https://huggingface.co/ipsilondev/depth-anything-v2-small-onnx
- Depth Anything 3: Small, Base, Mono-Large and Metric-Large are Apache-2.0. Large and Giant are CC BY-NC. It gives no normals. Processor speed UNKNOWN. STATED https://github.com/ByteDance-Seed/depth-anything-3
- MoGe-2 (Microsoft) gives depth and normals. Sizes are 35, 104 and 331 million parameters. Code is MIT. The weight licence is not stated. It has a "cpu" device option. It takes 60 milliseconds on an A100 card. Processor speed UNKNOWN. STATED https://github.com/microsoft/MoGe
- Marigold v1.1 gives depth, normals, and albedo, roughness and metallicity. Code is Apache-2.0. Weights are OpenRAIL++-M. Marigold V2 (September 8, 2026) runs in one pass in 1.9 seconds at 1024 on a graphics card. Processor speed UNKNOWN. STATED https://github.com/prs-eth/marigold and https://arxiv.org/html/2609.08084
- StableNormal is Apache-2.0. Processor speed UNKNOWN. STATED https://github.com/Stable-X/StableNormal
- YOLO26-depth in ONNX on a processor: 272 to 1,241 milliseconds at 768 pixels. STATED by the vendor (Ultralytics docs, no date) https://docs.ultralytics.com/tasks/depth
- Depth Pro 2 (Apple) is research only. STATED https://huggingface.co/apple/DepthPro2-L
- RGB to X needs a 12 GB NVIDIA card. STATED https://github.com/zheng95z/rgbx
- DSINE licence type: UNKNOWN. https://github.com/baegwangbin/DSINE

## Question 4. three.js in late 2026

### Release, WebGPURenderer and TSL

- The latest release is r187, published October 30, 2026. Before it: r186 on September 24, r185 on July 1, r184 on April 16, 2026. STATED (GitHub releases) https://github.com/mrdoob/three.js/releases
- WebGPURenderer uses WebGPU and falls back to a WebGL 2 backend on its own. The manual still calls it experimental. Custom ShaderMaterial and onBeforeCompile do not work in it. They must be ported to node materials and TSL. EffectComposer passes do not work in it. STATED (three.js manual, no date) https://threejs.org/manual/pages/webgpurenderer
- WebGLRenderer is still maintained. No larger new features are planned for it. STATED (three.js manual) https://threejs.org/manual/pages/webgpurenderer
- TSL is the three.js shading language. It compiles to WGSL or GLSL. New engine features arrive in TSL first. The API still changes every release: r183 renamed PostProcessing to RenderPipeline, and r186 removed PCFSoftShadowMap for WebGPURenderer. The advice is to pin the version. STATED (Three.js Resources, updated 2026-11-27) https://threejsresources.com/state-of-threejs
- r187 added: faster light probe bakes, a diffuse light baker that works with light probes and VXGI, a UV unwrapper for lightmaps, SSGI resolution scale, better SSR, and an updated path tracer example. STATED (r187 release notes, 2026-10-30) https://github.com/mrdoob/three.js/releases/tag/r187

### High-end effects that ship as official examples or add-ons in r187

The list below comes from the official example index and add-on folders at tag r187. STATED https://github.com/mrdoob/three.js/blob/r187/examples/files.json and https://github.com/mrdoob/three.js/tree/r187/examples/jsm/tsl/display

- Volumetric light and fog: webgpu_volume_lighting, webgpu_volume_lighting_traa, webgpu_volume_lighting_rectarea, webgpu_volume_caustics, webgpu_fog_height, webgpu_custom_fog_scattering, webgpu_postprocessing_godrays, with GodraysNode.
- The volume lighting example ray-marches a fog volume with 12 steps, receives shadows from point and spot lights, renders at 0.25 scale and blurs to denoise. STATED https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_volume_lighting.html
- Screen-space global illumination: webgpu_postprocessing_ssgi with SSGINode. Voxel global illumination: webgpu_vxgi and webgpu_vxgi_sponza.
- Screen-space reflections: webgpu_postprocessing_ssr and webgpu_postprocessing_ssr_denoise with SSRNode.
- Ambient occlusion: webgpu_postprocessing_ao with GTAONode and SSAONode.
- Soft shadows: webgpu_shadowmap_vsm, webgpu_shadowmap_csm, webgpu_shadow_contact, webgpu_shadowmap_progressive. The PCSS example (webgl_shadowmap_pcss) is listed only for WebGLRenderer.
- Light probes and lightmaps: webgpu_lightprobes, webgpu_lightprobes_sponza, webgpu_lightmap_baking, webgpu_materials_lightmap, with LightProbeGrid and LightMapper add-ons.
- Water: webgpu_water, webgpu_ocean, webgpu_backdrop_water, webgpu_compute_water, webgpu_caustics, with WaterMesh and Water2Mesh.
- Depth of field: webgpu_postprocessing_dof with DepthOfFieldNode. Motion blur: webgpu_postprocessing_motion_blur with MotionBlur. Temporal anti-aliasing: webgpu_postprocessing_traa with TRAANode. Upscaling: TAAUNode and FSR1Node.
- Subsurface scattering: webgpu_materials_sss and webgpu_postprocessing_sss.
- Hair and fur: no official example or add-on is in the r187 list. Only community projects were found, for example a simulated fur system at https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills (2026-11-08). Their quality is UNKNOWN.
- Path tracing: webgpu_renderer_pathtracer, which loads three-gpu-pathtracer.
- WebXR with WebGPURenderer: webgpu_xr_cubes, webgpu_xr_rollercoaster, webgpu_xr_native_layers, webgpu_xr_shadows.
- A November 9, 2026 status table by a three.js contributor says these are in three.js now: lightMap with unwrapper, baker, ray radiosity, denoiser and seam stitching; LightProbeGrid with multi-bounce; GTAO; stochastic SSR with temporal accumulation; SSGINode; TRAA and TAAU. Still in draft: a reflection probe system and probe visibility. STATED (Ben Houston, 2026-11-09) https://ben3d.ca/blog/building-the-aaa-lighting-pipeline-in-threejs

### Maintained add-ons for the older WebGLRenderer

- pmndrs postprocessing is at version 6.39.6, published about a month before December 1, 2026. Its page does not state WebGPU support. STATED (npm) https://www.npmjs.com/package/postprocessing
- realism-effects (SSGI, SSR, motion blur, TRAA for WebGL) is at 1.1.2 and was last published 4 years ago. STATED (npm) https://www.npmjs.com/package/realism-effects
- N8AO is an ambient occlusion pass at version 1.10.1, last published 3 months before December 1, 2026. It works with pmndrs postprocessing. Its page says it is "not yet compatible with WebGPU". STATED (npm) https://www.npmjs.com/package/n8ao

### three-gpu-pathtracer

- Latest version is 0.0.28, released November 2, 2026. It requires three.js r187. Licence is MIT. STATED (GitHub releases) https://github.com/gkjohnson/three-gpu-pathtracer/releases
- The new WebGPUPathTracer arrived in 0.0.25 on September 28, 2026. It uses WebGPU compute shaders. The readme says it is not yet stable. The older WebGLPathTracer is described as deprecated by a user page. STATED https://github.com/gkjohnson/three-gpu-pathtracer and https://zz85.github.io/midiviz/pathtrace/
- Supported: MeshStandardMaterial and MeshPhysicalMaterial only. Point, spot and directional lights. Area lights. Sun light. Subsurface scattering. Depth of field. An optional denoiser and upscaler. Changing geometry means rebuilding the scene structure. STATED (docs, no date) https://gkjohnson.github.io/tools/docs/three-gpu-pathtracer/webgpu/WebGPUPathTracer/
- Speed on an RTX 5070 Ti (16 GB), Chrome 157, 640 by 480: 256 samples per pixel finished in 3.43 seconds. In a fixed-budget mode it reached 62 samples at 5.0 seconds and 229 at 15.0 seconds. Denoising with OIDN took 3.8 to 3.9 seconds. MEASURED (Digital Garden, 2026-11-18, updated 2026-11-21) https://digitalgarden.si/blog/threejs-webgpu-path-tracing/
- Speed on an Apple M4, headless Chrome, 1280 by 720: about 1,440 samples took 2 minutes per picture. 128 samples took about 9 seconds per frame. An 11-second film took about 20 minutes. MEASURED (AdAnt, no date) https://adant.ai/skills/threejs-path-tracing
- 3840 by 2160 on an Apple M4 Pro, 4 samples, 10 bounces: 0.84 seconds with a ray-query tracer (ThreeRT), 1.64 seconds with native MuTracer, 6.2 to 7.2 seconds in the web page. MEASURED (zz85, page on three.js r187) https://zz85.github.io/midiviz/pathtrace/
- 3840 by 2160 on a desktop NVIDIA RTX card: no user report with samples and seconds was found. UNKNOWN. Arithmetic only: 3840 by 2160 has 27 times the pixels of 640 by 480.
- Shader compile on an RTX 4080, Chrome 154: first sample in about 1.6 to 1.8 seconds. The old WebGL path tracer took over 10 seconds to compile. MEASURED (GitHub issue, 2026-10-11) https://github.com/gkjohnson/three-gpu-pathtracer/issues/889
- Without a graphics card, 320 by 180 at 16 samples on a 64-core server: WebGL path tracer took 86 seconds on lavapipe, 68 on llvmpipe, 137 on SwiftShader. The WebGPU path tracer on SwiftShader took 52 seconds. MEASURED (zz85, test dated 2026-10-24) https://zz85.github.io/midiviz/pathtrace/
- Without a graphics card, 3840 by 2160 at 4 samples and 10 bounces on lavapipe took 28 to 32 seconds per frame, using MuTracer on WebGL 2. MEASURED (zz85) https://zz85.github.io/midiviz/pathtrace/

### WebGPU in headless Chrome without a graphics card

- It works, but only with opt-in flags. This flag set gave a "Google SwiftShader" WebGPU adapter in Chrome 156 on Windows 11: --enable-unsafe-webgpu --enable-unsafe-swiftshader --use-webgpu-adapter=swiftshader. Plain --disable-gpu or --use-angle=swiftshader gave no adapter. MEASURED (Crucible, 2026-11-09) https://github.com/codepawl/crucible/blob/main/docs/webgpu-decision.md
- On Linux a tool vendor applies: --enable-unsafe-webgpu --enable-features=Vulkan --use-angle=vulkan --use-vulkan=swiftshader --use-webgpu-adapter=swiftshader --disable-vulkan-surface. It needs the packages libvulkan1 and mesa-vulkan-drivers. STATED (agent-browser, no date) https://agent-browser.dev/webgpu
- Capture limit: on Linux, headless screenshots of a WebGPU canvas are not supported. Use a headed browser under Xvfb, or read the pixels back in code. STATED (agent-browser) https://agent-browser.dev/webgpu
- Speed against software WebGL: on SwiftShader, WebGPU frames took 146.7, 384.5 and 419.1 milliseconds where WebGL took 48.6, 266.1 and 235.3. WebGPU was 1.4 to 3.0 times slower. MEASURED (Crucible, Chrome 156) https://github.com/codepawl/crucible/blob/main/docs/webgpu-decision.md
- Timing trap: on SwiftShader, timing around queue.submit reads far too low because the call returns before the work is done. MEASURED (map-from-scratch notes, 2026-10-26) https://github.com/yuiseki/map-from-scratch/blob/main/.agents/skills/map-from-scratch/references/pitfalls.md
- Software WebGL itself now needs a flag. Automatic SwiftShader fallback is deprecated since Chrome 139. Use --enable-unsafe-swiftshader. STATED (Chrome Platform Status, no date) https://chromestatuslite.com/feature/5166674414927872 and https://chromium.googlesource.com/chromium/src/+/HEAD/docs/gpu/swiftshader.md
- Lavapipe as the WebGPU backend in headless Chrome: no working flag recipe or speed number was found. UNKNOWN.

### Quest browser

- Quest Browser 156.0 (November 13, 2026) moved to Chromium 156 and "added WebGPU in WebXR". The notes do not say if it is on by default. STATED (Meta release notes) https://www.meta.com/help/quest/2988394104772773/
- A guide says to test WebGPU in WebXR and not treat it as the default yet. It says WebGPURenderer with forceWebGL and multiview draws both eyes in one pass, and that a WebGLXRFallback add-on exists. Frame budget is 13.9 milliseconds at 72 Hz, 11.1 at 90 Hz, 8.3 at 120 Hz. Aim for draw calls in the low hundreds. STATED (Three.js Resources, updated Nov 2026) https://threejsresources.com/webxr/performance

## Question 5. Baking light without a graphics card

### Blender Cycles

- Blender runs without a window with -b. The Cycles device is set with --cycles-device and CPU is a valid value. Other values are CUDA, OPTIX, HIP, ONEAPI, METAL. A script is run with --python. STATED (Blender manual, updated 2026-11-02) https://docs.blender.org/manual/en/dev/advanced/command_line/arguments.html
- Cycles can bake lighting to image textures: Combined, or Diffuse with direct and indirect light. The manual names lightmaps for games as a use. STATED (Blender 5.2 LTS manual, updated 2026-08-09) https://docs.blender.org/manual/en/latest/render/cycles/baking.html
- On Linux, background mode needs no X server. STATED (research note, 2026-07-14) https://github.com/vladdiethecoder/just-dodge/blob/main/blender_ecosystem_research_2026-07-14.md
- Current versions: Blender 5.3 was released November 10, 2026. Blender 5.2 is the long-term-support line; 5.2.3 LTS is dated October 22, 2026. STATED (Phoronix, 2026-11-10) https://www.phoronix.com/news/Blender-5.3-Released and (Blender download page) https://www.blender.org/download/
- Time numbers for a processor-only lightmap bake: no measured number was found. UNKNOWN. One web developer says baking lighting for the web takes "4 to 8 hours per scene", without saying how much is machine time. STATED (Svilenkovic, 2026-05-07) https://svilenkovic.com/3d/how-to-bake-lighting-for-web
- The Lightmapper is a Blender add-on that automates lightmap baking with Cycles, 32-bit HDR output and OIDN denoising on the processor. A fork supports Blender 5. Headless use is not stated. STATED (project page, no date) https://naxela.github.io/The_Lightmapper/
- blender_gltf_baker is a script that bakes per-mesh lightmaps for glTF assets in Blender 4.x. Headless use is not stated. STATED (GitHub, no date) https://github.com/ig-moreno/blender_gltf_baker
- In three.js the baked image goes on MeshStandardMaterial.lightMap with a second UV set. STATED https://svilenkovic.com/3d/how-to-bake-lighting-for-web

### Baking inside three.js

- r187 has a built-in baker. LightMapper bakes indirect diffuse light into a lightmap. It needs lightmap UVs in the uv1 attribute. It works only with WebGPURenderer. It caps at 256 samples. It does not support skinned or instanced meshes. STATED (three.js docs, no date) https://threejs.org/docs/pages/LightMapper.html
- The unwrapUVs add-on makes the lightmap UV atlas. The official example bakes from a LightProbeGrid or a VXGI volume at 256 to 4096 pixels, with 16 samples for probes and 64 for VXGI. STATED (three.js r187 example, 2026-10-29) https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_lightmap_baking.html
- LightProbeGrid.bake renders cubemaps at probe positions on the graphics side with no readback. Bounces are supported when the whole grid is baked. STATED (three.js docs) https://threejs.org/docs/pages/LightProbeGrid.html
- Whether this built-in bake runs correctly, and how fast, under software WebGPU or the WebGL 2 fallback: UNKNOWN.
- xatlas-three unwraps UVs with xatlas in WebAssembly with web workers. Version 0.2.1. Node use is "not tested". Licence not stated on the page. STATED (project page, no date) https://repalash.com/xatlas-three/
- lightmap-studio combines xatlas-wasm and lightmapper-wasm. Unwrap runs without WebGL, including in Node. Bake uses WebGL 2. Licence is the Unlicense. No timing given. STATED (GitHub, 2026-11) https://github.com/mode777/lightmap-studio
- @react-three/lightmap is at 0.0.8 and was last published 4 years ago. STATED (npm) https://www.npmjs.com/package/@react-three/lightmap
- Path tracing under software rendering works but is slow. See the software numbers in Question 4: 52 to 137 seconds for a 320 by 180 picture at 16 samples. MEASURED https://zz85.github.io/midiviz/pathtrace/

## Question 6. Making scripted first-person footage look human-played

### Head motion facts from studies

- Before a corner the head and eyes turn toward the new direction about 1 second early. Six people, 90-degree corners. MEASURED (Grasso and others, 1998) https://pubmed.ncbi.nlm.nih.gov/9774163/
- In light, gaze leads the body by 27.5 degrees and 557 milliseconds. The head leads the body by 14.8 degrees and 264 milliseconds. In darkness the leads are about half. So the order is eyes, then head, then body. MEASURED (Frontiers in Human Neuroscience, 2015) https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4458691/
- On curved paths the head turns into the curve by about 30 degrees at most (29.75 left, 30.86 right). On curves the head is less affected by each step and is briefly held fixed. MEASURED (2005) https://pubmed.ncbi.nlm.nih.gov/15936517/
- Walking head bob: the head moves up and down 10 to 35 millimetres. It grows with speed up to 2.0 metres per second. Head pitch is at most about 2.1 degrees. Bob frequency is 1.4 Hz at 0.6 metres per second and 2.5 Hz at 2.2. It stays near 2.0 Hz from 0.8 to 1.8 metres per second because people lengthen their stride. MEASURED (Hirasaki and others, 1999) https://citeseerx.ist.psu.edu/document?repid=rep1&type=pdf&doi=9dfdcd7be78e40413a884fef601f04271e779e08 and https://pubmed.ncbi.nlm.nih.gov/10442403/
- Earlier studies quoted in that paper found vertical movement of 0.8 to 9.0 centimetres and pitch of 0.3 to 8.5 degrees. STATED in the same paper.
- Above 1.2 metres per second, head pitch cancels the up-and-down movement, so the view stays on target. MEASURED (1999) https://pubmed.ncbi.nlm.nih.gov/10442403/
- Up-and-down bob runs at step frequency. Side-to-side sway runs at half step frequency. STATED (Sandia report SAND2011-6328C) https://www.osti.gov/servlets/purl/1143443
- For small gaze shifts the head hardly moves; the eyes do the work. For larger shifts the head's share and its peak speed grow with the size of the shift. After the gaze lands the head keeps moving the same way for a moment. STATED (PLOS Computational Biology, 2011) https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1002253

### Hand and controller motion facts

- A healthy hand held out has a tremor at 8 to 12 Hz. In young adults its size is about 0.04 centimetres, plus or minus 0.02. It grows with load. MEASURED (Journal of Neurophysiology, 2005) https://journals.physiology.org/doi/full/10.1152/jn.01218.2004
- A reach follows a roughly straight path with a bell-shaped speed curve: slow start, fastest in the middle, slow stop. STATED (review text in a 2015 paper) https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4500168/

### What trailer makers say

- Raw first-person VR footage looks shaky because the head makes many small corrections that the wearer never notices. Head tilt feels fine in the headset but looks wrong on a flat screen. Held objects can block the view. The fix is a smoothed head camera with adjustable field of view, or a third-person or mixed reality camera. STATED (Kert Gartner, tweets on page dated 2016) http://www.kertgartner.com/virtual-cinematography-for-vr-trailers
- A trailer editor calls camera smoothing "ESSENTIAL" for VR capture. He lists a HUD toggle and a head-bob toggle as wanted capture tools. STATED (Derek Lieu, 2018-05) https://www.derek-lieu.com/blog/2018/5/1/the-best-debug-tools-for-game-trailer-capture
- Half-Life: Alyx has a spectator setting "Spectator Camera Smoothing: Off, Low, Medium, High". Valve recommends Low or Medium. High is for those who want no camera roll. It also lets you pick the left or right eye. STATED (Steam Support, no date) https://help.steampowered.com/en/faqs/view/0903-351B-CFB0-FB08
- Meta tells developers to move the head slowly when capturing. The headset camera app records 1920 by 1080 at 36 frames per second with stabilisation set to Low. The developer hub records up to 2160p at 60 frames per second and 40 Mbps. Meta lists translate and rotate smoothing and a field-of-view slider as useful capture features. For third person it points to LIV and its Mixed Reality Capture Tools. STATED (Meta playbook, updated 2025-06-27) https://developers.meta.com/horizon/llmstxt/resources/video-capture-mr-vr.md
- Meta's store rule for a trailer: between 30 seconds and 2 minutes, 16:9, with no black bars. This applies to store listings, not to a showcase film. STATED (Meta VRC.Quest.Asset.7, updated 2025-07-29) https://developers.meta.com/vr/resources/vrc-quest-asset-7/
- Pacing guidance with numbers (how long players pause, how fast they walk in VR): no source found. UNKNOWN.

### Open datasets of real VR head and hand motion

- "Who Is Alyx?": 71 players of Half-Life: Alyx, over 110 hours, two sessions of about 45 minutes each. It has headset and both controller positions and rotations at about 15 Hz or 90 Hz, button presses and screen recordings. Licence CC BY-NC-SA 4.0. It is the closest match to a walk-through adventure. STATED (GitHub, no date) https://github.com/cschell/who-is-alyx
- BOXRR-23: 4.7 million recordings from 105,852 users, head and hand motion at 60 to 144 Hz, from Beat Saber and Tilt Brush. Licence CC BY-NC-SA 4.0 plus a data use agreement. STATED (arXiv, 2023-09-30) https://arxiv.org/html/2310.00430v1
- Nymeria: 300 hours of daily activity from 264 people with full-body motion, head and wrist tracks. Licence CC BY-NC 4.0. STATED (Project Aria, no date) https://www.projectaria.com/datasets/nymeria/
- All three licences are non-commercial.

## Question 7. Open image-to-3D models that can run on the owner's RTX 5080 (16 GB)

### Measured on an RTX 5080 or a 16 GB card

- TRELLIS.2 and Pixal3D on an RTX 5080 (16 GB), Windows 11, ComfyUI 0.38.0, models already loaded. TRELLIS.2 took 53 seconds for 97,000 triangles, 137 seconds for 295,000 and 145 seconds for 692,000. Pixal3D took 38, 81 and 111 seconds for the same sizes. Textures were 2048 or 4096 for colour, metallic and roughness, with baked normal and ambient occlusion maps. Total card memory peaked at about 14 to 15 GB. No run ran out of memory. MEASURED (Local3D, no date) https://github.com/arashsajjadi/Local3D/blob/main/docs/QUALITY.md
- TRELLIS.2 on an RTX 5070 Ti (16 GB), official code under WSL2: 24 of 24 runs generated. Median generation time was about 24 seconds at 512, 55 to 98 at 1024, and 123 to 132 at 1536. Peak memory with a patch was 6.4 GiB allocated at 1536. One official 1536 export failed with a driver error. Six of 23 files had bad normals. Native output has two 4096 maps. MEASURED (Digital Garden, 2026-11-02) https://digitalgarden.si/blog/trellis-2-16gb-vram-rtx-5070-ti/
- Pixal3D with quantised weights on an RTX 4070 (12 GB): about 7 GB peak, about 340 to 356 seconds, 1.37 million vertices, PBR at 2048 or 4096. MEASURED (GitHub notes, no date) https://github.com/carroyoaesa/comfyui-trellis2-pixal3d-rtx40-ada-sm89-wheels-debian13/blob/main/docs/05-pixal3d-on-12gb.md
- RTX 50 cards need newer PyTorch and CUDA builds than the model readmes pin. One recipe uses PyTorch 2.7 with CUDA 12.8 for Hunyuan3D 2.1. STATED (Smeltcore, 2026-05-29) https://smeltcore.com/recipes/hunyuan3d-2-1-on-rtx-5080-image-to-mesh-3d-generation-shape-only/

### Model by model

- Hunyuan3D 2.0: open weights. 6 GB for shape, 16 GB for shape plus texture. Texture is baked colour, not PBR. A 16 GB card is at the stated limit. STATED (TripoSR blog, updated 2026-09-08) https://triposr.org/blog/hunyuan3d-versions
- Hunyuan3D-2GP ("GPU poor" build of 2.0, 2mini, 2mv and Turbo variants): shape runs in 6 GB. Shape plus texture is listed at 24.5 GB in total, with memory profiles that offload to system memory. Time not stated. STATED (GitHub, news to 2025-03-19) https://github.com/deepbeepmeep/Hunyuan3D-2GP
- Hunyuan3D 2.1: open weights with PBR textures. 10 GB for shape, 21 GB for texture, 29 GB for both. Windows, macOS and Linux. STATED (GitHub, 2025-06-13) https://github.com/tencent-hunyuan/hunyuan3d-2.1
- Hunyuan3D 2.1 on an RTX 5080: shape fits. The texture stage is expected to run out of memory. No RTX 5080 timing exists. The --low_vram_mode flag only empties the cache. A community offload patch (mmgp) was reported working on a 12 GB RTX 3080 at 768 pixels, with no time or memory numbers. STATED (Smeltcore, 2026-05-29) https://smeltcore.com/recipes/hunyuan3d-2-1-on-rtx-5080-image-to-mesh-3d-generation-shape-only/ and (guide, 2026-11) https://www.bestfreewebresources.com/hunyuan3d-2-1-comfyui-guide and (GitHub issue, 2025-06) https://github.com/Yuan-ManX/ComfyUI-Hunyuan3D-2.1/issues/2
- Hunyuan3D 2.1 times on 24 GB cards: shape about 20 seconds and texture about 15 seconds on an RTX 4090. STATED (Clore guide, no date) https://docs.clore.ai/guides/3d-generation/hunyuan3d
- Hunyuan3D 2.5, 3.0, 3.1 and 3.6: no open weights, so no local run. STATED (TripoSR blog, updated 2026-09-08) https://triposr.org/blog/hunyuan3d-versions and, for 3.6, (i-SCOOP, 2026-11-30) https://www.i-scoop.eu/tencent-hy3d-3-6/
- Hunyuan licence (2.0, 2.1 and Hunyuan3D-Part): Tencent community licence. It does not apply in the European Union, the United Kingdom and South Korea. Use above 1 million monthly active users needs a separate licence. No revenue limit. Tencent claims no rights in outputs. It forbids using outputs to improve other AI models. One reading says section 5(c) also bars use of outputs outside the licensed territory. STATED (licence text) https://huggingface.co/tencent/Hunyuan3D-2/blob/main/LICENSE and https://huggingface.co/tencent/Hunyuan3D-Part/blob/main/LICENSE.txt and (guide, 2026-11) https://www.bestfreewebresources.com/hunyuan3d-2-1-comfyui-guide
- TRELLIS (version 1): MIT for models and most code. Needs at least 16 GB. Output is GLB with a 1024 baked texture in the example; PBR is not specified. Some submodules have their own licences. On an RTX 5080 it sits at the memory floor and no timing is published. STATED (GitHub) https://github.com/microsoft/trellis and (Smeltcore, 2026-05-29) https://smeltcore.com/recipes/trellis-image-large-on-rtx-5080-image-to-3d-mesh-generation-at-the-16-gb-floor/
- TRELLIS.2: MIT. Officially needs 24 GB and Linux. It runs on 16 GB in practice (see measured results above). On an H100 it takes 3, 17 and 60 seconds at 512, 1024 and 1536. STATED (GitHub) https://github.com/microsoft/TRELLIS.2
- TRELLIS.2 licence catch: the original pipeline uses NVIDIA nvdiffrast and nvdiffrec, whose licence allows only non-commercial use. A Microsoft collaborator says they are only for visualisation and can be left out, and that the DINOv3 licence should be checked. The native ComfyUI version (August 31, 2026) removes both NVIDIA parts and says it puts no licence limits on assets. STATED (GitHub issue, 2025-12-24 reply) https://github.com/microsoft/TRELLIS.2/issues/22 and (Comfy blog, 2026-08-31) https://blog.comfy.org/p/trellis2-and-pixal3d-are-now-native
- Pixal3D: the GitHub page says MIT. The licence file with the weights says academic use only, no commercial or production use, and not intended for the European Union. So its output is not cleared for a public commercial project. STATED https://github.com/TencentARC/Pixal3D and https://huggingface.co/TencentARC/Pixal3D/raw/main/LICENSE
- Stable Fast 3D: about 6 GB. Under 1 second per model. Low-polygon mesh with UVs, de-lit colour, and roughness and metallic values. Windows support is experimental. Stability Community License, free up to US $1,000,000 annual revenue. STATED (GitHub and model card) https://github.com/Stability-AI/stable-fast-3d and https://huggingface.co/stabilityai/stable-fast-3d
- SPAR3D: 10.5 GB by default, about 7 GB in low-memory mode, which is slower. Same Stability licence family. Time not stated. STATED (GitHub) https://github.com/Stability-AI/stable-point-aware-3d
- TripoSG: MIT. Needs more than 8 GB. Shape only, no texture. Time not stated. Its default background remover (RMBG-1.4) is non-commercial without a licence from BRIA. STATED (model card) https://huggingface.co/VAST-AI/TripoSG and (AgentGid, 2026-11-30) https://agentgid.com/assets/triposg/
- TripoSF: MIT. Only the shape autoencoder is released, not a generator. Needs 12 GB or more at 1024. STATED (GitHub, 2025-03) https://github.com/VAST-AI-Research/TripoSF
- Step1X-3D: Apache-2.0. Geometry plus texture needs 27 to 29 GB and 152 seconds. It does not fit 16 GB as documented. PBR and texture size are not stated. STATED (GitHub, 2025-05-13) https://github.com/stepfun-ai/Step1X-3D
- Direct3D-S2: MIT. 10 GB at 512 and about 24 GB at 1024. Texture output is not specified. A community low-memory fork runs 512 in 4 GB in about 75 seconds and 1024 in 8 GB in about 280 seconds. STATED (GitHub) https://github.com/DreamTechAI/Direct3D-S2 and https://github.com/Vxtzq/Direct3D-S2-LowVram
- PartCrafter (part-aware): MIT. Needs 8 GB or more. Makes separate parts. Textures are not mentioned. Time not stated. STATED (GitHub) https://github.com/wgsxm/PartCrafter and https://github.com/wgsxm/PartCrafter/blob/main/LICENSE
- Hunyuan3D-Part (part-aware): Tencent licence with the same territory limits. Memory need UNKNOWN. STATED https://huggingface.co/tencent/Hunyuan3D-Part/blob/main/LICENSE.txt
- UltraShape 1.0: Apache-2.0 checkpoint, but upstream Hunyuan terms apply. It refines a coarse Hunyuan3D 2.1 mesh. No textures. A guide lists 24 GB as a cautious floor. STATED (LocalClaw, no date) https://localclaw.io/3d/ultrashape-1
- Hi3D V1.0: geometry refinement only, validated on a 96 GB card. Licence allows commercial use under 200,000 monthly users or $1 million monthly revenue with a "Powered by Hi3D 1.0" notice. Not practical on 16 GB as documented. STATED https://github.com/hi3d-official/Hi3Dv1.0
- SAM 3D Objects: SAM License. Memory need not stated on its page. UNKNOWN. https://github.com/facebookresearch/sam-3d-objects
- Newest open leader: TRELLIS.2 is the highest open model on the human-vote leaderboard (Elo 999, rank 8), ahead of Pixal3D (823). MEASURED https://www.benchmark.ai/image-to-3d

### MacBook Pro M4 Pro

- Community MLX ports of TRELLIS.2 exist. They were tested on an M4 Max with 128 GB. No speed numbers and no M4 Pro test were found. UNKNOWN. STATED (Vi3W, 2026-11-21) https://vi3w.in/guides/trellis-2-for-mac and https://github.com/abosnjakovic/trellis2-mlx
- Stable Fast 3D has experimental Mac support and advises processor mode below 32 GB of unified memory. Hunyuan3D 2.0 and 2.1 list macOS. STATED https://github.com/Stability-AI/stable-fast-3d and https://github.com/tencent-hunyuan/hunyuan3d-2.1

### Blender Cycles: no graphics card versus the RTX 5080

- Yes, Cycles runs headless on a machine with no graphics card: blender -b with --cycles-device CPU. STATED (Blender manual, 2026-11-02) https://docs.blender.org/manual/en/dev/advanced/command_line/arguments.html
- Bakes use the same device as rendering, so setting the device to the graphics card speeds the bake. STATED (Turna guide, 2026-10-28) https://geturna.com/en/guides/texture-baking-blender
- OptiX needs an NVIDIA driver of at least 575 in Blender 5.2. STATED (Blender 5.2 manual, 2026-10-30) https://docs.blender.org/manual/en/5.2/render/cycles/gpu_rendering.html
- Render benchmark, Blender 5.x Open Data collected September 12, 2026: RTX 5080 on OptiX has a median score of 9,164 from 818 runs. The best desktop processor, a 16-core Ryzen 9 9950X3D2, scores 737. The score is samples per minute, so double the score is about half the time. MEASURED (Turna, data 2026-09-12) https://geturna.com/en/blender-benchmarks and (meaning of score, 2026-10-19) https://www.blender.farm/blog/blender-render-slow
- Arithmetic: 9,164 divided by 737 is about 12. So the RTX 5080 renders the benchmark scenes about 12 times faster than the fastest desktop processor in that list. A cloud builder with fewer cores would be further behind. This is a render benchmark, not a bake test.
- A second source gives the RTX 5080 a median of 9,155 from 406 runs on Blender 5.2. MEASURED (AddonRadar, 2026-11-28) https://addonradar.com/gpu/rtx-5080/
- Apple M4 Pro graphics score: 2,578 samples per minute. MEASURED (Notebookcheck, updated 2026-02-18; the page labels it "Blender 5.3 Benchmark", which does not fit that date) https://www.notebookcheck.net/Apple-M4-Pro-16-Core-GPU-Benchmarks-and-Specs.937474.0.html
- A direct lightmap bake timing, processor against RTX 5080: none found. UNKNOWN.
- A 2021 article says baking is "not supported on OptiX, falls back on CUDA". Whether that still holds in Blender 5.x is UNKNOWN. STATED (Artisticrender, 2021-05-03) https://artisticrender.com/how-to-use-the-gpu-to-render-with-blender/

### WebGPU path tracing at 3840 by 2160 on a card of this class

- No user report at 3840 by 2160 on an RTX 5080 or similar was found. UNKNOWN.
- Nearest measured points: an RTX 5070 Ti does 256 samples at 640 by 480 in 3.43 seconds. An Apple M4 Pro does a 3840 by 2160 picture at 4 samples in 6.2 to 7.2 seconds in a web page. Sources in Question 4.

## Table of tools

Prices are as read on December 1, 2026. "Arithmetic" marks a worked-out number. "Not read" means I did not find it on the pages I fetched.

| Name | What it makes | Callable by API | Price | Output formats | Licence | Source URL |
|---|---|---|---|---|---|---|
| Meshy 7.1 (API) | Textured 3D model from 1 to 4 images, PBR, up to 8K textures | Yes (paid plans) | 30 credits with 2K or 4K textures. Pro plan $20 for 1,000 credits. About $0.60 by arithmetic | GLB, OBJ, FBX, STL, USDZ, 3MF | Paid: customer owned. Free plan: CC BY 4.0 | https://docs.meshy.ai/api/pricing.md and https://www.meshy.ai/pricing |
| Meshy rigging and animation | Rig for humanoids and quadrupeds, walk and run clips | Yes | 5 credits per rig, 3 per animation | Not read | Same as Meshy plan | https://docs.meshy.ai/api/changelog.md |
| Tripo H3.1 | Textured 3D model from up to 4 views, PBR, up to 8K textures | Yes | $0.30 with standard texture. Extras $0.05 to $0.20 | GLTF, FBX, USDZ, OBJ, STL, 3MF (third-party list). Quad output comes as FBX | Paid and API: commercial use. Free: CC BY 4.0 | https://developers.tripo3d.ai/en/pricing and https://www.sloyd.ai/blog/best-3d-model-generation-apis |
| Tripo rig API | Rig by type, including hexapod, octopod, quadruped, serpentine | Yes | $0.25 per rig, $0.10 per retargeted animation | GLB, FBX | Same as Tripo API | https://developers.tripo3d.ai/en/models/rig |
| Rodin Gen-2.5 | Textured 3D model from 1 to 5 images, quads or triangles, PBR | Yes (fal, or own Business plan) | $0.40 on fal, HighPack plus $0.80. Own API from $120 per month | GLB, USDZ, FBX, OBJ, STL | Paid: "any use" | https://fal.ai/models/fal-ai/hyper3d/rodin/v2.5/llms.txt and https://hyper3d.ai/pricing |
| Hunyuan3D hosted (Hy3D 3.x) | Textured 3D model, optional PBR, up to 8 views on Tencent | Yes (Tencent Cloud, fal) | 25 credits at $0.0135 to $0.015 each on Tencent. $0.375 normal on fal, plus $0.15 for PBR | GLB, OBJ on fal (third-party list, https://www.sloyd.ai/blog/best-3d-model-generation-apis) | UNKNOWN for Tencent output. fal tags commercial use | https://www.tencentcloud.com/techpedia/148273?lang=en and https://fal.ai/models/fal-ai/hunyuan3d-v3/image-to-3d |
| Hi3D v3.0 | Very detailed textured 3D model from 1 to 4 views, PBR | Yes | $0.90 for the 2048 quality tier with texture and PBR. $2.90 for master | Not read | Not read | https://docs.hi3d.ai/en/api/getting-started/pricing |
| TRELLIS.2 hosted | Textured 3D model from one image, PBR | Yes (fal, Replicate, Hugging Face Space) | $0.25 to $0.35 on fal. About $0.20 on Replicate. Space is free within a daily quota | GLB | MIT weights. Hosted output terms UNKNOWN | https://fal.ai/models/fal-ai/trellis-2 and https://huggingface.co/spaces/microsoft/TRELLIS.2 |
| TRELLIS.2 local (native ComfyUI) | Textured 3D model, PBR maps at 2048 to 4096. 53 to 145 seconds on an RTX 5080 | Local only | Free | GLB | MIT. NVIDIA non-commercial parts removed in the ComfyUI version | https://github.com/arashsajjadi/Local3D/blob/main/docs/QUALITY.md and https://blog.comfy.org/p/trellis2-and-pixal3d-are-now-native |
| TRELLIS (version 1) local | 3D model with 1024 baked texture, needs 16 GB | Local only | Free | GLB | MIT, some submodules differ | https://github.com/microsoft/trellis |
| Hunyuan3D 2.0 local | Shape (6 GB) and baked colour texture (16 GB total) | Local only | Free | Not read | Tencent community licence. Not for EU, UK, South Korea. Separate licence above 1 million monthly users | https://huggingface.co/tencent/Hunyuan3D-2/blob/main/LICENSE |
| Hunyuan3D 2.1 local | Shape (10 GB) and PBR texture (21 GB, 29 GB total) | Local only | Free | Not read | Same Tencent licence | https://github.com/tencent-hunyuan/hunyuan3d-2.1 |
| Pixal3D local | Textured 3D model, PBR. 38 to 111 seconds on an RTX 5080 | Local only | Free | GLB | Weights: academic use only, no commercial use | https://huggingface.co/TencentARC/Pixal3D/raw/main/LICENSE |
| Stable Fast 3D | Low-polygon textured mesh in under 1 second, about 6 GB | Yes (Stability API) and local | $0.10 per generation on the API. Free locally | GLB | Stability Community License, free up to $1,000,000 annual revenue | https://docs.stability.ai/pricing and https://huggingface.co/stabilityai/stable-fast-3d |
| SPAR3D | Textured mesh from one image, 7 to 10.5 GB | Yes (Stability API) and local | $0.04 per generation on the API. Free locally | GLB | Stability Community License | https://docs.stability.ai/pricing and https://github.com/Stability-AI/stable-point-aware-3d |
| TripoSG local | Shape only, over 8 GB | Local only | Free | Mesh, format not read | MIT. Default background remover is non-commercial | https://huggingface.co/VAST-AI/TripoSG |
| Step1X-3D local | Shape and texture, 27 to 29 GB | Local only | Free | Not read | Apache-2.0 | https://github.com/stepfun-ai/Step1X-3D |
| Direct3D-S2 local | Shape, 10 GB at 512, about 24 GB at 1024 | Local only | Free | Not read | MIT | https://github.com/DreamTechAI/Direct3D-S2 |
| PartCrafter local | Shape split into parts, 8 GB or more | Local only | Free | Not read | MIT | https://github.com/wgsxm/PartCrafter |
| Seed3D 2.0 | Textured 3D model | Yes (WaveSpeed) | $0.40 per run | GLB | Not read | https://wavespeed.ai/models/bytedance/seed3d-2.0/image-to-3d |
| SAM 3D Objects | 3D object from a photo | Yes (fal) and local | $0.02 on fal | Not read | SAM License | https://fal.ai/models/fal-ai/sam-3/3d-objects |
| Anything World | Rig and animation by creature category, lists spider, scorpion, crocodile | Yes | 5 credits per rig, 5 per animate. Nano plan $30 for 100 credits | FBX, GLB, GLTF listed for paid plans | Not read | https://app.anything.world/animation-rigging |
| afk.ai | Rig with animation clips, includes a spider type | Yes | 5 cents per rig. 3 free rigs per month | GLB | Sample clips CC0. Output terms not read | https://afk.ai/developers |
| Mesh2Motion | Browser rig and animation tool with spider and snake rigs | No (browser app, open code) | Free | GLB, FBX | Code MIT. Rigs and animations CC0 | https://mesh2motion.org/ |
| threejs-procedural-spider | Code example of eight-leg procedural IK stepping | No (code) | Free | JavaScript | MIT | https://github.com/majidmanzarpour/threejs-procedural-spider |
| AnyTop | Generated motion for arbitrary skeletons, needs CUDA card | Local only | Free | Not read | MIT | https://github.com/anytop2025/anytop |
| fal PATINA | Base colour, normal, roughness, metalness, height maps from an image | Yes | $0.06 for 1024 with 5 maps | Image maps | Tagged for commercial use | https://fal.ai/models/fal-ai/patina |
| fal PATINA Material | Seamless tiling PBR material from text or image | Yes | $0.08 for a 1024 set. $0.61 for 8K | Image maps | Tagged for commercial use | https://fal.ai/models/fal-ai/patina/material |
| DeepBump | Normal map from colour image, height from normal. Runs on a processor | No (local tool) | Free | Image maps | GPL-3.0 | https://github.com/HugoTini/DeepBump |
| Depth Anything V2 Small | Depth map. 0.16 to 2.6 seconds on a processor | No (local model) | Free | Depth image | Apache-2.0 (Small only) | https://github.com/DepthAnything/Depth-Anything-V2 |
| MoGe-2 | Depth and normal maps | No (local model) | Free | Depth and normal images | Code MIT. Weight licence not stated | https://github.com/microsoft/MoGe |
| Marigold | Depth, normals, albedo, roughness, metallicity | No (local model) | Free | Image maps | Code Apache-2.0. Weights OpenRAIL++-M | https://github.com/prs-eth/marigold |
| three.js r187 | Renderer with official volumetric light, SSGI, SSR, GTAO, depth of field, motion blur, TRAA, lightmap baker | No (library) | Free | Not applicable | MIT | https://github.com/mrdoob/three.js/releases/tag/r187 and https://github.com/mrdoob/three.js/blob/r187/LICENSE |
| three-gpu-pathtracer 0.0.28 | Path-traced pictures of a three.js scene | No (library) | Free | Not applicable | MIT | https://github.com/gkjohnson/three-gpu-pathtracer/releases |
| Blender 5.2 LTS or 5.3 Cycles | Baked lightmaps and renders, headless on processor or graphics card | No (command line) | Free | Image textures | GNU GPL. "What you create with Blender is your sole property" | https://docs.blender.org/manual/en/latest/render/cycles/baking.html and https://www.blender.org/about/license/ |

## What I could not verify

- Meshy's price per credit for API use. Meshy publishes plan prices only, so $0.60 per model is arithmetic. https://www.meshy.ai/pricing
- The licence for output made on Tencent's hosted Hunyuan service. https://www.tencentcloud.com/techpedia/148273?lang=en
- The licence and output formats for Hi3D v3.0 hosted output. https://docs.hi3d.ai/en/api/getting-started/pricing
- The terms for output made on the free Hugging Face Spaces for TRELLIS.2 and Sparc3D. https://github.com/microsoft/TRELLIS.2/issues/22
- Whether TRELLIS.2 output is fully cleared for commercial use. The weights are MIT. The project page says "not intended for commercial use". A Microsoft collaborator says to check the DINOv3 licence. I did not read the DINOv3 licence. https://microsoft.github.io/TRELLIS.2/ and https://github.com/microsoft/TRELLIS.2/issues/22
- Pixal3D's licence. GitHub says MIT and the weight licence file says academic use only. https://github.com/TencentARC/Pixal3D
- Any independent test of these generators on tree roots, rock, spiders, scorpions or alligators.
- Whether Anything World really rigs spiders and scorpions today. Its app lists them and a third-party guide says "coming soon". https://app.anything.world/animation-rigging
- Whether afk.ai covers scorpions and alligators, and its output licence. https://afk.ai/developers
- Whether Rodin rigging is available by API. https://hyper3d.ai/changelog
- Any independent quality test of AI-made tarantula, scorpion or alligator animation.
- Prices of Mint, M-XR and fal PATINA Material Extract.
- Processor speed of MoGe-2, Marigold, Depth Anything 3 and StableNormal. The MoGe-2 weight licence and the DSINE licence.
- Samples and seconds per frame for three-gpu-pathtracer at 3840 by 2160 on an RTX 5080 class card. Only smaller sizes and an Apple M4 Pro number were found.
- Whether lavapipe can serve as the WebGPU backend in headless Chrome.
- Whether the three.js r187 LightMapper and LightProbeGrid bake work, and how fast, under software WebGPU.
- Fur and hair quality in three.js. Only community projects were found and I did not fetch them.
- Measured lightmap bake times in Blender Cycles, on a processor or on the RTX 5080. Only render benchmark scores were found.
- Whether Cycles baking uses OptiX in Blender 5.x or falls back to CUDA.
- Whether headless use works for The Lightmapper and blender_gltf_baker add-ons.
- A measured Hunyuan3D 2.1 PBR texture run on a 16 GB card. Tencent states 21 GB for the texture stage.
- Time per model for Hunyuan3D-2GP, SPAR3D, TripoSG, Direct3D-S2 (official) and PartCrafter on a 16 GB card.
- Any local image-to-3D timing on a MacBook Pro M4 Pro.
- The Notebookcheck M4 Pro score is labelled "Blender 5.3" on a page updated in February 2026, before Blender 5.3 came out. Treat that number with care. https://www.notebookcheck.net/Apple-M4-Pro-16-Core-GPU-Benchmarks-and-Specs.937474.0.html
- Idol Max. I found only its leaderboard rank.
- Numbers for human pacing in VR (pause lengths, walking speed chosen by players).
- A motion dataset with a licence that allows commercial use. All three found are non-commercial.

## What looks most promising and why

For hosted generation, Hi3D v3.0 leads the human vote but costs $0.90, Meshy 7.1 leads on thin structures at about $0.60 by arithmetic, and Tripo H3.1 is the cheapest strong option at $0.30 and has a $0.25 rig API with eight-leg and quadruped types (https://www.benchmark.ai/image-to-3d, https://developers.tripo3d.ai/en/pricing). For free generation, TRELLIS.2 in native ComfyUI on the owner's RTX 5080 is the only open model with a measured 16 GB run, PBR maps up to 4096 and an MIT licence, at 53 to 145 seconds per model (https://github.com/arashsajjadi/Local3D/blob/main/docs/QUALITY.md). For the creatures, procedural leg stepping has a working MIT three.js example and plants feet on real ground, while preset spider clips exist at afk.ai and Mesh2Motion; scorpion and alligator clips are unproven (https://github.com/majidmanzarpour/threejs-procedural-spider, https://afk.ai/auto-rig/spider). For materials, fal PATINA is cheap at $0.06 to $0.08 per set (https://fal.ai/models/fal-ai/patina). For rendering, three.js r187 with WebGPURenderer now ships the wanted effects as official examples, but software WebGPU measured 1.4 to 3.0 times slower than software WebGL, and path tracing is practical only on a graphics card (https://github.com/mrdoob/three.js/blob/r187/examples/files.json, https://github.com/codepawl/crucible/blob/main/docs/webgpu-decision.md, https://zz85.github.io/midiviz/pathtrace/). For baked light, Blender Cycles runs headless on a processor, and the RTX 5080 scores about 12 times the best desktop processor on the render benchmark (https://geturna.com/en/blender-benchmarks). For the human look, the strongest measured facts are the 1 second head look-ahead before turns, the 2 Hz head bob of 10 to 35 millimetres, and the trailer makers' rule to smooth the head camera (https://pubmed.ncbi.nlm.nih.gov/9774163/, https://pubmed.ncbi.nlm.nih.gov/10442403/, http://www.kertgartner.com/virtual-cinematography-for-vr-trailers).

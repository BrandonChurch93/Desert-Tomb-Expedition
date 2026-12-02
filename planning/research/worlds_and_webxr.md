# Generated worlds, Gaussian splats and WebXR: research findings

Research date: December 1, 2026. Every page cited below was fetched on that date. The date in brackets after each claim is the date printed on the source page. "Undated" means the page shows no date.

Labels used:

- STATED means vendor documentation, a licence text, or a claim by a person or site, with no independent test.
- MEASURED means a test with numbers, run by someone other than the vendor unless noted.
- UNKNOWN means I searched and found no answer.

Headline facts that change the picture:

- STATED: World Labs is shutting Marble and the Marble API down on January 8, 2027. New Marble accounts can no longer be created. Its replacement is a separate product called Atlas. (undated notice) https://docs.worldlabs.ai/discontinuation
- STATED: Meta Quest Browser 156.0 added support for WebGPU in WebXR. (Nov 13, 2026) https://developers.meta.com/vr/downloads/package/browser/156.0/
- STATED: Chrome no longer falls back to software WebGL on its own. Software WebGL needs the flag `--enable-unsafe-swiftshader`. (page created Oct 23, 2024, status Deprecated, milestone 139) https://chromestatus.com/feature/5166674414927872

## Question 1. Generated 3D worlds

### World Labs Marble

- STATED: Marble and the World API are discontinued on January 8, 2027. After that date worlds cannot be created, opened or downloaded. Plan changes and credit purchases end December 8, 2026. File links stay live until February 28, 2027. Accounts, worlds and credits do not move to Atlas. (undated) https://docs.worldlabs.ai/discontinuation
- STATED: The Marble home page says new accounts can no longer be created. (undated) https://marble.worldlabs.ai/
- STATED: AMD signed an agreement to acquire World Labs on September 28, 2026. Closing was expected by the end of 2026. (page updated Nov 30, 2026) https://radiancefields.com/platforms/world-labs
- STATED: Current version. Marble 1.1 and Marble 1.1 Plus were added April 2, 2026 and are the newest. Marble 1.0 and 1.0 Draft remain. https://docs.worldlabs.ai/marble/release-notes
- STATED: API model names are `marble-1.1-plus`, `marble-1.1`, `marble-1.0` (default) and `marble-1.0-draft`. (undated) https://docs.worldlabs.ai/api/models
- STATED: Inputs. Text, one image, several images (front, back, left, right, or automatic), a 360 panorama, video under 100 MB, and a 3D layout made in the Chisel tool. (undated) https://docs.worldlabs.ai/
- STATED: Time. A world takes about 5 minutes. A draft takes about 20 seconds. Expanding a world takes about 5 minutes. A high-quality mesh takes about 1 hour. (undated) https://docs.worldlabs.ai/
- STATED: World size. Marble 1.1 Plus "automatically expands its coverage of 3D space to generate bigger worlds when possible". No size in metres is given. (undated) https://docs.worldlabs.ai/marble/models
- UNKNOWN: The size of a Marble world in metres. No World Labs page states it.
- STATED: Worlds can be expanded in a chosen direction and several worlds can be joined (Compose). (undated) https://docs.worldlabs.ai/
- MEASURED (hands-on review, no numbers): Quality away from the start point. A small core area looked convincing. Quality fell off clearly outside it. Detail blurred, most visibly in VR. Downloading the splats did not fix the blur. The reviewers think expansion works about twice per world. (Sept 26, 2026) https://design4real.de/en/world-labs-marble-practical-test/
- MEASURED (hands-on, no numbers): A one-image Marble scene on Quest 3 looked clearly worse than Meta Hyperscape captures. Splat artifacts grew with distance from what the input image showed. Parts outside the image are invented. (Nov 22, 2025) https://www.uploadvr.com/marble-turns-an-image-into-a-webxr-volumetric-scene-in-minutes/
- STATED: Export formats. Splats as SPZ (about 2 million splats, or about 500,000 low-resolution) and PLY. Collider mesh as GLB with 100,000 to 200,000 triangles. High-quality mesh as GLB with about 600,000 textured triangles or about 1 million vertex-colour triangles. Panorama as PNG at 2560x1280. (undated) https://docs.worldlabs.ai/marble/export/specs
- STATED: The mesh has holes and floating pieces. The splat is the highest-fidelity output. (undated) https://docs.worldlabs.ai/marble/export/mesh
- MEASURED (hands-on, no numbers): The reviewers found exported meshes poor and advise against relying on them. (Sept 26, 2026) https://design4real.de/en/world-labs-marble-practical-test/
- STATED: API. It is called the World API. Base address `https://api.worldlabs.ai`. Key sent in the header `WLT-Api-Key`. Start with `POST /marble/v1/worlds:generate`. Poll `GET /marble/v1/operations/{id}`. (undated) https://docs.worldlabs.ai/api
- STATED: API price. $1.00 buys 1,250 credits. Minimum purchase $5. A standard world costs 1,500 to 1,600 credits, about $1.20 to $1.28. Marble 1.1 Plus costs 1,500 to 3,100 credits. A high-quality mesh costs 3,500 credits, $2.80. (undated) https://docs.worldlabs.ai/api/pricing
- STATED: API limit. About 3 requests per minute and 60 per hour by default. (undated) https://docs.worldlabs.ai/api/rate-limits
- STATED: App plans. Free $0 with no export. Standard $20, Pro $35, Max $95 per month. (undated) https://marble.worldlabs.ai/pricing
- STATED: Licence. Free and Standard are "Low-Tier Access": personal, non-commercial use only. Pro or higher, or paid API use, is "Eligible Paid Access": the customer owns outputs and may publish them for any purpose, including commercial. Attribution on request. (page says last updated "11.10.26"; the day and month order is not stated) https://worldlabs.ai/terms-of-service
- STATED: Waitlist or open. Closed to new accounts because of the shutdown. (undated) https://marble.worldlabs.ai/

### World Labs Atlas (the replacement)

- STATED: Atlas was announced September 1, 2026. It takes text, images, video and 3D as input. It outputs images, video up to 1 minute at 1440p, panoramas, depth, point clouds and 3D Gaussian splats. (Sept 1, 2026) https://worldlabs.ai/blog/atlas
- STATED: Atlas opened to self-serve sign-in on November 12, 2026, with browser apps and public API endpoints. (Nov 13, 2026) https://genativity.com/news/world-labs-atlas-public-access-no-published-price
- STATED: The apps are Viewfinder, Chisel, Relight and Splats to Mesh. (updated Nov 21, 2026) https://aitoolsreview.co.uk/insights/world-labs-atlas
- STATED: API. Base address `https://api.atlas.worldlabs.ai/api/v2`. Key in header `WLT-Api-Key`. Command-line tool `npm install -g @worldlabsai/cli`. (undated) https://docs.atlas.worldlabs.ai/quickstart.md
- STATED: An MCP server for agents is at `https://api.atlas.worldlabs.ai/mcp`. (undated) https://docs.atlas.worldlabs.ai/mcp.md
- STATED: API tasks include atlasTextToImage, images2PosedRGBD (1 to 64 images), atlasGenerate (new views along target cameras), atlasChisel (3D blockout to images), posedImages2Splats and splats2Mesh. (undated) https://docs.atlas.worldlabs.ai/llms.txt
- STATED: posedImages2Splats takes 2 to 512 posed frames and returns SPZ. A refined run costs 5,000 credits ($5) and takes 15 to 30 minutes. A draft run costs 500 credits ($0.50) and takes about 30 seconds. Failed runs are free. (undated) https://docs.atlas.worldlabs.ai/posed-images-to-splats.md
- STATED: splats2Mesh returns GLB with textures up to 8192 pixels and optional collider boxes. (undated) https://docs.atlas.worldlabs.ai/api-reference/splats2-mesh.md
- STATED: Billing. 1,000 credits per US dollar. Credits do not expire. Image edit 125 credits. Image upscale 10 credits. A Frameboy real-time session costs 500 credits per session of up to 1 minute. (undated) https://docs.atlas.worldlabs.ai/billing.md
- UNKNOWN: The price of atlasGenerate, images2PosedRGBD and splats2Mesh. The docs point to a rate card that is only visible after sign-in. (updated Nov 21, 2026) https://aitoolsreview.co.uk/insights/world-labs-atlas
- STATED: Rate limits are "To be announced". (undated) https://docs.atlas.worldlabs.ai/rate-limits.md
- STATED: Weaknesses in World Labs' own docs. From one image, the camera can turn about half the field of view, or move about a third of typical scene depth, before Atlas invents content. A single room needs 8 to 16 views. Large open spaces go fuzzy with distance. Sky, foliage, thin structures, plain walls, windows, people and moving water are weak. Inconsistent generated views cause ghosting. (undated) https://docs.atlas.worldlabs.ai/splat-best-practices.md and https://docs.atlas.worldlabs.ai/build-a-scene.md
- UNKNOWN: Atlas scene size in metres. Not stated.
- STATED: Atlas uses the same terms of service text as Marble. (undated) https://docs.atlas.worldlabs.ai/terms-of-service.md

### Tencent HunyuanWorld family

- STATED: HunyuanWorld 1.0 was released July 26, 2025. It turns text or an image into a panorama, then a layered mesh world. A lite version for consumer cards such as the RTX 4090 was released August 15, 2025. (repo news list) https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0
- STATED: HunyuanWorld-Voyager was released September 2, 2025. It makes RGB-D video along a camera path, which converts to a PLY point cloud. It needs 60 GB of GPU memory at 540p. (repo) https://github.com/Tencent-Hunyuan/HunyuanWorld-Voyager
- STATED: HunyuanWorld 1.1 (WorldMirror) was released October 22, 2025. It turns several images or a video into 3D Gaussians, point maps, depth, normals and cameras. (repo) https://github.com/Tencent-Hunyuan/HunyuanWorld-Mirror
- STATED: HunyuanWorld 1.5 (WorldPlay) was released December 18, 2025. It is real-time video, not an exportable 3D world. (repo news list) https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0
- STATED: HY-World 2.0 was released April 16, 2026. WorldMirror 2.0 code and weights came April 16. HY-Pano 2.0 came May 11. WorldStereo 2.0 and the world-generation code came May 18. A product update named HY-World 2.1 came in July 2026. Outputs are 3D Gaussian splats, meshes and point clouds. (repo) https://github.com/Tencent-Hunyuan/HY-World-2.0
- STATED (third-party registry): HY-World 2.0 world generation recommends four or more GPUs and was tested with eight H20 cards. (last verified Sept 29, 2026) https://github.com/rishsadh/world-model-registry
- STATED: Callable from a script on fal.ai. The endpoint `fal-ai/hunyuan_world` costs $0.15 per image. It returns a panorama image only, not a 3D world. (undated) https://fal.ai/models/fal-ai/hunyuan_world/llms.txt
- STATED (third-party registry): Scenario hosts "HY World" image-to-splat, multi-view-to-splat and skybox-to-splat. Plans are $15, $45 and $75 per month. Price per generation is not published. (last verified Sept 29, 2026) https://github.com/rishsadh/world-model-registry
- UNKNOWN: A Tencent-run paid API for HY-World 2.0. The repo names a hosted product page but no API. https://github.com/Tencent-Hunyuan/HY-World-2.0
- UNKNOWN: HunyuanWorld on Replicate. I found no listing.
- STATED: Licence. All versions use a Tencent community licence. The licence does not apply in the European Union, the United Kingdom or South Korea. Outputs may not be used or displayed outside the allowed territory. Tencent claims no rights in outputs. Outputs may not be used to improve other AI models. Companies with more than 1 million monthly users need a separate licence. (licence dated July 27, 2025) https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/main/LICENSE and (dated April 15, 2026) https://github.com/Tencent-Hunyuan/HY-World-2.0/blob/main/License.txt

### Other generators

- STATED: Meta WorldGen. Research shown November 21, 2025. Text to a textured mesh world of 50 by 50 metres. Not available to developers. https://www.meta.com/blog/worldgen-3d-world-generation-reality-labs-generative-ai-research/
- STATED: NVIDIA Lyra 2.0. Released April 15, 2026. One image plus a camera path gives a video, then a Gaussian splat PLY. Stated hardware is one H100 with 80 GB. Video generation takes about 9 minutes per 80 frames, or about 35 seconds in the distilled mode. Code is Apache 2. Model weights are under the "NVIDIA Internal Scientific Research and Development Model License". No hosted API. (repo) https://github.com/nv-tlabs/lyra/tree/main/Lyra-2
- STATED: SpAItial. Models are Echo-2, Echo HQ and Echo-3. API base `https://api.spaitial.ai/v1`, bearer key, `POST /v1/worlds`. (undated) https://docs.spaitial.ai/api/getting-started.md
- STATED: SpAItial price. 1 credit is $0.01. An Echo-2 world from text or image costs 160 credits ($1.60). From a panorama it costs 115 credits ($1.15). Echo HQ costs 800 credits ($8.00). Exports cost nothing. Plans: Free $0 with 800 credits, Standard $49.99 per month, Pro $99.99 per month. Commercial rights are listed only for Pro and Enterprise. (undated) https://docs.spaitial.ai/api/credits-billing.md
- STATED: SpAItial exports. Splats as SPZ, SOG and PLY. Collision mesh as PLY, about 700,000 triangles at full size. Textured mesh (GLB, FBX, USDZ, OBJ) only for Echo-3 scans. (undated) https://docs.spaitial.ai/worlds/download-export.md
- UNKNOWN: Whether the SpAItial API is open to all or needs approval. Not stated. https://docs.spaitial.ai/api/getting-started.md
- STATED: Odyssey. Odyssey-3 makes live video, not 3D. The API is by request. No public price. No open weights. (checked Oct 20, 2026) https://techpilot.ai/tools/odyssey-3/
- STATED: Google Genie 4 is on the Gemini API. It generates continuous worlds with sound, at 720p and 24 frames per second. The post does not say whether any 3D export exists. (Nov 19, 2026) https://blog.google/innovation-and-ai/technology/developers-tools/genie-4-in-gemini-api/
- STATED: Project Genie, Google's web app for Genie, is open to Google AI Ultra subscribers. Google AI Pro subscribers can join a waitlist. (undated) https://support.google.com/labs/answer/16875695?hl=en
- STATED (search snippet only, page not fetched): Genie 4 was introduced on November 18, 2026. (Nov 20, 2026) https://picir.ai/m/genie-4
- STATED: Genie 4 API price. Video output costs about $0.10 per second. No free tier. (undated) https://ai.google.dev/gemini-api/docs/pricing
- STATED: Project Genie lets the user download a video of the session. No 3D export is described. (undated) https://support.google.com/labs/answer/16875695?hl=en
- STATED: Stability AI. Stable Virtual Camera (paper March 18, 2025, checkpoint 1.1 June 2025) makes new camera views as video, not a 3D file. Licence is the Stability AI Non-Commercial License. https://huggingface.co/stabilityai/stable-virtual-camera
- UNKNOWN: Any newer Stability AI product that exports a walkable 3D world. I found none.
- STATED: Mint Worlds API. A prompt plus up to 8 images gives a RAD splat and a GLB collider. Open to Mint subscribers. Price is in credits and is not printed on the page. Output licence is not stated. (Nov 12, 2026) https://mint.gg/ai-3d-world-generator
- STATED (third-party registry): Other open generators. Matrix-3D (MIT, 16 GB minimum). FlashWorld (code Apache-2.0, weights tagged CC BY-NC-SA 4.0). WorldGen by Ziyang Xie (Apache-2.0 but depends on FLUX.1-dev, which is non-commercial). (last verified Sept 29, 2026) https://github.com/rishsadh/world-model-registry

## Question 2. Gaussian splats in three.js

### Spark

- STATED: Newest version is 2.4.0, dated October 19, 2026. Version 2.0.0 (April 14, 2026) added level of detail, streaming, the RAD format, paging and `SparkXr`. https://github.com/sparkjsdev/spark/blob/main/CHANGELOG.md
- STATED: Licence is MIT. (page updated Nov 30, 2026) https://radiancefields.com/platforms/world-labs
- STATED: Features. Fuses splats and meshes in the three.js pipeline. Several splat objects sorted together correctly. Colour editing, displacement and skeletal animation at runtime. Reads PLY, SPZ, SPLAT, KSPLAT and SOG. Uses three.js `WebGLRenderer` (WebGL2). (undated) https://github.com/sparkjsdev/spark
- STATED: Level of detail. A fixed splat budget per frame, 500,000 to 2.5 million depending on device. A 16-million-splat pool on the graphics card in 64,000-splat pages. Demos with 40 million and 100 million+ splats. (April 14, 2026) https://worldlabs.ai/blog/spark-2.0
- STATED: WebXR. Spark supports WebXR on WebGL2 through `SparkXr`, with hand input. (undated) https://sparkjs.dev/radix/docs/why.html
- STATED: Runtime editing. `SplatEdit` shapes (sphere, box, cone and others) can multiply, set or add colour, and displace splats. The docs say this can "simulate simple lighting". There are no surface normals and no shadows in this feature. (undated) https://sparkjs.dev/docs/splat-editing/
- STATED: Quest 3 budget. "1 million splats or less". For VR set `maxStdDev` to `Math.sqrt(5)`. Keep `antialias: false`. (undated) https://sparkjs.dev/docs/performance/
- STATED: A Spark contributor wrote that at full resolution Quest 3 "can only barely handle 500K–1M splats". (Sept 11, 2026) https://github.com/sparkjsdev/spark/issues/400
- STATED: Spark's default level-of-detail budget on a Quest is 500,000 splats. (Oct 2, 2026, quoting Spark docs) https://graspable.dev/blog/gaussian-splat-performance-webxr
- MEASURED (not on a headset): Headless Chrome on an M1 Max laptop, at the Quest 3 frame size 4128x2208. A 500,000-splat world took a median 6.9 to 7.5 ms per frame. (Oct 2, 2026) https://graspable.dev/blog/gaussian-splat-performance-webxr
- UNKNOWN: A measured frame rate for Spark in the Quest 3 browser. I found none.
- UNKNOWN: Any splat number for Quest 3S. I found none. STATED: Quest 3S has the same chip and memory as Quest 3 and fewer pixels per eye (1832x1920 against 2064x2208). (undated) https://www.meta.com/quest/compare/
- MEASURED (native Unity app, not web): On Quest 3, 72 frames per second held with splat objects of 50,000 and 100,000 splats. 59 on average at 200,000. 36 in dense indoor views at 200,000. (Oct 29, 2026) https://radiancefields.com/splatxr-brings-interactive-gaussian-splats-to-quest-3
- STATED (spoken report by the makers, Unity app on the headset, not web): A cut-down splat of about 600,000 to 800,000 splats ran at about 40 to 50 frames per second on Quest 3, and slower when the splat got bigger. (Nov 7, 2026) https://creators.spotify.com/pod/profile/michal-gula4/episodes/Gaussian-splats-in-a-VR-headset-what-a-standalone-Quest-3-handles-e3rsj89
- STATED: Radix 0.0.1 is an experimental WebGPU splat renderer for three.js from the Spark team. It has no level-of-detail selection yet. WebGPU XR is not verified on a headset. (undated) https://sparkjs.dev/radix/docs/why.html and https://sparkjs.dev/radix/docs/xr.md.html
- STATED (vendor test): Radix drew 10 million splats in 9.2 ms against 16.5 ms for Spark 2.3.1 on an M3 Max. (Oct 9, 2026) https://sparkjs.dev/radix/docs/ref/performance.html

### Alternatives

- STATED: GaussianSplats3D is no longer developed. Its author points users to Spark. (repo, fetched Dec 1, 2026) https://github.com/mkkellogg/GaussianSplats3D
- STATED: three.js r186 (September 8, 2026) ships a native `GaussianSplat` renderer for both WebGL and WebGPU. It has no level of detail and no streaming. It supports raycasting against splats. (updated Nov 30, 2026) https://radiancefields.com/platforms/three-js
- STATED: PlayCanvas Streamed SOG stores a scene as chunks at several detail levels and loads them by distance under a global splat budget. (undated) https://developer.playcanvas.com/user-manual/gaussian-splatting/building/lod-streaming/
- STATED: PlayCanvas default splat budget is 1 million. Mobile example 1 million. Desktop example 3 million or more. No number is given for XR. (undated) https://developer.playcanvas.com/user-manual/gaussian-splatting/building/performance/
- STATED: PlayCanvas relighting lights a simple proxy mesh with normal lights, including shadow-casting point-style lights, and transfers the result onto the splats per pixel. Quality depends on how well the proxy mesh matches. No speed numbers are given. (undated) https://developer.playcanvas.com/user-manual/gaussian-splatting/building/relighting/
- STATED: PlayCanvas is MIT. It is its own engine, not three.js. (Sept 30, 2026) https://www.ar-go.co/blog/gaussian-splatting-platforms/
- STATED: Babylon.js 9.0 (March 26, 2026) reads PLY, splat, SPZ and SOG. Splats can cast shadows. Several splat assets sort together and each part can move. https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0/
- STATED: Babylon.js also streams PlayCanvas-style Streamed SOG bundles and supports voxel-based shadows on splats. (undated) https://doc.babylonjs.com/features/featuresDeepDive/mesh/gaussianSplatting
- STATED: gsplat.js (Hugging Face) is MIT and has its own WebGL renderer. The page shows no releases and no three.js integration. (repo, fetched Dec 1, 2026) https://github.com/huggingface/gsplat.js
- STATED: Needle Engine supports splats through Spark. (Sept 30, 2026) https://www.ar-go.co/blog/gaussian-splatting-platforms/

### What does not work well with splats

- STATED: Lighting is baked into splat colours. Splats have no surfaces, so collision needs a separate mesh. Splats are mostly static. (undated) https://developer.playcanvas.com/user-manual/gaussian-splatting/what-is-gaussian-splatting/
- STATED: In Epic's engine, splats are unlit, cast and receive no shadows, do not appear in reflections, have no collision, and draw on top of water and glass. (Nov 18, 2026) https://dev.epicgames.com/documentation/fortnite/gaussian-splats-technical-reference-in-uefn?lang=en-US
- MEASURED: Changing lighting. A simple relight of 500,000 splats in Spark 2.1.0 on an M5 MacBook cost 60 to 65 ms per light on the processor. The tester said it looked like a colour grade, not a moved light, and recommends putting movable lights on meshes. (Nov 18, 2026) https://vinc.ai/blog/relighting-gaussian-splats
- STATED: Shadows. spark-shadow 0.1.0 adds approximate shadows both ways between splats and meshes for Spark 2.4. Large splats and translucent areas show artifacts. Baked lighting stays. No speed numbers. (Nov 30, 2026) https://radiancefields.com/spark-shadow-adds-real-time-gaussian-splat-shadows-to-spark
- STATED: On Quest 3, a Spark splat plus MSAA plus a shadow map redrawn every frame hangs the WebXR session. The issue is open. (Sept 11, 2026) https://github.com/sparkjsdev/spark/issues/400
- STATED: Collisions. A PlayCanvas game built from a splat generated a voxel collision mesh with the splat-transform tool, then a navigation mesh from that. (April 22, 2026) https://blog.playcanvas.com/turning-a-gaussian-splat-into-a-videogame/
- MEASURED (hands-on, no numbers): Mixing splats and meshes in game engines gave wrong depth ordering and odd mesh collision in some tests. (Sept 26, 2026) https://design4real.de/en/world-labs-marble-practical-test/
- STATED: Reflections. Without view-dependent colour data, metal loses glints and glass stops mirroring. (Nov 19, 2026) https://neurocartel.com/en/blog/new-camera-moves-from-ai-clip-gaussian-splats
- UNKNOWN: Whether a three.js water reflection pass shows Spark splats correctly. I found no test.
- STATED: Moving parts. Spark can transform each splat object and supports skeletal animation and displacement. (undated) https://github.com/sparkjsdev/spark
- STATED: Cost depends on screen coverage more than on splat count. A 301,000-splat scene with large soft splats cost more per frame than a 500,000-splat wide view. (Nov 18, 2026) https://vinc.ai/blog/splats-vs-meshes-for-previs

## Question 3. Splats in headless Chrome with software WebGL

- STATED: Chrome's automatic SwiftShader fallback is deprecated. Opt in with `--enable-unsafe-swiftshader`. (milestone 139) https://chromestatus.com/feature/5166674414927872
- MEASURED: Headless Chrome 156 on Linux with SwiftShader gives a full WebGL 2 context. A simple three.js scene at 1280x800 took a median 67.9 ms per frame. There is no WebGPU in this setup. (Oct 28, 2026, updated Nov 9, 2026) https://paprika3d.com/docs/guides/run-threejs-headless-chrome-without-gpu
- MEASURED: On servers with no graphics card, one 3D page took about 24 seconds with SwiftShader and about 6 seconds with Mesa llvmpipe. llvmpipe needs `--use-angle=gl` and a virtual display (Xvfb). (June 29, 2026) https://microlink.io/blog/webgl-without-a-gpu
- STATED: A three.js scene that takes 200 ms on a real graphics card takes 8 to 24 seconds in SwiftShader and 2 to 6 seconds in llvmpipe. Use `preserveDrawingBuffer: true` to avoid black captures. (Oct 24, 2026) https://api.screenshotrun.com/blog/docker-headless-chrome-webgl-fix
- STATED: One splat library's notes say SwiftShader is slow enough on splat scenes to time out or capture a half-drawn frame. No numbers. This is not Spark. (repo docs) https://github.com/guyettinger/gle-gaussian-splat-3d/blob/main/docs/development.md
- STATED: Spark sorts splats on a background processor thread. (April 14, 2026) https://worldlabs.ai/blog/spark-2.0
- MEASURED: A test of Spark 2.4.0 notes that sorting can still be pending after a render call has finished. (Nov 4, 2026) https://digitalgarden.si/blog/threejs-gaussian-splat-renderer-comparison/
- UNKNOWN: Whether Spark renders correctly under SwiftShader or llvmpipe, and how many seconds per frame it takes. I found no published test. One benchmark repository that may hold numbers blocks automated reading: https://github.com/codepawl/crucible/tree/main/bench/gaussian-splats
- MEASURED (with a graphics chip, for comparison): Headless Chrome 157 on an M5 MacBook, Spark 2.1.0, 1920x1080. A 1,026,508-splat scene took a mean 13.76 ms per frame. A 500,000-splat generated world took 4.91 ms. (Nov 18, 2026) https://vinc.ai/blog/splats-vs-meshes-for-previs
- STATED: A viewer built on Spark has a command-line mode that renders video at 3840x2160. No speed is given. (repo, fetched Dec 1, 2026) https://github.com/NXStorm/nexus-gs-viewer

## Question 4. Meta Quest Browser and IWSDK in late 2026

### Browser versions and WebGPU

- STATED: Browser 156.0, November 13, 2026: Chromium 156, "added WebGPU in WebXR". Browser 152.1, October 2, 2026: experimental WebGPU composition layers. Browser 150.1, August 28, 2026: experimental WebGPU foveation. Browser 149.1, July 27, 2026: WebGPU support for space-warp layers. Browser 146.0, April 21, 2026: experimental WebGPU and WebXR depth projection. https://www.meta.com/help/quest/2988394104772773/
- STATED: A user report on Quest Browser 157 with default flags shows a WebGPU immersive session starting. Starting a second WebGPU session in the same page loses every WebGPU device. WebGL2 sessions repeat without trouble. Meta had not replied. (Nov 19, 2026) https://communityforums.atmeta.com/questions-and-discussions-26/quest-browser-157-starting-a-second-webgpu-immersive-session-loses-every-webgpu-device-in-the-page-182534
- STATED: three.js WebGPU XR does not support multiview yet. It draws each eye separately. Tested on Quest 3 with Browser 154 behind flags. No frame rates were recorded. (Oct 18, 2026) https://github.com/Mandalorian007/quest-webgpu-webxr-experiment/blob/main/docs/webgpu.md
- STATED: In three.js r186, multiview is an option of `WebGPURenderer` on its WebGL 2 backend. The classic `WebGLRenderer` has no multiview. (updated November 2026) https://threejsresources.com/webxr/performance

### WebXR features

- STATED: Supported: immersive VR and passthrough sessions, hand tracking with 25 joints per hand, plane detection, anchors (8 persistent per site), layers and hit test. (Nov 26, 2026) https://turbl.dev/blog/webxr-browser-support
- STATED (third-party summary of Meta docs): Also depth sensing, fixed foveation, frame-rate control, multiview (labelled experimental), system keyboard. Space warp works only behind browser flags. (Oct 16, 2026) https://github.com/mirzaaghazadeh/iwsdk-webxr-skills/blob/b8827e5b0c6a96b8b3213c0dc5c79551eadf11aa/skills/custom/quest-browser-webxr/SKILL.md
- STATED: Multiview. The `OCULUS_multiview` extension is on by default and supports MSAA. It needs WebGL 2. Meta says a 25% to 50% processor saving is often possible. Meta labels it experimental. (undated) https://developers.meta.com/horizon/documentation/web/web-multiview/
- STATED: Fixed foveated rendering. Set at session start or through `XRWebGLLayer.fixedFoveation` from 0 to 1. It only helps when drawing straight to the final frame. Switching to a shadow map mid-frame stops foveation and MSAA from working. (undated) https://developers.meta.com/horizon/documentation/web/webxr-ffr/
- STATED: Frame rate. WebXR runs at 72 frames per second by default on "Meta Quest headsets" and 90 on Quest 2. Change it with `session.updateTargetFrameRate()`. (undated) https://developers.meta.com/horizon/documentation/web/webxr-frames/

### Performance budgets

- STATED: Frame budget is 13.7 ms at 72 and 11.1 ms at 90 frames per second. App logic over 2 ms should be optimised. 1,000 separate draw calls of one triangle each would likely fall below 72. (updated July 21, 2026) https://developers.meta.com/vr/documentation/web/webxr-perf-workflow/
- STATED: Meta publishes no draw-call limit for WebXR. Needle's rule of thumb is about 100 to 150 draw calls and 200,000 to 300,000 visible triangles on Quest. (Nov 26, 2026) https://turbl.dev/blog/webxr-performance-on-meta-quest
- STATED (native apps, not browser): Meta's example ranges for Quest 3 and 3S are 200 to 300 draw calls for a busy scene, 400 to 600 medium, 700 to 1,000 light, and 1.3 to 1.8 million triangles. (updated Oct 30, 2024) https://developers.meta.com/vr/documentation/unity/unity-perf/
- STATED: Textures. Meta recommends KTX 2.0 with Basis Universal. With heavy PBR materials, keep to one directional light or one point light. A shadow-casting point light needs 6 shadow maps per frame. (undated) https://developers.meta.com/horizon/documentation/web/webxr-perf-bp
- UNKNOWN: A texture-memory budget in megabytes for the Quest browser. No source gives a number.
- STATED: Quest 3 and Quest 3S share the Snapdragon XR2 Gen 2 chip and 8 GB of memory. Both offer 72, 90 and 120 Hz. (undated) https://www.meta.com/quest/compare/
- STATED: Framebuffer scale of 0.8 or 0.9 is Meta's last-resort lever when pixel cost is the limit. (updated July 21, 2026) https://developers.meta.com/vr/documentation/web/webxr-perf-workflow/

### Meta Immersive Web SDK (IWSDK)

- STATED: IWSDK 1.0 was announced October 14, 2026 with a "stable API". It provides smooth movement, turning, teleport and jumping. Grab with one hand, two hands or at a distance. Havok physics in a background worker. Spatial audio. Interface panels through UIKitML, an HTML-like markup. Plane and mesh detection, anchors, depth occlusion. An MCP server and agent skills that let an agent drive the emulator or a connected Quest. https://developers.meta.com/vr/blog/immersive-web-sdk-1-0/
- STATED: The newest package version is 1.1.0. Licence MIT. It depends on `three` aliased to `super-three@0.185.0`, on `elics` (its entity component system), on `@babylonjs/havok` and on `@pmndrs/uikit`. (fetched Dec 1, 2026) https://registry.npmjs.org/@iwsdk/core/latest
- STATED: The app must alias `three` to `super-three@0.185.0` so the app and IWSDK share one copy. The repo has 359 stars. (repo, fetched Dec 1, 2026) https://github.com/meta/immersive-web-sdk
- STATED: IWSDK builds on three.js. Standard three.js objects and math can be used. A desktop emulator is included, so no headset is needed at first. (undated) https://developers.meta.com/vr/documentation/iwsdk/guides/overview/
- UNKNOWN: Whether Spark works with IWSDK's `super-three@0.185.0`. I found no test.

## Question 5. Real examples from 2025 and 2026

- STATED: ICARE by WithLore. Seven worlds designed in Marble, streamed in the browser with Spark 2.0 and three.js. Millions of splats. The trailer used the same worlds and renderer. No frame rates given. (undated listing) https://xrguide.app/webxr
- STATED: Render Zero. Two environments made in Marble from concept art. One used as a panorama. One as a panorama plus a 1.9-million-point splat with its collider mesh for walking. Built with three.js, Spark and WebXR. No performance figures. (undated) https://developers.tripo3d.ai/en/showcase/render-zero
- STATED: Spark 2.0 demos. "Lofi Worlds" is described as best in VR on Quest 3 or Vision Pro. "Explore Massive Captured Spaces" holds scenes of up to 40 million splats and is described as Quest compatible. "Starspeed" streams 100 million+ splats. No frame rates given. (April 14, 2026) https://worldlabs.ai/blog/spark-2.0
- MEASURED (hands-on, no numbers): UploadVR tried a one-image Marble scene on Quest 3. Good near the input image, worse with distance. (Nov 22, 2025) https://www.uploadvr.com/marble-turns-an-image-into-a-webxr-volumetric-scene-in-minutes/
- MEASURED (hands-on, no numbers): design4real opened Marble worlds in a headset browser. They could look around and take a few steps. The small sharp core was obvious. They call mobile headsets "a decisive obstacle" for splats in game engines. (Sept 26, 2026) https://design4real.de/en/world-labs-marble-practical-test/
- STATED: A PlayCanvas shooter built on a scanned splat of "a few million" splats. Streamed detail levels, voxel collision, a navigation mesh, and baked light probes to tint moving meshes. Build size 68 MB. No frame rates. (April 22, 2026) https://blog.playcanvas.com/turning-a-gaussian-splat-into-a-videogame/
- STATED: Opus Lab's Photorealistic Earth prototype. PlayCanvas with WebGPU. About 100 million splats in a 12-level detail pyramid. Rendered count kept in the low millions. (undated listing) https://xrguide.app/webxr
- STATED: Gracia streams moving splat captures in WebXR on Quest 3 using WebGPU. The better stream is 120,000 splats per frame and needs 75 megabits per second. (May 19, 2026) https://www.uploadvr.com/gracia-moving-volumetric-captures-now-streamable/
- STATED: A thesis film and VR piece built from AI images. Subjects were rebuilt as splats from AI orbit videos. Two larger environments came from Marble. The maker reports sorting and performance problems when a mesh and a splat share one real-time VR scene. (Oct 27, 2026) https://radiancefields.com/stepping-inside-an-ai-generated-film-with-gaussian-splats
- STATED: A production WebXR app using Spark on Quest 3 hit a session hang with MSAA and per-frame shadows. The author's fix has been live since July 26, 2026. (issue thread) https://github.com/sparkjsdev/spark/issues/400
- MEASURED (emulator only): WebXR world templates that ship Marble exports at 500,000 splats in Spark. Preview after 0.6 seconds, full world in about 2 seconds, on a laptop. (Oct 2, 2026) https://graspable.dev/blog/gaussian-splat-performance-webxr

## Question 6. Free local tools on a Windows PC with an RTX 5080 (16 GB)

### World generators

- STATED: HunyuanWorld 1.0 full model. A maintainer said it may need at least 32 GB of video memory and that a 24 GB RTX 4090 is not enough. A user saw 30.2 GB in use on an RTX 5090. (July 28 to 30, 2025) https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/issues/4
- STATED: HunyuanWorld 1.0 lite targets consumer cards "such as 4090". Tencent gives no figure in gigabytes and no time per scene. Output is a panorama plus a mesh world with Draco export. Windows support is not stated. (Aug 15, 2025 note) https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0
- UNKNOWN: Whether HunyuanWorld 1.0 lite fits in 16 GB. No fetched source confirms it.
- STATED: HunyuanWorld-Voyager needs 60 GB minimum and 80 GB recommended. One 49-frame clip took 1,925 seconds on one GPU. Tested on Linux. It does not fit a 16 GB card. (repo) https://github.com/Tencent-Hunyuan/HunyuanWorld-Voyager
- STATED: HunyuanWorld 1.1 (WorldMirror). Tencent states no video-memory figure and no time. Output includes `gaussians.ply` and a COLMAP-format camera set, which can be refined with gsplat. The Windows note covers the demo only. (repo) https://github.com/Tencent-Hunyuan/HunyuanWorld-Mirror
- STATED (third-party guide, not measured): WorldMirror 2.0 runs in about 12 to 24 GB on one card. The guide lists 16 GB as the minimum. (April 15, 2026) https://docs.clore.ai/guides/3d-generation/hunyuan-world-2
- STATED: Licence for all of these. Free to run. Commercial use is not barred below 1 million monthly users. The licence does not apply in the EU, UK or South Korea, and outputs may not be used or displayed there. This matters for a public showcase. (licence texts) https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/main/LICENSE and https://github.com/Tencent-Hunyuan/HunyuanWorld-Mirror/blob/main/License.txt
- STATED: NVIDIA Lyra 2.0 weights are under a research-only NVIDIA licence and the stated hardware is an 80 GB H100. (repo) https://github.com/nv-tlabs/lyra/tree/main/Lyra-2

### Feed-forward reconstruction (a few pictures or a short video in, geometry out)

- STATED: VGGT. The code and the checkpoint `VGGT-1B-Commercial` allow commercial use except military use. The original checkpoint is non-commercial. Output is cameras, depth and point maps. It exports to COLMAP format, which a splat trainer can use. A May 15, 2026 fix lets it take 2 to 3 times more frames in the same memory. (repo) https://github.com/facebookresearch/vggt
- MEASURED (by the authors, on an H100 at 336x518): VGGT used 5.58 GB for 20 frames, 11.41 GB for 50 frames and 21.15 GB for 100 frames. Run time 0.31, 1.04 and 3.12 seconds. (CVPR 2025 supplement) https://openaccess.thecvf.com/content/CVPR2025/supplemental/Wang_VGGT_Visual_Geometry_CVPR_2025_supplemental.pdf
- STATED: VGGT-Omega was published May 14, 2026. The paper page does not say whether code or weights are released. https://arxiv.org/abs/2605.15195
- STATED: MASt3R code and checkpoints are CC BY-NC-SA 4.0, non-commercial only. (repo) https://github.com/naver/mast3r
- STATED: AnySplat code and checkpoint are MIT. It turns unposed images or a video into Gaussian splats and saves PLY. (repo) https://github.com/Sage-PhysicalAI/AnySplat
- MEASURED (third party, RTX 5060 Ti 16 GB): AnySplat inference took 741 ms and peaked at 8.9 GB at 336x518. The same page notes the checkpoint was fine-tuned from VGGT-1B, whose own weights are non-commercial, while the AnySplat authors release theirs as MIT. (Nov 15, 2026) https://huggingface.co/fastforks/anysplat
- STATED: Depth Anything 3. Only the GIANT models output Gaussians and they are CC BY-NC 4.0. The Apache 2.0 models (BASE, SMALL, METRIC-LARGE, MONO-LARGE) do not output Gaussians. A streaming mode handles long video in under 12 GB. (repo, updates to Dec 11, 2025) https://github.com/ByteDance-Seed/Depth-Anything-3
- STATED: MapAnything. Code is Apache 2.0. The checkpoint `facebook/map-anything-apache` is Apache 2.0 for commercial use. The default checkpoint is CC BY-NC. Output is metric point maps, depth and camera poses, not splats. (repo) https://github.com/facebookresearch/map-anything
- STATED: Pi3 and Pi3X. Code BSD 3-Clause. Weights CC BY-NC 4.0, strictly non-commercial. (repo) https://github.com/yyfz/Pi3
- STATED: ZipSplat (2026) makes a splat PLY from photos or a short video in seconds without poses. Code Apache-2.0. Weights CC BY-NC 4.0, non-commercial. (repo) https://github.com/cvg/ZipSplat

### Splat trainers on Windows

- STATED: gsplat. Apache 2.0. Newest tagged release 1.5.3 (July 4, 2025). Windows wheels exist for PyTorch 2.4 with CUDA 12.4. No minimum video memory is published. (updated Nov 30, 2026) https://radiancefields.com/platforms/gsplat
- STATED: nerfstudio splatfacto needs about 6 GB. splatfacto-big needs about 12 GB. Export is PLY. (undated) https://docs.nerf.studio/nerfology/methods/splat.html
- STATED: Brush. Apache 2.0. Newest release 0.3.0. Runs on Windows, macOS on Apple Silicon and Linux, on NVIDIA, AMD, Intel and Apple graphics. It reads COLMAP datasets. The page gives no video-memory figure and no training time. (updated July 2026) https://radiancefields.com/platforms/brush
- STATED: Brush 0.3.0 has Windows, macOS and Linux downloads, prefers COLMAP datasets, and has its own PLY importer and exporter. (release page dated 14 Sep, year not printed) https://github.com/ArthurBrussee/brush/releases/tag/v0.3.0
- STATED: LichtFeld Studio. GPL-3.0. Newest version 0.5.4.3 (Nov 23, 2026). NVIDIA only, driver 570 or newer. Trains from COLMAP datasets. Exports PLY, SOG, SPZ, USD and GLB. Version 0.5.4 cut training memory by 30%. No absolute figures. (updated Nov 30, 2026) https://radiancefields.com/platforms/lichtfeld-studio
- STATED: LichtFeld Studio ready-made Windows builds need a donation of any size through its portal. Building from source is free. It also exports RAD and offers MCP tools for agents. (repo) https://github.com/MrNeRF/LichtFeld-Studio
- STATED: Postshot. Version 1.1.69 (Aug 18, 2026). Windows only, NVIDIA only. The Free plan is non-commercial, watermarks renders and cannot export PLY. Indie costs 26 euros per month, or 17 euros per month billed yearly, and adds commercial use and PLY and SPZ export. So Postshot is not free for this use. (updated Nov 30, 2026) https://radiancefields.com/platforms/postshot
- STATED: Jawset's own shop page listed all three Postshot plans at 0.00 euros per month when fetched. This conflicts with the prices above. (fetched Dec 1, 2026) https://www.jawset.com/shop/postshot-beta-expires/
- UNKNOWN: Training time per scene on an RTX 5080 for any of these trainers. I found no test on that card.

### A video-model clip as the input

- MEASURED (maker's report): A five-second Seedance clip, about 60 frames, was solved with COLMAP and trained in Brush for 5,000 steps. On a MacBook Pro M3 Pro, COLMAP took 40 seconds to 1.5 minutes and Brush 12 to 19 minutes. Limits: the clip must have real camera travel, the new camera must stay inside what the clip saw, and plain surfaces dissolve. (Nov 19, 2026) https://neurocartel.com/en/blog/new-camera-moves-from-ai-clip-gaussian-splats
- STATED (maker's report): AI orbit videos from Higgsfield were rebuilt as splats in Postshot and Luma AI. Results were usable. Small details shifted between views, which caused floating bits, smeared areas and faces that doubled from the side. (Oct 27, 2026) https://radiancefields.com/stepping-inside-an-ai-generated-film-with-gaussian-splats
- STATED (maker's report): A Veo 2 orbit clip was trained in Postshot for 30,000 steps in 20 to 30 minutes on an RTX 4090. The maker removed more than 10 frames for flicker or invented detail. (Dec 21, 2024) https://www.reddit.com/r/GaussianSplatting/comments/1hjkdl5/google_deepmind_veo_2_3d_gaussian_splatting_with/
- STATED: A March 17, 2026 paper says frames from video models lack 3D consistency, so plain reconstruction gives misaligned surfaces. https://arxiv.org/abs/2603.16736
- STATED: Lyra 2.0 and Atlas both use this same idea internally: generate views along a camera path, then fit splats. https://github.com/nv-tlabs/lyra/tree/main/Lyra-2 and https://docs.atlas.worldlabs.ai/llms.txt

### Web splat renderers on a desktop card at 3840x2160

- UNKNOWN: Any report of Spark, or another web splat renderer, at 3840x2160 on an RTX 5080-class card. I found none.
- MEASURED (nearest, RTX 5070 Ti, 1280x720): Spark 2.4.0 with 500,000 and 2 million splats stayed at the browser's 16.7 ms frame cap. Uncapped speed was not measured. (Nov 4, 2026) https://digitalgarden.si/blog/threejs-gaussian-splat-renderer-comparison/
- MEASURED (nearest by pixel count, M1 Max laptop, 4128x2208): Spark drew a 500,000-splat world in a median 6.9 to 7.5 ms. (Oct 2, 2026) https://graspable.dev/blog/gaussian-splat-performance-webxr
- STATED: A Spark-based viewer claims up to 2 million splats at 60 frames per second on an RTX 5090. Resolution not stated. (repo, fetched Dec 1, 2026) https://github.com/NXStorm/nexus-gs-viewer
- MEASURED (native Vulkan, not web, RTX 5080): 6.1 million splats at 1237x822 ran at 373 frames per second, including copying the frame back. (repo, fetched Dec 1, 2026) https://github.com/jaesung-cs/splatstream

## Table of tools

| Name | What it makes | Callable by API | Price | Export formats | Licence | Source URL |
|---|---|---|---|---|---|---|
| World Labs Marble 1.1 / 1.1 Plus | Splat world from text, image, images, panorama, video, 3D layout | Yes, but shuts down Jan 8, 2027; no new accounts | About $1.20 to $2.48 per world | SPZ, PLY, GLB collider, GLB mesh, PNG panorama | Paid tier: customer owns output, commercial allowed | https://docs.worldlabs.ai/discontinuation |
| World Labs Atlas | Images, video, posed views, splats, mesh | Yes, open since Nov 12, 2026 | Splats $5 refined, $0.50 draft; other tasks UNKNOWN | SPZ, GLB | Same terms as Marble | https://docs.atlas.worldlabs.ai/posed-images-to-splats.md |
| Tencent HunyuanWorld 1.0 | Panorama plus layered mesh world | fal.ai, panorama step only | $0.15 per panorama on fal.ai; free locally | Mesh with Draco, PNG | Tencent community licence; not valid in EU, UK, South Korea | https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0/blob/main/LICENSE |
| Tencent HunyuanWorld 1.1 WorldMirror | Splats, point maps, depth, cameras from images or video | No vendor API found | Free locally | PLY splats, COLMAP files | Same Tencent licence | https://github.com/Tencent-Hunyuan/HunyuanWorld-Mirror |
| Tencent HunyuanWorld-Voyager | RGB-D video, point cloud | No | Free locally, needs 60 GB | MP4, PLY points | Same Tencent licence | https://github.com/Tencent-Hunyuan/HunyuanWorld-Voyager |
| Tencent HY-World 2.0 / 2.1 | Splat and mesh worlds | No vendor API found; Scenario hosts a version | Free locally; Scenario plans $15 to $75 per month | Splats, mesh, point cloud | Same Tencent licence | https://github.com/Tencent-Hunyuan/HY-World-2.0 |
| Meta WorldGen | 50 by 50 m mesh world | No | Not offered | Not offered | Not offered | https://www.meta.com/blog/worldgen-3d-world-generation-reality-labs-generative-ai-research/ |
| NVIDIA Lyra 2.0 | Video, then splat | No | Free locally, 80 GB card stated | PLY splats, MP4 | Code Apache 2; weights research-only | https://github.com/nv-tlabs/lyra/tree/main/Lyra-2 |
| SpAItial Echo-2 / Echo HQ | Splat world from text, image, panorama | Yes | $1.60 or $8.00 per world | SPZ, SOG, PLY, PLY collision mesh | Commercial rights on Pro ($99.99 per month) and up | https://docs.spaitial.ai/api/credits-billing.md |
| Odyssey-3 | Live video only | By request | Not public | None | No open weights; output terms UNKNOWN | https://techpilot.ai/tools/odyssey-3/ |
| Google Genie 4 | Live video only | Yes, Gemini API | About $0.10 per second | Video only | UNKNOWN (not checked) | https://ai.google.dev/gemini-api/docs/pricing |
| Stable Virtual Camera | New-view video | No | Free locally | Video | Non-commercial | https://huggingface.co/stabilityai/stable-virtual-camera |
| Mint Worlds API | Splat world plus collider | Yes, subscribers | UNKNOWN | RAD, GLB collider | UNKNOWN | https://mint.gg/ai-3d-world-generator |
| VGGT (Commercial checkpoint) | Cameras, depth, point maps | Local only | Free | COLMAP files | Commercial allowed, not military | https://github.com/facebookresearch/vggt |
| AnySplat | Splats from unposed images | Local only | Free | PLY | MIT | https://github.com/Sage-PhysicalAI/AnySplat |
| MapAnything (apache checkpoint) | Metric point maps, poses | Local only | Free | Point maps, poses | Apache 2.0 | https://github.com/facebookresearch/map-anything |
| MASt3R, Pi3, ZipSplat, Depth Anything 3 GIANT | Reconstruction | Local only | Free | Various | Weights non-commercial | https://github.com/naver/mast3r |
| gsplat / nerfstudio | Trained splats | Local only | Free | PLY | Apache 2.0 | https://radiancefields.com/platforms/gsplat |
| Brush 0.3.0 | Trained splats | Local only | Free | PLY | Apache 2.0 | https://radiancefields.com/platforms/brush |
| LichtFeld Studio 0.5.4.3 | Trained and edited splats | Local only, has MCP | Free from source; donation for Windows build | PLY, SOG, SPZ, RAD, GLB, USD | GPL-3.0 | https://radiancefields.com/platforms/lichtfeld-studio |
| Postshot 1.1.69 | Trained splats | Local only | Free is non-commercial; Indie 17 to 26 euros per month | PLY, SPZ on paid plans | Proprietary | https://radiancefields.com/platforms/postshot |
| Spark 2.4.0 | Splat rendering in three.js (WebGL2) | Library | Free | Reads PLY, SPZ, SPLAT, KSPLAT, SOG, RAD | MIT | https://github.com/sparkjsdev/spark/blob/main/CHANGELOG.md |
| three.js r186 GaussianSplat | Splat rendering, no level of detail | Library | Free | Reads PLY, SPZ, splat, ksplat | MIT (three.js) | https://radiancefields.com/platforms/three-js |
| PlayCanvas | Splat engine with streaming and relighting | Library | Free | SOG, Streamed SOG, PLY, SPZ | MIT | https://www.ar-go.co/blog/gaussian-splatting-platforms/ |
| Babylon.js 9 | Splat rendering with shadows | Library | Free | PLY, splat, SPZ, SOG | Apache-2.0 | https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0/ |
| Meta IWSDK 1.1.0 | WebXR framework on three.js | Library | Free | Not applicable | MIT | https://registry.npmjs.org/@iwsdk/core/latest |

## What I could not verify

- The Atlas price for generating views (atlasGenerate), for posing images and for meshing. The rate card is behind sign-in, and I did not sign in. https://docs.atlas.worldlabs.ai/billing.md
- The Atlas sign-up page itself. The page at https://atlas.worldlabs.ai/ would not load for me. "Open to all" rests on news reports dated November 13, 2026. https://genativity.com/news/world-labs-atlas-public-access-no-published-price
- World Labs' own November 12, 2026 Atlas release post. I could not load it. Its title is listed at https://worldlabs.ai/blog
- The size in metres of any Marble or Atlas world.
- Any frame rate for Spark, or any web splat renderer, measured inside the Quest 3 browser. All Quest numbers I found are vendor guidance or native Unity tests.
- Any splat number at all for Quest 3S.
- Whether Spark draws correctly, and how fast, under software WebGL (SwiftShader or llvmpipe) in headless Chrome.
- Any web splat renderer measured at 3840x2160 on an RTX 5080-class card.
- Whether HunyuanWorld 1.0 lite or WorldMirror fits in 16 GB. Tencent publishes no figure. One blog snippet claims the lite model fits under 17 GB; I did not fetch or confirm it. https://runaihome.com/blog/amd-world-labs-spatial-ai-home-lab-2026/
- Training time per scene on an RTX 5080 for gsplat, Brush or LichtFeld Studio.
- Whether Spark runs on the three.js build that IWSDK requires (`super-three@0.185.0`).
- Whether three.js water or mirror reflection passes show Spark splats correctly.
- A texture-memory budget for the Quest browser. Meta gives none.
- Whether WebGPU in WebXR on Quest is stable. The only field report I found is one bug thread with no Meta reply. https://communityforums.atmeta.com/questions-and-discussions-26/quest-browser-157-starting-a-second-webgpu-immersive-session-loses-every-webgpu-device-in-the-page-182534
- Whether a public film made with Tencent models breaches the territory clause when viewers in the EU, UK or South Korea can see it. The licence text bars display of outputs outside the territory; what that means for online video is a legal question I cannot answer. https://github.com/Tencent-Hunyuan/HY-World-2.0/blob/main/License.txt
- The Mint Worlds price and output licence. https://mint.gg/ai-3d-world-generator
- Postshot's current price from Jawset's own site. The shop page showed 0.00 euros for every plan. https://www.jawset.com/shop/postshot-beta-expires/
- Dates for ICARE and Render Zero. Their listing pages are undated.

## What looks most promising and why

The evidence points to a split: splats for the fixed scenery and three.js meshes for everything that must move, be lit by the torch, cast shadows or collide, because every source that tested relighting or shadows on splats found them approximate or costly (https://vinc.ai/blog/relighting-gaussian-splats, https://github.com/sparkjsdev/spark/issues/400). Spark 2.4.0 is the best-supported three.js splat renderer today: it is MIT, mixes with meshes, has level of detail and WebXR, and its makers state a Quest 3 budget of 500,000 to 1 million splats (https://sparkjs.dev/docs/performance/). For making the worlds, Marble is the proven tool in shipped web VR pieces but it closes on January 8, 2027 and takes no new accounts, so Atlas is the live World Labs route, with posed-images-to-splats priced at $0.50 draft and $5 refined and a paid-tier licence that allows public commercial use (https://docs.atlas.worldlabs.ai/posed-images-to-splats.md, https://worldlabs.ai/terms-of-service). SpAItial Echo-2 at $1.60 per world is the cheapest priced alternative with splat and collision exports, though commercial rights need its $99.99 Pro plan (https://docs.spaitial.ai/api/credits-billing.md). The free local route with a clean licence is VGGT's commercial checkpoint or AnySplat for camera poses, then gsplat, Brush or LichtFeld Studio for training, all of which fit a 16 GB card on stated figures (https://github.com/facebookresearch/vggt, https://radiancefields.com/platforms/brush). The weakest link is frame-by-frame capture on machines without a graphics card: software WebGL is measured at seconds per frame for ordinary 3D pages and nobody has published a splat result, while the owner's MacBook or RTX 5080 PC render the same scenes in milliseconds (https://microlink.io/blog/webgl-without-a-gpu, https://graspable.dev/blog/gaussian-splat-performance-webxr). The other open risk is that every source agrees generated worlds are sharp only near the start point, which bears directly on a 100-metre route (https://design4real.de/en/world-labs-marble-practical-test/).

"""Words of the report that no code can work out: the choice, the decisions the kit left open, what is unfinished."""

CHOICE = [
    "My choice is plan P3 stored as PNG: every fire at 16 lightmap points a metre (a hall the size of the gallery = one 1024 sheet a fire), 64 samples with a cap of 1 on bounce samples, the denoiser as its own step; sun, sky, openings and night at 32 points a metre. World: 91 MB by the surface inside bounds, 272 MB by the raw-surface upper figure, against totalMb 400 (which every other part of the site shares; the share for stored light is not stated). Largest file 7.1 MB against 10. Camp first load 5.9 MB against 25. Bake: 0.4 to 1.3 hours for the whole world on this 4-thread machine.",
    "Why 16 points a metre for fires: bake time is not what binds (the gallery's sixteen fires took 8 minutes of baking, 11 with everything), bytes and texture memory are. The gallery's sixteen sheets are 16 of the world's 28.7 gallery-sheet equivalents. At 32 points a metre they alone are 111 MB to fetch as 8-bit PNG and 268 MB as RGBA 8-bit textures, more than budgets.rough.textureMb 256 on their own; at 16 they are 36 MB and 67 MB.",
    "Why 32 for the daylight groups: they are 11 of the 43 sheets, a sun shaft has a hard edge that 62 mm points would blur, and they cost 38 MB of the 91. NOT measured here: no sun, sky or opening was baked.",
    "Why PNG and which: lossless half-float EXR needs a decoder in the page and a 2048 sheet of the hall is 10.75 MB, over largestFileMb. DWAA is a quarter of the bytes but wrong by up to 30 to 44% in the dim part of the sheet. The 8-bit RGBA 'RGBM power 4' PNG is 0.41% off at worst and Chromium hands a WebGL texture its exact bytes (MEASURED, with premultiply off; with premultiply on, or through a 2D canvas, it is wrecked). The 16-bit square-root PNG is 28% smaller and Chromium 159 keeps more than 8 bits of it in a float texture (MEASURED, to half-float precision), but it is 4.7% off below peak/65025 unless the range is cut to a few times white first. Either must be turned into a float texture once at load: the graphics card cannot blend between RGBM points correctly (STATED from how the encoding works; not measured).",
    "What cuts the bytes most at the least loss, MEASURED on the sixteen sheets: (1) half the density for fire light: 30% of the bytes (29% in one real bake at 512, which took a quarter of the time); seen in one unmarked render, flat stone looks the same and the king figures break into coarse blocks with dark patches. (2) one number a point and one colour a sheet: 35% as half EXR, 51% as PNG; 3.1% mean error, 10.7% at the 99th percentile, with these plain surfaces. (3) making the PNG from the half-float sheet rather than the float32 one: 13% smaller, no loss seen in the numbers; the likely cause, not checked, is what the denoiser leaves in the gaps below the smallest half-float number. (4) a cut-out sheet per fire: NOTHING. Every fire lights 81% of the hall's points above a thousandth of white and touches every 64-point square of the sheet; at a tenth of white it lights 11% of the points but they lie in 72% of the squares, because the layout does not keep neighbours together. It could pay only with a layout packed in order along the hall and a hard cut near a hundredth of white. (5) capping the few points at the torch head: nothing.",
    "Not bytes, but it would cut them: the sixteen king figures are 11% of the surface, sit in many small islands, and look blocky at 16 points a metre (smooth at 65). They are marked 'moves' in the layout. Light them another way and take them off the sheet. And the layout fills 46.7% of the sheet: a tighter packer is worth a try.",
    "One sheet per room rather than per world is already assumed in the estimate, and is right: a fire's sheet then covers only its own room.",
]

DECISIONS = [
    "Where the work lies: the brief says pipeline/blender/test/; kit/05-ARCHITECTURE.md puts light bakes in pipeline/blender/look/. This is a timing test that ships nothing, so it stays in test/.",
    "A fire is a Blender point light: radius 0.04 m, 60 W, colour (1.0, 0.45, 0.14). All three are named placeholders in common.py; the kit gives no numbers.",
    "The bake is Cycles DIFFUSE with direct and indirect light and no colour, 4 diffuse bounces, no cap on bounce samples in the tables and the sixteen fires (a cap of 1 only in the runs that name it), no adaptive sampling, a black world, a margin of size/512 points, on the processor.",
    "Every material of the bake is plain diffuse with a placeholder colour by kind (gold figures as a diffuse colour): no gloss, no caustics.",
    "The sixteen king figures ARE in the lightmap although the layout marks them 'moves': they stand still while the walker comes in. Area and bytes are also given without them. The scorpion is left out.",
    "The gallery area lists no wall at the key-room end, so the test adds one around that door.",
    "Faces outside the area's bounds, or on a bounds plane and facing out, are dropped. Faces hidden where two solids touch are left in and take sheet room.",
    "One lightmap sheet for the whole hall, Blender's smart UV project (45 degrees, island margin 0.003), one joined mesh with two UV sets. It fills 46.7% of the sheet.",
    "A sheet is stored top row first.",
    "The denoiser is OpenImageDenoise run on the baked sheet as a separate step (HDR, no guide passes), because Cycles' bake ignores the denoise switch in 4.5.17.",
    "The browser-readable form is an 8-bit RGBA PNG, 'RGBM power 4': linear = rgb/255 x (alpha/255)^4 x range, range = the sheet's peak, kept in the JSON beside it, alpha not premultiplied.",
    "'A small fraction of the peak' for reach: the true peak sits on a few points at the torch head, about 85,000 times the median lit point, so reach is given both against the peak and against 'white' = the 99.9th percentile of the fire's lit points.",
    "The beauty render lights the first six fires on the performer's planned path, seen from the key-room door at the walker's eye height, vertical field of view 70 degrees (formats.captureFovDegrees), AgX view, each surface showing (sum of stored sheets) x (its plain colour); a small flame shape stands at each lit fire.",
    "The world estimate's assumptions A1 to A9 are in report.json under world_estimate_step5.",
]

UNFINISHED = [
    "Only fire light was baked. Sun, sky, openings and night are costed as if they were fires (assumption A5): UNKNOWN.",
    "Only the gallery was built. Every other area is arithmetic on world/layout.json. The outside is known only between two figures (inside bounds, raw).",
    "Plain placeholder surfaces. With real colours and a fire of real strength and size the noise, the reach and the one-colour error will change.",
    "The chosen setting (64 samples, cap of 1, denoised) was baked for the six fires of the render only; the table and the sixteen fires were baked with no cap. Bytes and seconds are the same with and without it to within a few percent.",
    "The cap loses 11% of the light on the sheet. Whether to make it up in the look file or to bake dearer is not decided.",
    "2048 and 4096 at 256 samples were not baked. One sheet was baked at 512 (fire 0); for the sixteen, half density was made by averaging the 1024 sheets.",
    "The denoiser was run without guide passes and over the whole sheet: it moves 5 to 10% of the light about and mixes across island edges. Seams between islands were not examined.",
    "Browser check: one headless Chromium with software WebGL. Quest browser, Safari and Firefox: UNKNOWN. Filtering of the stored form on a real graphics card: not tested.",
    "Texture compression for the graphics card (KTX2 and the like) was not measured.",
    "How many sheets an oil trough's 'run of stored lights' needs: UNKNOWN (counted as one).",
    "Stored bounce light for moving things (probes): not sized.",
    "No graphics-card bake: this machine has none. All seconds are for 4 processor threads; 2 threads take twice as long (MEASURED).",
    "First load: only the camp's own sheets are counted; what else must load first is not known to this test.",
]

"""Words of the report that no code can work out: the choice, the decisions the kit left open, what is unfinished."""

CHOICE = ["not written yet"]

DECISIONS = [
    "Where the work lies: the brief says pipeline/blender/test/; kit/05-ARCHITECTURE.md puts light bakes in pipeline/blender/look/. This is a timing test that ships nothing, so it stays in test/.",
    "A fire is a Blender point light: radius 0.04 m, 60 W, colour (1.0, 0.45, 0.14). All three are named placeholders in common.py; the kit gives no numbers.",
    "The bake is Cycles DIFFUSE with direct and indirect light and no colour, 4 diffuse bounces, no clamping, no adaptive sampling, a black world, a margin of size/512 points, on the processor.",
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

UNFINISHED = ["not written yet"]

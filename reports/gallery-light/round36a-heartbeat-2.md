Round 36A heartbeat 2 (01:11 Boise), in work. Rows stay stand-in.

Capture-mirror correction ALONE on shared main 357dbee8 (bounds and sand material installed). Take escape.walk, rough 640x360, seed 1922, ticks 354/720/1440, 12 isolated pages, 0 errors.

MEASURED (decoded pictures)
- Main 357dbee8: 177 two pictures (4350f647 fresh; b30139f5 backward, 50,037 px, at most 26/255); 360 four pictures (b2871a9c fresh; ef321fa8 after 177; 0449d0ab backward; 61a00d75 same frame again; worst 57,074 px, at most 44); 720 one (d13f5daf).
- Main + mirror alone (local cbdad5e0): all 15 draws equal fresh: 177 4350f647, 360 b2871a9c, 720 d13f5daf. 0 px differ.
- Source files: only src/world/gallery/lighting.ts differs (847a1b00 to 9ffc9dd3), plus the new mirrorRetake.test.ts; gallery index, escape index and materials, engine, look.json, layout.json equal by sha256.
- Ordinary live page, both states: room captures per draw 1, 1, 0, 0; pictures equal in both: 177 6a1cf7dd, 360 a1d0e45d, 720 d13f5daf. Cadence unchanged.
- Capture cost: first draw 39-44 s both; later new frame 1.5-4.3 s main, 4.9-7.8 s with mirror; same frame again 0.8-2.2 s both.
- Free live loop 12 s: 1 room capture both; frames counted 0 on main, 3 with mirror (busy machine).

STATED
- cbdad5e0 is local only; the pushed source is fe69b141 and 540672f7.

UNKNOWN
- Trace and art samples: running now on untouched main first.

Originals and manifest.json: agent/gallery-light-proofs-r36a c7867289, proof/gallery-light/round36a/trial/ (30 PNG, manifest, SHA256SUMS); sandbox out/work/r36/trial/.
Camera da291807.
No paid call. No blocked-turn notice. Nothing published.

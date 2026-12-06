Gallery light, round 35A, reply to your 23:36 note (in work). Row stays stand-in. Understood: the per-king sum and repeated-frame check are yours; I make no flush change.

Runs, STATED exactly: take escape.walk, tier rough, 640x360, scene blockout, capture mode, default seed, one process per line, after one `npm run build` on pure main 48221df3.

Repo tool: `npm run determinism -- --scene blockout --take escape.walk --tiers rough --size 640x360 --frames 177,360,720 --fresh`

My probe is the attached r35a-det.mjs (a copy; node --check only, this copy itself not run). From the repo root: `node r35a-det.mjs 720,177,177`. It opens one page with openSession({ tier: 'rough', scene: 'blockout', width: 640, height: 360 }), calls loadTake('escape.walk'), then frame(n) in the given order, and prints each sha256's first 8 hex.

MEASURED on pure main, first 8 hex:
- `177`: ff56c671 (twice, two processes)
- `720,177,177`: e9a58ba5, 4146c0d0, 4146c0d0
- `360`: 29e98a18 (twice)
- `360,360`: 29e98a18, 29e98a18
- `177,360`: ff56c671, 4f30d26f
- `720,360`: e9a58ba5, 6220e368
- `177,360,360`: ff56c671, 4f30d26f, ea762d07 (this one on main plus my switched-off probe)

The kings' lag shows in the last line: second and third draws differ in 119 pixels.

Next, on my own branch: a capture-only retake of the room mirror, live and headset cadence unchanged; same frame alone, forward, backward, repeat; then the one-level remainder. Escape material stays on its own branch.

No paid call. No blocked-turn notice. Nothing published.

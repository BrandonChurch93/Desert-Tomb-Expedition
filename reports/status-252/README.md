# Hall of Pillars: one aimed press lights the oil

Status 252 · December 8, 2026 · Phase 3 graphics work · staging in code, not installed

At the [previously filmed position](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-251/README.md), the desktop action had left the oil dark even though a scripted action could light it. The new trial sends a press through the game's desktop control binding instead of calling the scripted ignition. It tests the difference between looking down the aisle and looking down into the near-left trough.

## Result

| Player input in the Node test | Result |
| --- | --- |
| Press E facing down the aisle | No action; oil unlit, spread zero. |
| Aim into reachable oil and press E | One ignition action; spread starts on the next simulation tick. |
| Hold E, then release and press again | Key auto-repeat produces no extra use. The second deliberate press returns no action and leaves the existing spread untouched. |
| With the torch in the other hand, drag to look, then deliberately click | The drag does not ignite the oil. The deliberate click does. |
| Aim into the stone rim, end cap, gap by the right doorway, or beyond reach | No ignition. An unlit or unheld torch does not ignite it either. |

The camera fixture sets feet at `[-1.55, -3.5, -29.8]` metres, eye height in world coordinates at `-1.85`, yaw `1.28` and pitch `-0.79` radians. Rendering and aiming now use the same three wet rectangles and rim dimensions. The trial accepts a downward view ray through the rim opening that reaches the wet top within 1.85 m along the ray and 1.25 m horizontally. It requires a held, lit torch and unlit oil in the Hall. Existing pickup, lamp, door and chest actions retain priority. Tracked hands do not use the desktop aim rule.

[Completed test output](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-252/tests.txt): Vitest 3.2.4, 63 of 63 tests across five suites, 33.30 seconds. E and click run through the production desktop event binding on Node event targets and call the real interaction and simulation code. The browser, renderer, engine wrapper and physical headset were not run in this test. It is not proof of a visible dip, thumb contact, an in-game restart, or fire timing on screen.

## Replay the test

The [trial patch](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-252/desktop-oil.patch) contains the three source changes and the focused test. It applies to [the Status 251 baseline](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/c312e3ef0b6520d1c20a001759796a4aad6cfff4). The application source tree on main is unchanged in Status 252. In a disposable checkout at that baseline, with the repository's locked dependencies available, set `EVIDENCE` to the absolute path of the Status 252 evidence folder, then run:

```sh
git apply --check "$EVIDENCE/desktop-oil.patch"
git apply "$EVIDENCE/desktop-oil.patch"
./node_modules/.bin/vitest run --config "$EVIDENCE/vitest.config.mjs" --reporter=verbose \
  src/walk/pillars-oil.test.ts src/ui/desktop-controls.test.ts \
  src/walk/live-motion.test.ts src/walk/simulation.test.ts src/hands/tools.test.ts
```

## What the attachments show

The [earlier Hall stills and sampled silent clip](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-247/README.md) show a miss and the first flame in an earlier browser trial. The frames are sampled rather than real-time; the hand is out of view. They are not footage of the revised code. Next: check the same miss, hit and repeat in a browser while keeping the thumb and fingertips visible on opposite sides of the handle at full hold. Keep the crossed-flame revision separate.

The [Gallery aisle and turn views](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-245/README.md) show an uninstalled palm-up king. The shoulder disappears into the torso, the forearm looks too thin beside its opposite, and the turn hides the palm. Keep the column stand-in while revising the sculpt. The Look Pick is a reference, not a render from this build.

The [recorded clock](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-252/clock-status.txt) reads 60.58 of 72 quality hours used, 11.42 hours to the graphics checkpoint. No new walk, footage, render, installation, audio generation or deployment was used for Status 252.

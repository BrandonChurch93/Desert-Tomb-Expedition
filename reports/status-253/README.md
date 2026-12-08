# Hall of Pillars: desktop ignition in Chromium

Status 253 · December 8, 2026 · Phase 3 graphics quality · staging in code, not installed

From one spot beside the Hall's oil trough, pressing E down the aisle missed. Dragging the view onto the oil still left it dark. The next press lit it once; a third press did not restart the fire. This checks desktop input in a browser, not the appearance of the flame or hand.

## Recorded inputs

The [browser trace](./hall-browser.json) records Chromium 156.0.8078.48 running the game's desktop control binding, interaction and simulation on a 60 Hz simulation clock. At setup the player was given a lit torch and placed at `[-1.55, -3.5, -29.8]` metres. Subsequent aim changes came from mouse input; the player's feet did not move.

| Input | Simulation tick in this run | Oil state |
| --- | ---: | --- |
| Press E facing down the aisle | 3 | Unlit before and after; spread zero. |
| Drag the mouse left and down; release | Between first and second press | Aim reached yaw 1.28 and pitch −0.79 radians. The click at the end of the drag produced no additional use; the oil stayed unlit. |
| Press E aiming into the trough | 6 | Changed from unlit to lit once. Spread was zero on the ignition tick and advanced afterward. |
| Release and press E again | 7 | Spread was 0.002777777777777778 before and after the press. It continued to 0.005555555555555556 without another ignition. |

All three key presses and the recorded mouse button events were browser-trusted. No page errors were recorded. The [runner](./hall-browser.mjs) checks event ordering and state rather than requiring identical tick numbers on another machine.

## Reproduce

Use a disposable checkout of [the tested source baseline](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/c312e3ef0b6520d1c20a001759796a4aad6cfff4). Keep this report and the [Status 252 patch](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-252/desktop-oil.patch) accessible outside that checkout. With Node, the locked project dependencies (including esbuild and playwright-core), and a compatible Chromium executable available, run the following from the checkout:

```sh
# S252 and S253 are absolute paths to the two report directories.
git apply --check "$S252/desktop-oil.patch"
git apply "$S252/desktop-oil.patch"
DTE_CHROMIUM=/absolute/path/to/chromium node "$S253/hall-browser.mjs" "$PWD"
```

The script uses the checkout's `node_modules` by default; set `DTE_DEPS` to an absolute dependency directory if installed separately. It prints a JSON record with `pass: true` on success. The initial bundle attempts failed before input; the saved runner uses browser ES modules and embeds the font. No game behavior was changed to make this test pass.

## What remains visual

There was no scene renderer, walk from camp, headset check, new footage or deployment in this test. The [earlier fixed-camera Hall sequence](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-251/README.md) shows the starting carry, full hold and return. The thumb still blends into the handle at full hold. The next comparison keeps the carry, recovery, camera, lighting and fire fixed, and compares the thumb against the fingertips at +0.30 seconds. Crossed flames are a separate correction.

The [earlier Gallery trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-245/README.md) shows the proposed fallen king, not the installed column stand-in. From the aisle the shoulder blends into the chest; at the turn the fingers disappear. Keep the column until the shoulder, forearm and hand read from both views. The separately attached Look Pick is the approved target, not a capture.

The [opening checks](./start.txt) recorded 14 passes, no failures and one note; all 23 approved pictures matched. The [1:48 AM MT clock reading](./clock-status.txt) recorded 60.68 of 72 hours used and 11.32 until graphics review, not release. No new scene render or ElevenLabs credits were used for this report.

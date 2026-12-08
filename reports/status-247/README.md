# Hall of Pillars: ignition from the player’s point of view

Status 247 · Phase 3 graphics trial · not installed in the playable build

Pressing E while looking down the aisle left the oil dark. Looking into the near-left trough and pressing E lit a single flame there; the fire then spread down both sides to the far door. The world responded to the input, but the pictures do not show the player doing it: neither the gripping hand nor the carried torch appears. [Sampled recording](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/692df2b5cb9bafbcfce765c27dff757eb61641a1/reports/status-246-hall-oil-fpv-live/hall-oil-fpv-live.mp4) · [Original test notes](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/692df2b5cb9bafbcfce765c27dff757eb61641a1/reports/status-246-hall-oil-fpv-live/report.md).

## What the recording tested

The browser started beside the left trough with the walker already carrying a lit torch. The checkpoint supplied those prerequisites, not the fire: no oil progress or flame visibility was set. The test sent keyboard and mouse events to the desktop page and let its usual animation loop advance. It used headless Chromium and a software renderer; a missing font dependency was stubbed for the test. This was not a walk from camp, a headset recording or a test of physical contact. [Capture setup](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/692df2b5cb9bafbcfce765c27dff757eb61641a1/reports/status-246-hall-oil-fpv-live/report.md).

| Action | Simulation tick | Oil spread | Active flame positions |
| --- | ---: | ---: | ---: |
| Start at the checkpoint | 8 | 0% | 0 of 42 |
| Press E facing down the aisle | 32 | 0% | 0 of 42 |
| Aim into the trough without pressing E | 135 | 0% | 0 of 42 |
| Press E while aimed at the oil | 163 | 1.11% | 1 of 42 |
| Look back down the aisle | 325 | 46.11% | 22 of 42 |
| Last sample before the capture timed out | 497 | 93.89% | 42 of 42 |
| Reload the browser at the same checkpoint | 5 in the new session | 0%; origin cleared | 0 of 42 |

These are samples from the [input and scene trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/692df2b5cb9bafbcfce765c27dff757eb61641a1/reports/status-246-hall-oil-fpv-live/trace.json). All flame positions were active in the last sample, including the far brazier, but the recording stopped before the spread reached 100%. The reload is not proof of an in-game restart. The 960 × 540 silent clip contains 21 sampled frames at 4 fps (5.25 seconds of playback); do not use it to judge real-time ignition speed. [Original recording](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/692df2b5cb9bafbcfce765c27dff757eb61641a1/reports/status-246-hall-oil-fpv-live/hall-oil-fpv-live.mp4).

## Visual follow-up

In the [first-flame close-up](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/692df2b5cb9bafbcfce765c27dff757eb61641a1/reports/status-246-hall-oil-fpv-live/04-onset.png), the bright flame has a visible seam where two flat shapes intersect. The current isolated revision has one job: show fingers around the shaft as the torch lowers on deliberate use and returns to carry. Compare the same player view before and after, keeping the miss dark and the existing spread intact. Keep the flame seam as a separate change so the two fixes can be judged independently.

The gallery still uses the fallen column stand-in. The king needs a restored shoulder, a proportionate forearm and distinct fingers before it replaces that column; see the [gallery comparison and passage check](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/main/reports/status-245/README.md). Nothing in this Hall test supplies a graphics score, proves headset contact, or completes the mask return.

# Status 250: What the Hall recording misses

The aimed torch lights the oil in the desktop trial. The recording skips the hold at the bottom of the dip, so it cannot show whether the thumb and fingertips grip the shaft there. Neither the pose change nor its oil-ignition dependency was installed.

## Timing and hand tests

The [original timing trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/e7b5375d978599ce59446f3f9a4d1228836c35f1/reports/status-248-desktop-torch-dip-grip/trace.json) records ignition at simulation tick 125. The required sample is 18 ticks later: tick 143, or 0.30 seconds after ignition. The nearest samples are tick 137 (+0.20 seconds) and tick 149 (+0.40 seconds). The recorded player position, yaw and pitch are unchanged.

The [timing checker](./check-hold.mjs) returned exit 1 on that trace: the [actual result](./hold-negative.json) reports `observed: false`, `timingEvidence: false` and `visualGrip: "not evaluated"`. This fails recording coverage, not the grip itself. To reproduce, run `node check-hold.mjs <trace.json>` from this directory with the linked trace. No render is needed.

The [eleven hand, sleeve and previous-pose tests](./hands-baseline-main.txt) passed together. They check model behavior and state restoration; they cannot establish what a player can see. The [previous visual comparison](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/05078ec3ff49171a0274c0faab97ac51f5177cde/reports/status-249/README.md) showed part of the hand during descent. There is no new Hall picture for this report.

## Reading the attachments

The aisle and turn pictures are the unchanged [Status 245 gallery trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/625d37b2f49f19a9d0feb608879aab3126b6f5d3/reports/status-245/README.md). From the aisle the chest band is visible, but the lowered shoulder blends into the torso and the forearm looks too thin beside the opposite arm. At the turn the player’s torch hand obscures the sculpted palm. The [approved Look Pick](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/625d37b2f49f19a9d0feb608879aab3126b6f5d3/references/approved/Desert%20Tomb%20Expedition%20-%20R2%201B%20-%202720x1530.png) is the overall gallery target, not a screenshot or a pose guide for the fallen figure. The playable gallery retains the column stand-in.

## Next comparison

Capture the revised Hall hand at actual ignition plus 18 ticks in the same first-person view. First check that the hold was sampled; then judge the picture at ordinary player scale for a thumb opposite visible fingers around the shaft. Preserve the approach, carry, recovery, camera and lighting. Treat the intersecting flame surfaces separately. For the gallery, revise the shoulder, forearm and fingers before rechecking both saved views and the space to pass.

## Quality clock and delivery

MEASURED at 12:38 AM MT on December 8: 60.31 of 72 quality hours used; 11.69 remain until the graphics review. The opening tick added zero; the successful delivery tick added 9.5 minutes. The first delivery command failed before ticking. Separate measured build hours: Phase 0, 3.47; Phase 2, 1.07; Phase 3, 94.47. See the [clock receipt](./clock-status.txt). No new render, audio generation, installation or deployment in this update.

STATED target: 9/10, minimum 7/10. UNKNOWN: project score, lowest-scoring scene and release ETA. Units: 0 clear, 0 parked, 0 Accepted by Brandon.

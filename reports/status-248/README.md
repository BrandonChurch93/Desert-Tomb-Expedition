# Status 248 · The hand at the Hall oil trough

The desktop trial puts the gripping hand and carried torch back in the Hall of Pillars. The next visual correction is specific: when the player aims into the oil and lowers the torch, the fingers fall below the frame. The torch remains visible. This is a trial, not an update to the playable build.

## What the pictures establish

The [original stills and trial report](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/af13aa69ce8820cba7c7fc52eb593c5421b7944a/reports/status-247-desktop-torch-dip/report.md) come from an ordinary desktop view at a checkpoint near the left trough, with a lit torch supplied. They do not show acquiring it at camp. The [event trace](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/af13aa69ce8820cba7c7fc52eb593c5421b7944a/reports/status-247-desktop-torch-dip/trace.json) records successful use at tick 109; elapsed times below are simulation time at 60 ticks per second, not a measured video frame rate.

| Picture | Tick | Relative to use | Oil spread | Visible result |
| --- | ---: | ---: | ---: | --- |
| 3987 · Carrying the Torch down the Hall | 12 | Before | 0% | Hand grips the shaft in the aisle. |
| 3988 · Aiming at the Unlit Oil | 98 | Before | 0% | The player looks down; the oil is still dark. |
| 3989 · The Grip Drops Out at the Dip | 125 | +0.267 s | 4.44% | The torch points toward the oil; the fingers are out of frame. The close flame shows intersecting flat surfaces. |
| 3990 · Grip Back in View | 161 | +0.867 s | 14.44% | The hand is visible around the shaft again at the same camera angle. |
| 3991 · Fire Spreads down the Hall | 257 | +2.467 s | 41.11% | The player faces the aisle again; fire is spreading along the troughs. |

This is a sequence of stills, not proof of smooth motion at normal speed. The ignition is triggered by aiming within reach and pressing Use, not by detecting flame-to-oil contact. The [previous desktop check](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/aa8ced910a5ed5ce72cde0995ad41b707d1d20d3/reports/status-247/README.md) established a miss, an aimed hit, spread, and a reset on page reload; it showed neither the hand nor the carried torch.

## What was checked independently

The [isolated pose patch](./desktop-hall-torch-dip.patch) adapts the [desktop trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/af13aa69ce8820cba7c7fc52eb593c5421b7944a) to [the main revision checked](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/6bf1b844e13c82a595118051f4e9d145d9c46c52). The adaptation leaves main's existing non-desktop torch position and rotation untouched; it does not import mount constants absent from main. The pictures are from the original trial, not a new render of the adaptation.

| Check | Result and limit |
| --- | --- |
| Patch applicability | Forward check passed against the pristine main engine; reverse check passed in the isolated patched tree. A second forward check passed against the engine from the earlier oil trial. Applicability is not a full build. |
| Functional tests | Vitest 3.2.4: both focused tests passed with current-main hand dependencies. One checks the carry, lowering and return poses; the other checks hand/torch state is restored even if drawing throws. Neither checks where fingers land on screen. |
| Type and syntax checks | Strict, no-emit TypeScript checking passed for the new hand test and its import graph. The changed engine, pose module and test also passed a TypeScript syntax transform. No independent full-project type check, production build, headset test or rendered check of the port was run. |
| Runtime prerequisite | Main's desktop interaction does not return `light_pillars_oil`; the [earlier oil trial](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/7ead8285e6050fb4c3f2a150c9c54b53657343b4/reports/status-245-hall-oil-spread-trial/report.md) supplies it. Applying only the pose patch cannot reproduce the pictured ignition or trigger the dip. |

The original trial separately reported 18 passing tests and a TypeScript pass; those results are not attributed to the adaptation. Its capture used a temporary font stub, not part of this patch. Nothing was installed or deployed.

## Next visual check

Keep the camera and oil target fixed. Show the thumb and opposing fingers holding the shaft through the lowest pose in a short, normal-speed sequence of the revised gesture. Reuse these stills for the baseline; do not rerender it. The intersecting flame surfaces, in-game restart and physical headset contact are separate checks.

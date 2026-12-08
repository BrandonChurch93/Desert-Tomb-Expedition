# The fallen king's under wrist, one trial (Status 239)

A trial only. From the aisle the change is slight: the lower forearm and wrist still blend into the gold chest. Nothing is
installed, no production file is replaced, and the playable expedition still uses the fallen column as the stand-in.
Nothing here is finished.

Labels: MEASURED = read from this run or from the files; STATED = read, not run; UNKNOWN = not checked.
Times are Mountain Time, Monday Dec 7, 2026.

## What the pictures show

The Status 238 arm shape is on the left and the wrist trial on the right in both. Each panel is 960x540 as drawn; the
two panels stand side by side, unmarked. Compare the arm that lies under the raised one, not the flame in the foreground.

| Picture | Finding at native size (my own look, one viewer, no reviewer) |
| --- | --- |
| [3963 - Under Wrist from the Aisle](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203963%20-%20Gallery%20-%20Under%20Wrist%20from%20the%20Aisle%20-%201920x540.jpg) | The under hand now shows as a small second form above the raised forearm, about 5 pixels taller. The lower forearm and wrist against the chest are not easier to trace. Not enough to install. |
| [3964 - Under Wrist at the Turn](media/Desert%20Tomb%20Expedition%20-%20Work%20in%20Progress%203964%20-%20Gallery%20-%20Under%20Wrist%20at%20the%20Turn%20-%201920x540.jpg) | The under hand stands as a clearer block behind the raised hand, with a top edge of its own. The wrist itself stays hidden under the raised arm. |

MEASURED, before JPEG encoding: 528 pixels changed at the aisle (218 by 8 levels or more) and 1,748 at the turn (1,359 by
8 or more), all inside the projected bounds of the under arm (two-pixel tolerance). These counts locate a change; they do
not measure how it reads.

## What changed and what stayed fixed

- Start: [the Status 238 trial model](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/blob/27e5bda346547d568f168463cfbaef82a8bf3b17/reports/escape/gallery-crossed-arms-status238/crossed-arms.glb), sha256 `4b0b0b33030ed0992096d9e09cec5f72f419103411683ab2ebcd85dfc17df1aa`, on main at `27e5bda3`.
- Trial: [wrist-trial.glb](wrist-trial.glb), sha256 `a46f0ed4f4cfe381239d8270447bad1c2003ddef9e4b3ffd1060497d15822c2a`, made by [shape.cjs](shape.cjs); its checks are in [shape-check.json](shape-check.json).
- Only corners 10410 to 11279 (the under arm) may change. MEASURED: the first changed corner is 10437, the last 11279;
  609 corners moved, 261 stayed; 3,779 bytes of the buffer differ, each one the y of a position or a normal of those
  corners. Every other byte (both textures, all UVs, all vertex colours, every other corner) is the same, and so are the
  model's bounds and its 5,802 triangles.
- The upper arm: all 235 corners at model z 0.26 m or more stayed (MEASURED). The over arm (corners 9540 to 10409) is untouched.
- The shape: the top of the under arm, from mid forearm to the hand, rises by up to 5 cm. What lies in the chest stays,
  so no gap opens under the arm. Within 14 cm of the place where the arms cross the rise is held back, because the two arm
  shells already run into each other there in the Status 238 model. Where the under arm lies open on the body its mean
  height above the body went from 6.3 cm to 9.8 cm; under the body of the over arm the least gap below its top went from
  6.2 cm to 3.1 cm.
- The capture: [capture.cjs](capture.cjs) and [scene.js](scene.js), taken from the Status 238 driver and scene. Eye height
  1.65 m, vertical field of view 70 degrees, seed 1922, tick 180, exposure 1.12, four wall fires (6, 7, 14, 15), the
  carried torch at 15.18 cd, the explorer's own hands, torch and pry bar. MEASURED in [measurements.json](measurements.json):
  eye, target, camera matrix, projection, the king's placement, the four fires, exposure, floor and every held value differ
  from the Status 238 record by 0; the engine text and the hashes of the hand, torch, pry bar and light-map files are equal
  to that record's; no capture fault.
- Renders: one capture run, 20:03:28 to 20:03:42, exit 0: four frames drawn (two views, two shapes), two pictures written.
  No second run. Software drawing, headless.

## What could not be verified

- How it reads to anyone else: UNKNOWN. No reviewer saw it; the finding above is one viewer's.
- The left panels against the Status 238 pictures, pixel for pixel: not compared (the kept pictures are JPEG). The left
  model's hash is the Status 238 trial's and the rig's numbers are equal.
- Collision, a played escape, distant statues, cast shadows, reflections, the moving escape effects: not in this scene, as in Status 238.
- Whether the two arm shells run into each other elsewhere than under the over arm's top: not measured.
- A headset: nothing here is a number from a headset.
- The brief asked for `apply_patch` for hand edits. The helper's tool set holds no tool of that name; the files were written and edited with its file tools.

## How to run it again

```
git worktree add --detach /tmp/main-route 27e5bda346547d568f168463cfbaef82a8bf3b17   # a checkout of main with node_modules
DTE_ROOT=/tmp/main-route node reports/escape/gallery-wrist-status239/shape.cjs /tmp/wrist-check     # writes the model and its checks
DTE_ROOT=/tmp/main-route node reports/escape/gallery-wrist-status239/capture.cjs /tmp/wrist-check   # refuses where measurements.json exists
```

Needs what the Status 238 capture needs: esbuild, playwright-core, typescript, three, `vips`, a Chromium at
`/opt/pplx-chromium/chrome` or `CHROME`. Nothing was installed for this run. This folder lies on `agent/headset-session`,
which does not hold main's `reports/` or `src/` at `27e5bda3`; `DTE_ROOT` points the scripts at them.

## Next pass, if one is wanted

STATED from the model's numbers, not from a picture: the under wrist lies at about x 0.60 to 0.70, z 0.00 to 0.06, under
the raised arm, which covers it from the aisle side, so raising it does not show it there. What the aisle sees of the
under arm is its forearm between the elbow and the crossing, and that part rose only in part here (the rise fades in from
z 0.26) because the upper arm had to stay. A next trial would have to move the forearm nearer the elbow, or the over
hand, and both are outside this one's bounds.

## Lead recovery log (entered at the lead's request, word for word; not in main)

- "Dec 7, 7:55 PM MT — Cut 1315: lead polled the prior read before its own Part A call. The lead read timed out. Helper read Part A on its checkout at 7:52; not lead compliance."
- "Cut 1316 — Lead ran the status check before the Part A read. The check and the read timed out; no current clock or lead-disk update is verified."
- "Cut 1317: five history calls preceded the lead’s Part A disk read (cell 8489). It timed out without text. Read-first order missed."

The helper's own record of that read (MEASURED): 19:52 MT, `kit/addenda/007-the-card-third-version-figures-cue-row.md`,
lines 7 to 111, in the checkout `/home/user/workspace/Desert-Tomb-Expedition`, file sha256
`cc182f4577a430a79b0bf6685d3a495989762f96af48a16ec99c6bedacf76f26`. It is the helper's read, not the lead's.
The project's start check and picture check were not run by the helper; the lead wrote at 8:03 PM MT that its own
bounded picture check had passed (STATED by the lead).

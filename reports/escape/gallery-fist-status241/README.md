# The fallen king's under hand, shaped as a wrist and fist (Status 241)

A trial only. The flat cap is gone: at the turn the end of the under hand now shows ridged bands. They read as a
row of fingers more than the Status 240 block did, but as a flat ridged slab, not as a carved fist, and some faces
of the new hand are inside out, so the floor shows through between two bands. At the aisle the hand reads as a short
upright peg, not as a wrist that narrows into a palm. Nothing is installed; the playable expedition keeps the fallen
column as the stand-in. Nothing here is finished.

Labels: MEASURED = read from this run or from the files; STATED = read, not run; UNKNOWN = not checked.
Times are Mountain Time, Monday Dec 7, 2026.

## What the pictures show

Earlier (Status 240) on the left, this trial on the right, side by side, with nothing drawn on them.

- `media/Desert Tomb Expedition - Work in Progress 3967 - Gallery - Fist and Wrist from the Aisle - 1920x540.jpg`
- `media/Desert Tomb Expedition - Work in Progress 3968 - Gallery - Fist and Wrist at the Turn - 1920x540.jpg`
- The two new frames alone, lossless: `media/Desert Tomb Expedition - Status 241 - Gallery - Fist and Wrist ... - New Frame - 960x540.png`

One viewer's reading (mine), at native size and enlarged four times without marks:

- Turn: three to four ridged bands stand where the flat cap was. Pale slits lie between two of the bands and two thin
  dark lines stick out below them; both are faults of this trial, not carving. The narrowed wrist lies behind the
  over hand from here and cannot be judged.
- Aisle: the under hand is narrower than the Status 240 knob and stands as a peg with a notch on top. No fingers
  read at about 1 px per cm. The taper of the wrist does not read.

## The fault, measured by code

`faces-check.mjs` → `faces-check.json` (MEASURED, no picture made): in the new hand 25 edges are shared by two faces
that face opposite ways; in the Status 240 lump, none. The material draws one side only, so the faces that are inside
out are not drawn from outside. Cause in `shape.cjs`: each face was turned to point away from one point inside the
fist, which fails on the walls of the grooves between the fingers. Not corrected here: a correction changes the
model, and the pictures would then need to be taken again, which this pass may not do.

## What changed and what did not (MEASURED, `shape-check.json`)

- Start: `../gallery-forearm-status240/forearm-trial.glb`, sha256 `b87b5dd8…fcab`, 957,436 bytes.
  Trial: `fist-trial.glb`, sha256 `1bb408632cc42d16a9085067193db9f8d9d0bfaa5b2937737e5b736434788c2e`, 957,436 bytes.
- Only positions and normals of the under arm (corners 10410 to 11279) differ: 12,844 bytes. Colours, UVs, textures,
  material, every other byte and the stated bounds are the same. The upper arm and elbow (235 corners) did not move.
  The pose is not turned again; the over arm, torch arm, body and stone break are untouched.
- The 196 triangles of the old wrist and hand lump are laid out again: 175 make a wrist ellipse (9.4 cm by 10 cm)
  that widens into a fist on its edge with four finger bands (5 cm each, grooves 3 cm deep) toward the head and a
  thumb on top; 21 spare triangles are closed to a point inside the fist.
- Hand before: 40 cm long, 20 cm across, y 0.048 to 0.328 m. After: 30 cm long, 13 cm across, y 0.100 to 0.333 m.
- Cameras, target, held torch and hands, wall fires, exposure and floor: difference from the Status 240 record is 0
  in every one (`measurements.json`, `largestDifferenceFromPriorRecord`). No fault was logged by the page.
- Background: the left half is a JPEG, the new frame is not. Outside the under arm the two differ by about 3 levels
  on average, with about 3,500 to 3,900 pixels differing by 24 or more (`comparisons.json`). Saving the new frame
  itself as a JPEG of the same quality gives 3,902 such pixels, so this is the saving, not the scene (MEASURED).

## Room around the sculpture (not a look, and not walk proof)

Layout solid: 3.5 by 0.7 by 1.0 m. The under arm reaches 0.6 cm past it on one side, before and after: the trial
adds no reach. The whole model already reaches 15.8 cm past the same side, as before. Top of the under arm:
0.328 m before, 0.333 m after, under the solid's 0.35 m. No walk was made and no collision was tested.

## How it was made

1. `node shape.cjs` wrote `fist-trial.glb` and `shape-check.json`.
2. `DTE_ROOT=<main at 27e5bda3> node capture.cjs`, once, 21:07:01 to 21:07:08: two frames, of the new model only.
   It refuses to run again where `measurements.json` exists.
3. `node compose.cjs`: cut the right half out of each Status 240 picture as it lies and joined the new frame to it.
   The earlier model was not drawn again. The left half is therefore a JPEG saved a second time.

New frames drawn in this pass: 2.

## Limits

- Staged end bay, software drawing without a graphics card, gallery maps reduced to 256 px. Not a played escape,
  not a collision test, no headset, no production replacement, nothing installed or deployed.
- One viewer, one run, two views. The pictures show the model with the fault described above.
- `kit/04-LOOK.md` was searched again in this pass for hands and fingers: it settles nothing about a statue's hand
  (STATED). The reference pictures and the unit sheet were not opened again in this pass; they are used as read
  in the earlier passes. No picture under `planning/` or `references/drafts/` was opened.

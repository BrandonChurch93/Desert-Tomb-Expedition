# The fallen king's repaired under hand, seen at player height (Status 242)

Two new frames of the repaired model (`../gallery-fist-mesh-repair/fist-repair.glb`, commit `bdd49b2d`) beside the
Status 241 frames. The faults of Status 241 are gone at the turn. The hand still does not read as a carved fist
from either place. Nothing is installed; the playable expedition keeps the fallen column. Nothing here is finished.

Labels: MEASURED = read from this run or from the files; STATED = read, not run; UNKNOWN = not checked.
Times are Mountain Time, Monday Dec 7, 2026.

## Pictures (unmarked; Status 241 left, repaired right)

- `media/Desert Tomb Expedition - Status 242 - Gallery - Repaired Fist from the Aisle - 1920x540.jpg`
- `media/Desert Tomb Expedition - Status 242 - Gallery - Repaired Fist at the Turn - 1920x540.jpg`
- Optional, the turn only, native cells, not enlarged (cut x 288, y 196, 240 by 180 from each frame):
  `media/Desert Tomb Expedition - Status 242 - Gallery - Repaired Fist at the Turn - Hand Detail - 480x180.jpg`
- The two new frames alone, lossless: `media/... - Repaired Fist ... - New Frame - 960x540.png`

Sizes and sha256 are in `comparisons.json` and `measurements.json`. This status was given no Work in Progress numbers.

## One viewer's reading (mine), full frames and the hand enlarged four times without marks

- Turn, gain: the pale slits between the bands and the two thin stray lines of Status 241 are gone. The hand is one
  solid form with dark groove lines on its far face and a wedge on top where the thumb lies.
- Turn, fault: it reads as a small grooved block with a wedge, not as fingers folded into a fist. The grooves are
  thin lines; the Status 241 bands, holes and all, separated the fingers more strongly. The hand covers about
  38 by 35 cells here and the over hand hides its lower half.
- Aisle, no gain: still a short upright peg behind the over arm, with a slightly uneven top. Neither the widening
  of the wrist nor fingers read at about 1 cell per cm.

## Same camera and light (MEASURED)

- Eye, target, camera and projection matrices, the sculpture's place, held torch and hands, wall fires, exposure
  and floor: difference from the Status 241 record is 0 in every one (`measurements.json`). Engine text and asset
  hashes equal. No fault was logged by the page.
- Both frames of each pair are lossless. Outside the part of the picture the under arm covers, 0 cells differ, at
  the aisle (513,006 cells) and at the turn (501,426 cells). The cells that differ lie within x 467–481, y 259–281
  at the aisle (266 cells) and x 396–433, y 263–297 at the turn (845 cells): the hand, and nothing else.

## Coordinates (STATED from the scene, equal to Status 241)

- Aisle: eye [0.30, -1.85, -104.10], looking at [0.25, -2.99, -100.45]. Turn: eye [-1.60, -1.85, -102.30], looking
  at [0.09, -2.94, -100.25]. Eye 1.65 m above the floor at -3.5. Field of view 70°, 960 by 540, exposure 1.12.
- Fallen king: centre [0.677, -3.15, -101.137], turned -155.5°; layout solid 3.5 by 0.7 by 1.0 m. Fires 6, 7, 14, 15.

## How it was made

1. `DTE_ROOT=<main at 27e5bda3> node capture.cjs`, once, 21:44:14 to 21:44:22: two frames, of the repaired model
   only. It refuses to run again where `measurements.json` exists. Free space before: 7.8 GB.
2. `node compose.cjs`: joined each Status 241 frame as it lies to the new frame. Status 241 was not drawn again.

New frames drawn in this pass: 2. Nothing was refused and no host failed.

## Limits

- Staged end bay, software drawing without a graphics card, gallery maps reduced to 256 px. Not a played escape,
  not a collision test, no headset, no production replacement, nothing installed or deployed.
- One viewer, one run, two views. Geometry and clearance of the repaired model are in `../gallery-fist-mesh-repair/`;
  clearance is not walk proof.
- Read in this pass: `kit/sheets/escape.md` (the fallen king: a gilded royal shell with inlaid scale robe, broken open
  at the waist) and `kit/04-LOOK.md`; neither says how the hands are carved (STATED). No reference picture was
  opened in this pass, and none under `planning/` or `references/drafts/`.

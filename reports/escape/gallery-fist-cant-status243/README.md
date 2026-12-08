# The fallen king's canted under hand, seen at player height (Status 243)

Two new frames of the cant candidate (`../gallery-fist-cant-candidate/fist-cant.glb`, commit `6dcff4c2`) beside the
Status 242 frames of the repaired hand. Nothing is installed; the playable expedition keeps the fallen column.
Nothing here is finished.

Labels: MEASURED = read from this run or from the files; STATED = read or looked at, not measured; UNKNOWN = not
checked. Times are Mountain Time, Monday Dec 7, 2026.

## Pictures (unmarked; repaired left, cant candidate right)

- `media/Desert Tomb Expedition - Status 243 - Gallery - Canted Fist from the Aisle - 1920x540.jpg`
  441,195 bytes, sha256 `902e34527311a5577323bf6989f3c465fe0e833ad05fd047c12ddf83db9718d5`
- `media/Desert Tomb Expedition - Status 243 - Gallery - Canted Fist at the Turn - 1920x540.jpg`
  408,717 bytes, sha256 `a942fc6fb0f43af91b86228ea8a27fca3e4df608492d6a02c4faf7711fb0e0fd`
- The aisle only, native cells, not enlarged (cut x 356, y 180, 240 by 180 from each frame):
  `media/Desert Tomb Expedition - Status 243 - Gallery - Canted Fist from the Aisle - Hand Detail - 480x180.jpg`
  39,505 bytes, sha256 `b305a11af71a57f95b07cfcf81f2203d2600703e759f8f4c089bfae235c91d92`
- The two new frames alone, lossless:
  `media/... - Canted Fist from the Aisle - New Frame - 960x540.png` 883,265 bytes,
  sha256 `373e7368a1837f80fc469c33e3982c6ef4e5365c0537e5233b5fd1afd909c67b`;
  `media/... - Canted Fist at the Turn - New Frame - 960x540.png` 847,970 bytes,
  sha256 `9cbf1ad3bef95c38fd4cf8bb4204a1c5474aafbf0574c6405c51a9af6c4986c8`

The left halves are the Status 242 lossless frames as they lie (`22ddebde…0cd0`, `8d674fef…4ad6`), not drawn again.
This status was given no Work in Progress numbers.

## One viewer's reading (mine): full frames, the native cut, and the hand enlarged five times without marks

- Aisle: it no longer reads as a plain upright peg. It does not read as a fist with a thumb either. What stands up
  behind the over arm is a small fork of two pointed prongs, the taller one leaning. At native size it is about 20
  cells wide; a person may take it for two raised fingers or a split spike. I count this as a changed fault, not a gain.
- Turn: still a grooved block. It is a little larger and leans, with one more band on top and a peaked upper corner.
  The thumb reads as another band, not as a thumb. The dark lines between the bands are as before; no pale slit and
  no stray line.
- The two sharp edges: the geometry round called them valley edges. That was wrong. `where.json` (MEASURED) finds
  both fold outward, as ridges, at the highest corner of the hand (0.315 to 0.326 m). In the pictures that corner is
  the taller pointed prong at the aisle and the peak at the turn, so the sharpness is seen as shape. A shading fault
  on those edges is not seen.
- The 29 crossings with the rest of the model: not seen in either picture. By code none of them has a place that is
  the nearest surface of the model at either camera (`where.json`), so they lie behind or inside what is drawn.
- Against the key: the approved picture `S12` (`references/approved/... SR3 12 Escape Inside B ...`, looked at
  reduced to 1360 px) shows the fallen king on his back with one arm flung out along the floor and an open hand, palm
  up, fingers loosely curled. It shows no clenched fist raised above the body. A fist of any carving at this place
  departs from that picture (STATED; one viewer).

## Same camera and light (MEASURED)

- Eye, target, camera and projection matrices, the sculpture's place, held torch and hands, wall fires, exposure
  and floor: difference from the Status 242 record is 0 in every one (`measurements.json`). Engine text sha256
  `0b4fc28b…f429` and asset hashes equal to Status 242; the engine is read from `main` at `27e5bda3`. Model drawn:
  sha256 `0a531701deb19221540ac4d67c750093f8c4e9b91ee71a5bbba17d9fcde3b50e`. No fault was logged by the page.
- Both frames of each pair are lossless. Outside the part of the picture the under arm covers, 0 cells differ, at
  the aisle (512,948 cells) and at the turn (501,164 cells). The cells that differ lie within x 467–486, y 258–281
  at the aisle (301 cells) and x 398–435, y 261–295 at the turn (796 cells): the hand, and nothing else.

## Coordinates (STATED from the scene, equal to Status 242)

- Aisle: eye [0.30, -1.85, -104.10], looking at [0.25, -2.99, -100.45]. Turn: eye [-1.60, -1.85, -102.30], looking
  at [0.09, -2.94, -100.25]. Eye 1.65 m above the floor at -3.5. Field of view 70°, 960 by 540, exposure 1.12.
- Fallen king: centre [0.677, -3.15, -101.137], turned -155.5°; layout solid 3.5 by 0.7 by 1.0 m. Fires 6, 7, 14, 15.

## How it was made

1. Free space read once before: 7.8 GB; no drawing program was running. Written: about 2.7 MB here.
2. `DTE_ROOT=<main at 27e5bda3> node capture.cjs`, once, 21:59:02 to 21:59:09: two frames, of the cant candidate
   only. It refuses to run again where `measurements.json` exists.
3. `node compose.cjs`: joined each Status 242 frame as it lies to the new frame. Status 242 was not drawn again.
4. `node where.mjs`: places of the sharp edges and crossings by code; no picture made or marked.

New frames drawn in this pass: 2. Nothing was refused and no host failed.

## Limits

- Staged end bay, software drawing without a graphics card, gallery maps reduced to 256 px. Not a played escape,
  not a collision test, no headset, no production replacement, nothing installed or deployed.
- One viewer, one run, two views. `where.mjs` draws the model alone; hands, torch and room are not in its count.
- Geometry and envelope of the candidate are in `../gallery-fist-cant-candidate/`; they are not walk proof.
- Read in this pass: `kit/sheets/escape.md` (fallen king: gilded royal shell with inlaid scale robe, fractured open
  at the waist, key `S12`) and `kit/04-LOOK.md` (the keys win over words). One key was opened: `S12`. No picture
  under `planning/` or `references/drafts/` was opened.

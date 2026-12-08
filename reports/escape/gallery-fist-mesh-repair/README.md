# The fallen king's under hand: mesh repair of the Status 241 fist (geometry only)

A geometry candidate, checked by code. No picture was made, so whether it looks better is UNKNOWN until new player
views are taken. Nothing is installed; the playable expedition keeps the fallen column. Nothing here is finished.

Labels: MEASURED = read from this run or from the files; STATED = read, not run; UNKNOWN = not checked.
Times are Mountain Time, Monday Dec 7, 2026. The lead's brief gave this step no status number.

## Before and after (MEASURED, `geometry-check.json`, made by `check.mjs`)

Before is the Status 241 trial `../gallery-fist-status241/fist-trial.glb`. After is `fist-repair.glb`.

| Check on the under hand | Before | After |
| --- | --- | --- |
| Inconsistent edges (two faces wound the same way along one edge) | 25 | 0 |
| Unintended openings: open edges away from the wrist | 4 (the thumb's open base) | 0 |
| Open edges at the wrist | 15, none shared with the forearm | 0 |
| Forearm wrist edges closed by a hand face | 0 of 8 | 8 of 8 |
| Degenerate triangles, exterior | 0 | 0 |
| Degenerate triangles, buried at one point inside the fist | 21 | 2 |
| Edges shared by more than two faces | 0 | 0 |
| Hand faces wound against their stored normals | 0 | 0 |
| Sharpest turn between neighbouring faces; edges over 120° | 96°; 0 | 116°; 0 |
| Thinnest hand triangle | 3.2 mm | 8.2 mm |
| Picture cells where the hand is seen from its inside, aisle / turn | 4 / 138 | 0 / 0 |
| Picture cells where the hand is seen from outside, aisle / turn | 264 / 742 | 235 / 710 |

The last two rows are counts made by projecting the model with the cameras recorded in Status 241 (960 by 540
cells, model only, no hands, torch or room). They are not a render. The Status 241 picture showed pale slits at
the turn; 138 such cells agree with that, though the places were not matched cell by cell. The cause of the two
thin stray lines in that picture stays UNKNOWN.

The sharpest turn after the repair (116°) is the top corner of the end face, where the end meets the top of the fist.

## Wrist attachment (MEASURED)

The forearm's 16 triangles and their 8 wrist points have the same places and normals as in Status 241 (48 of 48
corners). The wrist ring is where it was: 9.3 cm across, 8.8 cm high, 49.5 cm along the forearm from the elbow.
In Status 241 the hand began with its own ring of 15 points that only lay near those 8; now the skin starts on the
8 points themselves, so the hand and forearm are one skin with no opening.

## The shape (STATED from `shape.cjs`, sizes MEASURED in `shape-check.json`)

- One closed skin of 166 faces, wound outward by construction (5,476 cm³), not by guessing from a point inside.
- The wrist widens into the heel of the palm over 11 cm. The fingertips step up from the palm.
- Four fingers of unequal size (4.5, 5.1, 5.5, 5.4 cm; little finger lowest) fold round the far end. Their crests
  are shaded round; the grooves between them (1.8 cm deep) stay sharp and run along the fingers to the end face.
- A knuckle for each finger stands out on the back at the end; the row of knuckles slants back 2.8 cm toward the
  little finger. The end is a flat face between a notched front edge and the knuckles, not a point.
- The thumb is a closed body of 28 faces (305 cm³) set into the top of the fist, from the heel of the palm over
  the folded index finger. It crosses the skin; it is not welded to it.
- 194 of the 196 old hand triangles are used; 2 spare ones are closed to a point inside the fist.
- Finish: colours, UVs, textures and material are untouched. As in Status 241 the darker old triangles go to the
  faces that look down.

## What did not change (MEASURED)

- 12,049 bytes differ from the Status 241 trial, all in positions and normals of the old hand triangles; 0 outside.
- Pose, over arm, torch arm, face, body, stone break: untouched. Same file length, 957,436 bytes.
- Outer clearance: the under arm stays inside the box it filled in Status 241 on every side (the recipe refuses
  otherwise). Past the layout solid (3.5 by 0.7 by 1.0 m): 0.6 cm on one side, before and after. Top of the hand
  0.324 m (was 0.333 m), under the solid's 0.35 m. Not walk proof: no walk and no collision test was made.

## Files

- `fist-repair.glb`, sha256 `2f7363bae650b2c2f35eac4a84da6ca3002068e6815a64b3e774672634a009f4`, 957,436 bytes.
  Start: `fist-trial.glb`, sha256 `1bb408632cc42d16a9085067193db9f8d9d0bfaa5b2937737e5b736434788c2e`, 957,436 bytes.
- `shape.cjs` → `shape-check.json`; `check.mjs` → `geometry-check.json`. Both refuse to write over a result.

## Limits

- No render, no walk, nothing installed or deployed, no paid call. New frames drawn: 0.
- The shape was chosen from the two existing Status 241 views and the measurements; nobody has seen this candidate.
  Proportions, the look of the grooves under the torch and the thumb are UNKNOWN until two new player views exist.
- `kit/04-LOOK.md` settles nothing about a statue's hand (searched in the Status 241 pass, STATED). No picture
  under `planning/` or `references/drafts/` was opened. No reference picture was opened in this pass.
- The thumb and the fist are two bodies that cross. Whether the fist cuts into the over arm beneath it was not
  measured anew; its underside is at 0.105 m, the body under it reached 0.112 m in Status 241.
